// Estadísticas anónimas: cuenta eventos por día en D1 (binding STATS). Sin datos personales ni IP.
let listo = false;
async function preparar(db) {
  if (listo) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS contadores (dia TEXT, clave TEXT, n INTEGER, PRIMARY KEY (dia, clave))"),
    db.prepare("CREATE TABLE IF NOT EXISTS sesiones (id TEXT PRIMARY KEY, visto INTEGER)"),
  ]);
  listo = true;
}
// Los códigos de clip distinguen mayúsculas (ej. YouTube): esos no se pasan a minúsculas.
const limpiar = t => { t = String(t || ""); return /^clip:/i.test(t) ? "clip:" + t.slice(5).replace(/[^A-Za-z0-9_:.\-]/g, "").slice(0, 110) : t.toLowerCase().replace(/[^a-z0-9_:.\-\/@]/g, "").slice(0, 120); };
export async function onRequestPost({ env, request }) {
  const db = env.STATS;
  if (!db) return new Response(null, { status: 204 });
  try {
    await preparar(db);
    const j = await request.json();
    const dia = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); // hora de Ecuador
    const evs = (Array.isArray(j.e) ? j.e : []).slice(0, 40).map(limpiar).filter(Boolean);
    const sid = String(j.s || "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
    if (evs.includes("vista")) {
      const pais = limpiar((request.cf && request.cf.country) || "xx");
      evs.push("pais:" + pais);
    }
    const st = [];
    const cuenta = {};
    for (const k of evs) cuenta[k] = (cuenta[k] || 0) + 1;
    for (const [k, n] of Object.entries(cuenta))
      st.push(db.prepare("INSERT INTO contadores (dia, clave, n) VALUES (?1, ?2, ?3) ON CONFLICT (dia, clave) DO UPDATE SET n = n + ?3").bind(dia, k, n));
    if (sid) {
      const ahora = Math.floor(Date.now() / 1000);
      st.push(db.prepare("INSERT INTO sesiones (id, visto) VALUES (?1, ?2) ON CONFLICT (id) DO UPDATE SET visto = ?2").bind(sid, ahora));
    }
    if (st.length) await db.batch(st);
    if (sid && Math.random() < 0.3) {
      const ahora = Math.floor(Date.now() / 1000);
      const r = await db.prepare("SELECT COUNT(*) AS c FROM sesiones WHERE visto > ?1").bind(ahora - 300).first();
      const c = (r && r.c) || 0;
      await db.batch([
        db.prepare("INSERT INTO contadores (dia, clave, n) VALUES (?1, 'pico', ?2) ON CONFLICT (dia, clave) DO UPDATE SET n = MAX(n, ?2)").bind(dia, c),
      ]);
      if (Math.random() < 0.1) await db.prepare("DELETE FROM sesiones WHERE visto < ?1").bind(ahora - 3600).run();
    }
  } catch (e) {}
  return new Response(null, { status: 204 });
}
export async function leerEstadisticas(env) {
  const db = env.STATS;
  if (!db) return { activo: false };
  await preparar(db);
  const ahora = Math.floor(Date.now() / 1000);
  const [filas, on] = await Promise.all([
    db.prepare("SELECT dia, clave, n FROM contadores ORDER BY dia").all(),
    db.prepare("SELECT COUNT(*) AS c FROM sesiones WHERE visto > ?1").bind(ahora - 300).first(),
  ]);
  return { activo: true, filas: filas.results || [], conectados: (on && on.c) || 0 };
}
