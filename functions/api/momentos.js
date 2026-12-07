// Lista pública de Mejores momentos. Vive en Cloudflare KV (clave "momentos") para que el panel privado
// pueda borrar, editar y reordenar. La primera vez se llena desde sitio/momentos.json (+ aprobados antiguos "pub:").
import { cargarMomentos } from "../../lib/momentos.js";
import { conCache } from "../../lib/cache.js";

export async function onRequestGet({ env, request }) {
  if (!env.BUZON) return new Response(JSON.stringify({ error: "sin almacenamiento" }), { status: 503 });
  const m = await conCache("momentos", 45, () => cargarMomentos(env, request.url));
  return new Response(JSON.stringify(m), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=15" },
  });
}
