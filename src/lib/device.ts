import { supabase } from "./supabase";
import { applicationServerKey } from "./push-key";

interface InstallPrompt extends Event { prompt(): Promise<void> }
export let install: InstallPrompt | null = null;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  install = event as InstallPrompt;
});
window.addEventListener("appinstalled", () => { install = null; });
export const supportsPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);

export async function subscribed() {
  if (!supportsPush || !supabase) return false;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return false;
  const { data } = await supabase.from("push_devices").select("endpoint").eq("endpoint",sub.endpoint).maybeSingle();
  return Boolean(data);
}

export async function unsubscribe() {
  if (!supportsPush) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await sub.unsubscribe();
  await supabase?.from("push_devices").delete().eq("endpoint",sub.endpoint);
}

export async function subscribe() {
  if (!supabase || await Notification.requestPermission() !== "granted") throw new Error();
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) throw new Error();
  await unsubscribe();
  const sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey});
  const { error } = await supabase.from("push_devices").insert({ endpoint: sub.endpoint });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
}
