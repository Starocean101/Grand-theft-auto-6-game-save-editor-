/* Stick ups by kind of shop, Wyman's payment and Jason's top strength: made-up saves, structure checks and not a game test. */
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const { G6, h8, jsav, statsBlock, open } = require("./fixture.js");
const names = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/progress_names.json"), "utf8")), TP = 0xd3526971, HIT = 0x85209c63, col = (a) => ({ $data: a });
G6.setProgressNames(names);
const DUTCH = "cbcf59dd", SHEETS = "a6bc8c2f";
const LINES = ["bankrobbery", "paydayloanrobbery", "smashngrabsrobbery", "holdupsrobbery", "bankvaultrobbed"];
const shops = (flags, { holdups = 0, conv = 0, liq = 0, fast = 0 } = {}) => open(jsav([[0x0635cbd9, statsBlock([...LINES.map((q) => ["float", TP, q, "story000", 0]), ["float", TP, 0, "story000", 0],
  ["int", HIT, "bankrobbery", "story000", 0], ["int", HIT, "paydayloanrobbery", "story000", 0], ["int", HIT, "smashngrabsrobbery", "story000", 0], ["int", HIT, "holdupsrobbery", "story000", holdups], ["int", HIT, 0, "story000", holdups],
  ["int", HIT, "conveniencestorerobberylocations", "story000", conv], ["int", HIT, "liquorstorerobberylocations", "story000", liq], ["int", HIT, "fastfoodjointrobberylocations", "story000", fast], ["int", "robbedvaultsunique", 0, "story000", 0]])],
  [0x940e954d, { $0xe7c7e525: Object.entries(flags).map(([h, v]) => ({ $0xacec22be: { $data: "0x" + h }, $0x56df0684: v })) }]]));
const item = (js, h) => G6.completionItems(js, "stickups").items.find((x) => x.id === h), count = (js) => G6.completion(js).lines.find((l) => l.key === "stickups").shown;

test("stick ups show each kind of shop, and the story's one", () => {
  const js = shops({ [SHEETS]: 0x80400 }, { holdups: 1, fast: 1 }), L = G6.completionItems(js, "stickups").items;
  assert.equal(L.length, 71 + 14 + 21 + 1); assert.equal(item(js, "04ceda3c").done, true); assert.equal(item(js, SHEETS).done, false);
  assert.match(item(js, SHEETS).label, /Three Sheets Liquor · liquor store \(robbed, not finished\)/); assert.match(item(js, DUTCH).label, /liquor store/);
  assert.equal(L.filter((x) => x.view).length, 22);
});
test("a ticked liquor store counts as one; an old edit's Dutch Courage count moves over", () => {
  const js = shops({}, {}); G6.complete(js, ["stickups"], { only: { stickups: [SHEETS] } }); G6.verify(js.toBytes());
  assert.equal(item(js, SHEETS).done, true); assert.equal(count(js), 1);
  const old = shops({ [DUTCH]: 0x80080 }, { holdups: 1, conv: 1, liq: 0 }); G6.complete(old, ["stickups"], { only: { stickups: [SHEETS] } });
  const st = old.block(0x0635cbd9), T = Object.values(st).filter((x) => x && x.$0x450ce2f0), get = (q) => { for (const g of T) for (let i = 0; i < g.$0x450ce2f0.length; i++) if (st.$0x592f1d24[g.$0x4d20ff5b[i]] === G6.joaat(q) >>> 0 && st.$0x50983a95[g.$0x92f37a48[i]] === HIT) return g.$0x450ce2f0[i]; };
  assert.equal(get("conveniencestorerobberylocations"), 0); assert.equal(get("liquorstorerobberylocations"), 2); assert.equal(get("holdupsrobbery"), 2);
});
const id = (c, w) => G6.joaat(`unlock_flow_story000_wyman_${c}_payment_${w}`) >>> 0, CARS = ["transgressor", "riata_classic", "mamba_gt", "kit_car", "deviant"];
const wyman = (on) => { const ids = CARS.flatMap((c) => [id(c, "enabled"), id(c, "paid")]); return open(jsav([[0x6df5d2cf, { $0xc17a88eb: col(ids.map((x) => x | 0)), $0xd681b464: col(ids.map((x) => on[x] || 0)) }]])); };
const states = (js) => js.block(0x6df5d2cf).$0xd681b464.$data.map(Number), fix = (js) => G6.storyFixes(js).find((f) => f.key === "wymanPay");

test("Wyman's payment: only a car he asked for and that isn't paid", () => {
  const js = wyman({ [id("transgressor", "enabled")]: 2, [id("transgressor", "paid")]: 2, [id("riata_classic", "enabled")]: 2 });
  assert.equal(fix(js).state, "stuck"); assert.deepEqual(fix(js).cars, ["Riata Classic"]); G6.applyStoryFix(js, "wymanPay"); G6.verify(js.toBytes());
  assert.deepEqual(states(js), [2, 2, 2, 2, 0, 0, 0, 0, 0, 0]); assert.equal(fix(js).state, "done"); assert.throws(() => G6.applyStoryFix(js, "wymanPay"), /isn't waiting/);
  assert.equal(fix(wyman({})).state, "not_reached");
});
const REC = { lucia: "$0x149f1b42", jason: "$0x6e3c5198" };
const body = (who, strength, weight) => open(jsav([[0x0635cbd9, statsBlock(["muscle", "weight", "cardio", "focus"].map((k) => ["int", "currentlevel", k, "char" + who, k === "muscle" ? strength : k === "weight" ? weight : 0]))]],
  [{ $0x24d043f2: { $0x46f14889: { $0x45a134ec: { [REC[who]]: { $0x2c4379f2: strength, $0x6d5fdcac: 0, $0x381bd0ae: 2, $0xbbacaf36: 0, $0xd3de8c6b: 0, $0x168792d9: 0, $0x1f03ac22: weight, $0x08afad69: 0, $0x98a91935: 4 * strength + weight, $0x9e5680ec: 2, $0x62d12a89: 1 } } } } }]));
const rec = (js, who) => js.doc().ScriptSaveBlocks[0].$0x24d043f2.$0x46f14889.$0x45a134ec[REC[who]];

test("Jason keeps his weight at the top strength, Lucia doesn't; the ring is full at the top", () => {
  const j = body("jason", 2, 3); G6.setLevel(j, "jason", "muscle", 3); let r = rec(j, "jason");
  assert.deepEqual([r.$0x2c4379f2, r.$0x1f03ac22, r.$0x98a91935, r.$0x9e5680ec], [3, 3, 15, 3]); assert.equal(G6.characters(j).find((x) => x.key === "jason").strengthBroken, false);
  G6.setLevel(j, "jason", "weight", 1); assert.equal(rec(j, "jason").$0x98a91935, 13);
  const l = body("lucia", 3, 2); G6.setLevel(l, "lucia", "muscle", 4); r = rec(l, "lucia"); assert.deepEqual([r.$0x2c4379f2, r.$0x1f03ac22, r.$0x98a91935, r.$0x9e5680ec], [4, 0, 16, 3]);
  assert.throws(() => G6.setLevel(l, "lucia", "weight", 1), /top strength/); G6.setLevel(l, "lucia", "cardio", 1); assert.equal(rec(l, "lucia").$0x62d12a89, 0);
});
