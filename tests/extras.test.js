/* node --test
   Smaller changes of 25 Dec 2026: the red LED headlights with race-challenge gold, vest colours, the checklist's two
   look-alike rows, the Mascot outfit caution, and the rebuilt Charred Toros with Rosebud's Speedo.
   Every save here is built from plain objects (tests/fixture.js): structure checks, not a game test. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { G6, h8, jsav, statsBlock, open } = require("./fixture.js");

const data = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", file), "utf8"));

/* ---------------- the game's own names ---------------- */
test("paints, parts and clothes have the game's names, and the 250 main paints all differ", () => {
  const d = data("game_names.json"), n = (h) => d.words[d.parts[h]];
  // seen in the mod shop on StarOcean101's PS5 before the list was read
  assert.equal(n("fdcbf908"), "Nocturnal"); assert.equal(n("e1637d9f"), "Berry"); assert.equal(n("e0c022f4"), "Seafoam");
  // four names that used to be on the wrong paint: Fossil is beige, Frost a light grey
  assert.equal(n("06c2c88c"), "Fossil"); assert.equal(n("68fea020"), "Frost"); assert.equal(n("20355a33"), "Licorice"); assert.equal(n("c9bbbe87"), "Shadow");
  const paints = data("vehicle_mods.json"), type = Object.keys(paints.types).find((t) => paints.types[t] === "Respray");
  const lists = paints.kits.filter(([t]) => t === type).map(([, ps]) => ps.map((p) => n((p >>> 0).toString(16).padStart(8, "0"))).filter(Boolean));
  assert.equal(lists.reduce((s, l) => s + l.length, 0), 318);
  const main = lists.find((l) => l.length === 250); assert.equal(new Set(main).size, 250);
  assert.ok(!d.words.some((w) => /~|\n/.test(w)));
});

/* ---------------- red LED headlights ---------------- */
const CHALLENGES = [0x5f1c728d, 0x751cc590, 0x83bc934e, 0x9caae678, 0xf1ce4060, "gellhornracewaydragstrip", "mountkalagadownhillmtb", "hamletbackyardbmx", 0x5d16f293,
  "mudclubairtime", "mudclubhillclimb", "mudclubswamprun", "mudclubdragstrip"];
const UNLOCK_BLOCK = 0x6df5d2cf, RED = 0xcbb3299d;
/* medals: one value for every challenge, or a list; skip: a challenge whose highestmedal row the save does not hold */
const raceRows = (medals, skip = []) => [...CHALLENGES.map((c, i) => ["u8", "highestmedal", c, "story000", Array.isArray(medals) ? medals[i] : medals]).filter((r, i) => !skip.includes(CHALLENGES[i])),
  ["int", "numgoldmedals", "racechallenges", "story000", 0], ["float", "totalprogressmade", "racechallenges", "story000", 0]];
const unlockBlock = (entries) => ({ $0xc17a88eb: { $data: entries.map(([id]) => id | 0) }, $0xd681b464: { $data: entries.map(([, s]) => s) } });
const redSave = (medals, entries, skip) => open(jsav([[0x0635cbd9, statsBlock(raceRows(medals, skip))], ...(entries ? [[UNLOCK_BLOCK, unlockBlock(entries)]] : [])]));
const states = (js) => js.tokens(["CodeSaveBlocks", 1, "$0x7a47cb05", "$0x6df5d2cf", "$0xd681b464", "$data"]).map(Number);
const ids = (js) => js.tokens(["CodeSaveBlocks", 1, "$0x7a47cb05", "$0x6df5d2cf", "$0xc17a88eb", "$data"]).map((x) => Number(x) >>> 0);

test("red LED headlights: unlocked with the race-challenge gold, the other entries of the lists untouched", () => {
  const js = redSave(2, [[0x11111111, 0], [RED, 0], [0x22222222, 1]]);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.redLights, 1);
  assert.deepEqual(states(js), [0, 2, 1]);                    // only state | 2 of the headlights
  assert.deepEqual(ids(js), [0x11111111, RED, 0x22222222]);   // no entry added or moved
  G6.verify(js.toBytes());
});

test("red LED headlights: the other bits of the state are kept", () => {
  const js = redSave(0, [[RED, 1]]);
  G6.complete(js, ["racechallenges"]);
  assert.deepEqual(states(js), [3]);
});

test("red LED headlights: not unlocked while a challenge is below gold", () => {
  const js = redSave(0, [[RED, 0]]);
  const r = G6.complete(js, ["racechallenges"], { only: { racechallenges: ["mudclubairtime", "mudclubdragstrip"] } });
  assert.equal(r.redLights, 0);
  assert.deepEqual(states(js), [0]);
});

test("red LED headlights: the last challenge finishes the set and unlocks them", () => {
  const js = redSave(0, [[RED, 0]]);
  G6.complete(js, ["racechallenges"], { only: { racechallenges: CHALLENGES.slice(0, 12).map(String) } });
  assert.deepEqual(states(js), [0]);                          // twelve at gold: still locked
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.redLights, 1);
  assert.deepEqual(states(js), [2]);
});

test("red LED headlights: already unlocked stays as it is", () => {
  const js = redSave(4, [[RED, 3]]);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.redLights, 0);
  assert.deepEqual(states(js), [3]);
});

test("red LED headlights: a save whose lists do not hold them gets no new entry", () => {
  const js = redSave(2, [[0x11111111, 0]]);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.redLights, 0);
  assert.deepEqual(states(js), [0]);
  assert.deepEqual(ids(js), [0x11111111]);
});

test("red LED headlights: a save with no unlock lists still completes", () => {
  const js = redSave(2, null);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.redLights, 0);
  assert.deepEqual(r.done, [["racechallenges", 13]]);
});

test("race challenges: a challenge the save has no medal row for does not stop a pick of another one", () => {
  const js = redSave(0, [[RED, 0]], ["mudclubdragstrip"]);
  const r = G6.complete(js, ["racechallenges"], { only: { racechallenges: ["mudclubairtime"] } });
  assert.deepEqual(r.done, [["racechallenges", 1]]);
  assert.equal(r.redLights, 0);
});

/* ---------------- the checklist's two look-alike rows ---------------- */
test("the checklist names the cocaine flamingos and the unique playlists apart, and still has 35 lines", () => {
  const js = open(jsav([[0x0635cbd9, statsBlock([["float", "totalprogressmade", "racechallenges", "story000", 0]])]]));
  const lines = G6.completion(js).lines;
  assert.equal(lines.length, 35);
  assert.equal(lines.find((l) => l.key === "flamingos").label, "Cocaine flamingos");
  assert.equal(lines.find((l) => l.key === "playlists").label, "Unique playlists");
  assert.equal(lines.filter((l) => / or /.test(l.label) && /flamingos|playlists/.test(l.label)).length, 0);
  const labels = data("hashdb_labels.json").labels;                    // the hash-name list agrees with the checklist
  assert.equal(labels["66d7b9dd"], "Cocaine flamingos");
  assert.equal(labels["69ed6abb"], "Unique playlists");
});

/* ---------------- vest colours ---------------- */
const vestSave = ({ lucia = [], jason = [] }) => {
  const part = () => ({ $0x45b925e3: 0, $0x9f8e2fa0: 0, $0x8034969a: false });
  const who = (n) => ({ $key: h8(G6.joaat("player_" + n)), $0x5e8a4ee1: [0, 1, 2, 3, 4, 5].map(part), $0x65be54f8: false });
  const inv = (id, items) => ({ $0x3e226822: id, $0x9098d12e: { $0xbe8e255c: items.map((n) => G6.joaat(n) | 0) } });
  return open(jsav([[0x9653b39d, { $0x32fe6867: [who("lucia"), who("jason")] }], [0xd3f59a5e, { $0x789bdd41: [inv(0xc0000002, lucia), inv(0xc0000003, jason)] }]]));
};
const vest = (body, n) => `garment_s01_armortorsomilitary_${body}_000_00${n}`;

test("vest: a character who owns the shop's body armour in any of its eight colours can be given the armour", () => {
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    assert.equal(G6.vestState(vestSave({ lucia: [vest("fr1", n)] }), "lucia"), "can_add", `Lucia _00${n}`);
    assert.equal(G6.vestState(vestSave({ jason: [vest("mr1", n)] }), "jason"), "can_add", `Jason _00${n}`);
  }
});

test("vest: a vest of the other character, or none, or a ninth colour, is not one", () => {
  assert.equal(G6.vestState(vestSave({ jason: [vest("fr1", 1)] }), "jason"), "no_vest");
  assert.equal(G6.vestState(vestSave({ lucia: [vest("mr1", 6)] }), "lucia"), "no_vest");
  assert.equal(G6.vestState(vestSave({ lucia: [] }), "lucia"), "no_vest");
  assert.equal(G6.vestState(vestSave({ lucia: [vest("fr1", 9)] }), "lucia"), "no_vest");
});

test("vest: the armour is written for a coloured vest, and the character then reads as wearing one", () => {
  const js = vestSave({ lucia: [vest("fr1", 6)] });
  G6.addVest(js, "lucia");
  assert.equal(G6.vestState(js, "lucia"), "worn");
  G6.verify(js.toBytes());
});

/* ---------------- ready-made outfits ---------------- */
test("ready outfits: the Mascot carries the PS5 caution and no other outfit does", () => {
  G6.setReadyOutfits(data("ready_outfits.json"));
  const all = [...G6.readyOutfits("jason"), ...G6.readyOutfits("lucia")];
  const warned = all.filter((o) => o.warn);
  assert.deepEqual(warned.map((o) => o.name), ["Mascot"]);
  assert.match(warned[0].warn, /PS5/);
  assert.equal(warned[0].kits, 5);
  assert.equal(all.length, 441);
});

/* ---------------- standouts ---------------- */
test("standouts: the Charred Toros is Save Garage's rebuilt recipe and Rosebud's Speedo is new, neither tried by us", () => {
  const recipes = data("standout_recipes.json");
  assert.equal(G6.joaat("toros") >>> 0, 0xba5334ac);          // the ids Save Garage keys its two records by
  assert.equal(G6.joaat("speedo") >>> 0, 0xcfb3870c);
  const toros = recipes.specials.filter((s) => s.model === "toros" && s.preset === 0x842a9a8f);
  const speedo = recipes.specials.filter((s) => s.model === "speedo");
  assert.equal(toros.length, 1);                              // replaced in place, not added next to the old one
  assert.equal(toros[0].parts.length, 175);
  assert.ok(toros[0].parts.includes(0x23c81d59));             // the livery word the old recipe lacked
  assert.equal(toros[0].kids.length, 37);
  assert.equal(speedo.length, 1);
  assert.equal(speedo[0].preset, 0xbf9d1439);
  assert.equal(speedo[0].parts.length, 132);
  for (const s of [toros[0], speedo[0]]) { assert.equal(s.unconfirmed, true); assert.equal(s.ps5, false); }
  assert.equal(recipes.specials.length, 55);
  // the Speedo's spec and item are the plain Speedo build's own
  const builds = data("vehicle_builds.json");
  assert.equal(speedo[0].spec, builds.builds.speedo.spec); assert.equal(speedo[0].item, builds.builds.speedo.item);
  assert.deepEqual(builds.presets.bf9d1439.slice(0, 2), ["speedo", "Rosebud's Speedo"]);
});

test("standouts: the page lists both as looks not yet tried, never as 'worked on a PS5'", () => {
  G6.setBuilds(data("vehicle_builds.json")); G6.setStandoutRecipes(data("standout_recipes.json"));
  const look = (model, preset) => G6.versions(model).find((v) => v.id === `special:${preset}`);
  const t = look("toros", 0x842a9a8f), s = look("speedo", 0xbf9d1439);
  assert.ok(t && s);
  assert.match(t.name, /^Charred Toros \(its real look, not tried yet\)$/);
  assert.match(s.name, /^Rosebud's Speedo \(its real look, not tried yet\)$/);
  assert.doesNotMatch(t.name + s.name, /PS5/);
  const list = G6.standouts().find((x) => x.preset === 0xbf9d1439);
  assert.ok(list && list.parts && list.unsure);
  // a recipe the PS5 did confirm keeps its old wording
  const penumbra = G6.versions("penumbraff").find((v) => v.id === `special:${2633463060}`);
  assert.ok(penumbra && /worked on a PS5/.test(penumbra.name));
});

/* ---------------- standouts from the game's own lists ---------------- */
test("standouts: the game's own parts lists fill in the rest, marked not tried, without touching the recipes that worked", () => {
  const game = data("standouts_game.json"), builds = data("vehicle_builds.json"), recipes = data("standout_recipes.json");
  assert.equal(game.specials.length, 162);
  const worked = new Set(recipes.specials.map((s) => s.preset >>> 0)), seen = new Set();
  for (const s of game.specials) {
    assert.ok(!worked.has(s.preset >>> 0) && !seen.has(s.preset >>> 0), s.name); seen.add(s.preset >>> 0);
    assert.equal(s.unconfirmed, true); assert.ok(builds.builds[s.model], s.model);
    assert.equal(new Set(s.parts).size, s.parts.length, s.name);
    for (const no of [0x41c9fac3, 0x8bc8be8d, 0x3a402c7e, 0xbcd8a25f, 0x2147f71c, 0x6cfddd3e]) assert.ok(!s.parts.includes(no), s.name);
  }
  const low = game.specials.find((s) => s.preset === 0xf8b2fcdb);
  assert.ok(low.noRow);                                       // a shop style, not a preset: it must never go in the owned row
  for (const p of [0x1ca0e8c8, 0x702cf171, 0x0cef1e25, 0xaf0083dc]) assert.ok(low.parts.includes(p));
  G6.setBuilds(builds); G6.setStandoutRecipes(recipes); G6.setStandoutRecipes(game);
  const v = G6.versions("slamvan").map((x) => x.name);
  assert.ok(v.includes("Lowballers Customs Slamvan (its real look, not tried yet)"));
  assert.ok(/worked on a PS5/.test(G6.versions("penumbraff").find((x) => x.id === "special:2633463060").name));
});
