import React, { useState, useEffect, useRef, useMemo, useCallback, createContext, useContext } from "react";
import {
  Calculator, Search, Moon, Sun, Copy, RotateCcw, Share2, Download, ChevronDown,
  ChevronRight, TrendingUp, Wallet, Percent, PiggyBank, Landmark, Menu, X, Check,
  ArrowRight, Star, Mail, Heart, Coins, ShieldCheck, Zap, Lock
} from "lucide-react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

/* =========================================================================
   Tallyhub — Phase 1 (Homepage + 5 flagship calculators)
   Production note: each "view" here maps to a Next.js route:
     /                          -> Home
     /calculators               -> AllCalculators
     /calculators/[slug]        -> ToolPage   (SSG/ISR, JSON-LD injected in <head>)
   Tools run 100% client-side, so they ship as static HTML for SEO/CWV.
   Ad slots are placeholders positioned per AdSense policy (content-first,
   labeled, never crowding the tool above the fold).
   ========================================================================= */

/* ---------- Theme ---------- */
const ThemeCtx = createContext(null);
const useTheme = () => useContext(ThemeCtx);

const TOKENS = {
  light: {
    appBg: "bg-stone-50", text: "text-slate-900", muted: "text-slate-500",
    card: "bg-white border-slate-200", subtle: "bg-slate-50 border-slate-200",
    input: "bg-white border-slate-300 text-slate-900 placeholder-slate-400",
    header: "bg-stone-50/85 border-slate-200", chip: "bg-slate-100 text-slate-700",
    hover: "hover:bg-slate-100", accentText: "text-emerald-600", rule: "border-slate-200",
    grid: "#e2e8f0", axis: "#64748b", tooltipBg: "#ffffff", tooltipBorder: "#e2e8f0",
  },
  dark: {
    appBg: "bg-slate-950", text: "text-slate-100", muted: "text-slate-400",
    card: "bg-slate-900 border-slate-800", subtle: "bg-slate-900/60 border-slate-800",
    input: "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500",
    header: "bg-slate-950/85 border-slate-800", chip: "bg-slate-800 text-slate-300",
    hover: "hover:bg-slate-800", accentText: "text-emerald-400", rule: "border-slate-800",
    grid: "#1e293b", axis: "#94a3b8", tooltipBg: "#0f172a", tooltipBorder: "#1e293b",
  },
};
const CHART = { principal: "#059669", interest: "#e11d48", growth: "#10b981", contrib: "#0d9488", neutral: "#64748b" };

/* ---------- Hooks & helpers ---------- */
function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const h = () => setR(m.matches); h();
    m.addEventListener?.("change", h);
    return () => m.removeEventListener?.("change", h);
  }, []);
  return r;
}

function useAnimatedNumber(value) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const ref = useRef(value);
  useEffect(() => {
    if (reduced || !isFinite(value)) { setDisplay(value); ref.current = value; return; }
    const from = ref.current, to = value, start = performance.now(), dur = 450;
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick); else ref.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  return display;
}

const CURRENCIES = { USD: "USD", EUR: "EUR", GBP: "GBP", INR: "INR", CAD: "CAD", AUD: "AUD" };
const money = (v, c = "USD") =>
  isFinite(v) ? new Intl.NumberFormat(undefined, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(v) : "—";
const money2 = (v, c = "USD") =>
  isFinite(v) ? new Intl.NumberFormat(undefined, { style: "currency", currency: c, maximumFractionDigits: 2 }).format(v) : "—";
const num = (v, d = 2) => isFinite(v) ? new Intl.NumberFormat(undefined, { maximumFractionDigits: d }).format(v) : "—";

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy");
      document.body.removeChild(ta); return true;
    } catch { return false; }
  }
}
function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  document.body.removeChild(a); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Toast ---------- */
const ToastCtx = createContext(() => {});
const useToast = () => useContext(ToastCtx);

/* ---------- UI primitives ---------- */
function Btn({ children, onClick, variant = "primary", className = "", type = "button", ...p }) {
  const t = useTheme();
  const base = "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium px-4 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50";
  const styles = {
    primary: "bg-emerald-600 hover:bg-emerald-500 text-white",
    ghost: `border ${t.card} ${t.hover} ${t.text}`,
    subtle: `${t.chip} ${t.hover}`,
  };
  return <button type={type} onClick={onClick} className={`${base} ${styles[variant]} ${className}`} {...p}>{children}</button>;
}

function Field({ label, hint, children }) {
  const t = useTheme();
  return (
    <label className="block">
      <span className={`block text-xs font-medium mb-1.5 ${t.muted}`}>{label}</span>
      {children}
      {hint && <span className={`block text-xs mt-1 ${t.muted}`}>{hint}</span>}
    </label>
  );
}
function NumInput({ value, onChange, prefix, suffix, step = "any", min }) {
  const t = useTheme();
  return (
    <div className="relative">
      {prefix && <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-sm ${t.muted}`}>{prefix}</span>}
      <input
        type="number" inputMode="decimal" step={step} min={min} value={value}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        className={`w-full rounded-lg border t-num tabular-nums px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${t.input} ${prefix ? "pl-7" : ""} ${suffix ? "pr-9" : ""}`}
      />
      {suffix && <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-sm ${t.muted}`}>{suffix}</span>}
    </div>
  );
}
function SelectInput({ value, onChange, options }) {
  const t = useTheme();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${t.input}`}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/* Signature element: the result card — big tabular-mono number with a ledger rule */
function ResultStat({ label, value, currency, accent, big }) {
  const animated = useAnimatedNumber(typeof value === "number" ? value : 0);
  const display = typeof value === "number" ? (currency ? money2(animated, currency) : num(animated)) : value;
  const t = useTheme();
  return (
    <div className={`py-3 ${big ? "" : "border-t " + t.rule} first:border-t-0`}>
      <div className={`text-xs uppercase tracking-wide ${t.muted}`}>{label}</div>
      <div className={`t-num tabular-nums ${big ? "text-4xl sm:text-5xl" : "text-xl"} font-semibold ${accent ? t.accentText : t.text}`}>
        {display}
      </div>
      {big && <div className="mt-2 h-1 w-16 rounded-full bg-emerald-500" />}
    </div>
  );
}

function ToolActions({ summary, shareTitle, onReset, onDownload, downloadLabel }) {
  const notify = useToast();
  const [copied, setCopied] = useState(false);
  const copy = async () => { const ok = await copyText(summary); setCopied(ok); notify(ok ? "Result copied" : "Copy failed"); setTimeout(() => setCopied(false), 1500); };
  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) { try { await navigator.share({ title: shareTitle, text: summary, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    const ok = await copyText(`${summary}`); notify(ok ? "Result copied to clipboard" : "Copy failed");
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Btn variant="ghost" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy result"}</Btn>
      <Btn variant="ghost" onClick={share}><Share2 size={15} />Share</Btn>
      {onDownload && <Btn variant="ghost" onClick={onDownload}><Download size={15} />{downloadLabel || "Download"}</Btn>}
      <Btn variant="subtle" onClick={onReset}><RotateCcw size={15} />Reset</Btn>
    </div>
  );
}

function CurrencyPicker({ value, onChange }) {
  return <SelectInput value={value} onChange={onChange} options={Object.keys(CURRENCIES).map(c => ({ value: c, label: c }))} />;
}

function ChartTip({ active, payload, label, currency }) {
  const t = useTheme();
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border px-3 py-2 text-xs shadow-lg" style={{ background: t.tooltipBg, borderColor: t.tooltipBorder }}>
      <div className={`mb-1 font-medium ${t.text}`}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2" style={{ color: p.color }}>
          <span>{p.name}:</span><span className="t-num">{currency ? money(p.value, currency) : num(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Ad slot (policy-compliant placeholder) ---------- */
function AdSlot({ format = "leaderboard", className = "" }) {
  const t = useTheme();
  const dims = { leaderboard: "min-h-[90px]", rectangle: "min-h-[250px]", sidebar: "min-h-[600px]" }[format] || "min-h-[90px]";
  return (
    <aside aria-label="Advertisement" className={`w-full ${className}`}>
      <div className="text-[10px] uppercase tracking-widest text-center mb-1 text-slate-400">Advertisement</div>
      <div className={`flex items-center justify-center rounded-xl border border-dashed ${t.rule} ${t.subtle} ${dims} text-xs ${t.muted}`}>
        Responsive AdSense unit
      </div>
    </aside>
  );
}

/* ====================== CALCULATORS ====================== */

/* Pure math */
function amortize({ principal, annualRate, years, extra = 0 }) {
  const n = Math.max(1, Math.round(years * 12));
  const r = annualRate / 100 / 12;
  const base = r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  let bal = principal, totalInterest = 0, month = 0;
  const rows = [];
  while (bal > 0.005 && month < n + 600) {
    month++;
    const interest = bal * r;
    let pPaid = base - interest + extra;
    if (pPaid > bal) pPaid = bal;
    if (pPaid <= 0) break;
    bal -= pPaid; totalInterest += interest;
    rows.push({ month, interest, principal: pPaid, balance: Math.max(0, bal) });
  }
  return { monthly: base, months: rows.length, totalInterest, totalPaid: principal + totalInterest, rows };
}
function yearlySeries(rows, principal) {
  const out = [{ label: "Y0", balance: principal, paid: 0 }];
  let cumPrincipal = 0;
  for (let y = 1; y <= Math.ceil(rows.length / 12); y++) {
    const slice = rows.slice((y - 1) * 12, y * 12);
    cumPrincipal += slice.reduce((s, r) => s + r.principal, 0);
    const last = slice[slice.length - 1];
    out.push({ label: "Y" + y, balance: last ? last.balance : 0, paid: cumPrincipal });
  }
  return out;
}

function MortgageCalc() {
  const t = useTheme();
  const D = { home: 400000, down: 80000, rate: 6.5, years: 30, extra: 0, cur: "USD" };
  const [s, setS] = useState(D);
  const set = (k) => (v) => setS(p => ({ ...p, [k]: v }));
  const principal = Math.max(0, (Number(s.home) || 0) - (Number(s.down) || 0));
  const a = useMemo(() => amortize({ principal, annualRate: Number(s.rate) || 0, years: Number(s.years) || 1, extra: Number(s.extra) || 0 }), [principal, s.rate, s.years, s.extra]);
  const series = useMemo(() => yearlySeries(a.rows, principal), [a.rows, principal]);
  const summary = `Mortgage: ${money(principal, s.cur)} at ${s.rate}% over ${s.years}y → ${money2(a.monthly, s.cur)}/mo, total interest ${money(a.totalInterest, s.cur)}.`;
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Home price"><NumInput value={s.home} onChange={set("home")} prefix="$" /></Field>
          <Field label="Down payment"><NumInput value={s.down} onChange={set("down")} prefix="$" /></Field>
          <Field label="Interest rate"><NumInput value={s.rate} onChange={set("rate")} suffix="%" /></Field>
          <Field label="Term (years)"><NumInput value={s.years} onChange={set("years")} suffix="yr" /></Field>
          <Field label="Extra / month" hint="Optional"><NumInput value={s.extra} onChange={set("extra")} prefix="$" /></Field>
          <Field label="Currency"><CurrencyPicker value={s.cur} onChange={set("cur")} /></Field>
        </div>
        <ToolActions summary={summary} shareTitle="Mortgage Calculator — Tallyhub" onReset={() => setS(D)}
          downloadLabel="Schedule (CSV)"
          onDownload={() => downloadCSV("amortization-schedule.csv",
            [["Month", "Interest", "Principal", "Balance"], ...a.rows.map(r => [r.month, r.interest.toFixed(2), r.principal.toFixed(2), r.balance.toFixed(2)])])} />
      </div>
      <div className="lg:col-span-3 space-y-5">
        <div className={`rounded-xl border p-5 ${t.card}`}>
          <ResultStat label="Monthly payment" value={a.monthly} currency={s.cur} accent big />
          <div className="grid grid-cols-3 gap-4 mt-2">
            <ResultStat label="Loan amount" value={principal} currency={s.cur} />
            <ResultStat label="Total interest" value={a.totalInterest} currency={s.cur} />
            <ResultStat label="Total paid" value={a.totalPaid} currency={s.cur} />
          </div>
        </div>
        <div className={`rounded-xl border p-4 ${t.card}`}>
          <div className={`text-xs font-medium mb-3 ${t.muted}`}>Balance over time</div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={series} margin={{ left: 0, right: 8, top: 4 }}>
              <defs>
                <linearGradient id="bal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.principal} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART.principal} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={t.grid} vertical={false} />
              <XAxis dataKey="label" stroke={t.axis} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={t.axis} fontSize={11} tickLine={false} axisLine={false} width={48}
                tickFormatter={(v) => v >= 1000 ? (v / 1000).toFixed(0) + "k" : v} />
              <Tooltip content={<ChartTip currency={s.cur} />} />
              <Area type="monotone" dataKey="balance" name="Balance" stroke={CHART.principal} strokeWidth={2} fill="url(#bal)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function LoanCalc() {
  const t = useTheme();
  const D = { amount: 25000, rate: 8, term: 5, unit: "years", cur: "USD" };
  const [s, setS] = useState(D);
  const set = (k) => (v) => setS(p => ({ ...p, [k]: v }));
  const years = s.unit === "years" ? Number(s.term) || 0 : (Number(s.term) || 0) / 12;
  const a = useMemo(() => amortize({ principal: Number(s.amount) || 0, annualRate: Number(s.rate) || 0, years: years || 1 }), [s.amount, s.rate, years]);
  const pie = [{ name: "Principal", value: Number(s.amount) || 0, c: CHART.principal }, { name: "Interest", value: a.totalInterest, c: CHART.interest }];
  const summary = `Loan: ${money(s.amount, s.cur)} at ${s.rate}% → ${money2(a.monthly, s.cur)}/mo, ${money(a.totalInterest, s.cur)} interest, ${money(a.totalPaid, s.cur)} total.`;
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2 space-y-4">
        <Field label="Loan amount"><NumInput value={s.amount} onChange={set("amount")} prefix="$" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Interest rate"><NumInput value={s.rate} onChange={set("rate")} suffix="%" /></Field>
          <Field label="Currency"><CurrencyPicker value={s.cur} onChange={set("cur")} /></Field>
          <Field label="Term"><NumInput value={s.term} onChange={set("term")} /></Field>
          <Field label="Unit"><SelectInput value={s.unit} onChange={set("unit")} options={[{ value: "years", label: "Years" }, { value: "months", label: "Months" }]} /></Field>
        </div>
        <ToolActions summary={summary} shareTitle="Loan Calculator — Tallyhub" onReset={() => setS(D)} />
      </div>
      <div className="lg:col-span-3 space-y-5">
        <div className={`rounded-xl border p-5 ${t.card}`}>
          <ResultStat label="Monthly payment" value={a.monthly} currency={s.cur} accent big />
          <div className="grid grid-cols-2 gap-4 mt-2">
            <ResultStat label="Total interest" value={a.totalInterest} currency={s.cur} />
            <ResultStat label="Total repaid" value={a.totalPaid} currency={s.cur} />
          </div>
        </div>
        <div className={`rounded-xl border p-4 ${t.card}`}>
          <div className={`text-xs font-medium mb-3 ${t.muted}`}>Principal vs interest</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                {pie.map((e, i) => <Cell key={i} fill={e.c} />)}
              </Pie>
              <Tooltip content={<ChartTip currency={s.cur} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-5 text-xs">
            {pie.map((p, i) => <span key={i} className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: p.c }} />{p.name}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function SalaryCalc() {
  const t = useTheme();
  const D = { gross: 85000, tax: 22, pretax: 6000, hours: 40, cur: "USD" };
  const [s, setS] = useState(D);
  const set = (k) => (v) => setS(p => ({ ...p, [k]: v }));
  const gross = Number(s.gross) || 0, pretax = Number(s.pretax) || 0;
  const taxable = Math.max(0, gross - pretax);
  const estTax = taxable * (Number(s.tax) || 0) / 100;
  const net = Math.max(0, gross - pretax - estTax);
  const periods = [
    { k: "Annual", v: net }, { k: "Monthly", v: net / 12 }, { k: "Bi-weekly", v: net / 26 },
    { k: "Weekly", v: net / 52 }, { k: "Hourly", v: net / ((Number(s.hours) || 40) * 52) },
  ];
  const summary = `Take-home on ${money(gross, s.cur)} gross (≈${s.tax}% tax): ${money(net, s.cur)}/yr, ${money2(net / 12, s.cur)}/mo.`;
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2 space-y-4">
        <Field label="Gross annual salary"><NumInput value={s.gross} onChange={set("gross")} prefix="$" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Effective tax rate" hint="Your blended %"><NumInput value={s.tax} onChange={set("tax")} suffix="%" /></Field>
          <Field label="Pre-tax deductions" hint="401k, benefits"><NumInput value={s.pretax} onChange={set("pretax")} prefix="$" /></Field>
          <Field label="Hours / week"><NumInput value={s.hours} onChange={set("hours")} suffix="hr" /></Field>
          <Field label="Currency"><CurrencyPicker value={s.cur} onChange={set("cur")} /></Field>
        </div>
        <ToolActions summary={summary} shareTitle="Salary Calculator — Tallyhub" onReset={() => setS(D)} />
        <p className={`text-xs ${t.muted}`}>Estimate only — uses a single blended rate, not jurisdiction-specific brackets. Not tax advice.</p>
      </div>
      <div className="lg:col-span-3 space-y-5">
        <div className={`rounded-xl border p-5 ${t.card}`}>
          <ResultStat label="Estimated take-home (annual)" value={net} currency={s.cur} accent big />
          <div className="grid grid-cols-2 gap-4 mt-2">
            <ResultStat label="Estimated tax" value={estTax} currency={s.cur} />
            <ResultStat label="Taxable income" value={taxable} currency={s.cur} />
          </div>
        </div>
        <div className={`rounded-xl border overflow-hidden ${t.card}`}>
          {periods.map((p, i) => (
            <div key={p.k} className={`flex items-center justify-between px-5 py-3 ${i ? "border-t " + t.rule : ""}`}>
              <span className={`text-sm ${t.muted}`}>{p.k}</span>
              <span className="t-num tabular-nums text-base font-semibold">{money2(p.v, s.cur)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InvestmentCalc() {
  const t = useTheme();
  const D = { initial: 10000, monthly: 500, rate: 7, years: 20, cur: "USD" };
  const [s, setS] = useState(D);
  const set = (k) => (v) => setS(p => ({ ...p, [k]: v }));
  const r = (Number(s.rate) || 0) / 100 / 12, n = (Number(s.years) || 0) * 12;
  const data = useMemo(() => {
    const out = [{ label: "Y0", balance: Number(s.initial) || 0, contributions: Number(s.initial) || 0 }];
    let bal = Number(s.initial) || 0, contrib = Number(s.initial) || 0;
    for (let m = 1; m <= n; m++) { bal = bal * (1 + r) + (Number(s.monthly) || 0); contrib += Number(s.monthly) || 0; if (m % 12 === 0) out.push({ label: "Y" + m / 12, balance: bal, contributions: contrib }); }
    return out;
  }, [s.initial, s.monthly, r, n]);
  const last = data[data.length - 1];
  const growth = last.balance - last.contributions;
  const summary = `Investing ${money(s.initial, s.cur)} + ${money(s.monthly, s.cur)}/mo at ${s.rate}% for ${s.years}y → ${money(last.balance, s.cur)} (growth ${money(growth, s.cur)}).`;
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Initial amount"><NumInput value={s.initial} onChange={set("initial")} prefix="$" /></Field>
          <Field label="Monthly add"><NumInput value={s.monthly} onChange={set("monthly")} prefix="$" /></Field>
          <Field label="Annual return"><NumInput value={s.rate} onChange={set("rate")} suffix="%" /></Field>
          <Field label="Years"><NumInput value={s.years} onChange={set("years")} suffix="yr" /></Field>
          <Field label="Currency"><CurrencyPicker value={s.cur} onChange={set("cur")} /></Field>
        </div>
        <ToolActions summary={summary} shareTitle="Investment Calculator — Tallyhub" onReset={() => setS(D)} />
      </div>
      <div className="lg:col-span-3 space-y-5">
        <div className={`rounded-xl border p-5 ${t.card}`}>
          <ResultStat label="Future value" value={last.balance} currency={s.cur} accent big />
          <div className="grid grid-cols-2 gap-4 mt-2">
            <ResultStat label="You contributed" value={last.contributions} currency={s.cur} />
            <ResultStat label="Compound growth" value={growth} currency={s.cur} />
          </div>
        </div>
        <div className={`rounded-xl border p-4 ${t.card}`}>
          <div className={`text-xs font-medium mb-3 ${t.muted}`}>Growth vs contributions</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid stroke={t.grid} vertical={false} />
              <XAxis dataKey="label" stroke={t.axis} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={t.axis} fontSize={11} tickLine={false} axisLine={false} width={48}
                tickFormatter={(v) => v >= 1000 ? (v / 1000).toFixed(0) + "k" : v} />
              <Tooltip content={<ChartTip currency={s.cur} />} />
              <Line type="monotone" dataKey="balance" name="Balance" stroke={CHART.growth} strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="contributions" name="Contributions" stroke={CHART.contrib} strokeWidth={2} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function PercentageCalc() {
  const t = useTheme();
  const modes = [
    { id: "of", label: "% of a number" },
    { id: "is", label: "X is what % of Y" },
    { id: "change", label: "% increase / decrease" },
  ];
  const [mode, setMode] = useState("of");
  const [a, setA] = useState(15);
  const [b, setB] = useState(200);
  let result, formula, summary;
  const A = Number(a) || 0, B = Number(b) || 0;
  if (mode === "of") { result = (A / 100) * B; formula = `${A}% of ${B}`; summary = `${A}% of ${B} = ${num(result)}`; }
  else if (mode === "is") { result = B === 0 ? NaN : (A / B) * 100; formula = `${A} is this % of ${B}`; summary = `${A} is ${num(result)}% of ${B}`; }
  else { result = A === 0 ? NaN : ((B - A) / A) * 100; formula = `change from ${A} to ${B}`; summary = `From ${A} to ${B} = ${num(result)}% change`; }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {modes.map(m => (
          <button key={m.id} onClick={() => setMode(m.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium border transition-colors ${mode === m.id ? "bg-emerald-600 text-white border-emerald-600" : `${t.card} ${t.hover} ${t.text}`}`}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={mode === "of" ? "Percentage" : mode === "is" ? "Value (X)" : "From"}>
              <NumInput value={a} onChange={setA} suffix={mode === "of" ? "%" : ""} />
            </Field>
            <Field label={mode === "of" ? "Of value" : mode === "is" ? "Total (Y)" : "To"}>
              <NumInput value={b} onChange={setB} />
            </Field>
          </div>
          <ToolActions summary={summary} shareTitle="Percentage Calculator — Tallyhub" onReset={() => { setA(15); setB(200); }} />
        </div>
        <div className="lg:col-span-3">
          <div className={`rounded-xl border p-6 ${t.card}`}>
            <ResultStat label={formula} value={result} accent big />
            {mode !== "of" && <span className="t-num tabular-nums text-2xl font-semibold align-top">%</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ====================== TOOL REGISTRY (drives grid, search, related, content) ====================== */
const TOOLS = [
  {
    id: "mortgage", slug: "mortgage-calculator", name: "Mortgage Calculator", cat: "Loans & Mortgages",
    icon: Landmark, blurb: "Monthly payment, total interest, and full amortization schedule.",
    tags: ["mortgage", "home loan", "amortization", "payment"], featured: true, trending: true, Comp: MortgageCalc,
    intro: [
      "A mortgage calculator turns four numbers — home price, down payment, interest rate, and term — into the one figure that actually shapes your budget: the monthly payment. Behind that single number sits an amortization schedule, the month-by-month split between interest and principal that determines how much a house really costs over its lifetime.",
      "Early in a 30-year loan, the large majority of each payment goes to interest, not to paying down what you borrowed. That is why a small change in the interest rate, or a modest extra payment each month, can swing the total interest by tens of thousands. This calculator shows both effects instantly so you can compare scenarios before you commit.",
    ],
    example: "On a $320,000 loan (a $400,000 home with $80,000 down) at 6.5% over 30 years, the monthly payment is about $2,023. Over the full term you pay roughly $408,000 in interest — more than the loan itself. Adding $200 a month shortens the loan by years and cuts tens of thousands from that interest total.",
    faqs: [
      { q: "Does this include taxes and insurance?", a: "No. It calculates principal and interest (P&I) only. Property tax, homeowners insurance, HOA fees, and PMI are added on top by your lender to form your total monthly housing cost." },
      { q: "What is amortization?", a: "Amortization is the process of paying off a loan with fixed payments where the interest-to-principal ratio shifts over time — heavy on interest at first, heavy on principal near the end. Download the full schedule to see every month." },
      { q: "How much does an extra payment save?", a: "Extra principal payments reduce the balance that interest is charged on, so they compound. Even $100–$200 a month typically removes several years and thousands in interest from a 30-year loan. Try it with the 'Extra / month' field." },
    ],
    related: ["loan", "investment", "percentage"],
  },
  {
    id: "loan", slug: "loan-calculator", name: "Loan Calculator", cat: "Loans & Mortgages",
    icon: Wallet, blurb: "Payment, total interest, and cost breakdown for any fixed loan.",
    tags: ["loan", "auto loan", "personal loan", "interest"], featured: true, trending: false, Comp: LoanCalc,
    intro: [
      "Whether it is a car, a personal loan, or financing a large purchase, every fixed-rate loan works the same way: you borrow a principal amount and repay it in equal installments that cover interest first and chip away at the balance second. This calculator gives you the monthly payment and, just as importantly, the total interest — the real price of borrowing.",
      "Comparing two offers on monthly payment alone is a common mistake. A longer term lowers the monthly figure but can dramatically raise the total you repay. The principal-versus-interest breakdown here makes that trade-off visible at a glance.",
    ],
    example: "Borrow $25,000 at 8% over 5 years and your payment is about $507/month. You repay roughly $30,400 in total — about $5,400 of it pure interest. Stretch the same loan to 7 years and the monthly payment drops, but total interest climbs noticeably.",
    faqs: [
      { q: "What's the difference between this and the mortgage calculator?", a: "The math is the same amortization formula. The mortgage tool adds home price, down payment, and a long-term balance chart; this loan tool is tuned for shorter terms and shows a principal-vs-interest breakdown." },
      { q: "Is APR the same as interest rate?", a: "Not quite. The interest rate is the cost of borrowing the principal; APR also folds in certain fees, so it is usually slightly higher. For the truest comparison between lenders, compare APRs." },
      { q: "Can I model a balloon payment?", a: "Not in this version — it assumes a fully amortizing loan with equal payments. A balloon-payment calculator is on our roadmap." },
    ],
    related: ["mortgage", "investment", "percentage"],
  },
  {
    id: "salary", slug: "salary-calculator", name: "Salary Calculator", cat: "Income & Tax",
    icon: Coins, blurb: "Convert gross pay to estimated take-home across every pay period.",
    tags: ["salary", "take-home", "paycheck", "net pay", "hourly"], featured: true, trending: true, Comp: SalaryCalc,
    intro: [
      "Your gross salary is the headline number; your take-home pay is what actually lands in your account. The gap between them is taxes and pre-tax deductions like retirement contributions and benefits. This calculator estimates that gap using a single blended (effective) tax rate, then breaks the result down into annual, monthly, bi-weekly, weekly, and hourly figures.",
      "Seeing the same income across every pay period is genuinely useful when you are comparing a salaried offer to a contract hourly rate, or budgeting against a bi-weekly paycheck. Because tax systems differ by country and bracket, this tool uses an effective rate you control rather than guessing your jurisdiction.",
    ],
    example: "On an $85,000 gross salary with $6,000 in pre-tax deductions and a 22% effective rate, estimated take-home is about $61,600 a year — roughly $5,130 a month, or near $29.60 an hour at 40 hours a week.",
    faqs: [
      { q: "Why do I enter the tax rate myself?", a: "Accurate tax depends on your country, state or region, filing status, and bracket. Rather than guess and mislead you, the tool lets you enter your known effective rate for a realistic, transparent estimate." },
      { q: "What's an 'effective' tax rate?", a: "It is your total tax divided by your total income — the blended average across all brackets, not your top marginal bracket. Your latest tax return is the best source for your real effective rate." },
      { q: "Is this tax advice?", a: "No. It is an estimate to help with budgeting and offer comparisons. For filing or planning decisions, consult a qualified tax professional." },
    ],
    related: ["investment", "percentage", "mortgage"],
  },
  {
    id: "investment", slug: "investment-calculator", name: "Investment Calculator", cat: "Investing & Savings",
    icon: TrendingUp, blurb: "Project compound growth from a lump sum plus regular contributions.",
    tags: ["investment", "compound interest", "savings", "retirement", "future value"], featured: true, trending: true, Comp: InvestmentCalc,
    intro: [
      "Compound growth is the quiet force behind long-term wealth: returns earn returns, and contributions made early have decades to multiply. This calculator projects the future value of a starting amount plus regular monthly contributions at an assumed annual return, and separates how much you put in from how much the market did the work.",
      "The chart tells the real story. For the first several years your balance tracks closely with what you have contributed. Then the growth line begins to pull away — that divergence is compounding, and it is why starting sooner usually beats contributing more later.",
    ],
    example: "Start with $10,000, add $500 a month, and assume a 7% annual return for 20 years. You end with roughly $312,000, having contributed about $130,000 yourself. The other ~$182,000 is compound growth.",
    faqs: [
      { q: "Is the return guaranteed?", a: "No. The annual return is an assumption you set, not a promise. Real markets fluctuate year to year. Use a conservative estimate and treat the result as a projection, not a forecast." },
      { q: "Does it account for inflation?", a: "Not directly. To see results in today's purchasing power, enter a 'real' return (your expected return minus expected inflation), for example 4–5% instead of 7%." },
      { q: "How often does it compound?", a: "Monthly — contributions are added and growth applied each month, which matches how most regular-investing plans actually work." },
    ],
    related: ["mortgage", "loan", "salary"],
  },
  {
    id: "percentage", slug: "percentage-calculator", name: "Percentage Calculator", cat: "Everyday Math",
    icon: Percent, blurb: "Percent of a number, X is what % of Y, and percentage change.",
    tags: ["percentage", "percent", "increase", "decrease", "discount"], featured: false, trending: true, Comp: PercentageCalc,
    intro: [
      "Percentages quietly run daily life — discounts, tips, tax, grades, commission, and growth rates all come down to the same three questions. This calculator handles each one: what is X% of a number, what percentage one value is of another, and the percentage increase or decrease between two values.",
      "It is the most-searched calculator type on the web for a reason: the arithmetic is simple but easy to get backwards under pressure. Switch modes with the tabs and the right formula is applied for you.",
    ],
    example: "A $200 jacket at 15% off saves you $30 (15% of 200). If a portfolio grows from 200 to 230, that is a 15% increase. And 15 out of 200 questions correct is a score of 7.5%.",
    faqs: [
      { q: "How do I calculate a discount?", a: "Use '% of a number': enter the discount percentage and the original price to get the amount saved. Subtract that from the price for the sale total." },
      { q: "What's the difference between percentage points and percent?", a: "Going from 10% to 12% is a rise of 2 percentage points, but a 20% increase in relative terms. The 'increase/decrease' mode gives the relative percentage change." },
      { q: "Can it handle a decrease?", a: "Yes. In 'increase/decrease' mode, if the second number is smaller than the first the result is negative, indicating a percentage decrease." },
    ],
    related: ["salary", "investment", "loan"],
  },
];
const byId = (id) => TOOLS.find(t => t.id === id);
const CATEGORIES = [...new Set(TOOLS.map(t => t.cat))];

/* ====================== SHARED PAGE PIECES ====================== */
function Accordion({ items }) {
  const t = useTheme();
  const [open, setOpen] = useState(0);
  return (
    <div className={`rounded-xl border divide-y ${t.card} ${t.rule}`}>
      {items.map((it, i) => (
        <div key={i}>
          <button onClick={() => setOpen(open === i ? -1 : i)}
            className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium ${t.text}`} aria-expanded={open === i}>
            {it.q}
            <ChevronDown size={18} className={`shrink-0 transition-transform ${open === i ? "rotate-180" : ""} ${t.muted}`} />
          </button>
          {open === i && <div className={`px-5 pb-4 text-sm leading-relaxed ${t.muted}`}>{it.a}</div>}
        </div>
      ))}
    </div>
  );
}

function ToolCard({ tool, go }) {
  const t = useTheme();
  const Icon = tool.icon;
  return (
    <button onClick={() => go("tool", tool.id)}
      className={`group text-left rounded-xl border p-5 transition-all ${t.card} ${t.hover} hover:border-emerald-500/60 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}>
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-600">
          <Icon size={20} />
        </div>
        {tool.trending && <span className="rounded-full bg-emerald-600/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">Trending</span>}
      </div>
      <h3 className={`mt-3 t-display font-semibold ${t.text}`}>{tool.name}</h3>
      <p className={`mt-1 text-sm leading-snug ${t.muted}`}>{tool.blurb}</p>
      <span className={`mt-3 inline-flex items-center gap-1 text-sm font-medium ${t.accentText}`}>
        Open <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}

/* ====================== HOME ====================== */
function HeroLiveCalc() {
  const t = useTheme();
  const [amt, setAmt] = useState(25000), [rate, setRate] = useState(7.5), [yrs, setYrs] = useState(5);
  const a = useMemo(() => amortize({ principal: Number(amt) || 0, annualRate: Number(rate) || 0, years: Number(yrs) || 1 }), [amt, rate, yrs]);
  return (
    <div className={`rounded-2xl border p-5 sm:p-6 ${t.card} shadow-sm`}>
      <div className={`mb-3 flex items-center gap-2 text-xs font-medium ${t.muted}`}><Zap size={14} className="text-emerald-500" /> Live — try it now</div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Amount"><NumInput value={amt} onChange={setAmt} prefix="$" /></Field>
        <Field label="Rate"><NumInput value={rate} onChange={setRate} suffix="%" /></Field>
        <Field label="Years"><NumInput value={yrs} onChange={setYrs} suffix="yr" /></Field>
      </div>
      <div className={`mt-4 rounded-xl border ${t.subtle} p-4`}>
        <ResultStat label="Estimated monthly payment" value={a.monthly} currency="USD" accent big />
      </div>
    </div>
  );
}

function Home({ go }) {
  const t = useTheme();
  const [q, setQ] = useState("");
  const results = q.trim()
    ? TOOLS.filter(tl => (tl.name + " " + tl.tags.join(" ") + " " + tl.cat).toLowerCase().includes(q.toLowerCase()))
    : [];
  return (
    <div>
      {/* HERO — thesis is a live calculator */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${t.chip}`}>
              <ShieldCheck size={13} className="text-emerald-500" /> 100% free · in your browser · nothing uploaded
            </span>
            <h1 className={`mt-5 t-display text-4xl font-bold leading-[1.1] sm:text-5xl ${t.text}`}>
              Run the numbers.<br /><span className={t.accentText}>For free.</span>
            </h1>
            <p className={`mt-4 max-w-md text-base leading-relaxed ${t.muted}`}>
              Fast, accurate finance calculators that work entirely on your device. No sign-up, no spreadsheet, no math by hand.
            </p>
            {/* Search */}
            <div className="relative mt-6 max-w-md">
              <Search size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${t.muted}`} />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search calculators…"
                aria-label="Search calculators"
                className={`w-full rounded-xl border py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${t.input}`} />
              {results.length > 0 && (
                <div className={`absolute z-20 mt-2 w-full overflow-hidden rounded-xl border shadow-lg ${t.card}`}>
                  {results.map(r => (
                    <button key={r.id} onClick={() => { go("tool", r.id); setQ(""); }}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm ${t.hover}`}>
                      <r.icon size={16} className="text-emerald-600" /> {r.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className={`mt-5 flex items-center gap-4 text-xs ${t.muted}`}>
              <span className="flex items-center gap-1.5"><Lock size={13} /> Private by design</span>
              <span className="flex items-center gap-1.5"><Zap size={13} /> Instant results</span>
            </div>
          </div>
          <HeroLiveCalc />
        </div>
      </section>

      <AdSlot format="leaderboard" className="mx-auto max-w-6xl px-4 py-2" />

      {/* Featured */}
      <Section title="Featured calculators" sub="The tools people open most.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.filter(t => t.featured).map(tl => <ToolCard key={tl.id} tool={tl} go={go} />)}
        </div>
      </Section>

      {/* Categories */}
      <Section title="Browse by category">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map(c => {
            const count = TOOLS.filter(t => t.cat === c).length;
            return (
              <button key={c} onClick={() => go("calculators")}
                className={`rounded-xl border p-4 text-left ${t.card} ${t.hover}`}>
                <div className={`t-display font-semibold ${t.text}`}>{c}</div>
                <div className={`text-xs ${t.muted}`}>{count} tool{count > 1 ? "s" : ""}</div>
              </button>
            );
          })}
        </div>
      </Section>

      {/* Trending */}
      <Section title="Trending now" sub="What's getting used this week.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.filter(t => t.trending).map(tl => <ToolCard key={tl.id} tool={tl} go={go} />)}
        </div>
      </Section>

      {/* Benefits */}
      <Section title="Why Tallyhub">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Lock, h: "Private by design", p: "Every calculation runs in your browser. Your numbers never leave your device or hit a server." },
            { icon: Zap, h: "Genuinely fast", p: "Static, pre-rendered pages and lightweight tools mean results appear the instant you type." },
            { icon: ShieldCheck, h: "Accurate & transparent", p: "Real formulas, worked examples, and clear assumptions — no black boxes, no guesswork." },
          ].map((b, i) => (
            <div key={i} className={`rounded-xl border p-5 ${t.card}`}>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-600"><b.icon size={20} /></div>
              <h3 className={`mt-3 t-display font-semibold ${t.text}`}>{b.h}</h3>
              <p className={`mt-1 text-sm leading-relaxed ${t.muted}`}>{b.p}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section title="Frequently asked questions">
        <Accordion items={[
          { q: "Are these calculators really free?", a: "Yes — every tool is free with no account required. The site is supported by unobtrusive ads, and that's it." },
          { q: "Is my data safe?", a: "Completely. All calculations happen locally in your browser. We never receive, store, or transmit the figures you enter." },
          { q: "Are the results financial advice?", a: "No. Tallyhub gives accurate estimates to help you plan and compare. For decisions, consult a qualified professional." },
        ]} />
      </Section>

      {/* Newsletter */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-2xl border border-emerald-600/30 bg-emerald-600/5 p-6 sm:p-8 text-center">
          <h3 className={`t-display text-2xl font-bold ${t.text}`}>New calculators, in your inbox</h3>
          <p className={`mx-auto mt-2 max-w-md text-sm ${t.muted}`}>One short email when we ship a new tool or guide. No spam, unsubscribe anytime.</p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}

function NewsletterForm() {
  const t = useTheme();
  const notify = useToast();
  const [email, setEmail] = useState(""); const [done, setDone] = useState(false);
  const submit = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { notify("Enter a valid email"); return; }
    setDone(true); notify("Subscribed — check your inbox");
  };
  if (done) return <p className={`mt-5 text-sm font-medium ${t.accentText}`}>You're in. Welcome to Tallyhub.</p>;
  return (
    <div className="mx-auto mt-5 flex max-w-md flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Mail size={16} className={`absolute left-3 top-1/2 -translate-y-1/2 ${t.muted}`} />
        <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="you@email.com" aria-label="Email address"
          className={`w-full rounded-lg border py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${t.input}`} />
      </div>
      <Btn onClick={submit}>Subscribe</Btn>
    </div>
  );
}

function Section({ title, sub, children }) {
  const t = useTheme();
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5">
        <h2 className={`t-display text-2xl font-bold ${t.text}`}>{title}</h2>
        {sub && <p className={`mt-1 text-sm ${t.muted}`}>{sub}</p>}
      </div>
      {children}
    </section>
  );
}

/* ====================== ALL CALCULATORS ====================== */
function AllCalculators({ go }) {
  const t = useTheme();
  const [q, setQ] = useState(""); const [cat, setCat] = useState("All");
  const list = TOOLS.filter(tl =>
    (cat === "All" || tl.cat === cat) &&
    (tl.name + " " + tl.tags.join(" ")).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs go={go} trail={[{ label: "Home", view: "home" }, { label: "All calculators" }]} />
      <h1 className={`mt-3 t-display text-3xl font-bold ${t.text}`}>All calculators</h1>
      <p className={`mt-1 text-sm ${t.muted}`}>{TOOLS.length} free tools and growing.</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${t.muted}`} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filter…" aria-label="Filter calculators"
            className={`w-full rounded-xl border py-2.5 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${t.input}`} />
        </div>
        <div className="sm:w-56"><SelectInput value={cat} onChange={setCat} options={[{ value: "All", label: "All categories" }, ...CATEGORIES.map(c => ({ value: c, label: c }))]} /></div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(tl => <ToolCard key={tl.id} tool={tl} go={go} />)}
      </div>
      {list.length === 0 && <p className={`mt-10 text-center text-sm ${t.muted}`}>No calculators match that search yet. <button onClick={() => go("request")} className={t.accentText}>Request one →</button></p>}
    </div>
  );
}

function Breadcrumbs({ trail, go }) {
  const t = useTheme();
  return (
    <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-1.5 text-xs ${t.muted}`}>
      {trail.map((c, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {c.view ? <button onClick={() => go(c.view)} className="hover:text-emerald-600">{c.label}</button> : <span className={t.text}>{c.label}</span>}
          {i < trail.length - 1 && <ChevronRight size={12} />}
        </span>
      ))}
    </nav>
  );
}

/* ====================== TOOL PAGE ====================== */
function ToolPage({ id, go }) {
  const t = useTheme();
  const tool = byId(id);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!tool) return null;
  const Comp = tool.Comp;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs go={go} trail={[{ label: "Home", view: "home" }, { label: "Calculators", view: "calculators" }, { label: tool.name }]} />
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600"><tool.icon size={22} /></div>
            <div>
              <h1 className={`t-display text-2xl font-bold ${t.text}`}>{tool.name}</h1>
              <span className={`text-xs ${t.muted}`}>{tool.cat}</span>
            </div>
          </div>

          {/* The tool */}
          <div className={`mt-6 rounded-2xl border p-5 sm:p-6 ${t.card}`}><Comp /></div>

          {/* In-content ad — below the tool, policy-safe */}
          <AdSlot format="rectangle" className="my-8" />

          {/* How it works (the AdSense-critical original content) */}
          <article className="prose-none">
            <h2 className={`t-display text-xl font-bold ${t.text}`}>How the {tool.name.toLowerCase()} works</h2>
            {tool.intro.map((p, i) => <p key={i} className={`mt-3 text-sm leading-relaxed ${t.muted}`}>{p}</p>)}

            <h2 className={`mt-8 t-display text-xl font-bold ${t.text}`}>Worked example</h2>
            <div className={`mt-3 rounded-xl border-l-4 border-emerald-500 ${t.subtle} p-4 text-sm leading-relaxed ${t.muted}`}>{tool.example}</div>

            <h2 className={`mt-8 t-display text-xl font-bold ${t.text}`}>Frequently asked questions</h2>
            <div className="mt-3"><Accordion items={tool.faqs} /></div>
          </article>

          {/* Related */}
          <div className="mt-10">
            <h2 className={`t-display text-lg font-bold ${t.text}`}>Related calculators</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {tool.related.map(rid => { const r = byId(rid); return r ? <ToolCard key={rid} tool={r} go={go} /> : null; })}
            </div>
          </div>
        </div>

        {/* Sidebar — desktop ad + quick links */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <AdSlot format="sidebar" />
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <div className={`text-xs font-semibold uppercase tracking-wide ${t.muted}`}>More tools</div>
              <div className="mt-2 space-y-1">
                {TOOLS.filter(x => x.id !== tool.id).map(x => (
                  <button key={x.id} onClick={() => go("tool", x.id)} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${t.hover} ${t.text}`}>
                    <x.icon size={15} className="text-emerald-600" /> {x.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ====================== SIMPLE STATIC PAGES ====================== */
function StaticPage({ title, go, children }) {
  const t = useTheme();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Breadcrumbs go={go} trail={[{ label: "Home", view: "home" }, { label: title }]} />
      <h1 className={`mt-3 t-display text-3xl font-bold ${t.text}`}>{title}</h1>
      <div className={`mt-5 space-y-4 text-sm leading-relaxed ${t.muted}`}>{children}</div>
    </div>
  );
}
function RequestPage({ go }) {
  const t = useTheme(); const notify = useToast();
  const [v, setV] = useState(""); const [done, setDone] = useState(false);
  return (
    <StaticPage title="Request a calculator" go={go}>
      <p>Missing a tool you need? Tell us what it should do and we'll consider it for the roadmap.</p>
      {done ? <p className={`font-medium ${t.accentText}`}>Thanks — request received.</p> : (
        <div className="space-y-3">
          <textarea value={v} onChange={e => setV(e.target.value)} rows={4} placeholder="e.g. A VAT calculator with multiple country rates…"
            className={`w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500 ${t.input}`} />
          <Btn onClick={() => { if (v.trim()) { setDone(true); notify("Request sent"); } else notify("Add a short description"); }}>Send request</Btn>
        </div>
      )}
    </StaticPage>
  );
}

/* ====================== HEADER / FOOTER / SHELL ====================== */
function Header({ go, view, dark, toggle }) {
  const t = useTheme();
  const [menu, setMenu] = useState(false);
  const nav = [{ label: "Home", v: "home" }, { label: "All calculators", v: "calculators" }, { label: "About", v: "about" }, { label: "Contact", v: "contact" }];
  return (
    <header className={`sticky top-0 z-30 border-b backdrop-blur ${t.header}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <button onClick={() => go("home")} className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white"><Calculator size={18} /></div>
          <span className={`t-display text-lg font-bold ${t.text}`}>Tallyhub</span>
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          {nav.map(n => (
            <button key={n.v} onClick={() => go(n.v)}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${view === n.v ? t.accentText : t.text} ${t.hover}`}>{n.label}</button>
          ))}
          <button onClick={toggle} aria-label="Toggle theme" className={`ml-1 rounded-lg p-2 ${t.hover} ${t.text}`}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </nav>
        <div className="flex items-center gap-1 md:hidden">
          <button onClick={toggle} aria-label="Toggle theme" className={`rounded-lg p-2 ${t.hover} ${t.text}`}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button onClick={() => setMenu(!menu)} aria-label="Menu" className={`rounded-lg p-2 ${t.hover} ${t.text}`}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {menu && (
        <div className={`border-t px-4 py-2 md:hidden ${t.rule}`}>
          {nav.map(n => <button key={n.v} onClick={() => { go(n.v); setMenu(false); }} className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm ${t.hover} ${t.text}`}>{n.label}</button>)}
        </div>
      )}
    </header>
  );
}

function Footer({ go }) {
  const cols = [
    { h: "Calculators", links: TOOLS.map(t => ({ label: t.name, v: "tool", id: t.id })) },
    { h: "Company", links: [{ label: "About", v: "about" }, { label: "Contact", v: "contact" }, { label: "Support", v: "support" }, { label: "Request a tool", v: "request" }] },
    { h: "Legal", links: [{ label: "Privacy Policy", v: "privacy" }, { label: "Cookie Policy", v: "cookies" }, { label: "Terms", v: "terms" }, { label: "Disclaimer", v: "disclaimer" }] },
  ];
  return (
    <footer className="mt-12 bg-slate-900 text-slate-400">
      <AdSlot format="leaderboard" className="mx-auto max-w-6xl px-4 pt-8" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white"><Calculator size={18} /></div>
            <span className="t-display text-lg font-bold text-white">Tallyhub</span>
          </div>
          <p className="mt-3 text-sm">Run the numbers. For free. Private, fast finance calculators that work in your browser.</p>
        </div>
        {cols.map(col => (
          <div key={col.h}>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{col.h}</div>
            <ul className="mt-3 space-y-2 text-sm">
              {col.links.map((l, i) => <li key={i}><button onClick={() => go(l.v, l.id)} className="hover:text-emerald-400">{l.label}</button></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-800 px-4 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Tallyhub · Estimates only, not financial advice · Made with <Heart size={11} className="inline text-emerald-500" /> for people who like clean numbers.
      </div>
    </footer>
  );
}

/* ====================== APP ====================== */
export default function App() {
  const [dark, setDark] = useState(false);
  const [nav, setNav] = useState({ view: "home", id: null });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) setDark(true);
  }, []);

  const notify = useCallback((msg) => {
    setToast(msg);
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, []);

  const go = useCallback((view, id = null) => { setNav({ view, id }); if (view !== "tool") window.scrollTo(0, 0); }, []);
  const t = useMemo(() => TOKENS[dark ? "dark" : "light"], [dark]);

  const fonts = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&display=swap');
      .t-display{font-family:'Space Grotesk',system-ui,sans-serif;letter-spacing:-0.01em}
      .t-num{font-family:'JetBrains Mono',ui-monospace,monospace}
      input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{opacity:.4}
    `}</style>
  );

  let page;
  const sp = (title, body) => <StaticPage title={title} go={go}>{body}</StaticPage>;
  switch (nav.view) {
    case "home": page = <Home go={go} />; break;
    case "calculators": page = <AllCalculators go={go} />; break;
    case "tool": page = <ToolPage id={nav.id} go={go} />; break;
    case "request": page = <RequestPage go={go} />; break;
    case "about": page = sp("About Tallyhub", <>
      <p>Tallyhub exists to make everyday financial math instant, accurate, and genuinely free. Spreadsheets are overkill for a quick mortgage estimate; mental math is error-prone for compound interest. We build the in-between: focused calculators that give you a trustworthy answer in seconds.</p>
      <p>Every tool runs entirely in your browser. Your figures never touch a server, which means your finances stay private and the tools stay fast. We document our formulas and assumptions openly because trust, in this category, is the whole point.</p>
    </>); break;
    case "contact": page = sp("Contact", <p>Questions, corrections, or partnership ideas? Email <span className={t.accentText}>hello@tallyhub.com</span> and we'll reply within two business days.</p>); break;
    case "support": page = sp("Support", <p>Found a bug or a result that looks off? Tell us the tool and the numbers you entered at <span className={t.accentText}>support@tallyhub.com</span>. Accuracy reports jump the queue.</p>); break;
    case "privacy": page = sp("Privacy Policy", <>
      <p>Tallyhub is built privacy-first. The calculations you perform run locally in your browser and are never transmitted to or stored by us.</p>
      <p>We use Google Analytics for anonymous, aggregate traffic statistics and Google AdSense to display ads. These services may set cookies and process limited data per their own policies. You can control cookies via the consent banner and your browser settings. See our Cookie Policy for detail.</p>
    </>); break;
    case "cookies": page = sp("Cookie Policy", <p>We use essential cookies for site function, analytics cookies (Google Analytics) to understand traffic, and advertising cookies (Google AdSense) to show relevant ads. Non-essential cookies load only after you consent via the banner, and you can withdraw consent at any time.</p>); break;
    case "terms": page = sp("Terms & Conditions", <p>Tallyhub's calculators are provided "as is" for informational purposes. While we strive for accuracy, we make no warranty that results are error-free or suitable for any particular decision. By using the site you agree that Tallyhub is not liable for actions taken based on its outputs.</p>); break;
    case "disclaimer": page = sp("Disclaimer", <p>Tallyhub provides estimates, not financial, tax, legal, or investment advice. Results depend on the assumptions you enter and simplified models. Always consult a qualified professional before making financial decisions.</p>); break;
    default: page = <Home go={go} />;
  }

  return (
    <ThemeCtx.Provider value={t}>
      <ToastCtx.Provider value={notify}>
        <div className={`min-h-screen ${t.appBg} ${t.text} antialiased`} style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
          {fonts}
          <Header go={go} view={nav.view} dark={dark} toggle={() => setDark(d => !d)} />
          <main>{page}</main>
          <Footer go={go} />
          {toast && (
            <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
              {toast}
            </div>
          )}
        </div>
      </ToastCtx.Provider>
    </ThemeCtx.Provider>
  );
}
