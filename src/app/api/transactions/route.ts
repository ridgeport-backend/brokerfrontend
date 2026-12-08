import { NextRequest, NextResponse } from "next/server";
import { createTransaction, getAccountForSession, listTransactions } from "@/lib/db";

export const runtime = "nodejs";

const labels: Record<string, string> = {
  deposit: "Crypto deposit request",
  withdraw: "Withdrawal request",
  invest: "Investment enquiry",
  transfer: "Transfer enquiry",
};

export async function GET(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  const account = token ? getAccountForSession(token) : null;
  if (!account) return NextResponse.json({ error: "Sign in to view account activity." }, { status: 401 });
  return NextResponse.json({ transactions: listTransactions(account.id) });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("aster_session")?.value;
  const account = token ? getAccountForSession(token) : null;
  if (!account) return NextResponse.json({ error: "Sign in before submitting an account request." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const kind = typeof body?.kind === "string" ? body.kind : "";
  const amount = typeof body?.amount === "string" || typeof body?.amount === "number" ? Number(body.amount) : NaN;
  const currency = typeof body?.currency === "string" ? body.currency.toUpperCase() : "";
  const asset = typeof body?.asset === "string" ? body.asset.toUpperCase() : "";
  const destinationType = typeof body?.destinationType === "string" ? body.destinationType : "";
  const details = typeof body?.details === "string" ? body.details.trim() : "";
  if (!(kind in labels)) return NextResponse.json({ error: "Unsupported request type." }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) return NextResponse.json({ error: "Enter a valid positive amount." }, { status: 400 });
  if (!["USD", "EUR", "GBP"].includes(currency)) return NextResponse.json({ error: "Choose a supported display currency." }, { status: 400 });
  if (kind === "deposit" && !["BTC", "ETH", "USDT", "USDC", "SOL", "XRP"].includes(asset)) {
    return NextResponse.json({ error: "Choose a supported cryptocurrency asset for this deposit request." }, { status: 400 });
  }
  if (kind === "withdraw" && !["crypto_wallet", "bank_account"].includes(destinationType)) {
    return NextResponse.json({ error: "Choose a withdrawal destination type." }, { status: 400 });
  }
  if (kind === "transfer" && (details.length < 3 || details.length > 120)) {
    return NextResponse.json({ error: "Enter a recipient reference between 3 and 120 characters." }, { status: 400 });
  }
  const requestLabel = kind === "deposit"
    ? `${labels[kind]} (${asset})`
    : kind === "withdraw"
      ? `${labels[kind]} (${destinationType === "crypto_wallet" ? "crypto wallet" : "bank account"})`
      : labels[kind];
  const requestDetails = kind === "deposit" ? `Crypto asset: ${asset}` : kind === "withdraw" ? `Destination type: ${destinationType}` : details;
  const transaction = createTransaction(account.id, requestLabel, amount, currency, requestDetails);
  return NextResponse.json({ transaction, transactions: listTransactions(account.id), execution: "not_connected" }, { status: 201 });
}