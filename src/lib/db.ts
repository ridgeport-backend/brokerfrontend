import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const directory = path.join(process.cwd(), "data");
mkdirSync(directory, { recursive: true });

const database = new DatabaseSync(path.join(directory, "aster.db"));
database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
database.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'client',
    email_verified_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS login_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    occurred_at TEXT NOT NULL,
    ip_address TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending review',
    created_at TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Open',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS support_conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'Open',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS support_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id),
    sender_role TEXT NOT NULL CHECK(sender_role IN ('client', 'admin')),
    message TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS admin_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_user_id INTEGER NOT NULL REFERENCES users(id),
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS public_activity_consents (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    consented_at TEXT NOT NULL
  );
`);

const transactionColumns = database.prepare("PRAGMA table_info(transactions)").all() as { name: string }[];
if (!transactionColumns.some((column) => column.name === "details")) {
  database.exec("ALTER TABLE transactions ADD COLUMN details TEXT NOT NULL DEFAULT ''");
}

export type Account = {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  createdAt: string;
  role?: string;
};

type UserRow = {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  password_hash: string;
  role: string;
  created_at: string;
};

export function publicAccount(user: Pick<UserRow, "id" | "full_name" | "email" | "phone" | "country" | "created_at" | "role">): Account {
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    country: user.country,
    createdAt: user.created_at,
    role: user.role,
  };
}

export function createUser(input: { fullName: string; email: string; phone: string; country: string; password: string }) {
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${scryptSync(input.password, salt, 64).toString("hex")}`;
  const createdAt = new Date().toISOString();
  const email = input.email.toLowerCase();
  const result = database.prepare(`INSERT INTO users (full_name, email, phone, country, password_hash, created_at)
    VALUES (@fullName, @email, @phone, @country, @passwordHash, @createdAt)`)
    .run({ fullName: input.fullName, email, phone: input.phone, country: input.country, passwordHash, createdAt });
  const user = findUserById(Number(result.lastInsertRowid));
  if (!user) throw new Error("Account creation failed.");
  return user;
}

export function findUserByEmail(email: string) {
  return database.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase()) as UserRow | undefined;
}

export function findUserById(id: number) {
  return database.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
}

export function verifyPassword(user: UserRow, password: string) {
  const [salt, storedHash] = user.password_hash.split(":");
  const expected = Buffer.from(storedHash, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function issueSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  database.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .run(hashToken(token), userId, expiresAt, now.toISOString());
  return { token, expiresAt };
}

export function revokeSession(token: string) {
  database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

export function getAccountForSession(token: string) {
  const row = database.prepare(`SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?`).get(hashToken(token), new Date().toISOString()) as UserRow | undefined;
  return row ? publicAccount(row) : null;
}

export function recordLogin(userId: number, ipAddress: string, userAgent: string) {
  database.prepare("INSERT INTO login_history (user_id, occurred_at, ip_address, user_agent) VALUES (?, ?, ?, ?)")
    .run(userId, new Date().toISOString(), ipAddress.slice(0, 64), userAgent.slice(0, 240));
}

export function createTransaction(userId: number, kind: string, amount: number, currency: string, details = "") {
  const reference = `AST-${randomBytes(8).toString("hex").toUpperCase()}`;
  const createdAt = new Date().toISOString();
  database.prepare(`INSERT INTO transactions (reference, user_id, kind, amount, currency, created_at, details)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(reference, userId, kind, amount, currency, createdAt, details.slice(0, 500));
  return { reference, kind, amount, currency, status: "Pending review", createdAt, details: details.slice(0, 500) };
}

export function listTransactions(userId: number) {
  return database.prepare(`SELECT reference, kind, amount, currency, status, created_at AS createdAt, details
    FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 200`).all(userId) as {
      reference: string; kind: string; amount: number; currency: string; status: string; createdAt: string; details: string;
    }[];
}

export function setPublicActivityConsent(userId: number, optedIn: boolean) {
  if (optedIn) {
    database.prepare("INSERT INTO public_activity_consents (user_id, consented_at) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET consented_at = excluded.consented_at")
      .run(userId, new Date().toISOString());
  } else {
    database.prepare("DELETE FROM public_activity_consents WHERE user_id = ?").run(userId);
  }
}

export function getPublicActivityConsent(userId: number) {
  return Boolean(database.prepare("SELECT 1 FROM public_activity_consents WHERE user_id = ?").get(userId));
}

export function listPublicActivity() {
  return database.prepare(`SELECT transactions.kind, transactions.amount, transactions.currency, transactions.created_at AS createdAt
    FROM transactions JOIN public_activity_consents ON public_activity_consents.user_id = transactions.user_id
    WHERE lower(transactions.status) IN ('successful', 'completed')
    ORDER BY transactions.id DESC LIMIT 20`).all() as {
      kind: string; amount: number; currency: string; createdAt: string;
    }[];
}

export function createSupportTicket(userId: number, subject: string, message: string) {
  const reference = `SUP-${randomBytes(7).toString("hex").toUpperCase()}`;
  const createdAt = new Date().toISOString();
  database.prepare("INSERT INTO support_tickets (reference, user_id, subject, message, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(reference, userId, subject, message, createdAt);
  return { reference, status: "Open", createdAt };
}

type SupportConversationRow = {
  id: number;
  user_id: number;
  status: string;
  created_at: string;
  updated_at: string;
};

type SupportMessageRow = {
  id: number;
  senderId: number;
  senderRole: "client" | "admin";
  message: string;
  createdAt: string;
};

function getOrCreateSupportConversation(userId: number) {
  const existing = database.prepare("SELECT * FROM support_conversations WHERE user_id = ?").get(userId) as SupportConversationRow | undefined;
  if (existing) return existing;
  const now = new Date().toISOString();
  const result = database.prepare("INSERT INTO support_conversations (user_id, created_at, updated_at) VALUES (?, ?, ?)").run(userId, now, now);
  return database.prepare("SELECT * FROM support_conversations WHERE id = ?").get(Number(result.lastInsertRowid)) as SupportConversationRow;
}

function listConversationMessages(conversationId: number) {
  return database.prepare(`SELECT id, sender_id AS senderId, sender_role AS senderRole, message, created_at AS createdAt
    FROM support_messages WHERE conversation_id = ? ORDER BY id ASC LIMIT 500`).all(conversationId) as SupportMessageRow[];
}

export function getClientSupportConversation(userId: number) {
  const conversation = database.prepare("SELECT * FROM support_conversations WHERE user_id = ?").get(userId) as SupportConversationRow | undefined;
  if (!conversation) return { conversation: null, messages: [] as SupportMessageRow[] };
  return {
    conversation: { id: conversation.id, status: conversation.status, createdAt: conversation.created_at, updatedAt: conversation.updated_at },
    messages: listConversationMessages(conversation.id),
  };
}

export function sendClientSupportMessage(userId: number, message: string) {
  const conversation = getOrCreateSupportConversation(userId);
  const createdAt = new Date().toISOString();
  database.prepare("INSERT INTO support_messages (conversation_id, sender_id, sender_role, message, created_at) VALUES (?, ?, 'client', ?, ?)")
    .run(conversation.id, userId, message, createdAt);
  database.prepare("UPDATE support_conversations SET status = 'Open', updated_at = ? WHERE id = ?").run(createdAt, conversation.id);
  return getClientSupportConversation(userId);
}

export function listAdminSupportConversations() {
  return database.prepare(`SELECT support_conversations.id AS id, support_conversations.status AS status,
      support_conversations.updated_at AS updatedAt, users.id AS userId, users.full_name AS fullName, users.email AS email,
      (SELECT message FROM support_messages WHERE conversation_id = support_conversations.id ORDER BY id DESC LIMIT 1) AS lastMessage
    FROM support_conversations JOIN users ON users.id = support_conversations.user_id
    ORDER BY support_conversations.updated_at DESC LIMIT 200`).all() as {
      id: number; status: string; updatedAt: string; userId: number; fullName: string; email: string; lastMessage: string | null;
    }[];
}

export function getAdminSupportConversation(conversationId: number) {
  const conversation = database.prepare(`SELECT support_conversations.id AS id, support_conversations.status AS status,
      support_conversations.updated_at AS updatedAt, users.id AS userId, users.full_name AS fullName, users.email AS email
    FROM support_conversations JOIN users ON users.id = support_conversations.user_id WHERE support_conversations.id = ?`)
    .get(conversationId) as { id: number; status: string; updatedAt: string; userId: number; fullName: string; email: string } | undefined;
  return conversation ? { conversation, messages: listConversationMessages(conversationId) } : null;
}

export function sendAdminSupportMessage(adminUserId: number, conversationId: number, message: string) {
  const exists = database.prepare("SELECT 1 FROM support_conversations WHERE id = ?").get(conversationId);
  if (!exists) return null;
  const createdAt = new Date().toISOString();
  database.prepare("INSERT INTO support_messages (conversation_id, sender_id, sender_role, message, created_at) VALUES (?, ?, 'admin', ?, ?)")
    .run(conversationId, adminUserId, message, createdAt);
  database.prepare("UPDATE support_conversations SET status = 'Open', updated_at = ? WHERE id = ?").run(createdAt, conversationId);
  return getAdminSupportConversation(conversationId);
}

export function isRateLimited(key: string, limit = 12, windowMs = 60_000) {
  const now = Date.now();
  const entry = rateLimits.get(key);
  if (!entry || entry.expiresAt <= now) {
    rateLimits.set(key, { count: 1, expiresAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

const rateLimits = new Map<string, { count: number; expiresAt: number }>();

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}