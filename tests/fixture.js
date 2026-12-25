/* Synthetic saves for the engine tests: a JSAV file built from plain objects, so nothing here is a real save.
   Only the blocks a test needs are written; the engine reads the rest as "not in this save". */
const G6 = require("../src/engine.js");

const H = (x) => (typeof x === "number" ? x >>> 0 : G6.joaat(x) >>> 0);
const h8 = (n) => "0x" + (n >>> 0).toString(16).padStart(8, "0");
const WRAP = "$0x7a47cb05";

/* codeBlocks: [[block hash, the block's object], ...]; scriptBlocks: [{ "$0x...": ... }, ...] (the whole element). */
function jsav(codeBlocks, scriptBlocks = []) {
  const els = codeBlocks.map(([h, inner]) => [h >>> 0, JSON.stringify({ [WRAP]: { ["$" + h8(h)]: inner } })]);
  for (const el of scriptBlocks) els.push([parseInt(Object.keys(el)[0].slice(3), 16) >>> 0, JSON.stringify(el)]);
  const n = els.length, start = 16 + 20 * n, head = '{"CodeSaveBlocks":[', mid = '],"ScriptSaveBlocks":[', tail = "]}";
  let pos = start + head.length;
  const where = [];
  codeBlocks.forEach((_, i) => { where.push(pos); pos += els[i][1].length + 1; });
  pos -= 1; pos += mid.length;
  scriptBlocks.forEach((_, i) => { const k = codeBlocks.length + i; where.push(pos); pos += els[k][1].length + 1; });
  const body = head + els.slice(0, codeBlocks.length).map((e) => e[1]).join(",") + mid + els.slice(codeBlocks.length).map((e) => e[1]).join(",") + tail;
  const out = new Uint8Array(start + body.length + 18), dv = new DataView(out.buffer);
  out.set(new TextEncoder().encode("JSAV"));
  dv.setUint32(4, 1, true); dv.setUint32(8, codeBlocks.length, true); dv.setUint32(12, scriptBlocks.length, true);
  els.forEach(([h, text], i) => { const o = 16 + 20 * i; dv.setUint32(o, h, true); dv.setUint32(o + 12, where[i], true); dv.setUint32(o + 16, text.length, true); });
  out.set(new TextEncoder().encode(body), start);
  return out;
}

/* A stats block (K.STATS_BLOCK) from rows [type, base, qualifier|0, owner, value]; types: int, float, bool, u8, u16, u32, int64. */
const TYPE_KEY = { int: "$0x085ee24c", float: "$0x0d49085d", bool: "$0x77096582", u8: "$0x456ae73c", u16: "$0xa17a2c2b", u32: "$0x40ee3695", int64: "$0x97232209" };
function statsBlock(rows) {
  const cats = [], fields = [], subs = [], groups = {};
  const at = (a, v) => { let i = a.indexOf(v); if (i < 0) { a.push(v); i = a.length - 1; } return i; };
  for (const [type, base, qual, owner, val] of rows) {
    const g = groups[TYPE_KEY[type]] || (groups[TYPE_KEY[type]] = { $0x450ce2f0: [], $0x92f37a48: [], $0x4d20ff5b: [], $0x46be9d78: [] });
    g.$0x450ce2f0.push(val); g.$0x92f37a48.push(at(cats, H(base))); g.$0x4d20ff5b.push(at(fields, qual ? H(qual) : 0)); g.$0x46be9d78.push(at(subs, H(owner)));
  }
  return { $0x50983a95: cats, $0x592f1d24: fields, $0xe93457ea: subs, ...groups };
}

/* The map's persistent-int lists: ScriptContentPersistent (c5c89169) under the script block 24d043f2. rows: [[key hash, int], ...]. */
function persistentBlock(rows) {
  return { $0x24d043f2: { $0xc5c89169: { $0x45a134ec: { $0x0924889d: rows.map(([k, v]) => ({ $0x6098a50e: { $data: h8(k) }, $0xf4e53011: v })) } } } };
}

/* The player-character block (22a87829): one entry per character with its 37 attribute slots. */
function playerBlock(chars) {
  return { $0xdad204f6: Object.entries(chars).map(([who, slots]) => ({ $0xacec22be: { $data: h8(G6.joaat(who)) }, $0x749dbb9e: { $content: "int_array", $data: slots }, $0x177caa16: -3.5, $0x5a5b3473: 0 })),
    $0xab1347a3: 69, $0xe32a3fbf: 0, $0x41319109: 100, $0x650b110b: 2 };
}

const open = (bytes) => { const js = new G6.Jsav(bytes); G6.verify(bytes); return js; };

module.exports = { G6, H, h8, jsav, statsBlock, persistentBlock, playerBlock, open };
