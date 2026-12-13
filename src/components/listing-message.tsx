import { useState } from "react";
import { MessageSquare, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { startChat, type ChatTarget } from "@/lib/chat";
import { trackListingContact } from "@/lib/listing-events";
import { AuthModal } from "./auth-modal";

export function ListingMessage({ id, owner, title, onOpenChat }: {
  id: string;
  owner?: string | null;
  title: string;
  onOpenChat?: (target: ChatTarget) => void;
}) {
  const { user, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  if (user && user.id === owner) {
    return <p className="w-full rounded-xl bg-[#e6efe9] p-3 text-center text-sm text-[#1f4d36]">Ваше объявление</p>;
  }

  async function send() {
    if (sending || !text.trim() || !user || !onOpenChat) return;
    setSending(true);
    setError("");
    try {
      const target = await startChat(id, text);
      onOpenChat(target);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить сообщение.");
    } finally { setSending(false); }
  }

  return <>
    <button type="button" disabled={!ready || !onOpenChat || !owner}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d36] text-sm font-semibold text-white disabled:opacity-60"
      onClick={() => {
        setOpen(true);
        void trackListingContact(id);
      }}>
      <MessageSquare size={16}/>{owner ? "Написать" : "Автор недоступен"}
    </button>
    <AuthModal open={open && !user} onClose={() => setOpen(false)}/>
    {open && user && <div role="dialog" aria-modal="true" aria-label="Сообщение автору"
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/35 sm:items-center"
      onClick={() => !sending && setOpen(false)}>
      <form className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] text-stone-900 sm:rounded-2xl"
        onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); void send(); }}>
        <div className="flex items-center justify-between gap-3">
          <b className="truncate text-sm">{title}</b>
          <button type="button" disabled={sending} aria-label="Закрыть" onClick={() => setOpen(false)}><X size={20}/></button>
        </div>
        <textarea autoFocus aria-label="Сообщение" rows={4} maxLength={4000} disabled={sending}
          className="my-3 w-full resize-none rounded-xl border p-3 text-base"
          value={text} onChange={e => setText(e.target.value)} placeholder="Напишите автору объявления…"/>
        {error && <p role="alert" className="mb-2 text-sm text-red-700">{error}</p>}
        <button disabled={sending || !text.trim()} className="w-full rounded-xl bg-[#1f4d36] p-3 text-sm font-semibold text-white disabled:opacity-60">
          {sending ? "Отправляем…" : "Отправить"}
        </button>
      </form>
    </div>}
  </>;
}
