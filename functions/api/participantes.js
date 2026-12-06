import { cargarParticipantes } from "../../lib/participantes.js";
export async function onRequestGet({ env, request }) {
  const participantes = await cargarParticipantes(env, request.url);
  return new Response(JSON.stringify({ participantes }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20", "Access-Control-Allow-Origin": "*" },
  });
}
