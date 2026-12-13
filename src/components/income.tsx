import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Entries = Record<string, number>;
const pad = (n: number) => String(n).padStart(2, "0");
const monthKey = (date: Date) => date.getFullYear() + "-" + pad(date.getMonth()+1);
const monthLabel = (date: Date) => date.toLocaleString("ru-RU", {month:"long"});
const euro = new Intl.NumberFormat("ru-RU", {style:"currency",currency:"EUR",minimumFractionDigits:0});
export const formatIncome = (cents: number) => euro.format(cents / 100);

export function useIncome(owner: string, enabled: boolean) {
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
  async function save(day: string, cents: number) {
    if (!supabase || day < start || day > today || !Number.isSafeInteger(cents)) throw new Error();
    const table = supabase.from("performer_income");
    const query = cents === 0 ? table.delete().eq("owner_id",owner).eq("day",day)
      : table.upsert({owner_id:owner,day,cents},{onConflict:"owner_id,day"});
    const { error } = await query.select("day").single();
    if (error) throw error;
    setEntries(prev => ({...prev, [day]:cents}));
  }
  return { entries, start, today, chart, status, save, reload: () => setRetry(n => n+1) };
}

export function IncomeEditor({ income }: { income: ReturnType<typeof useIncome> }) {
  const { entries, start, today, save } = income;
  const [day, setDay] = useState(today);
  const display = (date: string) => entries[date] ? String(entries[date]/100).replace(".",",") : "";
  const [value,setValue] = useState(display(today));
  const [busy,setBusy] = useState(false);
  const [note,setNote] = useState("");
  async function submit(remove: boolean) {
    if (busy) return;
    if (remove && !confirm("Удалить сумму за выбранный день?")) return;
    const raw = value.trim().replace(",",".");
    if (!remove && (!/^\d{1,9}(\.\d{1,2})?$/.test(raw) || Number(raw)<=0))
      return setNote("Введите сумму больше нуля с точностью до цента.");
    setBusy(true);
    setNote("");
    try {
      await save(day, remove ? 0 : Math.round(Number(raw)*100));
      if (remove) setValue("");
      setNote(remove ? "Запись удалена" : "Сумма сохранена");
    } catch { setNote("Не удалось сохранить. Проверьте соединение и повторите."); }
    finally { setBusy(false); }
  }
  return <form className="my-3 rounded-2xl bg-white p-3 text-sm" onSubmit={e=>{e.preventDefault(); void submit(false);}}>
    <b>Доход за день</b>
    <p className="mt-1 text-xs text-stone-500">Укажите общую сумму за выбранную дату. Она видна только вам.</p>
    <div className="my-3 grid grid-cols-2 gap-2">
      <label className="text-xs">Дата
        <input required disabled={busy} type="date" min={start} max={today} value={day}
          className="mt-1 block h-11 w-full min-w-0 rounded-xl border px-2 text-sm"
          onChange={e=>{setDay(e.target.value); setValue(display(e.target.value)); setNote("");}}/>
      </label>
      <label className="text-xs">Сумма, €
        <input required disabled={busy} inputMode="decimal" placeholder="0,00" value={value}
          className="mt-1 block h-11 w-full min-w-0 rounded-xl border px-2 text-base"
          onChange={e=>{setValue(e.target.value);setNote("");}}/>
      </label>
    </div>
    <div className="flex items-center gap-3">
      <button disabled={busy} className="rounded-xl bg-[#1f4d36] px-4 py-2 font-semibold text-white">
        {busy ? "Сохраняем…" : entries[day] ? "Обновить сумму" : "Сохранить доход"}
      </button>
      {!!entries[day] && <button type="button" disabled={busy} className="text-red-700" onClick={()=>submit(true)}>Удалить</button>}
    </div>
    {note && <p role="status" className="mt-2 text-xs">{note}</p>}
  </form>;
}
