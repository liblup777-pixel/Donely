import { useEffect, useState, useRef } from "react";
import { cities, citySearchText, findCity } from "./locations";
import { supabase, type ListingRow } from "@/lib/supabase";

type Filters = {
  kinds: string[];
  deals?: string[];
  location: string;
  query?: string;
  owner?: string;
  minimum?: number | null;
  maximum?: number | null;
  feature?: string;
};
type Page = { rows: ListingRow[]; more: boolean };
const cache = new Map<string, { time: number; page: Page }>();
const refresh = "donely:listing-change";
export function invalidateFeed() {
  cache.clear();
  window.dispatchEvent(new Event(refresh));
}
function names(city: (typeof cities)[number]) {
  return [city.value, city.label, ...(city.aliases ?? [])];
}
function keyFor({
  location,
  query,
  minimum,
  maximum,
  feature,
  ...rest
}: Filters) {
  const city = findCity(location);
  const search = query?.trim().toLowerCase();
  return JSON.stringify({
    ...rest,
    locations: location === "all" ? undefined : city ? names(city) : [location],
    search: search || undefined,
    cities: search
      ? cities
          .filter((c) => citySearchText(c.value).toLowerCase().includes(search))
          .flatMap(names)
      : undefined,
    minimum: minimum ?? undefined,
    maximum: maximum ?? undefined,
    feature: feature === "all" ? undefined : feature,
  });
}
window.addEventListener("storage", event => {
  if (event.key === "donely:verification") invalidateFeed();
});

const empty: Page = { rows: [], more: false };

export function useListingFeed(filters: Filters) {
  const key = keyFor(filters);
  const [result, setResult] = useState({
    key: "",
    page: empty,
    busy: true,
    error: false,
  });
  const [request, setRequest] = useState<{ key: string; after?: ListingRow }>({
    key: "",
  });
  const previousKey = useRef(key);
  const page = result.key === key ? result.page : empty;
  const busy = result.key !== key || result.busy;
  const error = result.key === key && result.error;
  useEffect(() => {
    const update = () => setRequest({ key });
    const focus = () => {
      if (
        page.rows.length <= 20 &&
        Date.now() - (cache.get(key)?.time ?? 0) > 30000
      )
        update();
    };
    window.addEventListener(refresh, update);
    window.addEventListener("focus", focus);
    return () => {
      window.removeEventListener(refresh, update);
      window.removeEventListener("focus", focus);
    };
  }, [key, page.rows.length]);
  useEffect(() => {
    const after =
      previousKey.current === key && request.key === key
        ? request.after
        : undefined;
    previousKey.current = key;
    const saved = cache.get(key);
    if (!after && saved && Date.now() - saved.time < 30000) {
      setResult({ key, page: saved.page, busy: false, error: false });
      return;
    }
    const controller = new AbortController();
    setResult((old) => ({
      key,
      page: old.key === key ? old.page : empty,
      busy: true,
      error: false,
    }));
    const timer = window.setTimeout(
      async () => {
        const reply = await supabase
          ?.rpc("listing_cards", {
            filters: JSON.parse(key),
            cursor_at: after?.created_at ?? null,
            cursor_id: after?.id ?? null,
          })
          .abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (!reply?.data || reply.error) {
          setResult((old) => ({ ...old, busy: false, error: true }));
          return;
        }
        const next: Page = reply.data;
        if (!after) {
          if (cache.size >= 20) cache.delete(cache.keys().next().value!);
          cache.set(key, { time: Date.now(), page: next });
        }
        setResult((old) => ({
          key,
          page: after
            ? { rows: [...old.page.rows, ...next.rows], more: next.more }
            : next,
          busy: false,
          error: false,
        }));
      },
      filters.query?.trim() && !after ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [key, request]);
  const controls = busy ? (
    <p role="status" className="p-5 text-center text-sm">
      Загрузка…
    </p>
  ) : error || page.more ? (
    <button
      className="mx-auto my-5 block rounded-full bg-[#1f4d36] px-5 py-3 text-sm font-bold text-white"
      onClick={() =>
        setRequest({
          key,
          after: error
            ? request.key === key
              ? request.after
              : undefined
            : page.rows[page.rows.length - 1],
        })
      }
    >
      {error ? "Не удалось загрузить. Повторить" : "Показать ещё"}
    </button>
  ) : null;
  return { rows: page.rows, more: page.more, controls, busy, error };
}
