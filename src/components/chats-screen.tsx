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

import { useAuth } from "@/lib/auth";
import { useProfileAvatar } from "@/lib/use-profile-avatar";
import { languages, type Lang } from "@/lib/i18n";
import persian from "@/lib/fa.json";
import { LanguageSelect } from "@/components/ui/language-select";
import {
  isSupabaseConfigured,
  supabase,
  type ChatRow,
  type MessageRow,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { Verified } from "./verification";
import { reviewPath } from "./listing-actions";
import { ChatDeal } from "./chat-deal";
import { Avatar, ChatProfile, type Peer } from "./chat-profile";
import type { ChatTarget } from "@/lib/chat";

type ChatStatus = "open" | "pending" | "closed";


interface Message {
  id: string;
  attachment: MessageRow["attachment"];
  out: boolean;
  text: string;
  time: string;
  read?: boolean;
  canRead: boolean;
}

interface Chat {
  id: string;
  updated: string;
  canReview: boolean;
  listingId: string | null;
  peerKey: string;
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
  older: boolean;
  newer: boolean;
  pageKey: string;
}

const statusMeta: Record<ChatStatus, { label: string; className: string }> = {
  open: { label: "Открыт", className: "bg-[#e6efe9] text-[#1f4d36]" },
  pending: { label: "В работе", className: "bg-[#fbf0df] text-[#8f6416]" },
  closed: { label: "Закрыт", className: "bg-[#efeeea] text-[#77746d]" },
};

const translations: Record<string, Record<Exclude<Lang, "ru">, string>> = {
  "Здравствуйте! Нужно поменять смеситель на кухне, старый подтекает.": {
    fa: persian["Здравствуйте! Нужно поменять смеситель на кухне, старый подтекает."],
    en: "Hello! I need to replace the kitchen faucet; the old one is leaking.",
    tr: "Merhaba! Mutfaktaki musluğu değiştirmem gerekiyor, eskisi akıtıyor.",
  },
  "Добрый день! Могу завтра в 10:00. Смеситель у вас есть?": {
    fa: persian["Добрый день! Могу завтра в 10:00. Смеситель у вас есть?"],
    en: "Good afternoon! I can come tomorrow at 10:00. Do you have the faucet?",
    tr: "İyi günler! Yarın saat 10:00'da gelebilirim. Musluğunuz var mı?",
  },
  "Да, купил. Вот фото модели.": {
    fa: persian["Да, купил. Вот фото модели."],
    en: "Yes, I bought it. Here is a photo of the model.",
    tr: "Evet, aldım. İşte modelin fotoğrafı.",
  },
  "Буду в 10:00, подтверждаю. Инструмент свой.": {
    fa: persian["Буду в 10:00, подтверждаю. Инструмент свой."],
    en: "I will be there at 10:00, confirmed. I bring my own tools.",
    tr: "10:00'da orada olacağım, onaylıyorum. Aletlerim yanımda.",
  },
  "Здравствуйте! Хочу записаться на маникюр с покрытием.": {
    fa: persian["Здравствуйте! Хочу записаться на маникюр с покрытием."],
    en: "Hello! I would like to book a manicure with gel polish.",
    tr: "Merhaba! Kalıcı oje ile manikür randevusu almak istiyorum.",
  },
  "Добрый вечер! Есть окно в четверг после 18:00.": {
    fa: persian["Добрый вечер! Есть окно в четверг после 18:00."],
    en: "Good evening! I have an opening on Thursday after 18:00.",
    tr: "İyi akşamlar! Perşembe 18:00'den sonra boşluğum var.",
  },
  "Отлично, давайте в 18:30.": {
    fa: persian["Отлично, давайте в 18:30."],
    en: "Great, let us do 18:30.",
    tr: "Harika, 18:30 olsun.",
  },
  "Могу приехать на 15 минут раньше.": {
    fa: persian["Могу приехать на 15 минут раньше."],
    en: "I can come 15 minutes earlier.",
    tr: "15 dakika erken gelebilirim.",
  },
  "Нужна генеральная уборка после ремонта, 2-комнатная.": {
    fa: persian["Нужна генеральная уборка после ремонта, 2-комнатная."],
    en: "I need a deep clean after renovation in a two-room flat.",
    tr: "Tadilat sonrası iki odalı dairede derin temizlik gerekiyor.",
  },
  "Поняла. Приеду со своей техникой, ориентировочно 4 часа.": {
    fa: persian["Поняла. Приеду со своей техникой, ориентировочно 4 часа."],
    en: "Got it. I will bring my own equipment, about 4 hours.",
    tr: "Anladım. Kendi ekipmanımla geleceğim, yaklaşık 4 saat.",
  },
  "Фотоотчёт после уборки пришлю сюда.": {
    fa: persian["Фотоотчёт после уборки пришлю сюда."],
    en: "I will send the photo report here after cleaning.",
    tr: "Temizlikten sonra fotoğraf raporunu buraya göndereceğim.",
  },
  "Здравствуйте! Нужна подготовка к ЕГЭ по математике.": {
    fa: persian["Здравствуйте! Нужна подготовка к ЕГЭ по математике."],
    en: "Hello! I need preparation for the maths state exam.",
    tr: "Merhaba! Matematik devlet sınavına hazırlık gerekiyor.",
  },
  "Здравствуйте! Первое занятие можем провести в субботу.": {
    fa: persian["Здравствуйте! Первое занятие можем провести в субботу."],
    en: "Hello! We can have the first lesson on Saturday.",
    tr: "Merhaba! İlk dersi cumartesi yapabiliriz.",
  },
  "Домашнее задание отправила на почту.": {
    fa: persian["Домашнее задание отправила на почту."],
    en: "I have sent the homework by email.",
    tr: "Ödevi e-posta ile gönderdim.",
  },
};

function StatusChip({ status }: { status: ChatStatus }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full min-h-[19px] items-center rounded-full px-1.5 text-[9.5px] font-bold uppercase tracking-wide",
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
      aria-label={read ? "Прочитано" : "Отправлено"}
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
  covered?: boolean;
  onClose: () => void;
  onOpenCabinet?: () => void;
  openTarget?: (ChatTarget & { nonce: number }) | null;
  onOpenTargetHandled?: () => void;
}

export function ChatsScreen({
  covered,
  onClose,
  onOpenCabinet,
  openTarget,
  onOpenTargetHandled,
}: ChatsScreenProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending">("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [lang, setLang] = useState<Lang>("ru");
  const [attachOpen, setAttachOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [failure, setFailure] = useState("");
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const current = useRef(activeId);
  current.current = activeId;
  useEffect(() => {
    setDraft("");
    setFile(null);
    setFailure("");
    setAttachOpen(false);
  }, [activeId, userId]);
  const [syncTick, setSyncTick] = useState(0);
  const syncTimer = useRef<number | null>(null);
  const { photo: profilePhoto, initial: profileInitial } = useProfileAvatar();
  const [profileId, setProfileId] = useState<string | null>(null);
  function openProfile(id: string) {
    window.history.pushState({ ...window.history.state, chatProfile: true }, "");
    setProfileId(id);
  }
  useEffect(() => {
    const back = () => setProfileId(null);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const [listingFilter, setListingFilter] = useState<string | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [cursor,setCursor] = useState<{anchor:string;direction:"older"|"newer"} | null>(null);
  const [jump, setJump] = useState<{ messageId?: string } | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setChats([]); setActiveId(null); setProfileId(null); setPeers([]);
    setListingFilter(null); setJump(null); setCursor(null);
  }, [userId]);

  const peerKey = chats.map(c => c.id).sort().join("|");
  useEffect(() => {
    if (!supabase || !userId || !peerKey) return;
    let active = true;
    const client = supabase;
    const refresh = () => {
      client.rpc("chat_peers").then(({data}) => {
        if (active && data) setPeers(data);
      });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); };
  }, [peerKey, userId]);

  const conversations = useMemo(() => {
    const byId = new Map(peers.map(p => [p.peer + p.peer_role, p]));
    return chats.map(chat => {
      const peer = byId.get(chat.peerKey);
      return { ...chat, peer, name: peer?.name?.trim() || chat.name };
    });
  }, [chats, peers]);
  const activeChat = conversations.find(chat => chat.id === activeId);
  const profile = conversations.find(chat => chat.id === profileId);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    const client = supabase;
    let cancelled = false;

    const load = async () => {
      const anchor = cursor?.anchor ?? jump?.messageId;
      const direction = cursor?.direction ?? (anchor ? "around" : "latest");
      const [overview, history] = await Promise.all([
        client.rpc("chat_overview"),
        activeId ? client.rpc("chat_page", {room:activeId,anchor:anchor ?? null,direction}) : null,
      ]);
      if (cancelled) return;
      if (overview.error || history?.error) throw overview.error || history?.error;
      const rows = overview.data as (ChatRow & {preview:string|null;sent_at:string|null;pending_count:number})[];
      const messageRows = history?.data?.rows;
      const byChat = new Map<string, Message[]>();
      (messageRows as MessageRow[] | null)?.forEach((message) => {
        const list = byChat.get(message.chat_id) ?? [];
        list.push({
          id: message.id, attachment: message.attachment,
          out: message.sender_id ? message.sender_id === userId : message.out,
          read: message.read, canRead: !!message.sender_id,
          text: message.text,
          time: timeFromIso(message.created_at),
        });
        byChat.set(message.chat_id, list);
      });

      const mapped = rows.map((chat) => {
        const messages = byChat.get(chat.id) ?? [];

        const counterpart =
          chat.owner_id === userId ? chat.peer_id : chat.owner_id;
        const isOwner = chat.owner_id === userId;
        return {
          id: chat.id,
          updated: chat.updated_at,
          listingId: chat.listing_id,
          canReview: isOwner,
          peerKey: counterpart + (isOwner ? "performer" : "client"),
          name: counterpart ? "Пользователь " + counterpart.slice(0, 5).toUpperCase() : "Пользователь Donely",
          service: chat.service,
          city: chat.city,
          status: chat.status as ChatStatus,
          subject: chat.subject,
          tags: chat.tags ?? [],
          last: chat.preview ?? "Диалог начат",
          time: chat.sent_at ? timeFromIso(chat.sent_at) : "",
          unread: chat.pending_count,
          older: chat.id === activeId && !!history?.data?.older,
          newer: chat.id === activeId && !!history?.data?.newer,
          pageKey: chat.id === activeId ? direction + (anchor ?? "") : "",
          messages,
        } satisfies Chat;
      });
      setLoadFailed(false);
      setChats(mapped);
    };

    load().catch(() => { if (!cancelled) setLoadFailed(true); });
    return () => {
      cancelled = true;
    };
  }, [syncTick, userId, activeId, cursor, jump]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) return;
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
  }, [userId]);

  useEffect(() => {
    if (!openTarget || !userId) return;
    setProfileId(null);
    setQuery("");
    setStatusFilter("all");
    setListingFilter("listingId" in openTarget ? openTarget.listingId : null);
    setActiveId("chatId" in openTarget ? openTarget.chatId : null);
    setCursor(null);
    setJump("chatId" in openTarget ? openTarget : null);
    setSyncTick(tick => tick + 1);
    onOpenTargetHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openTarget?.nonce, userId]);

  const atBottom = useRef(true);
  const latest = activeChat?.messages[activeChat.messages.length - 1];
  useEffect(() => {
    const el = thread.current;
    if (el && (atBottom.current || latest?.out)) el.scrollTop = el.scrollHeight;
  }, [latest?.id, latest?.out]);

  const room = activeChat?.id;
  useEffect(() => {
    const el = thread.current;
    if (!room || !el || !activeChat?.pageKey) return;
    const target = Array.from(el.children).find(child => child.id === jump?.messageId);
    if (target) target.scrollIntoView({ block: "center" });
    else {
      el.scrollTop = cursor?.direction === "newer" ? 0 : el.scrollHeight;
      el.parentElement?.scrollIntoView?.({ block: "nearest" });
    }
  }, [room, activeChat?.pageKey, jump]);

  const counts = useMemo(() => {
    const result = { all: chats.length, open: 0, pending: 0, closed: 0 };
    for (const chat of chats) result[chat.status] += 1;
    return result;
  }, [chats]);

  const unreadChats = chats.filter((chat) => chat.unread > 0).length;

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return conversations.filter((chat) => {
      if (listingFilter && chat.listingId !== listingFilter) return false;
      if (statusFilter !== "all" && chat.status !== statusFilter) return false;
      if (!normalized) return true;
      return `${chat.name} ${chat.service} ${chat.subject} ${chat.last}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [conversations, listingFilter, query, statusFilter]);

  const selected = chats.find(chat => chat.id === activeId);
  useEffect(() => {
    if (covered || profileId || !selected || !userId || !supabase || !selected.unread) return;
    const client = supabase;
    const ids = selected.messages.filter(m => m.canRead && !m.out && !m.read).map(m => m.id);
    if (!ids.length) return;
    let stopped = false;
    let busy = false;
    const mark = async () => {
      if (busy || document.hidden || !document.hasFocus()) return;
      busy = true;
      for (let i = 0; i < ids.length && !stopped; i += 100) {
        const { error } = await client.from("messages").update({ read: true })
          .eq("chat_id", selected.id).neq("sender_id", userId)
          .eq("read", false).in("id", ids.slice(i, i + 100));
        if (error) { busy = false; return; }
      }
      if (!stopped) setSyncTick(t => t + 1);
    };
    void mark();
    window.addEventListener("focus", mark);
    document.addEventListener("visibilitychange", mark);
    return () => {
      stopped = true;
      window.removeEventListener("focus", mark);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [selected, userId, profileId, covered]);

  const send = async () => {
    const text = draft.trim();
    if (sending || (!text && !file) || !activeId || !userId || !supabase) return;
    setSending(true);
    setFailure("");
    const bucket = supabase.storage.from("chat-attachments");
    try {
      let attachment = null;
      if (file) {
        const path = [activeId, userId, crypto.randomUUID()].join("/");
        const upload = await bucket.upload(path, file);
        if (upload.error) throw upload.error;
        attachment = { path, name: file.name.slice(-200) };
      }
      const result = await supabase.from("messages").insert({
        chat_id: activeId, sender_id: userId, out: true, read: false,
        text: text || "Вложение", attachment,
      });
      if (result.error) {
        if (attachment && result.status >= 400 && result.status < 500)
          await bucket.remove([attachment.path]);
        throw result.error;
      }
      if (current.current === activeId) { setDraft(""); setFile(null); setCursor(null); setJump(null); }
      setSyncTick(t => t + 1);
    } catch {
      if (current.current === activeId) setFailure("Не удалось подтвердить отправку. Проверьте чат и соединение.");
    } finally { setSending(false); }
  };

  const download = async (attachment: NonNullable<MessageRow["attachment"]>) => {
    if (!supabase) return;
    const { data, error } = await supabase.storage.from("chat-attachments").download(attachment.path);
    if (error || !data) return setFailure("Не удалось скачать вложение");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = attachment.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };

  const images = "image/jpeg,image/png,image/webp";
  const allowed = images + ",application/pdf,text/plain";
  const pickAttachment = (label: string) => {
    setAttachOpen(false);
    const el = input.current!;
    el.accept = label === "Файл" ? allowed : images;
    if (label === "Снимок") el.setAttribute("capture", "environment");
    else el.removeAttribute("capture");
    el.click();
  };

  const translate = (text: string) =>
    lang === "ru" ? text : translations[text]?.[lang] ?? text;

  const filterTabs: Array<{ id: "all" | "pending"; label: string }> = [
    { id: "all", label: "Все" },
    { id: "pending", label: "В работе" },
  ];

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      {profile && <ChatProfile person={profile} close={() => window.history.state?.chatProfile ? window.history.back() : setProfileId(null)} />}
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
            <LanguageSelect compact />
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
              className="flex h-[34px] w-[34px] items-center justify-center overflow-hidden rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-[11px] font-bold text-[#6b3f2a]"
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                profileInitial
              )}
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

        <div className="mt-4 grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[minmax(230px,296px)_minmax(0,1fr)]">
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

            {listingFilter && <button className="w-full bg-[#edf4ef] p-3 text-xs" onClick={() => setListingFilter(null)}>
              Чаты по объявлению · Показать все ×
            </button>}
            <div className="max-h-[452px] overflow-y-auto">
              {loadFailed && <button className="p-3 text-sm text-red-700" onClick={() => setSyncTick(t => t + 1)}>
                Не удалось обновить чаты. Повторить
              </button>}
              {!loadFailed && visible.length === 0 && (
                <div className="px-4 py-8 text-center text-xs leading-relaxed text-[#8a877f]">
                  {listingFilter ? "По этому объявлению пока нет подходящих диалогов." : chats.length === 0
                    ? "Пока нет диалогов. Напишите исполнителю из поиска или объявления — переписка появится здесь."
                    : "Ничего не нашлось"}
                </div>
              )}
              {visible.map((chat) => (
                <div
                  key={chat.id}
                  className={cn(
                    "relative flex w-full gap-2.5 border-b border-[#f0eee9] bg-white px-3 py-3 pl-3.5 text-left last:border-b-0 hover:bg-[#f8f7f3]",
                    chat.id === activeId && "bg-[#f2f1ec] shadow-[inset_3px_0_0_#1f4d36]"
                  )}
                >
                  {chat.unread > 0 && (
                    <span className="absolute left-[5px] top-[19px] h-1.5 w-1.5 rounded-full bg-[#1f4d36]" />
                  )}
                  <button className="self-start" aria-label={"Профиль: " + chat.name} onClick={() => openProfile(chat.id)}>
                    <Avatar person={chat} />
                  </button>
                  <button className="min-w-0 flex-1 text-left" onClick={() => { setCursor(null); setJump(null); setActiveId(chat.id); }}>
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[12.5px] font-bold">{chat.name} {chat.peer?.verified && <Verified/>}</span>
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
                        <span className="inline-flex max-w-full min-h-[19px] items-center rounded-full bg-[#fdeaea] px-1.5 text-[9.5px] font-bold uppercase tracking-wide text-[#a33131]">
                          Срочно
                        </span>
                      ) : (
                        <span className="inline-flex max-w-full min-h-[19px] items-center rounded-full bg-[#f4f2ec] px-1.5 text-[9.5px] font-semibold text-[#6b6861]">
                          {chat.service}
                        </span>
                      )}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </aside>

          <section
            className={cn(
              "flex min-w-0 min-h-[min(520px,72dvh)] flex-col overflow-hidden rounded-[18px] border border-[#eae8e3] bg-white",
              !activeChat && "hidden lg:flex"
            )}
          >
            {!activeChat ? (
              <div className="m-auto px-6 py-12 text-center text-[13px] text-[#8a877f]">
                Выберите диалог, чтобы открыть переписку
              </div>
            ) : (
              <>
                <header className="flex flex-wrap items-start justify-between gap-3 px-4 pb-3 pt-4">
                  <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => openProfile(activeChat.id)}>
                    <Avatar person={activeChat} />
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{activeChat.name} {activeChat.peer?.verified && <Verified/>}</span>
                      <span className="block truncate text-xs text-stone-600">{activeChat.subject}</span>
                      <span className="text-xs text-[#1f4d36]">Открыть профиль →</span>
                    </span>
                  </button>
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
                    {activeChat.listingId && activeChat.canReview && <a className="rounded-full bg-[#1f4d36] px-3 py-2 text-xs font-bold text-white" href={reviewPath(activeChat.listingId)}>Оставить отзыв</a>}
                    {activeChat.tags.map((tag) => (
                      <span
                        key={tag}
                        className={cn(
                          "inline-flex max-w-full min-h-[19px] items-center rounded-full px-1.5 text-[9.5px] font-semibold",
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
                      {languages.map((code) => (
                        <button
                          key={code}
                          aria-pressed={lang === code}
                          title={code === "fa" ? "فارسی" : code.toUpperCase()}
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

                {userId && activeChat.listingId && <ChatDeal key={activeChat.id} room={activeChat.id} user={userId} updated={activeChat.updated} />}
                <div ref={thread} onScroll={({currentTarget: el}) => {
                  atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
                }} className="flex max-h-[50dvh] flex-1 flex-col gap-3 overflow-y-auto bg-[#fcfbf9] p-4">
                  {activeChat.older && <button className="self-center text-xs font-semibold text-[#1f4d36]" onClick={()=>{
                    setJump(null); setCursor({direction:"older",anchor:activeChat.messages[0].id});
                  }}>← Предыдущие сообщения</button>}
                  {activeChat.messages.map((message) => {
                    const isTranslated =
                      lang !== "ru" && Object.prototype.hasOwnProperty.call(translations, message.text);
                    return (
                      <div
                        key={message.id}
                        id={message.id}
                        className={cn(
                          message.id === jump?.messageId && "ring-2 ring-[#80ad94]",
                          "flex shrink-0 [overflow-wrap:anywhere] min-w-0 max-w-[84%] flex-col gap-1.5 rounded-[14px] px-3.5 py-2.5 text-[13px] leading-snug",
                          message.out
                            ? "self-end bg-[#1f4d36] text-white"
                            : "self-start bg-[#f2f1ec] text-[#26241f]"
                        )}
                      >
                        {!message.out && <button className="flex items-center gap-2 text-left text-xs font-bold text-[#1f4d36]" onClick={() => openProfile(activeChat.id)}>
                          <Avatar person={activeChat} small />
                          {activeChat.name} {activeChat.peer?.verified && <Verified/>}
                        </button>}
                        <span data-no-i18n dir="auto">{translate(message.text)}</span>
                        {message.attachment && <button className="block break-all underline" onClick={() => void download(message.attachment!)}>
                          Скачать · {message.attachment.name}
                        </button>}
                        <span className="flex items-center gap-1 text-[10px] opacity-60">
                          {message.out && "Вы · "} {message.time}
                          {isTranslated && (
                            <span className="text-[9px] font-bold tracking-wide">
                              ИИ
                            </span>
                          )}
                          {message.out && (
                            <Ticks read={!!message.read} />
                          )}
                        </span>
                      </div>
                    );
                  })}
                  {activeChat.newer && <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold text-[#1f4d36]">
                    <button onClick={()=>{setJump(null); setCursor({direction:"newer",anchor:activeChat.messages[activeChat.messages.length-1].id});}}>Следующие сообщения →</button>
                    <button onClick={()=>{setCursor(null); setJump(null);}}>К последним ↓</button>
                  </div>}
                </div>

                <input hidden ref={input} type="file" onChange={event => {
                  const picked = event.target.files?.[0];
                  event.target.value = "";
                  if (!picked) return;
                  setFile(null);
                  if (!allowed.split(",").includes(picked.type) || !picked.size || picked.size > 10485760)
                    return setFailure("Выберите JPG, PNG, WebP, PDF или TXT до 10 МБ");
                  setFailure("");
                  setFile(picked);
                }} />
                {failure && <p role="alert" className="px-4 text-xs text-red-700">{failure}</p>}
                {file && <button disabled={sending} className="truncate p-2 text-sm" onClick={() => setFile(null)}>× {file.name}</button>}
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
                      disabled={sending} onClick={() => setAttachOpen((open) => !open)}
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
                    disabled={sending} placeholder={sending ? "Отправка…" : "Написать сообщение…"}
                    className="h-10 min-w-0 flex-1 rounded-[11px] border border-[#dcd9d3] bg-[#faf9f6] px-3 text-[13px] outline-none focus:border-[#a8c4b3] focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || (!draft.trim() && !file)} aria-label="Отправить"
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
