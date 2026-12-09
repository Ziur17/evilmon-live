var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/bundle-7Iy2a4/strip-cf-connecting-ip-header.js
function stripCfConnectingIPHeader(input, init) {
  const request = new Request(input, init);
  request.headers.delete("CF-Connecting-IP");
  return request;
}
__name(stripCfConnectingIPHeader, "stripCfConnectingIPHeader");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    return Reflect.apply(target, thisArg, [
      stripCfConnectingIPHeader.apply(null, argArray)
    ]);
  }
});

// .wrangler/tmp/pages-ezaAXH/functionsWorker-0.9550683712629959.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
function stripCfConnectingIPHeader2(input, init) {
  const request = new Request(input, init);
  request.headers.delete("CF-Connecting-IP");
  return request;
}
__name(stripCfConnectingIPHeader2, "stripCfConnectingIPHeader");
__name2(stripCfConnectingIPHeader2, "stripCfConnectingIPHeader");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    return Reflect.apply(target, thisArg, [
      stripCfConnectingIPHeader2.apply(null, argArray)
    ]);
  }
});
async function onRequestGet({ env, params, request }) {
  const slug = String(params.slug || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!env.BUZON || !slug)
    return new Response("no", { status: 404 });
  const c = caches.default, req = new Request("https://cache.evilmonlive.local/carta/" + slug + "?" + new URL(request.url).search);
  const hit = await c.match(req);
  if (hit)
    return hit;
  const { value, metadata } = await env.BUZON.getWithMetadata("carta:" + slug, "arrayBuffer");
  if (!value)
    return new Response("no", { status: 404 });
  const r = new Response(value, { headers: { "Content-Type": metadata && metadata.tipo || "image/webp", "Cache-Control": "public, max-age=86400" } });
  await c.put(req, r.clone());
  return r;
}
__name(onRequestGet, "onRequestGet");
__name2(onRequestGet, "onRequestGet");
async function cargarAnuncios(env, origen) {
  if (env.BUZON) {
    const m = await env.BUZON.get("anuncios", "json");
    if (m && Array.isArray(m))
      return m;
  }
  let lista = [];
  try {
    lista = (await (await fetch(new URL("/anuncios.json", origen))).json()).anuncios || [];
  } catch (e) {
  }
  if (env.BUZON)
    await env.BUZON.put("anuncios", JSON.stringify(lista));
  return lista;
}
__name(cargarAnuncios, "cargarAnuncios");
__name2(cargarAnuncios, "cargarAnuncios");
var url = /* @__PURE__ */ __name2((k) => new Request("https://cache.evilmonlive.local/" + encodeURIComponent(k)), "url");
async function conCache(clave, seg, leer) {
  const c = caches.default, req = url(clave);
  try {
    const r = await c.match(req);
    if (r)
      return await r.json();
  } catch (e) {
  }
  const v = await leer();
  try {
    await c.put(req, new Response(JSON.stringify(v), { headers: { "Cache-Control": "max-age=" + seg } }));
  } catch (e) {
  }
  return v;
}
__name(conCache, "conCache");
__name2(conCache, "conCache");
async function borrarCache(...claves) {
  for (const k of claves) {
    try {
      await caches.default.delete(url(k));
    } catch (e) {
    }
  }
}
__name(borrarCache, "borrarCache");
__name2(borrarCache, "borrarCache");
async function onRequestGet2({ env, request }) {
  const anuncios = await conCache("anuncios", 60, () => cargarAnuncios(env, request.url));
  return new Response(JSON.stringify({ anuncios }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" }
  });
}
__name(onRequestGet2, "onRequestGet2");
__name2(onRequestGet2, "onRequestGet");
var te = new TextEncoder();
var b64u = /* @__PURE__ */ __name2((buf) => {
  let s = "";
  for (const b of new Uint8Array(buf))
    s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}, "b64u");
var deB64u = /* @__PURE__ */ __name2((str) => {
  str = String(str).replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4)
    str += "=";
  const bin = atob(str);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++)
    u[i] = bin.charCodeAt(i);
  return u;
}, "deB64u");
var junta = /* @__PURE__ */ __name2((...ps) => {
  const n = ps.reduce((a, p) => a + p.length, 0), u = new Uint8Array(n);
  let o = 0;
  for (const p of ps) {
    u.set(p, o);
    o += p.length;
  }
  return u;
}, "junta");
async function vapid(env) {
  let v = await env.BUZON.get("push:vapid", "json");
  if (v && v.jwk && v.pub)
    return v;
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", k.privateKey), pub = b64u(await crypto.subtle.exportKey("raw", k.publicKey));
  v = { jwk, pub };
  await env.BUZON.put("push:vapid", JSON.stringify(v));
  return v;
}
__name(vapid, "vapid");
__name2(vapid, "vapid");
async function leerSubs(env) {
  return await env.BUZON.get("push:subs", "json") || [];
}
__name(leerSubs, "leerSubs");
__name2(leerSubs, "leerSubs");
async function guardarSubs(env, subs) {
  await env.BUZON.put("push:subs", JSON.stringify(subs.slice(-15)));
}
__name(guardarSubs, "guardarSubs");
__name2(guardarSubs, "guardarSubs");
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
__name(hkdf, "hkdf");
__name2(hkdf, "hkdf");
async function cifrar(sub, texto) {
  const uaPub = deB64u(sub.keys.p256dh), auth = deB64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const secreto = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, secreto, junta(te.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, junta(te.encode(texto), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return junta(salt, rs, new Uint8Array([asPub.length]), asPub, cif);
}
__name(cifrar, "cifrar");
__name2(cifrar, "cifrar");
async function jwt(v, aud) {
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const cuerpo = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub: "mailto:admin@evilmonlive.com" })));
  const k = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(cab + "." + cuerpo));
  return cab + "." + cuerpo + "." + b64u(firma);
}
__name(jwt, "jwt");
__name2(jwt, "jwt");
async function enviarUno(v, s, msg) {
  const u = new URL(s.endpoint), cuerpo = await cifrar(s, typeof msg === "string" ? msg : JSON.stringify(msg));
  const r = await fetch(s.endpoint, { method: "POST", body: cuerpo, headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "21600", Urgency: "high", Authorization: `vapid t=${await jwt(v, u.origin)}, k=${v.pub}` } });
  return r.status;
}
__name(enviarUno, "enviarUno");
__name2(enviarUno, "enviarUno");
var endpointValido = /* @__PURE__ */ __name2((e) => {
  try {
    const u = new URL(e);
    return u.protocol === "https:" && /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/.test(u.hostname);
  } catch (_) {
    return false;
  }
}, "endpointValido");
async function avisarAdmin(env, tipo, msg) {
  try {
    const subs = await leerSubs(env);
    if (!subs.length)
      return { enviados: 0 };
    const v = await vapid(env), texto = JSON.stringify(msg);
    let enviados = 0, cambio = false;
    const vivas = [];
    for (const s of subs) {
      if (tipo !== "prueba" && s.tipos && s.tipos[tipo] === false) {
        vivas.push(s);
        continue;
      }
      try {
        const u = new URL(s.endpoint), cuerpo = await cifrar(s, texto);
        const r = await fetch(s.endpoint, { method: "POST", body: cuerpo, headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", Authorization: `vapid t=${await jwt(v, u.origin)}, k=${v.pub}` } });
        if (r.status === 404 || r.status === 410) {
          cambio = true;
          continue;
        }
        if (r.ok)
          enviados++;
        vivas.push(s);
      } catch (e) {
        vivas.push(s);
      }
    }
    if (cambio)
      await guardarSubs(env, vivas);
    return { enviados };
  } catch (e) {
    return { enviados: 0, error: String(e).slice(0, 120) };
  }
}
__name(avisarAdmin, "avisarAdmin");
__name2(avisarAdmin, "avisarAdmin");
var listo = false;
async function preparar(db) {
  if (listo)
    return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS push_fans (endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, canales TEXT, anuncios INTEGER, fecha TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS push_vivo (clave TEXT PRIMARY KEY, fecha TEXT)")
  ]);
  listo = true;
}
__name(preparar, "preparar");
__name2(preparar, "preparar");
async function guardarFan(env, sub, canales, anuncios) {
  const db = env.STATS;
  await preparar(db);
  const c = canales === "*" ? "*" : JSON.stringify([...new Set((canales || []).map((x) => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, "")).filter(Boolean))].slice(0, 120));
  await db.prepare("INSERT INTO push_fans (endpoint, p256dh, auth, canales, anuncios, fecha) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (endpoint) DO UPDATE SET p256dh = ?2, auth = ?3, canales = ?4, anuncios = ?5, fecha = ?6").bind(sub.endpoint, sub.keys.p256dh, sub.keys.auth, c, anuncios ? 1 : 0, (/* @__PURE__ */ new Date()).toISOString()).run();
}
__name(guardarFan, "guardarFan");
__name2(guardarFan, "guardarFan");
async function quitarFan(env, endpoint) {
  const db = env.STATS;
  await preparar(db);
  await db.prepare("DELETE FROM push_fans WHERE endpoint = ?1").bind(endpoint).run();
}
__name(quitarFan, "quitarFan");
__name2(quitarFan, "quitarFan");
async function enviarA(env, lista) {
  const v = await vapid(env), muertos = [];
  let ok = 0;
  for (let i = 0; i < lista.length; i += 25) {
    await Promise.all(lista.slice(i, i + 25).map(async ({ fan, msg }) => {
      try {
        const st = await enviarUno(v, { endpoint: fan.endpoint, keys: { p256dh: fan.p256dh, auth: fan.auth } }, msg);
        if (st === 404 || st === 410)
          muertos.push(fan.endpoint);
        else if (st < 300)
          ok++;
      } catch (e) {
      }
    }));
  }
  if (muertos.length) {
    const db = env.STATS;
    await db.batch(muertos.map((e) => db.prepare("DELETE FROM push_fans WHERE endpoint = ?1").bind(e)));
  }
  return ok;
}
__name(enviarA, "enviarA");
__name2(enviarA, "enviarA");
async function detectarVivos(env, datos) {
  const db = env.STATS;
  if (!db || !datos || !datos.canales)
    return;
  try {
    await preparar(db);
    const vivos = Object.entries(datos.canales).filter(([, c]) => c.vivo).map(([s, c]) => ({ s, c, clave: s + "|" + (c.inicio || "").slice(0, 16) }));
    const hay = await db.prepare("SELECT COUNT(*) AS c FROM push_vivo").first();
    const ahora = (/* @__PURE__ */ new Date()).toISOString();
    if (!hay || !hay.c) {
      if (vivos.length)
        await db.batch(vivos.map((x) => db.prepare("INSERT OR IGNORE INTO push_vivo (clave, fecha) VALUES (?1, ?2)").bind(x.clave, ahora)));
      else
        await db.prepare("INSERT OR IGNORE INTO push_vivo (clave, fecha) VALUES ('inicio', ?1)").bind(ahora).run();
      return;
    }
    if (!vivos.length)
      return;
    const res = await db.batch(vivos.map((x) => db.prepare("INSERT OR IGNORE INTO push_vivo (clave, fecha) VALUES (?1, ?2)").bind(x.clave, ahora)));
    const nuevos = vivos.filter((x, i) => res[i] && res[i].meta && res[i].meta.changes > 0);
    if (Math.random() < 0.02)
      await db.prepare("DELETE FROM push_vivo WHERE fecha < ?1 AND clave != 'inicio'").bind(new Date(Date.now() - 3 * 864e5).toISOString()).run();
    if (!nuevos.length)
      return;
    const fans = (await db.prepare("SELECT * FROM push_fans").all()).results || [];
    const lista = [];
    for (const fan of fans) {
      let sig = null;
      if (fan.canales !== "*") {
        try {
          sig = new Set(JSON.parse(fan.canales || "[]"));
        } catch (e) {
          sig = /* @__PURE__ */ new Set();
        }
      }
      const suyos = nuevos.filter((x) => !sig || sig.has(x.s));
      if (!suyos.length)
        continue;
      const nom = /* @__PURE__ */ __name2((x) => x.c.nombre || x.s, "nom");
      const msg = suyos.length === 1 ? { titulo: `\u{1F534} ${nom(suyos[0])} est\xE1 en vivo`, cuerpo: suyos[0].c.titulo || "EvilMon en Kick", url: "https://kick.com/" + suyos[0].s, tag: "vivo-" + suyos[0].s, icono: suyos[0].c.foto || "" } : { titulo: `\u{1F534} ${suyos.slice(0, 2).map(nom).join(" y ")}${suyos.length > 2 ? ` y ${suyos.length - 2} m\xE1s` : ""} est\xE1n en vivo`, cuerpo: "M\xEDralos en EvilMon Live", url: "/#vivo", tag: "vivo-varios" };
      lista.push({ fan, msg });
    }
    if (lista.length)
      await enviarA(env, lista);
  } catch (e) {
  }
}
__name(detectarVivos, "detectarVivos");
__name2(detectarVivos, "detectarVivos");
async function avisarAnuncio(env, a) {
  const db = env.STATS;
  if (!db)
    return;
  try {
    await preparar(db);
    const fans = (await db.prepare("SELECT * FROM push_fans WHERE anuncios = 1").all()).results || [];
    await enviarA(env, fans.map((fan) => ({ fan, msg: { titulo: "\u{1F4E2} " + (a.titulo || "Nuevo anuncio de EvilMon"), cuerpo: String(a.texto || "").slice(0, 160), url: "/#anuncios", tag: "anuncio" } })));
  } catch (e) {
  }
}
__name(avisarAnuncio, "avisarAnuncio");
__name2(avisarAnuncio, "avisarAnuncio");
var resp = /* @__PURE__ */ __name2((obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }), "resp");
async function onRequestGet3({ env }) {
  if (!env.BUZON)
    return resp({ ok: false }, 503);
  return resp({ ok: true, pub: (await vapid(env)).pub });
}
__name(onRequestGet3, "onRequestGet3");
__name2(onRequestGet3, "onRequestGet");
async function onRequestPost({ request, env }) {
  if (!env.STATS)
    return resp({ ok: false, error: "Avisos no disponibles" }, 503);
  const b = await request.json().catch(() => ({}));
  const ip = request.headers.get("CF-Connecting-IP") || "x", lim = new Request("https://avisos.local/lim/" + encodeURIComponent(ip));
  const n = Number(await (await caches.default.match(lim))?.text?.() || 0);
  if (n > 30)
    return resp({ ok: false, error: "Demasiados cambios, espera un rato" }, 429);
  await caches.default.put(lim, new Response(String(n + 1), { headers: { "Cache-Control": "max-age=600" } }));
  const s = b.sub || {};
  if (!endpointValido(s.endpoint || b.endpoint))
    return resp({ ok: false, error: "Navegador no compatible" }, 400);
  if (b.accion === "quitar") {
    await quitarFan(env, s.endpoint || b.endpoint);
    return resp({ ok: true });
  }
  if (!s.keys || !s.keys.p256dh || !s.keys.auth)
    return resp({ ok: false, error: "Suscripci\xF3n inv\xE1lida" }, 400);
  await guardarFan(env, s, b.canales === "*" ? "*" : Array.isArray(b.canales) ? b.canales : [], !!b.anuncios);
  return resp({ ok: true });
}
__name(onRequestPost, "onRequestPost");
__name2(onRequestPost, "onRequestPost");
var resp2 = /* @__PURE__ */ __name2((o, seg) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + seg } }), "resp");
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
var txt = /* @__PURE__ */ __name2((s) => String(s || "").replace(/<br\s*\/?>/g, " ").replace(/<a[^>]*>(pic\.twitter\.com|https?:\/\/t\.co)[^<]*<\/a>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim(), "txt");
async function onRequestGet4({ request, waitUntil }) {
  const url2 = (new URL(request.url).searchParams.get("url") || "").trim().slice(0, 400);
  let h = "";
  try {
    h = new URL(url2).hostname.replace(/^www\.|^m\.|^mobile\.|^vm\.|^vt\./, "");
  } catch (e) {
  }
  if (!/^https?:\/\//i.test(url2) || !h)
    return resp2({ ok: false }, 3600);
  const c = caches.default, clave = new Request("https://cache.evilmonlive.local/detectar/" + encodeURIComponent(url2));
  const hit = await c.match(clave);
  if (hit)
    return hit;
  const r = { ok: true, red: "web" };
  let oe = "";
  if (/youtube\.com|youtu\.be/.test(h)) {
    r.red = "youtube";
    oe = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url2);
  } else if (/tiktok\.com/.test(h)) {
    r.red = "tiktok";
    oe = "https://www.tiktok.com/oembed?url=" + encodeURIComponent(url2);
  } else if (/(^|\.)x\.com$|twitter\.com/.test(h)) {
    r.red = "twitter";
    oe = "https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=" + encodeURIComponent(url2.replace(/\/\/(www\.)?x\.com/, "//twitter.com"));
  } else if (/instagram\.com/.test(h))
    r.red = "instagram";
  else if (/kick\.com/.test(h))
    r.red = "kick";
  try {
    if (oe) {
      const x = await fetch(oe, { headers: { "User-Agent": UA } });
      if (x.ok) {
        const j = await x.json();
        r.titulo = j.title || "";
        r.autor = j.author_name || "";
        if (j.author_unique_id)
          r.usuario = "@" + j.author_unique_id;
        if (r.red === "twitter") {
          r.titulo = txt((String(j.html || "").match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1]);
          const u = (String(j.author_url || "").match(/(?:twitter|x)\.com\/(\w+)/) || [])[1];
          if (u)
            r.usuario = "@" + u;
        }
        if (r.red === "youtube") {
          const u = (String(j.author_url || "").match(/youtube\.com\/(@[\w.-]+)/) || [])[1];
          if (u)
            r.usuario = u;
        }
      }
    } else if (r.red === "kick") {
      const id = (url2.match(/(clip_[A-Za-z0-9]{10,40})/) || [])[1];
      if (id) {
        const x = await fetch("https://kick.com/api/v2/clips/" + id, { headers: { Accept: "application/json", "User-Agent": UA } });
        if (x.ok) {
          const k = (await x.json()).clip || {};
          r.titulo = k.title || "";
          r.canal = (k.channel || {}).slug || "";
          r.autor = (k.creator || {}).username || "";
        }
      }
      if (!r.canal) {
        const m = url2.match(/kick\.com\/([\w-]+)/);
        if (m && !/^(clips?|video|categories|search)$/.test(m[1]))
          r.canal = m[1].toLowerCase();
      }
    }
  } catch (e) {
  }
  if (!r.usuario) {
    const m = url2.match(/tiktok\.com\/@([\w.]+)|instagram\.com\/([\w.]+)\/(?:reel|p)\//);
    if (m)
      r.usuario = "@" + (m[1] || m[2]);
  }
  r.titulo = String(r.titulo || "").slice(0, 200);
  const res = resp2(r, r.titulo || r.autor || r.canal ? 86400 : 600);
  waitUntil(c.put(clave, res.clone()));
  return res;
}
__name(onRequestGet4, "onRequestGet4");
__name2(onRequestGet4, "onRequestGet");
async function cargarParticipantes(env, origen) {
  if (env.BUZON) {
    const m = await env.BUZON.get("participantes", "json");
    if (m && Array.isArray(m))
      return m;
  }
  const base = await (await fetch(new URL("/participantes.json", origen))).json();
  const lista = base.participantes || [];
  if (env.BUZON)
    await env.BUZON.put("participantes", JSON.stringify(lista));
  return lista;
}
__name(cargarParticipantes, "cargarParticipantes");
__name2(cargarParticipantes, "cargarParticipantes");
var listo2 = false;
async function preparar2(db) {
  if (listo2)
    return;
  await db.prepare("CREATE TABLE IF NOT EXISTS eqlog (id TEXT PRIMARY KEY, fecha TEXT, streamer TEXT, nombre TEXT, usuario TEXT, red TEXT, n INTEGER, estado TEXT, cuando TEXT)").run();
  listo2 = true;
}
__name(preparar2, "preparar2");
__name2(preparar2, "preparar");
async function eqlogRegistrar(env, id, it) {
  const db = env.STATS;
  if (!db)
    return;
  try {
    await preparar2(db);
    await db.prepare("INSERT OR IGNORE INTO eqlog (id, fecha, streamer, nombre, usuario, red, n, estado) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'pendiente')").bind(id, it.fecha || (/* @__PURE__ */ new Date()).toISOString(), it.streamer || "", it.nombre || "", it.usuario || "", it.red || "", (it.pk || []).length).run();
  } catch (e) {
  }
}
__name(eqlogRegistrar, "eqlogRegistrar");
__name2(eqlogRegistrar, "eqlogRegistrar");
var ESTADOS = ["agregado", "usado", "reemplazado", "descartado"];
async function eqlogMarcar(env, id, estado) {
  const db = env.STATS;
  if (!db || !ESTADOS.includes(estado))
    return;
  try {
    await preparar2(db);
    await db.prepare("UPDATE eqlog SET estado = ?2, cuando = ?3 WHERE id = ?1").bind(id, estado, (/* @__PURE__ */ new Date()).toISOString()).run();
  } catch (e) {
  }
}
__name(eqlogMarcar, "eqlogMarcar");
__name2(eqlogMarcar, "eqlogMarcar");
async function eqlogLeer(env, max = 200) {
  const db = env.STATS;
  if (!db)
    return [];
  try {
    await preparar2(db);
    const r = await db.prepare("SELECT * FROM eqlog ORDER BY fecha DESC LIMIT ?1").bind(max).all();
    return r.results || [];
  } catch (e) {
    return [];
  }
}
__name(eqlogLeer, "eqlogLeer");
__name2(eqlogLeer, "eqlogLeer");
async function eqlogBorrar(env, id) {
  const db = env.STATS;
  if (!db)
    return;
  try {
    await preparar2(db);
    await db.prepare("DELETE FROM eqlog WHERE id = ?1").bind(id).run();
  } catch (e) {
  }
}
__name(eqlogBorrar, "eqlogBorrar");
__name2(eqlogBorrar, "eqlogBorrar");
var listo3 = false;
async function preparar3(db) {
  if (listo3)
    return;
  await db.prepare("CREATE TABLE IF NOT EXISTS buzon (id TEXT PRIMARY KEY, datos TEXT, fecha TEXT)").run();
  listo3 = true;
}
__name(preparar3, "preparar3");
__name2(preparar3, "preparar");
async function buzonGuardar(env, id, item) {
  const db = env.STATS;
  if (!db)
    return;
  try {
    await preparar3(db);
    await db.prepare("INSERT OR REPLACE INTO buzon (id, datos, fecha) VALUES (?1, ?2, ?3)").bind(id, JSON.stringify(item), item.fecha || (/* @__PURE__ */ new Date()).toISOString()).run();
  } catch (e) {
  }
}
__name(buzonGuardar, "buzonGuardar");
__name2(buzonGuardar, "buzonGuardar");
async function buzonBorrar(env, id) {
  const db = env.STATS;
  if (!db)
    return;
  try {
    await preparar3(db);
    await db.prepare("DELETE FROM buzon WHERE id = ?1").bind(id).run();
  } catch (e) {
  }
}
__name(buzonBorrar, "buzonBorrar");
__name2(buzonBorrar, "buzonBorrar");
async function buzonUno(env, id) {
  const db = env.STATS;
  if (!db)
    return null;
  try {
    await preparar3(db);
    const r = await db.prepare("SELECT datos FROM buzon WHERE id = ?1").bind(id).first();
    return r ? JSON.parse(r.datos) : null;
  } catch (e) {
    return null;
  }
}
__name(buzonUno, "buzonUno");
__name2(buzonUno, "buzonUno");
async function buzonLeer(env, prefix) {
  const db = env.STATS;
  if (!db)
    return [];
  try {
    await preparar3(db);
    const r = await db.prepare("SELECT id, datos FROM buzon WHERE id LIKE ?1 ORDER BY fecha DESC LIMIT 500").bind(prefix + "%").all();
    return (r.results || []).map((x) => {
      try {
        return { ...JSON.parse(x.datos), id: x.id };
      } catch (e) {
        return null;
      }
    }).filter(Boolean);
  } catch (e) {
    return [];
  }
}
__name(buzonLeer, "buzonLeer");
__name2(buzonLeer, "buzonLeer");
var listo4 = false;
async function preparar4(db) {
  if (listo4)
    return;
  await db.prepare("CREATE TABLE IF NOT EXISTS sugresp (id TEXT PRIMARY KEY, tok TEXT, sub TEXT, comentario TEXT, respuesta TEXT, img TEXT, fecha TEXT, resp_fecha TEXT)").run();
  listo4 = true;
}
__name(preparar4, "preparar4");
__name2(preparar4, "preparar");
async function respRegistrar(env, id, tok, sub, comentario) {
  const db = env.STATS;
  if (!db)
    return;
  try {
    await preparar4(db);
    await db.prepare("INSERT OR IGNORE INTO sugresp (id, tok, sub, comentario, fecha) VALUES (?1, ?2, ?3, ?4, ?5)").bind(id, tok || "", sub ? JSON.stringify(sub) : "", comentario || "", (/* @__PURE__ */ new Date()).toISOString()).run();
  } catch (e) {
  }
}
__name(respRegistrar, "respRegistrar");
__name2(respRegistrar, "respRegistrar");
async function respGuardar(env, id, texto, img) {
  const db = env.STATS;
  if (!db)
    return null;
  await preparar4(db);
  await db.prepare("INSERT INTO sugresp (id, respuesta, img, resp_fecha, fecha) VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT (id) DO UPDATE SET respuesta = ?2, img = ?3, resp_fecha = ?4").bind(id, texto, img || "", (/* @__PURE__ */ new Date()).toISOString()).run();
  return await db.prepare("SELECT * FROM sugresp WHERE id = ?1").bind(id).first();
}
__name(respGuardar, "respGuardar");
__name2(respGuardar, "respGuardar");
async function respDeIds(env, ids) {
  const db = env.STATS;
  if (!db || !ids.length)
    return {};
  try {
    await preparar4(db);
    const out = {};
    for (let i = 0; i < ids.length; i += 90) {
      const parte = ids.slice(i, i + 90);
      const r = await db.prepare(`SELECT id, tok, sub, respuesta, img, resp_fecha FROM sugresp WHERE id IN (${parte.map((_, k) => "?" + (k + 1)).join(",")})`).bind(...parte).all();
      for (const x of r.results || [])
        out[x.id] = { tieneTok: !!x.tok, tieneSub: !!x.sub, respuesta: x.respuesta || "", img: x.img || "", fecha: x.resp_fecha || "" };
    }
    return out;
  } catch (e) {
    return {};
  }
}
__name(respDeIds, "respDeIds");
__name2(respDeIds, "respDeIds");
async function respDeToks(env, toks) {
  const db = env.STATS;
  if (!db || !toks.length)
    return [];
  try {
    await preparar4(db);
    const r = await db.prepare(`SELECT tok, comentario, respuesta, img, resp_fecha FROM sugresp WHERE respuesta IS NOT NULL AND respuesta != '' AND tok IN (${toks.map((_, k) => "?" + (k + 1)).join(",")})`).bind(...toks).all();
    return r.results || [];
  } catch (e) {
    return [];
  }
}
__name(respDeToks, "respDeToks");
__name2(respDeToks, "respDeToks");
async function respBorrar(env, id) {
  const db = env.STATS;
  if (!db)
    return null;
  try {
    await preparar4(db);
    const x = await db.prepare("SELECT img FROM sugresp WHERE id = ?1").bind(id).first();
    await db.prepare("DELETE FROM sugresp WHERE id = ?1").bind(id).run();
    return x;
  } catch (e) {
    return null;
  }
}
__name(respBorrar, "respBorrar");
__name2(respBorrar, "respBorrar");
var MAX = { url: 300, titulo: 200, autorPub: 60, personaje: 60, streamer: 40, nombre: 60, usuario: 60, red: 20, comentario: 400, cat: 10, autorClip: 60 };
var limpiar = /* @__PURE__ */ __name2((v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n), "limpiar");
var resp3 = /* @__PURE__ */ __name2((obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8" } }), "resp");
async function onRequestPost2({ request, env, waitUntil }) {
  if (!env.BUZON)
    return resp3({ ok: false, error: "El buz\xF3n todav\xEDa no est\xE1 activado. Vuelve pronto." }, 503);
  let d;
  try {
    d = await request.json();
  } catch (e) {
    return resp3({ ok: false, error: "Datos inv\xE1lidos" }, 400);
  }
  if (d.web)
    return resp3({ ok: true });
  if (env.TURNSTILE_SECRET) {
    let ok = false;
    try {
      const f = new FormData();
      f.append("secret", env.TURNSTILE_SECRET);
      f.append("response", String(d.ts || ""));
      f.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
      const v = await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f })).json();
      ok = !!v.success;
    } catch (e) {
      ok = false;
    }
    if (!ok)
      return resp3({ ok: false, error: "Confirma que no eres un robot e int\xE9ntalo otra vez" }, 400);
  }
  const tipo = d.tipo === "sugerencia" ? "sugerencia" : d.tipo === "equipo" ? "equipo" : d.tipo === "publicacion" ? "publicacion" : d.tipo === "roleador" ? "roleador" : "momento";
  const c = {};
  for (const k of Object.keys(MAX))
    c[k] = limpiar(d[k], MAX[k]);
  c.propio = !!d.propio;
  if (tipo === "momento") {
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url))
      return resp3({ ok: false, error: "Pega un enlace v\xE1lido (https://...)" }, 400);
    if (!c.streamer)
      return resp3({ ok: false, error: "Elige el streamer del clip" }, 400);
    if (c.propio && !c.nombre)
      return resp3({ ok: false, error: "Pon tu nombre o usuario para darte cr\xE9ditos" }, 400);
    if (!c.propio) {
      c.nombre = "";
      c.usuario = "";
      c.red = "";
      c.comentario = "";
    }
  } else if (tipo === "equipo") {
    if (!c.streamer)
      return resp3({ ok: false, error: "Elige el streamer" }, 400);
    if (c.url && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url))
      return resp3({ ok: false, error: "El enlace de la prueba no es v\xE1lido" }, 400);
    c.pk = (Array.isArray(d.pk) ? d.pk : []).map((o) => {
      const id2 = Math.trunc(Number(o && o.id));
      if (!(id2 >= 1 && id2 <= 2e4))
        return null;
      const n = { id: id2, nv: Math.min(100, Math.max(1, Math.trunc(Number(o.nv)) || 1)) };
      const apodo = limpiar(o.apodo, 24);
      if (apodo)
        n.apodo = apodo;
      if (o.shiny)
        n.shiny = true;
      if (o.ko)
        n.ko = true;
      const og = Math.trunc(Number(o.o));
      if (og >= 1 && og <= 2e4 && og !== id2)
        n.o = og;
      return n;
    }).filter(Boolean).slice(0, 30);
    if (!c.pk.length)
      return resp3({ ok: false, error: "Agrega al menos un Pok\xE9mon" }, 400);
    {
      const ne = Math.trunc(Number(d.nEq));
      if (ne >= 0 && ne < Math.min(6, c.pk.length))
        c.nEq = ne;
    }
    c.titulo = "";
    c.propio = false;
    const m = String(d.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      const bin = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
      if (bin.length > 15e5)
        return resp3({ ok: false, error: "La captura pesa mucho" }, 400);
      const k = "eqp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } });
      c.img = "/api/carta/" + k;
    }
  } else if (tipo === "roleador") {
    const m = String(c.url || "").trim().match(/^(?:https?:\/\/)?(?:www\.)?kick\.com\/([\w-]{2,40})\/?$/i) || String(c.url || "").trim().match(/^@?([\w-]{2,40})$/);
    if (!m)
      return resp3({ ok: false, error: "Pega el enlace del canal de Kick (kick.com/nombre)" }, 400);
    c.canal = m[1].toLowerCase();
    c.url = "https://kick.com/" + c.canal;
    c.propio = false;
  } else if (tipo === "publicacion") {
    if (c.url && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url))
      return resp3({ ok: false, error: "El enlace no es v\xE1lido" }, 400);
    c.titulo = c.titulo.slice(0, 200);
    c.propio = false;
    c.imgs = [];
    if (await caches.default.match(new Request("https://buzon.local/limite/" + encodeURIComponent(request.headers.get("CF-Connecting-IP") || "x"))))
      return resp3({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);
    const guardar = /* @__PURE__ */ __name2(async (bin, tipoImg, w, h) => {
      const k = "pub-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: tipoImg } });
      c.imgs.push({ img: "/api/carta/" + k, w: Math.max(1, Math.min(5e3, Math.trunc(+w) || 1)), h: Math.max(1, Math.min(5e3, Math.trunc(+h) || 1)) });
    }, "guardar");
    const m = String(d.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      const bin = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
      if (bin.length > 2e6)
        return resp3({ ok: false, error: "La imagen pesa mucho" }, 400);
      await guardar(bin, m[1], d.w, d.h);
    } else
      for (const f of (Array.isArray(d.fotos) ? d.fotos : []).slice(0, 4)) {
        const u = String(f && f.url || "");
        if (!/^https:\/\/pbs\.twimg\.com\/[\w/.-]+(\?[\w=&.-]*)?$/.test(u))
          continue;
        try {
          const x = await fetch(u);
          if (!x.ok)
            continue;
          const bin = new Uint8Array(await x.arrayBuffer());
          if (bin.length > 6e6)
            continue;
          await guardar(bin, (x.headers.get("content-type") || "image/jpeg").split(";")[0], f.w, f.h);
        } catch (e) {
        }
      }
    if (!c.imgs.length)
      return resp3({ ok: false, error: "Agrega la imagen (p\xE9gala con Ctrl+V o s\xFAbela)" }, 400);
  } else if (!c.comentario)
    return resp3({ ok: false, error: "Escribe tu sugerencia" }, 400);
  else {
    if (c.url && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(c.url))
      return resp3({ ok: false, error: "El enlace no es v\xE1lido" }, 400);
    const m = String(d.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      if (await caches.default.match(new Request("https://buzon.local/limite/" + encodeURIComponent(request.headers.get("CF-Connecting-IP") || "x"))))
        return resp3({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);
      const bin = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
      if (bin.length > 15e5)
        return resp3({ ok: false, error: "La imagen pesa mucho" }, 400);
      const k = "sug-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } });
      c.img = "/api/carta/" + k;
    }
  }
  if (tipo !== "publicacion")
    delete c.autorPub;
  if (tipo !== "roleador")
    delete c.personaje;
  if (tipo !== "sugerencia" || !["idea", "error", "otro"].includes(c.cat))
    delete c.cat;
  if (tipo !== "momento" || !c.autorClip)
    delete c.autorClip;
  if (!c.usuario)
    c.red = "";
  if (c.usuario && !c.usuario.startsWith("@") && !["YouTube", "Otra", "Discord"].includes(c.red))
    c.usuario = "@" + c.usuario.replace(/^@+/, "");
  if (c.streamer) {
    try {
      const lista = await cargarParticipantes(env, request.url);
      const s = c.streamer.toLowerCase();
      const ok = lista.some((p) => p.slug === s);
      if (!ok)
        return resp3({ ok: false, error: "Elige el streamer de la lista" }, 400);
      c.streamer = s;
      if ((tipo === "momento" || tipo === "publicacion") && Array.isArray(d.streamers)) {
        const ss = [.../* @__PURE__ */ new Set([s, ...d.streamers.map((x) => String(x || "").toLowerCase().trim())])].filter((x) => lista.some((p) => p.slug === x)).slice(0, 10);
        if (ss.length > 1)
          c.streamers = ss;
      }
    } catch (e) {
    }
  }
  const ip = request.headers.get("CF-Connecting-IP") || "x";
  const clave = new Request("https://buzon.local/limite/" + encodeURIComponent(ip));
  if (await caches.default.match(clave))
    return resp3({ ok: false, error: "Espera un minuto antes de enviar otro" }, 429);
  const id = (tipo === "momento" ? "env:" : tipo === "equipo" ? "eqp:" : tipo === "publicacion" ? "pubp:" : tipo === "roleador" ? "rolp:" : "sug:") + (/* @__PURE__ */ new Date()).toISOString() + "-" + Math.random().toString(36).slice(2, 7);
  const item = { tipo, ...c, fecha: (/* @__PURE__ */ new Date()).toISOString(), hecha: false };
  while (new TextEncoder().encode(JSON.stringify({ ...item, pk: void 0 })).length > 1e3 && item.comentario)
    item.comentario = item.comentario.slice(0, Math.max(0, item.comentario.length - 60));
  const meta = { ...item };
  if (meta.pk) {
    meta.n = meta.pk.length;
    delete meta.pk;
  }
  await env.BUZON.put(id, JSON.stringify(item), { metadata: meta });
  await buzonGuardar(env, id, item);
  if (tipo === "sugerencia") {
    const tok = /^[a-z0-9]{16,40}$/.test(String(d.tok || "")) ? String(d.tok) : "";
    const sb = d.sub && typeof d.sub === "object" && endpointValido(d.sub.endpoint) && d.sub.keys && d.sub.keys.p256dh && d.sub.keys.auth ? { endpoint: String(d.sub.endpoint), keys: { p256dh: String(d.sub.keys.p256dh).slice(0, 200), auth: String(d.sub.keys.auth).slice(0, 100) } } : null;
    if (tok)
      await respRegistrar(env, id, tok, sb, c.comentario);
  }
  if (tipo === "equipo")
    await eqlogRegistrar(env, id, item);
  await caches.default.put(clave, new Response("1", { headers: { "Cache-Control": "max-age=60" } }));
  if (env.STATS) {
    try {
      const dia = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);
      const claves = ["buzon:" + tipo];
      if (c.streamer && tipo !== "sugerencia" && tipo !== "publicacion")
        for (const sx of c.streamers || [c.streamer])
          claves.push((tipo === "equipo" ? "eqenv:" : "clipenv:") + sx);
      await env.STATS.batch(claves.map((k) => env.STATS.prepare("INSERT INTO contadores (dia, clave, n) VALUES (?1, ?2, 1) ON CONFLICT (dia, clave) DO UPDATE SET n = n + 1").bind(dia, k)));
    } catch (e) {
    }
  }
  try {
    const quien = c.usuario || c.nombre || "Alguien", para = (c.streamers || [c.streamer]).filter(Boolean).join(", ");
    const msg = tipo === "equipo" ? { titulo: "\u{1F6E1}\uFE0F Actualizaci\xF3n de equipo", cuerpo: "Para " + (c.streamer ? c.streamer[0].toUpperCase() + c.streamer.slice(1) : "un participante"), url: "/#admin", tag: "equipo" } : tipo === "roleador" ? { titulo: "\u{1F3AD} Nuevo roleador", cuerpo: "kick.com/" + c.canal + (c.personaje ? " \xB7 " + c.personaje : ""), url: "/#admin", tag: "roleador" } : tipo === "publicacion" ? { titulo: "\u{1F5BC} Nueva publicaci\xF3n", cuerpo: (c.autorPub ? "De " + c.autorPub : "Enviada por un fan") + (c.titulo ? " \xB7 " + c.titulo.slice(0, 80) : ""), url: "/#admin", tag: "publicacion" } : tipo === "sugerencia" ? { titulo: "\u{1F4A1} Nueva sugerencia" + (c.cat === "error" ? " (error)" : ""), cuerpo: `${quien}: ${(c.comentario || "").slice(0, 140)}`, url: "/#admin", tag: "sugerencia" } : { titulo: "\u{1F3AC} Clip nuevo" + (para ? " de " + para : ""), cuerpo: `De ${quien}${c.titulo ? " \xB7 " + c.titulo : ""}`, url: "/#admin", tag: "clip" };
    const tarea = avisarAdmin(env, tipo === "momento" ? "clip" : tipo, msg);
    if (waitUntil)
      waitUntil(tarea);
    else
      await tarea;
  } catch (e) {
  }
  return resp3({ ok: true, id });
}
__name(onRequestPost2, "onRequestPost2");
__name2(onRequestPost2, "onRequestPost");
var listo5 = false;
async function preparar5(db) {
  if (listo5)
    return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS contadores (dia TEXT, clave TEXT, n INTEGER, PRIMARY KEY (dia, clave))"),
    db.prepare("CREATE TABLE IF NOT EXISTS sesiones (id TEXT PRIMARY KEY, visto INTEGER)")
  ]);
  listo5 = true;
}
__name(preparar5, "preparar5");
__name2(preparar5, "preparar");
var limpiar2 = /* @__PURE__ */ __name2((t) => {
  t = String(t || "");
  return /^clip:/i.test(t) ? "clip:" + t.slice(5).replace(/[^A-Za-z0-9_:.\-]/g, "").slice(0, 110) : t.toLowerCase().replace(/[^a-z0-9_:.\-\/@]/g, "").slice(0, 120);
}, "limpiar");
async function onRequestPost3({ env, request }) {
  const db = env.STATS;
  if (!db)
    return new Response(null, { status: 204 });
  try {
    await preparar5(db);
    const j = await request.json();
    const dia = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);
    const evs = (Array.isArray(j.e) ? j.e : []).slice(0, 40).map(limpiar2).filter(Boolean);
    const sid = String(j.s || "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
    if (evs.includes("vista")) {
      const pais = limpiar2(request.cf && request.cf.country || "xx");
      evs.push("pais:" + pais);
    }
    const st = [];
    const cuenta = {};
    for (const k of evs)
      cuenta[k] = (cuenta[k] || 0) + 1;
    for (const [k, n] of Object.entries(cuenta))
      st.push(db.prepare("INSERT INTO contadores (dia, clave, n) VALUES (?1, ?2, ?3) ON CONFLICT (dia, clave) DO UPDATE SET n = n + ?3").bind(dia, k, n));
    if (sid) {
      const ahora = Math.floor(Date.now() / 1e3);
      st.push(db.prepare("INSERT INTO sesiones (id, visto) VALUES (?1, ?2) ON CONFLICT (id) DO UPDATE SET visto = ?2").bind(sid, ahora));
    }
    if (st.length)
      await db.batch(st);
    if (sid && Math.random() < 0.3) {
      const ahora = Math.floor(Date.now() / 1e3);
      const r = await db.prepare("SELECT COUNT(*) AS c FROM sesiones WHERE visto > ?1").bind(ahora - 300).first();
      const c = r && r.c || 0;
      await db.batch([
        db.prepare("INSERT INTO contadores (dia, clave, n) VALUES (?1, 'pico', ?2) ON CONFLICT (dia, clave) DO UPDATE SET n = MAX(n, ?2)").bind(dia, c)
      ]);
      if (Math.random() < 0.1)
        await db.prepare("DELETE FROM sesiones WHERE visto < ?1").bind(ahora - 3600).run();
    }
  } catch (e) {
  }
  return new Response(null, { status: 204 });
}
__name(onRequestPost3, "onRequestPost3");
__name2(onRequestPost3, "onRequestPost");
async function leerEstadisticas(env) {
  const db = env.STATS;
  if (!db)
    return { activo: false };
  await preparar5(db);
  const ahora = Math.floor(Date.now() / 1e3);
  const [filas, on] = await Promise.all([
    db.prepare("SELECT dia, clave, n FROM contadores ORDER BY dia").all(),
    db.prepare("SELECT COUNT(*) AS c FROM sesiones WHERE visto > ?1").bind(ahora - 300).first()
  ]);
  return { activo: true, filas: filas.results || [], conectados: on && on.c || 0 };
}
__name(leerEstadisticas, "leerEstadisticas");
__name2(leerEstadisticas, "leerEstadisticas");
var HOR_BASE = { inicio: "2026-12-07T17:00", abre: "17:00", cierra: "23:00", fin: "", forzar: "", nota: "" };
async function cargarHorario(env) {
  const h = env.BUZON ? await env.BUZON.get("horario", "json") : null;
  return { ...HOR_BASE, ...h || {} };
}
__name(cargarHorario, "cargarHorario");
__name2(cargarHorario, "cargarHorario");
async function onRequestGet5({ env }) {
  const h = await conCache("horario", 60, () => cargarHorario(env));
  return new Response(JSON.stringify(h), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" } });
}
__name(onRequestGet5, "onRequestGet5");
__name2(onRequestGet5, "onRequestGet");
var resp4 = /* @__PURE__ */ __name2((o, seg) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=" + seg } }), "resp");
async function onRequestGet6({ request, waitUntil }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^clip_[A-Za-z0-9]{10,40}$/.test(id))
    return resp4({ ok: false, error: "id inv\xE1lido" }, 3600);
  const c = caches.default, clave = new Request("https://cache.evilmonlive.local/kickclip/" + id);
  const hit = await c.match(clave);
  if (hit)
    return hit;
  let out = { ok: false };
  try {
    const r = await fetch("https://kick.com/api/v2/clips/" + id, { headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" } });
    if (r.ok) {
      const j = await r.json(), k = j.clip || {};
      if (k.thumbnail_url)
        out = { ok: true, thumb: k.thumbnail_url, titulo: k.title || "", canal: (k.channel || {}).slug || "", dur: k.duration || 0 };
    } else
      out = { ok: false, status: r.status };
  } catch (e) {
    out = { ok: false };
  }
  const res = resp4(out, out.ok ? 7 * 86400 : 3600);
  waitUntil(c.put(clave, res.clone()));
  return res;
}
__name(onRequestGet6, "onRequestGet6");
__name2(onRequestGet6, "onRequestGet");
async function cargarMomentos(env, origen) {
  let m = await env.BUZON.get("momentos", "json");
  if (m) {
    if (!m.ver || m.ver < 3) {
      const vertical = /* @__PURE__ */ __name2((o) => /shorts\/|tiktok\.com|instagram\.com|vm\.tiktok/i.test(String(o.url || "")), "vertical");
      const eufV = (m.eufonia || []).filter(vertical);
      m.eufonia = (m.eufonia || []).filter((o) => !vertical(o));
      m.otros = [...eufV, ...(m.otros || []).slice().reverse()];
      m.ver = 3;
      await env.BUZON.put("momentos", JSON.stringify(m));
    }
    return m;
  }
  let base = { eufonia: [], otros: [] };
  try {
    base = await (await fetch(new URL("/momentos.json", origen))).json();
  } catch (e) {
  }
  const viejos = [];
  let cursor;
  do {
    const r = await env.BUZON.list({ prefix: "pub:", cursor });
    for (const k of r.keys)
      if (k.metadata)
        viejos.push(k.metadata);
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  m = { eufonia: base.eufonia || [], otros: [...viejos, ...base.otros || []], ocultos: [], ver: 3 };
  await env.BUZON.put("momentos", JSON.stringify(m));
  return m;
}
__name(cargarMomentos, "cargarMomentos");
__name2(cargarMomentos, "cargarMomentos");
async function onRequestGet7({ env, request }) {
  if (!env.BUZON)
    return new Response(JSON.stringify({ error: "sin almacenamiento" }), { status: 503 });
  const m = await conCache("momentos", 45, () => cargarMomentos(env, request.url));
  return new Response(JSON.stringify(m), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=15" }
  });
}
__name(onRequestGet7, "onRequestGet7");
__name2(onRequestGet7, "onRequestGet");
var INICIAL = [
  { slug: "mocatito", personaje: "Pikachu gordo" },
  { slug: "airi_han", personaje: "Jessie" },
  { slug: "zetadreing", personaje: "James" },
  { slug: "garibaldigameboy", personaje: "Stunfisk" },
  { slug: "shiroganekuroba", personaje: "Piplup" }
];
async function cargarRoleadores(env) {
  if (!env.BUZON)
    return INICIAL;
  const m = await env.BUZON.get("roleadores", "json");
  if (Array.isArray(m))
    return m;
  await env.BUZON.put("roleadores", JSON.stringify(INICIAL));
  return INICIAL;
}
__name(cargarRoleadores, "cargarRoleadores");
__name2(cargarRoleadores, "cargarRoleadores");
async function onRequestGet8({ env, request }) {
  const participantes = await conCache("participantes", 60, () => cargarParticipantes(env, request.url));
  const roleadores = await conCache("roleadores", 60, () => cargarRoleadores(env));
  return new Response(JSON.stringify({ participantes, roleadores }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20", "Access-Control-Allow-Origin": "*" }
  });
}
__name(onRequestGet8, "onRequestGet8");
__name2(onRequestGet8, "onRequestGet");
async function cargarPublicaciones(env) {
  if (!env.BUZON)
    return [];
  const m = await env.BUZON.get("publicaciones", "json");
  return Array.isArray(m) ? m : [];
}
__name(cargarPublicaciones, "cargarPublicaciones");
__name2(cargarPublicaciones, "cargarPublicaciones");
async function onRequestGet9({ env }) {
  const publicaciones = await conCache("publicaciones", 60, () => cargarPublicaciones(env));
  return new Response(JSON.stringify({ publicaciones }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=20" } });
}
__name(onRequestGet9, "onRequestGet9");
__name2(onRequestGet9, "onRequestGet");
async function onRequestPost4({ request, env }) {
  let d = {};
  try {
    d = await request.json();
  } catch (e) {
  }
  const toks = (Array.isArray(d.toks) ? d.toks : []).map(String).filter((t) => /^[a-z0-9]{16,40}$/.test(t)).slice(0, 50);
  const r = await respDeToks(env, toks);
  return new Response(JSON.stringify({ ok: true, respuestas: r }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
__name(onRequestPost4, "onRequestPost4");
__name2(onRequestPost4, "onRequestPost");
async function anunciarMomentos(env, datos, origen) {
  const db = env.STATS;
  if (!db || !env.BUZON || !datos)
    return;
  try {
    const yt = Array.isArray(datos.youtube) ? datos.youtube : datos.youtube && datos.youtube.videos || [];
    const hace3d = Date.now() - 3 * 864e5;
    const nuevos = yt.filter((v) => v && v.id && /mejores momentos/i.test(v.titulo || "") && !v.short && Date.parse(v.fecha) > hace3d);
    if (!nuevos.length)
      return;
    await db.prepare("CREATE TABLE IF NOT EXISTS anuncio_yt (id TEXT PRIMARY KEY, fecha TEXT)").run();
    for (const v of nuevos) {
      const r = await db.prepare("INSERT OR IGNORE INTO anuncio_yt (id, fecha) VALUES (?1, ?2)").bind(v.id, (/* @__PURE__ */ new Date()).toISOString()).run();
      if (!r.meta || !r.meta.changes)
        continue;
      const dia = ((v.titulo || "").match(/d[ií]a\s*(\d+)/i) || [])[1];
      const ec = new Date(Date.parse(v.fecha)).toISOString();
      const a = {
        id: "yt-" + v.id.replace(/[^a-z0-9_-]/gi, ""),
        fecha: ec,
        titulo: `Mejores momentos de EvilMon${dia ? " \xB7 D\xEDa " + dia : ""}`,
        texto: `Mira los mejores momentos ${dia ? "del D\xEDa " + dia + " " : ""}de la serie en el canal de Eufonia Studio.`,
        imagen: "",
        enlaces: [{ tipo: "youtube", texto: "Eufonia Studio", url: "https://www.youtube.com/watch?v=" + v.id }]
      };
      const lista = await cargarAnuncios(env, origen);
      if (lista.some((x) => x.id === a.id))
        continue;
      lista.unshift(a);
      await env.BUZON.put("anuncios", JSON.stringify(lista.slice(0, 200)));
      await borrarCache("anuncios");
      await avisarAnuncio(env, a);
    }
  } catch (e) {
  }
}
__name(anunciarMomentos, "anunciarMomentos");
__name2(anunciarMomentos, "anunciarMomentos");
var API = "https://api.kick.com/public/v1";
var RESPALDO = "https://raw.githubusercontent.com/Ziur17/evilmon-live/datos/vivo.json";
var SEG = 60;
async function json(url2, opts) {
  const r = await fetch(url2, opts);
  if (!r.ok)
    throw new Error(`HTTP ${r.status} ${url2.split("?")[0]}`);
  return r.json();
}
__name(json, "json");
__name2(json, "json");
var lotes = /* @__PURE__ */ __name2((xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n)), "lotes");
async function leerKick(env, origen) {
  const parts = (await conCache("participantes", 60, () => cargarParticipantes(env, origen))).map((p) => p.slug);
  const roles = (await conCache("roleadores", 60, () => cargarRoleadores(env))).map((r) => String(r.slug || "").toLowerCase()).filter((s) => s && !parts.includes(s));
  const slugs = [...parts, ...roles];
  const tok = (await json("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: env.KICK_CLIENT_ID, client_secret: env.KICK_CLIENT_SECRET })
  })).access_token;
  const H = { headers: { Authorization: "Bearer " + tok, Accept: "application/json" } };
  const canales = {}, ids = {};
  await Promise.all(lotes(slugs, 25).map(async (g) => {
    const q = new URLSearchParams(g.map((s) => ["slug", s]));
    for (const c of (await json(`${API}/channels?${q}`, H)).data || []) {
      const s = (c.slug || "").toLowerCase(), st = c.stream || {};
      ids[c.broadcaster_user_id] = s;
      canales[s] = {
        vivo: !!st.is_live,
        espectadores: st.viewer_count || 0,
        inicio: st.start_time || "",
        miniatura: st.thumbnail || "",
        titulo: c.stream_title || "",
        categoria: (c.category || {}).name || "",
        banner: c.banner_picture || "",
        foto: "",
        nombre: s
      };
    }
  }));
  const todos = Object.keys(ids);
  await Promise.all(lotes(todos, 25).map(async (g) => {
    try {
      const q = new URLSearchParams(g.map((i) => ["id", i]));
      for (const u of (await json(`${API}/users?${q}`, H)).data || []) {
        const s = ids[u.user_id];
        if (s) {
          canales[s].foto = u.profile_picture || "";
          canales[s].nombre = u.name || s;
        }
      }
    } catch (e) {
    }
  }));
  const vivos = todos.filter((i) => canales[ids[i]].vivo);
  await Promise.all(lotes(vivos, 25).map(async (g) => {
    try {
      const q = new URLSearchParams(g.map((i) => ["broadcaster_user_id", i]));
      for (const l of (await json(`${API}/livestreams?${q}`, H)).data || []) {
        const c = canales[ids[l.broadcaster_user_id]];
        if (!c)
          continue;
        c.miniatura = l.thumbnail || c.miniatura;
        c.espectadores = l.viewer_count || c.espectadores;
        c.inicio = l.started_at || c.inicio;
        c.titulo = l.stream_title || c.titulo;
      }
    } catch (e) {
    }
  }));
  let youtube = null;
  try {
    youtube = (await json(RESPALDO)).youtube || null;
  } catch (e) {
  }
  const rol = {};
  for (const s of roles)
    if (canales[s]) {
      rol[s] = canales[s];
      delete canales[s];
    }
  return { actualizado: (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d+Z$/, "Z"), canales, rol, noExisten: parts.filter((s) => !canales[s]), youtube, fuente: "cloudflare" };
}
__name(leerKick, "leerKick");
__name2(leerKick, "leerKick");
async function onRequestGet10({ request, env, waitUntil }) {
  const cache = caches.default;
  const clave = new Request(new URL("/api/vivo", request.url).toString());
  const guardado = await cache.match(clave);
  if (guardado)
    return guardado;
  let datos;
  try {
    if (!env.KICK_CLIENT_ID || !env.KICK_CLIENT_SECRET)
      throw new Error("faltan claves");
    datos = await leerKick(env, request.url);
    waitUntil(detectarVivos(env, datos));
  } catch (e) {
    try {
      datos = await json(RESPALDO);
      datos.fuente = "github";
      datos.error = String(e.message || e);
    } catch (e2) {
      return new Response(JSON.stringify({ error: "sin datos" }), { status: 503, headers: { "Content-Type": "application/json" } });
    }
  }
  waitUntil(anunciarMomentos(env, datos, request.url));
  const resp8 = new Response(JSON.stringify(datos), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${SEG}`, "Access-Control-Allow-Origin": "*" }
  });
  waitUntil(cache.put(clave, resp8.clone()));
  return resp8;
}
__name(onRequestGet10, "onRequestGet10");
__name2(onRequestGet10, "onRequestGet");
var resp5 = /* @__PURE__ */ __name2((obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }), "resp");
var MAX_FALLOS = 5;
var BLOQUEO_SEG = 15 * 60;
var claveIntentos = /* @__PURE__ */ __name2((request) => new Request("https://cache.evilmonlive.local/intentos/" + encodeURIComponent(request.headers.get("CF-Connecting-IP") || "x")), "claveIntentos");
async function fallos(request) {
  try {
    const r = await caches.default.match(claveIntentos(request));
    return r ? Number(await r.text()) || 0 : 0;
  } catch (e) {
    return 0;
  }
}
__name(fallos, "fallos");
__name2(fallos, "fallos");
async function autorizado(request, env, { contar = true } = {}) {
  let dada = request.headers.get("X-Clave") || "";
  try {
    dada = decodeURIComponent(dada);
  } catch (e) {
  }
  if (!env.ADMIN_CLAVE || !dada)
    return false;
  const n = await fallos(request);
  if (n >= MAX_FALLOS)
    return "bloqueado";
  const a = new TextEncoder().encode(dada), b = new TextEncoder().encode(env.ADMIN_CLAVE);
  let x = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++)
    x |= a[i] ^ b[i];
  if (x === 0) {
    if (n) {
      try {
        await caches.default.delete(claveIntentos(request));
      } catch (e) {
      }
    }
    return true;
  }
  await new Promise((r) => setTimeout(r, 400));
  if (contar) {
    try {
      await caches.default.put(claveIntentos(request), new Response(String(n + 1), { headers: { "Cache-Control": "max-age=" + BLOQUEO_SEG } }));
    } catch (e) {
    }
  }
  return false;
}
__name(autorizado, "autorizado");
__name2(autorizado, "autorizado");
async function listar(env, prefix) {
  const [kv, d1] = await Promise.all([listarKV(env, prefix), buzonLeer(env, prefix)]);
  const porId = new Map(d1.map((x) => [x.id, x]));
  const ya = new Set(kv.map((x) => x.id));
  return [...d1.filter((x) => !ya.has(x.id)), ...kv.map((x) => porId.has(x.id) ? { ...x, ...porId.get(x.id) } : x)];
}
__name(listar, "listar");
__name2(listar, "listar");
async function listarKV(env, prefix) {
  const out = [];
  let cursor;
  do {
    const r = await env.BUZON.list({ prefix, cursor });
    for (const k of r.keys)
      out.push({ ...k.metadata || {}, id: k.name });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}
__name(listarKV, "listarKV");
__name2(listarKV, "listarKV");
var LIM = { url: 300, titulo: 120, streamer: 40, enviadoPor: 80, red: 20 };
var waitUntilG = null;
async function onRequest({ request, env, waitUntil }) {
  waitUntilG = waitUntil;
  if (!env.BUZON)
    return resp5({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  const aut = await autorizado(request, env);
  if (aut === "bloqueado")
    return resp5({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (aut !== true)
    return resp5({ ok: false, error: "Contrase\xF1a incorrecta" }, 401);
  if (request.method === "GET") {
    const [pend, sug, eqp, pubp, rolp, roleadores, horario, momentos, participantes, anuncios, publicaciones] = await Promise.all([listar(env, "env:"), listar(env, "sug:"), listar(env, "eqp:"), listar(env, "pubp:"), listar(env, "rolp:"), cargarRoleadores(env), cargarHorario(env), cargarMomentos(env, request.url), cargarParticipantes(env, request.url), cargarAnuncios(env, request.url), cargarPublicaciones(env)]);
    await Promise.all(eqp.map(async (it) => {
      if (!it.pk) {
        try {
          const v = await env.BUZON.get(it.id, "json");
          if (v && v.pk)
            it.pk = v.pk;
        } catch (e) {
        }
      }
    }));
    let stats = { activo: false };
    try {
      stats = await leerEstadisticas(env);
    } catch (e) {
      stats = { activo: false, error: String(e).slice(0, 120) };
    }
    let eqlog = await eqlogLeer(env);
    const ya = new Set(eqlog.map((x) => x.id)), faltan = eqp.filter((it) => !ya.has(it.id));
    if (faltan.length) {
      for (const it of faltan.slice(0, 50))
        await eqlogRegistrar(env, it.id, it);
      eqlog = await eqlogLeer(env);
    }
    const resps = await respDeIds(env, sug.map((x) => x.id));
    for (const x of sug)
      if (resps[x.id])
        x.resp = resps[x.id];
    return resp5({ ok: true, pend, sug, eqp, pubp, rolp, roleadores, horario, momentos, participantes, anuncios, publicaciones, stats, eqlog });
  }
  if (request.method !== "POST")
    return resp5({ ok: false }, 405);
  const { accion, id, datos = {}, uso } = await request.json().catch(() => ({}));
  if (accion === "guardarRoleadores") {
    const vistos = /* @__PURE__ */ new Set();
    const lista = (Array.isArray(datos.roleadores) ? datos.roleadores : []).map((r) => ({ slug: String(r.slug || "").toLowerCase().replace(/^.*kick\.com\//, "").replace(/[^a-z0-9_-]/g, "").slice(0, 40), personaje: String(r.personaje || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60), .../^\/api\/carta\/[\w-]+(\?v=\d+)?$/.test(String(r.foto || "")) ? { foto: r.foto } : {}, ...r.nombre ? { nombre: String(r.nombre).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40) } : {} })).filter((r) => r.slug && !vistos.has(r.slug) && vistos.add(r.slug)).slice(0, 200);
    await env.BUZON.put("roleadores", JSON.stringify(lista));
    await borrarCache("roleadores");
    await borrarCache("vivo");
    return resp5({ ok: true, roleadores: lista });
  }
  if (accion === "guardarParticipantes") {
    const CP = ["slug", "nombre", "x", "youtube", "tiktok", "instagram", "carta", "num"];
    const vistos = /* @__PURE__ */ new Set();
    const lista = (Array.isArray(datos.participantes) ? datos.participantes : []).slice(0, 300).map((o) => {
      const n = {};
      for (const k of CP)
        if (o && o[k] !== void 0 && o[k] !== "")
          n[k] = k === "num" ? Number(o[k]) || 0 : String(o[k]).trim().slice(0, 200);
      n.slug = String(n.slug || "").toLowerCase().replace(/^https?:\/\/(www\.)?kick\.com\//, "").replace(/[^a-z0-9_-]/g, "");
      return n;
    }).filter((o) => o.slug && !vistos.has(o.slug) && vistos.add(o.slug));
    if (!lista.length)
      return resp5({ ok: false, error: "La lista no puede quedar vac\xEDa" }, 400);
    await env.BUZON.put("participantes", JSON.stringify(lista));
    await borrarCache("participantes");
    const ren = (Array.isArray(datos.renombres) ? datos.renombres : []).map((r) => ({ de: String(r.de || "").toLowerCase().replace(/[^a-z0-9_-]/g, ""), a: String(r.a || "").toLowerCase().replace(/[^a-z0-9_-]/g, "") })).filter((r) => r.de && r.a && r.de !== r.a).slice(0, 50);
    if (ren.length) {
      if (env.STATS) {
        try {
          const st = [];
          for (const r of ren)
            for (const pre of ["kick:", "carta:"]) {
              st.push(env.STATS.prepare("INSERT INTO contadores (dia, clave, n) SELECT dia, ?2, n FROM contadores WHERE clave = ?1 ON CONFLICT (dia, clave) DO UPDATE SET n = contadores.n + excluded.n").bind(pre + r.de, pre + r.a));
              st.push(env.STATS.prepare("DELETE FROM contadores WHERE clave = ?1").bind(pre + r.de));
            }
          await env.STATS.batch(st);
        } catch (e) {
        }
      }
      const m = await cargarMomentos(env, request.url);
      let cambio = false;
      for (const k of ["eufonia", "otros"])
        for (const o of m[k] || []) {
          const r = ren.find((x) => String(o.streamer || "").toLowerCase() === x.de);
          if (r) {
            o.streamer = r.a;
            cambio = true;
          }
        }
      if (cambio) {
        m.ver = 3;
        await env.BUZON.put("momentos", JSON.stringify(m));
        await borrarCache("momentos");
      }
      const eq = await env.BUZON.get("equipos", "json");
      if (eq && eq.equipos) {
        let c2 = false;
        for (const r of ren)
          if (eq.equipos[r.de]) {
            eq.equipos[r.a] = eq.equipos[r.de];
            delete eq.equipos[r.de];
            c2 = true;
          }
        if (c2)
          await env.BUZON.put("equipos", JSON.stringify(eq));
      }
    }
    return resp5({ ok: true });
  }
  if (accion === "guardarHorario") {
    const hora = /* @__PURE__ */ __name2((v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || "")) ? String(v) : "", "hora");
    const fecha = /* @__PURE__ */ __name2((v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(v || "")) ? String(v) : "", "fecha");
    const h = {
      inicio: fecha(datos.inicio),
      abre: hora(datos.abre),
      cierra: hora(datos.cierra),
      fin: fecha(datos.fin),
      forzar: ["", "abierto", "cerrado"].includes(datos.forzar) ? datos.forzar : "",
      nota: String(datos.nota || "").trim().slice(0, 120)
    };
    if (!h.abre || !h.cierra)
      return resp5({ ok: false, error: "Pon la hora de apertura y de cierre" }, 400);
    await env.BUZON.put("horario", JSON.stringify(h));
    await borrarCache("horario");
    return resp5({ ok: true, horario: h });
  }
  if (accion === "detectarPub") {
    const url2 = String(datos.url || "").trim().slice(0, 500);
    if (!/^https?:\/\//i.test(url2))
      return resp5({ ok: false, error: "Enlace inv\xE1lido" }, 400);
    const UA2 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
    const r = { titulo: "", autor: "", red: "", imagenes: [] };
    let fotos = [];
    const dec = /* @__PURE__ */ __name2((t) => String(t || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim(), "dec");
    try {
      const tw = url2.match(/(?:twitter|x)\.com\/([\w]+)\/status\/(\d+)/i);
      if (tw) {
        r.red = "Twitter";
        const j = await fetch(`https://api.fxtwitter.com/${tw[1]}/status/${tw[2]}`, { headers: { "User-Agent": UA2 } }).then((x) => x.ok ? x.json() : null);
        const t = j && j.tweet;
        if (t) {
          r.titulo = String(t.text || "").replace(/\s*https?:\/\/t\.co\/\S+/g, "").trim();
          r.autor = "@" + ((t.author || {}).screen_name || tw[1]);
          const m = t.media || {};
          fotos = (m.photos || []).map((f) => f.url);
          if (!fotos.length)
            fotos = (m.videos || []).map((v) => v.thumbnail_url).filter(Boolean);
        } else
          r.autor = "@" + tw[1];
      } else {
        const h = new URL(url2).hostname;
        r.red = /instagram/.test(h) ? "Instagram" : /tiktok/.test(h) ? "TikTok" : /kick/.test(h) ? "Kick" : /youtu/.test(h) ? "YouTube" : "";
        const html = await fetch(url2, { headers: { "User-Agent": UA2, "Accept-Language": "es,en;q=0.8" }, redirect: "follow" }).then((x) => x.ok ? x.text() : "");
        const meta = /* @__PURE__ */ __name2((k) => {
          const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["']`, "i")) || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["']`, "i"));
          return m ? dec(m[1]) : "";
        }, "meta");
        r.titulo = meta("og:description") || meta("og:title") || meta("twitter:title");
        r.autor = meta("twitter:creator") || meta("author") || "";
        const im = meta("og:image") || meta("twitter:image");
        if (im)
          fotos = [im];
        const ig = url2.match(/instagram\.com\/([\w.]+)\/(?:p|reel)\//);
        if (!r.autor && ig)
          r.autor = "@" + ig[1];
      }
    } catch (e) {
    }
    for (const f of fotos.slice(0, 4)) {
      try {
        const x = await fetch(f, { headers: { "User-Agent": UA2 } });
        if (!x.ok)
          continue;
        const buf = new Uint8Array(await x.arrayBuffer());
        if (buf.length > 6e6)
          continue;
        let bin = "";
        for (let i = 0; i < buf.length; i += 32768)
          bin += String.fromCharCode(...buf.subarray(i, i + 32768));
        r.imagenes.push("data:" + (x.headers.get("content-type") || "image/jpeg").split(";")[0] + ";base64," + btoa(bin));
      } catch (e) {
      }
    }
    r.titulo = r.titulo.slice(0, 200);
    r.autor = r.autor.slice(0, 60);
    return resp5({ ok: true, ...r });
  }
  if (accion === "subirPub") {
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
    if (!m)
      return resp5({ ok: false, error: "Imagen inv\xE1lida" }, 400);
    const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    if (bin.length > 25e5)
      return resp5({ ok: false, error: "Imagen muy pesada" }, 400);
    const k = "pub-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } });
    return resp5({ ok: true, url: "/api/carta/" + k });
  }
  if (accion === "guardarPublicaciones") {
    const txt2 = /* @__PURE__ */ __name2((v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n), "txt");
    const lista = (Array.isArray(datos.publicaciones) ? datos.publicaciones : []).slice(0, 2e3).map((o) => ({
      id: txt2(o.id, 40).replace(/[^a-z0-9_-]/gi, "") || "p" + Date.now().toString(36),
      img: txt2(o.img, 120),
      w: Math.max(1, Math.min(5e3, Math.trunc(+o.w) || 1)),
      h: Math.max(1, Math.min(5e3, Math.trunc(+o.h) || 1)),
      titulo: txt2(o.titulo, 200),
      autor: txt2(o.autor, 60),
      red: txt2(o.red, 20),
      url: /^https?:\/\//i.test(String(o.url || "")) ? txt2(o.url, 500) : "",
      streamers: (Array.isArray(o.streamers) ? o.streamers : []).map((x) => txt2(x, 40).toLowerCase()).filter(Boolean).slice(0, 60),
      fijado: !!o.fijado,
      fecha: txt2(o.fecha, 30) || (/* @__PURE__ */ new Date()).toISOString()
    })).filter((o) => o.img.startsWith("/api/carta/pub-"));
    const antes = await cargarPublicaciones(env), usadas = new Set(lista.map((o) => o.img));
    for (const o of antes)
      if (o.img && !usadas.has(o.img) && o.img.startsWith("/api/carta/pub-")) {
        try {
          await env.BUZON.delete("carta:" + o.img.slice(11));
        } catch (e) {
        }
      }
    await env.BUZON.put("publicaciones", JSON.stringify(lista));
    await borrarCache("publicaciones");
    return resp5({ ok: true, publicaciones: lista });
  }
  if (accion === "guardarAnuncios") {
    const lista = (Array.isArray(datos.anuncios) ? datos.anuncios : []).slice(0, 200).map((o) => ({
      id: String(o.id || Date.now()).replace(/[^a-z0-9_-]/gi, "").slice(0, 60) || String(Date.now()),
      fecha: String(o.fecha || "").slice(0, 30),
      titulo: String(o.titulo || "").trim().slice(0, 150),
      texto: String(o.texto || "").trim().slice(0, 3e3),
      imagen: String(o.imagen || "").trim().slice(0, 300),
      enlaces: (Array.isArray(o.enlaces) ? o.enlaces : []).slice(0, 10).map((l) => ({ tipo: String(l.tipo || "web").slice(0, 20), texto: String(l.texto || "").trim().slice(0, 60), url: String(l.url || "").trim().slice(0, 500) })).filter((l) => /^https?:\/\//i.test(l.url))
    })).filter((o) => o.titulo || o.texto);
    let antes = [];
    try {
      const ya = await cargarAnuncios(env, request.url);
      antes = (Array.isArray(ya) ? ya : ya && ya.anuncios || []).map((x) => x.id);
    } catch (e) {
    }
    await env.BUZON.put("anuncios", JSON.stringify(lista));
    await borrarCache("anuncios");
    {
      const nuevo = lista.find((x) => !antes.includes(x.id));
      if (nuevo && antes.length && waitUntilG)
        waitUntilG(avisarAnuncio(env, nuevo));
    }
    return resp5({ ok: true, anuncios: lista });
  }
  if (accion === "detectar") {
    const url2 = String(datos.url || "").trim();
    if (!/^https?:\/\/\S+$/i.test(url2))
      return resp5({ ok: false, error: "Enlace inv\xE1lido" }, 400);
    const h = (() => {
      try {
        return new URL(url2).hostname.replace(/^www\.|^m\.|^mobile\./, "");
      } catch (e) {
        return "";
      }
    })();
    const r = { url: url2, red: "web", vertical: false };
    let oe = "";
    if (/youtube\.com|youtu\.be/.test(h)) {
      r.red = "youtube";
      r.vertical = /\/shorts\//.test(url2);
      oe = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url2);
    } else if (/tiktok\.com/.test(h)) {
      r.red = "tiktok";
      r.vertical = true;
      oe = "https://www.tiktok.com/oembed?url=" + encodeURIComponent(url2);
    } else if (/(^|\.)x\.com$|twitter\.com/.test(h)) {
      r.red = "twitter";
      oe = "https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=" + encodeURIComponent(url2.replace(/\/\/(www\.)?x\.com/, "//twitter.com"));
    } else if (/instagram\.com/.test(h)) {
      r.red = "instagram";
      r.vertical = /\/reels?\//.test(url2) || true;
    } else if (/kick\.com/.test(h)) {
      r.red = "kick";
    }
    if (oe) {
      try {
        const x = await fetch(oe, { headers: { "User-Agent": "Mozilla/5.0 (compatible; EvilMonLive/1.0)" } });
        if (x.ok) {
          const j = await x.json();
          r.titulo = j.title || "";
          r.autor = j.author_name || "";
          r.autorUrl = j.author_url || "";
          r.miniatura = j.thumbnail_url || "";
          if (j.author_unique_id)
            r.usuario = "@" + j.author_unique_id;
          if (r.red === "twitter" && j.html) {
            const t = (j.html.match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1] || "";
            r.titulo = t.replace(/<br\s*\/?>/g, " ").replace(/<a[^>]*>(pic\.twitter\.com|https?:\/\/t\.co)[^<]*<\/a>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
            const u = (r.autorUrl.match(/(?:twitter|x)\.com\/(\w+)/) || [])[1];
            if (u)
              r.usuario = "@" + u;
          }
        } else
          r.aviso = r.red + " no dio datos (" + x.status + ")";
      } catch (e) {
        r.aviso = "No se pudo leer " + r.red;
      }
    }
    if (!r.usuario) {
      const m = url2.match(/tiktok\.com\/@([\w.]+)/);
      if (m)
        r.usuario = "@" + m[1];
    }
    if (r.miniatura && r.red === "tiktok" && env.BUZON) {
      try {
        const im = await fetch(r.miniatura);
        if (im.ok) {
          const buf = await im.arrayBuffer();
          if (buf.byteLength < 15e5) {
            const k = "mini-" + Date.now().toString(36);
            await env.BUZON.put("carta:" + k, buf, { metadata: { tipo: im.headers.get("content-type") || "image/jpeg" } });
            r.miniatura = "/api/carta/" + k;
          }
        }
      } catch (e) {
      }
    }
    return resp5({ ok: true, ...r });
  }
  if (accion === "guardarMini") {
    const u = String(datos.url || "");
    let host = "";
    try {
      host = new URL(u).hostname;
    } catch (e) {
    }
    if (!/^https:/.test(u) || !/(tiktokcdn[\w-]*\.com|tiktokv\.com|ibyteimg\.com|byteimg\.com)$/.test(host))
      return resp5({ ok: false, error: "Miniatura no permitida" }, 400);
    try {
      const im = await fetch(u);
      const tipo = im.headers.get("content-type") || "";
      if (!im.ok || !tipo.startsWith("image/"))
        return resp5({ ok: false, error: "No se pudo bajar (" + im.status + ")" }, 400);
      const buf = await im.arrayBuffer();
      if (buf.byteLength > 15e5)
        return resp5({ ok: false, error: "Muy pesada" }, 400);
      const k = "mini-" + Date.now().toString(36);
      await env.BUZON.put("carta:" + k, buf, { metadata: { tipo } });
      return resp5({ ok: true, url: "/api/carta/" + k });
    } catch (e) {
      return resp5({ ok: false, error: "No se pudo bajar" }, 400);
    }
  }
  if (accion === "unirEstadistica") {
    if (!env.STATS)
      return resp5({ ok: false, error: "Estad\xEDsticas no conectadas" }, 400);
    const de = String(datos.de || ""), a2 = String(datos.a || "");
    if (!de || !a2 || de === a2)
      return resp5({ ok: false, error: "Datos inv\xE1lidos" }, 400);
    await env.STATS.batch([
      env.STATS.prepare("INSERT INTO contadores (dia, clave, n) SELECT dia, ?2, n FROM contadores WHERE clave = ?1 ON CONFLICT (dia, clave) DO UPDATE SET n = contadores.n + excluded.n").bind(de, a2),
      env.STATS.prepare("DELETE FROM contadores WHERE clave = ?1").bind(de)
    ]);
    return resp5({ ok: true });
  }
  if (accion === "borrarEstadistica") {
    if (!env.STATS)
      return resp5({ ok: false, error: "Estad\xEDsticas no conectadas" }, 400);
    const clave = String(datos.clave || ""), dia = String(datos.dia || ""), pref = String(datos.prefijo || "");
    if (datos.todo === true)
      await env.STATS.batch([env.STATS.prepare("DELETE FROM contadores"), env.STATS.prepare("DELETE FROM sesiones")]);
    else if (dia && !clave)
      await env.STATS.prepare("DELETE FROM contadores WHERE dia = ?1").bind(dia).run();
    else if (clave)
      await env.STATS.prepare("DELETE FROM contadores WHERE clave = ?1").bind(clave).run();
    else if (pref)
      await env.STATS.prepare("DELETE FROM contadores WHERE clave LIKE ?1").bind(pref.replace(/[%_]/g, "") + "%").run();
    else
      return resp5({ ok: false, error: "Nada que borrar" }, 400);
    return resp5({ ok: true });
  }
  if (accion === "subirCarta") {
    const slug = String(datos.slug || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
    if (!slug || !m)
      return resp5({ ok: false, error: "Imagen inv\xE1lida" }, 400);
    const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    if (bin.length > 15e5)
      return resp5({ ok: false, error: "Imagen muy pesada" }, 400);
    await env.BUZON.put("carta:" + slug, bin, { metadata: { tipo: m[1] } });
    return resp5({ ok: true, url: "/api/carta/" + slug + "?v=" + Date.now() });
  }
  if (accion === "guardarMomentos") {
    const CAMPOS = ["url", "titulo", "streamer", "enviadoPor", "red", "fecha", "autor", "prueba", "propietario", "propNombre", "formato", "mini"];
    const lim = /* @__PURE__ */ __name2((arr) => (Array.isArray(arr) ? arr : []).slice(0, 5e3).filter((o) => o && /^https?:\/\//.test(String(o.url || ""))).map((o) => {
      const n = {};
      for (const k of CAMPOS)
        if (o[k] !== void 0 && o[k] !== "")
          n[k] = k === "prueba" || k === "propietario" ? !!o[k] : String(o[k]).slice(0, 300);
      if (Array.isArray(o.streamers)) {
        const ss = [...new Set(o.streamers.map((x) => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40)).filter(Boolean))].slice(0, 60);
        if (ss.length) {
          n.streamers = ss;
          n.streamer = ss[0];
        } else
          delete n.streamer;
      }
      return n;
    }), "lim");
    const m = { eufonia: lim(datos.eufonia), otros: lim(datos.otros), ocultos: (Array.isArray(datos.ocultos) ? datos.ocultos : []).map(String).slice(0, 5e3), ver: 3 };
    await env.BUZON.put("momentos", JSON.stringify(m));
    await borrarCache("momentos");
    return resp5({ ok: true });
  }
  if (!id || !/^(env|pub|pubp|rolp|sug|eqp):/.test(id))
    return resp5({ ok: false, error: "id inv\xE1lido" }, 400);
  const actual = await buzonUno(env, id) || (await env.BUZON.getWithMetadata(id, "json")).value;
  if (!actual && accion !== "borrar")
    return resp5({ ok: false, error: "Ya no existe" }, 404);
  const edit = {};
  for (const k of Object.keys(LIM))
    if (datos[k] !== void 0)
      edit[k] = String(datos[k]).trim().slice(0, LIM[k]);
  if (Array.isArray(datos.streamers)) {
    const ss = [...new Set(datos.streamers.map((x) => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40)).filter(Boolean))].slice(0, 60);
    edit.streamers = ss;
    edit.streamer = ss[0] || "";
  }
  if (typeof datos.mini === "string" && /^\/api\/carta\/[\w-]+(\?v=\d+)?$/.test(datos.mini)) {
    edit.mini = datos.mini;
    if (["vertical", "horizontal"].includes(datos.formato))
      edit.formato = datos.formato;
  }
  if (accion === "borrar") {
    const img = String(actual && actual.img || "");
    if (img.startsWith("/api/carta/eqp-"))
      await env.BUZON.delete("carta:" + img.slice(11));
    if (id.startsWith("pubp:") && !datos.conservar)
      for (const x of actual && actual.imgs || []) {
        const u = String(x.img || "");
        if (u.startsWith("/api/carta/pub-"))
          await env.BUZON.delete("carta:" + u.slice(11));
      }
    await env.BUZON.delete(id);
    await buzonBorrar(env, id);
    if (id.startsWith("sug:")) {
      if (img.startsWith("/api/carta/sug-"))
        await env.BUZON.delete("carta:" + img.slice(11));
      const r = await respBorrar(env, id);
      if (r && String(r.img || "").startsWith("/api/carta/resp-"))
        await env.BUZON.delete("carta:" + String(r.img).slice(11));
    }
    if (id.startsWith("eqp:")) {
      if (uso === "borrado")
        await eqlogBorrar(env, id);
      else
        await eqlogMarcar(env, id, ["agregado", "usado", "reemplazado"].includes(uso) ? uso : "descartado");
    }
    return resp5({ ok: true });
  }
  if (accion === "responder" && id.startsWith("sug:")) {
    const texto = String(datos.texto || "").replace(/\u0000/g, "").trim().slice(0, 1500);
    if (!texto)
      return resp5({ ok: false, error: "Escribe la respuesta" }, 400);
    let img = /^\/api\/carta\/resp-[\w-]+$/.test(String(datos.imgActual || "")) ? datos.imgActual : "";
    const m = String(datos.imagen || "").match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      const bin = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
      if (bin.length > 25e5)
        return resp5({ ok: false, error: "Imagen muy pesada" }, 400);
      const k = "resp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await env.BUZON.put("carta:" + k, bin, { metadata: { tipo: m[1] } });
      img = "/api/carta/" + k;
    }
    const fila = await respGuardar(env, id, texto, img);
    let avisado = false;
    if (fila && fila.sub) {
      try {
        const st = await enviarUno(await vapid(env), JSON.parse(fila.sub), { titulo: "\u{1F4AC} Respondimos tu sugerencia", cuerpo: texto.slice(0, 140), url: "/#respuesta", tag: "resp-" + id });
        avisado = st >= 200 && st < 300;
      } catch (e) {
      }
    }
    return resp5({ ok: true, avisado, img, tieneTok: !!(fila && fila.tok) });
  }
  if (accion === "hecha" && id.startsWith("sug:")) {
    const n = { ...actual, hecha: typeof datos.hecha === "boolean" ? datos.hecha : !actual.hecha };
    delete n.id;
    await env.BUZON.put(id, JSON.stringify(n), { metadata: n });
    await buzonGuardar(env, id, n);
    return resp5({ ok: true });
  }
  if (accion === "aprobar" && id.startsWith("env:")) {
    const credito = actual.propio ? actual.usuario || actual.nombre || "" : "";
    const pub = { url: actual.url, titulo: actual.titulo || "", streamer: actual.streamer || "", enviadoPor: credito, red: actual.red || "", fecha: (/* @__PURE__ */ new Date()).toISOString(), ...Array.isArray(actual.streamers) ? { streamers: actual.streamers } : {}, ...edit };
    if (Array.isArray(pub.streamers) && !pub.streamers.length)
      delete pub.streamers;
    const m = await cargarMomentos(env, request.url);
    m.otros = [pub, ...m.otros || []];
    await env.BUZON.put("momentos", JSON.stringify(m));
    await borrarCache("momentos");
    await env.BUZON.delete(id);
    await buzonBorrar(env, id);
    return resp5({ ok: true });
  }
  if (accion === "editar") {
    const n = { ...actual, ...edit };
    delete n.id;
    const meta = { ...n };
    if (meta.pk) {
      meta.n = meta.pk.length;
      delete meta.pk;
    }
    await env.BUZON.put(id, JSON.stringify(n), { metadata: meta });
    await buzonGuardar(env, id, n);
    return resp5({ ok: true });
  }
  return resp5({ ok: false, error: "acci\xF3n no v\xE1lida" }, 400);
}
__name(onRequest, "onRequest");
__name2(onRequest, "onRequest");
var resp6 = /* @__PURE__ */ __name2((obj, status = 200, cache = "no-store") => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache } }), "resp");
var vacio = /* @__PURE__ */ __name2(() => ({ publico: false, act: "", equipos: {} }), "vacio");
var limpiarPk = /* @__PURE__ */ __name2((o) => {
  const id = Math.trunc(Number(o && o.id));
  if (!(id >= 1 && id <= 2e4))
    return null;
  const n = { id, nv: Math.min(100, Math.max(1, Math.trunc(Number(o.nv)) || 1)) };
  const apodo = String(o.apodo || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 24);
  if (apodo)
    n.apodo = apodo;
  if (o.shiny)
    n.shiny = true;
  if (o.ko)
    n.ko = true;
  return n;
}, "limpiarPk");
async function onRequest2({ request, env }) {
  if (!env.BUZON)
    return resp6({ ok: false, error: "Falta conectar el almacenamiento (BUZON)" }, 503);
  const leerKV = /* @__PURE__ */ __name2(async () => await env.BUZON.get("equipos", "json") || vacio(), "leerKV");
  if (request.method === "GET") {
    if (request.headers.get("X-Clave") && await autorizado(request, env, { contar: false }) === true)
      return resp6({ ok: true, ...await leerKV() });
    const pub = await conCache("equipos", 30, leerKV);
    if (pub.publico)
      return resp6({ ok: true, ...pub }, 200, "public, max-age=20");
    return resp6({ ok: false, privado: true }, 404);
  }
  if (request.method !== "POST")
    return resp6({ ok: false }, 405);
  const aut = await autorizado(request, env);
  if (aut === "bloqueado")
    return resp6({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (aut !== true)
    return resp6({ ok: false, error: "Contrase\xF1a incorrecta" }, 401);
  const b = await request.json().catch(() => ({}));
  const datos = await leerKV();
  const ahora = (/* @__PURE__ */ new Date()).toISOString();
  for (const [slugCrudo, lista] of Object.entries(b.cambios || {}).slice(0, 300)) {
    const slug = String(slugCrudo).toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!slug)
      continue;
    const limpia = /* @__PURE__ */ __name2((v) => (Array.isArray(v) ? v : []).map(limpiarPk).filter(Boolean), "limpia");
    const ant = datos.equipos[slug] || {};
    const pk = limpia(Array.isArray(lista) ? lista : lista && lista.pk).slice(0, 6);
    const pc = (Array.isArray(lista) ? limpia(ant.pc) : limpia(lista && lista.pc)).slice(0, 150);
    if (pk.length || pc.length) {
      datos.equipos[slug] = { pk, act: ahora };
      if (pc.length)
        datos.equipos[slug].pc = pc;
      const f = !Array.isArray(lista) && lista && lista.fan;
      if (f && typeof f === "object") {
        const u = String(f.u || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60), red = String(f.red || "").trim().slice(0, 20);
        datos.equipos[slug].fan = u ? { u, red } : {};
      }
    } else
      delete datos.equipos[slug];
  }
  if (typeof b.publico === "boolean")
    datos.publico = b.publico;
  datos.act = ahora;
  await env.BUZON.put("equipos", JSON.stringify(datos));
  await borrarCache("equipos");
  return resp6({ ok: true, ...datos });
}
__name(onRequest2, "onRequest2");
__name2(onRequest2, "onRequest");
var resp7 = /* @__PURE__ */ __name2((obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }), "resp");
async function onRequest3({ request, env }) {
  if (!env.BUZON)
    return resp7({ ok: false, error: "Falta BUZON" }, 503);
  const aut = await autorizado(request, env);
  if (aut === "bloqueado")
    return resp7({ ok: false, error: "Demasiados intentos. Espera 15 minutos." }, 429);
  if (aut !== true)
    return resp7({ ok: false, error: "Contrase\xF1a incorrecta" }, 401);
  if (request.method === "GET") {
    const v = await vapid(env), subs2 = await leerSubs(env);
    return resp7({ ok: true, pub: v.pub, subs: subs2.map((s) => ({ endpoint: s.endpoint, nombre: s.nombre, tipos: s.tipos, fecha: s.fecha })) });
  }
  const b = await request.json().catch(() => ({}));
  let subs = await leerSubs(env);
  if (b.accion === "suscribir") {
    const s = b.sub || {};
    if (!/^https:\/\//.test(s.endpoint || "") || !s.keys || !s.keys.p256dh || !s.keys.auth)
      return resp7({ ok: false, error: "Suscripci\xF3n inv\xE1lida" }, 400);
    const tipos = { clip: true, sugerencia: true, equipo: true, ...b.tipos || {} };
    subs = subs.filter((x) => x.endpoint !== s.endpoint);
    subs.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, tipos, nombre: String(b.nombre || "Dispositivo").slice(0, 60), fecha: (/* @__PURE__ */ new Date()).toISOString() });
    await guardarSubs(env, subs);
    return resp7({ ok: true });
  }
  if (b.accion === "tipos") {
    const s = subs.find((x) => x.endpoint === b.endpoint);
    if (s) {
      s.tipos = { ...s.tipos, ...b.tipos || {} };
      await guardarSubs(env, subs);
    }
    return resp7({ ok: !!s });
  }
  if (b.accion === "quitar") {
    await guardarSubs(env, subs.filter((x) => x.endpoint !== b.endpoint));
    return resp7({ ok: true });
  }
  if (b.accion === "prueba") {
    const r = await avisarAdmin(env, "prueba", { titulo: "\u{1F514} Prueba de avisos", cuerpo: "\xA1Funciona! As\xED te van a llegar los env\xEDos de la gente.", url: "/#admin", tag: "prueba" });
    return resp7({ ok: true, ...r });
  }
  return resp7({ ok: false, error: "Acci\xF3n desconocida" }, 400);
}
__name(onRequest3, "onRequest3");
__name2(onRequest3, "onRequest");
var routes = [
  {
    routePath: "/api/carta/:slug",
    mountPath: "/api/carta",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/api/anuncios",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/api/avisos",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/api/avisos",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/detectar",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet4]
  },
  {
    routePath: "/api/enviar",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  },
  {
    routePath: "/api/evento",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost3]
  },
  {
    routePath: "/api/horario",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet5]
  },
  {
    routePath: "/api/kickclip",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet6]
  },
  {
    routePath: "/api/momentos",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet7]
  },
  {
    routePath: "/api/participantes",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet8]
  },
  {
    routePath: "/api/publicaciones",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet9]
  },
  {
    routePath: "/api/respuestas",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost4]
  },
  {
    routePath: "/api/vivo",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet10]
  },
  {
    routePath: "/api/admin",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest]
  },
  {
    routePath: "/api/equipos",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest2]
  },
  {
    routePath: "/api/push",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest3]
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult) {
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: mountMatchResult.path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url2 = input;
        if (typeof input === "string") {
          url2 = new URL(input, request.url).toString();
        }
        request = new Request(url2, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: () => {
            isFailOpen = true;
          }
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = /* @__PURE__ */ __name(class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
}, "__Facade_ScheduledController__");
__name2(__Facade_ScheduledController__, "__Facade_ScheduledController__");
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../tools/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../tools/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-7Iy2a4/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// ../tools/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-7Iy2a4/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
__name(__Facade_ScheduledController__2, "__Facade_ScheduledController__");
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.9550683712629959.js.map
