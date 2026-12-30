"""Build GTA6-Save-Editor.html: inline src/engine.js, data/names.json and data/cars.json into src/template.html.

    python3 build.py
"""
import json
import os

root = os.path.dirname(os.path.abspath(__file__))
names = json.load(open(os.path.join(root, "data", "names.json"), encoding="utf-8"))
cars = json.load(open(os.path.join(root, "data", "cars.json"), encoding="utf-8"))
codec = open(os.path.join(root, "src", "asav.js"), encoding="utf-8").read()
assert "</script" not in codec.lower()
tpl = open(os.path.join(root, "src", "template.html"), encoding="utf-8").read()
engine = open(os.path.join(root, "src", "engine.js"), encoding="utf-8").read()
assert "</script" not in engine.lower()
blob = json.dumps(names, separators=(",", ":")).replace("<", "\\u003c")
carblob = json.dumps(cars, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
tpls = json.dumps(json.load(open(os.path.join(root, "data", "car_templates.json"))), separators=(",", ":"))
cheats = json.dumps(json.load(open(os.path.join(root, "data", "cheats.json"), encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
def builds_blob():
    b = json.load(open(os.path.join(root, "data", "vehicle_builds.json")))
    l = json.load(open(os.path.join(root, "data", "learned_standouts.json")))
    b["specials"] = [x for x in b["specials"] if x["preset"] not in {y["preset"] for y in l["specials"]}] + [{k: v for k, v in y.items() if k not in ("source", "about")} for y in l["specials"]]
    for y in l["specials"]:  # versions learned from players' saves that aren't among the game's named standouts
        if "about" in y: b["presets"]["%08x" % (y["preset"] & 0xffffffff)] = [y["model"], y["name"], y["about"]]
    return json.dumps(b, separators=(",", ":"))
def blob_of(name):
    return json.dumps(json.load(open(os.path.join(root, "data", name), encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
def standouts_blob():  # recipes that worked on a PS5 first, then the game's own parts lists for the rest
    a = json.load(open(os.path.join(root, "data", "standout_recipes.json"), encoding="utf-8")); g = json.load(open(os.path.join(root, "data", "standouts_game.json"), encoding="utf-8"))
    have = {x["preset"] & 0xffffffff for x in a["specials"]}
    a["specials"] += [x for x in g["specials"] if x["preset"] not in have]
    return json.dumps(a, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
def tile_icons():  # the game's Progress-menu tile pictures, data/tile_icons/<name>.jpg, inlined as data URLs
    import base64
    d = os.path.join(root, "data", "tile_icons")
    return json.dumps({f[:-4]: "data:image/jpeg;base64," + base64.b64encode(open(os.path.join(d, f), "rb").read()).decode() for f in sorted(os.listdir(d)) if f.endswith(".jpg")}, separators=(",", ":"))
def vehicle_icons():  # data/vehicle_icons/models/<model id>.jpg and standouts/<standout name>.jpg
    import base64
    d = os.path.join(root, "data", "vehicle_icons")
    one = lambda k: {f[:-4]: "data:image/jpeg;base64," + base64.b64encode(open(os.path.join(d, k, f), "rb").read()).decode() for f in sorted(os.listdir(os.path.join(d, k))) if f.endswith(".jpg")}
    return json.dumps({"m": one("models"), "s": one("standouts")}, ensure_ascii=False, separators=(",", ":"))
extra = {"/*READYOUTFITS*/": blob_of("ready_outfits.json"), "/*MISSIONS*/": blob_of("missions.json"), "/*SWITCHES*/": blob_of("switches.json"), "/*WAINK*/": blob_of("waink.json"), "/*PNAMES*/": blob_of("progress_names.json"), "/*CARDITEMS*/": blob_of("card_items.json"), "/*RECWORDS*/": blob_of("record_words.json"), "/*HASHLABELS*/": blob_of("hashdb_labels.json"), "/*GAMENAMES*/": blob_of("game_names.json"), "/*STORYG*/": blob_of("story_garments.json"), "/*PAINTJOBS*/": blob_of("paint_jobs.json"), "/*POLICEV*/": blob_of("police_variants.json"), "/*STANDOUTS*/": standouts_blob(), "/*VEHICONS*/": vehicle_icons(), "/*TILEICONS*/": tile_icons(), "/*BUILDS*/": builds_blob(), "/*WEAPONS*/": blob_of("weapon_builds.json"), "/*WARDROBE*/": blob_of("wardrobe.json"), "/*VMODS*/": blob_of("vehicle_mods.json"), "/*RIMS*/": blob_of("rims.json"), "/*VSTATS*/": blob_of("vehicle_stats.json"), "/*ITEMS*/": blob_of("item_data.json"), "/*GVAR*/": blob_of("weapon_variants.json"), "/*COMPENDIUM*/": blob_of("vehicle_compendium.json")}
for k, v in extra.items():
    tpl = tpl.replace(k, v, 1)
import datetime
version = os.environ.get("EDITOR_VERSION") or datetime.datetime.now(datetime.timezone.utc).strftime("%Y.%m.%d.%H%M")  # release tag is v<version>
tpl = tpl.replace("/*VERSION*/", version, 1)
out = tpl.replace("/*NAMES*/", blob, 1).replace("/*CARS*/", carblob, 1).replace("/*TEMPLATES*/", tpls, 1).replace("/*CHEATS*/", cheats, 1).replace("/*ASAV*/", codec, 1).replace("/*ENGINE*/", engine, 1)
open(os.path.join(root, "GTA6-Save-Editor.html"), "w", encoding="utf-8").write(out)
print(f"GTA6-Save-Editor.html v{version}: {len(out.encode('utf-8')):,} bytes, {len(names)} names, {len(cars)} car models")
