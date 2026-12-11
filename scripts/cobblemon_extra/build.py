# Genera sitio/cobblemon.json + sitio/cobblemon.png (pestaña Cobblemon: Cocina, Cebos y Crafteos).
# Datos sacados del jar de Cobblemon 1.8.4 (perfil de Modrinth de Jhonatan) y de Minecraft 1.21.1 (íconos de ingredientes).
# Uso: B=carpeta con el jar de Cobblemon descomprimido, MC=carpeta con el jar de Minecraft descomprimido.
import json, glob, os, hashlib
from PIL import Image
B = os.environ.get("B", "/home/claude/cobjar")
MC = os.environ.get("MC", "/home/claude/mcjar") + "/assets/minecraft"
SAL = os.path.join(os.path.dirname(__file__), "..", "..", "sitio")
def lj(p):
    try: return json.load(open(p, encoding="utf-8"))
    except Exception: return {}
NAV = os.environ.get("NAV", "/home/claude/navjar")  # mod Cobblenav (PokéNav)
LANG = [lj(f"{B}/assets/cobblemon/lang/{x}.json") for x in ("es_ec", "es_es", "es_mx", "en_us")]
LNAV = [lj(f"{NAV}/assets/cobblenav/lang/{x}.json") for x in ("es_es", "en_us")]
def tr(k):
    for l in LANG:
        if l.get(k): return l[k]
    return None
VAN = lj(os.path.join(os.path.dirname(__file__), "..", "objetos", "vanilla_es.json"))
VAN.update({  # ingredientes normales que faltaban en español
 "minecraft:honey_bottle": "Botella de miel", "minecraft:wheat": "Trigo", "minecraft:sugar": "Azúcar", "minecraft:milk_bucket": "Cubo de leche",
 "minecraft:egg": "Huevo", "minecraft:bowl": "Cuenco", "minecraft:apple": "Manzana", "minecraft:golden_apple": "Manzana dorada",
 "minecraft:enchanted_golden_apple": "Manzana dorada encantada", "minecraft:glistering_melon_slice": "Rodaja de sandía reluciente",
 "minecraft:golden_carrot": "Zanahoria dorada", "minecraft:carrot": "Zanahoria", "minecraft:potato": "Papa", "minecraft:baked_potato": "Papa asada",
 "minecraft:beetroot": "Remolacha", "minecraft:brown_mushroom": "Hongo marrón", "minecraft:red_mushroom": "Hongo rojo", "minecraft:cocoa_beans": "Granos de cacao",
 "minecraft:melon_slice": "Rodaja de sandía", "minecraft:pumpkin": "Calabaza", "minecraft:sweet_berries": "Bayas dulces", "minecraft:glow_berries": "Bayas luminosas",
 "minecraft:honeycomb": "Panal", "minecraft:cookie": "Galleta", "minecraft:bread": "Pan", "minecraft:cake": "Pastel", "minecraft:pumpkin_pie": "Pastel de calabaza",
 "minecraft:cod": "Bacalao crudo", "minecraft:salmon": "Salmón crudo", "minecraft:beef": "Carne de res cruda", "minecraft:porkchop": "Chuleta de cerdo cruda",
 "minecraft:chicken": "Pollo crudo", "minecraft:mutton": "Cordero crudo", "minecraft:rabbit": "Conejo crudo", "minecraft:kelp": "Algas", "minecraft:dried_kelp": "Algas secas",
 "minecraft:sea_pickle": "Pepino de mar", "minecraft:water_bucket": "Cubo de agua", "minecraft:glass_bottle": "Frasco de vidrio", "minecraft:potion": "Botella de agua",
 "minecraft:nether_wart": "Verruga del Nether", "minecraft:glowstone_dust": "Polvo de piedra luminosa", "minecraft:redstone": "Redstone", "minecraft:blaze_powder": "Polvo de blaze",
 "minecraft:ghast_tear": "Lágrima de ghast", "minecraft:fermented_spider_eye": "Ojo de araña fermentado", "minecraft:spider_eye": "Ojo de araña", "minecraft:rabbit_foot": "Pata de conejo",
 "minecraft:phantom_membrane": "Membrana de phantom", "minecraft:magma_cream": "Crema de magma", "minecraft:pufferfish": "Pez globo", "minecraft:turtle_scute": "Escama de tortuga",
 "minecraft:iron_ingot": "Lingote de hierro", "minecraft:gold_ingot": "Lingote de oro", "minecraft:copper_ingot": "Lingote de cobre", "minecraft:diamond": "Diamante", "minecraft:emerald": "Esmeralda",
 "minecraft:glass": "Vidrio", "minecraft:glass_pane": "Panel de vidrio", "minecraft:stick": "Palo", "minecraft:string": "Cuerda", "minecraft:fishing_rod": "Caña de pescar",
 "minecraft:netherite_ingot": "Lingote de netherita", "minecraft:amethyst_shard": "Fragmento de amatista", "minecraft:quartz": "Cuarzo del Nether", "minecraft:smooth_stone": "Piedra lisa",
 "minecraft:stone": "Piedra", "minecraft:cobblestone": "Roca", "minecraft:iron_block": "Bloque de hierro", "minecraft:chest": "Cofre", "minecraft:campfire": "Fogata", "minecraft:cauldron": "Caldero",
 "minecraft:bone_meal": "Polvo de hueso", "minecraft:dirt": "Tierra", "minecraft:sand": "Arena", "minecraft:clay_ball": "Bola de arcilla", "minecraft:moss_block": "Bloque de musgo",
 "minecraft:rotten_flesh": "Carne podrida", "minecraft:mushroom_stew": "Estofado de hongos", "minecraft:beetroot_soup": "Sopa de remolacha", "minecraft:rabbit_stew": "Estofado de conejo",
 "minecraft:suspicious_stew": "Estofado sospechoso", "minecraft:pink_tulip": "Tulipán rosa", "minecraft:honey_block": "Bloque de miel", "minecraft:sugar_cane": "Caña de azúcar",
 "minecraft:copper_block": "Bloque de cobre", "minecraft:lapis_lazuli": "Lapislázuli", "minecraft:leather": "Cuero", "minecraft:book": "Libro", "minecraft:paper": "Papel",
 "minecraft:redstone_lamp": "Lámpara de redstone", "minecraft:compass": "Brújula", "minecraft:prismarine_crystals": "Cristales de prismarina", "minecraft:red_dye": "Tinte rojo",
 "minecraft:allium": "Allium", "minecraft:azure_bluet": "Rubiácea azul", "minecraft:blue_orchid": "Orquídea azul", "minecraft:cooked_rabbit": "Conejo cocinado", "minecraft:cornflower": "Aciano", "minecraft:dandelion": "Diente de león", "minecraft:lily_of_the_valley": "Lirio de los valles", "minecraft:melon": "Sandía", "minecraft:orange_tulip": "Tulipán naranja", "minecraft:oxeye_daisy": "Margarita", "minecraft:poppy": "Amapola", "minecraft:pumpkin_seeds": "Semillas de calabaza", "minecraft:red_tulip": "Tulipán rojo", "minecraft:snowball": "Bola de nieve", "minecraft:torchflower": "Flor de antorcha", "minecraft:white_tulip": "Tulipán blanco", "minecraft:wither_rose": "Rosa del Wither", "minecraft:observer": "Observador", "minecraft:comparator": "Comparador de redstone", "minecraft:hopper": "Tolva",
})
TAGNOM = {"c:mushrooms": "Hongo (cualquiera)", "c:drinks/milk": "Leche (cubo o botella)", "c:foods/milk": "Leche", "minecraft:enchantable/fishing": "Caña de pescar",
          "c:crops/wheat": "Trigo", "c:seeds": "Semillas (cualquiera)", "minecraft:planks": "Tablones (cualquiera)", "minecraft:logs": "Troncos (cualquiera)",
          "c:ingots/iron": "Lingote de hierro", "c:ingots/gold": "Lingote de oro", "c:ingots/copper": "Lingote de cobre", "c:dusts/redstone": "Redstone",
          "c:glass_blocks": "Vidrio", "c:glass_panes": "Panel de vidrio", "c:gems/diamond": "Diamante", "c:gems/emerald": "Esmeralda", "c:chests/wooden": "Cofre",
          "c:storage_blocks/iron": "Bloque de hierro", "c:rods/wooden": "Palo", "c:sugar": "Azúcar", "c:eggs": "Huevo", "c:fruits": "Fruta (cualquiera)", "c:foods/fruit": "Fruta (cualquiera)"}
TAGREP = {"c:mushrooms": "minecraft:brown_mushroom", "c:drinks/milk": "minecraft:milk_bucket", "c:foods/milk": "minecraft:milk_bucket", "minecraft:enchantable/fishing": "minecraft:fishing_rod",
          "c:crops/wheat": "minecraft:wheat", "c:ingots/iron": "minecraft:iron_ingot", "c:ingots/gold": "minecraft:gold_ingot", "c:ingots/copper": "minecraft:copper_ingot",
          "c:dusts/redstone": "minecraft:redstone", "c:glass_blocks": "minecraft:glass", "c:glass_panes": "minecraft:glass_pane", "c:gems/diamond": "minecraft:diamond",
          "c:gems/emerald": "minecraft:emerald", "c:chests/wooden": "minecraft:chest", "c:storage_blocks/iron": "minecraft:iron_block", "c:rods/wooden": "minecraft:stick",
          "minecraft:planks": "minecraft:oak_planks", "minecraft:logs": "minecraft:oak_log", "c:sugar": "minecraft:sugar", "c:eggs": "minecraft:egg"}
TAGNOM.update({"cobblenav:pokenav": "PokéNav (de cualquier color)", "c:gems/amethyst": "Fragmento de amatista", "c:foods/bread": "Pan", "c:fertilizers": "Polvo de hueso", "minecraft:wool": "Lana (cualquiera)", "c:foods/raw_meat": "Carne cruda (cualquiera)",
  "c:dyes/blue": "Tinte azul", "c:dyes/green": "Tinte verde", "c:dyes/orange": "Tinte naranja", "c:dyes/pink": "Tinte rosa", "c:dyes/purple": "Tinte morado", "c:dyes/red": "Tinte rojo",
  "c:dyes/yellow": "Tinte amarillo", "c:dyes/black": "Tinte negro", "c:dyes/white": "Tinte blanco", "c:nuggets/iron": "Pepita de hierro", "c:storage_blocks/iron": "Bloque de hierro"})
TAGREP.update({"c:gems/amethyst": "minecraft:amethyst_shard", "c:foods/bread": "minecraft:bread", "c:fertilizers": "minecraft:bone_meal", "minecraft:wool": "minecraft:white_wool", "c:foods/raw_meat": "minecraft:beef",
  "c:nuggets/iron": "minecraft:iron_nugget", **{f"c:dyes/{c}": f"minecraft:{c}_dye" for c in ["blue","green","orange","pink","purple","red","yellow","black","white"]}})
TAGS = {}
def tagv(name):
    if name in TAGS: return TAGS[name]
    TAGS[name] = []
    ns, p = name.split(":", 1)
    d = lj(f"{B if ns != 'cobblenav' else NAV}/data/{ns}/tags/item/{p}.json"); out = []
    for v in d.get("values", []):
        if isinstance(v, dict): v = v.get("id", "")
        if v.startswith("#"): out += tagv(v[1:])
        else: out.append(v)
    TAGS[name] = out; return out
usados = set(); faltan = set(); TAGSUSADOS = set()
def nombre(iid):
    ns, k = iid.split(":", 1)
    if ns == "cobblemon": return tr(f"item.cobblemon.{k}") or tr(f"block.cobblemon.{k}") or k.replace("_", " ").title()
    if ns == "cobblenav":
        for l in LNAV:
            if l.get(f"item.cobblenav.{k}"): return l[f"item.cobblenav.{k}"]
        return "PokéNav" if k.startswith("pokenav") else k.replace("_", " ").title()
    n = VAN.get(iid)
    if not n: faltan.add(iid); n = k.replace("_", " ").capitalize()
    return n
def tok(x):
    if isinstance(x, list): x = x[0] if x else {}
    if isinstance(x, str): x = {"tag": x[1:]} if x.startswith("#") else {"item": x}
    if "item" in x:
        v = x["item"]; usados.add(v); return {"n": nombre(v), "i": v}
    if "tag" in x:
        t = x["tag"]; TAGSUSADOS.add(t)
        if t in TAGNOM: rep = TAGREP.get(t);
        else:
            vals = tagv(t); rep = vals[0] if vals else TAGREP.get(t)
        if t == "cobblenav:pokenav": n = "PokéNav (de cualquier color)"; rep = "cobblenav:pokenav_item_base"
        elif t.startswith("cobblemon:"):
            n = tr("tag.item.cobblemon." + t.split(":", 1)[1].replace("/", ".")) or TAGNOM.get(t) or t.split("/")[-1].replace("_", " ")
            n += " (cualquiera)" if "cualquiera" not in n else ""
        else: n = TAGNOM.get(t) or (t.split("/")[-1].replace("_", " ").capitalize() + " (cualquiera)")
        if rep and not rep.startswith("#"): usados.add(rep)
        return {"n": n, "i": rep} if rep and not rep.startswith("#") else {"n": n}
    return {"n": "?"}
def res_id(r):
    x = r.get("result"); return (x if isinstance(x, str) else (x or {}).get("id")), (1 if isinstance(x, str) else (x or {}).get("count", 1))
def desc(iid):
    ns, k = iid.split(":", 1)
    if ns != "cobblemon": return None
    t = []
    for pre in ("item", "block"):
        for s in ["tooltip"] + [f"tooltip{i}" for i in range(1, 6)] + [f"tooltip_{i}" for i in range(1, 6)]:
            v = tr(f"{pre}.cobblemon.{k}.{s}")
            if v and v not in t: t.append(v)
    return " ".join(t) or None
def grid(r):
    pat = r.get("pattern", []); key = {k: tok(v) for k, v in r.get("key", {}).items()}
    w = max(len(p) for p in pat) if pat else 0
    return [[(key.get(ch) if ch != " " else None) for ch in p.ljust(w)] for p in pat]
# ---------------- COCINA (cacerola para hogueras) ----------------
CATN = {"complex_dishes": "Platillos especiales", "foods": "Comidas", "medicines": "Medicinas", "misc": "Dulces y otros"}
SEAS = {"cobblemon:recipe_filters/bait_seasoning": "cebo", "cobblemon:recipe_filters/flavour_seasoning": "sabor", "cobblemon:recipe_filters/food_seasoning": "sabor"}
cocina = []
for f in sorted(glob.glob(f"{B}/data/cobblemon/recipe/campfire_pot/*.json")):
    r = lj(f); rid, cnt = res_id(r)
    if not rid: continue
    usados.add(rid)
    it = {"id": rid, "n": nombre(rid), "c": r.get("category", "misc"), "x": cnt}
    d = desc(rid)
    if d: it["d"] = d
    if r["type"] == "cobblemon:cooking_pot": it["g"] = grid(r)
    else: it["l"] = [tok(x) for x in r.get("ingredients", [])]
    st = r.get("seasoningTag", "")
    if st and st != "cobblemon:empty": it["s"] = SEAS.get(st, "sabor")
    cocina.append(it)
orden = {k: i for i, k in enumerate(CATN)}
DEST = ["cobblemon:poke_snack", "cobblemon:poke_bait", "cobblemon:poke_cake"]
cocina.sort(key=lambda x: (x["id"] not in DEST, orden.get(x["c"], 9), x["n"]))
# ---------------- CEBOS (efectos al sazonar el Poké Señuelo / Poké Cebo) ----------------
STAT = {"hp": "PS", "atk": "Ataque", "def": "Defensa", "spa": "At. Esp.", "spd": "Def. Esp.", "spe": "Velocidad"}
TIPO = {"normal": "Normal", "fire": "Fuego", "water": "Agua", "grass": "Planta", "electric": "Eléctrico", "ice": "Hielo", "fighting": "Lucha", "poison": "Veneno", "ground": "Tierra",
        "flying": "Volador", "psychic": "Psíquico", "bug": "Bicho", "rock": "Roca", "ghost": "Fantasma", "dragon": "Dragón", "dark": "Siniestro", "steel": "Acero", "fairy": "Hada"}
HUEVO = {"monster": "Monstruo", "water1": "Agua 1", "water_1": "Agua 1", "water2": "Agua 2", "water_2": "Agua 2", "water3": "Agua 3", "water_3": "Agua 3", "bug": "Bicho", "flying": "Volador",
         "field": "Campo", "fairy": "Hada", "grass": "Planta", "human_like": "Humanoide", "humanlike": "Humanoide", "mineral": "Mineral", "amorphous": "Amorfo", "ditto": "Ditto", "dragon": "Dragón", "undiscovered": "Desconocido"}
def sub(e):
    return str(e.get("subcategory", "")).split(":")[-1]
def efecto(e):
    t = e["type"].split(":")[1]; v = e.get("value", 0); s = sub(e); p = e.get("chance", 1)
    pc = f"{round(p*100)} %" if p < 1 else None
    if t == "nature": txt, ico = f"Naturaleza que sube {STAT.get(s, s)}", "🧬"
    elif t == "typing": txt, ico = f"Atrae más Pokémon tipo {TIPO.get(s, s)}", "🎯"
    elif t == "egg_group": txt, ico = f"Atrae más Pokémon del grupo huevo {HUEVO.get(s, s)}", "🥚"
    elif t == "iv": txt, ico = f"+{int(v)} IV en {STAT.get(s, s)}", "💎"
    elif t == "ev": txt, ico = f"+{int(v)} EV en {STAT.get(s, s)}", "📈"
    elif t == "bite_time": txt, ico = f"Pescando: pican {round((1-v)*100)} % más rápido", "🎣"
    elif t == "rarity_bucket": txt, ico = f"Más Pokémon raros (+{int(v)} nivel de rareza)", "⭐"
    elif t == "shiny_reroll": txt, ico = "Más probabilidad de shiny", "✨"
    elif t == "gender_chance": txt, ico = f"Más probabilidad de {'hembra ♀' if 'female' in s else 'macho ♂'}", "⚧"
    elif t == "size": txt, ico = "Tamaño fuera de lo normal", "📏"
    elif t == "friendship": txt, ico = f"+{int(v)} de amistad al capturarlo", "💗"
    elif t == "drops_reroll": txt, ico = "Mejor botín al derrotarlos", "🎁"
    elif t == "mark_chance": txt, ico = "Más probabilidad de marca", "🏷"
    elif t == "ha_chance": txt, ico = "Probabilidad de habilidad oculta", "🌀"
    elif t == "alpha_chance": txt, ico = "Probabilidad de Pokémon alfa", "👑"
    elif t == "level_raise": txt, ico = f"Aparecen +{int(v)} niveles más altos", "⬆"
    else: txt, ico = t, "•"
    return {"t": txt, "e": ico, **({"p": pc} if pc else {}), "k": t}
cebos = []
for f in sorted(glob.glob(f"{B}/data/cobblemon/spawn_bait_effects/**/*.json", recursive=True)):
    d = lj(f); iid = d.get("item")
    if not iid or not d.get("effects"): continue
    usados.add(iid)
    cebos.append({"id": iid, "n": nombre(iid), "f": [efecto(e) for e in d["effects"]], "g": "baya" if "berries" in f else "otro"})
cebos.sort(key=lambda x: (x["g"] != "baya", x["n"]))
# ---------------- CRAFTEOS (bloques y máquinas importantes) ----------------
CRAF = [("Máquinas y bloques", ["healing_machine", "pc", "pasture", "fossil_analyzer", "restoration_tank", "monitor", "tm_machine", "blank_tm", "display_case", "gilded_chest", "disc_shelf"]),
        ("Cocina y Pokédex", ["campfire_pot_red", "pokedex_red"]),
        ("Pesca", ["pokerod_smithing_template", "poke_rod", "great_rod", "ultra_rod"]),
        ("Cultivo de bayas (abonos)", ["mulch_base", "growth_mulch", "rich_mulch", "loamy_mulch", "humid_mulch", "sandy_mulch", "peat_mulch", "coarse_mulch", "surprise_mulch"]),
        ("Ingredientes", ["hearty_grains", "vivichoke_seeds"])]
REC = {}
for f in glob.glob(f"{B}/data/cobblemon/recipe/*.json"):
    r = lj(f); rid, cnt = res_id(r)
    if rid: REC.setdefault(rid, []).append((r, cnt))
TIP = {"minecraft:crafting_shaped": "mesa", "minecraft:crafting_shapeless": "mesa", "minecraft:smithing_transform": "herrería", "minecraft:smelting": "horno"}
# PokéNav (mod Cobblenav): va primero en Crafteos
NAVR = [("pokenav_item", "PokéNav", "Te dice qué Pokémon pueden aparecer donde estás (según bioma, hora y clima) y te ayuda a buscar y rastrear al que quieras."),
        ("pokenav_item_red", "Cambiarle el color al PokéNav", "PokéNav + cualquier tinte = PokéNav de ese color (hay 16 colores)."),
        ("pokenav_item_gholdengo", "PokéNav Gholdengo", "Versión especial dorada, con Monedas antiguas y una Gema fantasma."),
        ("pokenav_from_old", "PokéNav viejo → PokéNav", "El PokéNav viejo sale en cofres de las Ciudades antiguas (12,5 %) y se convierte en uno normal."),
        ("pokefinder_item_red", "PokéFinder", "Radar que muestra los Pokémon que están cerca de ti. Hay de 7 colores: cambia el bonguri de la receta."),
        ("fishingnav_item", "PescaNav", "Muestra qué Pokémon puedes pescar en ese lugar. Mantén SHIFT y clic derecho mientras pescas para abrirlo.")]
craf = []
for f, nom, dsc in NAVR:
    r = lj(f"{NAV}/data/cobblenav/recipe/{f}.json")
    if not r: continue
    rid, cnt = res_id(r); usados.add(rid)
    it = {"id": rid, "n": nom, "d": dsc, "grp": "📱 PokéNav (mod Cobblenav)", "t": TIP.get(r["type"], "mesa"), "x": cnt}
    if r["type"] == "minecraft:crafting_shaped": it["g"] = grid(r)
    else: it["l"] = [tok(x) for x in r.get("ingredients", [])]
    if f == "pokenav_item_red":
        for x in it["l"]:
            if x["n"] == "Tinte rojo": x["n"] = "Tinte de cualquier color"
    craf.append(it)
for grupo, ks in CRAF:
    for k in ks:
        rid = "cobblemon:" + k
        for r, cnt in REC.get(rid, [])[:1]:
            t = r["type"]; usados.add(rid)
            it = {"id": rid, "n": nombre(rid), "grp": grupo, "t": TIP.get(t, "mesa"), "x": cnt}
            if k.endswith("_rod") and k != "poke_rod": it["n"] = {"great_rod": "Super Caña (con Super Ball)", "ultra_rod": "Ultra Caña (con Ultra Ball)"}.get(k, it["n"])
            if k == "pokerod_smithing_template": it["n"] = "Molde de herrería para Poké Caña"
            if k == "campfire_pot_red": it["n"] = "Cacerola para hogueras"; it["d"] = "Se pone encima de una fogata encendida. Aquí se cocinan el Poké Señuelo, el Poké Cebo, dulces, mochis y medicinas. Hay de varios colores."
            if k == "pokedex_red": it["n"] = "Pokédex"; it["d"] = "Hay de varios colores (cambia el tinte)."
            d = desc(rid)
            if d and "d" not in it: it["d"] = d
            if t == "minecraft:crafting_shaped": it["g"] = grid(r)
            elif t == "minecraft:smithing_transform": it["l"] = [tok(r[x]) for x in ("template", "base", "addition") if x in r]
            elif "ingredients" in r: it["l"] = [tok(x) for x in r["ingredients"]]
            elif "ingredient" in r: it["l"] = [tok(r["ingredient"])]
            craf.append(it)
# ---------------- íconos ----------------
def tex_cob(iid):
    k = iid.split(":")[1]
    if iid.startswith("cobblenav:"):
        p = f"{NAV}/assets/cobblenav/textures/item/{k}.png"; return p if os.path.exists(p) else None
    m = lj(f"{B}/assets/cobblemon/models/item/{k}.json"); texs = {}; n = 0
    while m and n < 6:
        for a, b in (m.get("textures") or {}).items(): texs.setdefault(a, b)
        p = m.get("parent", "")
        if not p or p.startswith("builtin"): break
        ns, pp = p.split(":", 1) if ":" in p else ("minecraft", p)
        m = lj(f"{B}/assets/cobblemon/models/{pp}.json" if ns == "cobblemon" else f"{MC}/models/{pp}.json"); n += 1
    for a in ("layer0", "all", "front", "side", "top", "texture", "particle", "cross", "end"):
        t = texs.get(a)
        if t and not t.startswith("#"):
            ns, pp = t.split(":", 1) if ":" in t else ("minecraft", t)
            p = f"{B}/assets/{ns}/textures/{pp}.png" if ns == "cobblemon" else f"{MC}/textures/{pp}.png"
            if os.path.exists(p): return p
    for c in (f"{B}/assets/cobblemon/textures/item/{k}.png", f"{B}/assets/cobblemon/textures/block/{k}.png"):
        if os.path.exists(c): return c
def tex_mc(iid):
    k = iid.split(":")[1]; m = lj(f"{MC}/models/item/{k}.json"); texs = {}; n = 0
    while m and n < 6:
        for a, b in (m.get("textures") or {}).items(): texs.setdefault(a, b)
        p = m.get("parent", "").replace("minecraft:", "")
        if not p or p.startswith("builtin"): break
        m = lj(f"{MC}/models/{p}.json"); n += 1
    for a in ("layer0", "all", "front", "side", "top", "texture", "particle", "end", "cross"):
        t = texs.get(a)
        if t and not t.startswith("#"):
            p = f"{MC}/textures/{t.replace('minecraft:', '')}.png"
            if os.path.exists(p): return p
    for c in (f"{MC}/textures/item/{k}.png", f"{MC}/textures/block/{k}.png"):
        if os.path.exists(c): return c
S = 32; ico = {}; imgs = []
for iid in sorted(usados):
    p = tex_cob(iid) if iid.startswith(("cobblemon:", "cobblenav:")) else tex_mc(iid)
    if not p: print("sin ícono:", iid); continue
    im = Image.open(p).convert("RGBA"); w, h = im.size
    if h > w: im = im.crop((0, 0, w, w))
    ico[iid] = len(imgs); imgs.append(im.resize((S, S), Image.NEAREST))
COLS = 24; at = Image.new("RGBA", (COLS * S, ((len(imgs) + COLS - 1) // COLS) * S))
for i, im in enumerate(imgs): at.paste(im, ((i % COLS) * S, (i // COLS) * S))
png = os.path.join(SAL, "cobblemon.png"); at.save(png)
def fix(t):
    if isinstance(t, dict) and "i" in t and not isinstance(t["i"], int):
        if t["i"] in ico: t["i"] = ico[t["i"]]
        else: t.pop("i")
def fixall(it):
    if it.get("id") in ico: it["i"] = ico[it["id"]]
    for row in it.get("g", []): [fix(x) for x in row]
    for x in it.get("l", []): fix(x)
for lst in (cocina, cebos, craf):
    for it in lst: fixall(it)
EMO = {"healing_machine": "🏥", "pc": "💻", "pasture": "🌳", "fossil_analyzer": "🦴", "restoration_tank": "🧪", "monitor": "🖥️", "tm_machine": "💿", "display_case": "🗄️", "gilded_chest": "🧰", "disc_shelf": "📚"}
for it in craf:
    k = it["id"].split(":")[1]
    if k in EMO: it.pop("i", None); it["e"] = EMO[k]
h = hashlib.md5(open(png, "rb").read()).hexdigest()[:10]
json.dump({"v": "Cobblemon 1.8.4", "img": "cobblemon.png?v=" + h, "cols": COLS, "cats": CATN, "cocina": cocina, "cebos": cebos, "craf": craf},
          open(os.path.join(SAL, "cobblemon.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("tags sin nombre:", sorted(t for t in TAGSUSADOS if t not in TAGNOM and not t.startswith("cobblemon:"))); print("cocina", len(cocina), "cebos", len(cebos), "crafteos", len(craf), "íconos", len(imgs), "| sin nombre en español:", sorted(faltan))
