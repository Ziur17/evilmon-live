// Mejores publicaciones (fan arts, memes, capturas de Instagram/Twitter…). Vive en KV "publicaciones"; las imágenes en "carta:pub-…".
export async function cargarPublicaciones(env) {
  if (!env.BUZON) return [];
  const m = await env.BUZON.get("publicaciones", "json");
  return Array.isArray(m) ? m : [];
}
