import { cargarHorario } from "../../lib/horario.js";
export async function onRequestGet({ env }) {
  const h = await cargarHorario(env);
  return new Response(JSON.stringify(h), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" } });
}
