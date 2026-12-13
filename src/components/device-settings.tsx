import { useEffect, useState } from "react";
import { install, subscribe, subscribed, supportsPush, unsubscribe } from "@/lib/device";

export function DeviceSettings({ loggedIn }: { loggedIn: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState("");
  useEffect(() => {
    if (loggedIn) void subscribed().then(setEnabled).catch(() => {});
  }, [loggedIn]);

  return <section className="mt-4 rounded-2xl bg-white p-4 text-sm">
    <h2 className="font-bold">Donely на устройстве</h2>
    <div className="mt-3 flex flex-wrap gap-2">
      {!window.matchMedia("(display-mode: standalone)").matches &&
        <button className="rounded-xl bg-[#1f4d36] px-3 py-2 text-white" onClick={async () => {
          if (install) {
            try { await install.prompt(); return; } catch { /* use manual steps */ }
          }
          setHelp("На iPhone откройте Donely в Safari → Поделиться → На экран «Домой». На Android в меню Chrome выберите «Установить приложение».");
        }}>Установить Donely</button>}
      {loggedIn && <button className="rounded-xl border px-3 py-2" disabled={busy} onClick={async () => {
        if (!supportsPush) return setHelp("Откройте ссылку в браузере с поддержкой push. На iPhone запустите Donely с экрана «Домой».");
        setBusy(true);
        setHelp("");
        try {
          if (enabled) await unsubscribe(); else await subscribe();
          setEnabled(!enabled);
        } catch { setHelp("Не удалось изменить подписку. Проверьте разрешение на уведомления в браузере."); }
        finally { setBusy(false); }
      }}>{enabled ? "Отключить push" : "Включить push"}</button>}
    </div>
    {help && <p role="status" className="mt-2 text-xs">{help}</p>}
  </section>;
}
