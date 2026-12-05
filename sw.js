/*
 * Service worker «Кухни».
 * Список файлов для предзагрузки подставляется на этапе сборки
 * скриптом scripts/build-sw.mjs.
 */
const CACHE = "kitchen-mxatjeg0";
const PRECACHE = [
  "/recipe-tracker/",
  "/recipe-tracker/404.html",
  "/recipe-tracker/404/",
  "/recipe-tracker/_next/static/chunks/106-6e0d04e11a6efdc0.js",
  "/recipe-tracker/_next/static/chunks/139.7a5a8e93a21948c1.js",
  "/recipe-tracker/_next/static/chunks/221-22d64c46d7ed05a8.js",
  "/recipe-tracker/_next/static/chunks/255-391c812d3c1b9aac.js",
  "/recipe-tracker/_next/static/chunks/278-ecf2a581b69ea7df.js",
  "/recipe-tracker/_next/static/chunks/289-a422ba50164a24e0.js",
  "/recipe-tracker/_next/static/chunks/4bd1b696-c023c6e3521b1417.js",
  "/recipe-tracker/_next/static/chunks/646.f342b7cffc01feb0.js",
  "/recipe-tracker/_next/static/chunks/732-9a51813eb76675ad.js",
  "/recipe-tracker/_next/static/chunks/86-a76c97167d6c8dc5.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/dashboard/page-69c8100e70284751.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/diary/page-557837464b711361.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/layout-d7722d26eae5348c.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/products/page-4a09f2cb33c1ad8b.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/edit/page-6cf8a5a7ff9137b0.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/new/page-5bb75d4e9bccc8dd.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/page-0be67534d6be5d0e.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/view/page-39d0e8d82b8f3f6b.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/settings/page-c3909593bf43e037.js",
  "/recipe-tracker/_next/static/chunks/app/_not-found/page-78b250346c65f951.js",
  "/recipe-tracker/_next/static/chunks/app/layout-f141280247910269.js",
  "/recipe-tracker/_next/static/chunks/app/onboarding/page-f0bf9bb498f70ad5.js",
  "/recipe-tracker/_next/static/chunks/app/page-2fb2a331b99c139f.js",
  "/recipe-tracker/_next/static/chunks/framework-acd67e14855de5a2.js",
  "/recipe-tracker/_next/static/chunks/main-34f286f894decb31.js",
  "/recipe-tracker/_next/static/chunks/main-app-39fe34d6fd1523fc.js",
  "/recipe-tracker/_next/static/chunks/pages/_app-82835f42865034fa.js",
  "/recipe-tracker/_next/static/chunks/pages/_error-013f4188946cdd04.js",
  "/recipe-tracker/_next/static/chunks/polyfills-42372ed130431b0a.js",
  "/recipe-tracker/_next/static/chunks/webpack-3ec24f1cbda9b292.js",
  "/recipe-tracker/_next/static/css/1504e1f2819b8e8d.css",
  "/recipe-tracker/_next/static/vJrvW1CJXrxlwAzhwnlUR/_buildManifest.js",
  "/recipe-tracker/_next/static/vJrvW1CJXrxlwAzhwnlUR/_ssgManifest.js",
  "/recipe-tracker/dashboard/",
  "/recipe-tracker/dashboard/index.txt",
  "/recipe-tracker/diary/",
  "/recipe-tracker/diary/index.txt",
  "/recipe-tracker/favicon.ico",
  "/recipe-tracker/file.svg",
  "/recipe-tracker/globe.svg",
  "/recipe-tracker/icons/apple-touch-icon.png",
  "/recipe-tracker/icons/icon-192.png",
  "/recipe-tracker/icons/icon-512.png",
  "/recipe-tracker/icons/icon-maskable-512.png",
  "/recipe-tracker/index.txt",
  "/recipe-tracker/manifest.webmanifest",
  "/recipe-tracker/next.svg",
  "/recipe-tracker/onboarding/",
  "/recipe-tracker/onboarding/index.txt",
  "/recipe-tracker/products/",
  "/recipe-tracker/products/index.txt",
  "/recipe-tracker/recipes/",
  "/recipe-tracker/recipes/edit/",
  "/recipe-tracker/recipes/edit/index.txt",
  "/recipe-tracker/recipes/index.txt",
  "/recipe-tracker/recipes/new/",
  "/recipe-tracker/recipes/new/index.txt",
  "/recipe-tracker/recipes/view/",
  "/recipe-tracker/recipes/view/index.txt",
  "/recipe-tracker/robots.txt",
  "/recipe-tracker/settings/",
  "/recipe-tracker/settings/index.txt",
  "/recipe-tracker/vercel.svg",
  "/recipe-tracker/window.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith("kitchen-") && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Внешние запросы (Open Food Facts, YouTube) не кэшируем агрессивно.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match(request, { ignoreSearch: true })) ||
            (await cache.match("./dashboard/", { ignoreSearch: true })) ||
            (await cache.match("./", { ignoreSearch: true })) ||
            Response.error()
          );
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
