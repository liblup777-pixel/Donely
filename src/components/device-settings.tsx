import { prepareHomeLogin, standalone } from "@/lib/home-login";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import {
  install,
  subscribe,
  syncPush,
  supportsPush,
  unsubscribe,
} from "@/lib/device";

export function DeviceSettings({ loggedIn }: { loggedIn: boolean }) {
  const { session } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [previews, setPreviews] = useState(true);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState("");
  useEffect(() => {
    let active = true;
    setChecking(loggedIn);
    setEnabled(false);
    setPreviews(true);
    if (loggedIn)
      void syncPush()
        .then((value) => {
          if (active) {
            setEnabled(value !== null);
            setPreviews(value !== false);
          }
        })
        .catch(() => {
          if (active) setHelp("Не удалось проверить настройки push.");
        })
        .finally(() => {
          if (active) setChecking(false);
        });
    return () => {
      active = false;
    };
  }, [loggedIn, session?.user.id]);

  return (
    <section className="mt-4 rounded-2xl bg-white p-4 text-sm">
      <h2 className="font-bold">Donely на устройстве</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {!standalone && (
          <button
            className="rounded-xl bg-[#1f4d36] px-3 py-2 text-white"
            onClick={async () => {
              if (install) {
                try {
                  await install.prompt();
                  return;
                } catch {
                  /* use manual steps */
                }
              }
              if (session) {
                setHelp("Подготавливаем вход…");
                if (!(await prepareHomeLogin(session)))
                  return setHelp(
                    "Не удалось подготовить вход. Проверьте соединение и повторите.",
                  );
              }
              setHelp(
                "На iPhone в Safari выберите «Поделиться» → «На экран Домой». На Android откройте меню Chrome → «Установить приложение». " +
                  (session
                    ? "Откройте значок в течение 15 минут."
                    : "Для переноса аккаунта сначала войдите в Donely."),
              );
            }}
          >
            Установить Donely
          </button>
        )}
        {loggedIn && (
          <button
            className="rounded-xl border px-3 py-2"
            disabled={busy || checking}
            onClick={async () => {
              if (!supportsPush)
                return setHelp(
                  "Откройте ссылку в браузере с поддержкой push. На iPhone запустите Donely с экрана «Домой».",
                );
              setBusy(true);
              setHelp("");
              try {
                if (enabled) await unsubscribe();
                else await subscribe(previews);
                setEnabled(!enabled);
              } catch {
                setHelp(
                  "Не удалось изменить подписку. Проверьте разрешение на уведомления в браузере.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {checking
              ? "Проверяем push…"
              : enabled
                ? "Отключить push"
                : "Включить push"}
          </button>
        )}
      </div>
      {loggedIn && supportsPush && (
        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-[#1f4d36]"
            checked={previews}
            disabled={busy || checking}
            onChange={async (event) => {
              const next = event.target.checked;
              setHelp("");
              if (!enabled) {
                setPreviews(next);
                return;
              }
              setBusy(true);
              try {
                if ((await syncPush(next)) !== next) throw new Error();
                setPreviews(next);
              } catch {
                setHelp(
                  "Не удалось изменить вид уведомлений. Попробуйте ещё раз.",
                );
              } finally {
                setBusy(false);
              }
            }}
          />
          <span>
            Показывать имя и текст в push
            <span className="mt-1 block text-xs text-stone-500">
              Первые строки могут быть видны на заблокированном экране этого
              устройства.
            </span>
          </span>
        </label>
      )}
      {help && (
        <p role="status" className="mt-2 text-xs">
          {help}
        </p>
      )}
    </section>
  );
}
