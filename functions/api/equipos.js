// Equipos Pokémon de cada participante. Viven en KV (clave "equipos").
// GET  -> si es privado solo lo ve quien tenga la clave del panel (X-Clave).
// POST (con clave) {cambios:{slug:[...]} , publico?:bool} -> guarda solo lo que cambió (no pisa a quien edite a la vez otro participante).
import { autorizado } from "./admin.js";
import { conCache, borrarCache } from "../../lib/cache.js";
const resp = (obj, status = 200, cache = "no-store") => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache } });
const vacio = () => ({ publico: false, act: "", equipos: {} });
const limpiarPk = o => {
  const id = Math.trunc(Number(o && o.id)); if (!(id >= 1 && id <= 20000)) return null;
  const n = { id, nv: Math.min(100, Math.max(1, Math.trunc(Number(o.nv)) || 1)) };
  const apodo = String(o.apodo || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 24); if (apodo) n.apodo = apodo;
  if (o.shiny) n.shiny = true; if (o.alfa) n.alfa = true; if (o.ko) n.ko = true;
  return n;
};

export async function onRequest({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  const leerKV = async () => (await env.BUZON.get("equipos", "json")) || vacio();
  if (request.method === "GET") {
    if (request.headers.get("X-Clave") && (await autorizado(request, env, { contar: false })) === true) return resp({ ok: true, ...(await leerKV()) });
    const pub = await conCache("equipos", 30, leerKV);
    if (pub.publico) return resp({ ok: true, ...pub }, 200, "public, max-age=20");
    return resp({ ok: false, privado: true }, 404);
  }
  if (request.method !== "POST") return resp({ ok: false }, 405);
  const aut = await autorizado(request, env);
  if (aut === "bloqueado") return resp({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (aut !== true) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  const b = await request.json().catch(() => ({}));
  const datos = await leerKV();
  const ahora = new Date().toISOString();
  for (const [slugCrudo, lista] of Object.entries(b.cambios || {}).slice(0, 300)) {
    const slug = String(slugCrudo).toLowerCase().replace(/[^a-z0-9_-]/g, ""); if (!slug) continue;
    // Acepta [..] (solo equipo, se conserva la PC) o {pk:[..], pc:[..]} (equipo de 6 + Pokémon en la PC)
    const limpia = v => (Array.isArray(v) ? v : []).map(limpiarPk).filter(Boolean);
    const ant = datos.equipos[slug] || {};
    const pk = limpia(Array.isArray(lista) ? lista : lista && lista.pk).slice(0, 6);
    const pc = (Array.isArray(lista) ? limpia(ant.pc) : limpia(lista && lista.pc)).slice(0, 1000);
    if (pk.length || pc.length) { datos.equipos[slug] = { pk, act: ahora }; if (pc.length) datos.equipos[slug].pc = pc;
      // Si este guardado viene de un envío de la comunidad: "Actualizado por un fan" (+ su usuario y red si los dejó). Si lo edita el admin, se quita.
      const f = !Array.isArray(lista) && lista && lista.fan;
      if (f && typeof f === "object") { const u = String(f.u || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60), red = String(f.red || "").trim().slice(0, 20); datos.equipos[slug].fan = u ? { u, red } : {}; }
    } else delete datos.equipos[slug];
  }
  if (typeof b.publico === "boolean") datos.publico = b.publico;
  datos.act = ahora;
  await env.BUZON.put("equipos", JSON.stringify(datos)); await borrarCache("equipos");
  return resp({ ok: true, ...datos });
}
