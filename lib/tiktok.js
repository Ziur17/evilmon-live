// TikTok ya no manda título, autor ni miniatura en su oEmbed: se leen de la página del video
// (bloque JSON __UNIVERSAL_DATA_FOR_REHYDRATION__). Si TikTok no responde, devuelve null y todo sigue como antes.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

// Descripción sin hashtags (y sin espacios de sobra)
export const sinHashtags = t => String(t || "").replace(/(^|\s)#[^\s#]+/g, " ").replace(/\s+/g, " ").trim();

export async function tiktokDatos(url) {
  try {
    const x = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "es,en;q=0.8", Accept: "text/html" }, redirect: "follow" });
    if (!x.ok) return null;
    const html = await x.text();
    const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) return null;
    const j = JSON.parse(m[1]);
    const it = ((((j || {}).__DEFAULT_SCOPE__ || {})["webapp.video-detail"] || {}).itemInfo || {}).itemStruct;
    if (!it) return null;
    const a = it.author || {}, v = it.video || {};
    return { desc: String(it.desc || ""), usuario: a.uniqueId ? "@" + a.uniqueId : "", autor: a.nickname || "", miniatura: v.cover || v.originCover || "",
      vertical: !(v.width && v.height) || +v.height >= +v.width };
  } catch (e) { return null; }
}
