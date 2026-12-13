import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

function worker(windows = []) {
  const events = {},
    shown = [],
    opened = [],
    messages = [];
  const storage = new Map();
  const origin = "https://donely.example";
  const cache = {
    put: (key, v) => storage.set(key, v),
    match: (key) => storage.get(key),
    delete: (key) => storage.delete(key),
  };
  const self = {
    location: { origin },
    addEventListener: (type, fn) => {
      events[type] = fn;
    },
    registration: {
      showNotification: (title, opts) => shown.push({ title, ...opts }),
    },
    clients: {
      matchAll: async () => windows,
      openWindow: async (url) => {
        opened.push(url);
        return null;
      },
    },
  };
  runInNewContext(
    readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"),
    {
      self,
      caches: { open: async () => cache },
      URL,
      MessageChannel,
      setTimeout,
      clearTimeout,
      Response,
    },
  );
  const fire = async (type, data) => {
    let task;
    events[type]({
      ...data,
      waitUntil: (p) => {
        task = p;
      },
    });
    await task;
  };
  return {
    opened,
    shown,
    messages,
    push: (data) => fire("push", { data: data && { json: () => data } }),
    click: (id) =>
      fire("notificationclick", { notification: { data: { id }, close() {} } }),
    ready: () =>
      fire("message", {
        data: { type: "DONELY_READY" },
        source: { postMessage: (v) => messages.push(v) },
      }),
  };
}
test("show preview, preserve distinct notifications and support legacy payloads", async () => {
  const w = worker();
  await w.push({ id: "one", title: "Anna", body: "Hello" });
  await w.push({ id: "two" });
  await w.push(null);
  assert.equal(w.shown[0].title, "Anna");
  assert.equal(w.shown[0].body, "Hello");
  assert.notEqual(w.shown[0].tag, w.shown[1].tag);
  assert.equal(w.shown[1].body, "У вас новое уведомление");
  assert.equal(w.shown[2].title, "Donely");
});
test("cold start uses inbox URL and standalone fallback only once", async () => {
  const w = worker([{ url: "https://donely.example/developer" }]);
  await w.click("two");
  assert.deepEqual(w.opened, ["https://donely.example/notifications"]);
  await w.ready();
  await w.ready();
  assert.equal(w.messages.length, 1);
  assert.equal(w.messages[0].id, "two");
});
test("warm start focuses running app without losing a draft", async () => {
  let focus = false,
    received;
  const w = worker([
    {
      url: "https://donely.example/cabinet",
      focus: async () => {
        focus = true;
      },
      postMessage: (v, ports) => {
        received = v;
        ports[0].postMessage("opened");
        ports[0].close();
      },
    },
  ]);
  await w.click("one");
  assert(focus);
  assert.equal(received.type, "DONELY_NOTIFICATIONS");
  assert.equal(received.id, "one");
  assert.equal(w.opened.length, 0);
});
test("an older app with no message handler navigates to the inbox", async () => {
  let url;
  const w = worker([
    {
      url: "https://donely.example/",
      focus: async () => {},
      postMessage() {},
      navigate: async (dest) => {
        url = dest;
        return { focus: async () => {} };
      },
    },
  ]);
  await w.click("old");
  assert.equal(url, "https://donely.example/notifications");
});
