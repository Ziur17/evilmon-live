// Horario del servidor (KV "horario"). Horas en hora de Ecuador (UTC-5, sin cambio de horario).
export const HOR_BASE = { inicio: "2026-12-07T17:00", abre: "17:00", cierra: "23:00", fin: "", forzar: "", nota: "" };
export async function cargarHorario(env) {
  const h = env.BUZON ? await env.BUZON.get("horario", "json") : null;
  return { ...HOR_BASE, ...(h || {}) };
}
