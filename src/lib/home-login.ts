import { supabase } from "./supabase";
import type { Session } from "@supabase/supabase-js";

export const standalone = window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const hosted = import.meta.env.PROD && location.protocol === "https:";
const apple = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);

async function call(action: string, session?: Session) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    return await fetch("/api/home-login/" + action, {
      method:"POST", credentials:"same-origin", cache:"no-store", signal:controller.signal,
      headers: {
        "x-donely-app":"1",
        ...(session ? {authorization:"Bearer "+session.access_token, apikey:import.meta.env.VITE_SUPABASE_ANON_KEY} : {}),
      },
    });
  } finally { clearTimeout(timer); }
}

let pending: Promise<boolean> | undefined;
export function prepareHomeLogin(session: Session) {
  if (!hosted || standalone || !apple) return Promise.resolve(true);
  if (!pending) pending = call("prepare", session).then(r => r.status === 204)
    .catch(() => false).finally(() => { pending = undefined; });
  return pending;
}
export async function clearHomeLogin() {
  exchange = undefined;
  if (!hosted) return;
  await pending;
  await call("clear").catch(() => {});
}

// Share the exchange across React StrictMode mounts. Existing sessions always win.
let exchange: Promise<Session | null> | undefined;
export async function initialSession() {
  if (!supabase) return null;
  const client = supabase;
  const { data: { session } } = await client.auth.getSession();
  if (session || !standalone || !hosted) return session;
  if (!exchange) exchange = (async () => {
    const response = await call("redeem");
    if (response.status === 204) return null;
    if (response.status !== 200) throw new Error("install");
    const tokens = await response.json();
    const existing = (await client.auth.getSession()).data.session;
    if (existing) return existing;
    const result = await client.auth.setSession(tokens);
    if (result.error) throw result.error;
    return result.data.session;
  })().finally(() => { exchange = undefined; });
  return exchange;
}
