import { cargarMomentos } from "../../lib/momentos.js";
import { cargarParticipantes } from "../../lib/participantes.js";
import { cargarAnuncios } from "../../lib/anuncios.js";
import { cargarPublicaciones } from "../../lib/publicaciones.js";
import { cargarRoleadores } from "../../lib/roleadores.js";
import { buzonLeer, buzonBorrar, buzonUno, buzonGuardar } from "../../lib/buzon.js";
import { respGuardar, respDeIds, respBorrar } from "../../lib/respuestas.js";
import { vapid, enviarUno } from "../../lib/push.js";
import { leerEstadisticas } from "./evento.js";
import { avisarAnuncio } from "../../lib/fans.js";
import { tiktokDatos, sinHashtags } from "../../lib/tiktok.js";
import { eqlogMarcar, eqlogLeer, eqlogRegistrar, eqlogBorrar } from "../../lib/eqlog.js";
import { cargarHorario } from "../../lib/horario.js";
import { borrarCache } from "../../lib/cache.js";
// Panel privado: solo con la contraseña ADMIN_CLAVE (secreto en Cloudflare).
// GET  -> lista pendientes, publicados y sugerencias
// POST {accion, id, datos} -> aprobar | borrar | editar | hecha
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

// Bloqueo: 5 contraseñas incorrectas desde la misma IP -> 15 minutos sin poder intentar (ni con la correcta).
const MAX_FALLOS = 5, BLOQUEO_SEG = 15 * 60;
const claveIntentos = request => new Request("https://cache.evilmonlive.local/intentos/" + encodeURIComponent(request.headers.get("CF-Connecting-IP") || "x"));
async function fallos(request) { try { const r = await caches.default.match(claveIntentos(request)); return r ? (Number(await r.text()) || 0) : 0; } catch (e) { return 0; } }
// Devuelve true (correcta), false (incorrecta) o "bloqueado". Con {contar:false} no suma fallos (p. ej. al leer equipos).
export async function autorizado(request, env, { contar = true } = {}) {
  let dada = request.headers.get("X-Clave") || "";
  try { dada = decodeURIComponent(dada); } catch (e) {} // la página la envía codificada (así funcionan tildes y ñ)
  if (!env.ADMIN_CLAVE || !dada) return false;
  const n = await fallos(request);
  if (n >= MAX_FALLOS) return "bloqueado";
  const a = new TextEncoder().encode(dada), b = new TextEncoder().encode(env.ADMIN_CLAVE);
  let x = a.length ^ b.length; for (let i = 0; i < Math.min(a.length, b.length); i++) x |= a[i] ^ b[i];
  if (x === 0) { if (n) { try { await caches.default.delete(claveIntentos(request)); } catch (e) {} } return true; }
  await new Promise(r => setTimeout(r, 400));
  if (contar) { try { await caches.default.put(claveIntentos(request), new Response(String(n + 1), { headers: { "Cache-Control": "max-age=" + BLOQUEO_SEG } })); } catch (e) {} }
  return false;
}
// Envíos pendientes: lista de KV + lo que está en D1 y KV todavía no muestra (KV tarda hasta un minuto)
async function listar(env, prefix) {
  // D1 manda cuando tiene el envío (está al día); la lista de KV puede traer datos de hace un minuto (p. ej. "hecha" sin marcar)
  const [kv, d1] = await Promise.all([listarKV(env, prefix), buzonLeer(env, prefix)]);
  const porId = new Map(d1.map(x => [x.id, x]));
  const ya = new Set(kv.map(x => x.id));
  return [...d1.filter(x => !ya.has(x.id)), ...kv.map(x => porId.has(x.id) ? { ...x, ...porId.get(x.id) } : x)];
}
async function listarKV(env, prefix) {
  const out = []; let cursor;
  do {
    const r = await env.BUZON.list({ prefix, cursor });
    for (const k of r.keys) out.push({ ...(k.metadata || {}), id: k.name });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}
const LIM = { url: 300, titulo: 120, streamer: 40, enviadoPor: 80, red: 20 };

let waitUntilG = null;
export async function onRequest({ request, env, waitUntil }) {
  waitUntilG = waitUntil;
  if (!env.BUZON) return resp({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  const aut = await autorizado(request, env);
  if (aut === "bloqueado") return resp({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (aut !== true) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  if (request.method === "GET") {
    const [pend, sug, eqp, pubp, rolp, roleadores, horario, momentos, participantes, anuncios, publicaciones] = await Promise.all([listar(env, "env:"), listar(env, "sug:"), listar(env, "eqp:"), listar(env, "pubp:"), listar(env, "rolp:"), cargarRoleadores(env), cargarHorario(env), cargarMomentos(env, request.url), cargarParticipantes(env, request.url), cargarAnuncios(env, request.url), cargarPublicaciones(env)]);
    // Equipos enviados: la lista de Pokémon está en el valor, no en la metadata
    await Promise.all(eqp.map(async it => { if (!it.pk) { try { const v = await env.BUZON.get(it.id, "json"); if (v && v.pk) it.pk = v.pk; } catch (e) {} } }));
    let stats = { activo: false }; try { stats = await leerEstadisticas(env); } catch (e) { stats = { activo: false, error: String(e).slice(0, 120) }; }
    let eqlog = await eqlogLeer(env);
    // Los equipos que llegaron antes de existir el historial se anotan una sola vez
    const ya = new Set(eqlog.map(x => x.id)), faltan = eqp.filter(it => !ya.has(it.id));
    if (faltan.length) { for (const it of faltan.slice(0, 50)) await eqlogRegistrar(env, it.id, it); eqlog = await eqlogLeer(env); }
    const resps = await respDeIds(env, sug.map(x => x.id)); for (const x of sug) if (resps[x.id]) x.resp = resps[x.id];
    return resp({ ok: true, pend, sug, eqp, pubp, rolp, roleadores, horario, momentos, participantes, anuncios, publicaciones, stats, eqlog });
  }
  if (request.method !== "POST") return resp({ ok: false }, 405);
  const { accion, id, datos = {}, uso } = await request.json().catch(() => ({}));
  if (accion === "guardarRoleadores") {
    const vistos = new Set();
    const lista = (Array.isArray(datos.roleadores) ? datos.roleadores : []).map(r => ({ slug: String(r.slug || "").toLowerCase().replace(/^.*kick\.com\//, "").replace(/[^a-z0-9_-]/g, "").slice(0, 40), personaje: String(r.personaje || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60), ...(/^\/api\/carta\/[\w-]+(\?v=\d+)?$/.test(String(r.foto || "")) ? { foto: r.foto } : {}), ...(r.nombre ? { nombre: String(r.nombre).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40) } : {}),
        ...(() => { const mas = (Array.isArray(r.mas) ? r.mas : []).slice(0, 6).map(m => ({ personaje: String((m && m.personaje) || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60), ...(/^\/api\/carta\/[\w-]+(\?v=\d+)?$/.test(String((m && m.foto) || "")) ? { foto: m.foto } : {}) })).filter(m => m.personaje || m.foto); return mas.length ? { mas } : {}; })() }))
      .filter(r => r.slug && !vistos.has(r.slug) && vistos.add(r.slug)).slice(0, 200);
    await env.BUZON.put("roleadores", JSON.stringify(lista)); await borrarCache("roleadores"); await borrarCache("vivo");
    return resp({ ok: true, roleadores: lista });
  }
  if (accion === "guardarParticipantes") {
    const CP = ["slug", "nombre", "x", "youtube", "tiktok", "instagram", "carta", "num"];
    const vistos = new Set();
    const lista = (Array.isArray(datos.participantes) ? datos.participantes : []).slice(0, 300).map(o => {
      const n = {}; for (const k of CP) if (o && o[k] !== undefined && o[k] !== "") n[k] = k === "num" ? Number(o[k]) || 0 : String(o[k]).trim().slice(0, 200);
      if (o && o.fuera === true) n.fuera = true;
      n.slug = String(n.slug || "").toLowerCase().replace(/^https?:\/\/(www\.)?kick\.com\//, "").replace(/[^a-z0-9_-]/g, ""); return n;
    }).filter(o => o.slug && !vistos.has(o.slug) && vistos.add(o.slug));
    if (!lista.length) return resp({ ok: false, error: "La lista no puede quedar vacía" }, 400);
    await env.BUZON.put("participantes", JSON.stringify(lista)); await borrarCache("participantes");
    // Si se cambió el usuario de Kick de alguien: unir sus estadísticas y actualizar sus momentos
    const ren = (Array.isArray(datos.renombres) ? datos.renombres : []).map(r => ({ de: String(r.de || "").toLowerCase().replace(/[^a-z0-9_-]/g, ""), a: String(r.a || "").toLowerCase().replace(/[^a-z0-9_-]/g, "") })).filter(r => r.de && r.a && r.de !== r.a).slice(0, 50);
    if (ren.length) {
      if (env.STATS) {
        try {
          const st = [];
          for (const r of ren) for (const pre of ["kick:", "carta:"]) {
            st.push(env.STATS.prepare("INSERT INTO contadores (dia, clave, n) SELECT dia, ?2, n FROM contadores WHERE clave = ?1 ON CONFLICT (dia, clave) DO UPDATE SET n = contadores.n + excluded.n").bind(pre + r.de, pre + r.a));
            st.push(env.STATS.prepare("DELETE FROM contadores WHERE clave = ?1").bind(pre + r.de));
          }
          await env.STATS.batch(st);
        } catch (e) {}
      }
      const m = await cargarMomentos(env, request.url); let cambio = false;
      for (const k of ["eufonia", "otros"]) for (const o of (m[k] || [])) { const r = ren.find(x => String(o.streamer || "").toLowerCase() === x.de); if (r) { o.streamer = r.a; cambio = true; } }
      if (cambio) { m.ver = 3; await env.BUZON.put("momentos", JSON.stringify(m)); await borrarCache("momentos"); }
      // Equipos Pokémon: pasan al usuario nuevo
      const eq = await env.BUZON.get("equipos", "json");
      if (eq && eq.equipos) { let c2 = false; for (const r of ren) if (eq.equipos[r.de]) { eq.equipos[r.a] = eq.equipos[r.de]; delete eq.equipos[r.de]; c2 = true; } if (c2) await env.BUZON.put("equipos", JSON.stringify(eq)); }
    }
    return resp({ ok: true });
  }
  if (accion === "guardarHorario") {
    const hora = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || "")) ? String(v) : "";
    const fecha = v => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(v || "")) ? String(v) : "";
    const h = { inicio: fecha(datos.inicio), abre: hora(datos.abre), cierra: hora(datos.cierra), fin: fecha(datos.fin),
      forzar: ["", "abierto", "cerrado"].includes(datos.forzar) ? datos.forzar : "", nota: String(datos.nota || "").trim().slice(0, 120) };
    if (!h.abre || !h.cierra) return resp({ ok: false, error: "Pon la hora de apertura y de cierre" }, 400);
    await env.BUZON.put("horario", JSON.stringify(h)); await borrarCache("horario");
    return resp({ ok: true, horario: h });
  }
  if (accion === "detectarPub") {
    // Lee una publicación (Twitter/X con fxtwitter; el resto por sus etiquetas og:) y trae sus imágenes como data URL
    const url = String(datos.url || "").trim().slice(0, 500);
    if (!/^https?:\/\//i.test(url)) return resp({ ok: false, error: "Enlace inválido" }, 400);
    const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
    const r = { titulo: "", autor: "", red: "", imagenes: [] }; let fotos = [];
    const dec = t => String(t || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
    try {
      const tw = url.match(/(?:twitter|x)\.com\/([\w]+)\/status\/(\d+)/i);
      if (tw) {
        r.red = "Twitter";
        const j = await fetch(`https://api.fxtwitter.com/${tw[1]}/status/${tw[2]}`, { headers: { "User-Agent": UA } }).then(x => x.ok ? x.json() : null);
        const t = j && j.tweet;
        if (t) { r.titulo = String(t.text || "").replace(/\s*https?:\/\/t\.co\/\S+/g, "").trim(); r.autor = "@" + ((t.author || {}).screen_name || tw[1]);
          const m = t.media || {}; fotos = (m.photos || []).map(f => f.url); if (!fotos.length) fotos = (m.videos || []).map(v => v.thumbnail_url).filter(Boolean); }
        else r.autor = "@" + tw[1];
      } else {
        const h = new URL(url).hostname;
        r.red = /instagram/.test(h) ? "Instagram" : /tiktok/.test(h) ? "TikTok" : /kick/.test(h) ? "Kick" : /youtu/.test(h) ? "YouTube" : "";
        const html = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "es,en;q=0.8" }, redirect: "follow" }).then(x => x.ok ? x.text() : "");
        const meta = k => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["']`, "i")) || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["']`, "i")); return m ? dec(m[1]) : ""; };
        r.titulo = meta("og:description") || meta("og:title") || meta("twitter:title");
        r.autor = meta("twitter:creator") || meta("author") || "";
        const im = meta("og:image") || meta("twitter:image"); if (im) fotos = [im];
        const ig = url.match(/instagram\.com\/([\w.]+)\/(?:p|reel)\//); if (!r.autor && ig) r.autor = "@" + ig[1];
        if (r.red === "TikTok") { const t = await tiktokDatos(url); if (t) { r.titulo = t.desc || r.titulo; r.autor = t.usuario || r.autor; if (t.miniatura) fotos = [t.miniatura]; } r.titulo = sinHashtags(r.titulo); }
      }
    } catch (e) {}
    for (const f of fotos.slice(0, 4)) {
      try { const x = await fetch(f, { headers: { "User-Agent": UA } }); if (!x.ok) continue; const buf = new Uint8Array(await x.arrayBuffer()); if (buf.length > 6000000) continue;
        let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        r.imagenes.push("data:" + (x.headers.get("content-type") || "image/jpeg").split(";")[0] + ";base64," + btoa(bin)); } catch (e) {}
    }
    r.titulo = r.titulo.slice(0, 1000); r.autor = r.autor.slice(0, 60);
    return resp({ ok: true, ...r });
  }
  if (accion === "subirPub") {
    // Imagen de una publicación (ya encuadrada y comprimida en el navegador)
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
    if (!m) return resp({ ok: false, error: "Imagen inválida" }, 400);
    const bin = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    if (bin.length > 2500000) return resp({ ok: false, error: "Imagen muy pesada" }, 400);
    const k = "pub-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } });
    return resp({ ok: true, url: "/api/carta/" + k });
  }
  if (accion === "guardarPublicaciones") {
    const txt = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
    const lista = (Array.isArray(datos.publicaciones) ? datos.publicaciones : []).slice(0, 2000).map(o => ({
      id: txt(o.id, 40).replace(/[^a-z0-9_-]/gi, "") || "p" + Date.now().toString(36),
      img: txt(o.img, 120), w: Math.max(1, Math.min(5000, Math.trunc(+o.w) || 1)), h: Math.max(1, Math.min(5000, Math.trunc(+o.h) || 1)),
      titulo: String(o.titulo || "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, 1000), autor: txt(o.autor, 60), red: txt(o.red, 20), url: /^https?:\/\//i.test(String(o.url || "")) ? txt(o.url, 500) : "",
      streamers: (Array.isArray(o.streamers) ? o.streamers : []).map(x => txt(x, 40).toLowerCase()).filter(Boolean).slice(0, 60),
      fijado: !!o.fijado, fecha: txt(o.fecha, 30) || new Date().toISOString(),
    })).filter(o => o.img.startsWith("/api/carta/pub-"));
    // Imágenes que ya no se usan: se borran
    const antes = await cargarPublicaciones(env), usadas = new Set(lista.map(o => o.img));
    for (const o of antes) if (o.img && !usadas.has(o.img) && o.img.startsWith("/api/carta/pub-")) { try { await env.BUZON.delete("carta:" + o.img.slice(11)); } catch (e) {} }
    await env.BUZON.put("publicaciones", JSON.stringify(lista)); await borrarCache("publicaciones");
    return resp({ ok: true, publicaciones: lista });
  }
  if (accion === "guardarAnuncios") {
    const lista = (Array.isArray(datos.anuncios) ? datos.anuncios : []).slice(0, 200).map(o => ({
      id: String(o.id || Date.now()).replace(/[^a-z0-9_-]/gi, "").slice(0, 60) || String(Date.now()),
      fecha: String(o.fecha || "").slice(0, 30),
      titulo: String(o.titulo || "").trim().slice(0, 150),
      texto: String(o.texto || "").trim().slice(0, 3000),
      imagen: String(o.imagen || "").trim().slice(0, 300),
      enlaces: (Array.isArray(o.enlaces) ? o.enlaces : []).slice(0, 10)
        .map(l => ({ tipo: String(l.tipo || "web").slice(0, 20), texto: String(l.texto || "").trim().slice(0, 60), url: String(l.url || "").trim().slice(0, 500) }))
        .filter(l => /^https?:\/\//i.test(l.url)),
    })).filter(o => o.titulo || o.texto);
    // el orden lo decide el admin (▲ ▼ en el panel): no se reordena por fecha
    let antes = []; try { const ya = await cargarAnuncios(env, request.url); antes = (Array.isArray(ya) ? ya : (ya && ya.anuncios) || []).map(x => x.id); } catch (e) {}
    await env.BUZON.put("anuncios", JSON.stringify(lista)); await borrarCache("anuncios");
    { const nuevo = lista.find(x => !antes.includes(x.id)); if (nuevo && antes.length && waitUntilG) waitUntilG(avisarAnuncio(env, nuevo)); }
    return resp({ ok: true, anuncios: lista });
  }
  if (accion === "detectar") {
    // Datos públicos del enlace con los servicios oficiales oEmbed de cada red.
    const url = String(datos.url || "").trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return resp({ ok: false, error: "Enlace inválido" }, 400);
    const h = (() => { try { return new URL(url).hostname.replace(/^www\.|^m\.|^mobile\./, ""); } catch (e) { return ""; } })();
    const r = { url, red: "web", vertical: false };
    let oe = "";
    if (/youtube\.com|youtu\.be/.test(h)) { r.red = "youtube"; r.vertical = /\/shorts\//.test(url); oe = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url); }
    else if (/tiktok\.com/.test(h)) { r.red = "tiktok"; r.vertical = true; oe = "https://www.tiktok.com/oembed?url=" + encodeURIComponent(url); }
    else if (/(^|\.)x\.com$|twitter\.com/.test(h)) { r.red = "twitter"; oe = "https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=" + encodeURIComponent(url.replace(/\/\/(www\.)?x\.com/, "//twitter.com")); }
    else if (/instagram\.com/.test(h)) { r.red = "instagram"; r.vertical = /\/reels?\//.test(url) || true; }
    else if (/kick\.com/.test(h)) { r.red = "kick"; }
    if (oe) {
      try {
        const x = await fetch(oe, { headers: { "User-Agent": "Mozilla/5.0 (compatible; EvilMonLive/1.0)" } });
        if (x.ok) {
          const j = await x.json();
          r.titulo = j.title || ""; r.autor = j.author_name || ""; r.autorUrl = j.author_url || ""; r.miniatura = j.thumbnail_url || "";
          if (j.author_unique_id) r.usuario = "@" + j.author_unique_id;
          if (r.red === "twitter" && j.html) {
            const t = (j.html.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1] || "";
            r.titulo = t.replace(/<br\s*\/?>/g, " ").replace(/<a[^>]*>(pic\.twitter\.com|https?:\/\/t\.co)[^<]*<\/a>/g, "").replace(/<[^>]+>/g, "")
              .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
            const u = (r.autorUrl.match(/(?:twitter|x)\.com\/(\w+)/) || [])[1]; if (u) r.usuario = "@" + u;
          }
        } else r.aviso = r.red + " no dio datos (" + x.status + ")";
      } catch (e) { r.aviso = "No se pudo leer " + r.red; }
    }
    if (r.red === "tiktok") {
      if (!r.titulo || !r.miniatura || !r.usuario) { const t = await tiktokDatos(url);
        if (t) { delete r.aviso; r.titulo = r.titulo || t.desc; r.autor = r.autor || t.autor; r.usuario = r.usuario || t.usuario; r.miniatura = r.miniatura || t.miniatura; r.vertical = t.vertical; } }
      r.titulo = sinHashtags(r.titulo);
    }
    if (!r.usuario) { const m = url.match(/tiktok\.com\/@([\w.]+)/); if (m) r.usuario = "@" + m[1]; }
    if (r.miniatura && r.red === "tiktok" && env.BUZON) {
      try {
        const im = await fetch(r.miniatura);
        if (im.ok) { const buf = await im.arrayBuffer(); if (buf.byteLength < 1500000) { const k = "mini-" + Date.now().toString(36); await env.BUZON.put("carta:" + k, buf, { metadata: { tipo: im.headers.get("content-type") || "image/jpeg" } }); r.miniatura = "/api/carta/" + k; } }
      } catch (e) {}
    }
    return resp({ ok: true, ...r });
  }
  if (accion === "guardarMini") {
    // Guarda para siempre una miniatura de TikTok (sus enlaces caducan en unos días).
    const u = String(datos.url || "");
    let host = ""; try { host = new URL(u).hostname; } catch (e) {}
    if (!/^https:/.test(u) || !/(tiktokcdn[\w-]*\.com|tiktokv\.com|ibyteimg\.com|byteimg\.com)$/.test(host)) return resp({ ok: false, error: "Miniatura no permitida" }, 400);
    try {
      const im = await fetch(u);
      const tipo = im.headers.get("content-type") || "";
      if (!im.ok || !tipo.startsWith("image/")) return resp({ ok: false, error: "No se pudo bajar (" + im.status + ")" }, 400);
      const buf = await im.arrayBuffer(); if (buf.byteLength > 1500000) return resp({ ok: false, error: "Muy pesada" }, 400);
      const k = "mini-" + Date.now().toString(36); await env.BUZON.put("carta:" + k, buf, { metadata: { tipo } });
      return resp({ ok: true, url: "/api/carta/" + k });
    } catch (e) { return resp({ ok: false, error: "No se pudo bajar" }, 400); }
  }
  if (accion === "unirEstadistica") {
    if (!env.STATS) return resp({ ok: false, error: "Estadísticas no conectadas" }, 400);
    const de = String(datos.de || ""), a2 = String(datos.a || "");
    if (!de || !a2 || de === a2) return resp({ ok: false, error: "Datos inválidos" }, 400);
    await env.STATS.batch([
      env.STATS.prepare("INSERT INTO contadores (dia, clave, n) SELECT dia, ?2, n FROM contadores WHERE clave = ?1 ON CONFLICT (dia, clave) DO UPDATE SET n = contadores.n + excluded.n").bind(de, a2),
      env.STATS.prepare("DELETE FROM contadores WHERE clave = ?1").bind(de),
    ]);
    return resp({ ok: true });
  }
  if (accion === "borrarEstadistica") {
    if (!env.STATS) return resp({ ok: false, error: "Estadísticas no conectadas" }, 400);
    const clave = String(datos.clave || ""), dia = String(datos.dia || ""), pref = String(datos.prefijo || "");
    if (datos.todo === true) await env.STATS.batch([env.STATS.prepare("DELETE FROM contadores"), env.STATS.prepare("DELETE FROM sesiones")]);
    else if (dia && !clave) await env.STATS.prepare("DELETE FROM contadores WHERE dia = ?1").bind(dia).run();
    else if (clave) await env.STATS.prepare("DELETE FROM contadores WHERE clave = ?1").bind(clave).run();
    else if (pref) await env.STATS.prepare("DELETE FROM contadores WHERE clave LIKE ?1").bind(pref.replace(/[%_]/g, "") + "%").run();
    else return resp({ ok: false, error: "Nada que borrar" }, 400);
    return resp({ ok: true });
  }
  if (accion === "subirCarta") {
    const slug = String(datos.slug || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
    if (!slug || !m) return resp({ ok: false, error: "Imagen inválida" }, 400);
    const bin = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    if (bin.length > 1500000) return resp({ ok: false, error: "Imagen muy pesada" }, 400);
    await env.BUZON.put("carta:" + slug, bin, { metadata: { tipo: m[1] } });
    return resp({ ok: true, url: "/api/carta/" + slug + "?v=" + Date.now() });
  }
  if (accion === "guardarMomentos") {
    const CAMPOS = ["url", "titulo", "streamer", "enviadoPor", "red", "fecha", "autor", "prueba", "propietario", "propNombre", "formato", "mini"];
    const lim = arr => (Array.isArray(arr) ? arr : []).slice(0, 5000).filter(o => o && /^https?:\/\//.test(String(o.url || ""))).map(o => {
      const n = {}; for (const k of CAMPOS) if (o[k] !== undefined && o[k] !== "") n[k] = (k === "prueba" || k === "propietario") ? !!o[k] : String(o[k]).slice(0, 300);
      // varios streamers en un mismo momento (el primero también queda en "streamer" para lo viejo)
      if (Array.isArray(o.streamers)) { const ss = [...new Set(o.streamers.map(x => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40)).filter(Boolean))].slice(0, 60); if (ss.length) { n.streamers = ss; n.streamer = ss[0]; } else delete n.streamer; }
      return n; });
    const m = { eufonia: lim(datos.eufonia), otros: lim(datos.otros), ocultos: (Array.isArray(datos.ocultos) ? datos.ocultos : []).map(String).slice(0, 5000), ver: 3 };
    await env.BUZON.put("momentos", JSON.stringify(m)); await borrarCache("momentos");
    return resp({ ok: true });
  }
  if (!id || !/^(env|pub|pubp|rolp|sug|eqp):/.test(id)) return resp({ ok: false, error: "id inválido" }, 400);
  const actual = (await buzonUno(env, id)) || (await env.BUZON.getWithMetadata(id, "json")).value;
  if (!actual && accion !== "borrar") return resp({ ok: false, error: "Ya no existe" }, 404);
  const edit = {};
  for (const k of Object.keys(LIM)) if (datos[k] !== undefined) edit[k] = String(datos[k]).trim().slice(0, LIM[k]);
  if (Array.isArray(datos.streamers)) { const ss = [...new Set(datos.streamers.map(x => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40)).filter(Boolean))].slice(0, 60); edit.streamers = ss; edit.streamer = ss[0] || ""; }
  // Miniatura propia puesta antes de publicar (solo imágenes ya subidas a la página)
  if (typeof datos.mini === "string" && /^\/api\/carta\/[\w-]+(\?v=\d+)?$/.test(datos.mini)) { edit.mini = datos.mini; if (["vertical", "horizontal"].includes(datos.formato)) edit.formato = datos.formato; }

  if (accion === "borrar") {
    const img = String((actual && actual.img) || ""); if (img.startsWith("/api/carta/eqp-")) await env.BUZON.delete("carta:" + img.slice(11));
    // Publicación enviada: al borrarla se borran sus imágenes, salvo que se haya publicado (conservar: true)
    if (id.startsWith("pubp:") && !datos.conservar) for (const x of ((actual && actual.imgs) || [])) { const u = String(x.img || ""); if (u.startsWith("/api/carta/pub-")) await env.BUZON.delete("carta:" + u.slice(11)); }
    await env.BUZON.delete(id); await buzonBorrar(env, id);
    if (id.startsWith("sug:")) { if (img.startsWith("/api/carta/sug-")) await env.BUZON.delete("carta:" + img.slice(11)); const r = await respBorrar(env, id); if (r && String(r.img || "").startsWith("/api/carta/resp-")) await env.BUZON.delete("carta:" + String(r.img).slice(11)); }
    if (id.startsWith("eqp:")) { if (uso === "borrado") await eqlogBorrar(env, id); else await eqlogMarcar(env, id, ["agregado", "usado", "reemplazado"].includes(uso) ? uso : "descartado"); }
    return resp({ ok: true });
  }
  if (accion === "responder" && id.startsWith("sug:")) {
    // Respuesta a una sugerencia (texto e imagen opcional); si la persona activó el aviso, le llega al celular/PC
    const texto = String(datos.texto || "").replace(/\u0000/g, "").trim().slice(0, 1500);
    if (!texto) return resp({ ok: false, error: "Escribe la respuesta" }, 400);
    let img = /^\/api\/carta\/resp-[\w-]+$/.test(String(datos.imgActual || "")) ? datos.imgActual : "";
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) { const bin = Uint8Array.from(atob(m[2]), ch => ch.charCodeAt(0)); if (bin.length > 2500000) return resp({ ok: false, error: "Imagen muy pesada" }, 400);
      const k = "resp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } }); img = "/api/carta/" + k; }
    const fila = await respGuardar(env, id, texto, img);
    let avisado = false;
    if (fila && fila.sub) { try { const st = await enviarUno(await vapid(env), JSON.parse(fila.sub), { titulo: "💬 Respondimos tu sugerencia", cuerpo: texto.slice(0, 140), url: "/#respuesta", tag: "resp-" + id }); avisado = st >= 200 && st < 300; } catch (e) {} }
    return resp({ ok: true, avisado, img, tieneTok: !!(fila && fila.tok) });
  }
  if (accion === "hecha" && id.startsWith("sug:")) {
    const n = { ...actual, hecha: typeof datos.hecha === "boolean" ? datos.hecha : !actual.hecha }; delete n.id; await env.BUZON.put(id, JSON.stringify(n), { metadata: n }); await buzonGuardar(env, id, n); return resp({ ok: true });
  }
  if (accion === "aprobar" && id.startsWith("env:")) {
    const credito = actual.propio ? (actual.usuario || actual.nombre || "") : "";
    const pub = { url: actual.url, titulo: actual.titulo || "", streamer: actual.streamer || "", enviadoPor: credito, red: actual.red || "", fecha: new Date().toISOString(), ...(Array.isArray(actual.streamers) ? { streamers: actual.streamers } : {}), ...edit };
    if (Array.isArray(pub.streamers) && !pub.streamers.length) delete pub.streamers;
    const m = await cargarMomentos(env, request.url);
    m.otros = [pub, ...(m.otros || [])];
    await env.BUZON.put("momentos", JSON.stringify(m)); await borrarCache("momentos");
    await env.BUZON.delete(id); await buzonBorrar(env, id);
    return resp({ ok: true });
  }
  if (accion === "editar") {
    const n = { ...actual, ...edit }; delete n.id; const meta = { ...n }; if (meta.pk) { meta.n = meta.pk.length; delete meta.pk; } await env.BUZON.put(id, JSON.stringify(n), { metadata: meta }); await buzonGuardar(env, id, n); return resp({ ok: true });
  }
  return resp({ ok: false, error: "acción no válida" }, 400);
}
