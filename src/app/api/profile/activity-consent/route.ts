import { NextRequest, NextResponse } from "next/server";
import { getAccountForSession, getPublicActivityConsent, setPublicActivityConsent } from "@/lib/db";

export const runtime = "nodejs";

function accountForRequest(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  return token ? getAccountForSession(token) : null;
}

export async function GET(request: NextRequest) {
  const account = accountForRequest(request);
  if (!account) return NextResponse.json({ error: "Sign in to manage activity-sharing consent." }, { status: 401 });
  return NextResponse.json({ optedIn: getPublicActivityConsent(account.id) });
}

export async function POST(request: NextRequest) {
  const account = accountForRequest(request);
  if (!account) return NextResponse.json({ error: "Sign in to manage activity-sharing consent." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (typeof body?.optedIn !== "boolean") return NextResponse.json({ error: "Choose whether to share completed activity." }, { status: 400 });
  setPublicActivityConsent(account.id, body.optedIn);
  return NextResponse.json({ optedIn: body.optedIn });
}