import { CurrencySelect, useCurrency, formatUSD } from "@/lib/currency";
import { usePlan, planNames, planPrice, discountTerm } from "@/lib/plan";
"use client";

import { BrandLogo } from "@/components/ui/brand";
import { LanguageSelect } from "@/components/ui/language-select";
import {
  ArrowLeft,
  BadgeCheck,
  Rocket,
  Zap,
} from "lucide-react";

interface TariffScreenProps {
  open: boolean;
  onClose: () => void;
}

const plans = [
  {
    tag: "Старт",
    name: "Базовый",
    tier: "basic" as const,
    period: "/ мес",
    description: "Чтобы разместить первые объявления и познакомиться с Donely.",
    features: [
      "2 объявления одновременно",
      "До 5 фотографий в каждом объявлении",
      "Без бустинга и приоритета в поиске",
      "Без бейджа «Проверен»",
      "Без расширенной статистики в кабинете",
    ],
  },
  {
    tag: "Популярный",
    name: "Business",
    tier: "business" as const,
    period: "/ мес",
    description: "Для тех, кто размещает объявления регулярно.",
    features: [
      "Бейдж «Проверен» после проверки профиля",
      "До 20 объявлений; далее $1,99 за каждое",
      "Приоритет в поиске",
      "До 30 фотографий в каждом объявлении",
      "Статистика в личном кабинете",
    ],
  },
  {
    tag: "Premium",
    name: "Premium",
    tier: "premium" as const,
    period: "/ мес",
    description: "Для агентств и команд, которым нужен максимум.",
    features: [
      "Всё из Business",
      "Неограниченное количество объявлений и фото",
      "В планах · 3 бесплатных бустинга в месяц на 1 неделю",
      "В планах · доступ для 5 пользователей в одной учётной записи",
      "В планах · бейдж «Срочный выезд» или «Срочная продажа»",
    ],
  },
];

const boosts = [
  { days: "3 дня", price: 4.99 },
  { days: "7 дней", price: 7.99 },
  { days: "14 дней", price: 14.99 },
];

function TariffScreen({ open, onClose }: TariffScreenProps) {
  useCurrency();
  const access = usePlan();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#f2f2ef] text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pb-28 pt-3.5 md:max-w-3xl">
        <header className="flex items-center justify-between gap-3">
          <BrandLogo />
          <div className="flex items-center gap-2">
          <CurrencySelect />
            <LanguageSelect compact />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e4df] bg-white"
          >
            <ArrowLeft className="h-[17px] w-[17px]" />
          </button>
          </div>
        </header>

        <div className="mt-5">
          <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em]">
            Тарифы и продвижение
          </h1>
          <p className="mt-2 text-[13.5px] text-[#77746d]">
            Сейчас действует {planNames[access.plan]}. Business доступен бесплатно до запуска оплаты.
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e9e8e4] px-2.5 py-1 text-[11.5px] font-semibold text-[#8a877f]">
            ● Оплата временно недоступна
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {plans.map((item) => {
            const discount = access.discounts.find(d => d.plan === item.tier);
            return (
            <article
              key={item.name}
              className="flex flex-col rounded-[18px] border border-[#eae8e3] bg-white p-3.5"
            >
              <span className="self-start rounded-full bg-[#f1efe9] px-2 py-0.5 text-[10.5px] font-bold text-[#8a877f]">
                {item.tag}
              </span>
              <div className="mt-2.5 text-base font-bold tracking-tight">
                {item.name}
              </div>
              {discount && <div className="mt-2 rounded-xl bg-[#e6efe9] p-2 text-xs text-[#204c39]">
                <b>−{discount.percent}% на первый месяц</b>
                <p>{discountTerm(discount)}</p>
                <s>{planPrice(item.tier)}</s>
              </div>}
              <div className="mt-1.5 flex flex-wrap items-baseline gap-1">
                <b className="text-[30px] font-bold leading-none tracking-tight text-[#55524c]">
                  {planPrice(item.tier,discount?.percent)}
                </b>
                <span className="text-[11.5px] text-[#a3a099]">
                  {discount ? "за первый месяц" : item.period}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-snug text-[#8a877f]">
                {item.description}
              </p>
              <ul className="mt-3 grid gap-1.5">
                {item.features.map((feature) => (
                  <li
                    key={feature}
                    className="relative pl-4 text-[11.5px] leading-tight text-[#77746d]"
                  >
                    <span className="absolute left-0 top-0 text-[#b9b6af]">
                      ✓
                    </span>
                    {feature.replace("$1,99", () => formatUSD(1.99))}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-3.5">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="h-[34px] w-full cursor-not-allowed rounded-[10px] border border-[#e6e4df] bg-[#f4f3ef] text-xs font-bold text-[#b0ada6]"
                >
                  Скоро
                </button>
                <small className="mt-1.5 block text-center text-[10px] text-[#b0ada6]">
                  Оплата пока не подключена
                </small>
              </div>
            </article>
          );})}
        </div>

        <section className="mt-6">
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <h2 className="text-base font-bold tracking-tight">
              Продвижение объявления
            </h2>
            <span className="text-xs text-[#a3a099]">Оплата недоступна</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <article className="rounded-2xl border border-[#eae8e3] bg-white p-3.5">
              <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#f1efe9] text-[#8a877f]">
                <Rocket className="h-4 w-4" />
              </div>
              <h3 className="mt-2.5 text-[13.5px] font-bold">Бустинг объявления</h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[#77746d]">
                Поднимает объявление в топ выдачи на выбранный срок.
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {boosts.map((item) => (
                  <span
                    key={item.days}
                    className="flex h-[44px] cursor-not-allowed flex-col items-center justify-center rounded-[9px] border border-[#e6e4df] bg-[#f4f3ef] text-[10.5px] font-semibold text-[#a3a099]"
                  >
                    {item.days}
                    <b className="text-[11.5px] text-[#8a877f]">{formatUSD(item.price)}</b>
                  </span>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-[#eae8e3] bg-white p-3.5">
              <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#f1efe9] text-[#8a877f]">
                <Zap className="h-4 w-4" />
              </div>
              <h3 className="mt-2.5 text-[13.5px] font-bold">
                В планах · бейдж «Срочный выезд»
              </h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[#77746d]">
                Выделяет объявление в выдаче: срочный выезд или срочная продажа.
              </p>
              <div className="mt-2.5">
                <span className="inline-flex h-[34px] cursor-not-allowed items-center gap-1.5 rounded-[9px] border border-[#e6e4df] bg-[#f4f3ef] px-2.5 text-[11.5px] font-semibold text-[#a3a099]">
                  Неделя
                  <b className="text-[#8a877f]">{formatUSD(5.99)}</b>
                </span>
              </div>
            </article>
          </div>
        </section>

        <p className="mt-5 text-[11px] leading-relaxed text-[#a3a099]">
          Базовые цены тарифов указаны в USD. Пересчёт в другие валюты ориентировочный.
        </p>

        <div className="mt-5 flex items-center gap-2 text-xs text-[#8a877f]">
          <BadgeCheck className="h-3.5 w-3.5" />
          Способы оплаты настраиваются
        </div>
      </div>
    </div>
  );
}

export { TariffScreen };
