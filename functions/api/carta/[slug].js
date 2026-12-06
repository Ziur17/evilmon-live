// Cartas subidas desde el panel (guardadas en KV como "carta:slug").
export async function onRequestGet({ env, params }) {
  const slug = String(params.slug || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!env.BUZON || !slug) return new Response("no", { status: 404 });
  const { value, metadata } = await env.BUZON.getWithMetadata("carta:" + slug, "arrayBuffer");
  if (!value) return new Response("no", { status: 404 });
  return new Response(value, { headers: { "Content-Type": (metadata && metadata.tipo) || "image/webp", "Cache-Control": "public, max-age=86400" } });
}
