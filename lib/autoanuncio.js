// Anuncio automático cuando Eufonia Studio sube un video de "Mejores momentos".
// Se publica una sola vez por video (D1: tabla anuncio_yt) y avisa a los fans que activaron anuncios.
import { cargarAnuncios } from "./anuncios.js";
import { borrarCache } from "./cache.js";
import { avisarAnuncio } from "./fans.js";
export async function anunciarMomentos(env, datos, origen) {
  const db = env.STATS; if (!db || !env.BUZON || !datos) return;
  try {
    const yt = Array.isArray(datos.youtube) ? datos.youtube : (datos.youtube && datos.youtube.videos) || [];
    const hace3d = Date.now() - 3 * 864e5;
    const nuevos = yt.filter(v => v && v.id && /mejores momentos/i.test(v.titulo || "") && !v.short && Date.parse(v.fecha) > hace3d);
    if (!nuevos.length) return;
    await db.prepare("CREATE TABLE IF NOT EXISTS anuncio_yt (id TEXT PRIMARY KEY, fecha TEXT)").run();
    for (const v of nuevos) {
      const r = await db.prepare("INSERT OR IGNORE INTO anuncio_yt (id, fecha) VALUES (?1, ?2)").bind(v.id, new Date().toISOString()).run();
      if (!r.meta || !r.meta.changes) continue; // ya se anunció (o lo está anunciando otro servidor)
      const dia = ((v.titulo || "").match(/d[ií]a\s*(\d+)/i) || [])[1];
      const ec = new Date(Date.parse(v.fecha) - 5 * 3600e3).toISOString().slice(0, 16); // hora de Ecuador, como los demás anuncios
      const a = {
        id: "yt-" + v.id.replace(/[^a-z0-9_-]/gi, ""), fecha: ec,
        titulo: `Mejores momentos de EvilMon${dia ? " · Día " + dia : ""}`,
        texto: `Mira los mejores momentos ${dia ? "del Día " + dia + " " : ""}de la serie en el canal de Eufonia Studio.`,
        imagen: "",
        enlaces: [{ tipo: "youtube", texto: "Eufonia Studio", url: "https://www.youtube.com/watch?v=" + v.id }],
      };
      const lista = await cargarAnuncios(env, origen);
      if (lista.some(x => x.id === a.id)) continue;
      lista.unshift(a); lista.sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)));
      await env.BUZON.put("anuncios", JSON.stringify(lista.slice(0, 200))); await borrarCache("anuncios");
      await avisarAnuncio(env, a);
    }
  } catch (e) {}
}
