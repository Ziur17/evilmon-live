import { respDeToks } from "../../lib/respuestas.js";
// El navegador de quien envió sugerencias pregunta si ya le respondieron (manda sus claves secretas).
export async function onRequestPost({ request, env }) {
  let d = {}; try { d = await request.json(); } catch (e) {}
  const toks = (Array.isArray(d.toks) ? d.toks : []).map(String).filter(t => /^[a-z0-9]{16,40}$/.test(t)).slice(0, 50);
  const r = await respDeToks(env, toks);
  return new Response(JSON.stringify({ ok: true, respuestas: r }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
