"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Search, Send } from "lucide-react";

import { cn } from "@/lib/utils";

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
  last: string;
  time: string;
  unread: number;
  messages: Message[];
}

const initialChats: Chat[] = [
  {
    id: "ivan",
    initials: "ИП",
    name: "Иван Петров",
    service: "Сантехник",
    last: "Буду в 10:00, подтверждаю. Инструмент свой.",
    time: "12:40",
    unread: 2,
    messages: [
      { out: false, text: "Здравствуйте! Нужно поменять смеситель на кухне.", time: "12:12" },
      { out: true, text: "Добрый день! Могу завтра в 10:00. Смеситель у вас есть?", time: "12:18" },
      { out: false, text: "Да, купил. Вот фото.", time: "12:31" },
      { out: false, text: "Буду в 10:00, подтверждаю. Инструмент свой.", time: "12:40" },
    ],
  },
  {
    id: "elena",
    initials: "ЕМ",
    name: "Елена Морозова",
    service: "Мастер маникюра",
    last: "Могу приехать на 15 минут раньше.",
    time: "вчера",
    unread: 0,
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

interface ChatsScreenProps {
  onClose: () => void;
}

export function ChatsScreen({ onClose }: ChatsScreenProps) {
  const [chats, setChats] = useState(initialChats);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const activeChat = chats.find((chat) => chat.id === activeId) ?? null;

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return chats;
    return chats.filter((chat) =>
      `${chat.name} ${chat.service} ${chat.last}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [chats, query]);

  const openChat = (id: string) => {
    setChats((prev) =>
      prev.map((chat) => (chat.id === id ? { ...chat, unread: 0 } : chat))
    );
    setActiveId(id);
    setDraft("");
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

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pt-3.5">
        <header className="flex items-center justify-between gap-3">
          <div className="text-xl font-bold tracking-tight">Donely</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e4df] bg-white"
          >
            <ArrowLeft className="h-[17px] w-[17px]" />
          </button>
        </header>

        {!activeChat ? (
          <>
            <div className="mt-5">
              <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em] sm:text-4xl">
                Чаты
              </h1>
              <p className="mt-2 text-[13.5px] text-[#77746d]">
                Диалоги с исполнителями по вашим заявкам
              </p>
            </div>

            <div className="relative mt-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a099]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск по чатам"
                className="h-10 w-full rounded-xl border border-[#e2dfd8] bg-white pl-9 pr-3 text-[13px] outline-none focus:border-[#a8c4b3] focus:ring-[3px] focus:ring-[#1f4d36]/10"
              />
            </div>

            <div className="mt-3 overflow-hidden rounded-[18px] border border-[#eae8e3] bg-white">
              {visible.length === 0 && (
                <div className="px-4 py-8 text-center text-[13px] text-[#8a877f]">
                  Ничего не нашлось
                </div>
              )}
              {visible.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => openChat(chat.id)}
                  className="flex w-full items-center gap-3 border-b border-[#efede8] px-3.5 py-3 text-left last:border-b-0 hover:bg-[#f8f7f3]"
                >
                  <span className="grid h-[42px] w-[42px] flex-none place-items-center rounded-full bg-[#e6efe9] text-xs font-bold text-[#1f4d36]">
                    {chat.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="text-[13.5px] font-bold">{chat.name}</span>
                      <span className="text-[11px] text-[#8a877f]">
                        {chat.service}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[#77746d]">
                      {chat.last}
                    </span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-1">
                    <span className="text-[10.5px] text-[#a3a099]">
                      {chat.time}
                    </span>
                    {chat.unread > 0 && (
                      <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#1f4d36] px-1 text-[10px] font-bold text-white">
                        {chat.unread}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-[9px] border border-[#dcd9d3] bg-white px-2.5 py-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="h-3 w-3" />
              Все чаты
            </button>

            <div className="mt-3 flex flex-col gap-2.5 rounded-[18px] border border-[#eae8e3] bg-white p-4">
              <div className="text-[13.5px] font-bold">
                {activeChat.name}{" "}
                <span className="font-normal text-[#8a877f]">
                  · {activeChat.service}
                </span>
              </div>
              <div className="flex min-h-[240px] flex-col gap-2.5">
                {activeChat.messages.map((message, index) => (
                  <div
                    key={`${message.time}-${index}`}
                    className={cn(
                      "max-w-[78%] rounded-[14px] px-3 py-2 text-[13px] leading-snug",
                      message.out
                        ? "self-end rounded-br-[5px] bg-[#1f4d36] text-white"
                        : "self-start rounded-bl-[5px] bg-[#f2f1ed] text-[#171717]"
                    )}
                  >
                    {message.text}
                    <time className="mt-1 block text-[9.5px] opacity-60">
                      {message.time}
                    </time>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
              className="mt-2.5 flex gap-2"
            >
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Сообщение…"
                className="h-[42px] flex-1 rounded-xl border border-[#dcd9d3] bg-white px-3 text-[13px] outline-none"
              />
              <button
                type="submit"
                aria-label="Отправить"
                className="grid h-[42px] w-[42px] flex-none place-items-center rounded-xl bg-[#1f4d36] text-white"
              >
                <Send className="h-[17px] w-[17px]" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
