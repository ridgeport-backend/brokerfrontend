import { NextRequest, NextResponse } from "next/server";
import { getAccountForSession } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  const account = token ? getAccountForSession(token) : null;
  return NextResponse.json({ account }, { status: account ? 200 : 401 });
}