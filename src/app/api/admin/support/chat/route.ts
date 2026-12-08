import { NextRequest, NextResponse } from "next/server";
import {
  getAccountForSession,
  getAdminSupportConversation,
  isRateLimited,
  listAdminSupportConversations,
  sendAdminSupportMessage,
} from "@/lib/db";

export const runtime = "nodejs";

function adminForRequest(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  const account = token ? getAccountForSession(token) : null;
  return account?.role === "admin" ? account : null;
}

export async function GET(request: NextRequest) {
  const admin = adminForRequest(request);
  if (!admin) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const conversationId = Number(request.nextUrl.searchParams.get("conversationId"));
  if (request.nextUrl.searchParams.has("conversationId")) {
    if (!Number.isSafeInteger(conversationId) || conversationId < 1) return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
    const conversation = getAdminSupportConversation(conversationId);
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    return NextResponse.json(conversation, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ conversations: listAdminSupportConversations() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const admin = adminForRequest(request);
  if (!admin) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (isRateLimited(`admin-support-chat:${admin.id}`, 60)) return NextResponse.json({ error: "Please wait before sending another reply." }, { status: 429 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const conversationId = typeof body?.conversationId === "number" ? body.conversationId : Number(body?.conversationId);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!Number.isSafeInteger(conversationId) || conversationId < 1) return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  if (message.length < 1 || message.length > 2000) return NextResponse.json({ error: "Replies must be between 1 and 2,000 characters." }, { status: 400 });
  const conversation = sendAdminSupportMessage(admin.id, conversationId, message);
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  return NextResponse.json(conversation, { status: 201, headers: { "Cache-Control": "no-store" } });
}