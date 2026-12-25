/* node --test
   Race-challenge and shooting-range medals (gold is 4, the map's own medal rows) and Skills -> 99 (never the weight look).
   Every save here is built from plain objects (tests/fixture.js): structure checks, not a game test. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { G6, H, jsav, statsBlock, persistentBlock, playerBlock, open } = require("./fixture.js");

const TYPE_KEY = { int: "$0x085ee24c", float: "$0x0d49085d", bool: "$0x77096582", u8: "$0x456ae73c" };
const STATS = ["CodeSaveBlocks", 0, "$0x7a47cb05", "$0x0635cbd9"];
/* The value a stat row holds now: rows are written in a known order, so the row's position in its type's list is its index. */
const stat = (js, rows, type, base, qual, owner) => {
  const same = rows.filter((r) => r[0] === type), i = same.findIndex((r) => r[1] === base && (r[2] || 0) === (qual || 0) && r[3] === owner);
  assert.ok(i >= 0, `no ${base} row in the fixture`);
  const t = String(js.tokens(STATS.concat(TYPE_KEY[type], "$0x450ce2f0"))[i]).trim();
  return t === "true" ? true : t === "false" ? false : Number(t);
};

/* ---------------- race challenges ---------------- */
const CHALLENGES = [0x5f1c728d, 0x751cc590, 0x83bc934e, 0x9caae678, 0xf1ce4060, "gellhornracewaydragstrip", "mountkalagadownhillmtb", "hamletbackyardbmx", 0x5d16f293,
  "mudclubairtime", "mudclubhillclimb", "mudclubswamprun", "mudclubdragstrip"];
const raceRows = (medals, counter, pct = 0) => [...CHALLENGES.map((c, i) => ["u8", "highestmedal", c, "story000", medals[i]]),
  ["int", "numgoldmedals", "racechallenges", "story000", counter], ["float", "totalprogressmade", "racechallenges", "story000", pct]];
const medalsNow = (js, rows) => CHALLENGES.map((c) => stat(js, rows, "u8", "highestmedal", c, "story000"));
const raceSave = (medals, counter, pct, mapRows) => {
  const rows = raceRows(medals, counter, pct);
  return { rows, js: open(jsav([[0x0635cbd9, statsBlock(rows)]], mapRows ? [persistentBlock(mapRows)] : [])) };
};
const mapRows = (js) => js.doc().ScriptSaveBlocks[0].$0x24d043f2.$0xc5c89169.$0x45a134ec.$0x0924889d.map((x) => [parseInt(x.$0x6098a50e.$data, 16) >>> 0, x.$0xf4e53011]);

test("the 13 race challenge names hash to the ids the editor uses", () => {
  assert.equal(G6.joaat("gellhornracewayambienttimetrial") >>> 0, 0xf1ce4060);
  assert.equal(G6.joaat("mudclubmudovalambienttimetrial") >>> 0, 0x5f1c728d);
  assert.equal(G6.joaat("hamletambienttimetrial") >>> 0, 0x751cc590);
  assert.equal(G6.joaat("ambrosiaambienttimetrial") >>> 0, 0x83bc934e);
  assert.equal(G6.joaat("mudclubmxambienttimetrial") >>> 0, 0x9caae678);
  assert.equal(G6.joaat("waningsandsmx") >>> 0, 0x5d16f293);
});

test("race challenges: gold is written as 4 (not 3) and the counter is the number of challenges at gold", () => {
  // a game-written save: one gold (4), one silver (3), one bronze (2), the rest never won
  const medals = [0, 3, 4, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0];
  const { rows, js } = raceSave(medals, 1, 10);
  const r = G6.complete(js, ["racechallenges"]);
  assert.deepEqual(medalsNow(js, rows), new Array(13).fill(4));
  assert.equal(stat(js, rows, "int", "numgoldmedals", "racechallenges", "story000"), 13);
  assert.equal(stat(js, rows, "float", "totalprogressmade", "racechallenges", "story000"), 100);
  assert.deepEqual(r.done, [["racechallenges", 12]]);          // twelve raised, the one already at gold left alone
});

test("race challenges: rows an older version left at 3 while counting them gold are raised without counting twice", () => {
  const { rows, js } = raceSave(new Array(13).fill(3), 13, 100);
  const line = G6.completion(js).lines.find((l) => l.key === "racechallenges");
  assert.equal(line.belowGold, 13);                             // the page can offer "Raise 13 to gold" although the line reads 100%
  assert.equal(line.done, true);
  G6.complete(js, ["racechallenges"]);
  assert.deepEqual(medalsNow(js, rows), new Array(13).fill(4));
  assert.equal(stat(js, rows, "int", "numgoldmedals", "racechallenges", "story000"), 13);   // 13, not 26
  assert.equal(G6.completion(js).lines.find((l) => l.key === "racechallenges").belowGold, undefined);
});

test("race challenges: only the ticked ones change, by the id the page sends", () => {
  const { rows, js } = raceSave(new Array(13).fill(0), 0, 0);
  G6.complete(js, ["racechallenges"], { only: { racechallenges: ["mudclubairtime", String(0x5f1c728d)] } });
  const now = medalsNow(js, rows);
  assert.deepEqual(now.filter((m) => m === 4).length, 2);
  assert.equal(now[0], 4); assert.equal(now[9], 4);
  assert.equal(stat(js, rows, "int", "numgoldmedals", "racechallenges", "story000"), 2);
  assert.equal(stat(js, rows, "float", "totalprogressmade", "racechallenges", "story000"), Math.fround(Math.fround(2 / 10) * 100));
});

test("race challenges: the items list reads silver and bronze as not done and names them", () => {
  const { js } = raceSave([3, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 1, 10);
  const items = G6.completionItems(js, "racechallenges").items;
  assert.equal(items.filter((x) => x.done).length, 1);
  assert.match(items[0].label, /\(silver\)$/); assert.match(items[1].label, /\(bronze\)$/);
});

test("race challenges: the map's own medal row is raised to 3 where the game made it, and nothing else in the list moves", () => {
  const map = [[0x3740a1c1, 202992], [0x7cb93563, 2],      // Gellhorn trial: best time, then a silver medal on the map
    [0x889230e4, 5000], [0xc36ba446, 1],                   // Air Time: best score, then bronze
    [0xa3ca2e98, 61000], [0xe833ba3a, 3],                  // Mud Club oval: already gold
    [0x12345678, 1]];                                      // a row that is none of the challenges'
  const { js } = raceSave(new Array(13).fill(2), 0, 0, map);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.mapMedals, 2);
  assert.deepEqual(mapRows(js), [[0x3740a1c1, 202992], [0x7cb93563, 3], [0x889230e4, 5000], [0xc36ba446, 3], [0xa3ca2e98, 61000], [0xe833ba3a, 3], [0x12345678, 1]]);
  G6.verify(js.toBytes());                                  // the block index still matches the text
});

test("race challenges: a medal row is only raised for a challenge that was ticked", () => {
  const map = [[0x3740a1c1, 202992], [0x7cb93563, 2], [0x889230e4, 5000], [0xc36ba446, 1]];
  const { js } = raceSave(new Array(13).fill(2), 0, 0, map);
  const r = G6.complete(js, ["racechallenges"], { only: { racechallenges: ["mudclubairtime"] } });
  assert.equal(r.mapMedals, 1);
  assert.deepEqual(mapRows(js).map((x) => x[1]), [202992, 2, 5000, 3]);
});

test("race challenges: no map rows are created for a challenge the game has not made them for", () => {
  const { js } = raceSave(new Array(13).fill(0), 0, 0, [[0x12345678, 1]]);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.mapMedals, 0);
  assert.deepEqual(mapRows(js), [[0x12345678, 1]]);
});

test("race challenges: a save with no persistent-int list still completes", () => {
  const { rows, js } = raceSave(new Array(13).fill(0), 0, 0);
  const r = G6.complete(js, ["racechallenges"]);
  assert.equal(r.mapMedals, 0);
  assert.deepEqual(medalsNow(js, rows), new Array(13).fill(4));
});

test("race challenges: a medal row already at gold or holding an unexpected value is left alone", () => {
  const { js } = raceSave(new Array(13).fill(3), 13, 100, [[0xe833ba3a, 3], [0x7cb93563, 9], [0xc36ba446, -1]]);
  assert.equal(G6.complete(js, ["racechallenges"]).mapMedals, 0);
  assert.deepEqual(mapRows(js).map((x) => x[1]), [3, 9, -1]);
});

/* ---------------- shooting ranges ---------------- */
const RANGES = [["griffin", "3point", ["beginner", "intermediate", "advanced"]], ["griffin", "hook", ["beginner", "intermediate", "advanced"]], ["griffin", "loop", ["beginner", "intermediate", "advanced"]],
  ["griffin", "compound", ["intermediate", "advanced", "master"]], ["griffin", "maze", ["intermediate", "advanced", "master"]], ["griffin", "villa", ["intermediate", "advanced", "master"]],
  ...["alien", "copsandrobbers", "hunting", "market", "saloon", "undead"].map((r) => ["rodgers", r, ["beginner", "intermediate", "advanced", "master"]])];
const COURSES = RANGES.flatMap(([v, r, ts]) => ts.map((t) => [v, `${v}${r}range`, t]));
const BASES = ["shootingrangebronzemedals", "shootingrangesilvermedals", "shootingrangegoldmedals", "shootingrangetotalmedals"];
/* Medal counters of every owner for medals {rng|tier: highestmedal}, by the rule of one scale: needs 2 / 3 / 4 for bronze / silver / gold,
   total = highestmedal - 1; or the rule older versions of this editor used (1 / 2 / 3, total min(m, 3)). */
function counters(medalOf, old = false) {
  const out = new Map(), bump = (k, v) => out.set(k, (out.get(k) || 0) + v), need = old ? [1, 2, 3] : [2, 3, 4];
  for (const [v, rng, t] of COURSES) {
    const m = medalOf(rng, t);
    BASES.forEach((b, i) => { const n = i < 3 ? (m >= need[i] ? 1 : 0) : (old ? Math.min(m, 3) : Math.max(0, Math.min(m, 4) - 1));
      for (const k of [[b, 0, rng], [b, t, v], [b, 0, v], [b, 0, "story000"]]) bump(k.join("|"), n); });
  }
  return out;
}
function rangeRows(medalOf, countersOf) {
  const rows = [];
  for (const [, rng, t] of COURSES) rows.push(["u8", "highestmedal", t, rng, medalOf(rng, t)], ["bool", "unlocked", t, rng, false], ["int", "timescompleted", t, rng, 0]);
  const owners = [...new Set(COURSES.flatMap(([v, r]) => [v, r]))];
  for (const o of owners) rows.push(["bool", "unlocked", 0, o, false], ["int", "challengesunlocked", 0, o, 0], ["int", "uniquechallengescompleted", 0, o, 0]);
  for (const v of ["griffin", "rodgers"]) rows.push(["int", "shootingrangecoursesunlocked", 0, v, 0]);
  for (const b of ["shootingrangelocationsunlocked", "shootingrangecoursesunlocked", "shootingrangechallengesunlocked"]) rows.push(["int", b, 0, "story000", 0]);
  for (const [k, n] of countersOf) { const [b, q, o] = k.split("|"); rows.push(["int", b, q === "0" ? 0 : q, o, n]); }
  rows.push(["float", "totalprogressmade", "shootingrangegoldmedals", "story000", 0]);
  return rows;
}
const rangeSave = (medalOf, old) => { const rows = rangeRows(medalOf, counters(medalOf, old)); return { rows, js: open(jsav([[0x0635cbd9, statsBlock(rows)]])) }; };
const checkRangeCounters = (js, rows, expected) => {
  for (const [k, n] of expected) { const [b, q, o] = k.split("|"); assert.equal(stat(js, rows, "int", b, q === "0" ? 0 : q, o), n, `${k}`); }
};

test("shooting ranges: every course goes to 4 and the 92 medal counters equal the recount of the genuine 100% save", () => {
  // a game-written partial save: a mix of none, passed, bronze, silver and gold, and counters that equal its rows
  const medalOf = (rng, t) => (COURSES.findIndex((c) => c[1] === rng && c[2] === t) * 7) % 5;
  const { rows, js } = rangeSave(medalOf, false);
  const r = G6.complete(js, ["shootingranges"]);
  for (const [, rng, t] of COURSES) assert.equal(stat(js, rows, "u8", "highestmedal", t, rng), 4);
  const full = counters(() => 4);
  checkRangeCounters(js, rows, full);
  assert.equal(full.get("shootingrangegoldmedals|0|story000"), 42); assert.equal(full.get("shootingrangetotalmedals|0|story000"), 126);
  assert.equal(stat(js, rows, "float", "totalprogressmade", "shootingrangegoldmedals", "story000"), 100);
  assert.equal(r.done[0][0], "shootingranges");
  assert.equal(r.done[0][1], COURSES.filter(([, rng, t]) => medalOf(rng, t) < 4).length);   // the courses it raised
});

test("shooting ranges: courses an older version left at 3 and counted gold are raised without counting twice", () => {
  const { rows, js } = rangeSave(() => 3, true);
  const line = G6.completion(js).lines.find((l) => l.key === "shootingranges");
  assert.equal(line.belowGold, 42);
  G6.complete(js, ["shootingranges"]);
  for (const [, rng, t] of COURSES) assert.equal(stat(js, rows, "u8", "highestmedal", t, rng), 4);
  checkRangeCounters(js, rows, counters(() => 4));          // 42 gold, not 84; total 126, not 252
});

test("shooting ranges: the items list reads a silver course as not done", () => {
  const { js } = rangeSave((rng, t) => (rng === "griffin3pointrange" && t === "beginner" ? 3 : 4), false);
  const items = G6.completionItems(js, "shootingranges").items;
  assert.equal(items.length, 42);
  assert.deepEqual(items.filter((x) => !x.done).map((x) => x.id), ["griffin3pointrange|beginner"]);
  assert.match(items.find((x) => !x.done).label, /\(silver\)$/);
});

/* ---------------- skills ---------------- */
const slots = (o) => { const a = new Array(37).fill(0); for (const [i, v] of Object.entries(o)) a[i] = v; return a; };
const attrs = (js, i) => js.tokens(["CodeSaveBlocks", 0, "$0x7a47cb05", "$0x22a87829", "$0xdad204f6", i, "$0x749dbb9e", "$data"]).map(Number);

test("Skills -> 99 raises the seven skill slots and never the weight look (14), the muscle look (29) or the meter (24)", () => {
  const js = open(jsav([[0x22a87829, playerBlock({
    lucia: slots({ 9: 50, 10: 99, 13: 20, 14: 60, 15: 30, 19: 40, 20: 99, 24: 10, 29: 80, 35: 70 }),
    jason: slots({ 9: 99, 10: 99, 13: 99, 14: 40, 15: 99, 19: 99, 20: 99, 24: 100, 29: 100, 35: 99 }) })]]));
  assert.equal(G6.setSkills(js, "lucia", 99), 5);              // 9, 13, 15, 19, 35: slots 10 and 20 were already 99
  const a = attrs(js, 0);
  for (const i of [9, 10, 13, 15, 19, 20, 35]) assert.equal(a[i], 99, `slot ${i}`);
  assert.equal(a[14], 60); assert.equal(a[29], 80); assert.equal(a[24], 10); assert.equal(a[0], 0);
  assert.equal(G6.setSkills(js, "jason", 99), 0);              // nothing below 99: and slot 14 (40) stays 40
  assert.equal(attrs(js, 1)[14], 40);
});

test("Skills -> 99: the page's figure is the lowest of the seven skills, not the weight look", () => {
  const js = open(jsav([[0x22a87829, playerBlock({ lucia: slots({ 9: 99, 10: 99, 13: 99, 14: 40, 15: 99, 19: 99, 20: 99, 35: 99 }), jason: slots({ 14: 80 }) })]]));
  const p = G6.playerInfo(js).chars[0];
  assert.equal(p.skills.length, 7);
  assert.equal(Math.min(...p.skills), 99);                       // the old eight-slot list read 40 here and kept the button on
});
