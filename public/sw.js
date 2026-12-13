self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Donely</title><body style="font:18px system-ui;margin:10%;color:#1f4d36;background:#f2f2ef"><h1>Donely</h1>Нет подключения к интернету.<p><a href="">Повторить</a></p>',
    {headers:{"Content-Type":"text/html; charset=utf-8"}})));
});
self.addEventListener("push", event => event.waitUntil(self.registration.showNotification("Donely", {
  body:"У вас новое уведомление", icon:"/icon-192.png", tag:"donely"
})));
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/?notifications=1"));
});
