"""Build index.html: inline src/engine.js, data/names.json and data/cars.json into src/template.html.

    python3 build.py
"""
import json
import os

root = os.path.dirname(os.path.abspath(__file__))
names = json.load(open(os.path.join(root, "data", "names.json"), encoding="utf-8"))
cars = json.load(open(os.path.join(root, "data", "cars.json"), encoding="utf-8"))
tpl = open(os.path.join(root, "src", "template.html"), encoding="utf-8").read()
engine = open(os.path.join(root, "src", "engine.js"), encoding="utf-8").read()
assert "</script" not in engine.lower()
blob = json.dumps(names, separators=(",", ":")).replace("<", "\\u003c")
carblob = json.dumps(cars, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
tpls = json.dumps(json.load(open(os.path.join(root, "data", "car_templates.json"))), separators=(",", ":"))
cheats = json.dumps(json.load(open(os.path.join(root, "data", "cheats.json"), encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
def blob_of(name):
    return json.dumps(json.load(open(os.path.join(root, "data", name), encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
extra = {"/*BUILDS*/": blob_of("vehicle_builds.json"), "/*WEAPONS*/": blob_of("weapon_builds.json"), "/*WARDROBE*/": blob_of("wardrobe.json"), "/*VMODS*/": blob_of("vehicle_mods.json"), "/*ITEMS*/": blob_of("item_data.json"), "/*GVAR*/": blob_of("weapon_variants.json"), "/*COMPENDIUM*/": blob_of("vehicle_compendium.json")}
for k, v in extra.items():
    tpl = tpl.replace(k, v, 1)
out = tpl.replace("/*NAMES*/", blob, 1).replace("/*CARS*/", carblob, 1).replace("/*TEMPLATES*/", tpls, 1).replace("/*CHEATS*/", cheats, 1).replace("/*ENGINE*/", engine, 1)
open(os.path.join(root, "index.html"), "w", encoding="utf-8").write(out)
print(f"index.html: {len(out.encode('utf-8')):,} bytes, {len(names)} names, {len(cars)} car models")
