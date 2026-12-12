"use client";

import { BrandLogo } from "@/components/ui/brand";
import { useState } from "react";
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  CheckCheck,
  CreditCard,
  MessageSquare,
  Sparkles,
  Star,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type NotificationKind = "booking" | "message" | "review" | "payment" | "promo";

interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  text: string;
  from: string;
  fromRole: string;
  initials: string;
  time: string;
  unread: boolean;
}

const kindMeta: Record<
  NotificationKind,
  { icon: LucideIcon; label: string; className: string }
> = {
  booking: {
    icon: CalendarCheck,
    label: "Бронирование",
    className: "bg-[#e6efe9] text-[#1f4d36]",
  },
  message: {
    icon: MessageSquare,
    label: "Сообщение",
    className: "bg-[#e8eef7] text-[#2f5b8a]",
  },
  review: {
    icon: Star,
    label: "Отзыв",
    className: "bg-[#fdf0dd] text-[#8a5a12]",
  },
  payment: {
    icon: CreditCard,
    label: "Оплата",
    className: "bg-[#f0eaf7] text-[#5b3f8a]",
  },
  promo: {
    icon: Sparkles,
    label: "Совет",
    className: "bg-[#fbe9e4] text-[#9f4a33]",
  },
};

const initialNotifications: AppNotification[] = [
  {
    id: "n1",
    kind: "booking",
    title: "Бронирование подтверждено",
    text: "Иван Петров подтвердил визит завтра в 10:00. Адрес: Гермасойя, ул. Амафунтос, 12.",
    from: "Иван Петров",
    fromRole: "Сантехник · проверенный исполнитель",
    initials: "ИП",
    time: "Сегодня, 14:32",
    unread: true,
  },
  {
    id: "n2",
    kind: "message",
    title: "Новое сообщение в чате",
    text: "«Могу приехать на 15 минут раньше — удобно?»",
    from: "Елена Морозова",
    fromRole: "Мастер маникюра",
    initials: "ЕМ",
    time: "Сегодня, 12:40",
    unread: true,
  },
  {
    id: "n3",
    kind: "review",
    title: "Новый отзыв о вас",
    text: "Анна Лебедева поставила 5 звёзд: «Уборка после ремонта — идеально, всё аккуратно».",
    from: "Анна Лебедева",
    fromRole: "Клиент · заказ № 4821",
    initials: "АЛ",
    time: "Вчера, 18:05",
    unread: true,
  },
  {
    id: "n4",
    kind: "payment",
    title: "Оплата тарифа Business",
    text: "Списано €29 за продление подписки. Следующее списание — 12 января.",
    from: "Donely",
    fromRole: "Платёжный сервис",
    initials: "DN",
    time: "2 декабря, 09:15",
    unread: false,
  },
  {
    id: "n5",
    kind: "promo",
    title: "Совет по объявлению",
    text: "Добавьте ещё 2 фото к объявлению «Ремонт смесителя» — так его открывают на 34% чаще.",
    from: "Команда Donely",
    fromRole: "Подсказки и статистика",
    initials: "DN",
    time: "30 ноября, 11:00",
    unread: false,
  },
  {
    id: "n6",
    kind: "booking",
    title: "Бронирование ожидает подтверждения",
    text: "Клиент ждёт ответа по записи на 9 декабря, 18:30. Выезд к клиенту.",
    from: "Елена Морозова",
    fromRole: "Мастер маникюра",
    initials: "ЕМ",
    time: "29 ноября, 16:48",
    unread: false,
  },
];

interface NotificationsScreenProps {
  onClose: () => void;
}

export function NotificationsScreen({ onClose }: NotificationsScreenProps) {
  const [items, setItems] = useState(initialNotifications);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const unreadCount = items.filter((item) => item.unread).length;
  const visible = filter === "unread" ? items.filter((item) => item.unread) : items;

  const markAllRead = () =>
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));

  const markRead = (id: string) =>
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pt-3.5 md:max-w-3xl lg:max-w-4xl">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Назад"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e0ded8] bg-white"
            >
              <ArrowLeft className="h-[17px] w-[17px]" />
            </button>
            <BrandLogo />
          </div>
          <button
            type="button"
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition",
              unreadCount > 0
                ? "border-[#cfe0d5] bg-[#e6efe9] text-[#1f4d36]"
                : "border-[#e0ded8] bg-white text-[#a3a099]"
            )}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Прочитать все
          </button>
        </header>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em] sm:text-4xl">
              Уведомления
            </h1>
            <p className="mt-2 text-[13.5px] text-[#77746d]">
              {unreadCount > 0
                ? `${unreadCount} непрочитанных · что, когда и от кого`
                : "Все уведомления прочитаны"}
            </p>
          </div>
          <Bell className="mb-1 h-6 w-6 text-[#1f4d36]" />
        </div>

        <div className="mt-4 inline-flex gap-1 rounded-xl bg-[#e9e8e4] p-1">
          {(
            [
              ["all", "Все"],
              ["unread", `Непрочитанные${unreadCount ? ` · ${unreadCount}` : ""}`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "h-8 rounded-[9px] px-3.5 text-xs font-semibold transition",
                filter === value
                  ? "bg-white text-[#171717] shadow-sm"
                  : "text-[#77746d]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#eae8e3] bg-white px-4 py-12 text-center">
            <CheckCheck className="mx-auto h-8 w-8 text-[#1f4d36]" />
            <div className="mt-3 text-sm font-bold">Нет непрочитанных</div>
            <p className="mt-1 text-xs text-[#8a877f]">
              Новые уведомления появятся здесь.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {visible.map((item) => {
              const meta = kindMeta[item.kind];
              const Icon = meta.icon;
              return (
                <article
                  key={item.id}
                  onClick={() => markRead(item.id)}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-2xl border p-3.5 transition",
                    item.unread
                      ? "border-[#cfe0d5] bg-white shadow-[0_10px_24px_-22px_rgba(31,77,54,0.7)]"
                      : "border-[#eae8e3] bg-[#fbfaf7]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      meta.className
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a877f]">
                        {meta.label}
                      </span>
                      {item.unread && (
                        <span className="rounded-full bg-[#1f4d36] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                          Новое
                        </span>
                      )}
                      <span className="ml-auto whitespace-nowrap text-[10.5px] text-[#a3a099]">
                        {item.time}
                      </span>
                    </div>

                    <h2 className="mt-0.5 text-[14px] font-bold leading-snug tracking-tight">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#77746d]">
                      {item.text}
                    </p>

                    <div className="mt-2 flex items-center gap-2 border-t border-[#efede8] pt-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f1efe9] text-[9.5px] font-bold text-[#6b6861]">
                        {item.initials}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[11.5px]">
                        <b className="font-semibold">{item.from}</b>
                        <span className="text-[#8a877f]"> · {item.fromRole}</span>
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
