/* GTA 6 PS5 save engine: zip I/O, JSAV/ASAV parsing, surgical edits. No DOM. */
const G6 = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const K = {
    WRAP: "$0x7a47cb05", PED_BLOCK: 0xd3f59a5e, PEDS: "$0x789bdd41", INV: "$0xfc8f2620",
    ID: "$0xb4bfeab1", CAT: "$0xc5730137", ITEM: "$0xbe8e255c", OWNER: "$0x12ae4287",
    QTY: "$0xe3fead7a", FLAGS: "$0x63b44f39", STATS_BLOCK: 0x0635cbd9, VEH_BLOCK: 0x7e56d644,
    LOOK_BLOCK: 0x9653b39d,
  };
  const INV_ARRAYS = [K.ID, K.CAT, K.ITEM, K.OWNER, K.QTY, K.FLAGS];
  const AMMO_CAT = 3;
  const STAT_TYPES = { "$0x085ee24c": "int", "$0x0d49085d": "float", "$0x77096582": "bool",
    "$0x456ae73c": "u8", "$0xa17a2c2b": "u16", "$0x40ee3695": "u32", "$0x97232209": "int64" };
  const RANGES = { int_array: [-(2n ** 31n), 2n ** 32n - 1n], int64_array: [-(2n ** 63n), 2n ** 64n - 1n],
    short_array: [-(2n ** 15n), 2n ** 16n - 1n], char_array: [-128n, 255n] };
  let NAMES = {};

  function joaat(s) {
    s = s.toLowerCase();
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = (h + s.charCodeAt(i)) >>> 0;
      h = (h + (h << 10)) >>> 0;
      h = (h ^ (h >>> 6)) >>> 0;
    }
    h = (h + (h << 3)) >>> 0;
    h = (h ^ (h >>> 11)) >>> 0;
    return (h + (h << 15)) >>> 0;
  }
  const hex8 = (h) => "0x" + (h >>> 0).toString(16).padStart(8, "0");
  const name = (h) => NAMES[hex8(h)] || null;
  const label = (h) => name(h) || hex8(h);
  const arr = (x) => (Array.isArray(x) ? x : (x && x.$data) || []);

  /* ---------------- zip ---------------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  async function xform(u8, Ctor, fmt) {
    const s = new Blob([u8]).stream().pipeThrough(new Ctor(fmt));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const inflateRaw = (u8) => xform(u8, DecompressionStream, "deflate-raw");
  const deflateRaw = (u8) => xform(u8, CompressionStream, "deflate-raw");

  async function readZip(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("Not a zip file");
    const count = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const out = [];
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("Bad zip directory");
      const method = dv.getUint16(p + 10, true), time = dv.getUint16(p + 12, true), date = dv.getUint16(p + 14, true);
      const csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true);
      const xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loc = dv.getUint32(p + 42, true);
      const nm = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      const start = loc + 30 + dv.getUint16(loc + 26, true) + dv.getUint16(loc + 28, true);
      const raw = u8.subarray(start, start + csize);
      let data;
      if (method === 0) data = raw.slice();
      else if (method === 8) data = await inflateRaw(raw);
      else throw new Error(`Unsupported zip method ${method} for ${nm}`);
      out.push({ name: nm, data, time, date });
      p += 46 + nlen + xlen + clen;
    }
    return out;
  }

  async function writeZip(entries, compress = true) {
    const parts = [], cdir = [];
    let off = 0;
    for (const en of entries) {
      const nm = enc.encode(en.name), crc = crc32(en.data);
      let method = 0, body = en.data;
      if (compress && en.data.length > 64) { const c = await deflateRaw(en.data); if (c.length < en.data.length) { method = 8; body = c; } }
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
      h.setUint16(8, method, true); h.setUint16(10, en.time || 0, true); h.setUint16(12, en.date || 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, en.data.length, true);
      h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, method, true); c.setUint16(12, en.time || 0, true); c.setUint16(14, en.date || 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, en.data.length, true);
      c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      parts.push(new Uint8Array(h.buffer), nm, body);
      cdir.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + body.length;
    }
    const cdSize = cdir.reduce((s, x) => s + x.length, 0);
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true); eocd.setUint16(8, entries.length, true); eocd.setUint16(10, entries.length, true);
    eocd.setUint32(12, cdSize, true); eocd.setUint32(16, off, true);
    const all = [...parts, ...cdir, new Uint8Array(eocd.buffer)];
    const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
    let q = 0; for (const x of all) { out.set(x, q); q += x.length; }
    return out;
  }

  /* --------------- positional JSON scanner --------------- */
  const isWs = (c) => c === 32 || c === 9 || c === 13 || c === 10;
  function ws(b, i) { while (isWs(b[i])) i++; return i; }
  function strEnd(b, i) { i++; for (;;) { const c = b[i]; if (c === 92) { i += 2; continue; } if (c === 34) return i + 1; i++; } }
  function skip(b, i) {
    i = ws(b, i);
    const c = b[i];
    if (c === 34) return strEnd(b, i);
    if (c === 123 || c === 91) {
      let depth = 0;
      for (;;) {
        const d = b[i];
        if (d === 34) { i = strEnd(b, i); continue; }
        if (d === 123 || d === 91) depth++;
        else if (d === 125 || d === 93) { depth--; if (depth === 0) return i + 1; }
        i++;
      }
    }
    while (b[i] !== 44 && b[i] !== 93 && b[i] !== 125 && !isWs(b[i])) i++;
    return i;
  }
  function locate(b, i, path) {
    i = ws(b, i);
    if (!path.length) return [i, skip(b, i)];
    const key = path[0], c = b[i];
    if (c === 123) {
      i++;
      for (;;) {
        i = ws(b, i);
        if (b[i] === 125) throw new Error(`key ${key} not found`);
        if (b[i] === 44) i = ws(b, i + 1);
        const ke = strEnd(b, i), k = JSON.parse(dec.decode(b.subarray(i, ke)));
        i = ws(b, ke) + 1;
        if (k === key) return locate(b, i, path.slice(1));
        i = skip(b, i);
      }
    }
    if (c === 91) {
      if (typeof key !== "number") throw new Error(`expected index, got ${key}`);
      i++;
      for (let idx = 0; ; idx++) {
        i = ws(b, i);
        if (b[i] === 93) throw new Error(`index ${key} out of range`);
        if (b[i] === 44) i = ws(b, i + 1);
        if (idx === key) return locate(b, i, path.slice(1));
        i = skip(b, i);
      }
    }
    throw new Error(`cannot descend into scalar at ${key}`);
  }
  function find(u8, pat, from = 0) {
    const p = enc.encode(pat);
    outer: for (let i = from; i <= u8.length - p.length; i++) {
      for (let j = 0; j < p.length; j++) if (u8[i + j] !== p[j]) continue outer;
      return i;
    }
    return -1;
  }
  const magic = (u8) => dec.decode(u8.subarray(0, 4));

  /* ---------------- JSAV ---------------- */
  class Jsav {
    constructor(u8) {
      if (magic(u8) !== "JSAV") throw new Error("not a JSAV file");
      const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      this.version = dv.getUint32(4, true); this.ncode = dv.getUint32(8, true); this.nscript = dv.getUint32(12, true);
      this.entries = [];
      for (let i = 0; i < this.ncode + this.nscript; i++) {
        const o = 16 + 20 * i;
        this.entries.push([0, 4, 8, 12, 16].map((x) => dv.getUint32(o + x, true)));
      }
      let end = u8.length; while (end > 0 && u8[end - 1] === 0) end--;
      this.buf = u8.slice(0, end);
      this.jsonStart = find(this.buf, '{"CodeSaveBlocks"');
      if (this.jsonStart < 0) throw new Error("JSAV has no JSON body");
      this._doc = null;
    }
    badEntries() {
      const bad = [];
      this.entries.forEach(([h, , , off, ln], k) => {
        const b = this.buf, tag = `"$${hex8(h)}"`;
        const head = dec.decode(b.subarray(off, off + 40));
        if (!(head.startsWith('{"$0x') && head.includes(tag) && b[off + ln - 1] === 125)) bad.push(k);
      });
      return bad;
    }
    doc() { if (!this._doc) this._doc = JSON.parse(dec.decode(this.buf.subarray(this.jsonStart))); return this._doc; }
    codeIndex(h) { for (let k = 0; k < this.ncode; k++) if (this.entries[k][0] === h) return k; return -1; }
    block(h) { const k = this.codeIndex(h); return k < 0 ? null : this.doc().CodeSaveBlocks[k][K.WRAP][`$${hex8(h)}`]; }
    entryOf(path) {
      if (path[0] === "CodeSaveBlocks") return path[1];
      if (path[0] === "ScriptSaveBlocks") return this.ncode + path[1];
      throw new Error("path must start with CodeSaveBlocks or ScriptSaveBlocks");
    }
    span(path) {
      const k = this.entryOf(path), [, , , off, ln] = this.entries[k];
      const [s, e] = locate(this.buf, off, path.slice(2));
      if (!(off <= s && s < e && e <= off + ln)) throw new Error("value outside its block");
      return [k, s, e];
    }
    replaceSpan(k, s, e, bytes) {
      const delta = bytes.length - (e - s), nb = new Uint8Array(this.buf.length + delta);
      nb.set(this.buf.subarray(0, s)); nb.set(bytes, s); nb.set(this.buf.subarray(e), s + bytes.length);
      this.buf = nb; this._doc = null;
      this.entries[k][4] += delta;
      for (const en of this.entries) if (en[3] > s) en[3] += delta;
    }
    text(path) { const [, s, e] = this.span(path); return dec.decode(this.buf.subarray(s, e)); }
    tokens(path) {
      const t = this.text(path).slice(1, -1);
      if (/[[{"]/.test(t)) throw new Error("not a flat list");
      return t ? t.split(",") : [];
    }
    setTokens(path, toks) { const [k, s, e] = this.span(path); this.replaceSpan(k, s, e, enc.encode(`[${toks.join(",")}]`)); }
    toBytes() {
      const pad = (16 - (this.buf.length % 16)) % 16, out = new Uint8Array(this.buf.length + pad);
      out.set(this.buf);
      const dv = new DataView(out.buffer);
      this.entries.forEach((en, i) => en.forEach((v, j) => dv.setUint32(16 + 20 * i + 4 * j, v, true)));
      return out;
    }
  }
  function verify(u8) {
    const j = new Jsav(u8);
    const bad = j.badEntries();
    if (bad.length) throw new Error(`block index broken (${bad.length} entries)`);
    j.doc();
    return j;
  }
  const getAt = (doc, path) => path.reduce((x, p) => x[p], doc);

  function setValue(js, path, raw) {
    const old = js.text(path);
    let txt;
    raw = String(raw).trim();
    if (/^-?\d+$/.test(old)) {
      const clean = raw.replace(/[$,_\s]/g, "");
      if (!/^-?\d+$/.test(clean)) throw new Error(`"${raw}" is not a whole number`);
      const v = BigInt(clean);
      let [lo, hi] = [-(2n ** 63n), 2n ** 64n - 1n];
      if (path.length >= 2 && path[path.length - 2] === "$data") {
        const holder = getAt(js.doc(), path.slice(0, -2));
        if (holder && RANGES[holder.$content]) [lo, hi] = RANGES[holder.$content];
      }
      if (v < lo || v > hi) throw new Error(`${clean} is out of range (${lo}..${hi})`);
      txt = v.toString();
    } else if (old === "true" || old === "false") {
      if (!/^(true|false)$/i.test(raw)) throw new Error("use true or false");
      txt = raw.toLowerCase();
    } else if (old.startsWith('"')) {
      throw new Error("text values are not editable");
    } else {
      const f = Number(raw);
      if (!Number.isFinite(f)) throw new Error(`"${raw}" is not a number`);
      txt = String(f); if (!/[.eE]/.test(txt)) txt += ".0";
    }
    const [k, s, e] = js.span(path);
    js.replaceSpan(k, s, e, enc.encode(txt));
    return { old, new: txt };
  }

  /* ---------------- inventory: money & ammo ---------------- */
  function pedPath(js, rec, key) {
    const p = ["CodeSaveBlocks", js.codeIndex(K.PED_BLOCK), K.WRAP, `$${hex8(K.PED_BLOCK)}`, K.PEDS, rec, K.INV, key];
    return key === K.FLAGS ? p : [...p, "$data"];
  }
  function playerRecords(js) { const b = js.block(K.PED_BLOCK); return b ? Math.min(2, b[K.PEDS].length) : 0; }
  /* Money. Layout per the open-source gta6-save-editor's notes (checked on a PS5 by its author), implemented here independently:
     account item (bank_checking / bank_savings) -> money boxes (slot slotid_currency_cash_container) -> one currency_cash row each.
     A box's capacity caps the cash in it when the save loads. Wallet cash sits in slot slotid_currency_cash_20000.
     Every main-list row is also listed in the record's Items array as (row << 4) | 1; the game ignores rows that are not. */
  const MONEY = { CASH: joaat("currency_cash"), BOX_SLOT: joaat("slotid_currency_cash_container"),
    WALLET_SLOT: joaat("slotid_currency_cash_20000"), WALLET_CAP: 20000,
    PARENTS: "$0xd558e4da", ITEMS: "$0xabb1e011", SUBLISTS: ["$0x6ebbccb1", "$0xc500ddf4", "$0x9098d12e", "$0x1085013f"] };
  const BIG_BOXES = [[0xa61b8949, joaat("slotid_currency_cash_400000"), 400000], [0x6ab81283, joaat("slotid_currency_cash_500000"), 500000],
    [0x88e64edf, joaat("slotid_currency_cash_1000000"), 1000000]];
  const ACCOUNTS = {
    // BuckMe's own boxes in the game's fill order (per Save Garage's PS5-tested notes): 400K/500K/1M boxes are Family
    // Savings' and the game won't spend from them under BuckMe, so they are never added there.
    checking: { item: joaat("bank_checking"), label: "BuckMe", boxes: [[0x26457c8e, 0x006854cf, 15000], [0x33894998, 0x81cc2559, 85000], [0x00fc0216, 0x9e5f7b71, 123844]], stat: 262, both: 274, ledger: "$0x1e1e8a08", perChar: true, bigBox: true },
    savings: { item: joaat("bank_savings"), label: "Family Savings", boxes: [[0xcfefdcf1, joaat("slotid_currency_cash_5000"), 5000],
      [0xb84a2da6, joaat("slotid_currency_cash_95000"), 95000], ...BIG_BOXES], stat: 275, ledger: "$0xf4a14422", perChar: false },
  };
  // Garlic's "$999M" layout, confirmed in game: one box holding many $1.5M cash rows, all of which count.
  // At most 100 rows are added to it: thousands of rows made the game nearly freeze when paying (Save Garage issue #21).
  const STACK = { item: 0xdb44180c, slot: 0x33aff5cf, row: 1500000, maxRows: 100 };
  const WALLET_BOX = 0xed7f9a66, WALLET_HOLDER = 0x7b78a969;
  const STAT_CASH = 265, LEDGER_BLOCK = 0x6296c122, LEDGER_BOOK = "$0x45a134ec", LEDGER_OWNER0 = 0xc0000002;
  const num = (t) => { const n = Number(t); if (!Number.isSafeInteger(n)) throw new Error(`value ${t} is too large to handle safely`); return n; };

  // Exact view of one inventory record: guids stay as text because they are 64-bit.
  function invRaw(js, rec) {
    const k = js.codeIndex(K.PED_BLOCK);
    if (k < 0) throw new Error("no inventory block in this file");
    const P = (...r) => ["CodeSaveBlocks", k, K.WRAP, `$${hex8(K.PED_BLOCK)}`, K.PEDS, rec, ...r];
    const keys = [K.ID, K.CAT, K.ITEM, K.OWNER, K.QTY], c = {};
    for (const key of keys) c[key] = js.tokens(P(K.INV, key, "$data"));
    c[K.FLAGS] = js.tokens(P(K.INV, K.FLAGS));
    if (new Set(Object.values(c).map((a) => a.length)).size !== 1) throw new Error(`record ${rec}: inventory columns disagree in length`);
    const parents = js.tokens(P(MONEY.PARENTS, "$data")), items = js.tokens(P(MONEY.ITEMS, "$data"));
    const ped = js.block(K.PED_BLOCK)[K.PEDS][rec], used = new Set([...c[K.ID], ...parents]);
    for (const s of MONEY.SUBLISTS) if (ped[s] && ped[s][K.ID] && ped[s][K.ID].$data) js.tokens(P(s, K.ID, "$data")).forEach((g) => used.add(g));
    const rowOf = new Map(c[K.ID].map((g, i) => [g, i])), dirty = {};
    const v = {
      n: () => c[K.ID].length,
      guid: (r) => c[K.ID][r], item: (r) => Number(c[K.ITEM][r]) >>> 0, slot: (r) => Number(c[K.OWNER][r]) >>> 0, qty: (r) => num(c[K.QTY][r]),
      find: (item) => c[K.ITEM].findIndex((x) => (Number(x) >>> 0) === item >>> 0),
      parentRow: (r) => { const g = parents[Number(c[K.CAT][r])]; return g !== undefined && rowOf.has(g) ? rowOf.get(g) : -1; },
      kids: (r) => { const pi = parents.indexOf(c[K.ID][r]); if (pi < 0) return []; const out = [];
        for (let i = 0; i < c[K.ID].length; i++) if (i !== r && Number(c[K.CAT][i]) === pi) out.push(i); return out; },
      registered: (r) => items.includes(String(r * 16 + 1)),
      setQty: (r, q) => { c[K.QTY][r] = String(q); dirty.main = true; },
      parentIndex: (g) => { let i = parents.indexOf(g); if (i < 0) { parents.push(g); i = parents.length - 1; dirty.parents = true; } return i; },
      addRow: (pidx, item, slot, q) => {
        if (items.length >= 4095 - 300) throw new Error("this character's inventory is nearly full (the game allows 4,095 items)");
        let g = c[K.ID].reduce((m, x) => { const b = BigInt(x); return b > m ? b : m; }, -(2n ** 63n)) + 1n;
        while (used.has(g.toString())) g++;
        const row = c[K.ID].length, gs = g.toString();
        used.add(gs); rowOf.set(gs, row);
        c[K.ID].push(gs); c[K.CAT].push(String(pidx)); c[K.ITEM].push(String(item >>> 0)); c[K.OWNER].push(String(slot >>> 0));
        c[K.QTY].push(String(q)); c[K.FLAGS].push("false"); items.push(String(row * 16 + 1));
        dirty.main = dirty.items = true;
        return row;
      },
      save: () => {
        if (dirty.main) { for (const key of keys) js.setTokens(P(K.INV, key, "$data"), c[key]); js.setTokens(P(K.INV, K.FLAGS), c[K.FLAGS]); }
        if (dirty.items) js.setTokens(P(MONEY.ITEMS, "$data"), items);
        if (dirty.parents) js.setTokens(P(MONEY.PARENTS, "$data"), parents);
      },
    };
    return v;
  }

  function money(js, rec) {
    const v = invRaw(js, rec), out = { rec, wallet: null, accounts: {}, other: [], total: 0 };
    const cashRows = [];
    for (let r = 0; r < v.n(); r++) if (v.item(r) === MONEY.CASH) cashRows.push(r);
    const inAcct = new Set();
    for (const [kind, A] of Object.entries(ACCOUNTS)) {
      const ar = v.find(A.item);
      if (ar < 0) { out.accounts[kind] = null; continue; }
      const caps = new Map(A.boxes.map(([b, , cap]) => [b >>> 0, cap]));
      // Every cash row in a box counts (checked in game: Garlic's 666-row box shows as $999M in BuckMe).
      const boxes = v.kids(ar).filter((r) => v.slot(r) === MONEY.BOX_SLOT).map((r) => {
        const rows = v.kids(r).filter((x) => v.item(x) === MONEY.CASH);
        rows.forEach((x) => inAcct.add(x));
        const cap = caps.has(v.item(r)) ? caps.get(v.item(r)) : null, extra = rows.slice(1);
        return { row: r, item: v.item(r), cap, rows, amount: rows.reduce((s, x) => s + v.qty(x), 0), stack: v.item(r) === STACK.item,
          extra: extra.length, extraSum: extra.reduce((s, x) => s + v.qty(x), 0), unregistered: rows.filter((x) => !v.registered(x)).length };
      });
      const stack = boxes.find((b) => b.stack) || null;
      const fixed = boxes.filter((b) => b.cap === null && b !== stack).reduce((s, b) => s + b.amount, 0);
      const total = boxes.reduce((s, b) => s + b.amount, 0);
      const missing = stack ? [] : A.boxes.filter(([b]) => !boxes.some((x) => x.item === b >>> 0)).map(([b, , cap]) => ({ item: b >>> 0, cap }));
      const known = A.boxes.reduce((s, b) => s + b[2], 0);
      out.accounts[kind] = { kind, label: A.label, row: ar, boxes, missing, total, stack, min: fixed, max: A.bigBox ? Math.max(total, Math.min(999999999, fixed + known + STACK.row * Math.max(STACK.maxRows, stack ? stack.rows.length : 0))) : Math.max(total, fixed + known) };
    }
    const wallet = cashRows.filter((r) => !inAcct.has(r) && v.slot(r) === MONEY.WALLET_SLOT);
    if (wallet.length) out.wallet = { rows: wallet, amount: wallet.reduce((s, r) => s + v.qty(r), 0), cap: MONEY.WALLET_CAP * wallet.length };
    else {
      // $0 in hand: the wallet container (0xed7f9a66 under 0x7b78a969) is there but holds no cash row
      for (let r = 0; r < v.n(); r++) if (v.item(r) === WALLET_BOX && v.parentRow(r) >= 0 && v.item(v.parentRow(r)) === WALLET_HOLDER && !v.kids(r).some((x) => v.item(x) === MONEY.CASH)) {
        out.wallet = { rows: [], amount: 0, cap: MONEY.WALLET_CAP, box: r }; break;
      }
    }
    out.other = cashRows.filter((r) => !inAcct.has(r) && !wallet.includes(r)).map((r) => ({ row: r, qty: v.qty(r), slot: v.slot(r) }));
    out.total = (out.wallet ? out.wallet.amount : 0) + Object.values(out.accounts).reduce((s, a) => s + (a ? a.total : 0), 0);
    return out;
  }

  // Plan an account total: box by box in the game's order, keeping boxes of unknown capacity as they are.
  function planAccount(acct, A, target) {
    if (!Number.isSafeInteger(target) || target < 0) throw new Error("enter a whole dollar amount");
    if (target < acct.min) throw new Error(`lowest possible is $${acct.min.toLocaleString("en-US")}: boxes the editor doesn't recognise hold that much`);
    if (target > acct.max) throw new Error(`highest possible is $${acct.max.toLocaleString("en-US")}${A.bigBox ? " (BuckMe's own boxes plus at most 100 rows of $1.5M)" : ""}`);
    let left = target - acct.min;
    const plan = [];
    for (const [box, slot, cap] of A.boxes) {
      const cur = acct.boxes.find((b) => b.item === box >>> 0);
      const amount = Math.min(cap, left); left -= amount;
      plan.push({ box: box >>> 0, slot: slot >>> 0, cap, amount, cur, adds: !cur && amount > 0 });
    }
    if (acct.stack || (A.bigBox && left > 0)) { plan.push({ box: STACK.item, slot: STACK.slot, cap: null, amount: left, cur: acct.stack, adds: !acct.stack && left > 0, stack: true }); left = 0; }
    return plan;
  }

  // Stats keep copies of the balances. Which stat belongs to which character isn't certain, so a copy is only
  // updated when exactly one entry holds the old amount and no other character has that same amount.
  function statsArrays(js) {
    const k = js.codeIndex(K.STATS_BLOCK), st = k < 0 ? null : js.block(K.STATS_BLOCK).$0x97232209;
    if (!st || !st.$0x450ce2f0) return null;
    const base = ["CodeSaveBlocks", k, K.WRAP, `$${hex8(K.STATS_BLOCK)}`, "$0x97232209", "$0x450ce2f0"];
    const path = Array.isArray(st.$0x450ce2f0) ? base : [...base, "$data"];
    return { A: arr(st.$0x92f37a48), C: arr(st.$0x46be9d78), path, toks: js.tokens(path) };
  }
  function statMirror(js, cat, old, nv, alsoBoth) {
    const S = statsArrays(js);
    if (!S) return [];
    const hits = S.A.map((a, i) => i).filter((i) => S.A[i] === cat && Number(S.toks[i]) === old);
    if (hits.length !== 1) return [];
    const i = hits[0], done = ["stat"];
    S.toks[i] = String(nv);
    if (alsoBoth) {
      const j = S.A.findIndex((a, x) => a === alsoBoth && S.C[x] === S.C[i] && Number(S.toks[x]) >= old);
      if (j >= 0) { S.toks[j] = String(Number(S.toks[j]) - old + nv); done.push("stat"); }
    }
    js.setTokens(S.path, S.toks);
    return done;
  }
  function ledgerMirror(js, list, owner, nv) {
    const ki = js.entries.findIndex((e) => e[0] === LEDGER_BLOCK);
    if (ki < js.ncode) return [];
    const si = ki - js.ncode, blk = (js.doc().ScriptSaveBlocks[si] || {}).$0x24d043f2 || {};
    const L = ((blk[`$${hex8(LEDGER_BLOCK)}`] || {})[LEDGER_BOOK] || {})[list];
    if (!Array.isArray(L) || !L.length) return [];
    let i = L.length - 1;
    if (owner !== null) { while (i >= 0 && (L[i].$0x6d0bd92f >>> 0) !== owner) i--; if (i < 0) return []; }
    const base = ["ScriptSaveBlocks", si, "$0x24d043f2", `$${hex8(LEDGER_BLOCK)}`, LEDGER_BOOK, list, i];
    const bal = num(js.text([...base, "$0x818f6f6d"])), delta = num(js.text([...base, "$0xa662d8be"]));
    setValue(js, [...base, "$0xa662d8be"], String(delta + nv - bal));
    setValue(js, [...base, "$0x818f6f6d"], String(nv));
    return ["ledger"];
  }

  function setCash(js, rec, value) {
    const m = money(js, rec), w = m.wallet;
    if (!w) throw new Error("this character has no wallet cash in the save");
    if (w.rows.length > 1) throw new Error("more than one wallet row; use Find & set");
    if (!Number.isSafeInteger(value) || value < 0) throw new Error("enter a whole dollar amount");
    if (value > w.cap) throw new Error(`the wallet holds at most $${w.cap.toLocaleString("en-US")} at this point in the story; the game cuts anything above it`);
    const old = w.amount;
    if (value === old) return { before: old, after: old, mirrors: [] };
    const v = invRaw(js, rec);
    if (w.rows.length) v.setQty(w.rows[0], value);
    else v.addRow(v.parentIndex(v.guid(w.box)), MONEY.CASH, MONEY.WALLET_SLOT, value);
    v.save();
    let shared = false;
    for (let r = 0; r < playerRecords(js); r++) if (r !== rec) { const o = money(js, r).wallet; if (o && o.amount === old) shared = true; }
    return { before: old, after: value, mirrors: shared ? [] : statMirror(js, STAT_CASH, old, value) };
  }

  function setAccount(js, rec, kind, target) {
    const A = ACCOUNTS[kind];
    if (!A) throw new Error(`unknown account ${kind}`);
    const acct = money(js, rec).accounts[kind];
    if (!acct) throw new Error(`this character has no ${A.label} account in the save yet`);
    const plan = planAccount(acct, A, target), old = acct.total;
    if (target === old) return { before: old, after: old, added: 0, mirrors: [] };
    const v = invRaw(js, rec);
    let added = 0;
    for (const p of plan) {
      if (p.stack && !p.cur) {
        if (!p.amount) continue;
        const bg = v.guid(v.addRow(v.parentIndex(v.guid(acct.row)), STACK.item, MONEY.BOX_SLOT, 1)), pidx = v.parentIndex(bg);
        added++;
        for (let left = p.amount; left > 0;) { const q = Math.min(STACK.row, left); v.addRow(pidx, MONEY.CASH, STACK.slot, q); left -= q; }
        continue;
      }
      if (p.stack) {
        let left = p.amount;
        const slot = p.cur.rows.length ? v.slot(p.cur.rows[0]) : STACK.slot;
        for (const r of p.cur.rows) { const want = Math.min(STACK.row, left); left -= want; if (v.qty(r) !== want) v.setQty(r, want); }
        if (left > 0) { const pidx = v.parentIndex(v.guid(p.cur.row)); while (left > 0) { const q = Math.min(STACK.row, left); v.addRow(pidx, MONEY.CASH, slot, q); left -= q; } }
        continue;
      }
      if (p.cur && p.cur.rows.length) { p.cur.rows.forEach((r, i) => { const want = i === 0 ? p.amount : 0; if (v.qty(r) !== want) v.setQty(r, want); }); continue; }
      if (!p.amount) continue;
      const boxGuid = p.cur ? v.guid(p.cur.row) : v.guid(v.addRow(v.parentIndex(v.guid(acct.row)), p.box, MONEY.BOX_SLOT, 1));
      if (!p.cur) added++;
      v.addRow(v.parentIndex(boxGuid), MONEY.CASH, p.slot, p.amount);
    }
    v.save();
    const after = money(js, rec).accounts[kind].total;
    if (after !== target) throw new Error("internal check failed: account total wrong");
    let shared = false;
    for (let r = 0; r < playerRecords(js); r++) if (r !== rec) { const o = money(js, r).accounts[kind]; if (o && o.total === old) shared = true; }
    const mirrors = shared ? [] : statMirror(js, A.stat, old, target, A.both);
    mirrors.push(...ledgerMirror(js, A.ledger, A.perChar ? LEDGER_OWNER0 + rec : null, target));
    return { before: old, after, added, mirrors };
  }
  function ammo(js, rec, all = false) {
    const inv = js.block(K.PED_BLOCK)[K.PEDS][rec][K.INV];
    const items = arr(inv[K.ITEM]), cats = arr(inv[K.CAT]), qty = arr(inv[K.QTY]);
    const rows = [];
    items.forEach((h, i) => {
      const nm = name(h), isAmmo = (nm && nm.startsWith("ammo_")) || AMMO_TYPES.some((a) => a.hash === h >>> 0);
      if (isAmmo || (cats[i] === AMMO_CAT && (qty[i] > 1 || all))) rows.push({ i, name: nm || hex8(h), label: (AMMO_TYPES.find((a) => a.hash === h >>> 0) || {}).label || (nm || hex8(h)).replace("ammo_", ""), named: !!isAmmo, qty: qty[i] });
    });
    return rows;
  }
  function setAmmo(js, rec, i, qty) { return setValue(js, pedPath(js, rec, K.QTY).concat(i), qty); }
  // Ammo types seen in real saves (item in slot slotid_ammo under the character's ammo container).
  const SLOT_AMMO = joaat("slotid_ammo");
  const AMMO_TYPES = [["ammo_pistol", "Pistol"], ["ammo_revolver", "Revolver"], ["ammo_smg", "SMG"], ["ammo_shotgun", "Shotgun"], ["ammo_rifle", "Rifle"],
    ["ammo_sniper", "Sniper"], ["ammo_marksman", "Marksman"], ["ammo_sporting", "Sporting"], ["ammo_molotov", "Molotov"], ["ammo_thrown_grenade", "Grenade"],
    ["ammo_thrown_flashbang", "Flashbang"], ["ammo_thrown_bomb", "Bomb"], [0x171f0cf9, "Throwable 0x171f0cf9"], [0x785b097b, "Throwable 0x785b097b"],
    [0x7ee6caa1, "Throwable 0x7ee6caa1"]].map(([k, l]) => ({ hash: typeof k === "number" ? k >>> 0 : joaat(k), label: l, thrown: typeof k === "number" || /molotov|thrown/.test(k) }));
  function ammoTypes() { return AMMO_TYPES; }
  function missingAmmo(js, rec) {
    const v = invRaw(js, rec), have = new Set();
    for (let i = 0; i < v.n(); i++) if (v.slot(i) === SLOT_AMMO) have.add(v.item(i));
    return AMMO_TYPES.filter((a) => !have.has(a.hash));
  }
  function addAmmo(js, rec, hash, qty) {
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > 9999) throw new Error("enter an amount from 1 to 9,999");
    const v = invRaw(js, rec);
    let tpl = -1;
    for (let i = 0; i < v.n(); i++) if (v.slot(i) === SLOT_AMMO) { tpl = i; if (v.item(i) === hash >>> 0) throw new Error("that ammo is already there; change its amount instead"); }
    if (tpl < 0) throw new Error("this character has no ammo yet to copy the layout from");
    const pidx = Number(js.tokens(pedPath(js, rec, K.CAT))[tpl]);
    v.addRow(pidx, hash, SLOT_AMMO, qty); v.save();
    const t = AMMO_TYPES.find((a) => a.hash === hash >>> 0);
    return { label: t ? t.label : hex8(hash), qty };
  }

  /* ---------------- stats, look, vehicles, search ---------------- */
  function stats(js) {
    const k = js.codeIndex(K.STATS_BLOCK);
    if (k < 0) return [];
    const st = js.block(K.STATS_BLOCK);
    const fields = arr(st.$0x592f1d24), cats = arr(st.$0x50983a95), subs = arr(st.$0xe93457ea);
    const rows = [];
    for (const [ck, type] of Object.entries(STAT_TYPES)) {
      const c = st[ck];
      if (!c) continue;
      const A = arr(c.$0x92f37a48), B = arr(c.$0x4d20ff5b), C = arr(c.$0x46be9d78), V = arr(c.$0x450ce2f0);
      const bare = Array.isArray(c.$0x450ce2f0);
      V.forEach((v, i) => {
        const base = ["CodeSaveBlocks", k, K.WRAP, `$${hex8(K.STATS_BLOCK)}`, ck, "$0x450ce2f0"];
        rows.push({ type, cat: label(cats[A[i]]), field: label(fields[B[i]]), sub: subs[C[i]] ? label(subs[C[i]]) : "",
          named: !!(name(cats[A[i]]) && name(fields[B[i]])), value: v, path: bare ? [...base, i] : [...base, "$data", i] });
      });
    }
    return rows;
  }
  function looks(js) {
    const b = js.block(K.LOOK_BLOCK);
    if (!b || !b.$0x32fe6867) return [];
    return b.$0x32fe6867.map((ch) => {
      const who = typeof ch.$key === "string" ? label(parseInt(ch.$key, 16)) : String(ch.$key);
      const slots = (ch.$0xcabbe057 || []).map((s, n) => {
        const g = s.$0x65121749 && s.$0x65121749.$data ? parseInt(s.$0x65121749.$data, 16) : 0;
        const layers = (s.$0xebacf18c || []).map((l) => label(parseInt((l.$0x3eaddcd7 || {}).$data || "0", 16)));
        const tags = [];
        (s.$0xebacf18c || []).forEach((l) => (l.$0x12f85293 || []).forEach((t) => {
          const v = name(parseInt((t.$0x063fa3f2 || {}).$data || "0", 16)), key = name(parseInt(t.$key, 16));
          if (v) tags.push(v); else if (key) tags.push(key);
        }));
        (s.$0x12f85293 || []).forEach((t) => { const v = name(parseInt((t.$0x063fa3f2 || {}).$data || "0", 16)); if (v) tags.push(v); });
        return { slot: n, garment: g ? hex8(g) : null, layers, tags: [...new Set(tags)] };
      });
      return { who, slots };
    });
  }
  /* Vehicle record (char_array): 0x00 u32 size, u32 0, u32 version(10), u32 1,
     0x10 8-byte type key, 0x18 u16 seed, then fields [u32 id][u32 size][u32 flags][payload]
     until id 0xffffffff. Field 1 = u32 word array (appearance), 2 = deformation,
     7 = plate (8 ASCII chars). Owned-vehicle inventory items link to records by id. */
  function vehRecord(raw) {
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), fields = [];
    let p = 0x1a;
    while (p + 12 <= raw.length) {
      const id = dv.getUint32(p, true), size = dv.getUint32(p + 4, true);
      if (id === 0xffffffff) break;
      if (p + 12 + size > raw.length) throw new Error("malformed vehicle record");
      fields.push({ id, size, off: p + 12 });
      p += 12 + size;
    }
    const key = [...raw.subarray(16, 24)].map((x) => x.toString(16).padStart(2, "0")).join("");
    return { fields, key, seed: dv.getUint16(0x18, true), model: raw.length >= 24 ? dv.getUint32(20, true) : 0 };
  }
  function vehPath(js, n) {
    return ["CodeSaveBlocks", js.codeIndex(K.VEH_BLOCK), K.WRAP, `$${hex8(K.VEH_BLOCK)}`, "$0x74b31be3", n, "$0x08ccb621", "$data"];
  }
  /* Vehicles. The model is the joaat hash of the game's model name, stored at byte 20 of each vehicle record.
     Names come from the SaveRift GTA VI catalog (Apache-2.0) and from Garlic Saves' car list. Garages are owned
     properties (slot slotid_property); Garlic numbers them by ascending ID and names only 7th Avenue. */
  let CARS = {};
  const ITEM_MODEL = { [0xd5f56270]: "ganado", [0x89d63c9b]: "dominator7", [0x99ba31c6]: "rumpo", [0xbcacc6fb]: "landstalker2",
    [0xe7812671]: "sentinelclassic2", [0xfa83b7da]: "devanity" };
  const PROPERTY_SLOT = joaat("slotid_property"), GARAGE_NAMES = { [0xd11302f8]: "7th Avenue Garage" };
  function car(modelHash) {
    const c = modelHash ? CARS[hex8(modelHash)] : null;
    return c ? { id: c[0], name: c[1], maker: c[2], cls: c[3], sure: c[4] === "g" } : null;
  }
  function ownedLinks(js) {
    const out = [];
    ((js.block(K.PED_BLOCK) || {})[K.PEDS] || []).forEach((ped, r) => {
      const c = ped.$0x6ebbccb1;
      if (!c) return;
      const ids = arr(c.$0xd65b1f97);
      arr(c[K.ITEM]).forEach((item, i) => out.push({ rec: r, i, item: item >>> 0, id: (ids[i] || 0) >>> 0, who: arr(c.$0xfb1eff6a)[i],
        spot: (arr(c.$0xb4ca9f4d)[i] || 0) >>> 0, cls: arr(c.$0x28ce0fff)[i] }));
    });
    return out;
  }
  const PROPERTY_LIST = 0xbad2e902, PARKING_SLOT = 0x48c26615;
  // Garages are owned properties under the property list; each has an interior item holding a parking container.
  function garages(js) {
    const peds = (js.block(K.PED_BLOCK) || {})[K.PEDS] || [], out = [];
    peds.forEach((ped, rec) => {
      if (!ped[K.INV] || !ped[K.INV][K.ID] || !ped[K.INV][K.ID].$data || !ped[MONEY.PARENTS] || !ped[MONEY.PARENTS].$data) return;
      const v = invRaw(js, rec);
      for (let r = 0; r < v.n(); r++) {
        if (v.slot(r) !== PROPERTY_SLOT || v.parentRow(r) < 0 || v.item(v.parentRow(r)) !== PROPERTY_LIST) continue;
        let box = -1;
        for (const k of v.kids(r)) for (const c of v.kids(k)) if (v.slot(c) === PARKING_SLOT) box = c;
        out.push({ hash: v.item(r), rec, row: r, box });
      }
    });
    out.sort((a, b) => a.hash - b.hash);
    return out.map((g, i) => ({ ...g, slot: i + 1, name: GARAGE_NAMES[g.hash] || `Garage slot ${i + 1}` }));
  }
  function place(spot, G) { return !spot ? "Outside (My Vehicles)" : G.has(spot) ? G.get(spot).name : `Elsewhere (${hex8(spot)})`; }
  function vehicles(js) {
    const b = js.block(K.VEH_BLOCK);
    if (!b || !b.$0x74b31be3) return [];
    const links = {}, G = new Map(garages(js).map((g) => [g.hash, g]));
    ownedLinks(js).forEach((o) => { if (o.id) links[o.id] = o; });
    return b.$0x74b31be3.map((v, n) => {
      const raw = Uint8Array.from(arr(v.$0x08ccb621), (x) => x & 255), rec = vehRecord(raw);
      const pf = rec.fields.find((f) => f.id === 7), dmg = rec.fields.find((f) => f.id === 2);
      const id = v.$0x1b60404d >>> 0, l = links[id];
      const wh = l && typeof l.who === "number" ? l.who >>> 0 : 0, who = wh && wh !== 0xffffffff ? name(wh) || hex8(wh) : "";
      return { n, id, bytes: raw.length, kind: rec.key, plate: pf ? dec.decode(raw.subarray(pf.off, pf.off + pf.size)).replace(/\0/g, " ") : "",
        damage: !!(dmg && dmg.size > 64), fields: rec.fields.map((f) => f.id), model: l ? l.item : 0, item: l ? l.item : 0,
        modelHash: rec.model, car: car(rec.model), owned: !!l, who, whoHash: wh, spot: l ? l.spot : 0, cls: l ? l.cls : undefined,
        where: l ? place(l.spot, G) : "Not registered", garage: l && G.get(l.spot) ? G.get(l.spot) : null };
    });
  }
  function ownedWithoutRecord(js) {
    const b = js.block(K.VEH_BLOCK), ids = new Set(((b && b.$0x74b31be3) || []).map((v) => v.$0x1b60404d >>> 0)), G = new Map(garages(js).map((g) => [g.hash, g]));
    return ownedLinks(js).filter((o) => !ids.has(o.id)).map((o) => ({ ...o, car: ITEM_MODEL[o.item] ? car(joaat(ITEM_MODEL[o.item])) : null, where: place(o.spot, G) }));
  }
  /* Registering a vehicle (experimental): adds an owned-list row laid out like the rows Garlic Saves writes for a
     car parked outside for Jason. Item IDs and config values per model come from cars seen in real saves. */
  const OWNED = "$0x6ebbccb1", JASON = joaat("player_jason");
  const ITEM_OF_MODEL = Object.fromEntries(Object.entries(ITEM_MODEL).map(([i, m]) => [m, Number(i) >>> 0]));
  const CONFIG_OF_MODEL = { devanity: -500396774, sentinelclassic2: 942392278, landstalker2: -1114240384, ganado: 1132238284, dominator7: 905431019, rumpo: 372818526 };
  function canRegister(v) { const id = v && v.car && v.car.id; return !!(v && !v.owned && ITEM_OF_MODEL[id] && CONFIG_OF_MODEL[id] !== undefined); }
  function appendToList(js, path, text) {
    const [k, s, e] = js.span(path), cur = dec.decode(js.buf.subarray(s, e)), inner = cur.slice(1, -1);
    js.replaceSpan(k, s, e, enc.encode(inner.trim() ? `[${inner},${text}]` : `[${text}]`));
  }
  function importVehicle(js, src, n) {
    const sb = src.block(K.VEH_BLOCK), db = js.block(K.VEH_BLOCK);
    if (!sb || !db || !sb.$0x74b31be3 || !db.$0x74b31be3) throw new Error("no vehicle list in one of the saves");
    const e = sb.$0x74b31be3[n];
    if (!e) throw new Error("no such vehicle in the source save");
    if (db.$0x74b31be3.some((v) => v.$0x1b60404d >>> 0 === e.$0x1b60404d >>> 0)) throw new Error("that vehicle is already in this save");
    const P = (x, k) => ["CodeSaveBlocks", k, K.WRAP, `$${hex8(K.VEH_BLOCK)}`, "$0x74b31be3", ...x];
    appendToList(js, P([], js.codeIndex(K.VEH_BLOCK)), src.text(P([n], src.codeIndex(K.VEH_BLOCK))));
    return js.block(K.VEH_BLOCK).$0x74b31be3.length - 1;
  }
  let TEMPLATES = {};
  const JASON_CARS = 0x9d966c16;
  function addOwnedRow(js, v, mid, place, seed) {
    const k = js.codeIndex(K.PED_BLOCK), base = ["CodeSaveBlocks", k, K.WRAP, `$${hex8(K.PED_BLOCK)}`, K.PEDS, 0];
    const ped = js.block(K.PED_BLOCK)[K.PEDS][0], O = ped[OWNED];
    if (!O || !O[K.ITEM] || !O[K.ITEM].$data) throw new Error("this save has no owned-vehicle list to add to");
    const inv = invRaw(js, 0);
    let holder = -1;
    if (place === "outside") { holder = inv.find(JASON_CARS); if (holder < 0) throw new Error("no place for Jason's cars in this save"); }
    else {
      const g = garages(js).find((x) => x.hash === place >>> 0);
      if (!g || g.box < 0) throw new Error("that garage isn't in this save");
      if (ownedLinks(js).some((o) => o.spot === g.hash)) throw new Error(`${g.name} already has a car in it`);
      holder = g.box;
    }
    const pidx = inv.parentIndex(inv.guid(holder));
    inv.save();
    const used = new Set();
    js.tokens([...base, K.INV, K.ID, "$data"]).forEach((x) => used.add(x)); js.tokens([...base, MONEY.PARENTS, "$data"]).forEach((x) => used.add(x));
    for (const s of MONEY.SUBLISTS) if (ped[s] && ped[s][K.ID] && ped[s][K.ID].$data) js.tokens([...base, s, K.ID, "$data"]).forEach((x) => used.add(x));
    let g = [...used].reduce((m, x) => { const b = BigInt(x); return b > m ? b : m; }, -(2n ** 63n)) + 1n;
    while (used.has(g.toString())) g++;
    const out = place === "outside";
    const row = arr(O[K.ITEM]).length;
    const vals = { [K.ID]: g.toString(), [K.CAT]: String(pidx), [K.ITEM]: String(ITEM_OF_MODEL[mid]), [K.OWNER]: "576059957", [K.QTY]: "1",
      [K.FLAGS]: out ? "true" : "false", $0x3ac987de: "0", $0xc63eb2eb: "0", $0x851442d9: String(CONFIG_OF_MODEL[mid]), $0xb3d46c50: "0", $0xa5a2cfed: "0",
      $0xd65b1f97: String(v.id | 0), $0x28ce0fff: out ? "2080" : "32", $0xfb1eff6a: out ? String(JASON | 0) : "0", $0xb4ca9f4d: out ? "0" : String(place | 0),
      $0xa0481ea1: "0", $0xcba9e511: "0", $0x953769aa: "true", $0x6a775761: String(joaat(`reg:${v.id}:${seed}`) | 0) };
    for (const key of Object.keys(O)) if (!(key in vals)) throw new Error(`owned list has an unexpected column ${key}`);
    for (const key of Object.keys(O)) {
      const path = O[key] && O[key].$data ? [...base, OWNED, key, "$data"] : [...base, OWNED, key];
      const toks = js.tokens(path);
      if (toks.length !== row) throw new Error("owned-list columns disagree in length");
      js.setTokens(path, toks.concat(vals[key]));
    }
    const ip = [...base, MONEY.ITEMS, "$data"];
    js.setTokens(ip, js.tokens(ip).concat(String(row * 16 + 2)));
  }
  function registerVehicle(js, n, seed = Date.now(), place = "outside") {
    const v = vehicles(js)[n];
    if (!v) throw new Error("no such vehicle");
    if (v.owned) throw new Error("this vehicle is already registered");
    if (!canRegister(v)) throw new Error("registering this model isn't supported yet");
    addOwnedRow(js, v, v.car.id, place, seed);
    return { n, model: v.car.name, who: place === "outside" ? "Jason" : "", where: vehicles(js)[n].where };
  }
  function addableCars() { return Object.keys(TEMPLATES).filter((m) => ITEM_OF_MODEL[m] && CONFIG_OF_MODEL[m] !== undefined).map((m) => ({ id: m, name: TEMPLATES[m].name || (car(joaat(m)) || { name: m }).name })); }
  function addVehicle(js, mid, place, seed = Date.now()) {
    const T = TEMPLATES[mid];
    if (!T || !ITEM_OF_MODEL[mid] || CONFIG_OF_MODEL[mid] === undefined) throw new Error("no template for that car yet");
    const b = js.block(K.VEH_BLOCK);
    if (!b || !Array.isArray(b.$0x74b31be3)) throw new Error("no vehicle list in this save");
    const ids = new Set(b.$0x74b31be3.map((x) => x.$0x1b60404d >>> 0));
    let id = joaat(`car:${mid}:${seed}`) >>> 0;
    while (!id || ids.has(id)) id = (id + 0x9e3779b9) >>> 0;
    if (place !== "outside") { const g = garages(js).find((x) => x.hash === place >>> 0); if (!g || g.box < 0) throw new Error("that garage isn't in this save");
      if (ownedLinks(js).some((o) => o.spot === g.hash)) throw new Error(`${g.name} already has a car in it`); }
    const bytes = Uint8Array.from(atob(T.b), (c) => c.charCodeAt(0));
    const text = `{"$0x1b60404d":${id},"$0x68c27e33":${T.k},"$0x5405a4f4":${T.u},"$0x08ccb621":{"$content":"char_array","$data":[${Array.from(bytes).join(",")}]}}`;
    appendToList(js, ["CodeSaveBlocks", js.codeIndex(K.VEH_BLOCK), K.WRAP, `$${hex8(K.VEH_BLOCK)}`, "$0x74b31be3"], text);
    const n = js.block(K.VEH_BLOCK).$0x74b31be3.length - 1, v = vehicles(js)[n];
    addOwnedRow(js, v, mid, place, seed);
    return { n, model: v.car ? v.car.name : mid, where: vehicles(js)[n].where, plate: T.plate };
  }
  /* Story cheats. The cheat list (name, unlock id, tracker id, buttons) is EizoVoid's GTA-VI-61-CheatCodes-Unlocker
     mapping (GPL-3.0), as Save Garage 1.36 uses it. A cheat is unlocked the way the game does it: bit 2 of its state in
     the unlock lists (UnlockItemHashArray / UnlockItemPackedDataArray) and its tracker in challenge set d6d53427
     marked complete with an empty parameter. */
  let CHEATS = [];
  const CHEAT_SEC = 0x3000010d, CHEAT_SET = 0xd6d53427, UNLOCK_BLOCKS = [0x6df5d2cf, 0x7f587594, 0x038b7dfc, 0x84ca8078];
  const STORY_MARKER = 0xca39875f, CH_SETID = "$0xe3232852", CH_LIST = "$0x272d68ad", CH_ID = "$0xb96168ee", CH_DONE = "$0x5b6d61b8", CH_PARAM = "$0xb7440b46";
  const EMPTY_PARAM = '{"$type":"0x209f39e2"}';
  function cheatSets(js) {
    const b = js.block(CHEAT_SEC); if (!b) return null;
    const key = Object.keys(b).find((k) => Array.isArray(b[k])); if (!key) return null;
    const si = b[key].findIndex((s) => parseInt((s[CH_SETID] || {}).$data, 16) >>> 0 === CHEAT_SET);
    if (si < 0) return null;
    const base = ["CodeSaveBlocks", js.codeIndex(CHEAT_SEC), K.WRAP, `$${hex8(CHEAT_SEC)}`, key, si, CH_LIST];
    const recs = new Map(b[key][si][CH_LIST].map((r, i) => [parseInt(r[CH_ID].$data, 16) >>> 0, { i, done: r[CH_DONE] === true }]));
    return { base, recs };
  }
  function unlockStates(js) {
    const out = new Map();
    for (const h of UNLOCK_BLOCKS) {
      const k = js.codeIndex(h); if (k < 0) continue;
      const P = ["CodeSaveBlocks", k, K.WRAP, `$${hex8(h)}`];
      let ids, st; try { ids = js.tokens(P.concat("$0xc17a88eb", "$data")); st = js.tokens(P.concat("$0xd681b464", "$data")); } catch (e) { continue; }
      if (ids.length !== st.length) throw new Error("unlock lists don't line up");
      ids.forEach((tok, i) => out.set(Number(tok) >>> 0, { path: P.concat("$0xd681b464", "$data"), i, state: Number(st[i]) }));
    }
    return out;
  }
  function cheats(js) {
    const S = cheatSets(js), U = unlockStates(js);
    if (!S || !CHEATS.length) return null;
    const m = U.get(STORY_MARKER);
    return { list: CHEATS.map(([name, u, tr, buttons]) => { const s = U.get(parseInt(u, 16) >>> 0), r = S.recs.get(parseInt(tr, 16) >>> 0);
      return { name, id: u, buttons, known: !!(s && r), unlocked: !!(s && s.state & 2), trackerDone: !!(r && r.done) }; }),
      storyFlag: m ? !!(m.state & 2) : null };
  }
  function unlockCheats(js, which = "all", storyFlag = false) {
    const S = cheatSets(js), U = unlockStates(js);
    if (!S) throw new Error("no cheat trackers in this save");
    const pick = CHEATS.filter((c) => which === "all" || which.includes(c[1]));
    let n = 0;
    const setBit = (id) => { const s = U.get(id); if (!s) return false; if (s.state & 2) return true;
      const toks = js.tokens(s.path); toks[s.i] = String(s.state | 2); js.setTokens(s.path, toks); s.state |= 2; return true; };
    for (const [name, u, tr] of pick) {
      const r = S.recs.get(parseInt(tr, 16) >>> 0), id = parseInt(u, 16) >>> 0;
      if (!r || !U.has(id)) continue;
      const was = U.get(id).state & 2; setBit(id);
      if (!r.done) {
        const [k, s, e] = js.span(S.base.concat(r.i, CH_PARAM)); js.replaceSpan(k, s, e, new TextEncoder().encode(EMPTY_PARAM));
        const [k2, s2, e2] = js.span(S.base.concat(r.i, CH_DONE)); js.replaceSpan(k2, s2, e2, new TextEncoder().encode("true"));
        r.done = true;
      }
      if (!was) n++;
    }
    if (storyFlag) setBit(STORY_MARKER);
    return n;
  }
  /* What each character is wearing right now: clothing list 18 in the appearance block (a removed piece is simply absent). */
  function wearing(js) {
    const b = js.block(K.LOOK_BLOCK), L = b && b.$0x32fe6867;
    if (!Array.isArray(L)) return [];
    return L.map((p) => ({ who: name(Number(p.$key)) || (typeof p.$key === "string" ? (name(parseInt(p.$key, 16) >>> 0) || p.$key) : ""),
      items: (((p.$0x05d6ce7c || [])[18] || {}).$0xfb5bb20d || []).map((x) => ({ garment: parseInt((x.$0x65121749 || {}).$data, 16) >>> 0, variant: parseInt((x.$0x3eaddcd7 || {}).$data, 16) >>> 0 })) }));
  }
  function setPlate(js, n, text) {
    const t = String(text).toUpperCase();
    if (!/^[A-Z0-9 ]{1,8}$/.test(t)) throw new Error("a plate is up to 8 letters, digits or spaces");
    const path = vehPath(js, n), toks = js.tokens(path);
    const raw = Uint8Array.from(toks, (x) => Number(x) & 255);
    const pf = vehRecord(raw).fields.find((f) => f.id === 7);
    if (!pf || pf.size !== 8) throw new Error("this vehicle has no 8-character plate field");
    const plate = t.padEnd(8, " "), old = dec.decode(raw.subarray(pf.off, pf.off + 8));
    for (let i = 0; i < 8; i++) toks[pf.off + i] = String(plate.charCodeAt(i));
    js.setTokens(path, toks);
    return { old: old.trimEnd(), new: plate.trimEnd() };
  }
  function findValue(js, target) {
    const doc = js.doc(), hits = [];
    const walk = (x, p) => {
      if (hits.length >= 200) return;
      if (Array.isArray(x)) x.forEach((v, i) => walk(v, p.concat(i)));
      else if (x && typeof x === "object") for (const k of Object.keys(x)) walk(x[k], p.concat(k));
      else if (typeof x === "number" && x === target) hits.push(p);
    };
    ["CodeSaveBlocks", "ScriptSaveBlocks"].forEach((part) => doc[part].forEach((b, i) => walk(b, [part, i])));
    return hits;
  }
  const pathStr = (p) => p.map(String).join("/").replace(/^CodeSaveBlocks/, "Code").replace(/^ScriptSaveBlocks/, "Script");
  function parsePath(s) {
    const parts = s.trim().replace(/^\/+|\/+$/g, "").split("/").filter(Boolean)
      .map((x) => (/^\d+$/.test(x) ? Number(x) : x));
    if (parts[0] === "Code" || parts[0] === "Script") parts[0] += "SaveBlocks";
    return parts;
  }

  /* ---------------- ASAV & SFO ---------------- */
  function asav(u8) {
    if (magic(u8) !== "ASAV") return null;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const poff = dv.getUint32(16, true), hbase = dv.getUint32(20, true), stored = dv.getUint32(24, true);
    const off = poff || hbase;
    let nm = "";
    for (let i = 0x28; i + 1 < off; i += 2) { const c = dv.getUint16(i, true); if (!c) break; nm += String.fromCharCode(c); }
    return { name: nm, off, encrypted: stored !== 0, json: !stored && u8[off] === 123 };
  }
  class Settings {
    constructor(u8) { const a = asav(u8); if (!a || !a.json) throw new Error("not a plaintext settings file"); this.off = a.off; this.buf = u8.slice(); this._doc = null; }
    doc() { if (!this._doc) this._doc = JSON.parse(dec.decode(this.buf.subarray(this.off))); return this._doc; }
    set(path, raw) {
      const [s, e] = locate(this.buf, this.off, path), old = dec.decode(this.buf.subarray(s, e));
      let txt;
      if (old === "true" || old === "false") { if (!/^(true|false)$/i.test(raw)) throw new Error("use true or false"); txt = raw.toLowerCase(); }
      else if (/^-?\d+$/.test(old)) { if (!/^-?\d+$/.test(raw.trim())) throw new Error("whole number needed"); txt = BigInt(raw.trim()).toString(); }
      else { const f = Number(raw); if (!Number.isFinite(f)) throw new Error("number needed"); txt = String(f); if (!/[.eE]/.test(txt)) txt += ".0"; }
      const b = enc.encode(txt), nb = new Uint8Array(this.buf.length - (e - s) + b.length);
      nb.set(this.buf.subarray(0, s)); nb.set(b, s); nb.set(this.buf.subarray(e), s + b.length);
      new DataView(nb.buffer).setUint32(0x1c, nb.length, true);
      this.buf = nb; this._doc = null;
      JSON.parse(dec.decode(nb.subarray(this.off)));
      return { old, new: txt };
    }
  }
  function sfo(u8) {
    try {
      const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      if (dv.getUint32(0, true) !== 0x46535000) return null;
      const ks = dv.getUint32(8, true), ds = dv.getUint32(12, true), n = dv.getUint32(16, true), out = {};
      for (let i = 0; i < n; i++) {
        const o = 20 + 16 * i, ko = dv.getUint16(o, true), fmt = dv.getUint16(o + 2, true), len = dv.getUint32(o + 4, true), doff = dv.getUint32(o + 12, true);
        let ke = ks + ko; while (u8[ke]) ke++;
        const key = dec.decode(u8.subarray(ks + ko, ke)), raw = u8.subarray(ds + doff, ds + doff + len);
        out[key] = fmt === 0x0404 ? dv.getUint32(ds + doff, true)
          : fmt === 0x0204 ? dec.decode(raw).replace(/\0+$/, "")
          : [...raw].map((x) => x.toString(16).padStart(2, "0")).join("");
      }
      return out;
    } catch (e) { return null; }
  }
  function kind(u8) {
    const m = magic(u8);
    if (m === "JSAV") return "jsav";
    if (m === "ASAV") { const a = asav(u8); return a.encrypted ? "locked" : a.json ? "settings" : "plain"; }
    return "other";
  }

  return { K, MONEY, ACCOUNTS, joaat, hex8, label, name, arr, setNames: (m) => { NAMES = m; }, setCars: (m) => { CARS = m; },
    readZip, writeZip, crc32, Jsav, verify, setValue, money, planAccount, setCash, setAccount, invRaw, ammo, setAmmo, playerRecords,
    ammoTypes, missingAmmo, addAmmo, stats, looks, wearing, vehicles, vehRecord, setPlate, registerVehicle, importVehicle, canRegister, addVehicle, addableCars, cheats, unlockCheats, setCheats: (m) => { CHEATS = m; }, setTemplates: (m) => { TEMPLATES = m; for (const [id, T] of Object.entries(m)) if (T.item !== undefined && T.cfg !== undefined) {
      ITEM_MODEL[T.item >>> 0] = ITEM_MODEL[T.item >>> 0] || id; ITEM_OF_MODEL[id] = ITEM_OF_MODEL[id] || T.item >>> 0;
      if (CONFIG_OF_MODEL[id] === undefined) CONFIG_OF_MODEL[id] = T.cfg; } }, car, garages, ownedWithoutRecord, findValue, pathStr, parsePath, asav, Settings, sfo, kind, locate };
})();
if (typeof module !== "undefined") module.exports = G6;
