// Panel privado: solo con la contraseña ADMIN_CLAVE (secreto en Cloudflare).
// GET  -> lista pendientes, publicados y sugerencias
// POST {accion, id, datos} -> aprobar | borrar | editar | hecha
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

async function autorizado(request, env) {
  const dada = request.headers.get("X-Clave") || "";
  if (!env.ADMIN_CLAVE || !dada) return false;
  const a = new TextEncoder().encode(dada), b = new TextEncoder().encode(env.ADMIN_CLAVE);
  if (a.length !== b.length) { await new Promise(r => setTimeout(r, 400)); return false; }
  let x = 0; for (let i = 0; i < a.length; i++) x |= a[i] ^ b[i];
  if (x) await new Promise(r => setTimeout(r, 400));
  return x === 0;
}
async function listar(env, prefix) {
  const out = []; let cursor;
  do {
    const r = await env.BUZON.list({ prefix, cursor });
    for (const k of r.keys) out.push({ ...(k.metadata || {}), id: k.name });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}
const LIM = { url: 300, titulo: 120, streamer: 40, enviadoPor: 80 };

export async function onRequest({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  if (!(await autorizado(request, env))) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  if (request.method === "GET") {
    const [pend, pub, sug] = await Promise.all([listar(env, "env:"), listar(env, "pub:"), listar(env, "sug:")]);
    return resp({ ok: true, pend, pub, sug });
  }
  if (request.method !== "POST") return resp({ ok: false }, 405);
  const { accion, id, datos = {} } = await request.json().catch(() => ({}));
  if (!id || !/^(env|pub|sug):/.test(id)) return resp({ ok: false, error: "id inválido" }, 400);
  const actual = (await env.BUZON.getWithMetadata(id, "json")).value;
  if (!actual && accion !== "borrar") return resp({ ok: false, error: "Ya no existe" }, 404);
  const edit = {};
  for (const k of Object.keys(LIM)) if (datos[k] !== undefined) edit[k] = String(datos[k]).trim().slice(0, LIM[k]);

  if (accion === "borrar") { await env.BUZON.delete(id); return resp({ ok: true }); }
  if (accion === "hecha" && id.startsWith("sug:")) {
    const n = { ...actual, hecha: !actual.hecha }; await env.BUZON.put(id, JSON.stringify(n), { metadata: n }); return resp({ ok: true });
  }
  if (accion === "aprobar" && id.startsWith("env:")) {
    const credito = actual.propio && actual.nombre ? actual.nombre + (actual.usuario ? ` (${actual.usuario})` : "") : "";
    const pub = { url: actual.url, titulo: actual.titulo || "", streamer: actual.streamer || "", enviadoPor: credito, fecha: new Date().toISOString(), ...edit };
    const nid = "pub:" + id.slice(4);
    await env.BUZON.put(nid, JSON.stringify(pub), { metadata: pub });
    await env.BUZON.delete(id);
    return resp({ ok: true, id: nid });
  }
  if (accion === "editar") {
    const n = { ...actual, ...edit }; await env.BUZON.put(id, JSON.stringify(n), { metadata: n }); return resp({ ok: true });
  }
  return resp({ ok: false, error: "acción no válida" }, 400);
}
