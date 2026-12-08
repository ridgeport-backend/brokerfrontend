import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const coinIds = [
  "bitcoin", "ethereum", "tether", "binancecoin", "solana", "usd-coin", "ripple", "dogecoin",
  "tron", "cardano", "staked-ether", "bitcoin-cash", "chainlink", "stellar", "avalanche-2",
  "sui", "litecoin", "the-open-network", "shiba-inu", "polkadot",
];

type CoinGeckoMarket = {
  id: string;
  symbol: string;
  name: string;
  current_price: number | null;
  price_change_percentage_24h: number | null;
  total_volume: number | null;
  market_cap: number | null;
  image: string;
};

export async function GET() {
  try {
    const response = await fetch(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinIds.join(",")}&order=market_cap_desc&per_page=${coinIds.length}&page=1&sparkline=false&price_change_percentage=24h`,
      { cache: "no-store", headers: { accept: "application/json" }, signal: AbortSignal.timeout(8_000) },
    );
    if (!response.ok) {
      return NextResponse.json({ error: `Market provider returned ${response.status}. Try again shortly.` }, { status: 503 });
    }
    const data = await response.json() as CoinGeckoMarket[];
    const assets = data.map((asset) => ({
      id: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      price: asset.current_price,
      change: asset.price_change_percentage_24h,
      volume: asset.total_volume,
      marketCap: asset.market_cap,
      image: asset.image,
    }));
    return NextResponse.json({ assets, source: "CoinGecko API", updatedAt: new Date().toISOString() }, {
      headers: { "Cache-Control": "no-store", "X-Market-Data-Source": "CoinGecko API" },
    });
  } catch {
    return NextResponse.json({ error: "Market data could not be reached. Check the connection and try again." }, { status: 503 });
  }
}