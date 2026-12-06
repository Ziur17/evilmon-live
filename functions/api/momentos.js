// Momentos aprobados desde el buzón (públicos). Se suman a "Otros mejores momentos" de momentos.json.
export async function onRequestGet({ env }) {
  const items = [];
  if (env.BUZON) {
    let cursor;
    do {
      const r = await env.BUZON.list({ prefix: "pub:", cursor });
      for (const k of r.keys) if (k.metadata) items.push({ ...k.metadata, id: k.name });
      cursor = r.list_complete ? null : r.cursor;
    } while (cursor);
  }
  return new Response(JSON.stringify({ otros: items }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=30" },
  });
}
