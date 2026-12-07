"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Bell,
  Check,
  Plus,
  Star,
  UserPlus,
} from "lucide-react";

import { cn } from "@/lib/utils";

export type AccountRole = "performer" | "client";

interface AccountScreenProps {
  role: AccountRole;
  onRoleChange: (role: AccountRole) => void;
  onSearch: () => void;
}

const stats: Record<
  AccountRole,
  Array<{ label: string; value: string; delta: string; dark?: boolean }>
> = {
  performer: [
    { label: "Просмотры профиля", value: "1 284", delta: "+12% за неделю", dark: true },
    { label: "Активные записи", value: "7", delta: "2 сегодня" },
    { label: "Доход за месяц", value: "€1 240", delta: "+8% к прошлому" },
    { label: "Рейтинг", value: "4.9", delta: "128 отзывов" },
  ],
  client: [
    { label: "Активные бронирования", value: "2", delta: "ближайшая завтра", dark: true },
    { label: "Завершено", value: "12", delta: "за 6 месяцев" },
    { label: "Избранные мастера", value: "5", delta: "2 сейчас онлайн" },
    { label: "Мои отзывы", value: "8", delta: "средняя оценка 4.8" },
  ],
};

const schedule = [
  { day: "Понедельник — пятница", time: "09:00–18:00 · перерыв 13:00–14:00", on: true },
  { day: "Суббота", time: "10:00–15:00", on: true },
  { day: "Воскресенье", time: "выходной", on: false },
];

const priceList = [
  { name: "Сантехнические работы", price: "от €25" },
  { name: "Замена смесителя", price: "€35" },
  { name: "Установка унитаза", price: "€70" },
  { name: "Диагностика и консультация", price: "бесплатно" },
];

const favourites = [
  { initials: "ИП", name: "Иван Петров", service: "Сантехник", rating: "4.9" },
  { initials: "АЛ", name: "Анна Лебедева", service: "Клининг", rating: "5.0" },
  { initials: "ЕМ", name: "Елена Морозова", service: "Маникюр", rating: "4.9" },
  { initials: "АК", name: "Алексей Ким", service: "Электрик", rating: "4.7" },
];

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-6">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-tight">{title}</h2>
        {action && (
          <button type="button" className="text-xs font-semibold text-[#1f4d36]">
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function StatCard({
  label,
  value,
  delta,
  dark,
}: {
  label: string;
  value: string;
  delta: string;
  dark?: boolean;
}) {
  return (
    <article
      className={cn(
        "flex min-h-[124px] flex-col rounded-[18px] border p-4",
        dark
          ? "border-[#1b4530] bg-gradient-to-br from-[#255c40] to-[#1b4530] text-white"
          : "border-[#eae8e3] bg-white text-[#171717]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={cn("text-xs font-medium", dark && "text-white/85")}>
          {label}
        </span>
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
            dark ? "border-white/40 text-white" : "border-[#e3e0da] text-[#171717]"
          )}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="mt-auto text-[34px] font-bold leading-none tracking-tight">
        {value}
      </div>
      <div className={cn("mt-2 text-[11px]", dark ? "text-white/70" : "text-[#8a877f]")}>
        {delta}
      </div>
    </article>
  );
}

function AccountScreen({ role, onRoleChange, onSearch }: AccountScreenProps) {
  const [toggles, setToggles] = useState<boolean[]>(schedule.map((item) => item.on));
  const isPerformer = role === "performer";

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pt-3.5">
        <header className="flex items-center justify-between gap-3">
          <div className="text-xl font-bold tracking-tight">Donely</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Уведомления"
              className="relative flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#e6e4df] bg-white"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-rose-600 ring-2 ring-white" />
            </button>
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a]">
              А
            </div>
          </div>
        </header>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em] sm:text-4xl">
              {isPerformer ? "Кабинет исполнителя" : "Кабинет клиента"}
            </h1>
            <p className="mt-2 text-[13.5px] text-[#77746d]">
              {isPerformer
                ? "Управляйте записями, ценами и подпиской"
                : "Бронирования, диалоги и избранные мастера"}
            </p>
          </div>
          <button
            type="button"
            onClick={isPerformer ? undefined : onSearch}
            className={cn(
              "inline-flex h-[42px] items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold",
              isPerformer
                ? "bg-[#1f4d36] text-white shadow-[0_8px_18px_-10px_rgba(31,77,54,0.8)]"
                : "border border-[#dcd9d3] bg-white text-[#171717]"
            )}
          >
            {isPerformer ? <Plus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {isPerformer ? "Новая запись" : "Найти мастера"}
          </button>
        </div>

        <div className="mt-4 inline-flex gap-1 rounded-xl bg-[#e9e8e4] p-1">
          {(
            [
              ["performer", "Я исполнитель"],
              ["client", "Я заказчик"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => onRoleChange(value)}
              className={cn(
                "h-8 rounded-[9px] px-3.5 text-xs font-semibold",
                role === value
                  ? "bg-white text-[#171717] shadow-sm"
                  : "text-[#77746d]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {stats[role].map((item) => (
            <StatCard key={item.label} {...item} />
          ))}
        </div>

        {isPerformer ? (
          <>
            <Section title="Окна записи" action="Настроить">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {schedule.map((item, index) => (
                  <div
                    key={item.day}
                    className="flex items-center justify-between gap-3 border-b border-[#efede8] px-3.5 py-3 last:border-b-0"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold">{item.day}</div>
                      <div className="text-xs text-[#8a877f]">{item.time}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={toggles[index]}
                      aria-label={item.day}
                      onClick={() =>
                        setToggles((prev) =>
                          prev.map((on, i) => (i === index ? !on : on))
                        )
                      }
                      className={cn(
                        "relative h-[22px] w-[38px] shrink-0 rounded-full transition",
                        toggles[index] ? "bg-[#1f4d36]" : "bg-[#dcd9d3]"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition",
                          toggles[index] ? "left-[19px]" : "left-[3px]"
                        )}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Прайс-лист" action="Редактировать">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {priceList.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-3 border-b border-[#efede8] px-3.5 py-3 text-[13.5px] last:border-b-0"
                  >
                    <span>{item.name}</span>
                    <b className="font-semibold">{item.price}</b>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Подписка">
              <div className="rounded-2xl border border-[#eae8e3] bg-white p-4">
                <div className="flex items-center justify-between gap-2.5">
                  <span className="rounded-full bg-[#e6efe9] px-2.5 py-1 text-[11.5px] font-bold text-[#1f4d36]">
                    Business
                  </span>
                  <span className="text-[15px] font-bold">€29 / мес</span>
                </div>
                <p className="mt-2 text-[12.5px] text-[#77746d]">
                  Безлимитные окна записи, продвижение в поиске и полная статистика профиля.
                </p>
                <div className="mt-3 flex items-center justify-between gap-2.5 text-xs text-[#77746d]">
                  <span>Продление 12 января</span>
                  <button
                    type="button"
                    className="h-8 rounded-full border border-[#dcd9d3] bg-white px-3 text-xs font-semibold text-[#171717]"
                  >
                    Управлять тарифом
                  </button>
                </div>
              </div>
            </Section>
          </>
        ) : (
          <>
            <Section title="Активные бронирования" action="Все">
              {[
                {
                  initials: "ИП",
                  name: "Иван Петров",
                  status: "Подтверждено",
                  sub: "Сантехник · завтра, 10:00 · Хамовники, ул. Льва Толстого, 12",
                  ok: true,
                },
                {
                  initials: "ЕМ",
                  name: "Елена Морозова",
                  status: "Ожидает подтверждения",
                  sub: "Мастер маникюра · 9 декабря, 18:30 · выезд к вам",
                  ok: false,
                },
              ].map((booking) => (
                <article
                  key={booking.name}
                  className="mb-2.5 flex gap-3 rounded-2xl border border-[#eae8e3] bg-white p-3.5"
                >
                  <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#f5f5f4] text-xs font-bold text-[#6b6861]">
                    {booking.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {booking.name}
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                          booking.ok
                            ? "bg-[#e6f0e9] text-[#1f5138]"
                            : "bg-[#fdf0dd] text-[#8a5a12]"
                        )}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#77746d]">{booking.sub}</div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        className="h-7 rounded-lg bg-[#1f4d36] px-2.5 text-[11.5px] font-semibold text-white"
                      >
                        Чат
                      </button>
                      <button
                        type="button"
                        className="h-7 rounded-lg border border-[#dcd9d3] bg-white px-2.5 text-[11.5px] font-semibold"
                      >
                        Отменить
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </Section>

            <Section title="Прошедшие" action="Все">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {[
                  ["Генеральная уборка", "Анна Лебедева · 28 ноября"],
                  ["Репетитор по английскому", "Мария Соколова · 21 ноября"],
                ].map(([title, sub]) => (
                  <div
                    key={title}
                    className="flex items-center justify-between gap-3 border-b border-[#efede8] px-3.5 py-3 last:border-b-0"
                  >
                    <div>
                      <div className="text-[13.5px]">{title}</div>
                      <div className="text-xs text-[#8a877f]">{sub}</div>
                    </div>
                    <span className="rounded-full bg-[#efede8] px-2 py-0.5 text-[10.5px] font-semibold text-[#6b6861]">
                      Выполнено
                    </span>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Диалоги" action="Все">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {[
                  ["ИП", "Иван Петров", "Буду в 10:00, подтверждаю. Инструмент свой.", "12:40", 2],
                  ["ЕМ", "Елена Морозова", "Могу приехать на 15 минут раньше.", "вчера", 0],
                ].map(([initials, name, last, time, unread]) => (
                  <div
                    key={String(name)}
                    className="flex items-center gap-2.5 border-b border-[#efede8] px-3.5 py-3 last:border-b-0"
                  >
                    <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#f5f5f4] text-[11px] font-bold text-[#6b6861]">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold">{name}</div>
                      <div className="truncate text-xs text-[#8a877f]">{last}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1 text-[10.5px] text-[#a3a099]">
                      <span>{time}</span>
                      {Number(unread) > 0 && (
                        <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#1f4d36] px-1 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Избранные мастера" action="Все">
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {favourites.map((item) => (
                  <div
                    key={item.name}
                    className="w-[148px] shrink-0 rounded-[14px] border border-[#eae8e3] bg-white p-3"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f4] text-[11px] font-bold text-[#6b6861]">
                      {item.initials}
                    </div>
                    <div className="mt-2 text-[12.5px] font-semibold">{item.name}</div>
                    <div className="text-[11px] text-[#8a877f]">{item.service}</div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#8a5a12]">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {item.rating}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Мои отзывы">
              {[
                {
                  initials: "ИП",
                  name: "Иван Петров",
                  date: "2 декабря",
                  text: "Быстро починил кран, всё объяснил. Приятно, когда мастер приезжает вовремя.",
                },
                {
                  initials: "АЛ",
                  name: "Анна Лебедева",
                  date: "29 ноября",
                  text: "Уборка после ремонта — идеально. Приехала со своей техникой, всё аккуратно.",
                },
              ].map((review) => (
                <article
                  key={review.name}
                  className="mb-2.5 rounded-2xl border border-[#eae8e3] bg-white p-3.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5f5f4] text-[11px] text-[#6b6861]">
                        {review.initials}
                      </span>
                      {review.name}
                    </div>
                    <span className="text-[11px] text-[#8a877f]">{review.date}</span>
                  </div>
                  <div className="mt-1.5 text-[11px] tracking-wider text-amber-500">
                    ★★★★★
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[#55524c]">{review.text}</p>
                </article>
              ))}
            </Section>
          </>
        )}

        <div className="mt-6 flex items-center gap-2 text-xs text-[#8a877f]">
          <Check className="h-3.5 w-3.5" />
          Данные обновлены только что
        </div>
      </div>
    </div>
  );
}

export { AccountScreen };
