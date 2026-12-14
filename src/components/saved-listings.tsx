import { useCurrency, CurrencySelect } from "@/lib/currency";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, Heart, ImageIcon } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase, type ListingRow } from "@/lib/supabase";
import { thumbnail } from "@/lib/thumbnail";
import { locationLabel } from "@/lib/locations";
import { ListingOverlay } from "./ui/listing-overlay";

type Saved = Pick<
  ListingRow,
  "id" | "title" | "city" | "photos" | "price" | "deal"
>;
const isOpen = () =>
  location.pathname === "/cabinet" &&
  new URLSearchParams(location.search).has("favorites");

export function SavedListings() {
  const fx = useCurrency();
  const { user } = useAuth();
  const [open, setOpen] = useState(isOpen);
  const [rows, setRows] = useState<Saved[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    const sync = () => setOpen(isOpen());
    const reload = () => refresh((n) => n + 1);
    window.addEventListener("popstate", sync);
    window.addEventListener("donely:favorites", reload);
    window.addEventListener("focus", reload);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("donely:favorites", reload);
      window.removeEventListener("focus", reload);
    };
  }, []);
  useEffect(() => {
    if (!user || !supabase) return;
    let active = true;
    supabase
      .from("favorites")
      .select("listings(id,title,city,photos,price,deal)")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        setFailed(!!error);
        if (!error)
          setRows((data ?? []).flatMap((row) => row.listings).filter(Boolean));
      });
    return () => {
      active = false;
    };
  }, [user?.id, version]);

  function close() {
    if (history.state?.savedOverlay) history.back();
    else {
      history.replaceState(history.state, "", "/cabinet");
      setOpen(false);
    }
  }

  async function remove(id: string) {
    if (!user || !supabase || busy) return;
    setBusy(id);
    setRemoveError(false);
    try {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("owner_id", user.id)
        .eq("listing_id", id);
      if (error) throw error;
      setRows((current) => current?.filter((item) => item.id !== id) ?? null);
      refresh((n) => n + 1);
    } catch {
      setRemoveError(true);
    } finally {
      setBusy(null);
    }
  }

  if (!user) return null;
  const count = (
    <span className="rounded-full bg-[#ffe6e7] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#ad3047]">
      {rows?.length ?? (failed ? "!" : "…")}
    </span>
  );
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          history.pushState({ savedOverlay: true }, "", "/cabinet?favorites");
          setRemoveError(false);
          setOpen(true);
          refresh((n) => n + 1);
        }}
        className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-[#f1d7d9] bg-[#fff7f6] px-4 py-3 text-[15px] font-bold transition hover:bg-[#ffefed]"
      >
        <Heart size={20} className="fill-current text-[#db435c]" />
        Избранное {count}
        <ChevronRight className="ml-auto text-[#8b6569]" size={18} />
      </button>
      {open && (
        <ListingOverlay title="Избранное" onClose={close}>
          <div className="mx-auto max-w-5xl pb-[calc(24px+var(--edge-bottom))]">
            <header className="sticky top-0 z-10 bg-[#f2f2ef]">
              <div className="flex flex-wrap items-center gap-3 p-4">
                <button
                  className="rounded-full bg-white p-3"
                  aria-label="Назад"
                  onClick={close}
                >
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold tracking-tight">Избранное</h2><CurrencySelect />
                {count}
              </div>
              {removeError && (
                <p role="alert" className="px-4 pb-3 text-sm text-red-700">
                  Не удалось убрать из избранного
                </p>
              )}
            </header>
            {failed ? (
              <div className="p-6 text-center">
                <p role="alert">Не удалось загрузить избранное</p>
                <button
                  className="mt-3 rounded-full bg-white px-4 py-2"
                  onClick={() => {
                    setFailed(false);
                    refresh((n) => n + 1);
                  }}
                >
                  Повторить
                </button>
              </div>
            ) : !rows ? (
              <p role="status" className="p-6 text-center">
                Загрузка…
              </p>
            ) : !rows.length ? (
              <div className="mx-4 rounded-2xl bg-white p-8 text-center text-sm text-stone-600">
                <Heart className="mx-auto mb-3 text-[#db435c]" />
                Нажмите на сердце в объявлении, чтобы сохранить его.
              </div>
            ) : (
              <ul className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {rows.map((row) => {
                  const photo = row.photos?.[0];
                  return (
                    <li
                      key={row.id}
                      className="relative min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md"
                    >
                      <a
                        href={"/?listing=" + encodeURIComponent(row.id)}
                        className="block h-full"
                      >
                        <div className="relative grid aspect-[8/5] place-items-center bg-stone-200 text-stone-400">
                          <ImageIcon aria-hidden />
                          {photo && (
                            <img
                              src={thumbnail(photo)}
                              loading="lazy"
                              alt=""
                              className="absolute inset-0 h-full w-full object-cover"
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (img.getAttribute("src") !== photo)
                                  img.src = photo;
                                else img.hidden = true;
                              }}
                            />
                          )}
                        </div>
                        <div className="p-3 text-sm">
                          {row.price != null && (
                            <p className="break-words font-bold text-[#1f4d36]">
                              {fx.money(row.price)}
                              {row.deal === "rent" && " / мес"}
                            </p>
                          )}
                          <h3 className="line-clamp-2 break-words font-semibold leading-snug">
                            {row.title}
                          </h3>
                          <p className="mt-1 truncate text-xs text-stone-500">
                            {locationLabel(row.city)}
                          </p>
                        </div>
                      </a>
                      <button
                        aria-label="Убрать из избранного"
                        disabled={!!busy}
                        onClick={() => void remove(row.id)}
                        className="absolute right-0 top-0 p-1.5 disabled:opacity-60"
                      >
                        <span className="block rounded-full bg-white/95 p-2 shadow-sm">
                          <Heart
                            size={16}
                            className="fill-current text-[#db435c]"
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </ListingOverlay>
      )}
    </>
  );
}
