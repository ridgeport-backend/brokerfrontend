import { NextRequest, NextResponse } from "next/server";
import { createUser, isRateLimited, issueSession, publicAccount } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(`register:${ip}`, 5)) return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const countryCode = typeof body?.countryCode === "string" ? body.countryCode.trim() : "";
  const country = typeof body?.country === "string" ? body.country.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (fullName.length < 2 || fullName.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !country || country.length > 100) {
    return NextResponse.json({ error: "Enter a valid name, email address, and country." }, { status: 400 });
  }
  if (password.length < 6 || password.length > 200) return NextResponse.json({ error: "Password must be between 6 and 200 characters." }, { status: 400 });
  if (body?.termsAccepted !== "on" && body?.termsAccepted !== true) return NextResponse.json({ error: "Accept the terms and privacy notice to continue." }, { status: 400 });

  try {
    const user = createUser({ fullName, email, phone: `${countryCode} ${phone}`.trim().slice(0, 40), country, password });
    const session = issueSession(user.id);
    const response = NextResponse.json({ account: publicAccount(user) }, { status: 201 });
    response.cookies.set("aster_session", session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      expires: new Date(session.expiresAt),
    });
    return response;
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to create the account." }, { status: 500 });
  }
}