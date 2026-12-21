// 3iM app service worker: shows a notification a bot sent, keeps the red number on the app's home screen icon, and
// opens the right screen when a notification is tapped. It caches no pages and holds no data beyond that one number.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// THE ICON'S RED NUMBER (Zach, Dec 21). The app sets the exact unread count whenever it's open; with the app closed,
// each notification that arrives adds one, so the icon still shows something new is waiting.
const BADGE = "badge-v1";
async function badgeGet() { try { const r = await (await caches.open(BADGE)).match("n"); return r ? Number(await r.text()) || 0 : 0; } catch { return 0; } }
// The open app sets the icon's number itself and only tells the worker what it is; the worker sets the icon only when
// a notification arrives with the app closed. (Setting it from here on every check crashed some browsers, Dec 21.)
async function badgeSet(n, icon) {
  n = Math.max(0, Math.round(n) || 0);
  try { await (await caches.open(BADGE)).put("n", new Response(String(n))); } catch {}
  if (icon && "setAppBadge" in self.navigator) try { if (n) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge(); } catch {}
}
self.addEventListener("message", (e) => { if (e.data && "badge" in e.data) e.waitUntil(badgeSet(e.data.badge, false)); });

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { title: "3iM", body: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of open) c.postMessage({ pushed: true }); // an open app checks right away and shows its own banner
    if (!open.some((c) => c.visibilityState === "visible")) await badgeSet(typeof d.badge === "number" ? d.badge : (await badgeGet()) + 1, true);
    await self.registration.showNotification(d.title || "3iM", { body: d.body || "", icon: "app-icon-180.png", data: { hash: d.hash || "" } });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { c.postMessage({ open: hash }); return c.focus(); }
    return self.clients.openWindow("./" + hash);
  }));
});
