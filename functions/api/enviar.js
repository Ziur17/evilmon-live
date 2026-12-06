// Buzón de la comunidad: recibe clips / sugerencias del formulario y los manda a un canal de Discord (webhook).
// El enlace del webhook va como secreto DISCORD_WEBHOOK en Cloudflare (nunca en el código).
const MAX = { url: 300, titulo: 120, nombre: 60, usuario: 60, red: 20, streamer: 40, comentario: 800 };
const limpiar = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch (e) { return resp({ ok: false, error: "Datos inválidos" }, 400); }
  if (d.web) return resp({ ok: true }); // trampa para bots: campo oculto relleno
  const tipo = d.tipo === "sugerencia" ? "sugerencia" : "momento";
  const c = {};
  for (const k of Object.keys(MAX)) c[k] = limpiar(d[k], MAX[k]);
  if (!c.nombre) return resp({ ok: false, error: "Pon tu nombre o usuario" }, 400);
  if (tipo === "momento") {
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url)) return resp({ ok: false, error: "Pega un enlace válido (https://...)" }, 400);
  } else if (!c.comentario) return resp({ ok: false, error: "Escribe tu sugerencia" }, 400);

  // máximo 1 envío por minuto por persona (IP)
  const ip = request.headers.get("CF-Connecting-IP") || "x";
  const clave = new Request("https://buzon.local/limite/" + encodeURIComponent(ip));
  const cache = caches.default;
  if (await cache.match(clave)) return resp({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);

  if (!env.DISCORD_WEBHOOK) return resp({ ok: false, error: "El buzón todavía no está activado. Vuelve pronto." }, 503);
  const campos = [];
  if (tipo === "momento") {
    campos.push({ name: "Enlace", value: c.url });
    if (c.titulo) campos.push({ name: "Qué pasa", value: c.titulo });
    if (c.streamer) campos.push({ name: "Streamer", value: c.streamer, inline: true });
    campos.push({ name: "¿Clip propio?", value: d.propio ? "Sí, lo hizo quien lo envía" : "No / no dijo", inline: true });
  }
  campos.push({ name: "Enviado por", value: `${c.nombre}${c.usuario ? ` · ${c.usuario}` : ""}${c.red ? ` (${c.red})` : ""}` });
  if (c.comentario) campos.push({ name: tipo === "sugerencia" ? "Sugerencia" : "Comentario", value: c.comentario });
  const r = await fetch(env.DISCORD_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "Buzón EvilMon Live",
      allowed_mentions: { parse: [] },
      embeds: [{ title: tipo === "momento" ? "🎬 Nuevo mejor momento" : "💡 Nueva sugerencia", color: tipo === "momento" ? 0xff2d3d : 0xffc83a, fields: campos, timestamp: new Date().toISOString() }],
    }),
  });
  if (!r.ok) return resp({ ok: false, error: "No se pudo enviar, intenta más tarde" }, 502);
  await cache.put(clave, new Response("1", { headers: { "Cache-Control": "max-age=60" } }));
  return resp({ ok: true });
}
