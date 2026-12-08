// Avisos push para cualquier visitante: elegir de qué streamers quiere aviso cuando entren en vivo (y anuncios).
import { vapid, endpointValido } from "../../lib/push.js";
import { guardarFan, quitarFan } from "../../lib/fans.js";
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
export async function onRequestGet({ env }) { if (!env.BUZON) return resp({ ok: false }, 503); return resp({ ok: true, pub: (await vapid(env)).pub }); }
export async function onRequestPost({ request, env }) {
  if (!env.STATS) return resp({ ok: false, error: "Avisos no disponibles" }, 503);
  const b = await request.json().catch(() => ({}));
  const ip = request.headers.get("CF-Connecting-IP") || "x", lim = new Request("https://avisos.local/lim/" + encodeURIComponent(ip));
  const n = Number(await (await caches.default.match(lim))?.text?.() || 0); if (n > 30) return resp({ ok: false, error: "Demasiados cambios, espera un rato" }, 429);
  await caches.default.put(lim, new Response(String(n + 1), { headers: { "Cache-Control": "max-age=600" } }));
  const s = b.sub || {};
  if (!endpointValido(s.endpoint || b.endpoint)) return resp({ ok: false, error: "Navegador no compatible" }, 400);
  if (b.accion === "quitar") { await quitarFan(env, s.endpoint || b.endpoint); return resp({ ok: true }); }
  if (!s.keys || !s.keys.p256dh || !s.keys.auth) return resp({ ok: false, error: "Suscripción inválida" }, 400);
  await guardarFan(env, s, b.canales === "*" ? "*" : (Array.isArray(b.canales) ? b.canales : []), !!b.anuncios);
  return resp({ ok: true });
}
