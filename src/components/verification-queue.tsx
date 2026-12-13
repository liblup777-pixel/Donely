import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { locationLabel } from "@/lib/locations";
import {
  statuses,
  notifyVerificationChange,
  type Status,
} from "./verification";

type Summary = {
  ticket: string;
  name: string | null;
  status: Status;
  submitted_at: string | null;
  decided_at: string | null;
};
type Profile = {
  role: string;
  name: string;
  photo: string | null;
  phone: string;
  city: string;
  headline: string;
  about: string;
};
type Detail = {
  email: string;
  status: Status;
  reason: string;
  response: string;
  profiles: Profile[];
  listings: { id: string; title: string }[];
  reviews: { title: string; rating: number; body: string }[];
};
type Decision = Exclude<Status, "pending">;
const actions: Record<Decision, string> = {
  approved: "Подтвердить",
  needs_info: "Запросить дополнительные данные",
  rejected: "Отклонить",
};
const date = (v: string | null) =>
  v ? new Date(v).toLocaleString("ru-RU") : "Дата неизвестна";
const pill =
  "rounded-full border px-4 py-2 text-sm font-semibold disabled:opacity-50";
const panel = "rounded-3xl border bg-white p-4 sm:p-6 [overflow-wrap:anywhere]";

function Case({
  row,
  back,
  done,
}: {
  row: Summary;
  back: () => void;
  done: (s: Decision) => void;
}) {
  const [detail, setDetail] = useState<Detail | null>();
  const [choice, choose] = useState<Decision>();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  useEffect(() => {
    let active = true;
    supabase
      ?.rpc("verification_case", { case_id: row.ticket })
      .then(({ data, error }) => {
        if (active) setDetail(error ? null : data);
      });
    return () => {
      active = false;
    };
  }, [row.ticket]);

  async function decide() {
    if (!choice || busy || !supabase) return;
    setBusy(true);
    setFailed("");
    const { error } = await supabase.rpc("review_verification", {
      case_id: row.ticket,
      decision: choice,
      note: choice === "approved" ? "" : note.trim(),
    });
    setBusy(false);
    if (error) {
      setFailed(
        error.message.includes("stale_request")
          ? "Заявка изменилась. Вернитесь к списку и откройте её заново."
          : "Решение не подтверждено. Обновите список и проверьте статус.",
      );
      return;
    }
    done(choice);
    notifyVerificationChange();
  }

  return (
    <>
      <button
        disabled={busy}
        className="flex items-center gap-2 font-semibold"
        onClick={back}
      >
        <ArrowLeft size={17} /> Все заявки
      </button>
      {detail === undefined ? (
        <p>Загрузка…</p>
      ) : !detail ? (
        <p role="alert">Заявка недоступна. Обновите список.</p>
      ) : (
        <>
          <section className={panel + " space-y-3"}>
            <h2 className="text-xl font-bold">{row.name || "Без имени"}</h2>
            <p>
              {statuses[detail.status]} · {date(row.submitted_at)}
            </p>
            <p>{detail.email}</p>
            {detail.profiles.map((p, i) => (
              <div key={i} className="flex flex-wrap gap-3 border-t pt-4">
                {p.photo && /^(https:\/\/|data:image\/)/i.test(p.photo) && (
                  <img
                    alt="Фото профиля"
                    referrerPolicy="no-referrer"
                    className="size-24 rounded-2xl object-cover"
                    src={p.photo}
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs text-stone-500">
                    {p.role === "performer" ? "Исполнитель" : "Заказчик"} ·{" "}
                    {locationLabel(p.city)}
                  </p>
                  <b>{p.name || "Имя не указано"}</b>
                  <p>{p.phone || "Телефон не указан"}</p>
                  <p>{p.headline}</p>
                  <p>{p.about}</p>
                </div>
              </div>
            ))}
            {detail.reason && (
              <p className="rounded-xl bg-amber-50 p-3">
                Комментарий администратора · {detail.reason}
              </p>
            )}
            {detail.response && (
              <p className="rounded-xl bg-stone-100 p-3">
                Ответ заявителя · {detail.response}
              </p>
            )}
          </section>
          <section className={panel + " space-y-3"}>
            <h3 className="font-bold">Объявления · {detail.listings.length}</h3>
            {detail.listings.map((l) => (
              <a
                className="block text-[#204c39] underline"
                key={l.id}
                target="_blank"
                rel="noopener noreferrer"
                href={"/?listing=" + encodeURIComponent(l.id)}
              >
                {l.title} ↗
              </a>
            ))}
            <h3 className="font-bold">Отзывы · {detail.reviews.length}</h3>
            {detail.reviews.map((v, i) => (
              <div key={i} className="border-t pt-2">
                <b>
                  ★ {v.rating} · {v.title}
                </b>
                <p>{v.body}</p>
              </div>
            ))}
          </section>
          {detail.status === "pending" && (
            <section className={panel + " space-y-4"}>
              <h3 className="font-bold">Решение по аккаунту</h3>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(actions) as Decision[]).map((d) => (
                  <button
                    key={d}
                    disabled={busy}
                    onClick={() => {
                      choose(d);
                      setNote("");
                    }}
                    aria-pressed={choice === d}
                    className={
                      pill +
                      " aria-pressed:bg-[#204c39] aria-pressed:text-white"
                    }
                  >
                    {actions[d]}
                  </button>
                ))}
              </div>
              {choice && (
                <>
                  {choice === "approved" ? (
                    <p>
                      Подтвердить все показанные профили и добавить галочку в
                      объявления и чаты?
                    </p>
                  ) : (
                    <label className="block">
                      {choice === "rejected"
                        ? "Причина отказа"
                        : "Что нужно уточнить?"}
                      <textarea
                        className="mt-2 block w-full rounded-xl border p-3"
                        disabled={busy}
                        maxLength={1000}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </label>
                  )}
                  <p className="text-xs text-stone-500">
                    Пользователь получит уведомление в Donely.
                  </p>
                  <button
                    disabled={busy || (choice !== "approved" && !note.trim())}
                    onClick={decide}
                    className={pill + " bg-[#204c39] text-white"}
                  >
                    {busy ? "Отправляем…" : "Сохранить и уведомить"}
                  </button>
                </>
              )}
              {failed && (
                <p role="alert" className="text-red-700">
                  {failed}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}

export function VerificationQueue({
  onCount,
}: {
  onCount: (n: number) => void;
}) {
  const [rows, setRows] = useState<Summary[] | null>();
  const [selected, select] = useState<Summary>();
  const [filter, setFilter] = useState<Status>("pending");
  const [notice, setNotice] = useState("");
  const [tick, reload] = useState(0);
  const refresh = () => reload((t) => t + 1);
  useEffect(() => {
    let active = true;
    supabase?.rpc("verification_queue").then(({ data, error }) => {
      if (!active) return;
      setRows(error ? null : data);
      if (data)
        onCount(data.filter((r: Summary) => r.status === "pending").length);
    });
    const timer = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [tick, onCount]);
  const back = () => {
    select(undefined);
    refresh();
  };
  if (selected)
    return (
      <Case
        row={selected}
        back={back}
        done={(s) => {
          setNotice(statuses[s] + ". Уведомление отправлено в Donely.");
          back();
        }}
      />
    );
  const visible = rows?.filter((r) => r.status === filter);
  return (
    <section className={panel + " space-y-4"}>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Верификация</h1>
        <button className="p-2" aria-label="Обновить заявки" onClick={refresh}>
          <RefreshCw size={17} />
        </button>
      </div>
      {notice && (
        <p role="status" className="rounded-xl bg-[#edf4ef] p-3 text-[#204c39]">
          {notice}
        </p>
      )}
      {rows === undefined ? (
        <p>Загружаем заявки…</p>
      ) : rows === null ? (
        <p role="alert">Не удалось загрузить заявки. Обновите список.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(statuses) as Status[]).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                aria-pressed={filter === s}
                className={
                  pill + " aria-pressed:bg-[#204c39] aria-pressed:text-white"
                }
              >
                {statuses[s]} · {rows.filter((r) => r.status === s).length}
              </button>
            ))}
          </div>
          {!visible?.length && (
            <p className="text-stone-500">В этом разделе пока нет заявок.</p>
          )}
          {visible?.map((row) => (
            <button
              key={row.ticket}
              className="flex w-full items-center gap-3 border-t py-4 text-left"
              onClick={() => {
                setNotice("");
                select(row);
              }}
            >
              <span className="min-w-0 flex-1">
                <b>{row.name || "Без имени"}</b>
                <span className="mt-1 block text-xs text-stone-500">
                  {date(row.submitted_at)}
                </span>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </>
      )}
    </section>
  );
}
