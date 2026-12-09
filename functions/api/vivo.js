import { cargarParticipantes } from "../../lib/participantes.js";
import { conCache } from "../../lib/cache.js";
import { cargarRoleadores } from "../../lib/roleadores.js";
import { detectarVivos } from "../../lib/fans.js";
import { anunciarMomentos } from "../../lib/autoanuncio.js";
// Cloudflare Pages Function: /api/vivo
// Lee la API oficial de Kick (como scripts/actualizar.py) y guarda el resultado 60 s en la caché de Cloudflare,
// así Kick recibe como mucho ~1 consulta por minuto aunque entren miles de personas.
// Los videos de YouTube (Mejores momentos) se toman del archivo que sigue generando GitHub.
const API = "https://api.kick.com/public/v1";
const RESPALDO = "https://raw.githubusercontent.com/Ziur17/evilmon-live/datos/vivo.json";
const SEG = 60;

async function json(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url.split("?")[0]}`);
  return r.json();
}
const lotes = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

async function leerKick(env, origen) {
  const parts = (await conCache("participantes", 60, () => cargarParticipantes(env, origen))).map(p => p.slug);
  // Roleadores: se consultan igual, pero van aparte (datos.rol) para no contar como participantes
  const roles = (await conCache("roleadores", 60, () => cargarRoleadores(env))).map(r => String(r.slug || "").toLowerCase()).filter(s => s && !parts.includes(s));
  const slugs = [...parts, ...roles];
  const tok = (await json("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: env.KICK_CLIENT_ID, client_secret: env.KICK_CLIENT_SECRET }),
  })).access_token;
  const H = { headers: { Authorization: "Bearer " + tok, Accept: "application/json" } };
  const canales = {}, ids = {};
  await Promise.all(lotes(slugs, 25).map(async g => {
    const q = new URLSearchParams(g.map(s => ["slug", s]));
    for (const c of (await json(`${API}/channels?${q}`, H)).data || []) {
      const s = (c.slug || "").toLowerCase(), st = c.stream || {};
      ids[c.broadcaster_user_id] = s;
      canales[s] = { vivo: !!st.is_live, espectadores: st.viewer_count || 0, inicio: st.start_time || "", miniatura: st.thumbnail || "",
        titulo: c.stream_title || "", categoria: (c.category || {}).name || "", banner: c.banner_picture || "", foto: "", nombre: s };
    }
  }));
  const todos = Object.keys(ids);
  await Promise.all(lotes(todos, 25).map(async g => {
    try {
      const q = new URLSearchParams(g.map(i => ["id", i]));
      for (const u of (await json(`${API}/users?${q}`, H)).data || []) {
        const s = ids[u.user_id]; if (s) { canales[s].foto = u.profile_picture || ""; canales[s].nombre = u.name || s; }
      }
    } catch (e) {}
  }));
  const vivos = todos.filter(i => canales[ids[i]].vivo);
  await Promise.all(lotes(vivos, 25).map(async g => {
    try {
      const q = new URLSearchParams(g.map(i => ["broadcaster_user_id", i]));
      for (const l of (await json(`${API}/livestreams?${q}`, H)).data || []) {
        const c = canales[ids[l.broadcaster_user_id]]; if (!c) continue;
        c.miniatura = l.thumbnail || c.miniatura; c.espectadores = l.viewer_count || c.espectadores;
        c.inicio = l.started_at || c.inicio; c.titulo = l.stream_title || c.titulo;
      }
    } catch (e) {}
  }));
  let youtube = null;
  try { youtube = (await json(RESPALDO)).youtube || null; } catch (e) {}
  const rol = {}; for (const s of roles) if (canales[s]) { rol[s] = canales[s]; delete canales[s]; }
  return { actualizado: new Date().toISOString().replace(/\.\d+Z$/, "Z"), canales, rol, noExisten: parts.filter(s => !canales[s]), youtube, fuente: "cloudflare" };
}

export async function onRequestGet({ request, env, waitUntil }) {
  const cache = caches.default;
  const clave = new Request(new URL("/api/vivo", request.url).toString());
  const guardado = await cache.match(clave);
  if (guardado) return guardado;
  let datos;
  try {
    if (!env.KICK_CLIENT_ID || !env.KICK_CLIENT_SECRET) throw new Error("faltan claves");
    datos = await leerKick(env, request.url);
    waitUntil(detectarVivos(env, datos)); // avisos push a los fans de quien acaba de entrar en vivo
  } catch (e) {
    // si Kick o las claves fallan, se usa lo que genera GitHub (máx. ~5 min de atraso)
    try { datos = await json(RESPALDO); datos.fuente = "github"; datos.error = String(e.message || e); }
    catch (e2) { return new Response(JSON.stringify({ error: "sin datos" }), { status: 503, headers: { "Content-Type": "application/json" } }); }
  }
  waitUntil(anunciarMomentos(env, datos, request.url)); // anuncio automático de "Mejores momentos" de Eufonia
  const resp = new Response(JSON.stringify(datos), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${SEG}`, "Access-Control-Allow-Origin": "*" },
  });
  waitUntil(cache.put(clave, resp.clone()));
  return resp;
}
