/// <reference lib="webworker" />
const scope = self as unknown as ServiceWorkerGlobalScope;
const cacheName = "duoplay-shell-v1";
scope.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const page = await fetch("/", { cache: "reload" });
      if (!page.ok) throw Error("Offline shell unavailable");
      const html = await page.clone().text();
      const assets = Array.from(
        html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
        (m) => m[1],
      );
      await cache.addAll([
        ...new Set([...assets, "/assets/logo.svg", "/manifest.webmanifest"]),
      ]);
      await cache.put("/", page);
    })(),
  ),
);
scope.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const id of await caches.keys())
        if (id.startsWith("duoplay-shell-") && id !== cacheName)
          await caches.delete(id);
      await scope.clients.claim();
    })(),
  ),
);
scope.addEventListener("fetch", (e) => {
  const req = e.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== scope.location.origin) return;
  if (url.pathname === "/" && req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(
        async () => (await caches.match("/")) || Response.error(),
      ),
    );
  } else if (url.pathname.startsWith("/assets/")) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        const hit = await cache.match(req);
        if (hit) return hit;
        const response = await fetch(req);
        if (response.ok) await cache.put(req, response.clone()).catch(() => {});
        return response;
      })(),
    );
  }
});
scope.addEventListener("push", (e) => {
  const code = e.data?.text();
  if (code && /^[A-Z2-7]{8}$/.test(code))
    e.waitUntil(
      scope.registration.showNotification("DuoPlay", {
        body: "Your partner sent a message",
        tag: code,
        icon: "/icon-192.png",
        data: code,
      }),
    );
});
scope.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL("/#" + e.notification.data, scope.location.origin).href;
  e.waitUntil(
    (async () => {
      const tab = (await scope.clients.matchAll({ type: "window" })).find(
        (t) => t.url === url,
      );
      if (tab) await tab.focus();
      else await scope.clients.openWindow(url);
    })(),
  );
});
export {};
