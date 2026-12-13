"use client";

import { BrandLogo } from "@/components/ui/brand";
import { LanguageSelect } from "@/components/ui/language-select";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  CheckCheck,
  CreditCard,
  Mail,
  MessageSquare,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { ChatTarget } from "@/lib/chat";
import { useAuth } from "@/lib/auth";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type NotificationKind =
  | "booking"
  | "message"
  | "review"
  | "payment"
  | "promo"
  | "contact"
  | "system";

interface NotificationRow {
  chat_id: string | null;
  message_id: string | null;
  listing_id: string | null;
  id: string;
  kind: string;
  title: string;
  body: string;
  from_name: string;
  read: boolean;
  created_at: string;
}

interface AppNotification {
  target?: ChatTarget;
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
  contact: {
    icon: Mail,
    label: "Отклик",
    className: "bg-[#e6efe9] text-[#1f4d36]",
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
  system: {
    icon: Bell,
    label: "Система",
    className: "bg-[#efeeea] text-[#6b6861]",
  },
};

function normalizedKind(kind: string): NotificationKind {
  return kind in kindMeta ? (kind as NotificationKind) : "system";
}

function initialsOf(name: string) {
  if (!name) return "D";
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function timeLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} дн назад`;
  return `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
}

interface NotificationsScreenProps {
  highlight?: string | null;
  onOpenChat: (target: ChatTarget) => void;
  onClose: () => void;
}

export function NotificationsScreen({ onClose, onOpenChat, highlight }: NotificationsScreenProps) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) {
      setItems([]);
      return;
    }
    const client = supabase;
    let cancelled = false;

    const load = async () => {
      const { data, error } = await client
        .from("notifications")
        .select("*")
        .eq("owner_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (cancelled || error || !data) return;
      const rows = data as NotificationRow[];
      if(highlight && !rows.some(row=>row.id===highlight)){
        const extra=await client.from("notifications").select("*").eq("owner_id",userId).eq("id",highlight).maybeSingle();
        if(cancelled)return;
        if(extra.data)rows.unshift(extra.data);
      }
      setItems(
        rows.map((row) => {
          const kind = normalizedKind(row.kind);
          return {
            id: row.id,
            target: row.chat_id
              ? { chatId: row.chat_id, messageId: row.message_id ?? undefined }
              : kind === "contact" && row.listing_id ? { listingId: row.listing_id } : undefined,
            kind,
            title: row.title,
            text: row.body,
            from: row.from_name || "Donely",
            fromRole:
              kind === "contact"
                ? "по вашему объявлению"
                : kind === "message"
                  ? "сообщение"
                  : "система",
            initials: initialsOf(row.from_name || "Donely"),
            time: timeLabel(row.created_at),
            unread: !row.read,
          } satisfies AppNotification;
        })
      );
    };

    void load();
    const channel = client
      .channel("donely-notifications")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `owner_id=eq.${userId}`,
        },
        () => void load()
      )
      .subscribe();
    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [userId,highlight]);

  const unreadCount = items.filter((item) => item.unread).length;
  const matching = filter === "unread" ? items.filter((item) => item.unread) : items;
  const visible = highlight ? [...matching].sort((a,b)=>Number(b.id===highlight)-Number(a.id===highlight)) : matching;

  const markAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
    if (supabase && userId) {
      void supabase
        .from("notifications")
        .update({ read: true })
        .eq("owner_id", userId)
        .eq("read", false).then(() => undefined);
    }
  };

  const markRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
    if (supabase) {
      void supabase.from("notifications").update({ read: true }).eq("id", id).then(() => undefined);
    }
  };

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
          <LanguageSelect compact />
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
            <div className="mt-3 text-sm font-bold">
              {items.length === 0 ? "Пока нет уведомлений" : "Нет непрочитанных"}
            </div>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[#8a877f]">
              {!userId
                ? "Войдите в аккаунт — здесь появятся сообщения и отклики по вашим объявлениям."
                : items.length === 0
                  ? "Здесь появятся сообщения, отклики по объявлениям и системные новости."
                  : "Новые уведомления появятся здесь."}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {visible.map((item) => {
              const meta = kindMeta[item.kind];
              const Icon = meta.icon;
              return (
                <article
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.currentTarget.click();
                    }
                  }}
                  key={item.id}
                  onClick={() => {
                    markRead(item.id);
                    if (item.target) onOpenChat(item.target);
                  }}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-2xl border p-3.5 transition",
                    item.id===highlight && "ring-2 ring-[#1f4d36]",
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
                    {item.text && (
                      <p className="mt-1 text-[12.5px] leading-relaxed text-[#77746d]">
                        {item.text}
                      </p>
                    )}

                    {item.target && <p className="mt-2 text-xs font-bold text-[#1f4d36]">
                      {"chatId" in item.target ? "Открыть переписку →" : "Чаты по объявлению →"}
                    </p>}
                    <div className="mt-2 flex items-center gap-2 border-t border-[#efede8] pt-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f1efe9] text-[9.5px] font-bold text-[#6b6861]">
                        {item.kind === "system" ? (
                          <User className="h-3 w-3" />
                        ) : (
                          item.initials
                        )}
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
