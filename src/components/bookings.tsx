import {
  AppointmentPrice,
  BookingEditor,
  localMinute,
  type Appointment,
} from "./booking-editor";
import type { ListingRow } from "@/lib/supabase";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, RefreshCw, Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { signupName } from "@/lib/signup-name";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/lib/i18n";
import { AuthModal } from "./auth-modal";

const labels = {
  pending: "Ожидает подтверждения",
  confirmed: "Запись подтверждена",
  declined: "Заявка отклонена",
  cancelled: "Запись отменена",
  expired: "Время заявки истекло",
};
type Booking = Appointment & {
  performer_name: string;
  status: keyof typeof labels;
};
type Report = {
  pending: number;
  confirmed: number;
  archived: number;
  items: Booking[];
};
const button =
  "rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50";
const primary = button + " border-transparent bg-[#1f4d36] text-white";
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export function BookService({
  id,
  owner,
  title,
  price,
  unit,
}: {
  title: string;
  price: string;
  unit: string;
  id: string;
  owner: string | null;
}) {
  const { user, ready } = useAuth();
  const [open, setOpen] = useState(false);
  if (!owner || user?.id === owner) return null;
  return (
    <div className="mt-2 text-sm text-stone-900">
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#e6efe9] font-semibold text-[#204c39]"
        aria-expanded={open}
        disabled={!ready}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays size={17} />
        Записаться на услугу
      </button>
      {open &&
        (user ? (
          <RequestForm
            key={id + user.id}
            id={id}
            title={title}
            price={price}
            unit={unit}
            initialName={signupName(user.user_metadata?.donely_signup_name)}
          />
        ) : (
          <AuthModal open onClose={() => setOpen(false)} />
        ))}
    </div>
  );
}

function RequestForm({
  id,
  initialName,
  title,
  price,
  unit,
}: {
  id: string;
  initialName: string;
  title: string;
  price: string;
  unit: string;
}) {
  const [name, setName] = useState(initialName);
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (!supabase || busy) return;
    const date = new Date(when);
    if (
      !Number.isFinite(date.getTime()) ||
      date.getTime() <= Date.now() ||
      localMinute(date) !== when
    )
      return setError("Выберите дату и время в будущем.");
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.rpc("request_service_booking", {
        service_id: id,
        requested_at: date.toISOString(),
        customer_name: name.trim(),
      });
      if (error?.code === "23505")
        return setError("Вы уже записаны на это время.");
      if (error?.message === "slot_taken")
        return setError("Время занято. Выберите другое.");
      if (error || !data) throw error;
      setSent(true);
    } catch {
      setError("Не удалось отправить заявку. Проверьте записи в кабинете.");
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div role="status" className="mt-2 rounded-xl bg-amber-50 p-4">
        <b>Ожидает подтверждения</b>
        <p className="mt-1">
          Заявка отправлена. Статус можно проверить в кабинете заказчика.
        </p>
      </div>
    );
  const field =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border bg-white px-2 text-base";
  return (
    <form
      className="mt-2 space-y-3 rounded-2xl border bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="rounded-xl bg-[#f6f8f5] p-3">
        <p className="font-bold">{title}</p>
        <p className="mt-1 text-[#204c39]">
          {price} <span>{unit}</span> · <span>60 мин</span>
        </p>
      </div>
      <label className="block">
        Ваше имя
        <input
          className={field}
          required
          maxLength={60}
          value={name}
          disabled={busy}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="block">
        Дата и время
        <input
          className={field}
          type="datetime-local"
          required
          min={localMinute(new Date())}
          value={when}
          disabled={busy}
          onChange={(e) => setWhen(e.target.value)}
        />
      </label>
      <p className="text-xs text-stone-500">
        <span>Ваш часовой пояс</span> · {zone}
      </p>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button className={primary} disabled={busy || !name.trim() || !when}>
        Отправить заявку
      </button>
    </form>
  );
}

export function BookingMetrics({
  performer,
  services = [],
}: {
  performer: boolean;
  services?: ListingRow[];
}) {
  const [editor, setEditor] = useState<Booking | "new" | null>(null);
  const { lang, t } = useLanguage();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const scrollToList = useRef(false);
  const listHeader = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<Report>();
  const [history, setHistory] = useState(false);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [version, refresh] = useState(0);
  const reload = () => refresh((v) => v + 1);
  useEffect(() => {
    if (!scrollToList.current || !report || !listHeader.current) return;
    scrollToList.current = false;
    listHeader.current.scrollIntoView?.({ block: "start" });
  }, [report, expanded]);
  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    let active = true;
    let loading = false;
    async function load() {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const { data, error } = await db.rpc("my_service_bookings", {
          as_performer: performer,
          history,
          page_no: page,
        });
        if (!active) return;
        if (error || !data) throw error;
        if (page && !data.items.length) {
          setPage(0);
          return;
        }
        // The saved appointment can be outside the first page of upcoming dates.
        if (savedId && !history && page === 0) {
          let saved = (data.items as Booking[]).find(
            (item) => item.id === savedId,
          );
          if (!saved) {
            const result = await db
              .from("service_bookings")
              .select(
                "id,listing_id,client_id,client_name,performer_name,service_title,starts_at,duration_minutes,amount,currency,price_eur,price_unit,manual,status",
              )
              .eq("id", savedId)
              .eq("status", "confirmed")
              .gt("starts_at", new Date().toISOString())
              .maybeSingle();
            if (!active) return;
            if (result.error) throw result.error;
            if (result.data)
              saved = { ...result.data, linked: !!result.data.client_id };
          }
          if (saved)
            data.items = [
              saved,
              ...data.items.filter((item: Booking) => item.id !== savedId),
            ];
          else {
            setSavedId(null);
            setNote("");
          }
        }
        setReport(data);
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(load, 30000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("focus", load);
    };
  }, [performer, history, page, version, savedId]);

  async function change(
    row: Booking,
    status: "confirmed" | "cancelled" | "declined",
  ) {
    if (!supabase || busy) return;
    if (status === "declined" && !window.confirm(t("Отклонить заявку?")))
      return;
    setBusy(true);
    setNote("");
    try {
      const { error, data } = await supabase.rpc("change_service_booking", {
        booking_id: row.id,
        next_status: status,
      });
      if (error?.code === "23505" || error?.message === "slot_taken")
        return setNote("На это время уже подтверждена другая запись.");
      if (error || data !== status) throw error;
      setCancelId(null);
      if (row.id === savedId) setSavedId(null);
      if (status === "cancelled") {
        setReport(undefined);
        scrollToList.current = true;
      }
      setNote(labels[status]);
    } catch {
      setNote("Не удалось изменить запись. Проверьте её статус.");
    } finally {
      setBusy(false);
      reload();
    }
  }

  const total = report ? report.pending + report.confirmed : 0;
  const count = history ? (report?.archived ?? 0) : total;
  function navigate(archive: boolean, index: number) {
    setSavedId(null);
    setCancelId(null);
    setHistory(archive);
    setPage(index);
    setNote("");
    setReport(undefined);
  }
  return (
    <section className="mt-3 min-w-0 rounded-[20px] border border-stone-200 bg-white p-4 text-sm text-stone-900">
      <div className="flex items-center justify-between gap-2">
        <button
          className="flex min-w-0 items-center gap-2 text-left text-base font-bold"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <CalendarDays className="shrink-0 text-[#204c39]" size={19} />
          {performer ? "Записи клиентов" : "Мои записи на услуги"}
          <ChevronDown size={16} className={expanded ? "rotate-180" : ""} />
        </button>
        <button
          className="rounded-full bg-stone-100 p-2"
          aria-label="Обновить записи"
          onClick={reload}
        >
          <RefreshCw size={15} />
        </button>
      </div>
      {performer && !editor && (
        <button
          className={
            primary +
            " mt-3 flex min-h-11 w-full items-center justify-center gap-2 sm:w-auto"
          }
          onClick={() => {
            setCancelId(null);
            setEditor("new");
            setNote("");
          }}
        >
          <Plus size={17} />
          Записать клиента
        </button>
      )}
      {performer && editor && (
        <BookingEditor
          initial={editor === "new" ? undefined : editor}
          services={services}
          close={() => setEditor(null)}
          saved={(id) => {
            scrollToList.current = true;
            setSavedId(id);
            setCancelId(null);
            setReport(undefined);
            setNote(editor === "new" ? "Запись добавлена" : "Запись обновлена");
            setEditor(null);
            setHistory(false);
            setPage(0);
            setExpanded(true);
            reload();
          }}
        />
      )}
      {failed && (
        <button className="mt-2 text-red-700 underline" onClick={reload}>
          Не удалось загрузить записи. Повторить
        </button>
      )}
      {!report && !failed && <p role="status">Загружаем записи…</p>}
      {report && (
        <>
          <div className="mt-3 grid grid-cols-1 gap-2 min-[390px]:grid-cols-2 sm:grid-cols-3">
            {[
              [
                total,
                "Предстоящие",
                "min-[390px]:col-span-2 bg-[#204c39] text-white sm:col-span-1",
              ],
              [
                report.pending,
                "Ожидают подтверждения",
                "bg-amber-50 text-amber-900",
              ],
              [report.confirmed, "Подтверждены", "bg-[#e6efe9] text-[#204c39]"],
            ].map(([n, title, style]) => (
              <div
                key={title}
                className={
                  "flex items-center justify-between gap-2 rounded-2xl p-3 min-[390px]:block " +
                  style
                }
              >
                <b className="block text-2xl tabular-nums">{n}</b>
                <span className="text-xs [overflow-wrap:normal]">{title}</span>
              </div>
            ))}
          </div>
          {expanded && (
            <>
              <div
                ref={listHeader}
                className="my-4 flex scroll-mt-6 flex-wrap items-center justify-between gap-2"
              >
                <h3 className="font-bold">
                  <span>Список записей</span> · {count}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[false, true].map((archive) => (
                    <button
                      key={String(archive)}
                      disabled={busy}
                      aria-pressed={history === archive}
                      className={history === archive ? primary : button}
                      onClick={() => {
                        if (history !== archive) navigate(archive, 0);
                      }}
                    >
                      {archive ? "История" : "Предстоящие"}
                    </button>
                  ))}
                </div>
              </div>
              {note && (
                <p role="status" className="my-2 rounded-xl bg-stone-100 p-3">
                  {note}
                </p>
              )}
              {!count ? (
                <p className="text-stone-500">
                  {history
                    ? "История пуста"
                    : performer
                      ? "Пока нет записей"
                      : "Пока нет бронирований"}
                </p>
              ) : (
                <p className="text-xs text-stone-500">
                  <span>Ваш часовой пояс</span> · {zone}
                </p>
              )}
              <ul className="mt-3 space-y-3">
                {report.items.map((row) => (
                  <li
                    key={row.id}
                    className={
                      "space-y-2 rounded-2xl border p-3 sm:p-4 " +
                      (row.id === savedId
                        ? "border-[#78a68c] bg-[#f3faf5]"
                        : "border-stone-200 bg-white")
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <time dateTime={row.starts_at} className="font-semibold">
                        {new Date(row.starts_at).toLocaleString(lang, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                      <span
                        className={
                          "rounded-lg px-2 py-1 text-xs font-semibold " +
                          (row.status === "pending"
                            ? "bg-amber-50 text-amber-900"
                            : row.status === "confirmed"
                              ? "bg-emerald-50 text-emerald-900"
                              : "bg-stone-100 text-stone-600")
                        }
                      >
                        {labels[row.status]}
                      </span>
                    </div>
                    <div className="font-bold">
                      {row.listing_id ? (
                        <a
                          className="hover:underline"
                          href={
                            "/?listing=" + encodeURIComponent(row.listing_id)
                          }
                        >
                          {row.service_title}
                        </a>
                      ) : (
                        row.service_title
                      )}
                    </div>
                    <p className="text-stone-600">
                      {performer
                        ? row.client_name
                        : row.performer_name || "Исполнитель"}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <AppointmentPrice row={row} />
                      <span className="text-xs text-stone-600">
                        {row.duration_minutes} <span>мин</span> ·{" "}
                        <span>до</span>{" "}
                        {new Date(
                          new Date(row.starts_at).getTime() +
                            row.duration_minutes * 60000,
                        ).toLocaleTimeString(lang, {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        })}
                      </span>
                      {performer && !row.linked && (
                        <span className="text-xs text-stone-500">
                          Без аккаунта
                        </span>
                      )}
                    </div>
                    {!history && !editor && cancelId === row.id && (
                      <div className="space-y-2 rounded-xl bg-red-50 p-3 text-red-900">
                        <p className="font-semibold">Отменить запись?</p>
                        <p>
                          {performer ? row.client_name : row.service_title} ·{" "}
                          {new Date(row.starts_at).toLocaleString(lang, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={busy}
                            className={
                              button + " border-red-700 bg-red-700 text-white"
                            }
                            onClick={() => change(row, "cancelled")}
                          >
                            Да, отменить
                          </button>
                          <button
                            disabled={busy}
                            className={button + " bg-white text-stone-800"}
                            onClick={() => setCancelId(null)}
                          >
                            Оставить запись
                          </button>
                        </div>
                      </div>
                    )}
                    {!history && !editor && cancelId !== row.id && (
                      <div className="flex flex-wrap gap-2">
                        {performer && row.status === "confirmed" && (
                          <button
                            disabled={busy}
                            className={button}
                            onClick={() => {
                              setNote("");
                              setCancelId(null);
                              setEditor(row);
                            }}
                          >
                            Изменить запись
                          </button>
                        )}
                        {performer && row.status === "pending" ? (
                          <>
                            <button
                              disabled={busy}
                              className={primary}
                              onClick={() => change(row, "confirmed")}
                            >
                              Подтвердить
                            </button>
                            <button
                              disabled={busy}
                              className={button}
                              onClick={() => change(row, "declined")}
                            >
                              Отклонить
                            </button>
                          </>
                        ) : (
                          <button
                            disabled={busy}
                            className={
                              button +
                              " border-red-200 bg-white text-red-700 hover:bg-red-50"
                            }
                            onClick={() => {
                              setNote("");
                              setCancelId(row.id);
                            }}
                          >
                            Отменить запись
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {count > 10 && (
                <div className="flex items-center justify-between">
                  <button
                    className={button}
                    disabled={busy || !page}
                    onClick={() => navigate(history, page - 1)}
                  >
                    Назад
                  </button>
                  {page + 1} / {Math.ceil(count / 10)}
                  <button
                    className={button}
                    disabled={busy || (page + 1) * 10 >= count}
                    onClick={() => navigate(history, page + 1)}
                  >
                    Далее
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
