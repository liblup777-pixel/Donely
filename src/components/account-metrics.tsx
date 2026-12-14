import { CurrencySelect } from "@/lib/currency";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArrowUp,
  Clock3,
  Eye,
  Gauge,
  Maximize2,
  Star,
  MessageSquare,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { IncomeEditor, useIncome } from "./income";
import { cn } from "@/lib/utils";


/* ------------------------------------------------------------------ */
/* data                                                                */
/* ------------------------------------------------------------------ */

type Comparison = {
  title: string;
  icon: LucideIcon;
  currentLabel: string;
  previousLabel: string;
  current: number[];
  previous: number[];
  labels: string[];
  pointLabel: (i: number) => string;
  format: (v: number) => string;
};

type Fill = {
  title: string;
  icon: LucideIcon;
  usedLabel: string;
  used: number;
  totalLabel: string;
  total: number;
  format: (v: number) => string;
  suffix: string;
};

type Peak = {
  title: string;
  icon: LucideIcon;
  hours: number[]; // 24 values, views by hour
  caption: string;
};

type Trend = {
  title: string;
  icon: LucideIcon;
  value: string;
  caption: string;
  delta: number | null;
  series: number[];
  labels: string[];
};

type Ratings = {
  title: string;
  avg: number;
  count: number;
  caption: string;
  split: [number, number, number, number, number]; // 5★ → 1★
};

export interface ListingMetrics {
  totals: { listing_id: string; views: number; contacts: number }[];
  days: { days_ago: number; views: number; contacts: number }[];
  hours: { hour: number; views: number }[];
  ratings: { rating: number; votes: number }[];
}

type Metrics = { comparison: Comparison; views: Trend; fill: Fill; peak: Peak; trend: Trend; ratings: Ratings };

function buildMetrics(data: ListingMetrics, count: number, comparison: Comparison): Metrics {
  const dates = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
  });
  const series = (field: "views" | "contacts", offset = 0) =>
    dates.map((_, i) => data.days.find(day => day.days_ago === offset + 6 - i)?.[field] ?? 0);
  const contacts = series("contacts");
  const sum = (arr: number[]) => arr.reduce((a,b) => a+b, 0);
  const previous = sum(series("contacts", 7));
  const split: Ratings["split"] = [0,0,0,0,0];
  for (const { rating, votes } of data.ratings) split[5-rating] = votes;
  const votes = sum(split);
  const hours = Array<number>(24).fill(0);
  for (const row of data.hours) hours[row.hour] = row.views;
  return {
    comparison,
    views: {
      title: "Просмотры объявлений", icon: Eye,
      value: String(sum(series("views"))), caption: "за 7 дней", series: series("views"), labels: dates,
      delta: sum(series("views", 7)) ? Math.round((sum(series("views")) / sum(series("views", 7)) - 1) * 100) : null,
    },
    fill: {
      title: "Лимит объявлений", icon: Gauge,
      usedLabel: "Опубликовано", used: count, totalLabel: "Всего мест", total: 20,
      format: String, suffix: "занято",
    },
    peak: {
      title: "Пиковые часы", icon: Clock3, hours,
      caption: "просмотров за всё время",
    },
    trend: {
      title: "Нажатия «Написать»", icon: MessageSquare, value: String(sum(contacts)),
      caption: "за 7 дней", series: contacts, labels: dates,
      delta: previous ? Math.round((sum(contacts) - previous) * 100 / previous) : null,
    },
    ratings: {
      title: "Рейтинг объявлений", split, count: votes, caption: "оценок",
      avg: votes ? sum(split.map((n,i) => n * (5-i))) / votes : 0,
    },
  };
}

/* ------------------------------------------------------------------ */
/* shell                                                               */
/* ------------------------------------------------------------------ */

function MetricCard({
  title,
  icon: Icon,
  dark,
  className,
  onOpen,
  children,
}: {
  title: string;
  icon: LucideIcon;
  dark?: boolean;
  className?: string;
  onOpen?: () => void;
  children: ReactNode;
}) {
  return (
    <article
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? `${title} — подробнее` : undefined}
      onClick={onOpen}
      onKeyDown={
        onOpen
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      className={cn(
        "flex h-full min-w-0 flex-col rounded-[20px] border p-1 outline-none transition-[box-shadow,transform] focus-visible:ring-2 focus-visible:ring-[#1f4d36]/40 focus-visible:ring-offset-2",
        onOpen && "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-22px_rgba(31,77,54,0.7)]",
        dark
          ? "border-[#173a29] bg-[#1b4530] text-white"
          : "border-[#e6e4df] bg-[#ecebe6] text-[#171717]",
        className
      )}
    >
      <header className="flex items-center justify-between px-3 py-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-[12.5px] font-medium",
            dark ? "text-white/70" : "text-[#6b6861]"
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {title}
        </span>
        <Maximize2
          aria-hidden
          className={cn("h-3.5 w-3.5", dark ? "text-white/45" : "text-[#a3a099]")}
        />
      </header>
      <div
        className={cn(
          "relative flex flex-1 flex-col overflow-hidden rounded-[16px] border",
          dark
            ? "border-white/10 bg-gradient-to-b from-[#24573c] to-[#1d4932]"
            : "border-[#eae8e3] bg-white"
        )}
      >
        {children}
      </div>
    </article>
  );
}

function Delta({ value, dark }: { value: number; dark?: boolean }) {
  const up = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums",
        dark ? "text-[#9fe0b6]" : up ? "text-[#1f7a4a]" : "text-rose-600"
      )}
    >
      <span
        className={cn(
          "grid h-3.5 w-3.5 place-items-center rounded-full",
          dark ? "bg-[#9fe0b6] text-[#1b4530]" : "bg-[#1f7a4a] text-white",
          !up && "rotate-180 bg-rose-600"
        )}
      >
        <ArrowUp className="h-2.5 w-2.5" strokeWidth={3} />
      </span>
      {Math.abs(value).toFixed(1).replace(".", ",")}%
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* charts                                                              */
/* ------------------------------------------------------------------ */

function ComparisonChart({ data, onOpen, expanded }: { data: Comparison; onOpen?: () => void; expanded?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const totalCur = sum(data.current);
  const totalPrev = sum(data.previous);
  const max = Math.max(1, ...data.current, ...data.previous);
  const delta = totalPrev ? ((totalCur - totalPrev) / totalPrev) * 100 : 0;

  const cur = hover === null ? totalCur : data.current[hover];
  const prev = hover === null ? totalPrev : data.previous[hover];
  const step = data.labels.length > 14 ? 5 : data.labels.length > 8 ? 2 : 1;

  return (
    <MetricCard title={data.title} icon={data.icon} dark className="md:col-span-2 md:row-span-2" onOpen={onOpen}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4">
        <div className="flex min-w-0 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-[12px] text-white/60">
              <i className="h-2 w-2 rounded-full bg-white" />
              {hover === null ? data.currentLabel : data.pointLabel(hover)}
            </div>
            <div className="mt-1 [overflow-wrap:anywhere] text-[22px] font-semibold tabular-nums tracking-tight sm:text-[26px]">
              {data.format(cur)}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[12px] text-white/60">
              <i className="h-2 w-2 rounded-full bg-white/35" />
              {data.previousLabel}
            </div>
            <div className="mt-1 [overflow-wrap:anywhere] text-[22px] font-semibold tabular-nums tracking-tight text-white/70 sm:text-[26px]">
              {data.format(prev)}
            </div>
          </div>
        </div>
        {totalPrev > 0 && hover === null && <Delta value={delta} dark />}
      </div>
      <div className="px-4 pt-3 text-xs text-white/75">
        {expanded ? "Суммы за день можно менять ниже" : <span className="inline-block rounded-full bg-white/15 px-3 py-2 font-semibold text-white">+ Внести доход</span>}
      </div>

      <div
        className={cn(
          "mt-auto flex items-end gap-[3px] px-3 pt-6",
          expanded
            ? "h-[240px]"
            : "h-[190px] sm:h-[230px] md:h-auto md:min-h-[230px] md:flex-1"
        )}
        onMouseLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
      >
        {data.current.map((value, i) => {
          const back = Math.max(value, data.previous[i]);
          const active = hover === null || hover === i;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${data.pointLabel(i)}: ${data.format(value)}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onClick={() => setHover(hover === i || !expanded ? null : i)}
              className="relative flex h-full flex-1 items-end outline-none"
            >
              <motion.span
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.6, delay: i * 0.015, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: back ? `${(back / max) * 100}%` : "3px" }}
                className={cn(
                  "relative block w-full origin-bottom rounded-t-[3px] transition-opacity",
                  "bg-gradient-to-b from-white/[0.22] to-white/[0.08]",
                  active ? "opacity-100" : "opacity-40"
                )}
              >
                <span
                  style={{ height: `${(data.previous[i] / (back || 1)) * 100}%` }}
                  className="absolute inset-x-0 bottom-0 rounded-t-[3px] bg-white/[0.12]"
                />
                <span
                  style={{ display: value ? "block" : "none", height: `${(value / (back || 1)) * 100}%` }}
                  className="absolute inset-x-0 bottom-0 rounded-t-[3px] border-t border-white/90 bg-gradient-to-b from-white/75 to-white/25"
                />
              </motion.span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-[3px] px-3 pb-3 pt-2">
        {data.labels.map((label, i) => (
          <span key={label + i} className="relative h-3 min-w-0 flex-1">
            {i % step === 0 && (
              <span className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap text-[10px] leading-3 tabular-nums text-white/45">
                {label}
              </span>
            )}
          </span>
        ))}
      </div>
    </MetricCard>
  );
}

function FillChart({ data, onOpen }: { data: Fill; onOpen?: () => void }) {
  const pct = Math.round((data.used / data.total) * 100);
  return (
    <MetricCard title={data.title} icon={data.icon} onOpen={onOpen}>
      <div className="flex items-start gap-4 px-4 pt-4">
        <div className="min-w-0 flex-1">
          <div className="text-[12px] text-[#8a877f]">{data.usedLabel}</div>
          <div className="mt-1 [overflow-wrap:anywhere] text-[22px] font-semibold tabular-nums tracking-tight">
            {data.format(data.used)}
          </div>
        </div>
        <div className="min-w-0 flex-1 border-l border-[#eae8e3] pl-4">
          <div className="text-[12px] text-[#8a877f]">{data.totalLabel}</div>
          <div className="mt-1 [overflow-wrap:anywhere] text-[22px] font-semibold tabular-nums tracking-tight">
            {data.format(data.total)}
          </div>
        </div>
      </div>

      <div className="relative mt-3 h-[104px]">
        <div className="absolute inset-x-0 bottom-0 top-[46px] bg-gradient-to-b from-[#f4f3ef] to-transparent" />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-0 left-0 top-[46px] border-t-2 border-[#1f4d36] bg-gradient-to-b from-[#1f4d36]/25 via-[#1f4d36]/10 to-transparent"
        />
        <motion.div
          initial={{ left: "0%" }}
          animate={{ left: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-0 top-2 w-px bg-[#1f4d36]"
        >
          <span
            className={cn(
              "absolute top-0 whitespace-nowrap text-[17px] font-semibold leading-none tracking-tight",
              pct > 55 ? "right-2.5" : "left-2.5"
            )}
          >
            {pct}%{" "}
            <span className="text-[13px] font-medium text-[#8a877f]">{data.suffix}</span>
          </span>
        </motion.div>
      </div>
    </MetricCard>
  );
}

function PeakChart({ data, onOpen }: { data: Peak; onOpen?: () => void }) {
  const total = data.hours.reduce((a, b) => a + b, 0);
  const max = Math.max(...data.hours);
  // busiest 2-hour window
  let start = 0;
  for (let h = 0; h < 23; h++) {
    if (data.hours[h] + data.hours[h + 1] > data.hours[start] + data.hours[start + 1]) start = h;
  }
  const share = Math.round(((data.hours[start] + data.hours[start + 1]) / (total || 1)) * 100);
  const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;

  return (
    <MetricCard title={data.title} icon={data.icon} onOpen={onOpen}>
      <div className="px-4 pt-4">
        <div className="text-[17px] font-semibold tabular-nums tracking-tight">
          {total ? `${pad(start)} – ${pad(start + 2)}` : "Пока нет просмотров"}
        </div>
        <div className="mt-0.5 text-[12.5px] text-[#8a877f]">
          {total ? `≈ ${share}% ${data.caption}` : "Здесь появятся часы активности"}
        </div>
      </div>
      <div className="mt-auto flex h-[92px] items-end gap-[3px] px-3 pb-0 pt-4 [mask-image:linear-gradient(to_bottom,#000_60%,transparent)]">
        {data.hours.map((value, h) => {
          const peak = h === start || h === start + 1;
          return (
            <motion.span
              key={h}
              title={`${pad(h)} — ${Math.round((value / (total || 1)) * 100)}%`}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.5, delay: h * 0.02, ease: [0.22, 1, 0.36, 1] }}
              style={{ height: `${value ? Math.max(4, (value / max) * 100) : 0}%` }}
              className={cn(
                "flex-1 origin-bottom rounded-t-[2px]",
                peak
                  ? "bg-gradient-to-b from-[#1f4d36] to-[#2f6b4c]"
                  : "bg-gradient-to-b from-[#c9d8ce] to-[#e4ece6]"
              )}
            />
          );
        })}
      </div>
    </MetricCard>
  );
}

function TrendChart({ data, onOpen }: { data: Trend; onOpen?: () => void }) {
  const gradientId = `trend-${useId().replace(/:/g, "")}`;
  const w = 300;
  const h = onOpen ? 54 : 84;
  const max = Math.max(...data.series);
  const min = Math.min(...data.series);
  const pts = data.series.map((v, i) => [
    8 + (i / (data.series.length - 1)) * (w - 16),
    h - 6 - ((v - min) / (max - min || 1)) * (h - 18),
  ]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h} Z`;
  const [lx, ly] = pts[pts.length - 1];

  return (
    <MetricCard title={data.title} icon={data.icon} onOpen={onOpen}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4">
        <div>
          <div className="text-[22px] font-semibold tabular-nums tracking-tight">{data.value}</div>
          <div className="text-[12.5px] text-[#8a877f]">{data.caption}</div>
        </div>
        {data.delta !== null && <Delta value={data.delta} />}
      </div>
      <div className="relative mt-auto px-0 pt-3">
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ height: h }} className="block w-full overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#1f4d36" stopOpacity="0.22" />
              <stop offset="1" stopColor="#1f4d36" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            d={area}
            fill={`url(#${gradientId})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          />
          <motion.path
            d={line}
            fill="none"
            stroke="#1f4d36"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          />
        </svg>
        <span
          className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#1f4d36] shadow"
          style={{ left: `${(lx / w) * 100}%`, top: `${12 + ly}px` }}
        />
        <div className="flex justify-between px-3 pb-2.5 pt-1.5">
          {data.labels.filter((_, i) => !onOpen || i % 2 === 0).map((label) => (
            <span key={label} className="text-[10px] text-[#a3a099]">
              {label}
            </span>
          ))}
        </div>
      </div>
    </MetricCard>
  );
}

function RatingsChart({ data, onOpen }: { data: Ratings; onOpen?: () => void }) {
  const max = Math.max(...data.split);
  return (
    <MetricCard title={data.title} icon={Star} onOpen={onOpen}>
      <div className="flex flex-1 items-center gap-5 p-4">
        <div className="shrink-0">
          <div className="text-[34px] font-semibold leading-none tabular-nums tracking-tight">
            {data.count ? data.avg.toFixed(1).replace(".", ",") : "—"}
          </div>
          <div className="mt-1.5 flex gap-0.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={cn(
                  "h-3 w-3",
                  i < Math.round(data.avg) ? "fill-amber-400 text-amber-400" : "fill-[#e6e4df] text-[#e6e4df]"
                )}
              />
            ))}
          </div>
          <div className="mt-1 text-[11.5px] text-[#8a877f]">
            {data.count} {data.caption}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {data.split.map((n, i) => (
            <div key={i} className="flex items-center gap-2 text-[11px] tabular-nums text-[#8a877f]">
              <span className="w-2.5 shrink-0 text-right">{5 - i}</span>
              <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#f1efe9]">
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: `${max ? (n / max) * 100 : 0}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-y-0 left-0 rounded-full bg-[#1f4d36]"
                />
              </span>
              <span className="w-6 shrink-0 text-right">{n}</span>
            </div>
          ))}
        </div>
      </div>
    </MetricCard>
  );
}

/* ------------------------------------------------------------------ */

type MetricKey = keyof Metrics;

function metricDetails(
  m: Metrics,
  key: MetricKey
): Array<{ label: string; value: string }> {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const pct = (v: number) => `${v.toFixed(1).replace(".", ",")}%`;

  if (key === "comparison") {
    const cur = sum(m.comparison.current);
    const prev = sum(m.comparison.previous);
    const delta = prev ? ((cur - prev) / prev) * 100 : 0;
    let best = 0;
    m.comparison.current.forEach((v, i) => {
      if (v > m.comparison.current[best]) best = i;
    });
    return [
      { label: m.comparison.currentLabel, value: m.comparison.format(cur) },
      { label: m.comparison.previousLabel, value: m.comparison.format(prev) },
      { label: "Изменение", value: !prev ? "—" : `${delta >= 0 ? "+" : ""}${pct(delta)}` },
      {
        label: "Лучший период",
        value: !cur ? "—" : `${m.comparison.pointLabel(best)} · ${m.comparison.format(
          m.comparison.current[best]
        )}`,
      },
      {
        label: "Среднее за день",
        value: m.comparison.format(Math.round(cur / new Date().getDate())),
      },
    ];
  }

  if (key === "fill") {
    const left = m.fill.total - m.fill.used;
    return [
      { label: m.fill.usedLabel, value: m.fill.format(m.fill.used) },
      { label: m.fill.totalLabel, value: m.fill.format(m.fill.total) },
      { label: "Осталось", value: m.fill.format(left) },
      { label: "Использовано", value: pct((m.fill.used / m.fill.total) * 100) },
    ];
  }

  if (key === "peak") {
    const total = sum(m.peak.hours);
    if (!total) return [{label:"Просмотры", value:"0"}];
    const max = Math.max(...m.peak.hours);
    const top = m.peak.hours
      .map((v, h) => ({ v, h }))
      .sort((a, b) => b.v - a.v)
      .filter(x => x.v > 0).slice(0, 3);
    const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;
    return [
      { label: "Всего", value: `${total}` },
      {
        label: "Пиковый час",
        value: `${pad(m.peak.hours.indexOf(max))} · ${Math.round(
          (max / total) * 100
        )}%`,
      },
      {
        label: "Топ-3 часа",
        value: top.map((x) => pad(x.h)).join(", "),
      },
    ];
  }

  if (key === "trend" || key === "views") {
    const trend = m[key];
    const max = Math.max(...trend.series);
    const avg = sum(trend.series) / trend.series.length;
    const best = trend.series.indexOf(max);
    return [
      { label: "Значение", value: trend.value },
      { label: "Изменение", value: trend.delta === null ? "—" : `${trend.delta >= 0 ? "+" : ""}${trend.delta}%` },
      { label: "В среднем", value: avg.toFixed(1).replace(".", ",") },
      { label: "Лучший день", value: !max ? "—" : `${trend.labels[best]} · ${max}` },
    ];
  }

  if (!m.ratings.count) return [{label:"Всего оценок", value:"0"}];
  const five = m.ratings.split[0];
  return [
    { label: "Средняя оценка", value: m.ratings.avg.toFixed(1).replace(".", ",") },
    { label: "Всего оценок", value: `${m.ratings.count}` },
    { label: "Пять звёзд", value: `${Math.round((five / m.ratings.count) * 100)}%` },
    { label: "Четыре звезды", value: `${m.ratings.split[1]}` },
  ];
}

function MetricDetail({
  income,
  m,
  metricKey,
  onClose,
}: {
  income: ReturnType<typeof useIncome>;
  m: Metrics;
  metricKey: MetricKey;
  onClose: () => void;
}) {
  const rows = metricDetails(m, metricKey);
  const title = m[metricKey].title;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[24px] bg-[#f2f2ef] p-3 shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.5)] sm:rounded-[24px]"
      >
        <div className="mb-2 flex items-center justify-between gap-3 px-1">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8a877f]">
              Подробная метрика
            </div>
            <h3 className="text-[18px] font-bold tracking-tight">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#e0ded8] bg-white text-[#55524c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {metricKey === "comparison" && <>
          <div className="mb-2 flex justify-end"><CurrencySelect details /></div>
          <ComparisonChart data={m.comparison} expanded />
          <IncomeEditor income={income}/>
        </>}
        {metricKey === "views" && <TrendChart data={m.views} />}
        {metricKey === "fill" && <FillChart data={m.fill} />}
        {metricKey === "peak" && <PeakChart data={m.peak} />}
        {metricKey === "trend" && <TrendChart data={m.trend} />}
        {metricKey === "ratings" && <RatingsChart data={m.ratings} />}

        <div className="mt-3 grid grid-cols-2 gap-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-[#e6e4df] bg-white px-3 py-2"
            >
              <div className="text-[11px] text-[#8a877f]">{row.label}</div>
              <div className="mt-0.5 text-[14px] font-bold tabular-nums tracking-tight">
                {row.value}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 h-11 w-full rounded-xl bg-[#1f4d36] text-[13.5px] font-semibold text-white"
        >
          Понятно
        </button>
      </motion.div>
    </div>
  );
}

function AccountMetrics({ data, count, owner, performer }: {
  data: ListingMetrics; count: number; owner: string; performer: boolean;
}) {
  const income = useIncome(owner, performer);
  const m = buildMetrics(data, count, income.chart);
  const [selected, setSelected] = useState<MetricKey | null>(null);

  return (
    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
      {performer && (income.status === "ready" ?
        <ComparisonChart data={m.comparison} onOpen={() => setSelected("comparison")} /> :
        <div className="rounded-2xl bg-[#1f4d36] p-5 text-white md:col-span-2 md:row-span-2">
          {income.status === "loading" ? "Загрузка доходов…" :
            <button onClick={income.reload}>Не удалось загрузить доходы. Повторить</button>}
        </div>)}
      <div className="grid gap-3 min-[450px]:grid-cols-2 md:contents">
        <TrendChart data={m.views} onOpen={() => setSelected("views")} />
        <TrendChart data={m.trend} onOpen={() => setSelected("trend")} />
      </div>
      <FillChart data={m.fill} onOpen={() => setSelected("fill")} />
      <PeakChart data={m.peak} onOpen={() => setSelected("peak")} />
      <RatingsChart data={m.ratings} onOpen={() => setSelected("ratings")} />
      {selected && (
        <MetricDetail income={income} m={m} metricKey={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

export { AccountMetrics };
