import { cargarMomentos } from "../../lib/momentos.js";
import { cargarParticipantes } from "../../lib/participantes.js";
import { cargarAnuncios } from "../../lib/anuncios.js";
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
const LIM = { url: 300, titulo: 120, streamer: 40, enviadoPor: 80, red: 20 };

export async function onRequest({ request, env }) {
  if (!env.BUZON) return resp({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  if (!(await autorizado(request, env))) return resp({ ok: false, error: "Contraseña incorrecta" }, 401);
  if (request.method === "GET") {
    const [pend, sug, momentos, participantes, anuncios] = await Promise.all([listar(env, "env:"), listar(env, "sug:"), cargarMomentos(env, request.url), cargarParticipantes(env, request.url), cargarAnuncios(env, request.url)]);
    return resp({ ok: true, pend, sug, momentos, participantes, anuncios });
  }
  if (request.method !== "POST") return resp({ ok: false }, 405);
  const { accion, id, datos = {} } = await request.json().catch(() => ({}));
  if (accion === "guardarParticipantes") {
    const CP = ["slug", "nombre", "x", "youtube", "tiktok", "instagram", "carta", "num"];
    const vistos = new Set();
    const lista = (Array.isArray(datos.participantes) ? datos.participantes : []).slice(0, 300).map(o => {
      const n = {}; for (const k of CP) if (o && o[k] !== undefined && o[k] !== "") n[k] = k === "num" ? Number(o[k]) || 0 : String(o[k]).trim().slice(0, 200);
      n.slug = String(n.slug || "").toLowerCase().replace(/^https?:\/\/(www\.)?kick\.com\//, "").replace(/[^a-z0-9_-]/g, ""); return n;
    }).filter(o => o.slug && !vistos.has(o.slug) && vistos.add(o.slug));
    if (!lista.length) return resp({ ok: false, error: "La lista no puede quedar vacía" }, 400);
    await env.BUZON.put("participantes", JSON.stringify(lista));
    return resp({ ok: true });
  }
  if (accion === "guardarAnuncios") {
    const lista = (Array.isArray(datos.anuncios) ? datos.anuncios : []).slice(0, 200).map(o => ({
      id: String(o.id || Date.now()).replace(/[^a-z0-9_-]/gi, "").slice(0, 60) || String(Date.now()),
      fecha: String(o.fecha || "").slice(0, 30),
      titulo: String(o.titulo || "").trim().slice(0, 150),
      texto: String(o.texto || "").trim().slice(0, 3000),
      imagen: String(o.imagen || "").trim().slice(0, 300),
      enlaces: (Array.isArray(o.enlaces) ? o.enlaces : []).slice(0, 10)
        .map(l => ({ tipo: String(l.tipo || "web").slice(0, 20), texto: String(l.texto || "").trim().slice(0, 60), url: String(l.url || "").trim().slice(0, 500) }))
        .filter(l => /^https?:\/\//i.test(l.url)),
    })).filter(o => o.titulo || o.texto);
    lista.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    await env.BUZON.put("anuncios", JSON.stringify(lista));
    return resp({ ok: true, anuncios: lista });
  }
  if (accion === "subirCarta") {
    const slug = String(datos.slug || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
    if (!slug || !m) return resp({ ok: false, error: "Imagen inválida" }, 400);
    const bin = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    if (bin.length > 1500000) return resp({ ok: false, error: "Imagen muy pesada" }, 400);
    await env.BUZON.put("carta:" + slug, bin, { metadata: { tipo: m[1] } });
    return resp({ ok: true, url: "/api/carta/" + slug + "?v=" + Date.now() });
  }
  if (accion === "guardarMomentos") {
    const CAMPOS = ["url", "titulo", "streamer", "enviadoPor", "red", "fecha", "autor", "prueba", "propietario", "propNombre"];
    const lim = arr => (Array.isArray(arr) ? arr : []).slice(0, 5000).filter(o => o && /^https?:\/\//.test(String(o.url || ""))).map(o => {
      const n = {}; for (const k of CAMPOS) if (o[k] !== undefined && o[k] !== "") n[k] = (k === "prueba" || k === "propietario") ? !!o[k] : String(o[k]).slice(0, 300); return n; });
    const m = { eufonia: lim(datos.eufonia), otros: lim(datos.otros), ocultos: (Array.isArray(datos.ocultos) ? datos.ocultos : []).map(String).slice(0, 5000) };
    await env.BUZON.put("momentos", JSON.stringify(m));
    return resp({ ok: true });
  }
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
    const credito = actual.propio ? (actual.usuario || actual.nombre || "") : "";
    const pub = { url: actual.url, titulo: actual.titulo || "", streamer: actual.streamer || "", enviadoPor: credito, red: actual.red || "", fecha: new Date().toISOString(), ...edit };
    const m = await cargarMomentos(env, request.url);
    m.otros = [pub, ...(m.otros || [])];
    await env.BUZON.put("momentos", JSON.stringify(m));
    await env.BUZON.delete(id);
    return resp({ ok: true });
  }
  if (accion === "editar") {
    const n = { ...actual, ...edit }; await env.BUZON.put(id, JSON.stringify(n), { metadata: n }); return resp({ ok: true });
  }
  return resp({ ok: false, error: "acción no válida" }, 400);
}
