import { NextResponse } from "next/server";
import { listPublicActivity } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const activities = listPublicActivity().map((activity) => ({
    type: activity.kind.replace(/\s+(request|enquiry)$/i, ""),
    amount: activity.amount,
    currency: activity.currency,
    completedAt: activity.createdAt,
  }));
  return NextResponse.json({ activities, source: "Consented Quantova Market records", updatedAt: new Date().toISOString() }, {
    headers: { "Cache-Control": "no-store" },
  });
}