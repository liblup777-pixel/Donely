import { supabase } from "./supabase";
import { applicationServerKey } from "./push-key";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}
export let install: InstallPrompt | null = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  install = event as InstallPrompt;
});
window.addEventListener("appinstalled", () => {
  install = null;
});
export const supportsPush =
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
if ("serviceWorker" in navigator)
  void navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .catch(() => undefined);

function keys(sub: PushSubscription) {
  const { p256dh, auth } = sub.toJSON().keys ?? {};
  if (!p256dh || !auth) throw new Error("push_keys");
  return {
    p256dh: p256dh.replace(/=+$/, ""),
    auth_secret: auth.replace(/=+$/, ""),
  };
}

// A null return means no subscription belonging to the signed-in user.
export async function syncPush(previews?: boolean): Promise<boolean | null> {
  if (!supportsPush || !supabase || Notification.permission !== "granted")
    return null;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return null;
  const { p256dh, auth_secret } = keys(sub);
  const { data, error } = await supabase.rpc("sync_push_device", {
    device: sub.endpoint,
    dh: p256dh,
    secret: auth_secret,
    show_preview: previews ?? null,
  });
  if (error) throw error;
  return data;
}

export async function unsubscribe() {
  if (!supportsPush) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await sub.unsubscribe();
  await supabase?.from("push_devices").delete().eq("endpoint", sub.endpoint);
}

export async function subscribe(previews: boolean) {
  if (!supabase || (await Notification.requestPermission()) !== "granted")
    throw new Error();
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg?.active) throw new Error("push_not_ready");
  await unsubscribe();
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });
  try {
    const { error } = await supabase
      .from("push_devices")
      .insert({ endpoint: sub.endpoint, ...keys(sub), previews });
    if (error) throw error;
  } catch (error) {
    await sub.unsubscribe();
    throw error;
  }
}
