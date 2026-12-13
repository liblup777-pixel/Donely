import { useEffect, useState } from "react";
import { Heart, Share2, Star } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { countActivity } from "@/lib/activity";
import { AuthModal } from "./auth-modal";

type Review = { author_id: string; rating: number; body: string };
const path = (id: string) => "/?listing=" + encodeURIComponent(id);
const button = "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50";

export function SavedListings() {
  const { user } = useAuth();
  const [rows, setRows] = useState<{id: string; title: string}[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user || !supabase) return;
    let active = true;
    supabase.from("favorites").select("listings(id,title)").eq("owner_id", user.id)
      .order("created_at", { ascending: false }).then(({ data, error }) => {
        if (!active) return;
        setFailed(!!error);
        setRows((data ?? []).flatMap(row => row.listings).filter(Boolean));
      });
    return () => { active = false; };
  }, [user?.id]);
  if (!user) return null;
  return <section className="mt-4 rounded-2xl bg-white p-4 text-sm">
    <h2 className="flex items-center gap-2 font-bold"><Heart size={16}/>Избранное · {rows.length}</h2>
    {!rows.length && <p className="mt-2 text-xs text-stone-500">{failed ? "Не удалось загрузить список" : "Нажмите на сердце в объявлении, чтобы сохранить его."}</p>}
    {rows.map(row => <a className="mt-2 block border-t pt-2 text-[#1f4d36]" key={row.id} href={path(row.id)}>{row.title} ↗</a>)}
  </section>;
}

export function ListingActions({ id, owner }: { id: string; owner?: string | null }) {
  const { user } = useAuth();
  const [auth, setAuth] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const [version, refresh] = useState(0);
  const mine = reviews.find(r => r.author_id === user?.id);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    setReady(false);
    Promise.all([
      supabase.from("reviews").select("author_id,rating,body").eq("listing_id", id).order("created_at", {ascending:false}),
      user ? supabase.from("favorites").select("listing_id").eq("owner_id", user.id).eq("listing_id", id).maybeSingle() : null,
    ]).then(([result, favorite]) => {
      if (!active) return;
      if (result.error || favorite?.error) return setNote("Не удалось загрузить отзывы или избранное");
      const rows = result.data ?? [];
      const own = rows.find(row => row.author_id === user?.id);
      setReviews(rows);
      setRating(own?.rating ?? 0);
      setBody(own?.body ?? "");
      setSaved(!!favorite?.data);
      setReady(true);
    });
    return () => { active = false; };
  }, [id, user?.id, version]);

  async function change(action: "save" | "post" | "delete") {
    if (!user) return setAuth(true);
    if (!supabase || busy || !ready) return;
    setBusy(true);
    setNote("");
    try {
      if (action === "save") {
        const table = supabase.from("favorites");
        const result = await (saved ? table.delete().eq("listing_id", id).eq("owner_id",user.id)
          : table.insert({listing_id:id}));
        if (result.error) throw result.error;
        if (!saved) countActivity("favorite");
        setSaved(!saved);
      } else {
        const table = supabase.from("reviews");
        const fields = { rating, body: body.trim() };
        const query = action === "delete" ? table.delete().eq("listing_id",id).eq("author_id",user.id)
          : mine ? table.update(fields).eq("listing_id",id).eq("author_id",user.id)
          : table.insert({listing_id:id, ...fields});
        const result = await query.select("rating").single();
        if (result.error) throw result.error;
        if (action === "post") countActivity("review");
        refresh(v => v + 1);
      }
    } catch { setNote("Не удалось сохранить изменения. Попробуйте ещё раз."); }
    finally { setBusy(false); }
  }

  async function share() {
    const origin = ["localhost","127.0.0.1"].includes(location.hostname)
      ? "https://friends.donely-app.pages.dev" : location.origin;
    const url = origin + path(id);
    setNote("");
    try {
      if (navigator.share) await navigator.share({ url });
      else { await navigator.clipboard.writeText(url); setNote("Ссылка скопирована"); }
      countActivity("share");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) window.prompt("Скопируйте ссылку", url);
    }
  }

  return <section className="mt-4 rounded-2xl bg-white p-3 text-sm text-stone-800">
    <div className="flex flex-wrap gap-2">
      <button className={button} disabled={!ready || busy} aria-pressed={saved} onClick={() => change("save")}>
        <Heart size={16} fill={saved ? "#1f4d36" : "none"}/>{saved ? "В избранном" : "В избранное"}
      </button>
      <button className={button} onClick={share}><Share2 size={16}/>Поделиться</button>
    </div>
    {note && <p role="status" className="mt-2 text-xs">{note}</p>}
    {ready && <details className="mt-3">
      <summary className="cursor-pointer font-semibold">
        {reviews.length ? "★ " + (reviews.reduce((n,r) => n + r.rating,0)/reviews.length).toFixed(1) + " · Отзывы (" + reviews.length + ")" : "Отзывы · пока нет оценок"}
      </summary>
      {reviews.map(row => <p key={row.author_id} className="mt-3 break-words border-t pt-2">
        <b>{row.rating} ★ {row === mine && "· Вы"}</b> {row.body}
      </p>)}
      {!user ? <button className="mt-3 underline" onClick={() => setAuth(true)}>Войти и оставить отзыв</button>
        : owner && user.id !== owner && <div className="mt-3">
          {[1,2,3,4,5].map(i => <button key={i} aria-label={i + " из 5"} aria-pressed={rating === i} className="p-1 text-amber-500" onClick={() => setRating(i)}>
            <Star size={24} fill={i <= rating ? "currentColor" : "none"}/>
          </button>)}
          <textarea maxLength={1000} className="mb-2 block w-full rounded-lg border p-2" placeholder="Как прошло общение?" value={body} onChange={e => setBody(e.target.value)}/>
          <button className={button} disabled={busy || !rating || body.trim().length < 2} onClick={() => change("post")}>{mine ? "Обновить отзыв" : "Оставить отзыв"}</button>
          {mine && <button className="ml-3 text-red-700" disabled={busy} onClick={() => confirm("Удалить отзыв?") && change("delete")}>Удалить</button>}
        </div>}
    </details>}
    <AuthModal open={auth} onClose={() => setAuth(false)}/>
  </section>;
}
