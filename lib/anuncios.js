// Anuncios editables desde el panel (KV "anuncios"). La primera vez se copian de sitio/anuncios.json.
export async function cargarAnuncios(env, origen) {
  if (env.BUZON) {
    const m = await env.BUZON.get("anuncios", "json");
    if (m && Array.isArray(m)) return m;
  }
  let lista = [];
  try { lista = (await (await fetch(new URL("/anuncios.json", origen))).json()).anuncios || []; } catch (e) {}
  if (env.BUZON) await env.BUZON.put("anuncios", JSON.stringify(lista));
  return lista;
}
