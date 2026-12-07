// Compartido entre funciones de Cloudflare: lista de Mejores momentos guardada en KV.
export async function cargarMomentos(env, origen) {
  let m = await env.BUZON.get("momentos", "json");
  if (m) {
    // v3 (una sola vez): corrige el orden (lo último publicado va primero) y pasa los verticales de Eufonia a "Otros".
    // Desde v3 el panel guarda siempre ver:3, así que esto no vuelve a invertir nada.
    if (!m.ver || m.ver < 3) {
      const vertical = o => /shorts\/|tiktok\.com|instagram\.com|vm\.tiktok/i.test(String(o.url || ""));
      const eufV = (m.eufonia || []).filter(vertical);
      m.eufonia = (m.eufonia || []).filter(o => !vertical(o));
      m.otros = [...eufV, ...(m.otros || []).slice().reverse()];
      m.ver = 3;
      await env.BUZON.put("momentos", JSON.stringify(m));
    }
    return m;
  }
  let base = { eufonia: [], otros: [] };
  try { base = await (await fetch(new URL("/momentos.json", origen))).json(); } catch (e) {}
  const viejos = [];
  let cursor;
  do {
    const r = await env.BUZON.list({ prefix: "pub:", cursor });
    for (const k of r.keys) if (k.metadata) viejos.push(k.metadata);
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  m = { eufonia: base.eufonia || [], otros: [...viejos, ...(base.otros || [])], ocultos: [], ver: 3 };
  await env.BUZON.put("momentos", JSON.stringify(m));
  return m;
}

