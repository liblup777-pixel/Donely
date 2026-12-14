import { useEffect, useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { findCity, locationLabel } from "@/lib/locations";

type Comparison = {
  count: number;
  price: number | null;
  min: number | null;
  max: number | null;
  avg: number | null;
};
const euros = (v: number) =>
  "€" + v.toLocaleString("ru-RU", { maximumFractionDigits: 2 });

export function PriceComparison({
  id,
  city,
  unit,
}: {
  id: string;
  city: string;
  unit?: string;
}) {
  const [stats, set] = useState<Comparison | "error" | null>(null);
  const [retry, refresh] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    set(null);
    const c = findCity(city);
    const names = c ? [c.value, c.label, ...(c.aliases ?? [])] : [city];
    supabase
      .rpc("listing_price_comparison", { item_id: id, city_names: names })
      .then(({ data, error }) => {
        if (active) set(error || !data ? "error" : data);
      });
    return () => {
      active = false;
    };
  }, [id, city, retry]);
  return (
    <section className="my-4 min-w-0 rounded-2xl border border-[#dbe7df] bg-white p-4 text-sm text-stone-900">
      <h2 className="flex items-center gap-2 font-bold">
        <ChartNoAxesColumn size={18} className="shrink-0 text-[#204c39]" />
        Сравнение цен
      </h2>
      <p className="my-2 break-words text-xs text-stone-500">
        {[locationLabel(city), unit].filter(Boolean).join(" · ")}
      </p>
      {!stats ? (
        <p role="status">Сравниваем цены…</p>
      ) : stats === "error" ? (
        <button className="underline" onClick={() => refresh((n) => n + 1)}>
          Не удалось сравнить цены. Повторить
        </button>
      ) : !stats.price ? (
        <p>Для сравнения нужна цена в объявлении.</p>
      ) : (
        <Scale stats={stats} />
      )}
    </section>
  );
}

function Scale({ stats }: { stats: Comparison }) {
  const { price, avg, min, max } = stats;
  if (!price) return null;
  const average = stats.count >= 3 && avg && avg > 0 ? avg : null;
  const delta = average ? ((price - average) / average) * 100 : 0;
  const percent =
    Math.abs(delta) < 0.05 ? 0 : Number(Math.abs(delta).toFixed(1));
  // Keep the average centered, even when all other asking prices are equal.
  const extent = average
    ? Math.max(
        average * 0.3,
        average - (min ?? average),
        (max ?? average) - average,
        Math.abs(price - average),
      )
    : 1;
  const position =
    average && percent ? 50 + 50 * ((price - average) / extent) : 50;
  const verdict = !percent
    ? "На уровне рынка"
    : (delta < 0 ? "Ниже рынка на " : "Выше рынка на ") +
      String(percent).replace(".", ",") +
      "%";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-stone-600">
            {average && (
              <span
                aria-hidden
                className="size-3 rounded-full border-[3px] border-stone-800 bg-white"
              />
            )}
            Цена объявления
          </span>
          <b className="block break-words text-xl">{euros(price)}</b>
        </div>
        {average && (
          <span
            className={
              "rounded-xl px-3 py-1.5 text-sm font-bold " +
              (!percent
                ? "bg-amber-50 text-amber-900"
                : delta < 0
                  ? "bg-emerald-50 text-emerald-900"
                  : "bg-orange-50 text-orange-900")
            }
          >
            {verdict}
          </span>
        )}
      </div>
      <div aria-hidden className={average ? "mt-5" : "mt-5 opacity-60"}>
        <div className="relative mx-2 h-3 rounded-full bg-gradient-to-r from-emerald-500 via-amber-300 to-orange-500">
          {average && (
            <>
              <span className="absolute -top-1.5 left-1/2 h-6 w-0.5 -translate-x-1/2 bg-stone-700" />
              <span
                style={{ left: position + "%" }}
                className="absolute -top-1 size-5 -translate-x-1/2 rounded-full border-[4px] border-stone-800 bg-white shadow-sm"
              />
            </>
          )}
        </div>
        <div className="mt-2.5 grid grid-cols-3 text-xs font-semibold">
          <span className="text-emerald-800">Ниже</span>
          <span className="text-center">Рынок</span>
          <span className="text-right text-orange-800">Выше</span>
        </div>
      </div>
      {!average ? (
        <div className="mt-3 border-t pt-3">
          <p>Пока мало похожих объявлений в этом городе.</p>
          <p className="mt-1 text-xs text-stone-500">
            <span>Похожие объявления</span> · {stats.count} / 3
          </p>
        </div>
      ) : (
        <>
          <p className="mt-4 border-t pt-3 text-xs text-stone-600">
            <span>Рынок — средняя цена похожих объявлений на Donely</span> (
            {stats.count})
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1 text-xs">
            {(
              [
                ["Минимум", min],
                ["Средняя", average],
                ["Максимум", max],
              ] as const
            ).map(([label, n]) => (
              <div
                key={label}
                className="min-w-0 break-words text-center first:text-left last:text-right"
              >
                {label}
                <b className="mt-1 block text-sm">
                  {n == null ? "—" : euros(n)}
                </b>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
