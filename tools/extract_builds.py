import re, json, sys
src = sys.argv[1]; out = sys.argv[2]
V = open(src + '/vehicles.rs').read(); B = open(src + '/builds.rs').read()
models = {}
for m in re.finditer(r'Model \{ hash: 0x([0-9a-f]+), id: "([^"]+)", name: "((?:[^"\\]|\\.)*)", class: "([^"]+)", road: (\w+) \}', V):
    models[int(m[1], 16)] = dict(id=m[2], name=m[3].replace('\\"', '"'), cls=m[4], road=m[5] == 'true')
def hexes(s): return [int(x, 16) for x in re.findall(r'0x([0-9a-f_]+)', s.replace('_', ''))]
builds = {}
body = B[B.index('pub const BUILDS'):B.index('pub fn find')]
for m in re.finditer(r'Build \{ model: 0x([0-9a-f]+)[^,]*, spec: 0x([0-9a-f]+), config: 0x([0-9a-f]+), item: 0x([0-9a-f]+), air: (\w+), sure: (\w+), preset: (0x[0-9a-f]+|0), donor: (\w+), parts: &\[([^\]]*)\] \}', body):
    h = int(m[1], 16); md = models.get(h)
    if not md: print('no model', hex(h)); continue
    builds[md['id']] = dict(hash=h, name=md['name'], cls=md['cls'], spec=int(m[2], 16), config=int(m[3], 16), item=int(m[4], 16),
        air=m[5] == 'true', sure=m[6] == 'true', preset=int(m[7], 16), donor=m[8] == 'true', parts=hexes(m[9]))
pol = B[B.index('pub const POLICE:'):B.index('pub fn police(')]
police = {}
for m in re.finditer(r'\(0x([0-9a-f]+), &\[([^\]]*)\]\)', pol):
    police[models[int(m[1], 16)]['id']] = hexes(m[2])
mr = B[B.index('pub const MOD_ROWS'):B.index('pub fn mod_rows')]
modrows = {}
for m in re.finditer(r'\(0x([0-9a-f]+), &\[((?:\(0x[0-9a-f]+, 0x[0-9a-f]+, \w+\),? ?)*)\]\)', mr):
    modrows[models[int(m[1], 16)]['id']] = [[int(a, 16), int(b, 16), c == 'true'] for a, b, c in re.findall(r'\(0x([0-9a-f]+), 0x([0-9a-f]+), (\w+)\)', m[2])]
nick = [[w, int(h.replace('_', ''))] for w, h in re.findall(r'\("(\w+)", ([0-9_]+)\)', B[B.index('NICK_WORDS'):B.index('pub struct Special')])]
json.dump(dict(builds=builds, police=police, modrows=modrows, nickFlying=85553288, nick=nick, omit=0xbcd8a25f), open(out, 'w'), separators=(',', ':'))
print(len(models), 'models', len(builds), 'builds', sum(b['air'] for b in builds.values()), 'air', list(police), list(modrows), len(nick))
