"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  FileText,
  Image as ImageIcon,
  Mail,
  Plus,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";

import {
  isSupabaseConfigured,
  supabase,
  type ChatRow,
  type MessageRow,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";

type ChatStatus = "open" | "pending" | "closed";
type Lang = "ru" | "en" | "tr";

interface Message {
  out: boolean;
  text: string;
  time: string;
  read?: boolean;
}

interface Chat {
  id: string;
  initials: string;
  name: string;
  service: string;
  city: string;
  status: ChatStatus;
  subject: string;
  tags: string[];
  last: string;
  time: string;
  unread: number;
  messages: Message[];
}

const statusMeta: Record<ChatStatus, { label: string; className: string }> = {
  open: { label: "Открыт", className: "bg-[#e6efe9] text-[#1f4d36]" },
  pending: { label: "В работе", className: "bg-[#fbf0df] text-[#8f6416]" },
  closed: { label: "Закрыт", className: "bg-[#efeeea] text-[#77746d]" },
};

const translations: Record<string, Record<Exclude<Lang, "ru">, string>> = {
  "Здравствуйте! Нужно поменять смеситель на кухне, старый подтекает.": {
    en: "Hello! I need to replace the kitchen faucet; the old one is leaking.",
    tr: "Merhaba! Mutfaktaki musluğu değiştirmem gerekiyor, eskisi akıtıyor.",
  },
  "Добрый день! Могу завтра в 10:00. Смеситель у вас есть?": {
    en: "Good afternoon! I can come tomorrow at 10:00. Do you have the faucet?",
    tr: "İyi günler! Yarın saat 10:00'da gelebilirim. Musluğunuz var mı?",
  },
  "Да, купил. Вот фото модели.": {
    en: "Yes, I bought it. Here is a photo of the model.",
    tr: "Evet, aldım. İşte modelin fotoğrafı.",
  },
  "Буду в 10:00, подтверждаю. Инструмент свой.": {
    en: "I will be there at 10:00, confirmed. I bring my own tools.",
    tr: "10:00'da orada olacağım, onaylıyorum. Aletlerim yanımda.",
  },
  "Здравствуйте! Хочу записаться на маникюр с покрытием.": {
    en: "Hello! I would like to book a manicure with gel polish.",
    tr: "Merhaba! Kalıcı oje ile manikür randevusu almak istiyorum.",
  },
  "Добрый вечер! Есть окно в четверг после 18:00.": {
    en: "Good evening! I have an opening on Thursday after 18:00.",
    tr: "İyi akşamlar! Perşembe 18:00'den sonra boşluğum var.",
  },
  "Отлично, давайте в 18:30.": {
    en: "Great, let us do 18:30.",
    tr: "Harika, 18:30 olsun.",
  },
  "Могу приехать на 15 минут раньше.": {
    en: "I can come 15 minutes earlier.",
    tr: "15 dakika erken gelebilirim.",
  },
  "Нужна генеральная уборка после ремонта, 2-комнатная.": {
    en: "I need a deep clean after renovation in a two-room flat.",
    tr: "Tadilat sonrası iki odalı dairede derin temizlik gerekiyor.",
  },
  "Поняла. Приеду со своей техникой, ориентировочно 4 часа.": {
    en: "Got it. I will bring my own equipment, about 4 hours.",
    tr: "Anladım. Kendi ekipmanımla geleceğim, yaklaşık 4 saat.",
  },
  "Фотоотчёт после уборки пришлю сюда.": {
    en: "I will send the photo report here after cleaning.",
    tr: "Temizlikten sonra fotoğraf raporunu buraya göndereceğim.",
  },
  "Здравствуйте! Нужна подготовка к ЕГЭ по математике.": {
    en: "Hello! I need preparation for the maths state exam.",
    tr: "Merhaba! Matematik devlet sınavına hazırlık gerekiyor.",
  },
  "Здравствуйте! Первое занятие можем провести в субботу.": {
    en: "Hello! We can have the first lesson on Saturday.",
    tr: "Merhaba! İlk dersi cumartesi yapabiliriz.",
  },
  "Домашнее задание отправила на почту.": {
    en: "I have sent the homework by email.",
    tr: "Ödevi e-posta ile gönderdim.",
  },
};

const initialChats: Chat[] = [
  {
    id: "ivan",
    initials: "ИП",
    name: "Иван Петров",
    service: "Сантехник",
    city: "Лимассол",
    status: "open",
    subject: "Замена смесителя на кухне",
    tags: ["Сантехника", "Срочно"],
    last: "Буду в 10:00, подтверждаю. Инструмент свой.",
    time: "12:40",
    unread: 2,
    messages: [
      { out: false, text: "Здравствуйте! Нужно поменять смеситель на кухне, старый подтекает.", time: "12:12" },
      { out: true, read: true, text: "Добрый день! Могу завтра в 10:00. Смеситель у вас есть?", time: "12:18" },
      { out: false, text: "Да, купил. Вот фото модели.", time: "12:31" },
      { out: false, text: "Буду в 10:00, подтверждаю. Инструмент свой.", time: "12:40" },
    ],
  },
  {
    id: "elena",
    initials: "ЕМ",
    name: "Елена Морозова",
    service: "Мастер маникюра",
    city: "Лимассол",
    status: "pending",
    subject: "Маникюр с покрытием, четверг",
    tags: ["Красота"],
    last: "Могу приехать на 15 минут раньше.",
    time: "вчера",
    unread: 1,
    messages: [
      { out: true, read: true, text: "Здравствуйте! Хочу записаться на маникюр с покрытием.", time: "18:02" },
      { out: false, text: "Добрый вечер! Есть окно в четверг после 18:00.", time: "18:10" },
      { out: true, read: false, text: "Отлично, давайте в 18:30.", time: "18:12" },
      { out: false, text: "Могу приехать на 15 минут раньше.", time: "18:15" },
    ],
  },
  {
    id: "anna",
    initials: "АЛ",
    name: "Анна Лебедева",
    service: "Клининг",
    city: "Лимассол",
    status: "open",
    subject: "Генеральная уборка после ремонта",
    tags: ["Клининг"],
    last: "Фотоотчёт после уборки пришлю сюда.",
    time: "вчера",
    unread: 0,
    messages: [
      { out: true, read: true, text: "Нужна генеральная уборка после ремонта, 2-комнатная.", time: "10:05" },
      { out: false, text: "Поняла. Приеду со своей техникой, ориентировочно 4 часа.", time: "10:20" },
      { out: false, text: "Фотоотчёт после уборки пришлю сюда.", time: "10:21" },
    ],
  },
  {
    id: "maria",
    initials: "МС",
    name: "Мария Соколова",
    service: "Репетитор",
    city: "Лимассол",
    status: "closed",
    subject: "Подготовка к ЕГЭ по математике",
    tags: ["Обучение"],
    last: "Домашнее задание отправила на почту.",
    time: "пн",
    unread: 0,
    messages: [
      { out: true, read: true, text: "Здравствуйте! Нужна подготовка к ЕГЭ по математике.", time: "16:40" },
      { out: false, text: "Здравствуйте! Первое занятие можем провести в субботу.", time: "16:55" },
      { out: false, text: "Домашнее задание отправила на почту.", time: "17:10" },
    ],
  },
];

function StatusChip({ status }: { status: ChatStatus }) {
  return (
    <span
      className={cn(
        "inline-flex h-[19px] items-center rounded-full px-1.5 text-[9.5px] font-bold uppercase tracking-wide",
        statusMeta[status].className
      )}
    >
      {statusMeta[status].label}
    </span>
  );
}

function Ticks({ read }: { read: boolean }) {
  return (
    <span
      className={cn(
        "text-[11px] tracking-[-3px]",
        read ? "text-[#b7e6cc]" : "text-white/60"
      )}
      aria-label={read ? "Прочитано" : "Доставлено"}
    >
      {read ? "✓✓" : "✓"}
    </span>
  );
}

function timeFromIso(iso: string) {
  const date = new Date(iso);
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

interface ChatsScreenProps {
  onClose: () => void;
  onOpenCabinet?: () => void;
  openTarget?: {
    name: string;
    service: string;
    message?: string;
    nonce: number;
  } | null;
  onOpenTargetHandled?: () => void;
}

function initialsFromName(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function ChatsScreen({
  onClose,
  onOpenCabinet,
  openTarget,
  onOpenTargetHandled,
}: ChatsScreenProps) {
  const [chats, setChats] = useState(initialChats);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending">("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [lang, setLang] = useState<Lang>("ru");
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachNote, setAttachNote] = useState("");
  const [syncTick, setSyncTick] = useState(0);
  const syncTimer = useRef<number | null>(null);

  const activeChat = chats.find((chat) => chat.id === activeId) ?? null;

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let cancelled = false;
    // re-run loader on realtime updates from other devices
    if (syncTick < 0) return;

    const load = async () => {
      const [{ data: chatRows }, { data: messageRows }] = await Promise.all([
        client.from("chats").select("*").order("updated_at", { ascending: false }),
        client.from("messages").select("*").order("created_at", { ascending: true }),
      ]);
      if (cancelled) return;

      if (!chatRows || chatRows.length === 0) {
        const seeds = initialChats.map((chat) => ({
          id: chat.id,
          initials: chat.initials,
          name: chat.name,
          service: chat.service,
          city: chat.city,
          status: chat.status,
          subject: chat.subject,
          tags: chat.tags,
          unread: chat.unread,
          updated_at: new Date().toISOString(),
        }));
        await client.from("chats").upsert(seeds, { onConflict: "id" });
        const messages = initialChats.flatMap((chat) =>
          chat.messages.map((message, index) => ({
            id: `seed-${chat.id}-${index}`,
            chat_id: chat.id,
            out: message.out,
            text: message.text,
            read: Boolean(message.read),
            created_at: new Date(
              Date.now() - (chat.messages.length - index) * 60000
            ).toISOString(),
          }))
        );
        await client.from("messages").upsert(messages, { onConflict: "id" });
        return;
      }

      const byChat = new Map<string, Message[]>();
      (messageRows as MessageRow[] | null)?.forEach((message) => {
        const list = byChat.get(message.chat_id) ?? [];
        list.push({
          out: message.out,
          read: message.read,
          text: message.text,
          time: timeFromIso(message.created_at),
        });
        byChat.set(message.chat_id, list);
      });

      const mapped = (chatRows as ChatRow[]).map((chat) => {
        const messages = byChat.get(chat.id) ?? [];
        const last = messages[messages.length - 1];
        return {
          id: chat.id,
          initials: chat.initials,
          name: chat.name,
          service: chat.service,
          city: chat.city,
          status: chat.status as ChatStatus,
          subject: chat.subject,
          tags: chat.tags ?? [],
          last: last?.text ?? "Диалог начат",
          time: last?.time ?? "",
          unread: chat.unread ?? 0,
          messages,
        } satisfies Chat;
      });
      setChats(mapped);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [syncTick]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    const bump = () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
      syncTimer.current = window.setTimeout(() => setSyncTick((t) => t + 1), 250);
    };
    const channel = client
      .channel("donely-chats-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        bump
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chats" },
        bump
      )
      .subscribe();
    return () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
      client.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!openTarget) return;
    const time = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const lower = openTarget.name.toLowerCase();
    const existing = chats.find((chat) => chat.name.toLowerCase() === lower);

    if (existing) {
      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== existing.id) return chat;
          if (!openTarget.message) return { ...chat, unread: 0 };
          const messages = [
            ...chat.messages,
            { out: true, read: true, text: openTarget.message, time },
          ];
          return {
            ...chat,
            unread: 0,
            messages,
            last: openTarget.message,
            time,
          };
        })
      );
      setActiveId(existing.id);
      if (supabase) {
        const client = supabase;
        client
          .from("chats")
          .upsert(
            {
              id: existing.id,
              initials: existing.initials,
              name: existing.name,
              service: existing.service,
              city: existing.city,
              status: existing.status,
              subject: existing.subject,
              tags: existing.tags,
              unread: 0,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          )
          .then(() => undefined);
        if (openTarget.message) {
          client
            .from("messages")
            .insert({
              chat_id: existing.id,
              out: true,
              text: openTarget.message,
              read: true,
            })
            .then(() => undefined);
        }
      }
    } else {
      const id = `provider-${lower.replace(/[^a-zа-я0-9]+/g, "-")}`;
      const messages = openTarget.message
        ? [{ out: true, read: true, text: openTarget.message, time }]
        : [];
      const newChat: Chat = {
        id,
        initials: initialsFromName(openTarget.name),
        name: openTarget.name,
        service: openTarget.service,
        city: "Лимассол",
        status: "open",
        subject: openTarget.service,
        tags: [openTarget.service],
        last: openTarget.message ?? "Диалог начат",
        time,
        unread: 0,
        messages,
      };
      setChats((prev) =>
        prev.some((chat) => chat.id === id) ? prev : [newChat, ...prev]
      );
      setActiveId(id);
      if (supabase) {
        const client = supabase;
        client
          .from("chats")
          .upsert(
            {
              id,
              initials: newChat.initials,
              name: newChat.name,
              service: newChat.service,
              city: newChat.city,
              status: newChat.status,
              subject: newChat.subject,
              tags: newChat.tags,
              unread: 0,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          )
          .then(() => undefined);
        if (openTarget.message) {
          client
            .from("messages")
            .insert({
              chat_id: id,
              out: true,
              text: openTarget.message,
              read: true,
            })
            .then(() => undefined);
        }
      }
    }

    onOpenTargetHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openTarget?.nonce]);

  const counts = useMemo(() => {
    const result = { all: chats.length, open: 0, pending: 0, closed: 0 };
    for (const chat of chats) result[chat.status] += 1;
    return result;
  }, [chats]);

  const unreadChats = chats.filter((chat) => chat.unread > 0).length;

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return chats.filter((chat) => {
      if (statusFilter !== "all" && chat.status !== statusFilter) return false;
      if (!normalized) return true;
      return `${chat.name} ${chat.service} ${chat.subject} ${chat.last}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [chats, query, statusFilter]);

  const openChat = (id: string, markRead = true) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === id && markRead ? { ...chat, unread: 0 } : chat
      )
    );
    setActiveId(id);
    setDraft("");
    if (markRead && supabase) {
      supabase
        .from("chats")
        .update({ unread: 0 })
        .eq("id", id)
        .then(() => undefined);
    }
  };

  const send = () => {
    const text = draft.trim();
    if (!text || !activeId) return;

    const now = new Date();
    const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;

    setChats((prev) =>
      prev.map((chat) =>
        chat.id === activeId
          ? {
              ...chat,
              last: text,
              time,
              messages: [
                ...chat.messages,
                { out: true, read: false, text, time },
              ],
            }
          : chat
      )
    );
    setDraft("");

    const chatId = activeId;
    if (supabase) {
      supabase
        .from("messages")
        .insert({ chat_id: chatId, out: true, text, read: false })
        .then(() => undefined);
      supabase
        .from("chats")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", chatId)
        .then(() => undefined);
    }

    window.setTimeout(() => {
      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== chatId) return chat;
          const messages = chat.messages.map((message, index) =>
            index === chat.messages.length - 1 ? { ...message, read: true } : message
          );
          return { ...chat, messages };
        })
      );
      if (supabase) {
        supabase
          .from("messages")
          .update({ read: true })
          .eq("chat_id", chatId)
          .eq("out", true)
          .then(() => undefined);
      }
    }, 1400);
  };

  const pickAttachment = (label: string) => {
    setAttachOpen(false);
    setAttachNote(`Вложение: ${label.toLowerCase()}`);
    window.setTimeout(() => setAttachNote(""), 2500);
  };

  const translate = (text: string) =>
    lang === "ru" ? text : translations[text]?.[lang] ?? text;

  const filterTabs: Array<{ id: "all" | "pending"; label: string }> = [
    { id: "all", label: "Все" },
    { id: "pending", label: "В работе" },
  ];

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-5xl px-4 pt-4">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-[#e6efe9] text-[#1f4d36]">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-[27px] font-bold leading-tight tracking-[-0.045em]">
                Чаты
              </h1>
              <p className="mt-1 max-w-[430px] text-[13px] leading-snug text-[#77746d]">
                Диалоги с исполнителями по вашим заявкам. Откройте переписку,
                чтобы увидеть детали и ответить.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#e2dfd8] bg-white px-3 text-xs font-semibold text-[#4b4842]">
              <i className="h-[7px] w-[7px] rounded-full bg-[#1f4d36]" />
              {counts.open} открытых
            </span>
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#e2dfd8] bg-white px-3 text-xs font-semibold text-[#4b4842]">
              <i className="h-[7px] w-[7px] rounded-full bg-[#c98a2b]" />
              {counts.pending} в работе
            </span>
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#e2dfd8] bg-white px-3 text-xs font-semibold text-[#4b4842]">
              <i className="h-[7px] w-[7px] rounded-full bg-[#1f4d36]" />
              {unreadChats} непрочитанных
            </span>
            <button
              type="button"
              onClick={onOpenCabinet}
              aria-label="Открыть личный кабинет"
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-[11px] font-bold text-[#6b3f2a]"
            >
              А
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="grid h-[34px] w-[34px] place-items-center rounded-full border border-[#e2dfd8] bg-white text-[#4b4842]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="mt-4 grid items-start gap-3.5 lg:grid-cols-[minmax(230px,296px)_minmax(0,1fr)]">
          <aside
            className={cn(
              "overflow-hidden rounded-[18px] border border-[#eae8e3] bg-white",
              activeChat && "hidden lg:block"
            )}
          >
            <div className="border-b border-[#efede8] px-3 pb-2.5 pt-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-[#a3a099]" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Поиск по имени, услуге или теме"
                  className="h-[38px] w-full rounded-[10px] border border-[#e2dfd8] bg-[#faf9f6] pl-[33px] pr-2.5 text-[12.5px] outline-none focus:border-[#a8c4b3] focus:bg-white focus:ring-[3px] focus:ring-[#1f4d36]/10"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-[3px] border-b border-[#efede8] px-3 py-2.5">
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "inline-flex h-7 flex-none items-center gap-1 rounded-full border px-[7px] text-[10.5px] font-semibold",
                    statusFilter === tab.id
                      ? "border-[#1f4d36] bg-[#1f4d36] text-white"
                      : "border-[#e6e4df] bg-white text-[#6b6861]"
                  )}
                >
                  {tab.label}
                  <span className="text-[10px] opacity-70">{counts[tab.id]}</span>
                </button>
              ))}
            </div>

            <div className="max-h-[452px] overflow-y-auto">
              {visible.length === 0 && (
                <div className="px-3.5 py-7 text-center text-xs text-[#8a877f]">
                  Ничего не нашлось
                </div>
              )}
              {visible.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => openChat(chat.id)}
                  className={cn(
                    "relative flex w-full gap-2.5 border-b border-[#f0eee9] bg-white px-3 py-3 pl-3.5 text-left last:border-b-0 hover:bg-[#f8f7f3]",
                    chat.id === activeId && "bg-[#f2f1ec] shadow-[inset_3px_0_0_#1f4d36]"
                  )}
                >
                  {chat.unread > 0 && (
                    <span className="absolute left-[5px] top-[19px] h-1.5 w-1.5 rounded-full bg-[#1f4d36]" />
                  )}
                  <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-[#e6efe9] text-[11px] font-bold text-[#1f4d36]">
                    {chat.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[12.5px] font-bold">{chat.name}</span>
                      <span className="flex-none text-[10.5px] text-[#a3a099]">
                        {chat.time}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[#3f3d38]">
                      {chat.subject}
                    </span>
                    <span className="mt-1.5 flex flex-wrap gap-1">
                      <StatusChip status={chat.status} />
                      {chat.tags.includes("Срочно") ? (
                        <span className="inline-flex h-[19px] items-center rounded-full bg-[#fdeaea] px-1.5 text-[9.5px] font-bold uppercase tracking-wide text-[#a33131]">
                          Срочно
                        </span>
                      ) : (
                        <span className="inline-flex h-[19px] items-center rounded-full bg-[#f4f2ec] px-1.5 text-[9.5px] font-semibold text-[#6b6861]">
                          {chat.service}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <section
            className={cn(
              "flex min-h-[520px] flex-col overflow-hidden rounded-[18px] border border-[#eae8e3] bg-white",
              !activeChat && "hidden lg:flex"
            )}
          >
            {!activeChat ? (
              <div className="m-auto px-6 py-12 text-center text-[13px] text-[#8a877f]">
                Выберите диалог, чтобы открыть переписку
              </div>
            ) : (
              <>
                <header className="flex items-start justify-between gap-3 px-4 pb-3 pt-4">
                  <div>
                    <h2 className="text-[19px] font-bold leading-tight tracking-[-0.025em]">
                      {activeChat.subject}
                    </h2>
                    <p className="mt-1 text-[11.5px] text-[#8a877f]">
                      {activeChat.name} · {activeChat.service} ·{" "}
                      {activeChat.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e2dfd8] px-2.5 py-1 text-[11px] font-semibold text-[#6b6861] lg:hidden"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Все
                  </button>
                  <StatusChip status={activeChat.status} />
                </header>

                <div className="flex flex-wrap items-center gap-2.5 border-b border-[#efede8] px-4 pb-3.5">
                  <div className="flex flex-wrap gap-1">
                    {activeChat.tags.map((tag) => (
                      <span
                        key={tag}
                        className={cn(
                          "inline-flex h-[19px] items-center rounded-full px-1.5 text-[9.5px] font-semibold",
                          tag === "Срочно"
                            ? "bg-[#fdeaea] font-bold uppercase tracking-wide text-[#a33131]"
                            : "bg-[#f4f2ec] text-[#6b6861]"
                        )}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="ml-auto flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#e6efe9] px-2 text-[9.5px] font-bold text-[#1f4d36]">
                      <Sparkles className="h-3 w-3" />
                      ИИ-перевод
                    </span>
                    <div className="inline-flex gap-0.5 rounded-lg bg-[#f4f2ec] p-0.5">
                      {(["ru", "en", "tr"] as Lang[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLang(code)}
                          className={cn(
                            "h-[22px] min-w-[30px] rounded-md px-1.5 text-[10px] font-bold",
                            lang === code
                              ? "bg-white text-[#171717] shadow-sm"
                              : "text-[#77746d]"
                          )}
                        >
                          {code.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#fcfbf9] p-4">
                  {activeChat.messages.map((message, index) => {
                    const isTranslated =
                      lang !== "ru" && Boolean(translations[message.text]);
                    return (
                      <div
                        key={`${message.time}-${index}`}
                        className={cn(
                          "flex max-w-[84%] flex-col gap-1.5 rounded-[14px] px-3.5 py-2.5 text-[13px] leading-snug",
                          message.out
                            ? "self-end bg-[#1f4d36] text-white"
                            : "self-start bg-[#f2f1ec] text-[#26241f]"
                        )}
                      >
                        <span>{translate(message.text)}</span>
                        <span className="flex items-center gap-1 text-[10px] opacity-60">
                          {message.out
                            ? "Вы"
                            : activeChat.name.split(" ")[0]}{" "}
                          · {message.time}
                          {isTranslated && (
                            <span className="text-[9px] font-bold tracking-wide">
                              ИИ
                            </span>
                          )}
                          {message.out && (
                            <Ticks read={message.read !== false} />
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    send();
                  }}
                  className="relative flex gap-2 border-t border-[#efede8] bg-white px-3.5 py-3"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setAttachOpen((open) => !open)}
                      aria-label="Добавить вложение"
                      className="grid h-10 w-10 place-items-center rounded-[11px] border border-[#dcd9d3] bg-[#faf9f6] text-[#3f3d38]"
                    >
                      <Plus className="h-[18px] w-[18px]" />
                    </button>

                    {attachOpen && (
                      <div className="absolute bottom-[46px] left-0 z-10 flex w-[186px] flex-col gap-0.5 rounded-xl border border-[#e6e4df] bg-white p-1.5 shadow-[0_16px_34px_rgba(0,0,0,0.14)]">
                        {[
                          { label: "Файл", icon: FileText },
                          { label: "Фото", icon: ImageIcon },
                          { label: "Снимок", icon: Camera },
                        ].map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => pickAttachment(item.label)}
                              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-semibold text-[#3f3d38] hover:bg-[#f4f2ec]"
                            >
                              <Icon className="h-4 w-4 text-[#1f4d36]" />
                              {item.label === "Снимок"
                                ? "Сделать снимок"
                                : item.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={
                      attachNote ? attachNote : "Написать сообщение…"
                    }
                    className="h-10 min-w-0 flex-1 rounded-[11px] border border-[#dcd9d3] bg-[#faf9f6] px-3 text-[13px] outline-none focus:border-[#a8c4b3] focus:bg-white"
                  />
                  <button
                    type="submit"
                    aria-label="Отправить"
                    className="grid h-10 w-10 flex-none place-items-center rounded-[11px] bg-[#1f4d36] text-white"
                  >
                    <Send className="h-[17px] w-[17px]" />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
