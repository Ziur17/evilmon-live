// Lista de participantes editable desde el panel (KV "participantes"). La primera vez se copia de sitio/participantes.json.
export async function cargarParticipantes(env, origen) {
  if (env.BUZON) {
    const m = await env.BUZON.get("participantes", "json");
    if (m && Array.isArray(m)) return m;
  }
  const base = await (await fetch(new URL("/participantes.json", origen))).json();
  const lista = base.participantes || [];
  if (env.BUZON) await env.BUZON.put("participantes", JSON.stringify(lista));
  return lista;
}
