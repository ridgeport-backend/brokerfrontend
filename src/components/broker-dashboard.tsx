"use client";

import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Command,
  CreditCard,
  FileDown,
  Globe2,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Send,
  Sun,
  TrendingUp,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import PublicHome, { type PublicActivity, type PublicFxRate } from "@/components/public-home";

type MarketAsset = {
  id: string;
  symbol: string;
  name: string;
  price: number | null;
  change: number | null;
  volume: number | null;
  marketCap: number | null;
  image: string;
};

type Account = {
  id: number;
  fullName: string;
  email: string;
  country: string;
  phone: string;
  createdAt: string;
};

type LedgerItem = {
  reference: string;
  kind: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  details?: string;
};

type SupportChatMessage = {
  id: number;
  senderId: number;
  senderRole: "client" | "admin";
  message: string;
  createdAt: string;
};

type Section = "Overview" | "Markets" | "Investments" | "Copy trading" | "Transactions" | "Deposit" | "Withdrawal" | "Transfer" | "Profile" | "Support" | "Admin";
type AccountRequestKind = "deposit" | "withdraw" | "transfer";
type Dialog = "signin" | "signup" | "deposit" | "withdraw" | "invest" | "transfer" | "support" | null;

const navigation: { name: Section; icon: typeof LayoutDashboard }[] = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Markets", icon: Activity },
  { name: "Investments", icon: TrendingUp },
  { name: "Copy trading", icon: ArrowLeftRight },
  { name: "Transactions", icon: Clock3 },
];

const marketGroups = ["All assets", "Crypto", "Forex", "Stocks", "Commodities", "Indices"];

const formatMoney = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: value < 1 ? 4 : 2 }).format(value);

const formatCompact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value);

export default function BrokerDashboard() {
  const [section, setSection] = useState<Section>("Overview");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<LedgerItem[]>([]);
  const [requestType, setRequestType] = useState<AccountRequestKind | null>(null);
  const [assets, setAssets] = useState<MarketAsset[]>([]);
  const [fxRates, setFxRates] = useState<PublicFxRate[]>([]);
  const [fxStatus, setFxStatus] = useState<"loading" | "live" | "error">("loading");
  const [fxRateDate, setFxRateDate] = useState<string | null>(null);
  const [activities, setActivities] = useState<PublicActivity[]>([]);
  const [activityStatus, setActivityStatus] = useState<"loading" | "ready" | "error">("loading");
  const [marketState, setMarketState] = useState<"loading" | "live" | "error">("loading");
  const [marketUpdated, setMarketUpdated] = useState<string | null>(null);
  const [marketError, setMarketError] = useState("");
  const [query, setQuery] = useState("");
  const [marketGroup, setMarketGroup] = useState("All assets");
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchAccount = async () => {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        const result = await response.json();
        if (active && response.ok && result.account) setAccount(result.account);
      } catch {
        if (active) setAccount(null);
      }
    };
    const fetchTransactions = async () => {
      try {
        const response = await fetch("/api/transactions", { cache: "no-store" });
        const result = await response.json();
        if (active && response.ok && Array.isArray(result.transactions)) setTransactions(result.transactions);
      } catch {
        if (active) setTransactions([]);
      }
    };
    void fetchAccount();
    void fetchTransactions();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const loadForex = async () => {
      try {
        const response = await fetch("/api/markets/forex", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "FX rates are temporarily unavailable.");
        if (!active) return;
        setFxRates(result.rates);
        setFxRateDate(result.rateDate);
        setFxStatus("live");
      } catch {
        if (active) setFxStatus("error");
      }
    };
    const loadActivity = async () => {
      try {
        const response = await fetch("/api/public-activity", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error("Activity feed unavailable.");
        if (!active) return;
        setActivities(result.activities);
        setActivityStatus("ready");
      } catch {
        if (active) setActivityStatus("error");
      }
    };
    void loadForex();
    void loadActivity();
    const forexInterval = window.setInterval(loadForex, 15 * 60_000);
    const activityInterval = window.setInterval(loadActivity, 60_000);
    return () => { active = false; window.clearInterval(forexInterval); window.clearInterval(activityInterval); };
  }, []);

  useEffect(() => {
    let active = true;
    const loadMarkets = async () => {
      try {
        const response = await fetch("/api/markets", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Market data is temporarily unavailable.");
        if (!active) return;
        setAssets(result.assets);
        setMarketUpdated(result.updatedAt);
        setMarketError("");
        setMarketState("live");
      } catch (error) {
        if (!active) return;
        setMarketError(error instanceof Error ? error.message : "Unable to reach the market-data provider.");
        setMarketState("error");
      }
    };
    void loadMarkets();
    const interval = window.setInterval(loadMarkets, 60_000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredAssets = useMemo(() => assets.filter((asset) => {
    const value = `${asset.name} ${asset.symbol}`.toLowerCase();
    return value.includes(query.toLowerCase());
  }), [assets, query]);

  const closeDialog = () => { setDialog(null); setFormError(""); };

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    if (dialog === "signup" && values.password !== values.confirmPassword) {
      setFormError("Passwords do not match.");
      setBusy(false);
      return;
    }
    try {
      const response = await fetch(`/api/auth/${dialog === "signup" ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not complete that request.");
      setAccount(result.account);
      setNotice(dialog === "signup" ? "Account created. Email verification is not configured in this environment." : "You are signed in.");
      closeDialog();
      const ledger = await fetch("/api/transactions", { cache: "no-store" }).then((res) => res.json());
      if (Array.isArray(ledger.transactions)) setTransactions(ledger.transactions);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to reach the account service.");
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account) { setDialog("signin"); return; }
    setFormError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    const isSupport = dialog === "support";
    const requestKind = requestType ?? (dialog === "deposit" || dialog === "withdraw" || dialog === "invest" || dialog === "transfer" ? dialog : null);
    if (!isSupport && !requestKind) {
      setFormError("Choose a request type before continuing.");
      setBusy(false);
      return;
    }
    try {
      const response = await fetch(isSupport ? "/api/support" : "/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isSupport ? values : { ...values, kind: requestKind }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not save your request.");
      if (Array.isArray(result.transactions)) setTransactions(result.transactions);
      setNotice(isSupport ? "Support request recorded." : "Request recorded as pending. No funds were moved or investment executed.");
      closeDialog();
      if (!isSupport) setSection("Transactions");
      setRequestType(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to reach the account service.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccount(null);
    setTransactions([]);
    setSection("Overview");
    setNotice("Signed out.");
  }

  const openAction = (action: Exclude<Dialog, "signin" | "signup" | "support" | null>) => {
    if (!account) { setDialog("signin"); return; }
    if (action === "invest") {
      setRequestType(null);
      setSection("Investments");
      return;
    }
    const sectionByAction: Record<AccountRequestKind, Section> = { deposit: "Deposit", withdraw: "Withdrawal", transfer: "Transfer" };
    setDialog(null);
    setRequestType(action);
    setSection(sectionByAction[action]);
  };

  function toggleWatch(symbol: string) {
    setWatchlist((current) => current.includes(symbol) ? current.filter((value) => value !== symbol) : [...current, symbol]);
  }

  const changeSection = (next: Section) => {
    const requestKindBySection: Partial<Record<Section, AccountRequestKind>> = { Deposit: "deposit", Withdrawal: "withdraw", Transfer: "transfer" };
    setSection(next);
    setRequestType(requestKindBySection[next] ?? null);
    setDialog(null);
    setMobileNav(false);
  };

  if (!account && section === "Overview") {
    return <div className={`public-home-frame theme-${theme}`}>
      <PublicHome
        assets={assets}
        cryptoStatus={marketState}
        cryptoUpdatedAt={marketUpdated}
        fxRates={fxRates}
        fxStatus={fxStatus}
        fxRateDate={fxRateDate}
        activities={activities}
        activityStatus={activityStatus}
        theme={theme}
        onSignIn={() => setDialog("signin")}
        onSignUp={() => setDialog("signup")}
        onMarkets={() => changeSection("Markets")}
        onInvestments={() => changeSection("Investments")}
        onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      />
      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button className="icon-button toast-close" onClick={() => setNotice("")} aria-label="Dismiss"><X size={14} /></button></div>}
      {dialog && <RequestDialog type={dialog} account={account} busy={busy} error={formError} onClose={closeDialog} onAuth={submitAuth} onRequest={submitRequest} onSwitch={setDialog} />}
    </div>;
  }

  return (
    <div className={`app-frame theme-${theme}`}>
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><span /></div>
          <span className="brand-name">Quantova<span className="brand-period">.</span></span><span className="brand-market-suffix">MARKET</span>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={18} /></button>
        </div>
        <div className="workspace-switcher">
          <div className="workspace-avatar">{account ? account.fullName.slice(0, 1).toUpperCase() : "A"}</div>
          <div className="workspace-copy"><strong>{account?.fullName ?? "Personal account"}</strong><span>{account ? "Individual" : "Sign in to continue"}</span></div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">Workspace</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${section === name ? "nav-active" : ""}`} onClick={() => changeSection(name)}>
              <Icon size={17} strokeWidth={1.8} /><span>{name}</span>
              {name === "Transactions" && transactions.length > 0 && <span className="nav-count">{transactions.length}</span>}
            </button>
          ))}
        </nav>
        <div className="nav-label nav-label-spaced">Account</div>
        <nav className="primary-nav" aria-label="Account navigation">
          <button className={`nav-item ${section === "Profile" ? "nav-active" : ""}`} onClick={() => changeSection("Profile")}><UserRound size={17} strokeWidth={1.8} /><span>Profile & security</span></button>
          <button className={`nav-item ${section === "Deposit" ? "nav-active" : ""}`} onClick={() => changeSection("Deposit")}><ArrowDownLeft size={17} strokeWidth={1.8} /><span>Deposit</span></button>
          <button className={`nav-item ${section === "Withdrawal" ? "nav-active" : ""}`} onClick={() => changeSection("Withdrawal")}><ArrowUpRight size={17} strokeWidth={1.8} /><span>Withdrawal</span></button>
          <button className={`nav-item ${section === "Transfer" ? "nav-active" : ""}`} onClick={() => changeSection("Transfer")}><ArrowLeftRight size={17} strokeWidth={1.8} /><span>Transfer</span></button>
          <button className={`nav-item ${section === "Support" ? "nav-active" : ""}`} onClick={() => changeSection("Support")}><CircleHelp size={17} strokeWidth={1.8} /><span>Help & support</span></button>
          <button className={`nav-item ${section === "Admin" ? "nav-active" : ""}`} onClick={() => changeSection("Admin")}><ShieldCheck size={17} strokeWidth={1.8} /><span>Administration</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="security-note"><span className="security-icon"><LockKeyhole size={15} /></span><div><strong>Security first</strong><span>Protected by encryption</span></div><ChevronDown size={14} /></div>
          <button className="user-card" onClick={() => account ? void logout() : setDialog("signin")}>
            <div className="user-avatar">{account ? account.fullName.slice(0, 1).toUpperCase() : "?"}</div>
            <div className="workspace-copy"><strong>{account?.fullName ?? "Guest session"}</strong><span>{account?.email ?? "Sign in or create account"}</span></div>
            {account ? <LogOut size={16} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{section}</strong></div>
          <div className="topbar-tools">
            <button className="search-trigger" onClick={() => setSearchOpen(true)}><Search size={16} /><span>Search markets</span><kbd><Command size={11} /> K</kbd></button>
            <button className="icon-button theme-toggle" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice("No new notifications.")}><Bell size={17} /><i /></button>
            {!account && <button className="top-signin" onClick={() => setDialog("signin")}>Sign in</button>}
            {account && <button className="account-chip" onClick={() => changeSection("Profile")}><span className="user-avatar tiny">{account.fullName.slice(0, 1).toUpperCase()}</span><ChevronDown size={14} /></button>}
          </div>
        </header>

        <div className="content-wrap">
          <div className="welcome-row">
            <div><div className="eyebrow"><span className="status-dot" /> PRIVATE CLIENT PLATFORM</div><h1>{section === "Overview" ? <>A clearer view of<br className="mobile-break" /> your <em>financial world.</em></> : section}</h1><p className="page-subtitle">{section === "Overview" ? "Your markets, account, and next move. All in one place." : sectionDescription(section)}</p></div>
            <div className="welcome-actions"><button className="button button-secondary" onClick={() => changeSection("Support")}><CircleHelp size={16} /> Get support</button><button className="button button-primary" onClick={() => account ? openAction("deposit") : setDialog("signup")}><Plus size={16} /> {account ? "Add funds" : "Open an account"}</button></div>
          </div>

          {section === "Overview" && <Overview
            account={account} assets={assets.slice(0, 4)} transactions={transactions.slice(0, 4)}
            marketState={marketState} marketUpdated={marketUpdated} marketError={marketError}
            watchlist={watchlist} onAction={openAction} onSection={changeSection} onWatch={toggleWatch}
          />}
          {section === "Markets" && <Markets assets={filteredAssets} query={query} setQuery={setQuery} group={marketGroup} setGroup={setMarketGroup} state={marketState} updated={marketUpdated} error={marketError} watchlist={watchlist} onWatch={toggleWatch} />}
          {section === "Investments" && <Marketplace onInvest={() => openAction("invest")} />}
          {section === "Deposit" && requestType === "deposit" && <AccountActionPage kind="deposit" busy={busy} error={formError} onSubmit={submitRequest} onBack={() => changeSection("Overview")} />}
          {section === "Withdrawal" && requestType === "withdraw" && <AccountActionPage kind="withdraw" busy={busy} error={formError} onSubmit={submitRequest} onBack={() => changeSection("Overview")} />}
          {section === "Transfer" && requestType === "transfer" && <AccountActionPage kind="transfer" busy={busy} error={formError} onSubmit={submitRequest} onBack={() => changeSection("Overview")} />}
          {section === "Copy trading" && <CopyTrading account={account} onSignIn={() => setDialog("signin")} />}
          {section === "Transactions" && <Transactions account={account} items={transactions} onSignIn={() => setDialog("signin")} />}
          {section === "Profile" && <Profile account={account} onSignIn={() => setDialog("signin")} onNotice={setNotice} />}
          {section === "Profile" && account && <ActivityConsentSetting onNotice={setNotice} />}
          {section === "Support" && <Support account={account} onTicket={() => setDialog("support")} onSignIn={() => setDialog("signin")} />}
          {section === "Admin" && <Admin account={account} />}
          <footer className="page-footer">
            <div className="page-footer-brand"><span className="brand-mark"><span /></span><span><strong>Quantova Market</strong><small>CLIENT PLATFORM</small></span></div>
            <p className="page-footer-risk">Investing involves risk, including loss of principal. Market data may be delayed; no returns are guaranteed.</p>
            <div className="page-footer-meta"><button onClick={() => setDialog("support")}>Support</button><a href="#legal" onClick={(event) => { event.preventDefault(); setNotice("Risk disclosures are being configured for this environment."); }}>Risk disclosures</a><a href="#privacy" onClick={(event) => { event.preventDefault(); setNotice("Privacy policy is being configured for this environment."); }}>Privacy</a><span className={`footer-status ${marketState === "live" ? "footer-live" : ""}`}><i />{marketState === "live" ? "Market data connected" : marketState === "error" ? "Market feed unavailable" : "Connecting to markets"}</span></div>
            <span className="page-footer-copy">© 2026 Quantova Market</span>
          </footer>
        </div>
      </main>

      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button className="icon-button toast-close" onClick={() => setNotice("")} aria-label="Dismiss"><X size={14} /></button></div>}
      {dialog && <RequestDialog
        type={dialog} account={account} busy={busy} error={formError} onClose={closeDialog}
        onAuth={submitAuth} onRequest={submitRequest} onSwitch={setDialog}
      />}
      {searchOpen && <SearchDialog assets={assets} onClose={() => setSearchOpen(false)} onOpenMarkets={() => { setSearchOpen(false); changeSection("Markets"); }} />}
    </div>
  );
}

function sectionDescription(section: Section) {
  const descriptions: Record<Section, string> = {
    Overview: "Your markets, account, and next move. All in one place.",
    Markets: "Explore live market data from connected providers.",
    Investments: "Review investment products and their verified terms.",
    Deposit: "Request a cryptocurrency deposit. Payment rails are not connected.",
    Withdrawal: "Review a withdrawal request. No funds move until verified rails are connected.",
    Transfer: "Record a transfer request for operations review.",
    "Copy trading": "Research strategies. Past performance never guarantees future results.",
    Transactions: "A searchable record of account requests and activity.",
    Profile: "Manage your personal information, verification, and security.",
    Support: "Get help with your account or contact our support team.",
    Admin: "Restricted platform administration and oversight.",
  };
  return descriptions[section];
}

function AccountActionPage({ kind, busy, error, onSubmit, onBack }: {
  kind: AccountRequestKind; busy: boolean; error: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onBack: () => void;
}) {
  const isDeposit = kind === "deposit";
  const isWithdrawal = kind === "withdraw";
  const title = isDeposit ? "Crypto deposit" : isWithdrawal ? "Withdrawal request" : "Transfer request";
  const description = isDeposit
    ? "Select a crypto asset and record a deposit request. No bank-transfer option is available here."
    : isWithdrawal
      ? "Choose a destination type and submit a request for review. No funds are moved in this environment."
      : "Record an internal transfer enquiry for review. Transfer execution is not connected.";

  return <div className="account-action-grid page-stack">
    <section className="panel account-action-panel">
      <button className="text-button account-back-link" onClick={onBack}><ArrowDownLeft size={14} /> Back to overview</button>
      <div className="account-action-heading"><div className="eyebrow small-eyebrow">ACCOUNT SERVICES</div><span className="status-pill status-review"><i /> Provider not connected</span></div>
      <h2>{title}</h2><p>{description}</p>
      <form className="account-action-form" onSubmit={onSubmit}>
        {isDeposit && <label>Crypto asset<select name="asset" required defaultValue="BTC"><option value="BTC">Bitcoin (BTC)</option><option value="ETH">Ethereum (ETH)</option><option value="USDT">Tether (USDT)</option><option value="USDC">USD Coin (USDC)</option><option value="SOL">Solana (SOL)</option><option value="XRP">XRP</option></select></label>}
        {isWithdrawal && <label>Withdrawal destination<select name="destinationType" required defaultValue="crypto_wallet"><option value="crypto_wallet">Crypto wallet · provider not connected</option><option value="bank_account">Verified bank account · provider not connected</option></select></label>}
        {kind === "transfer" && <label>Recipient account reference<input name="details" required minLength={3} maxLength={120} placeholder="Quantova account reference" /></label>}
        <label>Request amount<div className="amount-currency-field"><input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" /><select name="currency" aria-label="Request currency" defaultValue="USD"><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option></select></div></label>
        {isDeposit && <div className="account-action-warning"><LockKeyhole size={15} /><span>No deposit address or network is configured. Do not send cryptocurrency. This records an enquiry only.</span></div>}
        {isWithdrawal && <div className="account-action-warning"><ShieldCheck size={15} /><span>Withdrawals require verified ownership, security checks, and a connected payment provider before processing.</span></div>}
        {kind === "transfer" && <div className="account-action-warning"><ArrowLeftRight size={15} /><span>Transfers are recorded for review only. No balance is debited or credited.</span></div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button button-primary account-submit" type="submit" disabled={busy}>{busy ? "Submitting…" : `Submit ${isDeposit ? "deposit" : isWithdrawal ? "withdrawal" : "transfer"} request`}<ArrowUpRight size={15} /></button>
      </form>
    </section>
    <aside className="account-action-aside">
      <div className="account-action-aside-mark"><ShieldCheck size={17} /></div>
      <div className="eyebrow small-eyebrow">REQUEST STATUS</div>
      <strong>Awaiting provider setup</strong>
      <p>Every submitted request receives a unique reference and appears in your transaction history as pending review.</p>
      <button className="text-button" onClick={() => onBack()}>Return to overview <ArrowUpRight size={14} /></button>
    </aside>
  </div>;
}

function Overview({ account, assets, transactions, marketState, marketUpdated, marketError, watchlist, onAction, onSection, onWatch }: {
  account: Account | null; assets: MarketAsset[]; transactions: LedgerItem[]; marketState: string; marketUpdated: string | null; marketError: string; watchlist: string[];
  onAction: (action: "deposit" | "withdraw" | "invest" | "transfer") => void; onSection: (section: Section) => void; onWatch: (symbol: string) => void;
}) {
  return <>
    <div className="metric-grid">
      <section className="balance-card metric-card"><div className="metric-head"><span>ACCOUNT BALANCE</span><button aria-label="Balance information" title="Balances appear after account verification and ledger funding."><MoreHorizontal size={19} /></button></div><div className="balance-main"><strong>{account ? "--" : "— — —"}</strong><span className="balance-lock"><LockKeyhole size={14} /> {account ? "Funding not connected" : "Sign in to view"}</span></div><div className="balance-breakdown"><div><span>Available</span><strong>—</strong></div><div><span>Invested</span><strong>—</strong></div><div><span>Performance</span><strong>—</strong></div></div><div className="balance-foot"><span>Verified account ledger</span><span className="unfunded"><i /> Not funded</span></div></section>
      <section className="metric-card performance-card"><div className="metric-head"><span>PORTFOLIO PERFORMANCE</span><button aria-label="Performance options"><MoreHorizontal size={19} /></button></div><div className="empty-chart"><div className="chart-icon"><Activity size={19} /></div><strong>No portfolio data yet</strong><span>Performance will appear when verified account activity is available.</span><div className="chart-tabs"><span>1D</span><span>1W</span><span>1M</span><span>3M</span><span>1Y</span><span>ALL</span></div></div></section>
      <section className="metric-card allocation-card"><div className="metric-head"><span>PORTFOLIO ALLOCATION</span><button aria-label="Allocation options"><MoreHorizontal size={19} /></button></div><div className="allocation-empty"><div className="allocation-ring"><div><span>—</span><small>allocated</small></div></div><div className="allocation-legend"><span><i className="legend-emerald" />Cash <b>—</b></span><span><i className="legend-blue" />Equities <b>—</b></span><span><i className="legend-gold" />Digital assets <b>—</b></span></div></div><div className="quiet-note">Allocation requires confirmed holdings.</div></section>
    </div>

    <div className="action-strip"><div className="action-intro"><span className="action-icon"><Sparkles size={16} /></span><div><strong>What would you like to do?</strong><span>Account actions require sign-in and provider verification.</span></div></div><div className="quick-actions"><button onClick={() => onAction("deposit")}><ArrowDownLeft size={16} /><span>Deposit</span></button><button onClick={() => onAction("withdraw")}><ArrowUpRight size={16} /><span>Withdraw</span></button><button onClick={() => onAction("invest")}><TrendingUp size={16} /><span>Invest</span></button><button onClick={() => onAction("transfer")}><ArrowLeftRight size={16} /><span>Transfer</span></button></div></div>

    <div className="section-grid">
      <section className="panel market-panel"><div className="panel-heading"><div><div className="eyebrow small-eyebrow">MARKET SNAPSHOT</div><h2>In the market</h2></div><button className="text-button" onClick={() => onSection("Markets")}>View markets <ArrowUpRight size={14} /></button></div><div className="market-state-line"><span className={`feed-indicator ${marketState === "live" ? "feed-live" : ""}`} />{marketState === "live" ? `Live data · CoinGecko · ${marketUpdated ? new Date(marketUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}` : marketState === "error" ? marketError : "Connecting to market data…"}</div>
        <div className="asset-list">{assets.length > 0 ? assets.map((asset) => <AssetRow key={asset.id} asset={asset} watching={watchlist.includes(asset.symbol)} onWatch={onWatch} />) : <div className="empty-inline"><Activity size={17} />{marketState === "error" ? "Live prices unavailable. Retry in a moment." : "Fetching live quotes from the provider…"}</div>}</div><div className="data-source-note"><Globe2 size={13} /> Crypto data from CoinGecko API. Not investment advice.</div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><div className="eyebrow small-eyebrow">ACCOUNT ACTIVITY</div><h2>Latest activity</h2></div><button className="text-button" onClick={() => onSection("Transactions")}>View all <ArrowUpRight size={14} /></button></div>
        {transactions.length ? <div className="recent-transactions">{transactions.map((item) => <TransactionRow key={item.reference} item={item} />)}</div> : <div className="empty-activity"><div className="activity-empty-icon"><Clock3 size={18} /></div><strong>{account ? "Nothing to show yet" : "Your activity, in one place"}</strong><span>{account ? "Account activity will appear here after a request is submitted." : "Sign in to see requests and account history."}</span></div>}
        <div className="activity-consent"><div><ShieldCheck size={14} /><span>Client activity</span><small>Private by default · No shareable completed activity</small></div><span className="text-muted">Private</span></div>
      </section>
    </div>
    <div className="notice-band"><div className="notice-badge"><ShieldCheck size={16} /></div><div><strong>Built around clarity, not promises.</strong><span>Market data may be delayed. Investments can fall in value. No investment returns are guaranteed.</span></div><button onClick={() => onSection("Investments")}>View disclosures <ArrowUpRight size={14} /></button></div>
  </>;
}

function AssetRow({ asset, watching, onWatch }: { asset: MarketAsset; watching: boolean; onWatch: (symbol: string) => void }) {
  return <div className="asset-row"><div className="asset-identity"><img src={asset.image} alt="" /><div><strong>{asset.name}</strong><span>{asset.symbol.toUpperCase()}</span></div></div><div className="asset-numbers"><strong>{asset.price === null ? "—" : formatMoney(asset.price)}</strong><span className={asset.change === null ? "text-muted" : asset.change >= 0 ? "positive" : "negative"}>{asset.change === null ? "—" : `${asset.change >= 0 ? "+" : ""}${asset.change.toFixed(2)}%`}</span></div><button className={`watch-button ${watching ? "watching" : ""}`} aria-label={watching ? `Remove ${asset.name} from watchlist` : `Add ${asset.name} to watchlist`} title={watching ? "Remove from watchlist" : "Add to watchlist"} onClick={() => onWatch(asset.symbol)}><Bookmark size={15} fill={watching ? "currentColor" : "none"} /></button></div>;
}

function Markets({ assets, query, setQuery, group, setGroup, state, updated, error, watchlist, onWatch }: {
  assets: MarketAsset[]; query: string; setQuery: (value: string) => void; group: string; setGroup: (value: string) => void; state: string; updated: string | null; error: string; watchlist: string[]; onWatch: (symbol: string) => void;
}) {
  return <div className="page-stack"><div className="market-overview-bar"><div className="overview-stat"><span>FEED STATUS</span><strong><i className={`feed-indicator ${state === "live" ? "feed-live" : ""}`} />{state === "live" ? "Live" : state === "error" ? "Unavailable" : "Connecting"}</strong></div><div className="overview-stat"><span>LAST UPDATED</span><strong>{updated ? new Date(updated).toLocaleString() : "No quote received"}</strong></div><div className="overview-stat"><span>DATA PROVIDER</span><strong>CoinGecko API</strong></div></div>
    <section className="panel full-panel"><div className="market-tools"><div className="filter-tabs">{marketGroups.map((item) => <button key={item} className={group === item ? "filter-active" : ""} onClick={() => setGroup(item)}>{item}</button>)}</div><label className="market-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assets" /></label></div>
      {group !== "All assets" && group !== "Crypto" ? <div className="provider-needed"><Globe2 size={20} /><strong>{group} feed not connected</strong><span>Connect a licensed market-data provider to display live {group.toLowerCase()} quotes. No placeholder prices are shown.</span></div> : <div className="market-table-wrap"><table className="market-table"><thead><tr><th>ASSET</th><th>PRICE (USD)</th><th>24H CHANGE</th><th>24H VOLUME</th><th>MARKET CAP</th><th></th></tr></thead><tbody>{assets.map((asset) => <tr key={asset.id}><td><div className="asset-identity"><img src={asset.image} alt="" /><div><strong>{asset.name}</strong><span>{asset.symbol.toUpperCase()}</span></div></div></td><td>{asset.price === null ? "—" : formatMoney(asset.price)}</td><td className={asset.change === null ? "text-muted" : asset.change >= 0 ? "positive" : "negative"}>{asset.change === null ? "—" : `${asset.change >= 0 ? "+" : ""}${asset.change.toFixed(2)}%`}</td><td>{asset.volume === null ? "—" : `$${formatCompact(asset.volume)}`}</td><td>{asset.marketCap === null ? "—" : `$${formatCompact(asset.marketCap)}`}</td><td><button className={`watch-button ${watchlist.includes(asset.symbol) ? "watching" : ""}`} onClick={() => onWatch(asset.symbol)} aria-label="Toggle watchlist"><Bookmark size={15} fill={watchlist.includes(asset.symbol) ? "currentColor" : "none"} /></button></td></tr>)}</tbody></table>{assets.length === 0 && <div className="provider-needed"><Activity size={20} /><strong>{state === "error" ? "Live feed unavailable" : "Waiting for live quotes"}</strong><span>{error || "Quotes are refreshed automatically every 60 seconds."}</span></div>}</div>}
      <div className="data-source-note"><Globe2 size={13} /> Prices, market capitalization, and trading volume supplied by CoinGecko. Refreshes every 60 seconds. Crypto markets are volatile.</div>
    </section><div className="chart-placeholder panel"><div className="chart-placeholder-icon"><TrendingUp size={19} /></div><div><strong>Historical chart feed not connected</strong><span>Candlestick history requires a charting provider and API entitlement. No simulated price series is displayed.</span></div></div></div>;
}

function Marketplace({ onInvest }: { onInvest: () => void }) {
  const categories = [
    { title: "Digital assets", label: "CRYPTO STRATEGIES", color: "mint", icon: "₿" },
    { title: "Managed portfolios", label: "DISCRETIONARY", color: "coral", icon: "◈" },
    { title: "Income strategies", label: "FIXED INCOME", color: "gold", icon: "↗" },
  ];
  return <div className="page-stack"><div className="disclosure-strip"><ShieldCheck size={17} /><span>Product terms are not yet configured for this platform. We do not display unverified returns or accept investment instructions until the product, custody, and regulatory controls are connected.</span></div><div className="product-grid">{categories.map((category) => <article className="product-card" key={category.title}><div className={`product-mark ${category.color}`}>{category.icon}</div><div className="product-label">{category.label}</div><h2>{category.title}</h2><p>Verified documentation, eligibility criteria, fees, and risk disclosures will be shown here before any investment decision.</p><div className="product-terms"><span>Target return <b>Not configured</b></span><span>Minimum <b>Not configured</b></span><span>Duration <b>Not configured</b></span></div><button className="button button-secondary product-button" onClick={onInvest}>Review eligibility <ArrowUpRight size={15} /></button></article>)}</div><div className="notice-band"><div className="notice-badge"><LockKeyhole size={16} /></div><div><strong>Investment functionality is currently locked.</strong><span>Funding, custody, and licensed product documentation must be configured before this marketplace can accept orders.</span></div></div></div>;
}

function CopyTrading({ account, onSignIn }: { account: Account | null; onSignIn: () => void }) {
  return <div className="page-stack"><div className="disclosure-strip"><ShieldCheck size={17} /><span>Historical performance does not guarantee future results. Copy trading carries significant risk, including loss of capital.</span></div><section className="panel copy-empty"><div className="copy-graphic"><div className="copy-orbit orbit-one" /><div className="copy-orbit orbit-two" /><div className="copy-center"><ArrowLeftRight size={23} /></div></div><div className="eyebrow small-eyebrow">COPY TRADING</div><h2>Research comes before copying.</h2><p>Trader profiles, verified performance history, drawdown, risk scores, and follower counts require a connected execution and performance provider. We don’t publish invented trader records.</p><div className="copy-proof-points"><span><Check size={14} /> Verified performance only</span><span><Check size={14} /> Transparent risk metrics</span><span><Check size={14} /> Adjustable exposure controls</span></div><button className="button button-primary" onClick={account ? () => window.alert("Trader data provider is not configured.") : onSignIn}>{account ? "Provider not connected" : "Sign in to manage copying"}</button></section></div>;
}

function Transactions({ account, items, onSignIn }: { account: Account | null; items: LedgerItem[]; onSignIn: () => void }) {
  const [filter, setFilter] = useState("All activity");
  const [search, setSearch] = useState("");
  const filtered = items.filter((item) => (filter === "All activity" || item.kind.toLowerCase().includes(filter.toLowerCase())) && `${item.reference} ${item.kind} ${item.status}`.toLowerCase().includes(search.toLowerCase()));
  const exportCsv = () => {
    if (!filtered.length) return;
    const rows = [["Reference", "Type", "Amount", "Currency", "Status", "Created at"], ...filtered.map((item) => [item.reference, item.kind, String(item.amount), item.currency, item.status, item.createdAt])];
    const blob = new Blob([rows.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "quantova-transactions.csv"; link.click(); URL.revokeObjectURL(link.href);
  };
  return <div className="page-stack"><div className="panel transaction-panel"><div className="transaction-toolbar"><div className="filter-tabs">{["All activity", "Deposit", "Withdraw", "Invest", "Transfer"].map((item) => <button key={item} className={filter === item ? "filter-active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="transaction-tools"><label className="market-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" /></label><button className="button button-secondary export-button" onClick={exportCsv} disabled={!filtered.length}><FileDown size={15} /> Export CSV</button></div></div>{!account ? <div className="provider-needed"><LockKeyhole size={20} /><strong>Sign in to view your ledger</strong><span>Transaction history is private and linked to your verified account.</span><button className="button button-primary" onClick={onSignIn}>Sign in</button></div> : filtered.length ? <div className="transaction-table-wrap"><table className="market-table transaction-table"><thead><tr><th>REFERENCE</th><th>TYPE</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.reference}><td className="reference-cell">{item.reference}</td><td>{item.kind}</td><td>{formatMoney(item.amount, item.currency)}</td><td><span className="status-pill status-pending"><i />{item.status}</span></td><td>{new Date(item.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <div className="provider-needed"><Clock3 size={20} /><strong>No matching transactions</strong><span>There are no recorded transactions matching these filters.</span></div>}</div><div className="ledger-note"><ShieldCheck size={15} /> Each request is recorded with a unique reference. Pending requests do not represent completed payments or trades.</div></div>;
}

function Profile({ account, onSignIn, onNotice }: { account: Account | null; onSignIn: () => void; onNotice: (message: string) => void }) {
  if (!account) return <LockedPanel title="Your private profile" message="Sign in to view personal details and account security." onSignIn={onSignIn} />;
  return <div className="page-stack"><section className="profile-hero panel"><div className="profile-avatar">{account.fullName.slice(0, 1).toUpperCase()}</div><div><span className="eyebrow small-eyebrow">PERSONAL ACCOUNT</span><h2>{account.fullName}</h2><p>Client ID AST-{String(account.id).padStart(6, "0")}</p></div><span className="verification-badge"><Clock3 size={13} /> Verification pending</span></section><div className="profile-grid"><section className="panel profile-panel"><div className="panel-heading"><div><div className="eyebrow small-eyebrow">PERSONAL DETAILS</div><h2>Profile information</h2></div><button className="icon-button" title="Edit profile" onClick={() => onNotice("Profile editing is disabled until identity and contact verification are configured.")}><Settings2 size={16} /></button></div><ProfileLine label="Full name" value={account.fullName} /><ProfileLine label="Email address" value={account.email} /><ProfileLine label="Phone number" value={account.phone || "Not provided"} /><ProfileLine label="Country of residence" value={account.country || "Not provided"} /><ProfileLine label="Account type" value="Individual" /><ProfileLine label="Preferred currency" value="USD" /><ProfileLine label="Created" value={new Date(account.createdAt).toLocaleDateString()} /></section><section className="panel profile-panel"><div className="eyebrow small-eyebrow">SECURITY & VERIFICATION</div><h2>Account protection</h2><div className="setting-row"><div className="setting-symbol"><ShieldCheck size={16} /></div><div><strong>Identity verification</strong><span>Not yet connected to a KYC provider</span></div><span className="status-pill status-review">Pending</span></div><div className="setting-row"><div className="setting-symbol"><LockKeyhole size={16} /></div><div><strong>Two-factor authentication</strong><span>Authenticator setup provider not configured</span></div><button className="text-button" onClick={() => onNotice("2FA setup requires an authenticator provider configuration.")}>Set up</button></div><div className="setting-row"><div className="setting-symbol"><CreditCard size={16} /></div><div><strong>Payment methods</strong><span>No payment provider connected</span></div><span className="text-muted">None</span></div><div className="setting-row"><div className="setting-symbol"><Activity size={16} /></div><div><strong>Login history</strong><span>Session history is stored server-side</span></div><span className="text-muted">Available</span></div></section></div></div>;
}

function ProfileLine({ label, value }: { label: string; value: string }) { return <div className="profile-line"><span>{label}</span><strong>{value}</strong></div>; }

function ActivityConsentSetting({ onNotice }: { onNotice: (message: string) => void }) {
  const [optedIn, setOptedIn] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/profile/activity-consent", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (active && response.ok) setOptedIn(result.optedIn === true);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function updateConsent() {
    setSaving(true);
    try {
      const response = await fetch("/api/profile/activity-consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optedIn: !optedIn }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your preference.");
      setOptedIn(result.optedIn);
      onNotice(result.optedIn ? "Consent saved. Only completed activity can appear publicly." : "Consent withdrawn. Future activity will stay private.");
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "Could not save your preference.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="panel profile-panel activity-sharing-panel"><div className="eyebrow small-eyebrow">PRIVACY PREFERENCE</div><h2>Public activity ribbon</h2><div className="setting-row"><div className="setting-symbol"><ShieldCheck size={16} /></div><div><strong>Share completed activity</strong><span>Type, amount, and date only. Your name and client ID stay private; pending requests are never shown.</span></div><button className={`switch ${optedIn ? "switch-on" : ""}`} role="switch" aria-checked={optedIn} aria-label="Share completed activity publicly" disabled={saving} onClick={() => void updateConsent()}><span /></button></div></section>;
}

function SupportChat({ account, onSignIn }: { account: Account | null; onSignIn: () => void }) {
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [conversationStatus, setConversationStatus] = useState("New conversation");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!account) { setLoading(false); return; }
    let active = true;
    const loadMessages = async () => {
      try {
        const response = await fetch("/api/support/chat", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Support chat is temporarily unavailable.");
        if (!active) return;
        setMessages(result.messages);
        setConversationStatus(result.conversation?.status ?? "New conversation");
        setError("");
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load support messages.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadMessages();
    const interval = window.setInterval(loadMessages, 8000);
    return () => { active = false; window.clearInterval(interval); };
  }, [account?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send your message.");
      setMessages(result.messages);
      setConversationStatus(result.conversation?.status ?? "Open");
      setDraft("");
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  if (!account) return <LockedPanel title="Private support chat" message="Sign in to start a private conversation with the Quantova support team." onSignIn={onSignIn} />;

  return <section className="panel support-chat-panel">
    <header className="support-chat-header"><div className="support-chat-heading"><span className="support-chat-icon"><MessageCircle size={18} /></span><div><div className="eyebrow small-eyebrow">PRIVATE SUPPORT</div><h2>Chat with Quantova</h2><p>Messages are saved to your account and routed to the support inbox.</p></div></div><span className="chat-status"><i />{conversationStatus}</span></header>
    <div className="support-chat-log" role="log" aria-live="polite" aria-label="Support conversation">
      {loading ? <div className="chat-empty"><span className="chat-loading-mark"><MessageCircle size={18} /></span><strong>Loading your conversation</strong><span>Your private support thread is being retrieved.</span></div>
        : messages.length === 0 ? <div className="chat-empty"><span className="chat-loading-mark"><MessageCircle size={18} /></span><strong>Start a conversation</strong><span>Your message will be saved to the support queue. Replies from an authorized support admin will appear here.</span></div>
          : messages.map((message) => <article className={`chat-message ${message.senderRole === "client" ? "chat-message-client" : "chat-message-admin"}`} key={message.id}><div className="chat-message-meta"><strong>{message.senderRole === "client" ? "You" : "Quantova Support"}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time></div><p>{message.message}</p></article>)}
      <div ref={bottomRef} />
    </div>
    <form className="support-chat-compose" onSubmit={sendMessage}><label className="sr-only" htmlFor="support-message">Your message</label><textarea id="support-message" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={2} placeholder="Write a message to support…" required /><div className="support-chat-compose-footer"><span>{error || "Private conversation · Up to 2,000 characters"}</span><button className="button button-primary" type="submit" disabled={sending || !draft.trim()}>{sending ? "Sending…" : "Send message"}<Send size={14} /></button></div></form>
  </section>;
}

function Support({ account, onTicket, onSignIn }: { account: Account | null; onTicket: () => void; onSignIn: () => void }) {
  return <div className="page-stack"><section className="support-hero"><div className="support-emblem"><MessageCircle size={21} /></div><div><div className="eyebrow small-eyebrow">QUANTOVA CLIENT CARE</div><h2>We’re here to help.</h2><p>Start a private conversation or browse common account questions.</p></div>{account && <button className="button button-secondary" onClick={onTicket}>Open a formal ticket<ArrowUpRight size={14} /></button>}</section><div className="support-chat-layout"><SupportChat account={account} onSignIn={onSignIn} /><section className="panel support-panel"><div className="eyebrow small-eyebrow">HELP CENTER</div><h2>Common questions</h2><details><summary>When will my account be verified?<ChevronDown size={15} /></summary><p>Identity verification is not yet connected. Do not send sensitive identity documents through this chat.</p></details><details><summary>Are market prices real-time?<ChevronDown size={15} /></summary><p>Crypto quotes are requested from CoinGecko and refreshed each minute. Forex rates are dated daily references from Frankfurter/ECB.</p></details><details><summary>Can I deposit or withdraw funds?<ChevronDown size={15} /></summary><p>You can submit a request for review. Payment rails are not connected, so no funds are moved.</p></details><div className="support-response-note"><ShieldCheck size={14} /> Replies appear here when an authorized support admin responds.</div></section></div></div>;
}

function Admin({ account }: { account: Account | null }) {
  return <div className="page-stack"><div className="disclosure-strip"><ShieldCheck size={17} /><span>Administrative actions require a separately provisioned administrator role. Client accounts cannot access platform controls.</span></div><section className="panel admin-lock"><div className="admin-lock-icon"><LockKeyhole size={21} /></div><div className="eyebrow small-eyebrow">RESTRICTED AREA</div><h2>Administrator access only</h2><p>{account ? "Your current account does not have an administrator role." : "Sign in with an authorized administrator account to continue."}</p><div className="admin-capabilities"><span>Client & KYC review</span><span>Transaction oversight</span><span>Audit log</span><span>Support queue</span></div><span className="admin-foot"><ShieldCheck size={14} /> No admin accounts are provisioned in this environment.</span></section></div>;
}

function LockedPanel({ title, message, onSignIn }: { title: string; message: string; onSignIn: () => void }) {
  return <section className="panel locked-panel"><div className="admin-lock-icon"><LockKeyhole size={21} /></div><h2>{title}</h2><p>{message}</p><button className="button button-primary" onClick={onSignIn}>Sign in</button></section>;
}

function TransactionRow({ item }: { item: LedgerItem }) {
  const Icon = item.kind.toLowerCase().includes("withdraw") ? ArrowUpRight : item.kind.toLowerCase().includes("deposit") ? ArrowDownLeft : TrendingUp;
  return <div className="recent-transaction"><span className="recent-icon"><Icon size={15} /></span><div className="recent-copy"><strong>{item.kind}</strong><span>{item.reference}</span>{item.details && <small className="recent-details">{item.details}</small>}</div><div className="recent-amount"><strong>{formatMoney(item.amount, item.currency)}</strong><span className="status-pill status-pending"><i />{item.status}</span></div></div>;
}

function RequestDialog({ type, account, busy, error, onClose, onAuth, onRequest, onSwitch }: {
  type: Exclude<Dialog, null>; account: Account | null; busy: boolean; error: string; onClose: () => void; onAuth: (event: FormEvent<HTMLFormElement>) => void; onRequest: (event: FormEvent<HTMLFormElement>) => void; onSwitch: (dialog: Dialog) => void;
}) {
  const isAuth = type === "signin" || type === "signup";
  const isSignup = type === "signup";
  const isSupport = type === "support";
  const titles: Record<Exclude<Dialog, null>, string> = { signin: "Welcome back", signup: "Create your account", deposit: "Deposit request", withdraw: "Withdrawal request", invest: "Investment enquiry", transfer: "Transfer enquiry", support: "Contact support" };
  const descriptions: Record<Exclude<Dialog, null>, string> = { signin: "Sign in to access your private account.", signup: "Start with a secure personal account.", deposit: "Record a request for review. No funds move in this environment.", withdraw: "Withdrawal processing is unavailable until verified payment rails are connected.", invest: "Investment orders are disabled until regulated products are configured.", transfer: "Internal transfers are disabled until account ledger services are connected.", support: "Tell us what you need help with." };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><button className="icon-button dialog-close" aria-label="Close" onClick={onClose}><X size={17} /></button><div className="dialog-brand"><div className="brand-mark"><span /></div><span className="brand-name">Quantova<span className="brand-period">.</span></span><span className="brand-market-suffix">MARKET</span></div><div className="dialog-eyebrow">{isAuth ? "SECURE CLIENT PORTAL" : "ACCOUNT SERVICE"}</div><h2 id="dialog-title">{titles[type]}</h2><p className="dialog-description">{descriptions[type]}</p>
    <form onSubmit={isAuth ? onAuth : onRequest} className="dialog-form">
      {isSignup && <>
        <label>Full name<input name="fullName" autoComplete="name" required minLength={2} placeholder="Your legal name" /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
        <label>Phone number<div className="phone-fields"><select name="countryCode" aria-label="Country calling code" defaultValue="+1">
          <option value="+1">US +1</option><option value="+1">Canada +1</option><option value="+44">UK +44</option><option value="+61">Australia +61</option><option value="+64">New Zealand +64</option>
          <option value="+33">France +33</option><option value="+49">Germany +49</option><option value="+34">Spain +34</option><option value="+39">Italy +39</option><option value="+31">Netherlands +31</option><option value="+41">Switzerland +41</option><option value="+46">Sweden +46</option><option value="+47">Norway +47</option><option value="+45">Denmark +45</option><option value="+48">Poland +48</option><option value="+353">Ireland +353</option><option value="+351">Portugal +351</option><option value="+7">Russia +7</option><option value="+90">Turkey +90</option>
          <option value="+91">India +91</option><option value="+92">Pakistan +92</option><option value="+880">Bangladesh +880</option><option value="+81">Japan +81</option><option value="+82">South Korea +82</option><option value="+86">China +86</option><option value="+852">Hong Kong +852</option><option value="+65">Singapore +65</option><option value="+60">Malaysia +60</option><option value="+62">Indonesia +62</option><option value="+63">Philippines +63</option><option value="+66">Thailand +66</option><option value="+84">Vietnam +84</option><option value="+971">UAE +971</option><option value="+966">Saudi Arabia +966</option><option value="+972">Israel +972</option><option value="+20">Egypt +20</option><option value="+27">South Africa +27</option><option value="+234">Nigeria +234</option><option value="+254">Kenya +254</option><option value="+212">Morocco +212</option><option value="+55">Brazil +55</option><option value="+52">Mexico +52</option><option value="+54">Argentina +54</option><option value="+56">Chile +56</option><option value="+57">Colombia +57</option>
        </select><input name="phone" type="tel" autoComplete="tel-national" placeholder="Phone number" /></div></label>
        <label>Country of residence<input name="country" autoComplete="country-name" required placeholder="Country" /></label>
      </>}
      {type === "signin" && <><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label><label>Password<input name="password" type="password" autoComplete="current-password" required minLength={6} placeholder="At least 6 characters" /></label></>}
      {isSignup && <><label>Password<input name="password" type="password" autoComplete="new-password" required minLength={6} placeholder="At least 6 characters" /></label><label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={6} placeholder="Re-enter password" /></label><label>Referral code <span className="optional-label">OPTIONAL</span><input name="referralCode" placeholder="Enter code" /></label><label className="checkbox-row"><input type="checkbox" name="termsAccepted" required /><span>I accept the terms and privacy notice. I understand this environment does not provide brokerage services.</span></label></>}
      {!isAuth && !isSupport && <><label>Amount<input name="amount" type="number" min="1" step="0.01" required placeholder="0.00" /></label><label>Currency<select name="currency" defaultValue="USD"><option value="USD">USD · US Dollar</option><option value="EUR">EUR · Euro</option><option value="GBP">GBP · Pound Sterling</option></select></label>{type === "deposit" ? <label>Crypto asset<select name="asset" required defaultValue="BTC"><option value="BTC">Bitcoin (BTC)</option><option value="ETH">Ethereum (ETH)</option><option value="USDT">Tether (USDT)</option><option value="USDC">USD Coin (USDC)</option><option value="SOL">Solana (SOL)</option><option value="XRP">XRP</option></select></label> : <label>Destination / notes<input name="details" required placeholder="Add details for review" /></label>}</>}
      {isSupport && <><label>Subject<input name="subject" required minLength={4} placeholder="How can we help?" /></label><label>Message<textarea name="message" required minLength={10} rows={4} placeholder="Please describe your request" /></label></>}
      {(type === "withdraw" || type === "invest" || type === "transfer") && <div className="form-locked-note"><LockKeyhole size={14} /> This request is for review only. No transaction will be executed.</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="button button-primary dialog-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isAuth ? (isSignup ? "Create account" : "Sign in") : isSupport ? "Submit support request" : "Record request"}{!busy && <ArrowUpRight size={15} />}</button>
    </form>
    {isAuth && <div className="auth-switch">{isSignup ? "Already have an account?" : "New to Quantova Market?"}<button onClick={() => onSwitch(isSignup ? "signin" : "signup")}>{isSignup ? "Sign in" : "Create account"}</button></div>}
    <div className="dialog-security"><LockKeyhole size={13} /> Your credentials are protected in transit.</div>
  </section></div>;
}

function SearchDialog({ assets, onClose, onOpenMarkets }: { assets: MarketAsset[]; onClose: () => void; onOpenMarkets: () => void }) {
  const [query, setQuery] = useState("");
  const results = assets.filter((asset) => `${asset.name} ${asset.symbol}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="modal-backdrop search-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="search-dialog" role="dialog" aria-modal="true" aria-label="Search markets"><div className="search-dialog-input"><Search size={17} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assets, markets…" /><kbd>ESC</kbd><button className="icon-button" aria-label="Close" onClick={onClose}><X size={16} /></button></div><div className="search-results-label">LIVE ASSETS</div>{results.length ? results.map((asset) => <button className="search-result" key={asset.id} onClick={onOpenMarkets}><img src={asset.image} alt="" /><span><strong>{asset.name}</strong><small>{asset.symbol.toUpperCase()}</small></span><span className="search-result-price">{asset.price === null ? "—" : formatMoney(asset.price)} <small className={asset.change === null ? "text-muted" : asset.change >= 0 ? "positive" : "negative"}>{asset.change === null ? "—" : `${asset.change >= 0 ? "+" : ""}${asset.change.toFixed(2)}%`}</small></span></button>) : <div className="search-empty"><Search size={17} />{assets.length ? "No matching live assets." : "Market quotes are not available."}</div>}<div className="search-dialog-foot"><span>Search powered by connected market feeds</span><button className="text-button" onClick={onOpenMarkets}>Browse all markets <ArrowUpRight size={13} /></button></div></section></div>;
}