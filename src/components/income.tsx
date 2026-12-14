import { useLanguage } from "@/lib/i18n";
import { useAmount, useCurrency, formatEUR } from "@/lib/currency";
import { useEffect, useRef, useState } from "react";
import { Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Entries = Record<string, number>;
const pad = (n: number) => String(n).padStart(2, "0");
const monthKey = (date: Date) => date.getFullYear() + "-" + pad(date.getMonth()+1);
const monthLabel = (date: Date) => date.toLocaleString("ru-RU", {month:"long"});

export const formatIncome = (cents: number) => formatEUR(cents / 100);

export function useIncome(owner: string, enabled: boolean) {
  useCurrency();
  const [entries, setEntries] = useState<Entries>({});
  const [status, setStatus] = useState<"loading"|"ready"|"error">("loading");
  const [retry, setRetry] = useState(0);
  const now = new Date();
  const prior = new Date(now.getFullYear(), now.getMonth()-1, 1);
  const start = monthKey(prior) + "-01";
  const today = monthKey(now) + "-" + pad(now.getDate());

  useEffect(() => {
    if (!enabled || !supabase) return;
    let active = true;
    setStatus("loading");
    supabase.from("performer_income").select("day,cents").eq("owner_id", owner)
      .gte("day",start).lte("day",today).then(({ data, error }) => {
        if (!active) return;
        if (error) return setStatus("error");
        setEntries(Object.fromEntries(data.map(row => [row.day,row.cents])));
        setStatus("ready");
      });
    return () => { active = false; };
  }, [owner, enabled, start, today, retry]);

  const days = (date: Date) => new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
  const labels = Array.from({length:Math.max(days(now),days(prior))}, (_,i) => String(i+1));
  const series = (date: Date) => labels.map(day => entries[monthKey(date)+"-"+pad(Number(day))] ?? 0);
  const chart = {
    title: "Доход исполнителя", icon: Wallet, currentLabel: monthLabel(now), previousLabel: monthLabel(prior),
    current: series(now), previous: series(prior), labels, format: formatIncome,
    pointLabel: (i: number) => i < days(now)
      ? new Date(now.getFullYear(),now.getMonth(),i+1).toLocaleDateString("ru-RU",{day:"numeric",month:"long"})
      : monthLabel(now),
  };
  // Only write against the total we saw. Retry an addition after a concurrent
  // insert or update, but never clear a day whose total changed elsewhere.
  async function save(day: string, delta: number | null) {
    if (!supabase || !day || day < start || day > today ||
        (delta !== null && !Number.isSafeInteger(delta))) throw new Error();
    const db = supabase;
    let previous = entries[day] ?? 0;
    const record = (total: number) => setEntries(prev => ({ ...prev, [day]: total }));
    for (let attempt = 0; attempt < 4; attempt++) {
      const total = delta === null ? 0 : previous + delta;
      if (total < 0 || total > 99999999999) throw new RangeError();
      const table = db.from("performer_income");
      const query = previous === 0
        ? table.insert({ owner_id: owner, day, cents: total })
        : (total ? table.update({ cents: total }) : table.delete())
            .eq("owner_id", owner).eq("day", day).eq("cents", previous);
      const { data, error } = await query.select("cents").maybeSingle();
      if (error && !(previous === 0 && error.code === "23505")) throw error;
      if (data) {
        record(total ? data.cents : 0);
        return;
      }
      const latest = await db.from("performer_income").select("cents")
        .eq("owner_id", owner).eq("day", day).maybeSingle();
      if (latest.error) throw latest.error;
      previous = latest.data?.cents ?? 0;
      record(previous);
      if (delta === null || delta < 0) throw new Error("changed");
    }
    throw new Error("changed");
  }
  return { entries, start, today, chart, status, save, reload: () => setRetry(n => n+1) };
}

export function IncomeEditor({ income }: { income: ReturnType<typeof useIncome> }) {
  const { t } = useLanguage();
  const { entries, start, today, save } = income;
  const [day, setDay] = useState(today);
  const {value, change:setValue, reset, eur, fx} = useAmount();
  const [busy,setBusy] = useState(false);
  const pending = useRef(false);
  const [last, setLast] = useState<number | null>(null);
  const [note,setNote] = useState("");
  async function submit(action: "add" | "undo" | "clear") {
    if (pending.current || !day) return;
    if (action === "clear" && !confirm(t("Удалить весь доход за выбранный день?"))) return;
    const raw = value.trim().replace(",",".");
    if (action === "add" && (!/^\d{1,9}(\.\d{1,2})?$/.test(raw) || Number(raw)<=0))
      return setNote("Введите положительную сумму с точностью до двух знаков после запятой.");
    const cents = Math.round((eur ?? 0) * 100);
    if (action === "add" && cents < 1) return setNote("Сумма вне допустимого диапазона.");
    if (action === "undo" && !last) return;
    pending.current = true;
    setBusy(true);
    setNote("");
    try {
      await save(day, action === "clear" ? null : action === "undo" ? -last! : cents);
      reset(null);
      setLast(action === "add" ? cents : null);
      setNote(action === "add" ? "Доход добавлен" : action === "undo" ? "Добавление отменено" : "Запись удалена");
    } catch (error) {
      if (error instanceof Error && error.message === "changed") {
        setLast(null);
        setNote("Итог изменился. Проверьте сумму за день.");
      } else {
        setNote(error instanceof RangeError ? "Сумма вне допустимого диапазона." : "Не удалось сохранить. Проверьте соединение и повторите.");
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return <form className="my-3 rounded-2xl bg-white p-3 text-sm" onSubmit={e=>{e.preventDefault(); void submit("add");}}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <b>Доход за день</b>
      <output className="font-bold tabular-nums text-[#1f4d36]">{formatIncome(entries[day] ?? 0)}</output>
    </div>
    <p className="mt-1 text-xs text-stone-500">Каждая сумма прибавляется к доходу за выбранный день.</p>
    <div className="my-3 grid grid-cols-2 gap-2">
      <label className="text-xs">Дата
        <input required disabled={busy} type="date" min={start} max={today} value={day}
          className="mt-1 block h-11 w-full min-w-0 rounded-xl border px-2 text-sm"
          onChange={e=>{setDay(e.target.value); reset(null); setLast(null); setNote("");}}/>
      </label>
      <label className="text-xs">Сумма, {fx.sign}
        <input required disabled={busy} inputMode="decimal" placeholder="0,00" value={value}
          className="mt-1 block h-11 w-full min-w-0 rounded-xl border px-2 text-base"
          onChange={e=>{setValue(e.target.value);setNote("");}}/>
      </label>
    </div>
    {eur != null && fx.code !== "EUR" && fx.money(Math.round(eur * 100) / 100) !== fx.money(eur) &&
      <p className="mb-2 text-xs text-stone-600"><span>Сумма после округления</span> · {fx.money(Math.round(eur * 100) / 100)}</p>}
    <div className="flex flex-wrap items-center gap-3">
      <button disabled={busy} className="rounded-xl bg-[#1f4d36] px-4 py-2 font-semibold text-white">
        {busy ? "Сохраняем…" : "Добавить доход"}
      </button>
      {last !== null && <button type="button" disabled={busy} className="font-semibold text-[#1f4d36]" onClick={()=>submit("undo")}>
        <span>Отменить добавление</span> · {formatIncome(last)}
      </button>}
      {!!entries[day] && <button type="button" disabled={busy} className="text-xs text-red-700" onClick={()=>submit("clear")}>Очистить день</button>}
    </div>
    {note && <p role="status" className="mt-2 text-xs">{note}</p>}
  </form>;
}
