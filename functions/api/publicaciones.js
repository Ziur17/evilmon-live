import { cargarPublicaciones } from "../../lib/publicaciones.js";
import { conCache } from "../../lib/cache.js";
export async function onRequestGet({ env }) {
  const publicaciones = await conCache("publicaciones", 60, () => cargarPublicaciones(env));
  return new Response(JSON.stringify({ publicaciones }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" } });
}
