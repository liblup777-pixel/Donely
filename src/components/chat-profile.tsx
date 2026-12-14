import { useCurrency, CurrencySelect } from "@/lib/currency";
import { reviewPath } from "./listing-actions";
import { thumbnail } from "@/lib/thumbnail";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, Star, ImageIcon, CircleCheck } from "lucide-react";
import { locationLabel } from "@/lib/locations";
import { supabase } from "@/lib/supabase";

export interface Peer {
  peer: string;
  peer_role: "client" | "performer";
  name: string | null;
  avatar: string | null;
  city: string | null;
  headline: string | null;
  about: string | null;
  verified: boolean | null;
  joined: string | null;
}

type Person = { name: string; peer?: Peer };
export function Avatar({ person, small }: { person: Person; small?: boolean }) {
  const avatar = person.peer?.avatar;
  return (
    <span className={(small ? "size-6 " : "size-10 ") + "grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#e6efe9] text-xs font-bold text-[#1f4d36]"}>
      {avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
        : person.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}
    </span>
  );
}

type Listing = { id: string; title: string; price: number | null; photo: string | null; city: string; kind: string };
type Review = { rating: number; body: string; title: string; date: string };
type Details = { listings: Listing[]; reviews: Review[]; deals: { kind: string; month: string }[] };
const categories: Record<string,string> = { service: "Услуги", estate: "Недвижимость", auto: "Авто", goods: "Товары", product: "Товары" };
const month = (value: string) => new Date(value.slice(0,7) + "-01T12:00Z").toLocaleDateString("ru-RU", {month:"long",year:"numeric"});

export function ChatProfile({ person, close }: { person: Person; close: () => void }) {
  const fx = useCurrency();
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Details | "error" | null>(null);
  const [retry, setRetry] = useState(0);
  const id = person.peer?.peer;
  const p = person.peer;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { el.close(); document.body.style.overflow = previous; };
  }, []);
  useEffect(() => {
    if (!id || !supabase) return;
    let active = true;
    setData(null);
    supabase.rpc("peer_portfolio", {person:id}).then(({data,error}) => {
      if (active) setData(error || !data ? "error" : data);
    });
    return () => { active = false; };
  }, [id, retry]);

  return (
    <dialog ref={dialog} aria-label="Профиль собеседника" onCancel={close}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-[#f3f3ef] p-0 text-sm text-[#20241f] [overflow-wrap:anywhere] backdrop:bg-white">
      <header className="sticky top-0 z-10 border-b bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <button onClick={close} aria-label="Закрыть профиль" className="flex items-center gap-2 rounded-full bg-[#edf4ef] px-4 py-3 font-semibold text-[#1f4d36]"><ArrowLeft size={17}/>К чатам</button>
          <span className="font-bold">Профиль собеседника</span><CurrencySelect />
        </div>
      </header>
      <div className="mx-auto max-w-5xl space-y-5 px-4 pb-24 pt-5">
        <section className="rounded-3xl bg-[#193f30] p-5 text-white sm:p-8">
          <div className="flex items-center gap-4">
            <div className="[&>span]:size-20 [&>span]:text-xl sm:[&>span]:size-24"><Avatar person={person} /></div>
            <div>
              <h1 className="text-xl font-bold sm:text-3xl">{person.name} {p?.verified && <BadgeCheck aria-label="Профиль подтверждён" className="inline size-5" />}</h1>
              {p?.headline && <p className="mt-1">{p.headline}</p>}
              <p className="mt-1 text-xs text-white/75">{[p?.city && locationLabel(p.city), p?.joined && "На Donely с " + p.joined.slice(0,4)].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          {p?.about && <p className="mt-5 max-w-2xl whitespace-pre-line">{p.about}</p>}
          {data && data !== "error" && <div className="mt-5 grid grid-cols-3 gap-1 border-t border-white/20 pt-4 text-center">
            {([["listings","Объявления"],["reviews","Отзывы"],["deals","Сделки"]] as const).map(([key,title]) =>
              <button key={key} className="rounded-xl py-1 text-xs hover:bg-white/10 sm:text-sm" onClick={() => dialog.current?.querySelector("#peer-"+key)?.scrollIntoView({block:"start"})}>
                <span className="block text-2xl font-bold">{data[key].length}</span>{title}
              </button>)}
          </div>}
        </section>
        {!id ? <p>Профиль недоступен</p> : !data ? <p>Загружаем профиль…</p> : data === "error" ?
          <button className="underline" onClick={() => setRetry(n => n + 1)}>Не удалось загрузить профиль. Повторить</button> : <>
          <section id="peer-listings" className="scroll-mt-24">
            <h2 className="mb-3 text-xl font-bold">Объявления · {data.listings.length}</h2>
            {!data.listings.length && <p>Пока нет объявлений</p>}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {data.listings.map(l => <a key={l.id} className="overflow-hidden rounded-2xl bg-white transition hover:shadow-md" target="_blank" rel="noopener noreferrer"
                href={"/?listing=" + encodeURIComponent(l.id)}>
                <div className="grid aspect-[4/3] place-items-center bg-[#e1ebe4] text-[#44634f]">
                  {l.photo ? <img loading="lazy" referrerPolicy="no-referrer" alt="" className="aspect-[4/3] w-full object-cover" src={thumbnail(l.photo)} onError={e => { if (e.currentTarget.getAttribute("src") !== l.photo) e.currentTarget.src = l.photo!; }}/> : <ImageIcon size={34}/>}
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-xs text-stone-500">{categories[l.kind]} · {locationLabel(l.city)}</p>
                  <h3 className="line-clamp-2 font-semibold">{l.title} ↗</h3>
                  <p className="font-bold text-[#1f4d36]">{l.price == null ? "По договорённости" : fx.money(l.price)}</p>
                </div>
              </a>)}
            </div>
          </section>
          <div className="grid items-start gap-4 md:grid-cols-[3fr_2fr]">
            <section id="peer-reviews" className="scroll-mt-24 rounded-3xl bg-white p-5">
              <h2 className="flex flex-wrap items-center justify-between gap-2 text-lg font-bold">Отзывы · {data.reviews.length}
                {!!data.reviews.length && <span className="flex items-center gap-1 text-[#1f4d36]"><Star size={16} fill="currentColor" />
                  {(data.reviews.reduce((sum,r) => sum + r.rating, 0) / data.reviews.length).toFixed(1)} / 5</span>}
              </h2>
              {data.listings.length>0 && <details className="mt-3">
                <summary className="w-fit cursor-pointer rounded-xl bg-[#1f4d36] px-4 py-3 font-semibold text-white">Оставить отзыв</summary>
                <p className="mt-3 text-xs text-stone-600">Выберите объявление</p>
                {data.listings.map(l=><a className="mt-2 block break-words border-t py-2 font-semibold text-[#1f4d36]" key={l.id} href={reviewPath(l.id)}>{l.title} →</a>)}
              </details>}
              {!data.reviews.length && <p className="mt-3 text-stone-500">Пока нет отзывов</p>}
              {data.reviews.map((r,i) => <article key={i} className="mt-4 border-t pt-4">
                <p className="text-xs text-stone-500"><b className="text-[#1f4d36]">★ {r.rating}</b> · {r.title} · {month(r.date)}</p>
                <p className="mt-2 whitespace-pre-line">{r.body}</p>
              </article>)}
            </section>
            <section id="peer-deals" className="scroll-mt-24 rounded-3xl bg-white p-5">
              <h2 className="text-lg font-bold">Завершённые сделки · {data.deals.length}</h2>
              <p className="mt-2 text-xs text-stone-500">{data.deals.length ? "Подтверждены обоими участниками" : "Пока нет подтверждённых сделок"}</p>
              {data.deals.map((d,i) => <div key={i} className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                <CircleCheck size={17} className="text-[#1f4d36]"/>{categories[d.kind] || "Сделка"}<span className="ml-auto text-xs text-stone-500">{month(d.month)}</span>
              </div>)}
            </section>
          </div>
        </>}
      </div>
    </dialog>
  );
}
