import { NextRequest, NextResponse } from "next/server";
import { createSupportTicket, getAccountForSession } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  const account = token ? getAccountForSession(token) : null;
  if (!account) return NextResponse.json({ error: "Sign in before opening a support ticket." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (subject.length < 4 || subject.length > 160 || message.length < 10 || message.length > 5000) {
    return NextResponse.json({ error: "Provide a subject and a message between 10 and 5,000 characters." }, { status: 400 });
  }
  const ticket = createSupportTicket(account.id, subject, message);
  return NextResponse.json({ ticket, notification: "email_not_configured" }, { status: 201 });
}