"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Mail, Search, Send, X } from "lucide-react";

import { cn } from "@/lib/utils";

type ChatStatus = "open" | "pending" | "closed";

interface Message {
  out: boolean;
  text: string;
  time: string;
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

const initialChats: Chat[] = [
  {
    id: "ivan",
    initials: "ИП",
    name: "Иван Петров",
    service: "Сантехник",
    city: "Москва",
    status: "open",
    subject: "Замена смесителя на кухне",
    tags: ["Сантехника", "Срочно"],
    last: "Буду в 10:00, подтверждаю. Инструмент свой.",
    time: "12:40",
    unread: 2,
    messages: [
      { out: false, text: "Здравствуйте! Нужно поменять смеситель на кухне, старый подтекает.", time: "12:12" },
      { out: true, text: "Добрый день! Могу завтра в 10:00. Смеситель у вас есть?", time: "12:18" },
      { out: false, text: "Да, купил. Вот фото модели.", time: "12:31" },
      { out: false, text: "Буду в 10:00, подтверждаю. Инструмент свой.", time: "12:40" },
    ],
  },
  {
    id: "elena",
    initials: "ЕМ",
    name: "Елена Морозова",
    service: "Мастер маникюра",
    city: "Москва",
    status: "pending",
    subject: "Маникюр с покрытием, четверг",
    tags: ["Красота"],
    last: "Могу приехать на 15 минут раньше.",
    time: "вчера",
    unread: 1,
    messages: [
      { out: true, text: "Здравствуйте! Хочу записаться на маникюр с покрытием.", time: "18:02" },
      { out: false, text: "Добрый вечер! Есть окно в четверг после 18:00.", time: "18:10" },
      { out: true, text: "Отлично, давайте в 18:30.", time: "18:12" },
      { out: false, text: "Могу приехать на 15 минут раньше.", time: "18:15" },
    ],
  },
  {
    id: "anna",
    initials: "АЛ",
    name: "Анна Лебедева",
    service: "Клининг",
    city: "Москва",
    status: "open",
    subject: "Генеральная уборка после ремонта",
    tags: ["Клининг"],
    last: "Фотоотчёт после уборки пришлю сюда.",
    time: "вчера",
    unread: 0,
    messages: [
      { out: true, text: "Нужна генеральная уборка после ремонта, 2-комнатная.", time: "10:05" },
      { out: false, text: "Поняла. Приеду со своей техникой, ориентировочно 4 часа.", time: "10:20" },
      { out: false, text: "Фотоотчёт после уборки пришлю сюда.", time: "10:21" },
    ],
  },
  {
    id: "maria",
    initials: "МС",
    name: "Мария Соколова",
    service: "Репетитор",
    city: "Москва",
    status: "closed",
    subject: "Подготовка к ЕГЭ по математике",
    tags: ["Обучение"],
    last: "Домашнее задание отправила на почту.",
    time: "пн",
    unread: 0,
    messages: [
      { out: true, text: "Здравствуйте! Нужна подготовка к ЕГЭ по математике.", time: "16:40" },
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

interface ChatsScreenProps {
  onClose: () => void;
}

export function ChatsScreen({ onClose }: ChatsScreenProps) {
  const [chats, setChats] = useState(initialChats);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ChatStatus>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const activeChat = chats.find((chat) => chat.id === activeId) ?? null;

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
  };

  const setStatus = (status: ChatStatus) => {
    if (!activeId) return;
    setChats((prev) =>
      prev.map((chat) => (chat.id === activeId ? { ...chat, status } : chat))
    );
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
              messages: [...chat.messages, { out: true, text, time }],
            }
          : chat
      )
    );
    setDraft("");
  };

  const filterTabs: Array<{ id: "all" | ChatStatus; label: string }> = [
    { id: "all", label: "Все" },
    { id: "open", label: "Открыт" },
    { id: "pending", label: "В работе" },
    { id: "closed", label: "Закрыт" },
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
                  <div className="inline-flex rounded-[10px] bg-[#f4f2ec] p-[3px]">
                    {(Object.keys(statusMeta) as ChatStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatus(status)}
                        className={cn(
                          "h-[26px] rounded-[7px] px-2.5 text-[11.5px] font-semibold",
                          activeChat.status === status
                            ? "bg-white text-[#171717] shadow-sm"
                            : "text-[#77746d]"
                        )}
                      >
                        {statusMeta[status].label}
                      </button>
                    ))}
                  </div>

                  <div className="ml-auto flex flex-wrap gap-1">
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
                </div>

                <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#fcfbf9] p-4">
                  {activeChat.messages.map((message, index) => (
                    <div
                      key={`${message.time}-${index}`}
                      className={cn(
                        "flex max-w-[84%] flex-col gap-1.5 rounded-[14px] px-3.5 py-2.5 text-[13px] leading-snug",
                        message.out
                          ? "self-end bg-[#1f4d36] text-white"
                          : "self-start bg-[#f2f1ec] text-[#26241f]"
                      )}
                    >
                      <span>{message.text}</span>
                      <time className="text-[10px] opacity-60">
                        {message.out
                          ? "Вы"
                          : activeChat.name.split(" ")[0]}{" "}
                        · {message.time}
                      </time>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    send();
                  }}
                  className="flex gap-2 border-t border-[#efede8] bg-white px-3.5 py-3"
                >
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Написать сообщение…"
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
