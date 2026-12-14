import { useState, useSyncExternalStore } from "react";

const signs = { EUR: "€", USD: "$", TRY: "₺", GBP: "£" };
type Code = keyof typeof signs;
const codes = Object.keys(signs) as Code[];
type Quotes = { date: string; rates: Record<Code, number> };
const preference = "donely.currency";
const cache = "donely.fx.v1";
// Last successful Frankfurter quote bundled for a first launch offline.
let quotes: Quotes = {date:"2026-12-11", rates:{EUR:1, USD:1.082, TRY:55.4064, GBP:0.83505}};
let selected: Code = "EUR";
function valid(q: Quotes) {
  return q && /^\d{4}-\d{2}-\d{2}$/.test(q.date) && q.date >= quotes.date &&
    q.rates?.EUR === 1 && codes.every(c => Number.isFinite(q.rates[c]) && q.rates[c] > 0);
}
try {
  const saved = localStorage.getItem(preference) as Code;
  if (codes.includes(saved)) selected = saved;
  const cached = JSON.parse(localStorage.getItem(cache) || "null");
  if (valid(cached)) quotes = cached;
} catch { /* Private browsing may disable storage. */ }

const format = new Intl.NumberFormat("ru-RU", {maximumFractionDigits:2});
function snapshot(code: Code, {date, rates}: Quotes) {
  const rate = rates[code];
  const sign = signs[code];
  const money = (eur: number) => sign + format.format(eur * rate);
  const usd = (amount: number) => money(amount / rates.USD);
  const input = (eur: number) => format.format(eur * rate).replace(/\s/g,"").replace(",",".");
  return {code, date, rate, sign, money, usd, input};
}
let current = snapshot(selected, quotes);
const subscribers = new Set<() => void>();
function publish() {
  current = snapshot(selected, quotes);
  subscribers.forEach(fn => fn());
}
export function chooseCurrency(code: Code) {
  if (!codes.includes(code)) return;
  selected = code;
  try { localStorage.setItem(preference, code); } catch { /* session only */ }
  publish();
}
let lastCheck = 0;
async function refresh() {
  if (Date.now() - lastCheck < 3600000) return;
  lastCheck = Date.now();
  try {
    const response = await fetch("https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,TRY,GBP", {referrerPolicy:"no-referrer", credentials:"omit"});
    if (!response.ok) throw new Error();
    const data = await response.json();
    const next = {date:data.date, rates:{...data.rates, EUR:1}};
    if (data.base !== "EUR" || !valid(next)) throw new Error();
    quotes = next;
    publish();
    localStorage.setItem(cache, JSON.stringify(next));
  } catch { lastCheck = Date.now() - 3300000; }
}
export function startCurrency() {
  void refresh();
  window.addEventListener("online", refresh);
  window.addEventListener("focus", refresh);
  window.setInterval(refresh, 3600000);
  window.addEventListener("storage", event => {
    const code = event.newValue as Code;
    if (event.key === preference && codes.includes(code)) { selected = code; publish(); }
  });
}
function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => { subscribers.delete(fn); };
}
export const useCurrency = () => useSyncExternalStore(subscribe, () => current);
export const formatUSD = (value: number) => current.usd(value);
export const formatEUR = (value: number) => current.money(value);

// Keep the unrounded base amount across currency switches and unrelated edits.
export function useAmount(initial?: number | null) {
  const fx = useCurrency();
  const [entry, setEntry] = useState({eur: initial ?? null, raw: "", rate: 0});
  const value = entry.rate === fx.rate ? entry.raw : entry.eur == null ? "" : fx.input(entry.eur);
  const change = (text: string) => {
    const raw = text.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15))
      .replace(/[\s٬]/g, "").replace(/[,٫]/, ".");
    if (!/^\d{0,14}\.?\d{0,2}$/.test(raw)) return;
    setEntry({raw, rate: fx.rate, eur: raw && raw !== "." ? Number(raw) / fx.rate : null});
  };
  const reset = (eur: number | null) => setEntry({eur, raw:"", rate:0});
  return {value, change, reset, eur:entry.eur, fx};
}

export function CurrencySelect({details=false}: {details?:boolean}) {
  const {code, date} = useCurrency();
  return <span className="inline-flex shrink-0 items-center gap-2">
    {details && <small className="text-[11px] text-stone-500">Frankfurter · {date.split("-").reverse().join(".")}</small>}
    <select dir="ltr" aria-label="Валюта / Currency / Para birimi" value={code}
      title={"Frankfurter · " + date} onChange={e => chooseCurrency(e.target.value as Code)}
      className="h-8 w-[58px] cursor-pointer rounded-full border border-[#cfe0d5] bg-[#e6efe9] pl-1.5 text-[11px] font-bold text-[#204c39]">
      {codes.map(c => <option key={c} value={c}>{c}</option>)}
    </select>
  </span>;
}
