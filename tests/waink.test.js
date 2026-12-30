/* The scan switches and the checklist's names: a made-up save, so a structure check and not a game test. */
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const { G6, jsav, statsBlock, open } = require("./fixture.js");
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, "../data", f), "utf8")), data = read("waink.json"), names = read("progress_names.json");
const BADGER = "43d79910", OCIO = "e1551980", MURAL = 0x59818da8, TP = 0xd3526971, col = (a) => ({ $data: a });
const save = (states = {}) => { const ids = data.spots.map((s) => parseInt(s[5], 16)).concat(MURAL), st = ids.map((h) => states[h.toString(16).padStart(8, "0")] || 0);
  return open(jsav([[0x0635cbd9, statsBlock([["float", TP, "wainklocations", "story000", 0], ["float", TP, 0x3c1ff692, "story000", 0], ["float", TP, "story", "story000", 41.5], ["int", "numcollected", "collectibles", "story000", 7]])],
    [0xe4fcc5fa, { $0xbc515b02: { $0x2c99b768: col(ids.map((h) => h | 0)), $0xa7cc5745: col(st.map((x) => (x ? 99 : 0))), $0xcab27d5f: col(st) } }]])); };
const cols = (js) => { const T = js.block(0xe4fcc5fa).$0xbc515b02; return [T.$0xa7cc5745.$data.map(Number), T.$0xcab27d5f.$data.map(Number)]; };
const line = (js, k) => G6.completion(js).lines.find((l) => l.key === k).percent;
G6.setWainkData(data);

test("108 WAiNK spots and 33 underwater ones, each code once, and none of the mission scans", () => {
  assert.equal(new Set(data.spots.map((s) => s[5])).size, 141);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((t) => data.spots.filter((s) => s[0] === t).length), [31, 35, 23, 15, 4, 33]);
  for (const h of ["59818da8", "9c16f4d0", "8ac4522b", "c18ebfbf", "ae5f1960", "459290fb", "53c7ad65", "b02ce62e"]) assert.ok(!data.spots.some((s) => s[5] === h));
});
test("a switch writes one entry and its line, and goes back", () => {
  const js = save(), before = cols(js), at = data.spots.findIndex((s) => s[5] === BADGER);
  assert.deepEqual(G6.setScan(js, "waink", BADGER, true), { name: "Badger R&D Tower", on: true, count: 1, total: 108 }); G6.verify(js.toBytes());
  const [t, s] = cols(js); assert.equal(s[at], 5); assert.ok(t[at] > 0); assert.equal(s.filter(Boolean).length, 1); assert.equal(t.filter(Boolean).length, 1);
  assert.equal(line(js, "waink"), 1); assert.equal(line(js, "underwater"), 0); assert.equal(G6.scanSpots(js, "waink").story, 41.5);
  G6.setScan(js, "underwater", OCIO, true); assert.ok(Math.abs(line(js, "underwater") - 3.030303) < 1e-5); assert.equal(line(js, "waink"), 1);
  G6.setScan(js, "waink", BADGER, false); G6.setScan(js, "underwater", OCIO, false); assert.deepEqual(cols(js), before); assert.equal(line(js, "waink"), 0);
});
test("the line stops at 100, a real scan keeps its time, and other codes are refused", () => {
  const js = save(Object.fromEntries(data.spots.map((s) => [s[5], 5])));
  G6.setScan(js, "waink", BADGER, true); assert.equal(line(js, "waink"), 100); assert.ok(cols(js)[0].slice(0, 141).every((t) => t === 99));
  assert.throws(() => G6.setScan(js, "waink", "59818da8", true), /isn't a WAiNK spot/); assert.throws(() => G6.setScan(js, "waink", OCIO, true), /isn't a WAiNK spot/);
  assert.throws(() => G6.setScan(save({ [BADGER]: 7 }), "waink", BADGER, true), /state the editor doesn't know/);
});
test("the checklist's names are complete", () => {
  assert.equal(Object.keys(names.challenges).length, 80); assert.equal(Object.keys(names.stunts).length, 397); assert.equal(Object.keys(names.hoops).length, 100); assert.equal(Object.keys(names.gangs).length, 39);
  for (const [k, v] of Object.entries(names)) if (k !== "source") for (const x of Object.values(v)) assert.ok(!/undefined|Weaponspec|null/.test(String(x)), `${k}: ${x}`);
});
test("the Dumpster Lawyer is shown on the Switches tab and never offered to bring back", () => {
  G6.setSwitches(read("switches.json")); const L = 0x3a4319f1, NEVER = 4294967295;
  const js = open(jsav([[0x749dffa7, { $0x4eaa5ba8: { $0x126c38b0: col([L, L, 0x8cb946ac]), $0x3fe7456c: col([NEVER, NEVER, NEVER]), $0x2db5fcdb: col([0, 2, 0]) }, $0x4355c489: { $0x126c38b0: col([L]), $0xda3b659a: col([2]) } }]]));
  const E = G6.streetEvents(js); assert.deepEqual(E.lawyer.parts.map((p) => p.on), [true, false, true]); assert.equal(E.lawyer.met, 2);
  assert.deepEqual(G6.encounters(js).named.map((x) => x.hash), [0x8cb946ac]); assert.throws(() => G6.resetEncounters(js, [L]), /isn't offered/);
});
test("every street encounter's script name hashes to its code", () => { for (const [h, [n]] of Object.entries(read("switches.json").events)) if (n) assert.equal((G6.joaat(n) >>> 0).toString(16).padStart(8, "0"), h); });
