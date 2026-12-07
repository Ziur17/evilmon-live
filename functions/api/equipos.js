// Equipos Pokémon de cada participante. Viven en KV (clave "equipos").
// GET  -> si es privado solo lo ve quien tenga la clave del panel (X-Clave).
// POST (con clave) {cambios:{slug:[...]} , publico?:bool} -> guarda solo lo que cambió (no pisa a quien edite a la vez otro participante).
import { autorizado } from "./admin.js";
const resp = (obj, status = 200, cache = "no-store") => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache } });
const vacio = () => ({ publico: false, act: "", equipos: {} });
const limpiarPk = o => {
  const id = Math.trunc(Number(o && o.id)); if (!(id >= 1 && id <= 20000)) return null;
  const n = { id, nv: Math.min(100, Math.max(1, Math.trunc(Number(o.nv)) || 1)) };
  const apodo = String(o.apodo || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 24); if (apodo) n.apodo = apodo;
  if (o.shiny) n.shiny = true; if (o.ko) n.ko = true;
  return n;
};

export async function onRequest({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  const datos = (await env.BUZON.get("equipos", "json")) || vacio();
  if (request.method === "GET") {
    if (datos.publico) return resp({ ok: true, ...datos }, 200, "public, max-age=20");
    if (await autorizado(request, env)) return resp({ ok: true, ...datos });
    return resp({ ok: false, privado: true }, 404);
  }
  if (request.method !== "POST") return resp({ ok: false }, 405);
  if (!(await autorizado(request, env))) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  const b = await request.json().catch(() => ({}));
  const ahora = new Date().toISOString();
  for (const [slugCrudo, lista] of Object.entries(b.cambios || {}).slice(0, 300)) {
    const slug = String(slugCrudo).toLowerCase().replace(/[^a-z0-9_-]/g, ""); if (!slug) continue;
    const pk = (Array.isArray(lista) ? lista : []).map(limpiarPk).filter(Boolean).slice(0, 6);
    if (pk.length) datos.equipos[slug] = { pk, act: ahora }; else delete datos.equipos[slug];
  }
  if (typeof b.publico === "boolean") datos.publico = b.publico;
  datos.act = ahora;
  await env.BUZON.put("equipos", JSON.stringify(datos));
  return resp({ ok: true, ...datos });
}
