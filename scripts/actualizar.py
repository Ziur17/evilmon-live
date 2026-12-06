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


def lotes(xs, n):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


def main():
    base = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(base, "..", "sitio", "participantes.json"), encoding="utf-8") as fh:
        slugs = [p["slug"] for p in json.load(fh)["participantes"]]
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
    out = {"actualizado": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "canales": canales, "noExisten": faltan}
    with open("vivo.json", "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(canales)} canales · {sum(c['vivo'] for c in canales.values())} en vivo · no existen: {faltan}")


if __name__ == "__main__":
    main()
