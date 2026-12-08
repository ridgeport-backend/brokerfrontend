import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const currencies = ["EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD", "SGD", "HKD", "CNY"];

export async function GET() {
  try {
    const response = await fetch(
      `https://api.frankfurter.dev/v1/latest?base=USD&symbols=${currencies.join(",")}`,
      { cache: "no-store", headers: { accept: "application/json" }, signal: AbortSignal.timeout(8_000) },
    );
    if (!response.ok) {
      return NextResponse.json({ error: `FX provider returned ${response.status}. Try again shortly.` }, { status: 503 });
    }
    const data = await response.json() as { base: string; date: string; rates: Record<string, number> };
    const rates = Object.entries(data.rates).map(([quote, rate]) => ({ pair: `${data.base}/${quote}`, base: data.base, quote, rate }));
    return NextResponse.json({ rates, source: "Frankfurter.app · European Central Bank reference rates", rateDate: data.date, updatedAt: new Date().toISOString() }, {
      headers: { "Cache-Control": "no-store", "X-FX-Data-Source": "Frankfurter.app" },
    });
  } catch {
    return NextResponse.json({ error: "FX data could not be reached. Check the connection and try again." }, { status: 503 });
  }
}