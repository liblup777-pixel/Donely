"use client";

import { BrandLogo } from "@/components/ui/brand";
import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Rocket,
  Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface TariffScreenProps {
  open: boolean;
  onClose: () => void;
}

const plans = [
  {
    tag: "Старт",
    name: "Базовый",
    price: "€0,997",
    period: "/ мес",
    description: "Попробовать платформу и получить первых клиентов.",
    features: ["Профиль в поиске", "3 окна записи в месяц", "Базовый чат"],
    cta: "Подключить за €0,997",
    note: "Оплата в EUR",
    featured: false,
  },
  {
    tag: "Популярный",
    name: "Business",
    price: "€9,99",
    period: "/ мес",
    description: "Для активных мастеров, которые работают каждый день.",
    features: [
      "Безлимитные окна записи",
      "Прайс-лист и статистика",
      "Приоритет в поиске",
      "Автоперевод в чате",
      "Бейдж «Проверен»",
    ],
    cta: "Выбрать Business",
    note: "Бейдж «Проверен» включён",
    featured: true,
  },
  {
    tag: "Premium",
    name: "Агентство",
    price: "€49,99",
    period: "/ мес",
    description: "Для агентств и команд с несколькими сотрудниками.",
    features: [
      "Всё из Business",
      "Бустинг 7 дней каждый месяц",
      "Бейдж «Срочный выезд»",
      "Баннер на главной",
    ],
    cta: "Выбрать Premium",
    note: "До 5 сотрудников",
    featured: false,
  },
];

const boosts = [
  { days: "3", price: "€4" },
  { days: "7", price: "€8" },
  { days: "14", price: "€14" },
];

function TariffScreen({ open, onClose }: TariffScreenProps) {
  const [boost, setBoost] = useState("7");
  const [urgent, setUrgent] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#f2f2ef] text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pb-28 pt-3.5 md:max-w-3xl">
        <header className="flex items-center justify-between gap-3">
          <BrandLogo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e4df] bg-white"
          >
            <ArrowLeft className="h-[17px] w-[17px]" />
          </button>
        </header>

        <div className="mt-5">
          <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em]">
            Тариф и продвижение
          </h1>
          <p className="mt-2 text-[13.5px] text-[#77746d]">
            Подписка для мастеров и бизнеса. Отмена в любой момент.
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e6efe9] px-2.5 py-1 text-[11.5px] font-semibold text-[#1f4d36]">
            ● Оплата в EUR · без скрытых списаний
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {plans.map((item) => (
            <article
              key={item.name}
              className={cn(
                "flex flex-col rounded-[18px] border p-3.5",
                item.featured
                  ? "border-[#1b4530] bg-gradient-to-br from-[#255c40] to-[#1b4530] text-white shadow-[0_16px_34px_-22px_rgba(24,68,46,0.9)]"
                  : "border-[#eae8e3] bg-white"
              )}
            >
              <span
                className={cn(
                  "self-start rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                  item.featured
                    ? "bg-white/15 text-white"
                    : "bg-[#f1efe9] text-[#6b6861]"
                )}
              >
                {item.tag}
              </span>
              <div className="mt-2.5 text-base font-bold tracking-tight">
                {item.name}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <b className="text-[30px] font-bold leading-none tracking-tight">
                  {item.price}
                </b>
                <span
                  className={cn(
                    "text-[11.5px]",
                    item.featured ? "text-white/70" : "text-[#8a877f]"
                  )}
                >
                  {item.period}
                </span>
              </div>
              <p
                className={cn(
                  "mt-1.5 text-[11.5px] leading-snug",
                  item.featured ? "text-white/75" : "text-[#77746d]"
                )}
              >
                {item.description}
              </p>
              <ul className="mt-3 grid gap-1.5">
                {item.features.map((feature) => (
                  <li
                    key={feature}
                    className="relative pl-4 text-[11.5px] leading-tight"
                  >
                    <span className="absolute left-0 top-0 text-[#1f4d36]">
                      ✓
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-3.5">
                <button
                  type="button"
                  onClick={() => setPlan(item.name)}
                  className={cn(
                    "h-[34px] w-full rounded-[10px] text-xs font-bold",
                    item.featured
                      ? "bg-white text-[#1b4530]"
                      : "border border-[#dcd9d3] bg-white text-[#171717]"
                  )}
                >
                  {plan === item.name ? "Выбрано" : item.cta}
                </button>
                <small
                  className={cn(
                    "mt-1.5 block text-center text-[10px]",
                    item.featured ? "text-white/60" : "text-[#a3a099]"
                  )}
                >
                  {item.note}
                </small>
              </div>
            </article>
          ))}
        </div>

        <section className="mt-6">
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <h2 className="text-base font-bold tracking-tight">
              Продвижение профиля
            </h2>
            <span className="text-xs text-[#8a877f]">Pay-per-use</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <article className="rounded-2xl border border-[#eae8e3] bg-white p-3.5">
              <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#e6efe9] text-[#1f4d36]">
                <Rocket className="h-4 w-4" />
              </div>
              <h3 className="mt-2.5 text-[13.5px] font-bold">
                Бустинг профиля
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[#77746d]">
                Поднимает карточку на первые позиции в категории.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {boosts.map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => setBoost(item.days)}
                    className={cn(
                      "h-[30px] rounded-[9px] border px-2.5 text-[11.5px] font-semibold",
                      boost === item.days
                        ? "border-[#1f4d36] bg-[#1f4d36] text-white"
                        : "border-[#dcd9d3] bg-white text-[#171717]"
                    )}
                  >
                    {item.days} дней{" "}
                    <b className={boost === item.days ? "text-[#a9d8bd]" : "text-[#1f4d36]"}>
                      {item.price}
                    </b>
                  </button>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-[#eae8e3] bg-white p-3.5">
              <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#e6efe9] text-[#1f4d36]">
                <Zap className="h-4 w-4" />
              </div>
              <h3 className="mt-2.5 text-[13.5px] font-bold">
                Бейдж «Срочный выезд»
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[#77746d]">
                Цветное выделение в выдаче для мастеров, готовых приехать за
                час.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setUrgent((value) => !value)}
                  className={cn(
                    "h-[30px] rounded-[9px] border px-2.5 text-[11.5px] font-semibold",
                    urgent
                      ? "border-[#1f4d36] bg-[#1f4d36] text-white"
                      : "border-[#dcd9d3] bg-white text-[#171717]"
                  )}
                >
                  {urgent ? "Включено" : "Включить"}{" "}
                  <b className={urgent ? "text-[#a9d8bd]" : "text-[#1f4d36]"}>
                    €3 / нед
                  </b>
                </button>
              </div>
            </article>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-[#1f4d36] to-[#2c6a4a] p-3.5 text-white">
            <div>
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-white/60">
                Реклама
              </span>
              <h3 className="mt-1 text-sm font-bold">
                Баннер на главной странице
              </h3>
              <p className="mt-1 text-[11.5px] text-white/75">
                Застройщики, автосалоны и медцентры · €50 за 1 000 показов
              </p>
            </div>
            <button
              type="button"
              className="h-8 shrink-0 rounded-[9px] bg-white px-3 text-[11.5px] font-bold text-[#1f4d36]"
            >
              Разместить
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-3 rounded-[14px] border border-dashed border-[#d8d5ce] bg-white p-3.5">
            <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#eef3ef] text-[#1f4d36]">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] font-bold uppercase tracking-wider text-[#a3a099]">
                Пример баннера
              </div>
              <h4 className="text-[13px] font-bold">
                Медицинский центр в Лимассоле
              </h4>
              <p className="text-[11px] text-[#8a877f]">
                Диагностика и приём специалистов без очереди
              </p>
            </div>
            <button
              type="button"
              className="h-[30px] shrink-0 rounded-[9px] border border-[#dcd9d3] bg-white px-2.5 text-[11px] font-semibold"
            >
              Подробнее
            </button>
          </div>
        </section>

        <p className="mt-5 text-[11px] leading-relaxed text-[#a3a099]">
          Цены указаны в евро с учётом налога. Бустинг и бейдж действуют до
          конца оплаченного периода и не продлеваются автоматически. Баннерная
          реклама согласуется с менеджером.
        </p>

        <div className="mt-5 flex items-center gap-2 text-xs text-[#8a877f]">
          <BadgeCheck className="h-3.5 w-3.5" />
          Подписка активируется сразу после оплаты
        </div>
      </div>
    </div>
  );
}

export { TariffScreen };
