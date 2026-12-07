// Cartas subidas desde el panel (guardadas en KV como "carta:slug").
export async function onRequestGet({ env, params, request }) {
  const slug = String(params.slug || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!env.BUZON || !slug) return new Response("no", { status: 404 });
  // Se guarda en la caché del borde: así cada imagen se lee de KV una vez por día y no en cada visita.
  const c = caches.default, req = new Request("https://cache.evilmonlive.local/carta/" + slug + "?" + new URL(request.url).search);
  const hit = await c.match(req); if (hit) return hit;
  const { value, metadata } = await env.BUZON.getWithMetadata("carta:" + slug, "arrayBuffer");
  if (!value) return new Response("no", { status: 404 });
  const r = new Response(value, { headers: { "Content-Type": (metadata && metadata.tipo) || "image/webp", "Cache-Control": "public, max-age=86400" } });
  await c.put(req, r.clone()); return r;
}
