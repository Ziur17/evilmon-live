// Datos públicos de un enlace (título y cuenta que lo subió) para el formulario "Envía tus momentos favoritos".
// Solo lee los servicios oficiales oEmbed (YouTube, TikTok, Twitter) y la API pública de clips de Kick. No guarda nada; caché 1 día.
import { tiktokDatos, sinHashtags } from "../../lib/tiktok.js";
const resp = (o, seg) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + seg } });
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const txt = s => String(s || "").replace(/<br\s*\/?>/g, " ").replace(/<a[^>]*>(pic\.twitter\.com|https?:\/\/t\.co)[^<]*<\/a>/g, "").replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
export async function onRequestGet({ request, waitUntil }) {
  const url = (new URL(request.url).searchParams.get("url") || "").trim().slice(0, 400);
  let h = ""; try { h = new URL(url).hostname.replace(/^www\.|^m\.|^mobile\.|^vm\.|^vt\./, ""); } catch (e) {}
  if (!/^https?:\/\//i.test(url) || !h) return resp({ ok: false }, 3600);
  const c = caches.default, clave = new Request("https://cache.evilmonlive.local/detectar/" + encodeURIComponent(url));
  const hit = await c.match(clave); if (hit) return hit;
  const r = { ok: true, red: "web" }; let oe = "";
  if (/youtube\.com|youtu\.be/.test(h)) { r.red = "youtube"; oe = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url); }
  else if (/tiktok\.com/.test(h)) { r.red = "tiktok"; oe = "https://www.tiktok.com/oembed?url=" + encodeURIComponent(url); }
  else if (/(^|\.)x\.com$|twitter\.com/.test(h)) { r.red = "twitter"; oe = "https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=" + encodeURIComponent(url.replace(/\/\/(www\.)?x\.com/, "//twitter.com")); }
  else if (/instagram\.com/.test(h)) r.red = "instagram";
  else if (/kick\.com/.test(h)) r.red = "kick";
  try {
    if (oe) {
      const x = await fetch(oe, { headers: { "User-Agent": UA } });
      if (x.ok) { const j = await x.json(); r.titulo = j.title || ""; r.autor = j.author_name || "";
        if (j.author_unique_id) r.usuario = "@" + j.author_unique_id;
        if (r.red === "twitter") { r.titulo = txt((String(j.html || "").match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1]); const u = (String(j.author_url || "").match(/(?:twitter|x)\.com\/(\w+)/) || [])[1]; if (u) r.usuario = "@" + u; }
        if (r.red === "youtube") { const u = (String(j.author_url || "").match(/youtube\.com\/(@[\w.-]+)/) || [])[1]; if (u) r.usuario = u; } }
    } else if (r.red === "kick") {
      const id = (url.match(/(clip_[A-Za-z0-9]{10,40})/) || [])[1];
      if (id) { const x = await fetch("https://kick.com/api/v2/clips/" + id, { headers: { Accept: "application/json", "User-Agent": UA } });
        if (x.ok) { const k = (await x.json()).clip || {}; r.titulo = k.title || ""; r.canal = (k.channel || {}).slug || ""; r.autor = (k.creator || {}).username || ""; } }
      if (!r.canal) { const m = url.match(/kick\.com\/([\w-]+)/); if (m && !/^(clips?|video|categories|search)$/.test(m[1])) r.canal = m[1].toLowerCase(); }
    }
  } catch (e) {}
  if (r.red === "tiktok") { if (!r.titulo || !r.usuario) { const t = await tiktokDatos(url); if (t) { r.titulo = r.titulo || t.desc; r.autor = r.autor || t.autor; r.usuario = r.usuario || t.usuario; } } r.titulo = sinHashtags(r.titulo); }
  if (!r.usuario) { const m = url.match(/tiktok\.com\/@([\w.]+)|instagram\.com\/([\w.]+)\/(?:reel|p)\//); if (m) r.usuario = "@" + (m[1] || m[2]); }
  r.titulo = String(r.titulo || "").slice(0, 1000);
  const res = resp(r, r.titulo || r.autor || r.canal ? 86400 : 600);
  waitUntil(c.put(clave, res.clone()));
  return res;
}
