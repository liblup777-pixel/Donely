import { useCurrency } from "@/lib/currency";
import { useEffect, useState } from "react";
import { draftPrices, ready, type Draft } from "@/lib/draft-prices";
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


export function DraftComparison({draft, city, price}: {draft: Draft; city: string; price: string}) {
  const value = Number(price.replace(/\s/g, ""));
  if (!(value > 0) || !Number.isFinite(value)) return null;
  if (!city || !ready(draft)) return <p className="my-2 text-xs text-stone-600">Для сравнения цен укажите город и характеристики объявления.</p>;
  const criteria = JSON.stringify(draft);
  return <PriceComparison key={criteria + city} criteria={criteria} price={value} city={city}
    unit={"unit" in draft ? draft.unit : draft.rent ? "за месяц" : "Продажа"} />;
}

export function PriceComparison({
  id, criteria, price,
  city,
  unit,
}: {
  id?: string; criteria?: string; price?: number;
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
    if (criteria) {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        draftPrices(JSON.parse(criteria), names, controller.signal)
          .then(data => { if (active) set(data); })
          .catch(() => { if (active) set("error"); });
      }, 400);
      return () => { active = false; clearTimeout(timer); controller.abort(); };
    }
    supabase
      .rpc("listing_price_comparison", { item_id: id, city_names: names })
      .then(({ data, error }) => {
        if (active) set(error || !data ? "error" : data);
      });
    return () => {
      active = false;
    };
  }, [id, city, retry, criteria]);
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
        <button type="button" className="underline" onClick={() => refresh((n) => n + 1)}>
          Не удалось сравнить цены. Повторить
        </button>
      ) : !(price ?? stats.price) ? (
        <p>Для сравнения нужна цена в объявлении.</p>
      ) : (
        <Scale stats={{...stats, price: price ?? stats.price}} />
      )}
    </section>
  );
}

function Scale({ stats, onSlide }: { stats: Comparison; onSlide?: (v: number) => void }) {
  const {money: euros} = useCurrency();
  const [example, showExample] = useState(false);
  const [sample, setSample] = useState(80);
  const { price, avg, min, max } = stats;
  if (!price) return null;
  const average = stats.count >= 3 && avg && avg > 0 ? avg : null;
  if (!average && example) return (
    <div className="rounded-xl bg-stone-50 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <b>Пример расчёта</b>
        <button type="button" className="underline" onClick={() => showExample(false)}>Закрыть</button>
      </div>
      <p className="mb-2 text-xs">Подвигайте ползунок</p>
      <Scale onSlide={setSample} stats={{ price: sample, count: 3, min: 70, avg: 100, max: 130 }} />
    </div>
  );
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
      <div aria-live="polite" className="text-sm font-bold">
        {average ? (
          <span className={!percent ? "text-amber-900" : delta < 0 ? "text-emerald-800" : "text-orange-800"}>
            {verdict}
          </span>
        ) : <><span>Цена объявления</span> · {euros(price)}</>}
      </div>
      <div dir="ltr" className="mx-3 mt-4">
        {average && (
          <div className="relative mb-3 flex">
            <span style={{ left: position + "%", transform: "translateX(-" + position + "%)" }}
              className="relative max-w-full break-words rounded-xl bg-stone-900 px-3 py-1.5 text-sm font-bold text-white motion-safe:transition-all motion-safe:duration-300">
              {euros(price)}
            </span>
          </div>
        )}
        <div className="relative h-3 focus-within:ring-2 focus-within:ring-offset-4 rounded-full bg-gradient-to-r from-emerald-500 via-amber-300 to-orange-500">
          {onSlide && <input type="range" min={70} max={130} value={price} aria-label="Подвигайте ползунок"
            className="absolute -top-4 z-10 h-11 w-full cursor-ew-resize opacity-0" onChange={e => onSlide(Number(e.target.value))} />}
          <span className="absolute -top-1 left-1/2 h-5 w-0.5 -translate-x-1/2 bg-stone-700" />
          {average && (
            <span style={{ left: position + "%" }}
              className="absolute -top-2 grid size-7 -translate-x-1/2 place-items-center rounded-full border-[3px] border-stone-900 bg-white shadow-md motion-safe:transition-[left] motion-safe:duration-300">
              <span className="size-2.5 rounded-full bg-stone-900" />
            </span>
          )}
        </div>
      </div>
      <div dir="ltr" className="mt-4 grid grid-cols-3 gap-1 text-xs font-semibold">
        <span className="text-emerald-800">Ниже рынка</span>
        <span className="text-center">Средняя</span>
        <span className="text-right text-orange-800">Выше рынка</span>
      </div>
      {!average ? (
        <div className="mt-3 border-t pt-3">
          <p>Пока мало похожих объявлений в этом городе.</p>
          <p className="mt-1 text-xs text-stone-500">
            <span>Похожие объявления</span> · {stats.count} / 3
          </p>
          <button type="button" className="mt-3 rounded-xl bg-[#204c39] px-3 py-2 text-xs font-semibold text-white" onClick={() => showExample(true)}>
            Посмотреть пример
          </button>
        </div>
      ) : (
        <>
          {!onSlide && <p className="mt-4 border-t pt-3 text-xs text-stone-600">
            <span>Рынок — средняя цена похожих объявлений на Donely</span> (
            {stats.count})
          </p>}
          <div dir="ltr" className="mt-2 grid grid-cols-3 gap-1 text-xs">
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
