import { CurrencySelect, useCurrency, formatUSD } from "@/lib/currency";
import { GiftPlans } from "./gift-plans";
import { VerificationQueue } from "./verification-queue";
import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const dailyLabels = {
  registrations: "Регистрации", visits: "Посещения", buyers: "Покупатели", cents: "Выручка",
  payments: "Платежи", posted: "Новые объявления", messages: "Сообщения",
  deals: "Сделки", reviews: "Отзывы", reports: "Жалобы",
};
type Metric = keyof typeof dailyLabels;
type Day = { day: string } & Record<Metric, number>;
const metrics = Object.keys(dailyLabels) as Metric[];
type Receipt = { email: string; paid_at: string; expires_at: string; plan: string; cents: number };
type Report = {
  asOf: string; users: number; confirmed: number; newUsers: number; logins: number;
  visits: number; series: Day[]; listings: number; authors: number; posted: number;
  messages: number; reviews: number; reports: number; deals: number;
  activePaid: number; buyers: number; payments: number; cents: number; receipts: Receipt[];
};
const money = (cents: number) => formatUSD(cents / 100);
const date = (value: string) => new Date(value).toLocaleDateString("ru-RU", { timeZone: "UTC" });
const panel = "rounded-3xl border border-[#e6e5df] bg-white p-4 sm:p-6";
const toggle = "rounded-full px-3 py-2 text-xs font-semibold aria-pressed:bg-[#204c39] aria-pressed:text-white";
const plans: Record<string,string> = {basic:"Базовый", business:"Business", premium:"Premium"};

function Cards({ items }: { items: [string,number|string][] }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
    {items.map(([label,value]) => <div key={label} className="rounded-2xl bg-[#f3f5f0] p-3 sm:p-4">
      <div className="text-xs font-medium text-stone-600">{label}</div>
      <div className="mt-1 break-words text-xl font-bold tabular-nums tracking-tight text-[#204c39] sm:text-2xl">{value.toLocaleString("ru-RU")}</div>
    </div>)}
  </div>;
}

function dailyValue(day: Day, key: Metric) {
  return key === "cents" ? money(day[key]) : day[key].toLocaleString("ru-RU");
}

function Daily({ series }: { series: Day[] }) {
  const [offset,setOffset] = useState(0);
  const day = series[series.length-1-offset];
  const prev = series[series.length-2-offset];
  const rows = [...series].reverse();
  return <section className={panel+" space-y-4"}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-bold">{offset===0 ? "Сегодня" : offset===1 ? "Вчера" : "За день"} · {date(day.day)}</h2>
      <select aria-label="Дата сводки" className="max-w-full rounded-xl border bg-white p-2 text-sm"
        value={offset} onChange={e=>setOffset(Number(e.target.value))}>
        {rows.map((d,i)=><option key={d.day} value={i}>{i===0 ? "Сегодня" : i===1 ? "Вчера" : date(d.day)}</option>)}
      </select>
    </div>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {metrics.slice(0,4).map(key=><div key={key} className="rounded-2xl bg-[#edf4ef] p-3 text-[#204c39]">
        <p className="text-xs">{dailyLabels[key]}</p>
        <p className="my-1 break-words text-xl font-bold tabular-nums sm:text-2xl">{dailyValue(day,key)}</p>
        {prev && <p className="text-xs text-stone-600">{offset===0 ? "Вчера" : date(prev.day)} · {dailyValue(prev,key)}</p>}
      </div>)}
    </div>
    <dl className="grid gap-x-6 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {metrics.slice(4).map(key=><div key={key} className="flex justify-between gap-2 border-b py-2">
        <dt>{dailyLabels[key]}</dt><dd className="font-bold">{dailyValue(day,key)}</dd>
      </div>)}
    </dl>
    <p className="text-xs text-stone-500">Сегодняшние данные обновляются каждую минуту. Прошлые дни показаны целиком, с 00:00 до 00:00 UTC.</p>
    <details>
      <summary className="cursor-pointer font-semibold text-[#204c39]">Таблица по дням за {series.length} дней</summary>
      <div className="mt-3 max-h-80 overflow-auto rounded-xl border">
        <table className="w-full whitespace-nowrap text-right text-xs tabular-nums">
          <thead className="sticky top-0 z-10 bg-[#edf4ef]"><tr>
            <th className="sticky left-0 bg-[#edf4ef] p-3 text-left">Дата</th>
            {metrics.map(key=><th key={key} className="p-3">{dailyLabels[key]}</th>)}
          </tr></thead>
          <tbody>{rows.map((d,i)=><tr key={d.day} className={i===offset ? "bg-[#f3f5f0]" : "bg-white"}>
            <th scope="row" className="sticky left-0 bg-inherit p-3 text-left">{date(d.day)}</th>
            {metrics.map(key=><td key={key} className="p-3">{dailyValue(d,key)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>;
}

function Chart({ series }: { series: Day[] }) {
  const [field,setField] = useState<"visits"|"registrations">("registrations");
  const [index,setIndex] = useState(series.length-1);
  const max = Math.max(1,...series.map(d => d[field]));
  const current = series[index];
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="rounded-full bg-stone-100 p-1">
        <button className={toggle} aria-pressed={field==="registrations"} onClick={() => setField("registrations")}>Регистрации</button>
        <button className={toggle} aria-pressed={field==="visits"} onClick={() => setField("visits")}>Посещения</button>
      </div>
      <output className="font-semibold tabular-nums">{date(current.day)} · {current[field]}</output>
    </div>
    <div className="mt-4 flex h-40 items-stretch gap-px border-b bg-[linear-gradient(#efefeb_1px,transparent_1px)] bg-[length:100%_25%] sm:gap-1">
      {series.map((d,i) => <button key={d.day} aria-label={date(d.day)+" — "+d[field]}
        onClick={() => setIndex(i)} onFocus={() => setIndex(i)} onMouseEnter={() => setIndex(i)}
        className="flex min-w-0 flex-1 items-end justify-center hover:bg-green-50">
        <span className={"w-full max-w-12 rounded-t-md "+(i===index?"bg-[#204c39]":"bg-[#94b7a3]")}
          style={{height:d[field] ? Math.max(2,d[field]/max*100)+"%" : "1px"}} />
      </button>)}
    </div>
    <div className="mt-2 flex justify-between text-xs text-stone-500"><span>{date(series[0].day)}</span><span>{date(series[series.length-1].day)}</span></div>
    <input className="mt-2 w-full accent-[#204c39]" type="range" min={0} max={series.length-1} value={index} aria-label="День на графике" onChange={e=>setIndex(+e.target.value)}/>
    <p className="mt-2 text-xs text-stone-500">Посещения учитывают открытия опубликованной версии с разрешённой аналитикой. Повторные открытия считаются отдельно.</p>
  </div>;
}

type Health = { online: number; connections: number; capacity: number; active: number; errors: number };

function Dashboard() {
  useCurrency();
  const [section,setSection]=useState(window.location.hash);
  useEffect(()=>{
    const sync=()=>setSection(window.location.hash);
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  const switchSection=(hash:string)=>{
    window.history.replaceState(window.history.state,"",window.location.pathname+hash);
    setSection(hash);
  };
  const [pending,setPending]=useState<number>();
  const [health,setHealth] = useState<Health | null>(null);
  const [days,setDays] = useState(30);
  const [page,setPage] = useState(0);
  const [refresh,setRefresh] = useState(0);
  const [report,setReport] = useState<Report|"denied"|"error"|null>(null);
  useEffect(() => {
    let active = true;
    const load = () => {
      if (!supabase) return;
      supabase.rpc("pending_verifications").then(({data})=>{
        if(active && typeof data==="number")setPending(data);
      });
      supabase.rpc("developer_health").then(({data,error})=>{
        if (active) setHealth(error || !data ? null : data);
      });
      supabase.rpc("developer_stats",{days,page_no:page}).then(({data,error}) => {
        if (active) setReport(error?.code==="42501" ? "denied" : error || !data ? "error" : data);
      });
    };
    load();
    const update = () => { if (!document.hidden) load(); };
    window.addEventListener("focus",update);
    const timer = window.setInterval(update,60000);
    return () => { active=false; window.clearInterval(timer); window.removeEventListener("focus",update); };
  },[days,page,refresh]);
  if (report==="denied") return <p>Доступ к статистике есть только у разработчика.</p>;
  if (report==="error") return <button className="underline" onClick={()=>setRefresh(n=>n+1)}>Не удалось загрузить данные. Повторить</button>;
  if (!report) return <p role="status">Загружаем статистику…</p>;
  const r = report;
  const tabs=<nav className="flex flex-wrap gap-1 rounded-2xl bg-white p-2" aria-label="Разделы разработчика">
    <button className={toggle} aria-pressed={section!=="#verification" && section!=="#gifts"} onClick={()=>switchSection("")}>Статистика</button>
    <button className={toggle} aria-pressed={section==="#verification"} onClick={()=>switchSection("#verification")}>Верификация{pending? " · "+pending : ""}</button>
    <button className={toggle} aria-pressed={section==="#gifts"} onClick={()=>switchSection("#gifts")}>Подарить тариф</button>
    <CurrencySelect />
  </nav>;
  if(section==="#gifts")return <>{tabs}<GiftPlans/></>;
  if(section==="#verification")return <>{tabs}<VerificationQueue onCount={setPending}/></>;
  return <>
    {tabs}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-3xl font-bold tracking-tight">Обзор Donely</h1>
        <p className="mt-1 text-xs text-stone-500">Обновлено в {r.asOf.slice(11,16)} UTC · Дни считаются по UTC</p>
      </div>
      <div className="flex items-center gap-2">
        <div className="rounded-full bg-white p-1">{[7,30,90].map(n=><button key={n} className={toggle} aria-pressed={n===days}
          onClick={()=>{ if(days!==n){ setReport(null); setPage(0); setDays(n); } }}>{n} дней</button>)}</div>
        <button aria-label="Обновить" className="rounded-full bg-white p-3" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={16}/></button>
      </div>
    </div>
    <section className="rounded-3xl bg-[#193f30] p-5 text-white sm:p-7">
      <h2 className="text-sm text-white/80">Сейчас на платформе</h2>
      <div className="mt-4 grid grid-cols-2 gap-5 md:grid-cols-4">
        {([["Аккаунты",r.users],["Почта подтверждена",r.confirmed],["Авторы объявлений",r.authors],["Объявления",r.listings]] as const).map(([label,value])=>
          <div key={label}><div className="text-3xl font-semibold tabular-nums">{value}</div><div className="mt-1 text-xs text-white/80">{label}</div></div>)}
      </div>
    </section>
    <section className={panel+" space-y-3"}>
      <h2 className="text-xl font-bold">Нагрузка сейчас</h2>
      {health ? <>
        <Cards items={[["Аккаунты онлайн",health.online],["Соединения с БД",health.connections+" / "+health.capacity],
          ["Активные запросы БД",health.active],["Ошибки за час",health.errors]]}/>
        <p className="text-xs text-stone-500">Онлайн — уникальные аккаунты с видимой вкладкой за последние 2 минуты, без гостей и Do Not Track. Соединения включают служебные подключения. Ошибки учитываются по отчётам приложения.</p>
      </> : <p className="text-sm">Нет данных о нагрузке</p>}
    </section>
    <Daily series={r.series} key={r.series[0].day}/>
    <section className={panel+" space-y-5"}>
      <h2 className="text-xl font-bold">Аудитория за {days} дней</h2>
      <Cards items={[["Новые аккаунты",r.newUsers],["Входили в аккаунт",r.logins],["Посещения",r.visits],["Новые объявления",r.posted]]}/>
      <Chart series={r.series}/>
    </section>
    <section className={panel+" space-y-4"}>
      <h2 className="text-xl font-bold">Подписки и платежи</h2>
      <Cards items={[["Платят сейчас",r.activePaid],["Покупатели за период",r.buyers],["Платежи за период",r.payments],["Выручка за период",money(r.cents)]]}/>
      {!r.payments && <p className="rounded-xl bg-amber-50 p-4 text-amber-950">За период нет подтверждённых платежей. Приём оплаты пока не подключён. Бесплатный доступ к Business в продажи не входит.</p>}
      {r.payments>0 && <>
        <h3 className="font-semibold">Покупатели и продления</h3>
        <div className="divide-y">{r.receipts.map((item,i)=><div key={i} className="grid items-center gap-1 py-3 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="break-all font-medium">{item.email}</div><div>{plans[item.plan]}</div>
          <div className="text-xs text-stone-600">{date(item.paid_at)}<br/>до {date(item.expires_at)}</div>
          <div className="font-bold sm:text-right">{money(item.cents)}</div>
        </div>)}</div>
        <div className="flex justify-between">
          <button disabled={!page} className="disabled:opacity-40" onClick={()=>setPage(page-1)}>← Назад</button>
          <span>{page+1} / {Math.ceil(r.payments/20)}</span>
          <button disabled={(page+1)*20>=r.payments} className="disabled:opacity-40" onClick={()=>setPage(page+1)}>Дальше →</button>
        </div>
      </>}
    </section>
    <section className={panel+" space-y-4"}>
      <h2 className="text-xl font-bold">Действия за {days} дней</h2>
      <Cards items={[["Сообщения",r.messages],["Завершённые сделки",r.deals],["Отзывы",r.reviews],["Жалобы",r.reports]]}/>
    </section>
  </>;
}

export default function DeveloperScreen() {
  const {ready,user} = useAuth();
  return <main className="min-h-screen bg-[#f3f3ef] text-sm text-stone-900">
    <div className="mx-auto max-w-5xl space-y-5 px-4 pb-20 pt-[max(20px,env(safe-area-inset-top))]">
      <header className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <a href="/cabinet" className="flex items-center gap-1"><ArrowLeft size={16}/>Кабинет</a>
        <span className="flex items-center gap-1 text-[#204c39]"><ShieldCheck size={17}/>Разработчик</span>
      </header>
      {!ready ? <p>Проверяем доступ…</p> : user ? <Dashboard key={user.id}/> : <a className="underline" href="/cabinet">Войти в аккаунт Donely</a>}
    </div>
  </main>;
}
