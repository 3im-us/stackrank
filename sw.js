// 3iM app service worker: shows a notification a bot sent, and opens the right screen when it is tapped.
// It caches nothing and holds no data; the page always loads fresh from the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { title: "3iM", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "3iM", { body: d.body || "", icon: "app-icon-180.png", data: { hash: d.hash || "" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { c.postMessage({ open: hash }); return c.focus(); }
    return self.clients.openWindow("./" + hash);
  }));
});
