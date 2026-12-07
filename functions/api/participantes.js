import { cargarParticipantes } from "../../lib/participantes.js";
import { conCache } from "../../lib/cache.js";
export async function onRequestGet({ env, request }) {
  const participantes = await conCache("participantes", 60, () => cargarParticipantes(env, request.url));
  return new Response(JSON.stringify({ participantes }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20", "Access-Control-Allow-Origin": "*" },
  });
}
