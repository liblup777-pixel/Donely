import { useAuth } from "@/lib/auth";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, X } from "lucide-react";
import { CurrencySelect, useAmount, useCurrency } from "@/lib/currency";
import { supabase, type ListingRow } from "@/lib/supabase";
import { useLanguage } from "@/lib/i18n";

export type Appointment = {
  id: string;
  listing_id: string | null;
  linked: boolean;
  manual: boolean;
  client_name: string;
  service_title: string;
  starts_at: string;
  duration_minutes: number;
  amount: number | null;
  currency: string;
  price_eur: number | null;
  price_unit: string | null;
};
type Contact = { person: string; display_name: string; context_title: string };
type Service = Pick<ListingRow, "id" | "title" | "price" | "details">;

export function localMinute(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function AppointmentPrice({ row }: { row: Appointment }) {
  const fx = useCurrency();
  if (row.amount == null || row.price_eur == null)
    return <span>Цена по договорённости</span>;
  const original =
    row.amount.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) +
    " " +
    row.currency;
  return (
    <span className="font-semibold text-[#204c39]">
      {row.currency === fx.code
        ? fx.sign +
          row.amount.toLocaleString("ru-RU", { maximumFractionDigits: 2 })
        : original + " · ≈ " + fx.money(row.price_eur)}
      {row.price_unit && (
        <>
          {" "}
          <span>{row.price_unit}</span>
        </>
      )}
    </span>
  );
}

function DaySchedule({ day, exclude }: { day: string; exclude?: string }) {
  const { user } = useAuth();
  const [slots, setSlots] = useState<string[] | null>(null);
  useEffect(() => {
    const db = supabase;
    const start = new Date(day + "T00:00");
    if (!db || !user || !Number.isFinite(start.getTime())) return;
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    let active = true;
    const clock = (time: number) => localMinute(new Date(time)).slice(11);
    const timer = setTimeout(() => {
      db.from("service_bookings")
        .select("id,starts_at,duration_minutes")
        .eq("performer_id", user.id)
        .eq("status", "confirmed")
        .gte("starts_at", new Date(start.getTime() - 86400000).toISOString())
        .lt("starts_at", end.toISOString())
        .order("starts_at")
        .then(({ data, error }) => {
          if (!active || error || !data) return;
          setSlots(
            data.flatMap((row) => {
              const from = Date.parse(row.starts_at);
              const to = from + row.duration_minutes * 60000;
              if (row.id === exclude || to <= start.getTime()) return [];
              return [
                (from < start.getTime() ? "00:00" : clock(from)) +
                  " – " +
                  (to >= end.getTime() ? "24:00" : clock(to)),
              ];
            }),
          );
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user?.id, day, exclude]);
  if (!slots?.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <b>Занято</b>
      {slots.map((slot) => (
        <span
          key={slot}
          className="rounded-lg bg-stone-200 px-2 py-1.5 tabular-nums"
        >
          {slot}
        </span>
      ))}
    </div>
  );
}

const input =
  "mt-1.5 block h-11 min-w-0 w-full max-w-full rounded-xl border border-stone-200 bg-white px-3 text-base font-normal text-stone-900 focus:border-emerald-800";
const label = "block min-w-0 text-xs font-semibold text-stone-700";
export function BookingEditor({
  initial,
  services,
  close,
  saved,
}: {
  initial?: Appointment;
  services: Service[];
  close: () => void;
  saved: (id: string) => void;
}) {
  const { lang, t } = useLanguage();
  const form = useRef<HTMLFormElement>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactFailed, setContactFailed] = useState(false);
  const [person, setPerson] = useState("");
  const [name, setName] = useState(initial?.client_name ?? "");
  const [listing, setListing] = useState(initial?.listing_id ?? "");
  const [title, setTitle] = useState(initial?.service_title ?? "");
  const [day, setDay] = useState(
    localMinute(initial ? new Date(initial.starts_at) : new Date()).slice(
      0,
      10,
    ),
  );
  const [time, setTime] = useState(
    initial ? localMinute(new Date(initial.starts_at)).slice(11) : "",
  );
  const [duration, setDuration] = useState(
    String(initial?.duration_minutes ?? 60),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [priceChanged, setPriceChanged] = useState(false);
  const price = useAmount(initial?.price_eur);
  const fx = price.fx;
  const stamp = day + "T" + time;
  const date = new Date(stamp);
  const minutes = Number(duration);
  const validTime =
    Number.isFinite(date.getTime()) && localMinute(date) === stamp;
  const finish =
    validTime && minutes > 0 && minutes <= 1440
      ? new Date(date.getTime() + minutes * 60000)
      : null;
  const linked = initial ? initial.linked : !!person;

  useEffect(() => {
    form.current?.scrollIntoView?.({ block: "nearest" });
    if (initial || !supabase) return;
    let active = true;
    supabase.rpc("booking_contacts").then(({ data, error }) => {
      if (!active) return;
      setContactFailed(!!error);
      if (!error) setContacts(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [initial]);

  function selectListing(id: string) {
    setListing(id);
    const service = services.find((s) => s.id === id);
    setTitle(service?.title ?? "");
    price.reset(service?.price ?? null);
    setPriceChanged(true);
  }

  async function submit() {
    if (!supabase || busy) return;
    if (!validTime || date.getTime() <= Date.now())
      return setError("Выберите дату и время в будущем.");
    if (
      !name.trim() ||
      !title.trim() ||
      !finish ||
      !Number.isInteger(minutes) ||
      price.eur === null ||
      price.value === ""
    )
      return setError("Проверьте имя, услугу, длительность и стоимость.");
    if (
      initial?.linked &&
      !window.confirm(t("Изменения будут видны клиенту. Сохранить?"))
    )
      return;
    setBusy(true);
    setError("");
    try {
      const keepFee =
        !!initial &&
        !priceChanged &&
        initial.amount != null &&
        !initial.price_unit;
      const fee = Number(price.value);
      const { data, error } = await supabase.rpc("save_performer_booking", {
        appointment_id: initial?.id ?? null,
        customer_id: person || null,
        customer_name: name.trim(),
        service_id: listing || null,
        service_name: title.trim(),
        begins: date.toISOString(),
        minutes,
        fee: keepFee ? initial.amount : fee,
        fee_currency: keepFee ? initial.currency : fx.code,
        eur_value: keepFee ? initial.price_eur : fee / fx.rate,
      });
      if (error?.code === "23505" || error?.message === "slot_taken")
        return setError("Время занято. Выберите другое.");
      if (error || !data) throw error;
      saved(data);
    } catch {
      setError(
        "Не удалось сохранить запись. Проверьте расписание и повторите.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="mt-3 scroll-mt-4 rounded-2xl border border-[#dce6de] bg-[#f6f8f5] p-3 sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold">
          <CalendarClock size={18} />
          {initial ? "Изменить запись" : "Новая запись"}
        </h3>
        <button
          type="button"
          disabled={busy}
          className="rounded-full bg-white p-2"
          aria-label="Закрыть"
          onClick={close}
        >
          <X size={16} />
        </button>
      </div>
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        {!initial && (
          <label className={label}>
            Клиент
            <select
              className={input}
              value={person}
              onChange={(e) => {
                setPerson(e.target.value);
                setName(
                  contacts
                    .find((c) => c.person === e.target.value)
                    ?.display_name.slice(0, 60) ?? "",
                );
              }}
            >
              <option value="">Ввести имя вручную</option>
              {contacts.map((c, i) => (
                <option key={c.person} value={c.person}>
                  {c.display_name || "#" + (i + 1)} · {c.context_title}
                </option>
              ))}
            </select>
          </label>
        )}
        {contactFailed && (
          <span className="text-xs text-red-700">
            Не удалось загрузить контакты. Доступен ввод вручную.
          </span>
        )}
        <div>
          <label className={label}>
            Имя клиента
            <input
              className={input}
              autoComplete="off"
              maxLength={60}
              required
              value={name}
              readOnly={!!initial && !initial.manual}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <p className="mt-1.5 text-xs text-stone-600">
            {linked
              ? "Запись появится и в кабинете клиента."
              : "Без привязки к аккаунту. Запись видна только вам."}
          </p>
        </div>
        {!!services.length && (
          <label className={label}>
            Мои услуги
            <select
              className={input}
              value={listing}
              onChange={(e) => selectListing(e.target.value)}
            >
              <option value="">Своя услуга</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                  {s.price != null
                    ? " · " +
                      fx.money(s.price) +
                      " " +
                      String(s.details?.unit ?? "")
                    : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={label}>
          Название услуги
          <input
            required
            maxLength={250}
            className={input}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setListing("");
            }}
          />
        </label>
        <div className="grid min-w-0 gap-3 min-[450px]:grid-cols-2 md:grid-cols-3">
          <label className={label}>
            Дата
            <input
              className={input}
              type="date"
              required
              min={localMinute(new Date()).slice(0, 10)}
              value={day}
              onChange={(e) => {
                setDay(e.target.value);
                setError("");
              }}
            />
          </label>
          <label className={label}>
            Время начала
            <input
              className={input}
              type="time"
              required
              value={time}
              onChange={(e) => {
                setTime(e.target.value);
                setError("");
              }}
            />
          </label>
          <label className={label}>
            Длительность, мин
            <input
              className={input}
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
        </div>
        <p className="text-xs text-stone-600">
          <span>Ваш часовой пояс</span> ·{" "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </p>
        <DaySchedule key={day} day={day} exclude={initial?.id} />
        <div className="flex items-end gap-3">
          <label className={label + " flex-1"}>
            Стоимость за всю запись
            <input
              className={input}
              inputMode="decimal"
              required
              placeholder="0,00"
              value={price.value}
              onChange={(e) => {
                price.change(e.target.value);
                setPriceChanged(true);
              }}
            />
          </label>
          <div className="pb-1.5">
            <CurrencySelect />
          </div>
        </div>
        {initial &&
          !priceChanged &&
          initial.amount != null &&
          !initial.price_unit &&
          initial.currency !== fx.code && (
            <p className="text-xs text-stone-600">
              <span>Согласованная стоимость</span> ·{" "}
              <AppointmentPrice row={initial} />
            </p>
          )}
        {finish && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 font-semibold">
            <span>
              {date.toLocaleDateString(lang, {
                day: "numeric",
                month: "short",
              })}{" "}
              · {time} –{" "}
              {finish.toLocaleString(lang, {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                ...(finish.getDate() !== date.getDate()
                  ? { day: "numeric", month: "short" }
                  : {}),
              })}
            </span>
            {price.eur !== null && <span>{fx.money(price.eur)}</span>}
          </div>
        )}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="min-h-11 flex-1 rounded-xl bg-[#204c39] px-4 py-2 font-semibold text-white disabled:opacity-50">
            {busy
              ? "Сохраняем…"
              : initial
                ? "Сохранить изменения"
                : "Сохранить запись"}
          </button>
          <button
            type="button"
            className="rounded-xl border bg-white px-4 py-2 font-semibold"
            onClick={close}
          >
            Отмена
          </button>
        </div>
      </fieldset>
    </form>
  );
}
