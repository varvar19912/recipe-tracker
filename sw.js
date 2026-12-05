/*
 * Service worker «Кухни».
 * Список файлов для предзагрузки подставляется на этапе сборки
 * скриптом scripts/build-sw.mjs.
 */
const CACHE = "kitchen-mxau15h4";
const PRECACHE = [
  "/recipe-tracker/",
  "/recipe-tracker/404.html",
  "/recipe-tracker/404/",
  "/recipe-tracker/_next/static/DnIw6o3JQfUbs2TM3QQdw/_buildManifest.js",
  "/recipe-tracker/_next/static/DnIw6o3JQfUbs2TM3QQdw/_ssgManifest.js",
  "/recipe-tracker/_next/static/chunks/106-6e0d04e11a6efdc0.js",
  "/recipe-tracker/_next/static/chunks/221-d5428ea822e7954f.js",
  "/recipe-tracker/_next/static/chunks/255-391c812d3c1b9aac.js",
  "/recipe-tracker/_next/static/chunks/278-ecf2a581b69ea7df.js",
  "/recipe-tracker/_next/static/chunks/289-a422ba50164a24e0.js",
  "/recipe-tracker/_next/static/chunks/4bd1b696-c023c6e3521b1417.js",
  "/recipe-tracker/_next/static/chunks/520.68a746be910c3a29.js",
  "/recipe-tracker/_next/static/chunks/646.f342b7cffc01feb0.js",
  "/recipe-tracker/_next/static/chunks/732-9a51813eb76675ad.js",
  "/recipe-tracker/_next/static/chunks/86-a76c97167d6c8dc5.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/dashboard/page-b32b5e9c2585c294.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/diary/page-1adfd7b9079936ad.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/layout-f41c3e28fa16433c.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/products/page-4a09f2cb33c1ad8b.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/progress/page-86bf16c9059c6215.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/edit/page-6cf8a5a7ff9137b0.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/new/page-5bb75d4e9bccc8dd.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/page-0be67534d6be5d0e.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/recipes/view/page-f44db842f39f06af.js",
  "/recipe-tracker/_next/static/chunks/app/(app)/settings/page-2ea8267361e6323b.js",
  "/recipe-tracker/_next/static/chunks/app/_not-found/page-78b250346c65f951.js",
  "/recipe-tracker/_next/static/chunks/app/layout-f141280247910269.js",
  "/recipe-tracker/_next/static/chunks/app/onboarding/page-f0bf9bb498f70ad5.js",
  "/recipe-tracker/_next/static/chunks/app/page-1c5f219e8e98bf0e.js",
  "/recipe-tracker/_next/static/chunks/framework-acd67e14855de5a2.js",
  "/recipe-tracker/_next/static/chunks/main-app-39fe34d6fd1523fc.js",
  "/recipe-tracker/_next/static/chunks/main-caf784f2c5a4fc0a.js",
  "/recipe-tracker/_next/static/chunks/pages/_app-55904a1f8da5639a.js",
  "/recipe-tracker/_next/static/chunks/pages/_error-013f4188946cdd04.js",
  "/recipe-tracker/_next/static/chunks/polyfills-42372ed130431b0a.js",
  "/recipe-tracker/_next/static/chunks/webpack-ed1d49e1b381279b.js",
  "/recipe-tracker/_next/static/css/229ae72143baddfe.css",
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
  "/recipe-tracker/progress/",
  "/recipe-tracker/progress/index.txt",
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
