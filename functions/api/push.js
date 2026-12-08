// Avisos push para el admin: guardar/quitar dispositivos y enviar una prueba. Requiere la clave de admin.
import { autorizado } from "./admin.js";
import { vapid, leerSubs, guardarSubs, avisarAdmin } from "../../lib/push.js";
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
export async function onRequest({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "Falta BUZON" }, 503);
  const aut = await autorizado(request, env);
  if (aut === "bloqueado") return resp({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (aut !== true) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  if (request.method === "GET") { const v = await vapid(env), subs = await leerSubs(env); return resp({ ok: true, pub: v.pub, subs: subs.map(s => ({ endpoint: s.endpoint, nombre: s.nombre, tipos: s.tipos, fecha: s.fecha })) }); }
  const b = await request.json().catch(() => ({}));
  let subs = await leerSubs(env);
  if (b.accion === "suscribir") {
    const s = b.sub || {};
    if (!/^https:\/\//.test(s.endpoint || "") || !s.keys || !s.keys.p256dh || !s.keys.auth) return resp({ ok: false, error: "Suscripción inválida" }, 400);
    const tipos = { clip: true, sugerencia: true, equipo: true, ...(b.tipos || {}) };
    subs = subs.filter(x => x.endpoint !== s.endpoint);
    subs.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, tipos, nombre: String(b.nombre || "Dispositivo").slice(0, 60), fecha: new Date().toISOString() });
    await guardarSubs(env, subs); return resp({ ok: true });
  }
  if (b.accion === "tipos") { const s = subs.find(x => x.endpoint === b.endpoint); if (s) { s.tipos = { ...s.tipos, ...(b.tipos || {}) }; await guardarSubs(env, subs); } return resp({ ok: !!s }); }
  if (b.accion === "quitar") { await guardarSubs(env, subs.filter(x => x.endpoint !== b.endpoint)); return resp({ ok: true }); }
  if (b.accion === "prueba") { const r = await avisarAdmin(env, "prueba", { titulo: "🔔 Prueba de avisos", cuerpo: "¡Funciona! Así te van a llegar los envíos de la gente.", url: "/#admin", tag: "prueba" }); return resp({ ok: true, ...r }); }
  return resp({ ok: false, error: "Acción desconocida" }, 400);
}
