// Copia de los envíos pendientes en D1 (binding STATS). La lista de KV tarda hasta ~60 s en mostrar lo nuevo;
// D1 se lee al instante, así el admin ve el envío apenas llega el aviso. KV sigue siendo donde vive el envío.
let listo = false;
async function preparar(db) { if (listo) return; await db.prepare("CREATE TABLE IF NOT EXISTS buzon (id TEXT PRIMARY KEY, datos TEXT, fecha TEXT)").run(); listo = true; }
export async function buzonGuardar(env, id, item) {
  const db = env.STATS; if (!db) return;
  try { await preparar(db); await db.prepare("INSERT OR REPLACE INTO buzon (id, datos, fecha) VALUES (?1, ?2, ?3)").bind(id, JSON.stringify(item), item.fecha || new Date().toISOString()).run(); } catch (e) {}
}
export async function buzonBorrar(env, id) {
  const db = env.STATS; if (!db) return;
  try { await preparar(db); await db.prepare("DELETE FROM buzon WHERE id = ?1").bind(id).run(); } catch (e) {}
}
export async function buzonUno(env, id) {
  const db = env.STATS; if (!db) return null;
  try { await preparar(db); const r = await db.prepare("SELECT datos FROM buzon WHERE id = ?1").bind(id).first(); return r ? JSON.parse(r.datos) : null; } catch (e) { return null; }
}
export async function buzonLeer(env, prefix) {
  const db = env.STATS; if (!db) return [];
  try { await preparar(db); const r = await db.prepare("SELECT id, datos FROM buzon WHERE id LIKE ?1 ORDER BY fecha DESC LIMIT 500").bind(prefix + "%").all();
    return (r.results || []).map(x => { try { return { ...JSON.parse(x.datos), id: x.id }; } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; }
}
