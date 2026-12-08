// Historial de equipos enviados por la comunidad (D1, binding STATS): quién envió, para quién y qué pasó con él.
// Solo guarda el resumen (no la lista de Pokémon), así pesa poquísimo.
let listo = false;
async function preparar(db) {
  if (listo) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS eqlog (id TEXT PRIMARY KEY, fecha TEXT, streamer TEXT, nombre TEXT, usuario TEXT, red TEXT, n INTEGER, estado TEXT, cuando TEXT)").run();
  listo = true;
}
export async function eqlogRegistrar(env, id, it) {
  const db = env.STATS; if (!db) return;
  try { await preparar(db);
    await db.prepare("INSERT OR IGNORE INTO eqlog (id, fecha, streamer, nombre, usuario, red, n, estado) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'pendiente')")
      .bind(id, it.fecha || new Date().toISOString(), it.streamer || "", it.nombre || "", it.usuario || "", it.red || "", (it.pk || []).length).run();
  } catch (e) {}
}
const ESTADOS = ["agregado", "usado", "reemplazado", "descartado"];
export async function eqlogMarcar(env, id, estado) {
  const db = env.STATS; if (!db || !ESTADOS.includes(estado)) return;
  try { await preparar(db); await db.prepare("UPDATE eqlog SET estado = ?2, cuando = ?3 WHERE id = ?1").bind(id, estado, new Date().toISOString()).run(); } catch (e) {}
}
export async function eqlogLeer(env, max = 200) {
  const db = env.STATS; if (!db) return [];
  try { await preparar(db); const r = await db.prepare("SELECT * FROM eqlog ORDER BY fecha DESC LIMIT ?1").bind(max).all(); return r.results || []; } catch (e) { return []; }
}
export async function eqlogBorrar(env, id) {
  const db = env.STATS; if (!db) return;
  try { await preparar(db); await db.prepare("DELETE FROM eqlog WHERE id = ?1").bind(id).run(); } catch (e) {}
}
