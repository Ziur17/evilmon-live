import json, glob, os, re, sys
from PIL import Image
B="/home/claude/cobjar2"
def lj(p):
    try: return json.load(open(p,encoding="utf-8"))
    except Exception: return {}
L=[lj(f"{B}/assets/cobblemon/lang/{x}.json") for x in ("es_ec","es_es","es_mx","en_us")]
def tr(k):
    for l in L:
        if k in l and l[k]: return l[k]
    return None
# --- tags ---
TAG={}
def tagv(name):
    if name in TAG: return TAG[name]
    TAG[name]=set()
    ns,path=name.split(":",1)
    if ns!="cobblemon": return TAG[name]
    d=lj(f"{B}/data/cobblemon/tags/item/{path}.json"); out=set()
    for v in d.get("values",[]):
        if isinstance(v,dict): v=v.get("id","")
        if v.startswith("#cobblemon:"): out|=tagv(v[1:])
        elif v.startswith("#"): out.add(v)
        else: out.add(v)
    TAG[name]=out; return out
CATS=[("balls","Poké Balls",["poke_balls"]),
      ("evo","Evolución",["evolution_items","evolution_stones"]),
      ("med","Medicinas",["potions","ethers","revives","restores","remedies","full_heal_bottles"]),
      ("mej","Mejoras",["vitamins","mints","candies","experience_candies","iv_candies","ability_changers","feathers","mochis"]),
      ("bay","Bayas",["berries"]),
      ("comb","Combate",["battle_items"]),
      ("equ","Equipables",["held/is_held_item","type_gems"]),
      ("bon","Bonguris",["apricorns"]),
      ("fos","Fósiles",["fossils"]),
]
cat_de={}
for cid,_,tags in CATS:
    for t in tags:
        for it in tagv("cobblemon:"+t):
            if it.startswith("cobblemon:") and it not in cat_de: cat_de[it]=cid
# --- recipes ---
REC={}
for f in sorted(glob.glob(f"{B}/data/cobblemon/recipe/*.json")):
    r=lj(f); res=r.get("result")
    if isinstance(res,str): res={"id":res}
    if not isinstance(res,dict): continue
    rid=res.get("id") or res.get("item")
    if not rid or not rid.startswith("cobblemon:"): continue
    REC.setdefault(rid,[]).append((os.path.basename(f),r,res.get("count",1)))
VAN=json.load(open("/home/claude/objs/vanilla_es.json",encoding="utf-8"))
def ing_tok(x):
    if isinstance(x,list): x=x[0] if x else {}
    if isinstance(x,str): x={"item":x} if not x.startswith("#") else {"tag":x[1:]}
    if "item" in x: v=x["item"]
    elif "tag" in x: v="#"+x["tag"]
    else: return {"n":"?"}
    if v.startswith("cobblemon:"):
        k=v.split(":")[1]; usado.add(v); return {"n":tr("item.cobblemon."+k) or tr("block.cobblemon."+k) or k.replace("_"," ").title(),"i":v}
    if v.startswith("#cobblemon:"):
        t=v[11:]; m=sorted(tagv("cobblemon:"+t)); nm=tr("tag.item.cobblemon."+t.replace("/","."))
        cob=[x for x in m if x.startswith("cobblemon:")]
        if not cob and m:
            ns=[VAN.get(x) or VAN.get(x.replace("#","#")) for x in m]; ns=[x for x in ns if x]
            if ns:
                vid=van_id(m[0]) if m else None
                if vid: usado.add(vid)
                return {"n":" o ".join(dict.fromkeys(ns)),"i":vid}
        if cob: usado.add(cob[0])
        return {"n":(nm or t.replace("_"," "))+" (cualquiera)","i":cob[0] if cob else None}
    n=VAN.get(v); vid=van_id(v)
    if vid: usado.add(vid)
    if n and vid: return {"n":n,"i":vid}
    if not n:
        base=v.split(":")[-1].split("/")[-1].replace("_"," ")
        n=base.capitalize()+(" (cualquiera)" if v.startswith("#") else "")
        faltan.add(v)
    return {"n":n}
usado=set(); faltan=set()
REPR={"#c:bones":"bone","#c:bricks/normal":"brick","#c:buckets/empty":"bucket","#c:concretes":"white_concrete","#c:dusts/glowstone":"glowstone_dust","#c:dusts/redstone":"redstone","#c:feathers":"feather","#c:fertilizers":"bone_meal","#c:gems/amethyst":"amethyst_shard","#c:gems/diamond":"diamond","#c:gems/lapis":"lapis_lazuli","#c:gems/prismarine":"prismarine_crystals","#c:gems/quartz":"quartz","#c:gunpowders":"gunpowder","#c:ingots/copper":"copper_ingot","#c:ingots/gold":"gold_ingot","#c:ingots/iron":"iron_ingot","#c:ingots/netherite":"netherite_ingot","#c:leathers":"leather","#c:nuggets/gold":"gold_nugget","#c:nuggets/iron":"iron_nugget","#c:raw_materials/gold":"raw_gold","#c:rods/blaze":"blaze_rod","#c:rods/wooden":"stick","#c:seeds":"wheat_seeds","#c:slime_balls":"slime_ball","#c:storage_blocks/iron":"iron_block","#c:strings":"string","#c:tools/shield":"shield","#c:chains":"chain","#c:chests/wooden":"chest","#c:crops/wheat":"wheat","#minecraft:buttons":"oak_button","#minecraft:wooden_slabs":"oak_slab","#minecraft:wool":"white_wool","#minecraft:planks":"oak_planks","#minecraft:enchantable/fishing":"fishing_rod","#minecraft:trimmable_armor":"iron_chestplate","#minecraft:trim_materials":"iron_ingot"}
for k in list(REPR): pass
import re as _re
for d in ["red","white","black","pink","yellow","green","orange","brown","cyan","lime","light_gray","purple","blue","gray","magenta","light_blue"]: REPR[f"#c:dyes/{d}"]=f"{d}_dye"
def van_id(v):
    if v.startswith("#"): r=REPR.get(v); return ("minecraft:"+r) if r else None
    return v
TIPOS={"minecraft:crafting_shaped":"mesa","minecraft:crafting_shapeless":"mesa","minecraft:smelting":"horno","minecraft:blasting":"horno de fundición","minecraft:smoking":"ahumador","minecraft:campfire_cooking":"fogata","minecraft:stonecutting":"cortapiedras","minecraft:smithing_transform":"mesa de herrería"}
def receta(r,count):
    t=r.get("type")
    if t=="minecraft:crafting_shaped":
        pat=r.get("pattern",[]); key={k:ing_tok(v) for k,v in r.get("key",{}).items()}
        w=max(len(p) for p in pat); grid=[[ (key.get(ch) if ch!=" " else None) for ch in p.ljust(w)] for p in pat]
        return {"t":"mesa","g":grid,"c":count}
    if t=="minecraft:crafting_shapeless":
        return {"t":"mesa","l":[ing_tok(x) for x in r.get("ingredients",[])],"c":count}
    if t in TIPOS and "ingredient" in r:
        return {"t":TIPOS[t],"l":[ing_tok(r["ingredient"])],"c":count}
    if t=="minecraft:smithing_transform":
        return {"t":TIPOS[t],"l":[ing_tok(r[k]) for k in ("template","base","addition") if k in r],"c":count}
    return None
# --- dónde se encuentra (tablas de botín) ---
LUG={"abandoned_mineshaft":"Minas abandonadas","ancient_city":"Ciudades antiguas","bastion_bridge":"Bastiones","bastion_hoglin_stable":"Bastiones","bastion_other":"Bastiones","bastion_treasure":"Bastiones","end_city_treasure":"Ciudades del End","igloo_chest":"Iglús","jungle_temple":"Templos de la jungla","nether_bridge":"Fortalezas del Nether","pillager_outpost":"Puestos de saqueadores","shipwreck_supply":"Barcos hundidos","simple_dungeon":"Mazmorras","spawn_bonus_chest":"Cofre bonus inicial","stronghold_corridor":"Fortalezas","village_house":"Casas de aldea","woodland_mansion":"Mansiones del bosque"}
def lugar(path):
    p=path.split("/")
    if p[0]=="injection" and p[1]=="chests": return "Cofres: "+LUG.get(p[2],p[2])
    if p[0]=="injection" and p[1]=="gameplay": return "Pesca"
    if p[0]=="ruins": return "Cofres dorados de ruinas" if p[1]=="gilded_chests" else "Ruinas (cofres y vasijas)"
    if p[0]=="fossils": return "Fósiles: excavando arena/grava sospechosa"
    if p[0]=="shipwreck_coves": return "Calas del naufragio"
    if p[0]=="villages": return "Centros Pokémon de aldeas"
    if p[0]=="fishing": return "Pesca con Poké Caña"+(" (tesoro)" if "treasure" in p[-1] else "")
    if p[0]=="alpha": return "Recompensa de Pokémon alfa"
    return None
DIR={}; REF={}
for f in glob.glob(f"{B}/data/cobblemon/loot_table/**/*.json",recursive=True):
    path=f.split("/loot_table/")[1][:-5]; d=lj(f); its=set(); refs=set()
    def walk(o):
        if isinstance(o,dict):
            t=o.get("type","")
            if t.endswith(":item") and str(o.get("name","")).startswith("cobblemon:"): its.add(o["name"])
            if t.endswith(":loot_table") and isinstance(o.get("value"),str): refs.add(o["value"].split(":",1)[1])
            for v in o.values(): walk(v)
        elif isinstance(o,list):
            for v in o: walk(v)
    walk(d); DIR[path]=its; REF[path]=refs
def todos(path,vis=None):
    vis=vis or set()
    if path in vis: return set()
    vis.add(path); r=set(DIR.get(path,set()))
    for x in REF.get(path,()): r|=todos(x,vis)
    return r
DONDE={}
for path in DIR:
    lg=lugar(path)
    if not lg: continue
    for it in todos(path): DONDE.setdefault(it,set()).add(lg)
# --- items ---
items={}
keys=[k[15:] for k in L[3] if k.startswith("item.cobblemon.") and k.count(".")==2]
for k in keys:
    iid="cobblemon:"+k; cat=cat_de.get(iid)
    tips=[tr(f"item.cobblemon.{k}.tooltip")]+[tr(f"item.cobblemon.{k}.tooltip_{i}") for i in range(1,6)]
    tips=[t for t in tips if t]
    if not cat and not tips: continue
    if not cat: cat="otros"
    rs=[x for x in (receta(r,c) for _,r,c in REC.get(iid,[])) if x]
    it={"k":k,"n":tr("item.cobblemon."+k) or k,"c":cat}
    if tips: it["d"]=" ".join(tips)
    if rs: it["r"]=rs[:3]
    if "ancient_" in k: it["a"]=1
    if iid in DONDE: it["w"]=sorted(DONDE[iid])[:8]
    for n,lab in ((1,"Cobre"),(2,"Hierro"),(3,"Oro"),(4,"Diamante"),(5,"Especial")):
        if iid in tagv(f"cobblemon:tier_{n}_poke_balls"): it["ti"]=lab; break
    items[k]=it; usado.add(iid)
# --- icons atlas ---
def tex_de(iid):
    k=iid.split(":")[1]; m=lj(f"{B}/assets/cobblemon/models/item/{k}.json"); seen=0; texs={}
    while m and seen<6:
        for kk,vv in (m.get("textures") or {}).items(): texs.setdefault(kk,vv)
        p=m.get("parent","")
        if not p or p.startswith("builtin"): break
        ns,pp=(p.split(":",1) if ":" in p else ("minecraft",p))
        base=f"{B}/assets/cobblemon/models/{pp}.json" if ns=="cobblemon" else f"/home/claude/mcjar/assets/minecraft/models/{pp}.json"
        m=lj(base); seen+=1
    for kk in ("layer0","all","front","side","top","texture","particle","cross","end"):
        t=texs.get(kk)
        if t and not t.startswith("#"):
            ns,pp=(t.split(":",1) if ":" in t else ("minecraft",t))
            p=f"{B}/assets/{ns}/textures/{pp}.png" if ns=="cobblemon" else f"/home/claude/mcjar/assets/minecraft/textures/{pp}.png"
            if os.path.exists(p): return p
    return tex_de_viejo(iid)
def tex_de_viejo(iid):
    k=iid.split(":")[1]; m=lj(f"{B}/assets/cobblemon/models/item/{k}.json"); seen=0
    while m and "textures" not in m and seen<4:
        p=m.get("parent","")
        if p.startswith("cobblemon:item/"): m=lj(f"{B}/assets/cobblemon/models/item/{p.split('/',1)[1]}.json")
        else: break
        seen+=1
    t=((m or {}).get("textures") or {}).get("layer0")
    if not t: 
        p=f"{B}/assets/cobblemon/textures/item/{k}.png"; return p if os.path.exists(p) else None
    ns,path=t.split(":",1) if ":" in t else ("minecraft",t)
    p=f"{B}/assets/{ns}/textures/{path}.png"; return p if os.path.exists(p) else None
MC="/home/claude/mcjar/assets/minecraft"
def mcj(p):
    try: return json.load(open(p))
    except Exception: return None
def tex_mc(iid):
    k=iid.split(":")[1]
    m=mcj(f"{MC}/models/item/{k}.json"); seen=0; texs={}
    while m and seen<6:
        for kk,vv in (m.get("textures") or {}).items(): texs.setdefault(kk,vv)
        p=m.get("parent","").replace("minecraft:","")
        if not p or p.startswith("builtin"): break
        m=mcj(f"{MC}/models/{p}.json"); seen+=1
    for kk in ("layer0","all","front","side","top","texture","particle","end","cross","pattern","wool"):
        t=texs.get(kk)
        if t and not t.startswith("#"):
            t=t.replace("minecraft:","")
            p=f"{MC}/textures/{t}.png"
            if os.path.exists(p): return p
    for c in (f"{MC}/textures/item/{k}.png",f"{MC}/textures/block/{k}.png"):
        if os.path.exists(c): return c
    return None
S=32; iconos={}; imgs=[]
for iid in sorted(usado):
    p=tex_de(iid) if iid.startswith("cobblemon:") else tex_mc(iid)
    if not p:
        if not iid.startswith("cobblemon:"): print("sin textura:",iid)
        continue
    im=Image.open(p).convert("RGBA"); w,h=im.size
    if h>w: im=im.crop((0,0,w,w))
    im=im.resize((S,S),Image.NEAREST); iconos[iid]=len(imgs); imgs.append(im)
C=32; R=(len(imgs)+C-1)//C; at=Image.new("RGBA",(C*S,R*S))
for i,im in enumerate(imgs): at.paste(im,((i%C)*S,(i//C)*S))
at.save("/home/claude/evilmon-live/sitio/objetos.png",optimize=True)
def fix(t):
    if t and isinstance(t.get("i"),int): return
    if t and t.get("i") in iconos: t["i"]=iconos[t["i"]]
    elif t: t.pop("i",None)
for it in items.values():
    ic=iconos.get("cobblemon:"+it["k"]); 
    if ic is not None: it["i"]=ic
    for r in it.get("r",[]):
        for row in r.get("g",[]): [fix(x) for x in row]
        for x in r.get("l",[]): fix(x)
cats=[{"id":c,"n":n} for c,n,_ in CATS]+[{"id":"otros","n":"Otros"}]
orden={c["id"]:i for i,c in enumerate(cats)}
lst=sorted(items.values(),key=lambda x:(orden[x["c"]],x.get("a",0),x["n"]))
import hashlib
h=hashlib.md5(open("/home/claude/evilmon-live/sitio/objetos.png","rb").read()).hexdigest()[:10]
json.dump({"v":"Cobblemon 1.8.4","img":"objetos.png?v="+h,"cols":C,"cats":cats,"items":lst},open("/home/claude/evilmon-live/sitio/objetos.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
from collections import Counter
print(len(lst),Counter(x["c"] for x in lst),"iconos",len(imgs),"conReceta",sum(1 for x in lst if x.get("r")))
print("faltan nombres:",sorted(faltan))
