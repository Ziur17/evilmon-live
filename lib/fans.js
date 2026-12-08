// Avisos push para los fans: "avísame cuando X entre en vivo" y anuncios nuevos.
// Suscripciones en D1 (STATS), tabla push_fans. Qué directos ya se avisaron: tabla push_vivo (slug|inicio).
import { vapid, enviarUno } from "./push.js";
let listo = false;
async function preparar(db) {
  if (listo) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS push_fans (endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, canales TEXT, anuncios INTEGER, fecha TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS push_vivo (clave TEXT PRIMARY KEY, fecha TEXT)"),
  ]);
  listo = true;
}
export async function guardarFan(env, sub, canales, anuncios) {
  const db = env.STATS; await preparar(db);
  const c = canales === "*" ? "*" : JSON.stringify([...new Set((canales || []).map(x => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, "")).filter(Boolean))].slice(0, 120));
  await db.prepare("INSERT INTO push_fans (endpoint, p256dh, auth, canales, anuncios, fecha) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (endpoint) DO UPDATE SET p256dh = ?2, auth = ?3, canales = ?4, anuncios = ?5, fecha = ?6")
    .bind(sub.endpoint, sub.keys.p256dh, sub.keys.auth, c, anuncios ? 1 : 0, new Date().toISOString()).run();
}
export async function quitarFan(env, endpoint) { const db = env.STATS; await preparar(db); await db.prepare("DELETE FROM push_fans WHERE endpoint = ?1").bind(endpoint).run(); }
export async function contarFans(env) { try { const db = env.STATS; await preparar(db); const r = await db.prepare("SELECT COUNT(*) AS c FROM push_fans").first(); return (r && r.c) || 0; } catch (e) { return 0; } }

async function enviarA(env, lista) { // lista: [{fan, msg}]
  const v = await vapid(env), muertos = []; let ok = 0;
  for (let i = 0; i < lista.length; i += 25) {
    await Promise.all(lista.slice(i, i + 25).map(async ({ fan, msg }) => {
      try { const st = await enviarUno(v, { endpoint: fan.endpoint, keys: { p256dh: fan.p256dh, auth: fan.auth } }, msg); if (st === 404 || st === 410) muertos.push(fan.endpoint); else if (st < 300) ok++; } catch (e) {}
    }));
  }
  if (muertos.length) { const db = env.STATS; await db.batch(muertos.map(e => db.prepare("DELETE FROM push_fans WHERE endpoint = ?1").bind(e))); }
  return ok;
}
// Se llama cada vez que /api/vivo lee Kick (~1 vez por minuto). Avisa solo una vez por directo.
export async function detectarVivos(env, datos) {
  const db = env.STATS; if (!db || !datos || !datos.canales) return;
  try {
    await preparar(db);
    const vivos = Object.entries(datos.canales).filter(([, c]) => c.vivo).map(([s, c]) => ({ s, c, clave: s + "|" + (c.inicio || "").slice(0, 16) }));
    const hay = await db.prepare("SELECT COUNT(*) AS c FROM push_vivo").first();
    const ahora = new Date().toISOString();
    if (!hay || !hay.c) { // primera vez: se anotan los que ya estaban en vivo sin avisar
      if (vivos.length) await db.batch(vivos.map(x => db.prepare("INSERT OR IGNORE INTO push_vivo (clave, fecha) VALUES (?1, ?2)").bind(x.clave, ahora)));
      else await db.prepare("INSERT OR IGNORE INTO push_vivo (clave, fecha) VALUES ('inicio', ?1)").bind(ahora).run();
      return;
    }
    if (!vivos.length) return;
    const res = await db.batch(vivos.map(x => db.prepare("INSERT OR IGNORE INTO push_vivo (clave, fecha) VALUES (?1, ?2)").bind(x.clave, ahora)));
    const nuevos = vivos.filter((x, i) => res[i] && res[i].meta && res[i].meta.changes > 0); // solo quien lo insertó avisa (sin duplicados)
    if (Math.random() < 0.02) await db.prepare("DELETE FROM push_vivo WHERE fecha < ?1 AND clave != 'inicio'").bind(new Date(Date.now() - 3 * 864e5).toISOString()).run();
    if (!nuevos.length) return;
    const fans = (await db.prepare("SELECT * FROM push_fans").all()).results || [];
    const lista = [];
    for (const fan of fans) {
      let sig = null; if (fan.canales !== "*") { try { sig = new Set(JSON.parse(fan.canales || "[]")); } catch (e) { sig = new Set(); } }
      const suyos = nuevos.filter(x => !sig || sig.has(x.s)); if (!suyos.length) continue;
      const nom = x => x.c.nombre || x.s;
      const msg = suyos.length === 1
        ? { titulo: `🔴 ${nom(suyos[0])} está en vivo`, cuerpo: suyos[0].c.titulo || "EvilMon en Kick", url: "https://kick.com/" + suyos[0].s, tag: "vivo-" + suyos[0].s, icono: suyos[0].c.foto || "" }
        : { titulo: `🔴 ${suyos.slice(0, 2).map(nom).join(" y ")}${suyos.length > 2 ? ` y ${suyos.length - 2} más` : ""} están en vivo`, cuerpo: "Míralos en EvilMon Live", url: "/#vivo", tag: "vivo-varios" };
      lista.push({ fan, msg });
    }
    if (lista.length) await enviarA(env, lista);
  } catch (e) {}
}
export async function avisarAnuncio(env, a) {
  const db = env.STATS; if (!db) return;
  try { await preparar(db); const fans = (await db.prepare("SELECT * FROM push_fans WHERE anuncios = 1").all()).results || [];
    await enviarA(env, fans.map(fan => ({ fan, msg: { titulo: "📢 " + (a.titulo || "Nuevo anuncio de EvilMon"), cuerpo: String(a.texto || "").slice(0, 160), url: "/#anuncios", tag: "anuncio" } }))); } catch (e) {}
}
