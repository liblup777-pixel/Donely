import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/* Shared blocks for detail pages (services, real estate, auto). */

export interface DetailReview {
  name: string;
  date: string;
  rating: number;
  text: string;
}

function DetailSection({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("mb-6", className)}>
      <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function PriceCompare({
  price,
  priceLabel,
  unit,
  market,
  format,
  marketHint = "по району",
}: {
  price: number;
  priceLabel: string;
  unit: string;
  market: { min: number; avg: number; max: number };
  format: (value: number) => string;
  marketHint?: string;
}) {
  const diff = Math.round(((price - market.avg) / market.avg) * 100);
  const kind = diff <= -5 ? "below" : diff >= 5 ? "above" : "mid";
  const clamp = (v: number) => Math.min(100, Math.max(0, v));
  const markerPos = clamp(((price - market.min) / (market.max - market.min)) * 100);
  const avgPos = clamp(((market.avg - market.min) / (market.max - market.min)) * 100);

  const badge =
    kind === "below"
      ? `ниже рынка на ${Math.abs(diff)}%`
      : kind === "above"
        ? `выше рынка на ${diff}%`
        : "в рынке";

  const text =
    kind === "below"
      ? `На ${Math.abs(diff)}% дешевле среднего ${marketHint} — хорошая цена.`
      : kind === "above"
        ? `На ${diff}% дороже среднего ${marketHint}. Обычно это оправдано состоянием, локацией или условиями.`
        : `Цена близка к средней ${marketHint}.`;

  return (
    <section className="mb-6 rounded-xl border bg-white p-4">
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Стоимость
      </h2>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-2xl font-bold tracking-tight">{priceLabel}</div>
          <div className="text-xs text-muted-foreground">{unit}</div>
        </div>
        <span
          className={
            kind === "below"
              ? "whitespace-nowrap rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
              : kind === "above"
                ? "whitespace-nowrap rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-900"
                : "whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground"
          }
        >
          {badge}
        </span>
      </div>

      <div className="mt-4">
        <div className="relative h-2 rounded-full bg-gradient-to-r from-emerald-200 via-amber-200 to-orange-200">
          <div
            className="absolute -top-1 h-4 w-0.5 -translate-x-px rounded bg-black/35"
            style={{ left: `${avgPos}%` }}
          />
          <div
            className="absolute -top-1.5 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-foreground bg-background shadow"
            style={{ left: `${markerPos}%` }}
          />
        </div>
        <div className="mt-2.5 flex justify-between gap-2 text-[11px] text-muted-foreground">
          <span>{format(market.min)}</span>
          <span>
            средняя <b className="font-semibold text-foreground">{format(market.avg)}</b>
          </span>
          <span>{format(market.max)}</span>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">{text}</p>
    </section>
  );
}

function InfoRows({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-white p-3.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">{label}</span>
          <b className="text-right font-semibold">{value}</b>
        </div>
      ))}
    </div>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function stars(rating: number) {
  const full = Math.round(rating);
  return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
}

function ReviewList({ reviews }: { reviews: DetailReview[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {reviews.map((review) => (
        <article
          key={`${review.name}-${review.date}`}
          className="rounded-xl border bg-white p-3.5"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] text-muted-foreground">
                {initials(review.name)}
              </span>
              {review.name}
            </div>
            <span className="text-[11px] text-muted-foreground">{review.date}</span>
          </div>
          <div className="mt-1.5 text-[11px] tracking-wider text-amber-500">
            {stars(review.rating)}
          </div>
          <p className="mt-1.5 text-sm text-foreground/80">{review.text}</p>
        </article>
      ))}
    </div>
  );
}

export { DetailSection, InfoRows, PriceCompare, ReviewList };
