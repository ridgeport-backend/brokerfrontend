import { NextRequest, NextResponse } from "next/server";
import { revokeSession } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  if (token) revokeSession(token);
  const response = NextResponse.json({ ok: true });
  response.cookies.set("aster_session", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}