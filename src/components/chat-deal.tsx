import { useLanguage } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Deal = { requested_by: string; completed_at: string | null };

export function ChatDeal({ room, user, updated }: { room: string; user: string; updated: string }) {
  const { t } = useLanguage();
  const [deal, setDeal] = useState<Deal | null>();
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from("chat_deals").select("requested_by,completed_at").eq("chat_id", room).maybeSingle()
      .then(({data,error}) => {
        if (!active) return;
        setFailed(!!error);
        if (!error) setDeal(data);
        setBusy(false);
      });
    return () => { active = false; };
  }, [room, updated, retry]);

  const mine = deal?.requested_by === user;
  async function submit() {
    if (!supabase || busy) return;
    if (!mine && !window.confirm(t("Сделка состоялась? После подтверждения обеими сторонами её категория и месяц появятся в обоих профилях. Отменить завершённую сделку нельзя."))) return;
    setBusy(true);
    const { error } = await supabase.rpc("confirm_chat_deal", {room, withdraw: mine});
    if (error) { setFailed(true); setBusy(false); }
    else setRetry(n => n + 1);
  }

  return <div className="flex flex-wrap items-center justify-between gap-2 bg-[#edf4ef] px-4 py-2 text-xs text-[#1f4d36]">
    {failed ? <button className="underline" onClick={() => setRetry(n => n + 1)}>Не удалось обновить статус сделки. Проверить снова</button> :
      deal === undefined ? "Проверяем статус сделки…" : deal?.completed_at ? "✓ Сделка завершена" : <>
        <span>{mine ? "Ждём подтверждения собеседника" : deal ? "Собеседник подтвердил сделку" : "Сделка состоялась?"}</span>
        <button disabled={busy} onClick={submit} className="rounded-full bg-white px-3 py-2 font-semibold">{mine ? "Отозвать" : "Подтвердить сделку"}</button>
      </>}
  </div>;
}
