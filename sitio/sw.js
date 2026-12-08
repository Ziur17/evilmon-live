// Service worker de EvilMon Live: solo para los avisos push del admin (no guarda nada en caché).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { titulo: "EvilMon Live", cuerpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "EvilMon Live", { body: d.cuerpo || "", icon: d.icono || "/icono_app.png", badge: "/icono_app.png", tag: d.tag || undefined, renotify: true, data: { url: d.url || "/#admin" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || "/#admin";
  e.waitUntil((async () => { const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of cs) { if (new URL(c.url).origin === self.location.origin) { await c.focus(); try { await c.navigate(url); } catch (_) {} return; } }
    await self.clients.openWindow(url); })());
});
