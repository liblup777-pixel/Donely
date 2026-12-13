import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const seen = new Set<string>();
let sent = 0;

function report(message: string, stack: string) {
  const key = `${message}|${stack.slice(0, 120)}`;
  if (seen.has(key) || sent >= 10) return;
  seen.add(key);
  sent += 1;

  // Console keeps local debugging possible even when the network is down.
  console.error("[donely]", message);

  if (!isSupabaseConfigured || !supabase) return;
  void supabase.from("client_errors").insert({
    message: message.slice(0, 500),
    stack: stack.slice(0, 4000),
    url: `${window.location.pathname}${window.location.search}`,
  });
}

/**
 * Lightweight error monitoring: catches uncaught errors and rejected promises
 * and stores a capped number per session for later review.
 */
export function installErrorMonitoring() {
  window.addEventListener("error", (event) => {
    report(
      event.message || String(event.error ?? "Unknown error"),
      event.error instanceof Error ? event.error.stack ?? "" : ""
    );
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    report(
      reason instanceof Error ? reason.message : String(reason),
      reason instanceof Error ? reason.stack ?? "" : ""
    );
  });
}
