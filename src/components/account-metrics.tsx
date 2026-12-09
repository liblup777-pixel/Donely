import { useId, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArrowUp,
  CalendarCheck,
  Clock3,
  Eye,
  Gauge,
  Maximize2,
  Star,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AccountRole } from "@/components/account-screen";

/* ------------------------------------------------------------------ */
/* data                                                                */
/* ------------------------------------------------------------------ */

// Deterministic pseudo-noise so the mock data is stable between renders.
function wave(n: number, seed: number, base: number, amp: number, trend = 0) {
  return Array.from({ length: n }, (_, i) => {
    const v =
      base +
      amp * Math.sin(i * 0.55 + seed) * 0.6 +
      amp * Math.sin(i * 1.7 + seed * 2.3) * 0.4 +
      trend * i;
    return Math.max(base * 0.25, v);
  });
}

// Rescale a series so that it sums to `total`, keeping whole numbers.
function toTotal(series: number[], total: number) {
  const sum = series.reduce((a, b) => a + b, 0);
  const out = series.map((v) => Math.round((v / sum) * total));
  out[out.length - 1] += total - out.reduce((a, b) => a + b, 0);
  return out;
}

const MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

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
  hours: number[]; // 24 values, share of bookings
  caption: string;
};

type Trend = {
  title: string;
  icon: LucideIcon;
  value: string;
  caption: string;
  delta: number;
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

const euro = (v: number) => `€${v.toLocaleString("ru-RU")}`;
const rub = (v: number) => `${v.toLocaleString("ru-RU")} ₽`;

const hoursPerformer = [0, 0, 0, 0, 0, 0, 1, 2, 4, 6, 7, 6, 5, 4, 5, 6, 8, 10, 12, 11, 7, 4, 2, 0];
const hoursClient = [0, 0, 0, 0, 0, 0, 0, 1, 3, 4, 5, 6, 8, 6, 4, 4, 5, 7, 9, 10, 8, 5, 3, 1];

const metrics: Record<
  AccountRole,
  { comparison: Comparison; fill: Fill; peak: Peak; trend: Trend; ratings: Ratings }
> = {
  performer: {
    comparison: {
      title: "Доход",
      icon: TrendingUp,
      currentLabel: "Ноябрь",
      previousLabel: "Октябрь",
      current: toTotal(wave(30, 1.2, 40, 14, 0.6), 1240),
      previous: toTotal(wave(30, 1.9, 38, 12, 0.3), 1148),
      labels: Array.from({ length: 30 }, (_, i) => String(i + 1)),
      pointLabel: (i) => `${i + 1} ноября`,
      format: euro,
    },
    fill: {
      title: "Загрузка недели",
      icon: Gauge,
      usedLabel: "Занято",
      used: 31,
      totalLabel: "Рабочих часов",
      total: 40,
      format: (v) => `${v} ч`,
      suffix: "занято",
    },
    peak: {
      title: "Пиковые часы",
      icon: Clock3,
      hours: hoursPerformer,
      caption: "записей приходится на этот интервал",
    },
    trend: {
      title: "Просмотры профиля",
      icon: Eye,
      value: "1 284",
      caption: "за 7 дней",
      delta: 12,
      series: [132, 148, 141, 166, 189, 214, 294],
      labels: ["пн", "вт", "ср", "чт", "пт", "сб", "вс"],
    },
    ratings: {
      title: "Рейтинг",
      avg: 4.9,
      count: 128,
      caption: "отзывов",
      split: [112, 12, 3, 1, 0],
    },
  },
  client: {
    comparison: {
      title: "Траты на услуги",
      icon: Wallet,
      currentLabel: "2026",
      previousLabel: "2025",
      current: toTotal(wave(12, 0.4, 4000, 1800, 120), 48200),
      previous: toTotal(wave(12, 2.1, 3400, 1400, 60), 39800),
      labels: MONTHS,
      pointLabel: (i) => `${MONTHS[i]} 2026`,
      format: rub,
    },
    fill: {
      title: "Бюджет на декабрь",
      icon: Wallet,
      usedLabel: "Потрачено",
      used: 6400,
      totalLabel: "Лимит",
      total: 10000,
      format: rub,
      suffix: "потрачено",
    },
    peak: {
      title: "Когда вы бронируете",
      icon: Clock3,
      hours: hoursClient,
      caption: "бронирований — в это время",
    },
    trend: {
      title: "Завершённые заказы",
      icon: CalendarCheck,
      value: "12",
      caption: "за 6 месяцев",
      delta: 33,
      series: [1, 2, 1, 2, 3, 3],
      labels: ["июл", "авг", "сен", "окт", "ноя", "дек"],
    },
    ratings: {
      title: "Мои отзывы",
      avg: 4.8,
      count: 8,
      caption: "оценок мастерам",
      split: [6, 2, 0, 0, 0],
    },
  },
};

/* ------------------------------------------------------------------ */
/* shell                                                               */
/* ------------------------------------------------------------------ */

function MetricCard({
  title,
  icon: Icon,
  dark,
  className,
  children,
}: {
  title: string;
  icon: LucideIcon;
  dark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col rounded-[20px] border p-1",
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

function ComparisonChart({ data }: { data: Comparison }) {
  const [hover, setHover] = useState<number | null>(null);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const totalCur = sum(data.current);
  const totalPrev = sum(data.previous);
  const max = Math.max(...data.current, ...data.previous);
  const delta = ((totalCur - totalPrev) / totalPrev) * 100;

  const cur = hover === null ? totalCur : data.current[hover];
  const prev = hover === null ? totalPrev : data.previous[hover];
  const step = data.labels.length > 14 ? 5 : data.labels.length > 8 ? 2 : 1;

  return (
    <MetricCard title={data.title} icon={data.icon} dark className="md:row-span-2">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="flex gap-6">
          <div>
            <div className="flex items-center gap-1.5 text-[12px] text-white/60">
              <i className="h-2 w-2 rounded-full bg-white" />
              {hover === null ? data.currentLabel : data.pointLabel(hover)}
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums tracking-tight sm:text-[26px]">
              {data.format(cur)}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[12px] text-white/60">
              <i className="h-2 w-2 rounded-full bg-white/35" />
              {data.previousLabel}
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums tracking-tight text-white/70 sm:text-[26px]">
              {data.format(prev)}
            </div>
          </div>
        </div>
        <Delta value={delta} dark />
      </div>

      <div
        className="mt-auto flex h-[190px] items-end gap-[3px] px-3 pt-6 sm:h-[230px] md:h-auto md:min-h-[230px] md:flex-1"
        onMouseLeave={() => setHover(null)}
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
              onClick={() => setHover(hover === i ? null : i)}
              className="relative flex h-full flex-1 items-end outline-none"
            >
              <motion.span
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.6, delay: i * 0.015, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: `${(back / max) * 100}%` }}
                className={cn(
                  "relative block w-full origin-bottom rounded-t-[3px] transition-opacity",
                  "bg-gradient-to-b from-white/[0.22] to-white/[0.08]",
                  active ? "opacity-100" : "opacity-40"
                )}
              >
                <span
                  style={{ height: `${(data.previous[i] / back) * 100}%` }}
                  className="absolute inset-x-0 bottom-0 rounded-t-[3px] bg-white/[0.12]"
                />
                <span
                  style={{ height: `${(value / back) * 100}%` }}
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

function FillChart({ data }: { data: Fill }) {
  const pct = Math.round((data.used / data.total) * 100);
  return (
    <MetricCard title={data.title} icon={data.icon}>
      <div className="flex items-start gap-4 px-4 pt-4">
        <div className="min-w-0 flex-1">
          <div className="text-[12px] text-[#8a877f]">{data.usedLabel}</div>
          <div className="mt-1 text-[22px] font-semibold tabular-nums tracking-tight">
            {data.format(data.used)}
          </div>
        </div>
        <div className="min-w-0 flex-1 border-l border-[#eae8e3] pl-4">
          <div className="text-[12px] text-[#8a877f]">{data.totalLabel}</div>
          <div className="mt-1 text-[22px] font-semibold tabular-nums tracking-tight">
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

function PeakChart({ data }: { data: Peak }) {
  const total = data.hours.reduce((a, b) => a + b, 0);
  const max = Math.max(...data.hours);
  // busiest 2-hour window
  let start = 0;
  for (let h = 0; h < 23; h++) {
    if (data.hours[h] + data.hours[h + 1] > data.hours[start] + data.hours[start + 1]) start = h;
  }
  const share = Math.round(((data.hours[start] + data.hours[start + 1]) / total) * 100);
  const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;

  return (
    <MetricCard title={data.title} icon={data.icon}>
      <div className="px-4 pt-4">
        <div className="text-[17px] font-semibold tabular-nums tracking-tight">
          {pad(start)} – {pad(start + 2)}
        </div>
        <div className="mt-0.5 text-[12.5px] text-[#8a877f]">
          ~{share}% {data.caption}
        </div>
      </div>
      <div className="mt-auto flex h-[92px] items-end gap-[3px] px-3 pb-0 pt-4 [mask-image:linear-gradient(to_bottom,#000_60%,transparent)]">
        {data.hours.map((value, h) => {
          const peak = h === start || h === start + 1;
          return (
            <motion.span
              key={h}
              title={`${pad(h)} — ${Math.round((value / total) * 100)}%`}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.5, delay: h * 0.02, ease: [0.22, 1, 0.36, 1] }}
              style={{ height: `${Math.max(4, (value / max) * 100)}%` }}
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

function TrendChart({ data }: { data: Trend }) {
  const gradientId = `trend-${useId().replace(/:/g, "")}`;
  const w = 300;
  const h = 84;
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
    <MetricCard title={data.title} icon={data.icon}>
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div>
          <div className="text-[22px] font-semibold tabular-nums tracking-tight">{data.value}</div>
          <div className="text-[12.5px] text-[#8a877f]">{data.caption}</div>
        </div>
        <Delta value={data.delta} />
      </div>
      <div className="relative mt-auto px-0 pt-3">
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="block h-[84px] w-full overflow-visible">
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
          {data.labels.map((label) => (
            <span key={label} className="text-[10px] text-[#a3a099]">
              {label}
            </span>
          ))}
        </div>
      </div>
    </MetricCard>
  );
}

function RatingsChart({ data }: { data: Ratings }) {
  const max = Math.max(...data.split);
  return (
    <MetricCard title={data.title} icon={Star}>
      <div className="flex flex-1 items-center gap-5 p-4">
        <div className="shrink-0">
          <div className="text-[34px] font-semibold leading-none tabular-nums tracking-tight">
            {data.avg.toFixed(1).replace(".", ",")}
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

function AccountMetrics({ role }: { role: AccountRole }) {
  const m = metrics[role];
  return (
    <div key={role} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <ComparisonChart data={m.comparison} />
      <FillChart data={m.fill} />
      <PeakChart data={m.peak} />
      <TrendChart data={m.trend} />
      <RatingsChart data={m.ratings} />
    </div>
  );
}

export { AccountMetrics };
