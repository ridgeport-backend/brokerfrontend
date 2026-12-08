"use client";

import { ArrowDownRight, ArrowUpRight, CircleHelp, Globe2, LockKeyhole, ShieldCheck, TrendingUp } from "lucide-react";

export type PublicAsset = {
  id: string;
  name: string;
  symbol: string;
  price: number | null;
  change: number | null;
  image: string;
};

export type PublicFxRate = {
  pair: string;
  base: string;
  quote: string;
  rate: number;
};

export type PublicActivity = {
  type: string;
  amount: number;
  currency: string;
  completedAt: string;
};

type PublicHomeProps = {
  assets: PublicAsset[];
  cryptoStatus: "loading" | "live" | "error";
  cryptoUpdatedAt: string | null;
  fxRates: PublicFxRate[];
  fxStatus: "loading" | "live" | "error";
  fxRateDate: string | null;
  activities: PublicActivity[];
  activityStatus: "loading" | "ready" | "error";
  theme: "dark" | "light";
  onSignIn: () => void;
  onSignUp: () => void;
  onMarkets: () => void;
  onInvestments: () => void;
  onToggleTheme: () => void;
};

const money = (value: number | null, currency = "USD") => value === null
  ? "—"
  : new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: value < 1 ? 4 : 2 }).format(value);

const compactMoney = (value: number, currency: string) => new Intl.NumberFormat("en-US", {
  style: "currency", currency, maximumFractionDigits: 0,
}).format(value);

function changeText(value: number | null) {
  return value === null ? "Unavailable" : `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export default function PublicHome({
  assets, cryptoStatus, cryptoUpdatedAt, fxRates, fxStatus, fxRateDate, activities, activityStatus,
  theme, onSignIn, onSignUp, onMarkets, onInvestments, onToggleTheme,
}: PublicHomeProps) {
  const cryptoLabel = cryptoStatus === "live"
    ? `COINGECKO · UPDATED ${cryptoUpdatedAt ? new Date(cryptoUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}`
    : cryptoStatus === "error" ? "COINGECKO · FEED TEMPORARILY UNAVAILABLE" : "COINGECKO · CONNECTING TO LIVE QUOTES";
  const fxLabel = fxStatus === "live"
    ? `FRANKFURTER / ECB · REFERENCE DATE ${fxRateDate ?? ""}`
    : fxStatus === "error" ? "FRANKFURTER / ECB · FEED TEMPORARILY UNAVAILABLE" : "FRANKFURTER / ECB · LOADING REFERENCE RATES";

  return <div className="public-site">
    <header className="public-header">
      <a className="public-brand" href="#top" aria-label="Quantova Market home"><span className="brand-mark"><span /></span><span className="brand-name">Quantova<span className="brand-period">.</span></span><span className="brand-market-suffix">MARKET</span></a>
      <nav className="public-nav" aria-label="Public navigation"><a href="#markets">Markets</a><a href="#plans">Investing</a><a href="#approach">Our approach</a></nav>
      <div className="public-header-actions"><span className={`public-header-live ${cryptoStatus === "live" ? "is-live" : ""}`}><i />{cryptoStatus === "live" ? "MARKETS LIVE" : cryptoStatus === "error" ? "FEED STATUS" : "CONNECTING"}</span><button className="public-theme-toggle" onClick={onToggleTheme}>{theme === "dark" ? "Light mode" : "Dark mode"}</button><button className="public-signin" onClick={onSignIn}>Sign in</button><button className="public-cta-button" onClick={onSignUp}>Open an account <ArrowUpRight size={15} /></button></div>
    </header>

    <main id="top">
      <section className="public-hero">
        <div className="public-hero-copy">
          <div className="public-eyebrow"><span /> A CLEARER WAY TO SEE THE MARKETS</div>
          <h1>Invest with<br /><em>perspective.</em></h1>
          <p>Markets, portfolio tools, and account activity in one considered place. Make informed decisions with clear data and transparent risk.</p>
          <div className="public-hero-actions"><button className="public-cta-button large" onClick={onSignUp}>Create your account <ArrowUpRight size={16} /></button><button className="public-text-link" onClick={onMarkets}>Explore the markets <ArrowDownRight size={16} /></button></div>
          <div className="public-hero-foot"><span><LockKeyhole size={14} /> Private by default</span><span><ShieldCheck size={14} /> Risk, made visible</span></div>
        </div>
        <div className="hero-market-board">
          <div className="hero-board-head"><div><span className="hero-board-kicker">MARKET PULSE</span><strong>Major digital assets</strong></div><span className={`hero-live-state ${cryptoStatus === "live" ? "is-live" : ""}`}><i />{cryptoStatus === "live" ? "LIVE" : cryptoStatus === "error" ? "OFFLINE" : "CONNECTING"}</span></div>
          <div className="hero-board-columns"><span>ASSET</span><span>PRICE</span><span>24H</span></div>
          <div className="hero-board-assets">{assets.slice(0, 5).map((asset) => <div className="hero-board-row" key={asset.id}><span className="hero-asset-name"><img src={asset.image} alt="" /><span><b>{asset.name}</b><small>{asset.symbol.toUpperCase()}</small></span></span><strong>{money(asset.price)}</strong><span className={asset.change === null ? "quote-muted" : asset.change >= 0 ? "quote-up" : "quote-down"}>{changeText(asset.change)}</span></div>)}{assets.length === 0 && <div className="hero-board-empty">{cryptoStatus === "error" ? "Live quotes are temporarily unavailable." : "Connecting to market data…"}</div>}</div>
          <div className="hero-board-foot"><Globe2 size={13} /><span>{cryptoLabel}</span></div>
        </div>
      </section>

      <section className="ticker-section" aria-label="Current crypto prices">
        <div className="ticker-heading"><span>CRYPTO MARKETS</span><span>{cryptoLabel}</span></div>
        {assets.length ? <div className="ticker-window"><div className="ticker-track">{[...assets, ...assets].map((asset, index) => <div className="ticker-quote" key={`${asset.id}-${index}`} aria-hidden={index >= assets.length}><span>{asset.symbol.toUpperCase()}</span><strong>{money(asset.price)}</strong><small className={asset.change === null ? "quote-muted" : asset.change >= 0 ? "quote-up" : "quote-down"}>{changeText(asset.change)}</small></div>)}</div></div> : <div className="ticker-unavailable">{cryptoStatus === "error" ? "Crypto market data unavailable. No placeholder prices are shown." : "Connecting to market data provider…"}</div>}
      </section>

      <section className="ticker-section fx-ticker-section" aria-label="Foreign exchange reference rates">
        <div className="ticker-heading"><span>FOREIGN EXCHANGE</span><span>{fxLabel} · DAILY REFERENCE RATES, NOT REAL-TIME</span></div>
        {fxRates.length ? <div className="ticker-window"><div className="ticker-track fx-track">{[...fxRates, ...fxRates].map((rate, index) => <div className="ticker-quote fx-quote" key={`${rate.pair}-${index}`} aria-hidden={index >= fxRates.length}><span>{rate.pair}</span><strong>{rate.rate.toFixed(rate.rate < 1 ? 4 : 3)}</strong><small>per USD</small></div>)}</div></div> : <div className="ticker-unavailable">{fxStatus === "error" ? "FX reference rates unavailable. No placeholder prices are shown." : "Loading latest published FX reference rates…"}</div>}
      </section>

      <section className="activity-ribbon" aria-label="Verified platform activity">
        <span className="activity-ribbon-label"><ShieldCheck size={14} /> VERIFIED ACTIVITY</span>
        <div className="activity-ribbon-track">{activities.length ? <div className="activity-track-inner">{[...activities, ...activities].map((activity, index) => <span className="activity-ticker-item" key={`${activity.type}-${activity.completedAt}-${index}`} aria-hidden={index >= activities.length}><b>{activity.type}</b><span>{compactMoney(activity.amount, activity.currency)}</span><small>{new Date(activity.completedAt).toLocaleDateString()}</small><i /></span>)}</div> : <div className="activity-empty-ticker">{activityStatus === "error" ? "Verified activity feed temporarily unavailable." : "No verified, consented completed activity to share yet."}</div>}</div>
        <span className="activity-ribbon-lock"><LockKeyhole size={13} /> CONSENT-BASED</span>
      </section>

      <section id="markets" className="public-markets-section">
        <div className="public-section-heading"><div><div className="public-eyebrow dark-eyebrow">A WIDER VIEW</div><h2>Markets move.<br /><em>Stay in the picture.</em></h2></div><div className="public-section-intro"><p>Follow major digital assets and published currency reference rates, with the source and update time always in view.</p><button className="public-inline-link" onClick={onMarkets}>Open market explorer <ArrowUpRight size={15} /></button></div></div>
        <div className="public-market-columns"><section className="public-market-list"><div className="public-list-head"><span>CRYPTO ASSETS</span><span>USD PRICE</span><span>24H MOVE</span></div>{assets.slice(0, 8).map((asset) => <div className="public-list-row" key={asset.id}><div className="public-list-asset"><img src={asset.image} alt="" /><span><b>{asset.name}</b><small>{asset.symbol.toUpperCase()}</small></span></div><strong>{money(asset.price)}</strong><span className={asset.change === null ? "quote-muted" : asset.change >= 0 ? "quote-up" : "quote-down"}>{changeText(asset.change)}</span></div>)}{assets.length === 0 && <div className="public-list-empty">{cryptoStatus === "error" ? "Live crypto data unavailable." : "Loading current crypto quotes…"}</div>}<div className="public-source-line"><Globe2 size={13} /> Source: CoinGecko API · refreshed every 60 seconds</div></section>
          <section className="public-market-list fx-market-list"><div className="public-list-head"><span>FX PAIR</span><span>REFERENCE RATE</span><span>RATE DATE</span></div>{fxRates.slice(0, 8).map((rate) => <div className="public-list-row" key={rate.pair}><div className="public-list-asset fx-pair-mark"><span>{rate.quote.slice(0, 2)}</span><span><b>{rate.pair}</b><small>Reference rate</small></span></div><strong>{rate.rate.toFixed(rate.rate < 1 ? 4 : 3)}</strong><span className="quote-muted">{fxRateDate ?? "—"}</span></div>)}{fxRates.length === 0 && <div className="public-list-empty">{fxStatus === "error" ? "FX data unavailable." : "Loading latest published reference rates…"}</div>}<div className="public-source-line"><Globe2 size={13} /> Source: Frankfurter.app / ECB · daily reference rates</div></section></div>
      </section>

      <section id="plans" className="public-plans-section">
        <div className="public-section-heading"><div><div className="public-eyebrow">INVEST WITH INTENTION</div><h2>Tools for your<br /><em>own point of view.</em></h2></div><p>Explore a framework for direct investing, managed portfolios, and strategy discovery. Product terms and eligibility will be shown before anything is available to invest in.</p></div>
        <div className="public-plan-grid">
          <article className="public-plan-item"><span className="plan-index">01 / DIGITAL ASSETS</span><div className="plan-glyph glyph-mint">₿</div><h3>Crypto investing</h3><p>Explore major digital assets with transparent market data and clear risk information.</p><div className="plan-status"><span>PRODUCT STATUS</span><b>Terms not published</b></div><button className="public-inline-link" onClick={onSignUp}>Create an account <ArrowUpRight size={14} /></button></article>
          <article className="public-plan-item"><span className="plan-index">02 / PORTFOLIOS</span><div className="plan-glyph glyph-coral"><TrendingUp size={18} /></div><h3>Managed strategies</h3><p>Portfolio options will include documented objectives, fees, holding periods, and risk disclosures.</p><div className="plan-status"><span>PRODUCT STATUS</span><b>Not yet available</b></div><button className="public-inline-link" onClick={onSignUp}>Explore the platform <ArrowUpRight size={14} /></button></article>
          <article className="public-plan-item"><span className="plan-index">03 / STRATEGIES</span><div className="plan-glyph glyph-gold"><Globe2 size={18} /></div><h3>Copy trading</h3><p>Strategy research will use verified histories and include drawdown and risk controls.</p><div className="plan-status"><span>PRODUCT STATUS</span><b>Provider not connected</b></div><button className="public-inline-link" onClick={onSignUp}>Create an account <ArrowUpRight size={14} /></button></article>
        </div>
      </section>

      <section id="approach" className="public-principles-section"><div className="principles-heading"><div className="public-eyebrow dark-eyebrow">THE QUANTOVA STANDARD</div><h2>Clarity is a feature.</h2><p>No invented activity. No guaranteed returns. Just a considered foundation for your financial life.</p></div><div className="principle-list"><div><span>01</span><ShieldCheck size={19} /><b>Real sources, named</b><p>See who supplied a quote and when it was last updated.</p></div><div><span>02</span><LockKeyhole size={19} /><b>Your account stays yours</b><p>Private account records; public activity requires explicit consent.</p></div><div><span>03</span><CircleHelp size={19} /><b>Risk in plain language</b><p>Past performance is not a promise. Investments can lose value.</p></div></div></section>

      <section className="public-bottom-cta"><div><div className="public-eyebrow">YOUR NEXT STEP</div><h2>Start with a clearer view.</h2><p>Create a profile to explore the platform. No funds are moved in this environment.</p></div><button className="public-cta-button large" onClick={onSignUp}>Open an account <ArrowUpRight size={16} /></button></section>
    </main>
    <footer className="public-footer">
      <div className="public-footer-main">
        <div className="public-footer-identity"><a className="public-brand" href="#top" aria-label="Quantova Market home"><span className="brand-mark"><span /></span><span className="brand-name">Quantova<span className="brand-period">.</span></span><span className="brand-market-suffix">MARKET</span></a><p>A clearer view of global markets, portfolio tools, and your financial life.</p><span className={`footer-market-state ${cryptoStatus === "live" ? "is-live" : ""}`}><i />{cryptoStatus === "live" ? "Crypto market feed connected" : cryptoStatus === "error" ? "Crypto feed unavailable" : "Connecting to crypto feed"}</span></div>
        <div className="public-footer-column"><b>EXPLORE</b><a href="#markets">Markets</a><a href="#plans">Investing</a><a href="#approach">Our approach</a></div>
        <div className="public-footer-column"><b>YOUR ACCOUNT</b><button onClick={onSignIn}>Client sign in</button><button onClick={onSignUp}>Open an account</button></div>
        <div className="public-footer-column footer-data-column"><b>MARKET DATA</b><span>Crypto: CoinGecko API</span><span>FX: Frankfurter.app / ECB</span><span>FX rates are daily references, not live prices.</span></div>
      </div>
      <div className="public-footer-disclosure"><ShieldCheck size={15} /><p>Investing involves risk, including loss of principal. Digital asset prices can be highly volatile. Past performance does not guarantee future results. No returns are guaranteed.</p></div>
      <div className="public-footer-bottom"><span>© 2026 Quantova Market. All rights reserved.</span><span>Data is provided for information and may be delayed.</span><a href="#top">Back to top ↑</a></div>
    </footer>
  </div>;
}