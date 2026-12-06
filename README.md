# EvilMon Live

Página de la serie **EvilMon** (Cobblemon en Kick): quién está en vivo, participantes y sus redes.
Hecha por [Soaringcitos](https://x.com/soaringcitos).

- `sitio/` → la página (GitHub Pages). Participantes en `sitio/participantes.json`.
- `scripts/actualizar.py` → lee la API oficial de Kick cada ~5 min (GitHub Actions) y guarda `vivo.json` en la rama `datos`.
- Claves en *Settings → Secrets → Actions*: `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`.
- Para apagarla: *Actions → Datos de Kick → Disable workflow* y *Settings → Pages → Unpublish*.
