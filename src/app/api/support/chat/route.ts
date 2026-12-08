import { NextRequest, NextResponse } from "next/server";
import { getAccountForSession, getClientSupportConversation, isRateLimited, sendClientSupportMessage } from "@/lib/db";

export const runtime = "nodejs";

function clientForRequest(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  return token ? getAccountForSession(token) : null;
}

export async function GET(request: NextRequest) {
  const account = clientForRequest(request);
  if (!account) return NextResponse.json({ error: "Sign in to access support chat." }, { status: 401 });
  return NextResponse.json(getClientSupportConversation(account.id), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const account = clientForRequest(request);
  if (!account) return NextResponse.json({ error: "Sign in to send a support message." }, { status: 401 });
  if (isRateLimited(`support-chat:${account.id}`, 20)) return NextResponse.json({ error: "Please wait before sending another message." }, { status: 429 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (message.length < 1 || message.length > 2000) return NextResponse.json({ error: "Messages must be between 1 and 2,000 characters." }, { status: 400 });
  return NextResponse.json(sendClientSupportMessage(account.id, message), { status: 201, headers: { "Cache-Control": "no-store" } });
}