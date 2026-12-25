// Generated into public/sw.js by tools/build.mjs. Keeps the app itself available offline.
// Contacts are never cached here: they live in the phone's own IndexedDB.
const CACHE = "wish-kawan-1bce0292df8f";
const FILES = ["./","app.js","apple-touch-icon.png","core/celebrations.js","core/dates.js","core/ics.js","core/moments.js","core/phone.js","core/state.js","core/store.js","core/templates.js","core/types.js","icon-192.png","icon-512.png","index.html","logic.js","manifest.webmanifest","style.css","vcard.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("wish-kawan-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
