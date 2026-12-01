// Service worker minimal : permet l'installation de l'app (PWA) et un
// accès de base hors-ligne. Ne prend en charge que les requêtes de même
// origine — les polices Google Fonts etc. passent directement au réseau.
// Incrémenter à CHAQUE déploiement qui modifie le shell (ci-dessous) ou le SW
// lui-même : le changement de nom déclenche la purge des anciens caches dans
// `activate` et force le re-téléchargement de la coquille.
const CACHE = "kyzenday-shell-v3";
const SHELL = ["/", "/manifest.webmanifest", "/favicon.svg", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return; // ne touche pas aux requêtes cross-origin (Google Fonts, etc.)
  }

  // Navigation (chargement de page) : réseau d'abord, secours = shell en cache
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/")),
    );
    return;
  }

  // Assets buildés par Vite (fingerprintés, donc immuables) : cache d'abord
  if (request.url.includes("/assets/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return res;
          }),
      ),
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) return existing.navigate(url).then((client) => client?.focus());
    return clients.openWindow(url);
  }));
});
