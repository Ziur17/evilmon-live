// Roleadores de la serie (no compiten): KV "roleadores" = [{slug, personaje}]. La primera vez se llena con la lista inicial.
const INICIAL = [
  { slug: "mocatito", personaje: "Pikachu gordo" },
  { slug: "airi_han", personaje: "Jessie" },
  { slug: "zetadreing", personaje: "James" },
  { slug: "garibaldigameboy", personaje: "Stunfisk" },
  { slug: "shiroganekuroba", personaje: "Piplup" },
];
export async function cargarRoleadores(env) {
  if (!env.BUZON) return INICIAL;
  const m = await env.BUZON.get("roleadores", "json");
  if (Array.isArray(m)) return m;
  await env.BUZON.put("roleadores", JSON.stringify(INICIAL));
  return INICIAL;
}
