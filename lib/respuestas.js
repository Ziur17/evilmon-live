// Respuestas a sugerencias (D1, binding STATS). tok = clave secreta que guarda el navegador de quien envió la sugerencia.
let listo = false;
async function preparar(db) { if (listo) return; await db.prepare("CREATE TABLE IF NOT EXISTS sugresp (id TEXT PRIMARY KEY, tok TEXT, sub TEXT, comentario TEXT, respuesta TEXT, img TEXT, fecha TEXT, resp_fecha TEXT)").run(); listo = true; }
export async function respRegistrar(env, id, tok, sub, comentario) {
  const db = env.STATS; if (!db) return;
  try { await preparar(db); await db.prepare("INSERT OR IGNORE INTO sugresp (id, tok, sub, comentario, fecha) VALUES (?1, ?2, ?3, ?4, ?5)").bind(id, tok || "", sub ? JSON.stringify(sub) : "", comentario || "", new Date().toISOString()).run(); } catch (e) {}
}
export async function respGuardar(env, id, texto, img) {
  const db = env.STATS; if (!db) return null;
  await preparar(db);
  await db.prepare("INSERT INTO sugresp (id, respuesta, img, resp_fecha, fecha) VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT (id) DO UPDATE SET respuesta = ?2, img = ?3, resp_fecha = ?4").bind(id, texto, img || "", new Date().toISOString()).run();
  return await db.prepare("SELECT * FROM sugresp WHERE id = ?1").bind(id).first();
}
export async function respDeIds(env, ids) {
  const db = env.STATS; if (!db || !ids.length) return {};
  try { await preparar(db); const out = {};
    for (let i = 0; i < ids.length; i += 90) { const parte = ids.slice(i, i + 90); const r = await db.prepare(`SELECT id, tok, sub, respuesta, img, resp_fecha FROM sugresp WHERE id IN (${parte.map((_, k) => "?" + (k + 1)).join(",")})`).bind(...parte).all();
      for (const x of (r.results || [])) out[x.id] = { tieneTok: !!x.tok, tieneSub: !!x.sub, respuesta: x.respuesta || "", img: x.img || "", fecha: x.resp_fecha || "" }; }
    return out; } catch (e) { return {}; }
}
export async function respDeToks(env, toks) {
  const db = env.STATS; if (!db || !toks.length) return [];
  try { await preparar(db); const r = await db.prepare(`SELECT tok, comentario, respuesta, img, resp_fecha FROM sugresp WHERE respuesta IS NOT NULL AND respuesta != '' AND tok IN (${toks.map((_, k) => "?" + (k + 1)).join(",")})`).bind(...toks).all(); return r.results || []; } catch (e) { return []; }
}
export async function respBorrar(env, id) {
  const db = env.STATS; if (!db) return null;
  try { await preparar(db); const x = await db.prepare("SELECT img FROM sugresp WHERE id = ?1").bind(id).first(); await db.prepare("DELETE FROM sugresp WHERE id = ?1").bind(id).run(); return x; } catch (e) { return null; }
}
