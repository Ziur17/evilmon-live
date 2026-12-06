"""Lee de la API OFICIAL de Kick quién está en vivo (espectadores, título, miniatura, desde cuándo) y la foto de cada
participante, y escribe vivo.json. Lo corre GitHub Actions cada minuto (bucle que se relanza solo) (no hace falta ninguna PC prendida)."""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

API = "https://api.kick.com/public/v1"
UA = {"User-Agent": "EvilMonLive/1.0 (+https://github.com/Ziur17/evilmon-live)", "Accept": "application/json"}


def pedir(url, datos=None, token=None, intentos=3):
    h = dict(UA)
    if token:
        h["Authorization"] = "Bearer " + token
    if datos is not None:
        datos = urllib.parse.urlencode(datos).encode()
        h["Content-Type"] = "application/x-www-form-urlencoded"
    for i in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=datos, headers=h), timeout=25) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            cuerpo = e.read()[:300]
            if e.code in (429, 500, 502, 503) and i < intentos - 1:
                time.sleep(3 * (i + 1))
                continue
            raise RuntimeError(f"HTTP {e.code} en {url.split('?')[0]}: {cuerpo!r}")
        except Exception:
            if i < intentos - 1:
                time.sleep(3)
                continue
            raise


def texto(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124 Safari/537.36", "Accept-Language": "es"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf-8", "replace")


def titulos_manuales(previos):
    """Títulos y autor de los videos de YouTube puestos a mano en sitio/momentos.json (vía oEmbed público)."""
    import re
    out = dict(previos)
    mom = None
    for fuente in ("https://evilmonlive.com/api/momentos?t=%d", "https://raw.githubusercontent.com/Ziur17/evilmon-live/main/sitio/momentos.json?t=%d"):
        try:
            req = urllib.request.Request(fuente % time.time(), headers={"User-Agent": "EvilMonLive"})
            with urllib.request.urlopen(req, timeout=20) as r:
                mom = json.load(r)
            break
        except Exception as e:
            print("momentos no leídos de", fuente, e)
    if not mom:
        return out
    for lista in ("eufonia", "otros"):
        for it in mom.get(lista) or []:
            url = it.get("url", "")
            tt = re.search(r"tiktok\.com/.*/video/(\d+)", url)
            if tt:
                k = "tt:" + tt.group(1)
                if k in out and time.time() - out[k].get("t", 0) < 6 * 3600:
                    continue
                try:
                    d = json.loads(texto("https://www.tiktok.com/oembed?url=" + urllib.parse.quote(url, safe="")))
                    if d.get("thumbnail_url") or d.get("title"):
                        out[k] = {"titulo": d.get("title", ""), "autor": d.get("author_name", ""), "mini": d.get("thumbnail_url", ""), "t": time.time()}
                    else:
                        out.pop(k, None)
                except Exception as e:
                    print("sin datos de TikTok", tt.group(1), e)
                continue
            m = re.search(r"(?:v=|youtu\.be/|shorts/|embed/)([\w-]{11})", url)
            if not m or (m.group(1) in out and "autorUrl" in out[m.group(1)]):
                continue
            try:
                d = json.loads(texto("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote("https://www.youtube.com/watch?v=" + m.group(1), safe="")))
                out[m.group(1)] = {"titulo": d.get("title", ""), "autor": d.get("author_name", ""), "autorUrl": d.get("author_url", "")}
            except Exception as e:
                print("sin título para", m.group(1), e)
    for k, v in list(out.items()):
        u = isinstance(v, dict) and v.get("autorUrl")
        if not u or v.get("autorFoto"):
            continue
        ck = "av:" + u
        if ck not in out:
            try:
                html = texto(u)
                mm = re.search(r'<meta property="og:image" content="([^"]+)"', html)
                out[ck] = {"foto": mm.group(1) if mm else ""}
            except Exception as e:
                print("sin foto de canal", u, e)
                continue
        v["autorFoto"] = out[ck].get("foto", "")
    return out


def videos_youtube(handle, desde, previo):
    """Últimos videos del canal de YouTube (RSS público). Se refresca cada 10 min; si falla, se deja lo anterior."""
    import re
    import xml.etree.ElementTree as ET
    if previo and time.time() - previo.get("t", 0) < 600:
        return previo
    try:
        cid = (previo or {}).get("canal")
        if not cid:
            html = texto(f"https://www.youtube.com/@{handle}")
            m = re.search(r'"(?:channelId|externalId)":"(UC[\w-]{22})"', html) or re.search(r'channel/(UC[\w-]{22})', html)
            cid = m.group(1)
        xml = texto(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}")
        ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
        vids = []
        for e in ET.fromstring(xml).findall("a:entry", ns):
            pub = e.findtext("a:published", "", ns)
            if pub[:10] < desde:
                continue
            link = e.find("a:link", ns).get("href", "")
            vids.append({"id": e.findtext("yt:videoId", "", ns), "titulo": e.findtext("a:title", "", ns), "fecha": pub, "short": "/shorts/" in link})
        return {"t": time.time(), "canal": cid, "videos": vids, "titulos": titulos_manuales((previo or {}).get("titulos") or {})}
    except Exception as e:
        print("YouTube sin datos:", e)
        return previo or {"t": time.time(), "videos": []}


def lotes(xs, n):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


def main():
    base = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(base, "..", "sitio", "participantes.json"), encoding="utf-8") as fh:
        cfg = json.load(fh)
    slugs = [p["slug"] for p in cfg["participantes"]]
    try:
        req = urllib.request.Request("https://evilmonlive.com/api/participantes?t=%d" % time.time(), headers={"User-Agent": "EvilMonLive"})
        with urllib.request.urlopen(req, timeout=20) as r:
            web = [p["slug"] for p in json.load(r).get("participantes", []) if p.get("slug")]
        if web:
            slugs = web
    except Exception as e:
        print("lista de la página no leída, uso el archivo:", e)
    tok = pedir("https://id.kick.com/oauth/token", {"grant_type": "client_credentials",
                                                    "client_id": os.environ["KICK_CLIENT_ID"],
                                                    "client_secret": os.environ["KICK_CLIENT_SECRET"]})["access_token"]
    canales, ids = {}, {}
    for grupo in lotes(slugs, 25):
        q = urllib.parse.urlencode([("slug", s) for s in grupo])
        r = pedir(f"{API}/channels?{q}", token=tok)
        lista = r.get("data") or []
        if "-v" in sys.argv and lista:
            print("muestra canal:", json.dumps(lista[0], ensure_ascii=False)[:900])
        for c in lista:
            slug = (c.get("slug") or "").lower()
            st = c.get("stream") or {}
            canales[slug] = {
                "vivo": bool(st.get("is_live")),
                "espectadores": st.get("viewer_count") or 0,
                "inicio": st.get("start_time") or st.get("started_at") or "",
                "miniatura": st.get("thumbnail") or "",
                "titulo": c.get("stream_title") or "",
                "categoria": (c.get("category") or {}).get("name") or "",
                "banner": c.get("banner_picture") or "",
            }
            if c.get("broadcaster_user_id"):
                ids[c["broadcaster_user_id"]] = slug
    # foto de perfil y nombre (la API de canales no trae la foto)
    for grupo in lotes(list(ids), 25):
        q = urllib.parse.urlencode([("id", i) for i in grupo])
        try:
            r = pedir(f"{API}/users?{q}", token=tok)
            for u in r.get("data") or []:
                slug = ids.get(u.get("user_id"))
                if slug:
                    canales[slug]["foto"] = u.get("profile_picture") or ""
                    canales[slug]["nombre"] = u.get("name") or slug
        except Exception as e:
            print("sin fotos:", e)
    # miniatura del directo (la de /livestreams es la más fresca)
    vivos = [i for i, s in ids.items() if canales[s]["vivo"]]
    for grupo in lotes(vivos, 25):
        q = urllib.parse.urlencode([("broadcaster_user_id", i) for i in grupo])
        try:
            r = pedir(f"{API}/livestreams?{q}", token=tok)
            for l in r.get("data") or []:
                slug = ids.get(l.get("broadcaster_user_id"))
                if slug:
                    c = canales[slug]
                    c["miniatura"] = l.get("thumbnail") or c["miniatura"]
                    c["espectadores"] = l.get("viewer_count") or c["espectadores"]
                    c["inicio"] = l.get("started_at") or c["inicio"]
                    c["titulo"] = l.get("stream_title") or c["titulo"]
                    c["foto"] = c.get("foto") or l.get("profile_picture") or ""
        except Exception as e:
            print("sin miniaturas:", e)
    faltan = [s for s in slugs if s not in canales]
    previo = None
    try:
        with open("vivo.json", encoding="utf-8") as fh:
            previo = json.load(fh).get("youtube")
    except Exception:
        pass
    yt = videos_youtube(cfg.get("momentos", {}).get("youtube", "EufoniaStudio"), cfg.get("momentos", {}).get("desde", "2026-12-01"), previo)
    out = {"actualizado": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "canales": canales, "noExisten": faltan, "youtube": yt}
    with open("vivo.json", "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(canales)} canales · {sum(c['vivo'] for c in canales.values())} en vivo · no existen: {faltan}")


if __name__ == "__main__":
    main()
