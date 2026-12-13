import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Star, X } from "lucide-react";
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

type Listing = { id: string; title: string };
type Review = { rating: number; body: string; listing_id: string };
type Details = { listings: Listing[]; reviews: Review[] };

async function details(id: string): Promise<Details> {
  if (!supabase) throw new Error();
  const { data: listings, error } = await supabase.from("listings").select("id,title")
    .eq("owner_id", id).order("created_at", { ascending: false });
  if (error) throw error;
  const reviews: Review[] = [];
  if (listings.length) {
    const ids = listings.map(l => l.id);
    for (;;) {
      const result = await supabase.from("reviews").select("rating,body,listing_id")
        .in("listing_id", ids).order("created_at", { ascending: false }).order("listing_id").order("author_id")
        .range(reviews.length, reviews.length + 499);
      if (result.error) throw result.error;
      reviews.push(...result.data);
      if (result.data.length < 500) break;
    }
  }
  return { listings, reviews };
}

export function ChatProfile({ person, close }: { person: Person; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Details | "error" | null>(null);
  const [retry, setRetry] = useState(0);
  const p = person.peer;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { el.close(); document.body.style.overflow = previous; };
  }, []);
  useEffect(() => {
    if (!p) return;
    let active = true;
    setData(null);
    details(p.peer).then(result => { if (active) setData(result); })
      .catch(() => { if (active) setData("error"); });
    return () => { active = false; };
  }, [p, retry]);

  return (
    <dialog ref={dialog} aria-label="Профиль собеседника" onCancel={close}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      className="m-auto max-h-[88dvh] w-[min(92vw,440px)] overflow-y-auto overscroll-contain rounded-3xl bg-white p-0 text-sm text-[#26241f] shadow-xl backdrop:bg-black/40">
      <div className="space-y-5 p-5 [overflow-wrap:anywhere]">
        <div className="flex items-center gap-3">
          <Avatar person={person} />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold">{person.name} {p?.verified && <BadgeCheck aria-label="Профиль подтверждён" className="inline size-5 text-green-800" />}</h2>
            <p className="text-xs text-stone-500">{[p?.city && locationLabel(p.city), p?.joined && "На Donely с " + p.joined.slice(0,4)].filter(Boolean).join(" · ")}</p>
          </div>
          <button onClick={close} aria-label="Закрыть профиль" className="rounded-full bg-stone-100 p-2"><X size={20} /></button>
        </div>
        {p?.headline && <p className="font-semibold">{p.headline}</p>}
        {p?.about && <p className="whitespace-pre-line">{p.about}</p>}
        {!p ? <p>Профиль недоступен</p> : !data ? <p>Загружаем отзывы…</p> : data === "error" ?
          <button className="underline" onClick={() => setRetry(n => n + 1)}>Не удалось загрузить отзывы и объявления. Повторить</button> : <>
          <div className="rounded-2xl bg-[#edf4ef] p-4 text-[#1f4d36]">
            <h3 className="font-bold">Отзывы по объявлениям · {data.reviews.length}</h3>
            {data.reviews.length ? <div className="mt-1 flex items-center gap-1 text-xl font-bold">
              <Star size={18} fill="currentColor" />
              {(data.reviews.reduce((sum,r) => sum + r.rating, 0) / data.reviews.length).toFixed(1)} / 5
            </div> : <p>Пока нет отзывов</p>}
          </div>
          {data.reviews.slice(0, 3).map((review, i) => <div key={i}>
            <p className="text-xs text-stone-500">★ {review.rating} · {data.listings.find(l => l.id === review.listing_id)?.title}</p>
            <p>{review.body}</p>
          </div>)}
          <div>
            <h3 className="font-bold">Объявления · {data.listings.length}</h3>
            {data.listings.map(l => <a key={l.id} className="block border-b py-3 text-[#1f4d36]" target="_blank" rel="noopener noreferrer"
              href={"/?listing=" + encodeURIComponent(l.id)}>{l.title} ↗</a>)}
          </div>
        </>}
      </div>
    </dialog>
  );
}
