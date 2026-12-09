import { onRequestGet as __api_carta__slug__js_onRequestGet } from "/home/claude/evilmon-live/functions/api/carta/[slug].js"
import { onRequestGet as __api_anuncios_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/anuncios.js"
import { onRequestGet as __api_avisos_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/avisos.js"
import { onRequestPost as __api_avisos_js_onRequestPost } from "/home/claude/evilmon-live/functions/api/avisos.js"
import { onRequestGet as __api_detectar_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/detectar.js"
import { onRequestPost as __api_enviar_js_onRequestPost } from "/home/claude/evilmon-live/functions/api/enviar.js"
import { onRequestPost as __api_evento_js_onRequestPost } from "/home/claude/evilmon-live/functions/api/evento.js"
import { onRequestGet as __api_horario_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/horario.js"
import { onRequestGet as __api_kickclip_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/kickclip.js"
import { onRequestGet as __api_momentos_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/momentos.js"
import { onRequestGet as __api_participantes_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/participantes.js"
import { onRequestGet as __api_publicaciones_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/publicaciones.js"
import { onRequestPost as __api_respuestas_js_onRequestPost } from "/home/claude/evilmon-live/functions/api/respuestas.js"
import { onRequestGet as __api_vivo_js_onRequestGet } from "/home/claude/evilmon-live/functions/api/vivo.js"
import { onRequest as __api_admin_js_onRequest } from "/home/claude/evilmon-live/functions/api/admin.js"
import { onRequest as __api_equipos_js_onRequest } from "/home/claude/evilmon-live/functions/api/equipos.js"
import { onRequest as __api_push_js_onRequest } from "/home/claude/evilmon-live/functions/api/push.js"

export const routes = [
    {
      routePath: "/api/carta/:slug",
      mountPath: "/api/carta",
      method: "GET",
      middlewares: [],
      modules: [__api_carta__slug__js_onRequestGet],
    },
  {
      routePath: "/api/anuncios",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_anuncios_js_onRequestGet],
    },
  {
      routePath: "/api/avisos",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_avisos_js_onRequestGet],
    },
  {
      routePath: "/api/avisos",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_avisos_js_onRequestPost],
    },
  {
      routePath: "/api/detectar",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_detectar_js_onRequestGet],
    },
  {
      routePath: "/api/enviar",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_enviar_js_onRequestPost],
    },
  {
      routePath: "/api/evento",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_evento_js_onRequestPost],
    },
  {
      routePath: "/api/horario",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_horario_js_onRequestGet],
    },
  {
      routePath: "/api/kickclip",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_kickclip_js_onRequestGet],
    },
  {
      routePath: "/api/momentos",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_momentos_js_onRequestGet],
    },
  {
      routePath: "/api/participantes",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_participantes_js_onRequestGet],
    },
  {
      routePath: "/api/publicaciones",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_publicaciones_js_onRequestGet],
    },
  {
      routePath: "/api/respuestas",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_respuestas_js_onRequestPost],
    },
  {
      routePath: "/api/vivo",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_vivo_js_onRequestGet],
    },
  {
      routePath: "/api/admin",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_admin_js_onRequest],
    },
  {
      routePath: "/api/equipos",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_equipos_js_onRequest],
    },
  {
      routePath: "/api/push",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_push_js_onRequest],
    },
  ]