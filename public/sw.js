self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  if (
    event.request.mode !== "navigate" ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Donely</title><body style="font:18px system-ui;margin:10%;color:#1f4d36;background:#f2f2ef"><h1>Donely</h1>Нет подключения к интернету.<p><a href="">Повторить</a></p>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
const target = new URL("/notifications", self.location.origin).href;
const validId = (value) =>
  typeof value === "string" && /^[a-z0-9_-]{1,128}$/i.test(value)
    ? value
    : null;

self.addEventListener("push", (event) => {
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    /* Older subscriptions have no payload. */
  }
  const id = validId(payload?.id);
  const title =
    (typeof payload?.title === "string" && payload.title) || "Donely";
  const body =
    (typeof payload?.body === "string" && payload.body) ||
    "У вас новое уведомление";
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      tag: id ? "donely-" + id : "donely",
      data: { id },
    }),
  );
});

// A standalone launch can restore the manifest start URL instead of the click URL.
// Keep only a short-lived navigation intent, never message text or credentials.
async function remember(intent) {
  const cache = await caches.open("donely-navigation");
  await cache.put(target, new Response(JSON.stringify(intent)));
}
async function takeIntent() {
  const cache = await caches.open("donely-navigation");
  const saved = await cache.match(target);
  if (!saved) return null;
  await cache.delete(target);
  const intent = await saved.json();
  return Date.now() - intent.at < 60000 ? intent : null;
}
self.addEventListener("message", (event) => {
  if (event.data?.type !== "DONELY_READY") return;
  event.waitUntil(
    takeIntent()
      .then((intent) => {
        if (intent) event.source?.postMessage(intent);
      })
      .catch(() => {}),
  );
});

async function openInbox(id) {
  const intent = { type: "DONELY_NOTIFICATIONS", id, at: Date.now() };
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  const app = windows.find((c) => {
    const url = new URL(c.url);
    return (
      url.origin === self.location.origin &&
      url.pathname !== "/developer" &&
      c.frameType !== "nested"
    );
  });
  if (app) {
    try {
      await app.focus();
      const answered = await new Promise((resolve) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => {
          channel.port1.close();
          resolve(false);
        }, 900);
        channel.port1.onmessage = () => {
          clearTimeout(timer);
          channel.port1.close();
          resolve(true);
        };
        app.postMessage(intent, [channel.port2]);
      });
      if (answered) return;
    } catch {
      /* Closed or suspended app. */
    }
  }
  await remember(intent).catch(() => {});
  if (app) {
    try {
      const next = await app.navigate(target);
      if (next) {
        await next.focus();
        return;
      }
    } catch {
      /* Launch below. */
    }
  }
  const opened = await self.clients.openWindow(target);
  opened?.postMessage(intent);
}
self.addEventListener("notificationclick", (event) => {
  const id = validId(event.notification.data?.id);
  event.notification.close();
  event.waitUntil(openInbox(id));
});
