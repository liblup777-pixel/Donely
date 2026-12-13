import { useEffect, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { invalidateFeed } from "@/lib/listing-feed";

export const statuses = {
  pending: "На проверке",
  approved: "Проверен",
  needs_info: "Нужны данные",
  rejected: "Отклонено",
};
export type Status = keyof typeof statuses;
type Request = { status: Status; reason: string; submitted_at: string | null };

export function Verified() {
  return (
    <BadgeCheck
      role="img"
      aria-label="Профиль проверен"
      className="inline size-[18px] shrink-0 fill-[#1f6646] text-white"
    />
  );
}

export function useVerification(userId: string | null) {
  const [record, setRecord] = useState<{
    owner: string;
    value: Request | null;
    failed: boolean;
  }>();
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  useEffect(() => {
    if (!userId || !supabase) return;
    let active = true;
    const client = supabase;
    const load = () => {
      client.rpc("my_verification").then(({ data, error }) => {
        if (active) setRecord({ owner: userId, value: data, failed: !!error });
      });
    };
    load();
    window.addEventListener("focus", load);
    window.addEventListener("storage", load);
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, 30000);
    return () => {
      active = false;
      window.removeEventListener("focus", load);
      window.removeEventListener("storage", load);
      window.clearInterval(timer);
    };
  }, [userId, tick]);
  return { record: record?.owner === userId ? record : undefined, refresh };
}

export function VerificationForm({
  state,
}: {
  state: ReturnType<typeof useVerification>;
}) {
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const request = state.record?.value;
  const status = request?.status;
  useEffect(() => {
    setSent(false);
    setError("");
  }, [status]);
  async function submit() {
    if (!supabase || saving) return;
    setSaving(true);
    setError("");
    try {
      const { error } = await supabase.rpc("submit_verification", {
        reply: reply.trim(),
      });
      if (error) {
        if (error.message.includes("profile_required"))
          setError("Укажите имя и сохраните профиль.");
        else if (error.message.includes("already_submitted")) state.refresh();
        else throw error;
      } else {
        setReply("");
        setSent(true);
        state.refresh();
      }
    } catch {
      setError("Не удалось отправить заявку. Попробуйте ещё раз.");
    } finally {
      setSaving(false);
    }
  }
  if (!state.record) return <p>Проверяем статус…</p>;
  if (state.record.failed)
    return (
      <button onClick={state.refresh} className="underline">
        Не удалось загрузить статус. Повторить
      </button>
    );
  if (status === "approved")
    return (
      <p className="mt-2 text-sm text-green-800">
        <Verified /> Профиль проверен
      </p>
    );
  if (status === "pending" || sent)
    return (
      <p className="mt-2 rounded-xl bg-[#e6efe9] p-3 text-sm text-[#1f4d36]">
        Заявка на проверке. Ответ появится здесь и в уведомлениях Donely.
      </p>
    );
  return (
    <div className="mt-3 space-y-3 text-sm">
      {status && (
        <div className="rounded-xl bg-amber-50 p-3">
          <b>{statuses[status]}</b>
          <p className="whitespace-pre-wrap break-words">{request.reason}</p>
        </div>
      )}
      <p className="text-xs text-stone-600">
        Для проверки администратор увидит ваши профили, фотографии, телефон,
        почту, объявления и отзывы. После подтверждения имя и галочка будут
        видны в объявлениях.
      </p>
      {status && (
        <label className="block">
          Ответ администратору
          <textarea
            className="mt-1 block w-full rounded-xl border p-3"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={1000}
            placeholder="Что вы уточнили или исправили?"
          />
          <span className="text-xs text-stone-500">
            Не отправляйте пароли, коды и данные документов.
          </span>
        </label>
      )}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button
        className="rounded-full bg-[#1f4d36] px-4 py-2 text-white disabled:opacity-50"
        onClick={submit}
        disabled={saving}
      >
        {saving
          ? "Отправляем…"
          : status
            ? "Отправить повторно"
            : "Запросить проверку"}
      </button>
    </div>
  );
}

export function useVerifiedAuthor(id?: string) {
  const [result, setResult] = useState<{ id: string; name: string | null }>();
  useEffect(() => {
    if (!supabase || !id) return;
    let active = true;
    supabase.rpc("verified_author", { listing: id }).then(({ data }) => {
      if (active) setResult({ id, name: data });
    });
    return () => {
      active = false;
    };
  }, [id]);
  return result?.id === id ? result?.name : null;
}

export function notifyVerificationChange() {
  invalidateFeed();
  try {
    localStorage.setItem("donely:verification", String(Date.now()));
  } catch {
    /* Storage is optional. */
  }
}
