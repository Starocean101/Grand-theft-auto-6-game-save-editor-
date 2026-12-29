/* World switches: read from a made-up save, nothing written. */
const { test } = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const G6 = require("../src/engine.js"), { jsav } = require("./fixture.js");
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/switches.json"), "utf8"));
const h8 = (n) => (n >>> 0).toString(16).padStart(8, "0"), tag = (n, t = 0) => ({ "$0x964561c1": { $data: "0x" + h8(G6.joaat(n)) }, "$0xc4a17a2d": t, "$0x75ccd129": 0 });
test("every name hashes to its code, and codes are unique", () => {
  for (const [h, n] of Object.entries(data.named)) assert.strictEqual(h8(G6.joaat(n[0])), h);
  const all = data.groups.flatMap((g) => g.codes.split(" ")); assert.strictEqual(new Set(all).size, all.length); assert.strictEqual(all.length, 2143);
});
test("switches are read with chapter, timer and strays, and the save stays as it was", () => {
  G6.setSwitches(data);
  const b = jsav([[0x8496351d, { "$0x87fcfc4b": [tag("flowchapter2"), tag("flowkeysleft"), tag("delightsvickidanceavailable", 1565948400), tag("notarealswitch")] }]]), js = new G6.Jsav(b), W = G6.switches(js);
  assert.strictEqual(W.cur, 2); assert.strictEqual(W.on, 4); assert.strictEqual(W.onNamed, 3); assert.strictEqual(W.total, 2143);
  const v = W.chapters[1].list.find((x) => x.name === "delightsvickidanceavailable"); assert.ok(v.on); assert.strictEqual(v.until, 1565948400);
  assert.strictEqual(W.chapters[2].later, true); assert.strictEqual(W.strays.length, 1);
});
