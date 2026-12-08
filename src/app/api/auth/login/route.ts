import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail, isRateLimited, issueSession, publicAccount, recordLogin, verifyPassword } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(`login:${ip}`, 8)) return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const user = findUserByEmail(email);
  if (!user || !verifyPassword(user, password)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });

  const session = issueSession(user.id);
  recordLogin(user.id, ip, request.headers.get("user-agent") || "");
  const response = NextResponse.json({ account: publicAccount(user) });
  response.cookies.set("aster_session", session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: new Date(session.expiresAt),
  });
  return response;
}