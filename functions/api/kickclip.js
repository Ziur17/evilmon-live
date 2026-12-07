// Miniatura y datos públicos de un clip de Kick (?id=clip_XXXX). Se guarda 7 días en la caché del borde.
// Si Kick no responde a los servidores de Cloudflare, devuelve {ok:false} y la página usa su portada de respaldo.
const resp = (o, seg) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + seg } });
export async function onRequestGet({ request, waitUntil }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^clip_[A-Za-z0-9]{10,40}$/.test(id)) return resp({ ok: false, error: "id inválido" }, 3600);
  const c = caches.default, clave = new Request("https://cache.evilmonlive.local/kickclip/" + id);
  const hit = await c.match(clave); if (hit) return hit;
  let out = { ok: false };
  try {
    const r = await fetch("https://kick.com/api/v2/clips/" + id, { headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" } });
    if (r.ok) { const j = await r.json(), k = j.clip || {}; if (k.thumbnail_url) out = { ok: true, thumb: k.thumbnail_url, titulo: k.title || "", canal: (k.channel || {}).slug || "", dur: k.duration || 0 }; }
    else out = { ok: false, status: r.status };
  } catch (e) { out = { ok: false }; }
  const res = resp(out, out.ok ? 7 * 86400 : 3600);
  waitUntil(c.put(clave, res.clone()));
  return res;
}
