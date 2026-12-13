"use client";

import { useState } from "react";
import { Flag, X } from "lucide-react";

import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const reasons = [
  "Мошенничество или обман",
  "Запрещённый товар или услуга",
  "Спам или дубликат",
  "Чужое фото или текст",
  "Другое",
];

export function ReportButton({ listingId }: { listingId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const [failed, setFailed] = useState(false);
  const send = async (reason: string) => {
    if (sending) return;
    setSending(true);
    setFailed(false);
    try {
      if (!supabase) throw new Error();
      const { error } = await supabase.from("reports").insert({
        listing_id: listingId, reporter_id: user?.id ?? null, reason,
      });
      if (error) throw error;
      setSent(true);
    } catch { setFailed(true); }
    finally { setSending(false); }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true); setFailed(false);
          setSent(false);
        }}
        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#8a877f] underline-offset-4 hover:text-[#b42318] hover:underline"
      >
        <Flag className="h-3 w-3" />
        Пожаловаться
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/35 md:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl bg-white p-4 md:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <b className="text-[14px]">Жалоба на объявление</b>
                <p className="mt-0.5 text-[11.5px] text-[#77746d]">
                  {sent
                    ? "Спасибо, мы проверим объявление."
                    : "Что не так с этим объявлением?"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Закрыть"
                className="text-[#8a877f]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {failed && <p role="alert" className="text-xs text-red-700">Не удалось отправить жалобу. Попробуйте ещё раз.</p>}
            {!sent && (
              <div className="mt-3 space-y-1.5">
                {reasons.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    disabled={sending}
                    onClick={() => void send(reason)}
                    className="flex w-full items-center gap-2 rounded-xl border border-[#e6e4df] bg-white px-3 py-2.5 text-left text-[12.5px] font-medium text-[#3f3d38] hover:border-[#b42318]/40 disabled:opacity-60"
                  >
                    <Flag className="h-3.5 w-3.5 text-[#b42318]" />
                    {reason}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
