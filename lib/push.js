// Notificaciones push para el admin (Web Push estándar: VAPID + cifrado aes128gcm, RFC 8291/8292).
// Las llaves VAPID se crean solas la primera vez y se guardan en KV ("push:vapid"); las suscripciones en "push:subs".
const te = new TextEncoder();
const b64u = buf => { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const deB64u = str => { str = String(str).replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "="; const bin = atob(str); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const junta = (...ps) => { const n = ps.reduce((a, p) => a + p.length, 0), u = new Uint8Array(n); let o = 0; for (const p of ps) { u.set(p, o); o += p.length; } return u; };

export async function vapid(env) {
  let v = await env.BUZON.get("push:vapid", "json");
  if (v && v.jwk && v.pub) return v;
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", k.privateKey), pub = b64u(await crypto.subtle.exportKey("raw", k.publicKey));
  v = { jwk, pub }; await env.BUZON.put("push:vapid", JSON.stringify(v)); return v;
}
export async function leerSubs(env) { return (await env.BUZON.get("push:subs", "json")) || []; }
export async function guardarSubs(env, subs) { await env.BUZON.put("push:subs", JSON.stringify(subs.slice(-15))); }

async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
// Cifra el mensaje para una suscripción (aes128gcm)
export async function cifrar(sub, texto) {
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
async function jwt(v, aud) {
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const cuerpo = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:admin@evilmonlive.com" })));
  const k = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(cab + "." + cuerpo));
  return cab + "." + cuerpo + "." + b64u(firma);
}
// Envía un aviso a una suscripción. Devuelve el código HTTP (404/410 = el dispositivo ya no existe).
export async function enviarUno(v, s, msg) {
  const u = new URL(s.endpoint), cuerpo = await cifrar(s, typeof msg === "string" ? msg : JSON.stringify(msg));
  const r = await fetch(s.endpoint, { method: "POST", body: cuerpo, headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "21600", Urgency: "high", Authorization: `vapid t=${await jwt(v, u.origin)}, k=${v.pub}` } });
  return r.status;
}
// Solo se aceptan servicios de push conocidos (evita que usen la página para hacer peticiones a otros sitios)
export const endpointValido = e => { try { const u = new URL(e); return u.protocol === "https:" && /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/.test(u.hostname); } catch (_) { return false; } };
// Envía {titulo, cuerpo, url, tag} a todos los dispositivos del admin que tengan activado ese tipo
export async function avisarAdmin(env, tipo, msg) {
  try {
    const subs = await leerSubs(env); if (!subs.length) return { enviados: 0 };
    const v = await vapid(env), texto = JSON.stringify(msg); let enviados = 0, cambio = false;
    const vivas = [];
    for (const s of subs) {
      if (tipo !== "prueba" && s.tipos && s.tipos[tipo] === false) { vivas.push(s); continue; }
      try {
        const u = new URL(s.endpoint), cuerpo = await cifrar(s, texto);
        const r = await fetch(s.endpoint, { method: "POST", body: cuerpo, headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", Authorization: `vapid t=${await jwt(v, u.origin)}, k=${v.pub}` } });
        if (r.status === 404 || r.status === 410) { cambio = true; continue; } // el dispositivo ya no existe
        if (r.ok) enviados++;
        vivas.push(s);
      } catch (e) { vivas.push(s); }
    }
    if (cambio) await guardarSubs(env, vivas);
    return { enviados };
  } catch (e) { return { enviados: 0, error: String(e).slice(0, 120) }; }
}
