import { cargarParticipantes } from "../../lib/participantes.js";
// Buzón de la comunidad: guarda clips / sugerencias en Cloudflare KV (binding BUZON) para revisarlos en el panel privado (#admin).
const MAX = { url: 300, titulo: 120, streamer: 40, nombre: 60, usuario: 60, red: 20, comentario: 400, cat: 10 };
const limpiar = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export async function onRequestPost({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "El buzón todavía no está activado. Vuelve pronto." }, 503);
  let d;
  try { d = await request.json(); } catch (e) { return resp({ ok: false, error: "Datos inválidos" }, 400); }
  if (d.web) return resp({ ok: true }); // trampa para bots
  const tipo = d.tipo === "sugerencia" ? "sugerencia" : "momento";
  const c = {};
  for (const k of Object.keys(MAX)) c[k] = limpiar(d[k], MAX[k]);
  c.propio = !!d.propio;
  if (tipo === "momento") {
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url)) return resp({ ok: false, error: "Pega un enlace válido (https://...)" }, 400);
    if (!c.streamer) return resp({ ok: false, error: "Elige el streamer del clip" }, 400);
    if (c.propio && !c.nombre) return resp({ ok: false, error: "Pon tu nombre o usuario para darte créditos" }, 400);
    if (!c.propio) { c.nombre = ""; c.usuario = ""; c.red = ""; c.comentario = ""; }
  } else if (!c.comentario) return resp({ ok: false, error: "Escribe tu sugerencia" }, 400);
  if (tipo !== "sugerencia" || !["idea", "error", "otro"].includes(c.cat)) delete c.cat;

  if (c.usuario && !c.usuario.startsWith("@") && c.red !== "YouTube" && c.red !== "Otra") c.usuario = "@" + c.usuario.replace(/^@+/, "");
  if (c.streamer) {
    try {
      const lista = await cargarParticipantes(env, request.url);
      const s = c.streamer.toLowerCase();
      const ok = lista.some(p => p.slug === s);
      if (!ok) return resp({ ok: false, error: "Elige el streamer de la lista" }, 400);
      c.streamer = s;
    } catch (e) {}
  }
  const ip = request.headers.get("CF-Connecting-IP") || "x";
  const clave = new Request("https://buzon.local/limite/" + encodeURIComponent(ip));
  if (await caches.default.match(clave)) return resp({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);

  const id = (tipo === "momento" ? "env:" : "sug:") + new Date().toISOString() + "-" + Math.random().toString(36).slice(2, 7);
  const item = { tipo, ...c, fecha: new Date().toISOString(), hecha: false };
  await env.BUZON.put(id, JSON.stringify(item), { metadata: item });
  await caches.default.put(clave, new Response("1", { headers: { "Cache-Control": "max-age=60" } }));
  return resp({ ok: true });
}
