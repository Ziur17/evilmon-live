import { cargarAnuncios } from "../../lib/anuncios.js";
export async function onRequestGet({ env, request }) {
  const anuncios = await cargarAnuncios(env, request.url);
  return new Response(JSON.stringify({ anuncios }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" },
  });
}
