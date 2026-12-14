import { useEffect, useState, useRef } from "react";
import { Heart, Share2, Star } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { countActivity } from "@/lib/activity";
import { AuthModal } from "./auth-modal";

type Review = { author_id: string; rating: number; body: string };
const path = (id: string) => "/?listing=" + encodeURIComponent(id);
const button =
  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50";

export function ListingActions({
  id,
  owner,
}: {
  id: string;
  owner?: string | null;
}) {
  const { user } = useAuth();
  const form = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(
    () => new URLSearchParams(location.search).get("review") === id,
  );
  const [favoriteFailed, setFavoriteFailed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [auth, setAuth] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const [version, refresh] = useState(0);
  const mine = reviews.find((r) => r.author_id === user?.id);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    setReady(false);
    setFailed(false);
    Promise.all([
      supabase
        .from("reviews")
        .select("author_id,rating,body")
        .eq("listing_id", id)
        .order("created_at", { ascending: false }),
      user
        ? supabase
            .from("favorites")
            .select("listing_id")
            .eq("owner_id", user.id)
            .eq("listing_id", id)
            .maybeSingle()
        : null,
    ]).then(([result, favorite]) => {
      if (!active) return;
      if (result.error) return setFailed(true);
      setFavoriteFailed(!!favorite?.error);
      if (favorite?.error) setNote("Не удалось загрузить избранное");
      const rows = result.data ?? [];
      const own = rows.find((row) => row.author_id === user?.id);
      setReviews(rows);
      setRating(own?.rating ?? 0);
      setBody(own?.body ?? "");
      setSaved(!!favorite?.data);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [id, user?.id, version]);

  useEffect(() => {
    if (editing && ready && user)
      form.current?.scrollIntoView?.({ block: "center" });
  }, [editing, ready, user?.id]);

  async function change(action: "save" | "post" | "delete") {
    if (!user) return setAuth(true);
    if (!supabase || busy || !ready) return;
    setBusy(true);
    setNote("");
    try {
      if (action === "save") {
        const table = supabase.from("favorites");
        const result = await (saved
          ? table.delete().eq("listing_id", id).eq("owner_id", user.id)
          : table.insert({ listing_id: id }));
        if (result.error) throw result.error;
        if (!saved) countActivity("favorite");
        setSaved(!saved);
        window.dispatchEvent(new Event("donely:favorites"));
      } else {
        const table = supabase.from("reviews");
        const fields = { rating, body: body.trim() };
        const query =
          action === "delete"
            ? table.delete().eq("listing_id", id).eq("author_id", user.id)
            : mine
              ? table
                  .update(fields)
                  .eq("listing_id", id)
                  .eq("author_id", user.id)
              : table.insert({ listing_id: id, ...fields });
        const result = await query.select("rating").single();
        if (result.error) throw result.error;
        if (action === "post") countActivity("review");
        setEditing(false);
        setNote(action === "delete" ? "Отзыв удалён" : "Отзыв опубликован");
        refresh((v) => v + 1);
      }
    } catch {
      setNote("Не удалось сохранить изменения. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const origin = ["localhost", "127.0.0.1"].includes(location.hostname)
      ? "https://friends.donely-app.pages.dev"
      : location.origin;
    const url = origin + path(id);
    setNote("");
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Ссылка скопирована");
      }
      countActivity("share");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        window.prompt("Скопируйте ссылку", url);
    }
  }

  return (
    <section className="mt-4 rounded-2xl bg-white p-3 text-sm text-stone-800">
      <div className="flex flex-wrap gap-2">
        <button
          className={button}
          disabled={!ready || busy || favoriteFailed}
          aria-pressed={saved}
          onClick={() => change("save")}
        >
          <Heart size={16} fill={saved ? "#1f4d36" : "none"} />
          {saved ? "В избранном" : "В избранное"}
        </button>
        <button className={button} onClick={share}>
          <Share2 size={16} />
          Поделиться
        </button>
      </div>
      {note && (
        <p role="status" className="mt-2 text-xs">
          {note}
        </p>
      )}
      {failed && (
        <button
          className="mt-3 underline"
          onClick={() => refresh((v) => v + 1)}
        >
          Не удалось загрузить отзывы. Повторить
        </button>
      )}
      {ready && (
        <div className="mt-3 border-t pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">
              {reviews.length
                ? "★ " +
                  (
                    reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
                  ).toFixed(1) +
                  " · Отзывы (" +
                  reviews.length +
                  ")"
                : "Отзывы · пока нет оценок"}
            </h2>
            {owner && owner !== user?.id && !editing && (
              <button
                className="inline-flex items-center gap-2 rounded-xl bg-[#1f4d36] px-4 py-3 font-semibold text-white"
                onClick={() => (user ? setEditing(true) : setAuth(true))}
              >
                <Star size={16} />
                {mine ? "Изменить отзыв" : "Оставить отзыв"}
              </button>
            )}
          </div>
          {owner && owner === user?.id && !reviews.length && (
            <p className="mt-1 text-xs text-stone-500">
              Это ваше объявление. Оставить отзыв могут другие пользователи.
            </p>
          )}
          {editing && !user && (
            <button className="mt-3 underline" onClick={() => setAuth(true)}>
              Войти и оставить отзыв
            </button>
          )}
          {editing && user && owner && user.id !== owner && (
            <div ref={form} className="mt-3">
              <p>Оцените общение с автором</p>
              <div className="flex flex-wrap">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    aria-label={i + " из 5"}
                    aria-pressed={rating === i}
                    className="p-2 text-amber-500"
                    onClick={() => setRating(i)}
                  >
                    <Star
                      size={27}
                      fill={i <= rating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </div>
              <textarea
                maxLength={1000}
                rows={3}
                aria-label="Текст отзыва"
                className="mb-2 block w-full rounded-lg border p-3 text-base"
                placeholder="Как прошло общение?"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className={button + " bg-[#1f4d36] text-white"}
                  disabled={busy || !rating || body.trim().length < 2}
                  onClick={() => change("post")}
                >
                  {mine ? "Обновить отзыв" : "Опубликовать отзыв"}
                </button>
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => {
                    setEditing(false);
                    setRating(mine?.rating ?? 0);
                    setBody(mine?.body ?? "");
                  }}
                >
                  Отмена
                </button>
                {mine && (
                  <button
                    className="text-red-700"
                    disabled={busy}
                    onClick={() =>
                      confirm("Удалить отзыв?") && change("delete")
                    }
                  >
                    Удалить отзыв
                  </button>
                )}
              </div>
            </div>
          )}
          {reviews.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold text-[#1f4d36]">
                Читать отзывы
              </summary>
              {reviews.map((row) => (
                <p
                  key={row.author_id}
                  className="mt-3 break-words border-t pt-2"
                >
                  <b>
                    {row.rating} ★ {row === mine && "· Вы"}
                  </b>{" "}
                  {row.body}
                </p>
              ))}
            </details>
          )}
        </div>
      )}
      <AuthModal open={auth} onClose={() => setAuth(false)} />
    </section>
  );
}

export function reviewPath(id: string) {
  return path(id) + "&review=" + encodeURIComponent(id);
}
