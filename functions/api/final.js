// Fase final (Battle Royale, torneo final y campeón). Se guarda en KV "final".
// GET  -> público: solo si está visible. Con la clave de admin: todo + admin:true (aunque esté oculto).
// POST -> guarda todo (solo admin).
// Archivo independiente: si hay que quitar la Fase final, se borra este archivo y el bloque "FASE FINAL" de index.html.
import { autorizado } from "./admin.js";
import { conCache, borrarCache } from "../../lib/cache.js";

const resp = (obj, status = 200, cache = "no-store") => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache } });
const leer = async env => (env.BUZON ? await env.BUZON.get("final", "json") : null) || { visible: false };

export async function onRequestGet({ request, env }) {
  if (request.headers.get("X-Clave")) {
    const ok = await autorizado(request, env, { contar: false });
    if (ok === true) return resp({ ...(await leer(env)), admin: true });
  }
  const d = await conCache("final", 15, () => leer(env));
  if (!d.visible) return resp({ visible: false }, 200, "public, max-age=15");
  return resp(d, 200, "public, max-age=10");
}

export async function onRequestPost({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "Falta el almacenamiento (BUZON)" }, 503);
  const ok = await autorizado(request, env);
  if (ok === "bloqueado") return resp({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (ok !== true) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  const txt = await request.text();
  if (txt.length > 300000) return resp({ ok: false, error: "Demasiados datos" }, 413);
  let d; try { d = JSON.parse(txt); } catch (e) { return resp({ ok: false, error: "Datos inválidos" }, 400); }
  if (!d || typeof d !== "object" || Array.isArray(d)) return resp({ ok: false, error: "Datos inválidos" }, 400);
  delete d.admin;
  d.actualizado = new Date().toISOString();
  await env.BUZON.put("final", JSON.stringify(d));
  await borrarCache("final");
  return resp({ ok: true, ...d, admin: true });
}
