// Caché en el borde de Cloudflare (gratis) para no leer KV en cada visita.
// El plan gratis de KV permite 100 000 lecturas al día: con miles de visitas, leer KV en cada una lo agota.
const url = k => new Request("https://cache.evilmonlive.local/" + encodeURIComponent(k));
export async function conCache(clave, seg, leer) {
  const c = caches.default, req = url(clave);
  try { const r = await c.match(req); if (r) return await r.json(); } catch (e) {}
  const v = await leer();
  try { await c.put(req, new Response(JSON.stringify(v), { headers: { "Cache-Control": "max-age=" + seg } })); } catch (e) {}
  return v;
}
export async function borrarCache(...claves) { for (const k of claves) { try { await caches.default.delete(url(k)); } catch (e) {} } }
