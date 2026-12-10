import { cargarParticipantes } from "../../lib/participantes.js";
import { eqlogRegistrar } from "../../lib/eqlog.js";
import { avisarAdmin } from "../../lib/push.js";
import { buzonGuardar } from "../../lib/buzon.js";
import { respRegistrar } from "../../lib/respuestas.js";
import { endpointValido } from "../../lib/push.js";
// Buzón de la comunidad: guarda clips / sugerencias en Cloudflare KV (binding BUZON) para revisarlos en el panel privado (#admin).
const MAX = { url: 300, titulo: 200, autorPub: 60, personaje: 60, streamer: 40, nombre: 60, usuario: 60, red: 20, comentario: 400, cat: 10, autorClip: 60 };
const limpiar = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.BUZON) return resp({ ok: false, error: "El buzón todavía no está activado. Vuelve pronto." }, 503);
  let d;
  try { d = await request.json(); } catch (e) { return resp({ ok: false, error: "Datos inválidos" }, 400); }
  if (d.web) return resp({ ok: true }); // trampa para bots
  // "No soy un robot" (Cloudflare Turnstile). Solo se exige cuando el secreto TURNSTILE_SECRET está configurado.
  if (env.TURNSTILE_SECRET) {
    let ok = false;
    try {
      const f = new FormData(); f.append("secret", env.TURNSTILE_SECRET); f.append("response", String(d.ts || "")); f.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
      const v = await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f })).json();
      ok = !!v.success;
    } catch (e) { ok = false; }
    if (!ok) return resp({ ok: false, error: "Confirma que no eres un robot e inténtalo otra vez" }, 400);
  }
  const tipo = d.tipo === "sugerencia" ? "sugerencia" : d.tipo === "equipo" ? "equipo" : d.tipo === "publicacion" ? "publicacion" : d.tipo === "roleador" ? "roleador" : "momento";
  const c = {};
  for (const k of Object.keys(MAX)) c[k] = limpiar(d[k], k === "titulo" && tipo === "publicacion" ? 1000 : MAX[k]);
  c.propio = !!d.propio;
  if (tipo === "momento") {
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url)) return resp({ ok: false, error: "Pega un enlace válido (https://...)" }, 400);
    if (!c.streamer) return resp({ ok: false, error: "Elige el streamer del clip" }, 400);
    if (c.propio && !c.nombre) return resp({ ok: false, error: "Pon tu nombre o usuario para darte créditos" }, 400);
    if (!c.propio) { c.nombre = ""; c.usuario = ""; c.red = ""; c.comentario = ""; }
  } else if (tipo === "equipo") {
    if (!c.streamer) return resp({ ok: false, error: "Elige el streamer" }, 400);
    if (c.url && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url)) return resp({ ok: false, error: "El enlace de la prueba no es válido" }, 400);
    c.pk = (Array.isArray(d.pk) ? d.pk : []).map(o => {
      const id = Math.trunc(Number(o && o.id)); if (!(id >= 1 && id <= 20000)) return null;
      const n = { id, nv: Math.min(100, Math.max(1, Math.trunc(Number(o.nv)) || 1)) };
      const apodo = limpiar(o.apodo, 24); if (apodo) n.apodo = apodo; if (o.shiny) n.shiny = true; if (o.alfa) n.alfa = true; if (o.ko) n.ko = true;
      const og = Math.trunc(Number(o.o)); if (og >= 1 && og <= 20000 && og !== id) n.o = og; // era otro Pokémon del equipo publicado (evolucionó o lo cambiaron)
      return n;
    }).filter(Boolean).slice(0, 1006);
    if (!c.pk.length) return resp({ ok: false, error: "Agrega al menos un Pokémon" }, 400);
    // nEq: cuántos de la lista son el equipo (el resto es la PC). Solo se guarda si el equipo tiene menos de 6 y hay PC.
    { const ne = Math.trunc(Number(d.nEq)); if (ne >= 0 && ne < Math.min(6, c.pk.length)) c.nEq = ne; }
    c.titulo = ""; c.propio = false;
    // Captura opcional del stream (se guarda aparte y se borra al borrar el envío)
    const m = String(d.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      const bin = Uint8Array.from(atob(m[2]), ch => ch.charCodeAt(0));
      if (bin.length > 1500000) return resp({ ok: false, error: "La captura pesa mucho" }, 400);
      const k = "eqp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } });
      c.img = "/api/carta/" + k;
    }
  } else if (tipo === "roleador") {
    // Canal de un roleador que encontró un fan: debe ser un enlace (o nombre) de canal de Kick
    const m = String(c.url || "").trim().match(/^(?:https?:\/\/)?(?:www\.)?kick\.com\/([\w-]{2,40})\/?$/i) || String(c.url || "").trim().match(/^@?([\w-]{2,40})$/);
    if (!m) return resp({ ok: false, error: "Pega el enlace del canal de Kick (kick.com/nombre)" }, 400);
    c.canal = m[1].toLowerCase(); c.url = "https://kick.com/" + c.canal; c.propio = false;
  } else if (tipo === "publicacion") {
    // Publicación (fan art, meme…): una imagen subida o las fotos del tuit (solo de pbs.twimg.com). Quedan en KV como carta:pub-… para no copiarlas al publicar.
    if (c.url && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url)) return resp({ ok: false, error: "El enlace no es válido" }, 400);
    c.titulo = c.titulo.slice(0, 1000); c.propio = false; c.imgs = [];
    if (await caches.default.match(new Request("https://buzon.local/limite/" + encodeURIComponent(request.headers.get("CF-Connecting-IP") || "x")))) return resp({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);
    const guardar = async (bin, tipoImg, w, h) => { const k = "pub-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: tipoImg } }); c.imgs.push({ img: "/api/carta/" + k, w: Math.max(1, Math.min(5000, Math.trunc(+w) || 1)), h: Math.max(1, Math.min(5000, Math.trunc(+h) || 1)) }); };
    const m = String(d.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) { const bin = Uint8Array.from(atob(m[2]), ch => ch.charCodeAt(0)); if (bin.length > 2000000) return resp({ ok: false, error: "La imagen pesa mucho" }, 400); await guardar(bin, m[1], d.w, d.h); }
    else for (const f of (Array.isArray(d.fotos) ? d.fotos : []).slice(0, 4)) {
      const u = String((f && f.url) || ""); if (!/^https:\/\/pbs\.twimg\.com\/[\w/.-]+(\?[\w=&.-]*)?$/.test(u)) continue;
      try { const x = await fetch(u); if (!x.ok) continue; const bin = new Uint8Array(await x.arrayBuffer()); if (bin.length > 6000000) continue; await guardar(bin, (x.headers.get("content-type") || "image/jpeg").split(";")[0], f.w, f.h); } catch (e) {}
    }
    if (!c.imgs.length) return resp({ ok: false, error: "Agrega la imagen (pégala con Ctrl+V o súbela)" }, 400);
  } else if (!c.comentario) return resp({ ok: false, error: "Escribe tu sugerencia" }, 400);
  else {
    // Sugerencia: enlace e imagen opcionales
    if (c.url && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url)) return resp({ ok: false, error: "El enlace no es válido" }, 400);
    const m = String(d.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      if (await caches.default.match(new Request("https://buzon.local/limite/" + encodeURIComponent(request.headers.get("CF-Connecting-IP") || "x")))) return resp({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);
      const bin = Uint8Array.from(atob(m[2]), ch => ch.charCodeAt(0)); if (bin.length > 1500000) return resp({ ok: false, error: "La imagen pesa mucho" }, 400);
      const k = "sug-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } }); c.img = "/api/carta/" + k;
    }
  }
  if (tipo !== "publicacion") delete c.autorPub;
  if (tipo !== "roleador") delete c.personaje;
  if (tipo !== "sugerencia" || !["idea", "error", "otro"].includes(c.cat)) delete c.cat;
  if (tipo !== "momento" || !c.autorClip) delete c.autorClip;

  if (!c.usuario) c.red = "";
  if (c.usuario && !c.usuario.startsWith("@") && !["YouTube", "Otra", "Discord"].includes(c.red)) c.usuario = "@" + c.usuario.replace(/^@+/, "");
  if (c.streamer) {
    try {
      const lista = await cargarParticipantes(env, request.url);
      const s = c.streamer.toLowerCase();
      const ok = lista.some(p => p.slug === s);
      if (!ok) return resp({ ok: false, error: "Elige el streamer de la lista" }, 400);
      c.streamer = s;
      // varios streamers en un clip (máx. 10): solo los que están en la lista
      if ((tipo === "momento" || tipo === "publicacion") && Array.isArray(d.streamers)) {
        const ss = [...new Set([s, ...d.streamers.map(x => String(x || "").toLowerCase().trim())])].filter(x => lista.some(p => p.slug === x)).slice(0, 10);
        if (ss.length > 1) c.streamers = ss;
      }
    } catch (e) {}
  }
  const ip = request.headers.get("CF-Connecting-IP") || "x";
  const clave = new Request("https://buzon.local/limite/" + encodeURIComponent(ip));
  if (await caches.default.match(clave)) return resp({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);

  const id = (tipo === "momento" ? "env:" : tipo === "equipo" ? "eqp:" : tipo === "publicacion" ? "pubp:" : tipo === "roleador" ? "rolp:" : "sug:") + new Date().toISOString() + "-" + Math.random().toString(36).slice(2, 7);
  const item = { tipo, ...c, fecha: new Date().toISOString(), hecha: false };
  // La metadata de KV admite ~1 KB: si no cabe, se acorta el comentario.
  while (new TextEncoder().encode(JSON.stringify({ ...item, pk: undefined })).length > 1000 && item.comentario) item.comentario = item.comentario.slice(0, Math.max(0, item.comentario.length - 60));
  // La lista de Pokémon va solo en el valor (la metadata de KV admite ~1 KB y con 30 Pokémon no cabe)
  const meta = { ...item }; if (meta.pk) { meta.n = meta.pk.length; delete meta.pk; }
  await env.BUZON.put(id, JSON.stringify(item), { metadata: meta });
  await buzonGuardar(env, id, item);
  // Para poder responderle: su clave secreta y (si activó el aviso) su suscripción push
  if (tipo === "sugerencia") {
    const tok = /^[a-z0-9]{16,40}$/.test(String(d.tok || "")) ? String(d.tok) : "";
    const sb = d.sub && typeof d.sub === "object" && endpointValido(d.sub.endpoint) && d.sub.keys && d.sub.keys.p256dh && d.sub.keys.auth ? { endpoint: String(d.sub.endpoint), keys: { p256dh: String(d.sub.keys.p256dh).slice(0, 200), auth: String(d.sub.keys.auth).slice(0, 100) } } : null;
    if (tok) await respRegistrar(env, id, tok, sb, c.comentario);
  }
  if (tipo === "equipo") await eqlogRegistrar(env, id, item);
  await caches.default.put(clave, new Response("1", { headers: { "Cache-Control": "max-age=60" } }));
  // Estadística: se cuenta aquí (en el servidor) cada envío que llegó bien, se publique o no.
  if (env.STATS) {
    try {
      const dia = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); // hora de Ecuador
      const claves = ["buzon:" + tipo]; if (c.streamer && tipo !== "sugerencia" && tipo !== "publicacion") for (const sx of (c.streamers || [c.streamer])) claves.push((tipo === "equipo" ? "eqenv:" : "clipenv:") + sx);
      await env.STATS.batch(claves.map(k => env.STATS.prepare("INSERT INTO contadores (dia, clave, n) VALUES (?1, ?2, 1) ON CONFLICT (dia, clave) DO UPDATE SET n = n + 1").bind(dia, k)));
    } catch (e) {}
  }
  // Aviso al admin en su celular/compu (si activó los avisos). No retrasa la respuesta.
  try {
    const quien = c.usuario || c.nombre || "Alguien", para = (c.streamers || [c.streamer]).filter(Boolean).join(", ");
    const msg = tipo === "equipo" ? { titulo: "🛡️ Actualización de equipo", cuerpo: "Para " + (c.streamer ? c.streamer[0].toUpperCase() + c.streamer.slice(1) : "un participante"), url: "/#admin", tag: "equipo" }
      : tipo === "roleador" ? { titulo: "🎭 Nuevo roleador", cuerpo: "kick.com/" + c.canal + (c.personaje ? " · " + c.personaje : ""), url: "/#admin", tag: "roleador" }
      : tipo === "publicacion" ? { titulo: "🖼 Nueva publicación", cuerpo: (c.autorPub ? "De " + c.autorPub : "Enviada por un fan") + (c.titulo ? " · " + c.titulo.slice(0, 80) : ""), url: "/#admin", tag: "publicacion" }
      : tipo === "sugerencia" ? { titulo: "💡 Nueva sugerencia" + (c.cat === "error" ? " (error)" : ""), cuerpo: `${quien}: ${(c.comentario || "").slice(0, 140)}`, url: "/#admin", tag: "sugerencia" }
      : { titulo: "🎬 Clip nuevo" + (para ? " de " + para : ""), cuerpo: `De ${quien}${c.titulo ? " · " + c.titulo : ""}`, url: "/#admin", tag: "clip" };
    const tarea = avisarAdmin(env, tipo === "momento" ? "clip" : tipo, msg);
    if (waitUntil) waitUntil(tarea); else await tarea;
  } catch (e) {}
  return resp({ ok: true, id });
}
