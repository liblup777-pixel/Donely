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
      ) : stats.count < 3 ? (
        <div className="space-y-2">
          <p>Пока мало похожих объявлений в этом городе.</p>
          <div className="flex gap-1">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className={
                  "h-1.5 flex-1 rounded-full " +
                  (n < stats.count ? "bg-[#204c39]" : "bg-stone-100")
                }
              />
            ))}
          </div>
          <p className="text-xs text-stone-500">
            <span>Похожие объявления</span> · {stats.count} / 3
          </p>
        </div>
      ) : (
        <Scale stats={stats} />
      )}
    </section>
  );
}

function Scale({ stats }: { stats: Comparison }) {
  const { price, avg, min, max } = stats;
  if (!price || !avg || !min || !max) return null;
  const diff = Math.round((price / avg - 1) * 100);
  const lo = Math.min(price, min),
    hi = Math.max(price, max);
  const pos = (n: number) =>
    hi === lo ? "50%" : ((n - lo) / (hi - lo)) * 100 + "%";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="break-all text-xl">{euros(price)}</b>
        <span
          className={
            "rounded-xl px-2.5 py-1 text-xs font-semibold " +
            (diff > 0
              ? "bg-orange-50 text-orange-900"
              : "bg-[#edf4ef] text-[#204c39]")
          }
        >
          {diff === 0
            ? "На уровне средней"
            : diff < 0
              ? "Ниже средней на " + Math.abs(diff) + "%"
              : "Выше средней на " + diff + "%"}
        </span>
      </div>
      <div
        aria-hidden
        className="relative mx-2 my-5 h-2 rounded-full bg-gradient-to-r from-emerald-300 via-amber-200 to-orange-300"
      >
        <div
          style={{ left: pos(avg) }}
          className="absolute -top-1.5 h-5 w-0.5 bg-stone-700"
        />
        <div
          style={{ left: pos(price) }}
          className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-[3px] border-[#204c39] bg-white shadow"
        />
      </div>
      <p className="mb-2 text-xs text-stone-500">
        <span>Похожие объявления</span> · {stats.count}
      </p>
      <div className="grid grid-cols-3 gap-1 text-xs">
        {(
          [
            ["Минимум", min],
            ["Средняя", avg],
            ["Максимум", max],
          ] as const
        ).map(([label, n]) => (
          <div
            key={label}
            className="min-w-0 break-words text-center first:text-left last:text-right"
          >
            {label}
            <b className="mt-1 block text-sm">{euros(n)}</b>
          </div>
        ))}
      </div>
    </>
  );
}
