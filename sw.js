/*
 * Service worker «Кухни».
 * Список файлов для предзагрузки подставляется на этапе сборки
 * скриптом scripts/build-sw.mjs.
 */
const CACHE = "kitchen-mxasub1z";
const PRECACHE = [
  "/recipe-tracker/",
  "/recipe-tracker/404.html",
  "/recipe-tracker/404/",
  "/recipe-tracker/_next/static/LDBYxnmONYfemAbsm6Ypk/_buildManifest.js",
  "/recipe-tracker/_next/static/LDBYxnmONYfemAbsm6Ypk/_ssgManifest.js",
  "/recipe-tracker/_next/static/chunks/106-6e0d04e11a6efdc0.js",
  "/recipe-tracker/_next/static/chunks/139.7a5a8e93a21948c1.js",
  "/recipe-tracker/_next/static/chunks/221-a0b427229ac213e3.js",
  "/recipe-tracker/_next/static/chunks/255-391c812d3c1b9aac.js",
  "/recipe-tracker/_next/static/chunks/278-ecf2a581b69ea7df.js",
  "/recipe-tracker/_next/static/chunks/289-89b9779f9c0ec9b8.js",
  "/recipe-tracker/_next/static/chunks/4bd1b696-c023c6e3521b1417.js",
  "/recipe-tracker/_next/static/chunks/646.f342b7cffc01feb0.js",
  "/recipe-tracker/_next/static/chunks/732-9a51813eb76675ad.js",
  "/recipe-tracker/_next/static/chunks/86-d52662aee576c878.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/dashboard/page-936ee7a84b99406c.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/diary/page-b595b635fa95c595.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/layout-1b80bd6810ebe560.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/products/page-1ccc43be936add7b.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/edit/page-6cf8a5a7ff9137b0.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/new/page-5bb75d4e9bccc8dd.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/page-bc6dab9268e6f593.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/view/page-4984b3c6f1182da6.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/settings/page-d6fb7f2b36616342.js",
  "/recipe-tracker/_next/static/chunks/app/_not-found/page-78b250346c65f951.js",
  "/recipe-tracker/_next/static/chunks/app/layout-f141280247910269.js",
  "/recipe-tracker/_next/static/chunks/app/onboarding/page-5b76da0938c8907c.js",
  "/recipe-tracker/_next/static/chunks/app/page-2fb2a331b99c139f.js",
  "/recipe-tracker/_next/static/chunks/framework-acd67e14855de5a2.js",
  "/recipe-tracker/_next/static/chunks/main-34f286f894decb31.js",
  "/recipe-tracker/_next/static/chunks/main-app-39fe34d6fd1523fc.js",
  "/recipe-tracker/_next/static/chunks/pages/_app-82835f42865034fa.js",
  "/recipe-tracker/_next/static/chunks/pages/_error-013f4188946cdd04.js",
  "/recipe-tracker/_next/static/chunks/polyfills-42372ed130431b0a.js",
  "/recipe-tracker/_next/static/chunks/webpack-3ec24f1cbda9b292.js",
  "/recipe-tracker/_next/static/css/b4379fda69986b07.css",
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
