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
  /* ---------------- 100% completion ----------------
     A JavaScript port of Save Garage 1.36.2's checklist, meditation (activities), hoops, activities2 and fencing
     modules (NotHGM, GPL-3.0): the same rows, the same increments, the same float32 percentages and overall figure,
     and the same tracker rule (an incomplete challenge tracker whose score is a stat that moved, and equals its old
     value, follows it). Stat rows are (base, qualifier, owner); owner story000 unless named. */
  const ST_OWNER = "story000", TP = "totalprogressmade", f32 = Math.fround;
  const HH = (x) => (typeof x === "number" ? x >>> 0 : joaat(x) >>> 0);
  const pct32 = (count, total) => (total ? f32(f32(Math.min(count, total) / total) * 100) : 0);
  class StatEdit {
    constructor(js) {
      this.js = js;
      const k = js.codeIndex(K.STATS_BLOCK);
      if (k < 0) throw new Error("no stats in this save");
      const st = js.block(K.STATS_BLOCK);
      const cats = arr(st.$0x50983a95), fields = arr(st.$0x592f1d24), subs = arr(st.$0xe93457ea);
      this.where = new Map(); this.groups = {}; this.moved = new Map(); this.n = 0;
      for (const [ck, type] of Object.entries(STAT_TYPES)) {
        const c = st[ck];
        if (!c || !c.$0x450ce2f0) continue;
        const A = arr(c.$0x92f37a48), B = arr(c.$0x4d20ff5b), C = arr(c.$0x46be9d78);
        const path = ["CodeSaveBlocks", k, K.WRAP, `$${hex8(K.STATS_BLOCK)}`, ck, "$0x450ce2f0"].concat(Array.isArray(c.$0x450ce2f0) ? [] : ["$data"]);
        this.groups[ck] = { type, path, toks: null, dirty: false };
        A.forEach((a, i) => this.where.set(`${cats[a] >>> 0}:${fields[B[i]] >>> 0}:${subs[C[i]] >>> 0}`, [ck, i]));
      }
    }
    key(base, qual = 0, owner = ST_OWNER) { return `${HH(base)}:${qual ? HH(qual) : 0}:${HH(owner)}`; }
    loc(base, qual, owner) { const w = this.where.get(this.key(base, qual, owner)); if (!w) return null; const g = this.groups[w[0]]; if (!g.toks) g.toks = this.js.tokens(g.path); return [g, w[1]]; }
    has(base, qual = 0, owner = ST_OWNER) { return this.where.has(this.key(base, qual, owner)); }
    get(base, qual = 0, owner = ST_OWNER, dflt) {
      const l = this.loc(base, qual, owner);
      if (!l) { if (dflt !== undefined) return dflt; throw new Error(`stat row ${typeof base === "string" ? base : hex8(base)} is missing (layout changed?)`); }
      const t = String(l[0].toks[l[1]]).trim();
      return t === "true" ? true : t === "false" ? false : Number(t);
    }
    put(base, qual, owner, val) {
      const l = this.loc(base, qual, owner);
      if (!l) throw new Error(`stat row ${typeof base === "string" ? base : hex8(base)} is missing (layout changed?)`);
      const [g, i] = l, old = this.get(base, qual, owner);
      const tok = g.type === "bool" ? (val ? "true" : "false") : g.type === "float" ? f32(val).toFixed(6) : String(Math.round(val));
      if (String(g.toks[i]).trim() === tok) return false;
      g.toks[i] = tok; g.dirty = true; this.n++;
      const key = this.key(base, qual, owner), first = this.moved.has(key) ? this.moved.get(key)[0] : old;
      this.moved.set(key, [first, this.get(base, qual, owner)]);
      return true;
    }
    add(base, qual, owner, n) { if (n) this.put(base, qual, owner, this.get(base, qual, owner) + n); }
    commit() { for (const g of Object.values(this.groups)) if (g.dirty) { this.js.setTokens(g.path, g.toks); g.dirty = false; } }
  }
  // The 35 lines of PROGRESS / 100% Completion in screen order: key, percent qualifier, label, total, weight, counter [base, qual, owner].
  const CHECKLIST = [
    ["story", "story", "Story completion", null, 50, null],
    ["optionaltasks", "optionaltasks", "Optional tasks completed", 100, 6, ["sidetaskscompleted", 0, ST_OWNER]],
    ["gangs", "allgangs", "Gang operations cleared", 39, 3, ["ganglocationscleared", "allgangs", ST_OWNER]],
    ["bankjobs", "bankrobbery", "Bank jobs fully completed", 22, 2, [0x85209c63, "bankrobbery", ST_OWNER]],
    ["paydayloans", "paydayloanrobbery", "Payday loan jobs fully completed", 7, 2, [0x85209c63, "paydayloanrobbery", ST_OWNER]],
    ["smashngrabs", "smashngrabsrobbery", "Smash 'n' grabs fully completed", 34, 2, [0x85209c63, "smashngrabsrobbery", ST_OWNER]],
    ["stickups", "holdupsrobbery", "Stick ups fully completed", 50, 2, [0x85209c63, "holdupsrobbery", ST_OWNER]],
    ["narcotics", "solddrugs", "Narcotics fenced", 100000, 2, ["lifetimemoneyearned", "solddrugs", ST_OWNER], "$"],
    ["jewelry", "soldjewelry", "Jewelry fenced", 100000, 2, ["lifetimemoneyearned", "soldjewelry", ST_OWNER], "$"],
    ["markedbills", "soldcash", "Marked bills fenced", 250000, 2, ["lifetimemoneyearned", "soldcash", ST_OWNER], "$"],
    ["vaults", "bankvaultrobbed", "Vaults hit", 8, 2, ["robbedvaultsunique", 0, ST_OWNER]],
    ["vehiclesfenced", "soldvehicles", "Vehicles fenced", 200000, 2, ["lifetimemoneyearned", "soldvehicles", ST_OWNER], "$"],
    ["kenton", "soldkentontreasures", "Kenton sets completed", 5, 1, null],
    ["cardsets", "soldsportscards", "Collectible card sets found", 15, 1, null],
    ["waink", "wainklocations", "WAiNK locations scanned", 100, 1, null],
    ["underwater", 0x3c1ff692, "Underwater discoveries found", 33, 1, null],
    ["magazines", "booksandmagazines", "Magazines, books & comics found", 30, 1, null],
    ["meditation", "uniquemeditations", "Meditation spots completed", 15, 1, ["uniquemeditations", 0, ST_OWNER]],
    ["flamingos1", 0x66d7b9dd, "Cocaine flamingos or unique playlists", null, 1, null],
    ["flamingos2", 0x69ed6abb, "Cocaine flamingos or unique playlists", null, 1, null],
    ["styles", "styles", "Discovered styles", 70, 1, null],
    ["races", "uniqueraceswon", "Unique races won", 30, 1, ["uniqueraceswon", 0, ST_OWNER]],
    ["racechallenges", "racechallenges", "Race challenge gold medals", 10, 1, ["numgoldmedals", "racechallenges", ST_OWNER]],
    ["shootingranges", "shootingrangegoldmedals", "Shooting range gold medals", 42, 1, ["shootingrangegoldmedals", 0, ST_OWNER]],
    ["videogames", "arcadegameany", "Video games played", 4, 1, [0x40af8eca, 0, "arcadegameany"]],
    ["pool", "pool", "Pool opponents defeated", 5, 1, ["opponentsdefeated", "pool", ST_OWNER]],
    ["minigolf", "golfcoursescompleted", "Mini golf locations played", 2, 1, ["golfcoursescompleted", 0, ST_OWNER]],
    ["hoops", "basketballhoopalllocations", "Basketball hoops", 90, 1, ["hoopscored", "basketballhoopalllocations", ST_OWNER]],
    ["drones", "droneracesroutescompleted", "Drone time trials completed", 42, 1, ["droneracesroutescompleted", 0, ST_OWNER]],
    ["stunts", "totalstunts", "Stunts completed", 300, 1, ["uniquestuntscompleted", "totalstunts", ST_OWNER]],
    ["challenges", "challengescompleted", "Challenges completed", 70, 1, ["challengescompleted", 0, ST_OWNER]],
    ["bret", 0xa49f352b, "Bret's target decks", 15, 1, [0xa49f352b, "cs_bret_vogel", ST_OWNER]],
    ["vehicles", "vehiclesdiscovered", "Base model vehicles", 200, 1, ["studied", 0x2b12592f, ST_OWNER]],
    ["weapons", "weaponsdiscovered", "Standard issue weapons", 50, 1, ["studied", 0x8dc8c123, ST_OWNER]],
    ["animals", "animalsdiscovered", "Animals", 100, 1, ["studied", "animals", ST_OWNER]],
  ];
  const OPTIONAL_FACTOR = f32(0.99);
  function overallOf(se) {
    let acc = 0;
    for (const [, q, , , w] of CHECKLIST) acc = f32(acc + f32(f32(w / 100) * f32(se.get(TP, q, ST_OWNER, 0) || 0)));
    return acc;
  }
  // Incomplete challenge trackers whose score points at a moved stat row and equals its old value get the new value.
  function mirrorTrackers(js, moved) {
    const k = js.codeIndex(0x3000010d), b = k < 0 ? null : js.block(0x3000010d);
    if (!b || !Array.isArray(b.$0x0d01aa6b)) return 0;
    const base = ["CodeSaveBlocks", k, K.WRAP, "$0x3000010d", "$0x0d01aa6b"], edits = [];
    const walk = (p, path) => {
      if (!p || typeof p !== "object") return;
      if (Array.isArray(p.$0xa0f018c6)) p.$0xa0f018c6.forEach((x, i) => walk(x, path.concat("$0xa0f018c6", i)));
      const src = p.$0x371c022c;
      if (p.$0x7f35e4f5 !== undefined && src && src.$0xf489d8ba) {
        const hx = (o) => (o && o.$data ? parseInt(o.$data, 16) >>> 0 : 0);
        const key = `${hx(src.$0xf489d8ba)}:${hx(src.$0xf50c1b43)}:${hx(src.$0x24d122e8)}`, mv = moved.get(key);
        if (mv && typeof mv[0] === "number" && Number.isInteger(mv[0])) edits.push({ path: path.concat("$0x7f35e4f5"), old: mv[0], nv: mv[1] });
      }
    };
    b.$0x0d01aa6b.forEach((set, si) => (set.$0x272d68ad || []).forEach((r, ri) => { if (r.$0x5b6d61b8 !== true) walk(r.$0xb7440b46, base.concat(si, "$0x272d68ad", ri, "$0xb7440b46")); }));
    let n = 0;
    for (const e of edits) {
      if (js.text(e.path).trim() !== String(e.old)) continue;
      const [kk, s, z] = js.span(e.path); js.replaceSpan(kk, s, z, enc.encode(String(Math.round(e.nv)))); n++;
    }
    return n;
  }
  function finishEdit(js, se) {
    if (se.has(TP, 0, ST_OWNER)) se.put(TP, 0, ST_OWNER, overallOf(se));
    se.commit();
    const t = mirrorTrackers(js, se.moved);
    return { rows: se.n, trackers: t };
  }

  // Meditation spots (activities.py)
  const MED_BASE = 0xa74bee3d, MED_SPOTS = [0x2eeb9ddd, 0x4e7cb866, 0x555feac5, 0x64a7f37a, 0x67c08f86, 0x7c6a1448, 0x8335543e, 0x8c9bb4ab, 0x9132e266,
    0xa0cfdd13, 0xa3088621, 0xaaacf0cd, 0xb448a8a1, 0xba2d8fce, 0xc37fa272, 0xc7a54f5a, 0xe7db6b29, 0xea10142f];
  const CHAR_OWNER = { lucia: "charlucia", jason: "charjason" };
  function doMeditation(se, ch) {
    const fresh = MED_SPOTS.filter((h) => !se.get(MED_BASE, h));
    if (!fresh.length) return 0;
    fresh.forEach((h) => se.put(MED_BASE, h, ST_OWNER, true));
    const n = fresh.length, u = se.get("uniquemeditations") + n;
    se.put("uniquemeditations", 0, ST_OWNER, u);
    se.add("totalmeditations", 0, ST_OWNER, n);
    se.add("totalmeditations", 0, CHAR_OWNER[ch], n);
    se.put(TP, "uniquemeditations", ST_OWNER, pct32(u, 15));
    return n;
  }
  // Basketball hoops (hoops.py). County of each hoop from public hoop maps, as Save Garage has it.
  const HOOP_COUNTY = {};
  [["basketballhoopsvicedalecounty", [0, 3, 8, 10, 14, 15, 16, 17, 18, 19, 20, 23, 25, 26, 27, 28, 29, 32, 34, 36, 42, 52, 54, 55, 57, 58, 59, 62, 63, 64, 67, 69, 71, 72, 73, 74, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 94, 98]],
   ["basketballhoopsmarianacounty", [1, 5, 6, 9, 11, 13, 33, 35, 37, 40, 41, 43, 44, 47, 48, 60, 95, 96]],
   ["basketballhoopskellycounty", [4, 7, 22, 31, 45, 50, 53, 68, 75, 77, 90, 91, 92, 93]],
   ["basketballhoopsleonardcounty", [12, 21, 30, 38, 46, 49, 51, 56, 61, 66, 70, 76, 78, 99]],
   ["basketballhoopslummoxcounty", [2, 24, 39, 65, 97]]].forEach(([q, ns]) => ns.forEach((n) => { HOOP_COUNTY[n] = q; }));
  function doHoops(se, js) {
    const ALL = "basketballhoopalllocations", nums = Array.from({ length: 100 }, (_, i) => i);
    const fresh = {};
    for (const kind of ["hoopfound", "hoopscored"]) {
      fresh[kind] = nums.filter((n) => !se.get(kind, `basketballhoop${n}`, ST_OWNER, false));
      fresh[kind].forEach((n) => se.put(kind, `basketballhoop${n}`, ST_OWNER, true));
      if (!fresh[kind].length) continue;
      se.add(kind, ALL, ST_OWNER, fresh[kind].length);
      const by = {}; fresh[kind].forEach((n) => { by[HOOP_COUNTY[n]] = (by[HOOP_COUNTY[n]] || 0) + 1; });
      for (const [q, add] of Object.entries(by)) se.add(kind, q, ST_OWNER, add);
    }
    if (fresh.hoopscored.length) se.put(TP, ALL, ST_OWNER, pct32(se.get("hoopscored", ALL), 90));
    // UniqueCollectibles (section e4fcc5fa): a newly scored hoop's entry (0, 0) becomes (1, 5), as the game wrote it.
    const k = js.codeIndex(0xe4fcc5fa), T = k < 0 ? null : (js.block(0xe4fcc5fa) || {}).$0xbc515b02;
    if (T && fresh.hoopscored.length) {
      const P = ["CodeSaveBlocks", k, K.WRAP, "$0xe4fcc5fa", "$0xbc515b02"];
      const keys = js.tokens(P.concat("$0x2c99b768", "$data")).map((x) => Number(x) >>> 0), ts = js.tokens(P.concat("$0xa7cc5745", "$data")), fl = js.tokens(P.concat("$0xcab27d5f", "$data"));
      let ch = false;
      for (const n of fresh.hoopscored) { const i = keys.indexOf(joaat(`basketballhoop${n}`) >>> 0); if (i >= 0 && Number(ts[i]) === 0 && Number(fl[i]) === 0) { ts[i] = "1"; fl[i] = "5"; ch = true; } }
      if (ch) { js.setTokens(P.concat("$0xa7cc5745", "$data"), ts); js.setTokens(P.concat("$0xcab27d5f", "$data"), fl); }
    }
    return fresh.hoopscored.length;
  }
  // Activities (activities2.py), 'full' level.
  const ARCADE_GAMES = ["arcadegamesurvivor", "arcadegametenebrae", "arcadegamebangforyourbuck", "arcadegametimejackersrewind"];
  const RACE_IDS = [0x063f3aef, 0x138ed13e, 0x1545ad16, 0x1759b54c, 0x1cd960c4, 0x2c40df1a, 0x2df90ee6, 0x35dfe3cc, 0x3998e6ec, 0x39ef7a77, 0x3a97b294, 0x3bc1fa0e,
    0x3cb1207f, 0x40500734, 0x45ed32eb, 0x4849131c, 0x520f3da1, 0x62fc6d09, 0x7a88f79b, 0x8a528867, 0x933828f9, 0x959544ac, 0x968b33a9, 0xa9710164, 0xaad55c3d,
    0xb9dffa52, 0xba1e9b50, 0xbc6ebba5, 0xbf54853b, 0xc84cb7ac, 0xc85c8052, 0xcd8a21a6, 0xd88ca927, 0xdc4de70d, 0xe2b74c00, 0xe9bf7da0, 0xecd5c9f9, 0xf2f6f630,
    0xf600aec8, 0xfc237a04, 0xff7f818a];
  const RACE_GROUPS = [["vcgroup", 9], ["thrillbillymudclubgroup", 8], ["gellhornracewaygroup", 11], ["hamletboonespeedwaygroup", 2], ["ambrosiagroup", 2], ["lcgroup", 8]];
  const RACE_CHALLENGES = [0x5f1c728d, 0x751cc590, 0x83bc934e, 0x9caae678, 0xf1ce4060, "gellhornracewaydragstrip", "mountkalagadownhillmtb", "hamletbackyardbmx", 0x5d16f293, "mudclubairtime", "mudclubhillclimb", "mudclubswamprun", "mudclubdragstrip"];
  const TIERS = ["beginner", "intermediate", "advanced", "master"];
  const SR_RANGES = [["griffin", "3point", TIERS.slice(0, 3)], ["griffin", "hook", TIERS.slice(0, 3)], ["griffin", "loop", TIERS.slice(0, 3)], ["griffin", "compound", TIERS.slice(1)],
    ["griffin", "maze", TIERS.slice(1)], ["griffin", "villa", TIERS.slice(1)], ["rodgers", "alien", TIERS], ["rodgers", "copsandrobbers", TIERS], ["rodgers", "hunting", TIERS],
    ["rodgers", "market", TIERS], ["rodgers", "saloon", TIERS], ["rodgers", "undead", TIERS]];
  const SR_COURSES = SR_RANGES.flatMap(([v, r, ts]) => ts.map((t) => [v, `${v}${r}range`, t]));
  const POOL_VENUES = ["pooldelights", "poolkowaachobee", "poolrustyanchor", "poolskeetersbar", "poolthethirstywolf", "poolzoticos", 0x02ee1e5a];
  const DRONE_VENUES = ["ambrosia", "balsero", "buckskinswamp", "capri", "daltonisland", "downtown", "draperisland", "hamlet", "millport", "moreausawmill", "portgellhorn", "vicebeach", "waningsands", "watsonbay"];
  const ACT = { videogames: [[0x40af8eca, 0, "arcadegameany"], "arcadegameany", 4], races: [["uniqueraceswon", 0, ST_OWNER], "uniqueraceswon", 30],
    racechallenges: [["numgoldmedals", "racechallenges", ST_OWNER], "racechallenges", 10], shootingranges: [["shootingrangegoldmedals", 0, ST_OWNER], "shootingrangegoldmedals", 42],
    pool: [["opponentsdefeated", "pool", ST_OWNER], "pool", 5], minigolf: [["golfcoursescompleted", 0, ST_OWNER], "golfcoursescompleted", 2],
    drones: [["droneracesroutescompleted", 0, ST_OWNER], "droneracesroutescompleted", 42], bret: [[0xa49f352b, "cs_bret_vogel", ST_OWNER], 0xa49f352b, 15] };
  function actCounter(se, key, n) { const [[b, q, o], pq, total] = ACT[key]; se.add(b, q, o, n); se.put(TP, pq, ST_OWNER, pct32(se.get(b, q, o), total)); return n; }
  function medalCounts(medals) {
    const out = new Map(), bump = (k, v) => out.set(k, (out.get(k) || 0) + v);
    for (const [venue, rng, tier] of SR_COURSES) {
      const m = medals.get(`${rng}|${tier}`);
      for (const [base, need] of [["shootingrangebronzemedals", 1], ["shootingrangesilvermedals", 2], ["shootingrangegoldmedals", 3]])
        for (const k of [[base, 0, rng], [base, tier, venue], [base, 0, venue], [base, 0, ST_OWNER]]) bump(JSON.stringify(k), m >= need ? 1 : 0);
      for (const k of [["shootingrangetotalmedals", 0, rng], ["shootingrangetotalmedals", tier, venue], ["shootingrangetotalmedals", 0, venue], ["shootingrangetotalmedals", 0, ST_OWNER]]) bump(JSON.stringify(k), Math.min(m, 3));
    }
    return out;
  }
  const ACT_DO = {
    videogames(se) { let n = 0; for (const g of ARCADE_GAMES) if (!se.get("started", 0, g)) { se.put("started", 0, g, true); n++; } if (n) se.put("started", 0, "arcadegameany", true); return actCounter(se, "videogames", n); },
    races(se) {
      let n = 0;
      for (const r of RACE_IDS) if (!se.get("raceswon", r)) { n++; se.put("raceswon", r, ST_OWNER, 1); se.add("racesplayed", r, ST_OWNER, 1); }
      for (const [g, size] of RACE_GROUPS) {
        const k = size - se.get("uniqueraceswon", g); if (k <= 0) continue;
        se.put("uniqueraceswon", g, ST_OWNER, size);
        if (se.get("uniqueracesplayed", g) < size) se.put("uniqueracesplayed", g, ST_OWNER, size);
        for (const base of ["raceswon", "racesplayed", "racescompleted", "firstplacereached"]) se.add(base, g, ST_OWNER, k);
      }
      return actCounter(se, "races", n);
    },
    racechallenges(se) { let n = 0; for (const c of RACE_CHALLENGES) if (se.get("highestmedal", c) < 3) { n++; se.put("highestmedal", c, ST_OWNER, 3); } return actCounter(se, "racechallenges", n); },
    shootingranges(se) {
      const before = new Map(), after = new Map();
      for (const [, rng, tier] of SR_COURSES) {
        const m = se.get("highestmedal", tier, rng); before.set(`${rng}|${tier}`, m); after.set(`${rng}|${tier}`, Math.max(m, 3));
        if (m < 3) se.put("highestmedal", tier, rng, 3);
        if (!se.get("unlocked", tier, rng)) se.put("unlocked", tier, rng, true);
        if (se.get("timescompleted", tier, rng) < 1) se.put("timescompleted", tier, rng, 1);
      }
      const r0 = medalCounts(before), r1 = medalCounts(after), goldKey = JSON.stringify(["shootingrangegoldmedals", 0, ST_OWNER]);
      const goldNew = r1.get(goldKey) - r0.get(goldKey);
      for (const [k, v] of r1) if (k !== goldKey) { const [b, q, o] = JSON.parse(k); se.add(b, q, o, v - r0.get(k)); }
      const nCourses = {};
      for (const [venue, rng] of SR_COURSES) { nCourses[rng] = (nCourses[rng] || 0) + 1; nCourses[venue] = (nCourses[venue] || 0) + 1; }
      for (const [owner, n] of Object.entries(nCourses)) {
        if (!se.get("unlocked", 0, owner)) se.put("unlocked", 0, owner, true);
        for (const base of ["challengesunlocked", "uniquechallengescompleted"]) if (se.get(base, 0, owner) < n) se.put(base, 0, owner, n);
      }
      for (const venue of ["griffin", "rodgers"]) { const n = SR_RANGES.filter((r) => r[0] === venue).length; if (se.get("shootingrangecoursesunlocked", 0, venue) < n) se.put("shootingrangecoursesunlocked", 0, venue, n); }
      for (const [base, n] of [["shootingrangelocationsunlocked", 2], ["shootingrangecoursesunlocked", SR_RANGES.length], ["shootingrangechallengesunlocked", nCourses.griffin + nCourses.rodgers]])
        if (se.get(base) < n) se.put(base, 0, ST_OWNER, n);
      return actCounter(se, "shootingranges", goldNew);
    },
    pool(se) { let n = 0; for (const v of POOL_VENUES) if (!se.get(0x68ea5b9f, v)) { n++; se.put(0x68ea5b9f, v, ST_OWNER, true); se.add("gameswon", v, ST_OWNER, 1); } se.add("gameswon", "pool", ST_OWNER, n); se.add("gamesstarted", "pool", ST_OWNER, n); return actCounter(se, "pool", n); },
    minigolf(se) { let n = 0; for (const o of ["frontieradventuregolf", "kinggatoradventuregolf"]) if (!se.get("coursecompleted", 0, o)) { n++; se.put("coursecompleted", 0, o, true); se.add("gamescompleted", "holes18", o, 1); } se.add("gamescompleted", "holes18", ST_OWNER, n); se.add("gamesstarted", "holes18", ST_OWNER, n); return actCounter(se, "minigolf", n); },
    drones(se) {
      let routes = 0, found = 0;
      for (const v of DRONE_VENUES) {
        if (!se.get("found", 0, v)) { found++; se.put("found", 0, v, true); }
        let k = 0;
        for (const r of ["routea", "routeb", "routec"]) { if (!se.get("completionstate", r, v)) { k++; se.put("completionstate", r, v, 1); } if (se.get("attempts", r, v) < 1) se.put("attempts", r, v, 1); }
        se.add("routescompleted", 0, v, k); routes += k;
      }
      se.add("droneracesfound", 0, ST_OWNER, found);
      return actCounter(se, "drones", routes);
    },
    bret(se) { const cur = se.get(0xa49f352b, "cs_bret_vogel"), story = se.get(0xa49f352b), n = Math.max(0, 15 - cur); actCounter(se, "bret", n); if (story === cur) se.add(0xa49f352b, 0, ST_OWNER, n); return n; },
  };
  // Fencing (fencing.py): one sale per line worth exactly what is missing, recorded the way the game records a drop-off.
  const FENCE_LINES = { narcotics: ["solddrugs", 100000], jewelry: ["soldjewelry", 100000], markedbills: ["soldcash", 250000], vehiclesfenced: ["soldvehicles", 200000] };
  const FENCE_BUYERS = { narcotics: ["tyrone", "yasmani", "dunk", "brian", "donnie"], jewelry: ["yasmani", "dunk", "brian", "donnie"], markedbills: ["yasmani", "tyrone", "brian", "donnie"], vehiclesfenced: ["randy", "moses"] };
  function doFence(se, key, ch) {
    const [q, total] = FENCE_LINES[key], LME = "lifetimemoneyearned", cur = se.get(LME, q);
    if (cur >= total) return 0;
    const d = total - cur, owner = CHAR_OWNER[ch];
    const fence = FENCE_BUYERS[key].filter((f) => se.has(LME, q, f)).sort((a, b) => se.get(LME, q, b, 0) - se.get(LME, q, a, 0))[0];
    for (const own of [ST_OWNER, owner, fence]) { se.add(LME, q, own, d); se.add(LME, "soldfence", own, d); }
    for (const own of [ST_OWNER, owner]) { se.add(LME, 0, own, d); se.add(LME, "buckme", own, d); }
    if (key === "vehiclesfenced") { se.add("fenced", "vehicle", ST_OWNER, 1); se.add("fenced", "vehicle", fence, 1); }
    se.put(TP, q, ST_OWNER, pct32(se.get(LME, q), total));
    return d;
  }
  // Robberies (robberies.py): Discovery FlagState bits per location and the fully-hit counters.
  const ROB_LOCS = [["f11a988d","fleeca",1],["7766a407","fleeca",0],["2b180578","fleeca",0],["6f955edd","fleeca",1],["0c2f516b","fleeca",1],["22c7ce5a","fleeca",0],["b23735cd","fleeca",1],["1566072a","fleeca",1],["7e8e1a62","lombank",1],["c55cca6c","lombank",1],["1dcac6d7","lombank",0],["4e0ef11d","lombank",1],["e9f95df9","lombank",1],["9daaa2f6","lombank",0],["a1eac464","shorefront",0],["07b6e194","shorefront",0],["03aa7058","shorefront",1],["e5ca5fc6","shorefront",0],["2b79e9b6","shorefront",0],["ed362a35","shorefront",0],["a973392d","otherbank",1],["9b0e2588","otherbank",1],["b0246bc1","payday",0],["d5b94534","payday",0],["edde6d45","payday",0],["bf67d280","payday",0],["0f8eecb0","payday",0],["f81da5ed","payday",0],["c3119f9e","payday",0],["becb39d8","jewelry",0],["58cf004b","jewelry",0],["0179139d","jewelry",0],["ffb6d4a4","jewelry",0],["89602855","jewelry",0],["47cc4c94","jewelry",0],["cbac4a98","jewelry",0],["b349f375","jewelry",0],["16ac21b3","jewelry",0],["32ebec61","jewelry",0],["66a032cd","jewelry",0],["caa6518e","jewelry",0],["bc9492c2","jewelry",0],["6a9ef610","jewelry",0],["f9dbbf07","jewelry",0],["428c8127","jewelry",0],["827f773c","jewelry",0],["df2db5c7","jewelry",0],["a392952e","jewelry",0],["f96c2437","jewelry",0],["623f0093","pawn",0],["b57115fe","pawn",0],["76ec4459","pawn",0],["37e744ca","pawn",0],["2d638f9a","pawn",0],["e5454bee","pawn",0],["d28cd5fa","pawn",0],["b2660dd9","pawn",0],["21d99007","pawn",0],["e88ce2b2","pawn",0],["77f44c32","pawn",0],["3f25767f","pawn",0],["20d8b5db","pawn",0],["ffe1c6ce","pawn",0],["4d08abbc","pawn",0],["59124834","convenience",0],["e60a0b3d","convenience",0],["0bab32ce","convenience",0],["45bb24f9","convenience",0],["31211e9a","convenience",0],["aee411c4","convenience",0],["02ac6134","convenience",0],["6b1d9c99","convenience",0],["ffb926cb","convenience",0],["cb1a5297","convenience",0],["b250c982","convenience",0],["2b95adf0","convenience",0],["faec63b5","convenience",0],["779f8d42","convenience",0],["b1b87b00","convenience",0],["f2f92fff","convenience",0],["d62ec2ce","convenience",0],["22a6e5a1","convenience",0],["d146b65b","convenience",0],["d8e7cb0b","convenience",0],["69fddb54","convenience",0],["90c3765c","convenience",0],["9adfda57","convenience",0],["975d27c5","convenience",0],["d55baccd","convenience",0],["4ce53748","convenience",0],["c79987f5","convenience",0],["63149819","convenience",0],["4647837b","convenience",0],["9b4c698d","convenience",0],["6f2e2636","convenience",0],["5ff9fcd3","convenience",0],["9d630954","convenience",0],["7f6f79ad","convenience",0],["440c291e","convenience",0],["4b7f9792","convenience",0],["a8f78a48","convenience",0],["59e19801","convenience",0],["c7abe44a","convenience",0],["deaf37ba","convenience",0],["79eca914","convenience",0],["d9e40fe7","convenience",0],["590f5f17","convenience",0],["aa369fcc","convenience",0],["b4138891","convenience",0],["2e364eaa","convenience",0],["863e76c7","convenience",0],["ef5c3bd1","convenience",0],["73d254b9","convenience",0],["aa24df40","convenience",0],["76e8aa7a","convenience",0],["65689e79","convenience",0],["59e0db98","convenience",0],["f3c726b7","convenience",0],["7563e914","convenience",0],["cf3fa435","convenience",0],["1bbcb6f3","convenience",0],["ba991f38","convenience",0],["1d4eb308","convenience",0],["b36c8845","convenience",0],["16942e4a","convenience",0],["d1c33c01","convenience",0],["242b298c","convenience",0],["83fed7a1","convenience",0],["8c147a96","convenience",0],["d6034104","convenience",0],["5dbc7382","convenience",0],["ec919f83","convenience",0],["dfb782a4","convenience",0],["16703b0b","convenience",0],["cbcf59dd","convenience",0],["ed282625","convenience",0],["e84c867e","liquor",0],["c36b9e22","liquor",0],["ada38d42","liquor",0],["66766cdb","liquor",0],["7927fc97","liquor",0],["7ce0aade","liquor",0],["03040242","liquor",0],["74b5f13b","liquor",0],["a6bc8c2f","liquor",0],["d51cefaa","liquor",0],["6f11c9d9","liquor",0],["75489175","liquor",0],["d8d1e843","liquor",0]];
  const ROB_TYPES = { fleeca: ["fleecabanklocations", "bankrobbery"], lombank: ["lombankbankrobberylocations", "bankrobbery"], shorefront: ["shorefrontbankrobberylocations", "bankrobbery"],
    otherbank: ["otherbankrobberylocations", "bankrobbery"], payday: ["paydayloanrobberylocations", "paydayloanrobbery"], jewelry: ["jewelrystorerobberylocations", "smashngrabsrobbery"],
    pawn: ["pawnstorerobberylocations", "smashngrabsrobbery"], convenience: ["conveniencestorerobberylocations", "holdupsrobbery"], liquor: ["liquorstorerobberylocations", "holdupsrobbery"] };
  const ROB_LINES = { bankjobs: [22, "bankrobbery", "bankrobbery", ["fleeca", "lombank", "shorefront", "otherbank"]], paydayloans: [7, "paydayloanrobbery", "paydayloanrobbery", ["payday"]],
    smashngrabs: [34, "smashngrabsrobbery", "smashngrabsrobbery", ["jewelry", "pawn"]], stickups: [50, "holdupsrobbery", "holdupsrobbery", ["convenience"]], vaults: [8, null, "bankvaultrobbed", []] };
  const FULLYHIT = 0x85209c63, R_HIT = 0x80000, R_FULL = 0x80, R_VAULT = 0x800;
  function doRobberies(se, js, lines) {
    const k = js.codeIndex(0x940e954d), D = k < 0 ? null : js.block(0x940e954d);
    if (!D || !Array.isArray(D.$0xe7c7e525)) throw new Error("no robbery records (Discovery FlagState) in this save");
    const P = ["CodeSaveBlocks", k, K.WRAP, "$0x940e954d", "$0xe7c7e525"], idx = new Map();
    D.$0xe7c7e525.forEach((e, i) => idx.set(parseInt(e.$0xacec22be.$data, 16) >>> 0, [i, Number(e.$0x56df0684)]));
    const types = new Set(); lines.forEach((l) => ROB_LINES[l][3].forEach((t) => types.add(t)));
    const want = new Map();
    for (const [h, typ, large] of ROB_LOCS) {
      const id = parseInt(h, 16) >>> 0;
      if (types.has(typ)) want.set(id, (want.get(id) || 0) | R_HIT | R_FULL);
      if (lines.includes("vaults") && large && ROB_TYPES[typ][1] === "bankrobbery") want.set(id, (want.get(id) || 0) | R_HIT | R_VAULT);
    }
    let newHit = 0; const newFull = {}, newVault = {}, appends = [], sets = [];
    for (const [h, typ] of ROB_LOCS) {
      const id = parseInt(h, 16) >>> 0; if (!want.has(id)) continue;
      const old = idx.get(id), cur = old ? old[1] : 0, nv = (cur | want.get(id)) >>> 0;
      if (old && nv === cur) continue;
      if (!(cur & R_HIT)) newHit++;
      if (nv & R_FULL && !(cur & R_FULL)) newFull[typ] = (newFull[typ] || 0) + 1;
      if (nv & R_VAULT && !(cur & R_VAULT)) newVault[typ] = (newVault[typ] || 0) + 1;
      if (old) sets.push([old[0], nv]); else appends.push(`{"$0xacec22be":{"$data":"0x${h}"},"$0x56df0684":${nv}}`);
    }
    for (const [i, nv] of sets) { const [kk, s, z] = js.span(P.concat(i, "$0x56df0684")); js.replaceSpan(kk, s, z, enc.encode(String(nv))); }
    for (const a of appends) appendToList(js, P, a);
    if (newHit) se.add(FULLYHIT, 0, ST_OWNER, newHit);
    const lineN = {};
    for (const [typ, n] of Object.entries(newFull)) { const [q, lq] = ROB_TYPES[typ]; se.add(FULLYHIT, q, ST_OWNER, n); lineN[lq] = (lineN[lq] || 0) + n; }
    for (const [lq, n] of Object.entries(lineN)) se.add(FULLYHIT, lq, ST_OWNER, n);
    const vt = Object.values(newVault).reduce((a, b) => a + b, 0);
    for (const [typ, n] of Object.entries(newVault)) { se.add("robbedvaultsunique", ROB_TYPES[typ][0], ST_OWNER, n); se.add("robbedvaults", ROB_TYPES[typ][0], ST_OWNER, n); }
    if (vt) { se.add("robbedvaultsunique", 0, ST_OWNER, vt); se.add("robbedvaults", 0, ST_OWNER, vt); }
    for (const [total, lq, pq] of Object.values(ROB_LINES)) se.put(TP, pq, ST_OWNER, pct32(lq ? se.get(FULLYHIT, lq) : se.get("robbedvaultsunique"), total));
    return sets.length + appends.length;
  }
  // Menu challenges (challenges.py): the 8 categories x 10; isComplete true, empty parameter, counters per set and total.
  const CH_CATS = [0xf5d004cf, 0x073d2400, 0x8d42de3f, 0xb246908b, 0x10ee1f26, 0xc7cd04f0, 0xafab26e8, 0xfa3d2fd7];
  function doChallenges(se, js) {
    const k = js.codeIndex(0x3000010d), b = k < 0 ? null : js.block(0x3000010d);
    if (!b || !Array.isArray(b.$0x0d01aa6b)) throw new Error("no challenges in this save");
    const base = ["CodeSaveBlocks", k, K.WRAP, "$0x3000010d", "$0x0d01aa6b"], todo = [];
    b.$0x0d01aa6b.forEach((set, si) => { const sid = parseInt(set.$0xe3232852.$data, 16) >>> 0; if (!CH_CATS.includes(sid)) return;
      (set.$0x272d68ad || []).forEach((r, ri) => { if (r.$0x5b6d61b8 !== true) todo.push([si, ri, sid]); }); });
    if (!todo.length) return 0;
    for (const [si, ri] of todo.slice().reverse()) {
      const p = base.concat(si, "$0x272d68ad", ri);
      let [kk, s, z] = js.span(p.concat("$0xb7440b46")); js.replaceSpan(kk, s, z, enc.encode('{"$type":"0x209f39e2"}'));
      [kk, s, z] = js.span(p.concat("$0x5b6d61b8")); js.replaceSpan(kk, s, z, enc.encode("true"));
    }
    const per = {}; todo.forEach(([, , sid]) => { per[sid] = (per[sid] || 0) + 1; });
    for (const [sid, n] of Object.entries(per)) se.add("challengescompleted", Number(sid), ST_OWNER, n);
    se.add("challengescompleted", 0, ST_OWNER, todo.length);
    se.put(TP, "challengescompleted", ST_OWNER, pct32(se.get("challengescompleted"), 70));
    return todo.length;
  }
  // Compendium (compendium.py, vehicles_compendium.py): section dbf71c51 DiscoverableMemoryData, type 1 animals, 3 vehicles, 5 weapons.
  const COMP_ANIMALS = ["0032ec29","005c83f5","00b907d4","00d46bcb","0266fdf6","04f5c87c","0724cbb5","07cc8fb1","07cea999","0ab89353","0b50cead","0b5affda","10ec6eed","151d06a0","1532cfac","1543a59f","15e797b3","165901f7","19156725","1bb6d54c","1c9b6a91","1d0911a5","1dfc64a1","1f5018c9","21d94d34","23703141","246aeef1","250b3f7a","251bb470","26e9ec5b","27d25e3a","29b9dfd5","2ad85b94","2b8cb794","2cc8014b","2d7f701d","2deb48ec","2e21307c","2e92cfed","31043138","3161f5be","333ad4e7","33bcc265","34ac23da","355331fa","35837f52","3583dd57","3627b478","367d1200","37b83a0a","3a230028","3a399858","3aa89429","3c0a41cc","3c1dae67","3f3adef9","404c5502","413e3af9","420acb0e","444188b1","44f307a3","45635700","462e72d1","46c560e0","46f4d7cf","4a86d088","4ac7e236","4ad63e19","4b6e5b0d","4e4be138","4ec70a32","4f2851c2","4f586774","50e64db9","51a7ec17","540498dd","5587611d","5596ec3d","56aaa2a6","574144c5","5822a301","5974ddb3","5a1374b0","5b723672","5bacfb3d","5bf9f6cf","5ea27276","5f35f70b","615b0213","61747f94","62ac7c3d","62c90b38","6540c48f","65d7cc8d","66deba3e","6949e56c","6b0d5e1b","6c94f124","6d1ffbe3","6d96dc11","6db22e99","6e8f7845","70032674","70a85a94","70d0e1ad","71165689","71d3bbd3","73fc7c74","777b2590","78c24538","7a8b913f","7c7681e7","7e11fcbc","7eaa62c0","81b93766","82536152","835084a5","83d91ead","83fdec2b","8431ef2c","8491d7e5","857c0438","85e2c0e2","86e79b81","87c6b9bb","88af0c2e","8951565d","8a1f42bf","8b81e831","8d4ec948","8daa9fe7","8e62cb7b","8ed6592c","8f654394","90823389","9107c3c0","940b96f3","951a7ccf","9ad2d0c6","9b2f2869","9c02e9f5","9c1fd4cc","9c7fc79a","9cdf771f","9cffb50a","9d60cdcb","9f93fe80","9fa41c79","a05d2912","a21653a7","a241d267","a25587d6","a32f6045","a4f1cff2","a6ed44da","a7efba2b","a986d6ec","a99ef737","aabfb011","ac3d0087","b07a757b","b0cd019e","b3667cdd","b38b403f","b3d54f69","b53ba1cf","b739ba37","b78afa00","b79b226b","b862bacb","ba294a22","baed459c","bcb3feb3","bd605cc5","bdca9b8c","c038cabb","c0705a06","c1717516","c3eab4fd","c412574d","c491966e","c4e9b61a","c58fba09","c6195bdf","c67a7afc","c76702d8","c8120fbc","c8b62bda","c9216f81","ca90372f","cabe972f","caca9025","cb49e3be","cb57b1a2","cb9e409a","cc618a71","cd829785","cda001f1","cde64dea","cee70e5d","cf5fb808","d00869fd","d0b25953","d168511d","d191726a","d2281996","d2bb603f","d44d8182","d54dbad6","d64bc5c6","d70829b9","daa2f025","dbc7d34d","de6b234d","df411a45","df47f33b","e054f679","e084c821","e409b818","e41ea0bc","e4dc33ca","e5764c5d","e799f1ce","e7b0e759","e8227060","e8b31a63","e992ee83","e9d5a97a","eb64c942","eca84d50","ee9f2447","eeb34a87","ef2c47e1","f0c86a2b","f2913183","f314ad72","f3a27289","f50c5205","f714ec29","f744c689","f9630b59","fbafeb0d","fd3719c8","fdc10b19","fed1b338"];
  const COMP_WEAPONS = [["2c65966e",1],["c487db86",1],["2d4b3165",1],["8af6ecb7",1],["9c1bf672",1],["65761b58",1],["64572c77",1],["599a84fe",1],["818f19bc",1],["d6587a06",1],["a0bb0fa6",1],["d7979f08",1],["71500633",1],["9b775a81",1],["f2abae5d",1],["0cb1ac53",1],["5dd5e66d",2],["01b42dd9",2],["d20c3144",2],["298d4e30",2],["b371b958",2],["d1882243",2],["f2fb85f4",2],["9a605b86",2],["7115d13a",2],["1fef3cbd",2],["5ddf8e20",0],["29e48687",2],["a856495a",0],["dfd9e0ba",2],["6b992eee",2],["ec26da4a",0],["bb98e9a9",0],["8d6185fc",0],["e9578d10",2],["25dcbacc",2],["a0f6d6a7",2],["29eb8ae0",2],["362c337e",2],["5875b5dc",2],["63701876",2],["9fcad864",2],["b0942fb7",2],["40c2bfb8",2],["a96d4140",2],["796a1f2a",2],["63900e61",2],["a4c51aae",2],["6ee185ac",2],["dd26fa33",2],["f238661c",2],["73c0e6bd",2],["3a7f4de1",2],["f6a49c8c",2],["2e40179c",2],["218cbd7d",2],["78f78bad",2],["42a2194a",2],["9b877501",2],["edda1bf8",2],["5ea6e528",2],["817f229b",2],["241c85a2",2],["3b209582",2],["13a8dc79",2],["3db03763",2],["2f824957",2],["e685e32f",2],["77080f3e",2],["cf339c0d",2],["acbf3e81",2],["5694b416",2],["25eae03c",2],["82ace2d4",2],["c24e18bf",2],["4969611c",0],["f59f9d17",0]]; // [hash, 0 counts nowhere | 1 weapons | 2 weapons + standard issue]; only kinds seen in real saves
  const COMP_PAGES = [["Coupes","ee17db65",["akane","arcturus","blista2","cypher","drafter","elegy","fr36","futo","hustler","lasso","paragon","penumbra","penumbraff","ruiner","schutzen","vectre","windsor2","zion2"]],["SUVs","97f2e8d3",["aleutian","allander","astron","baller2","baller8","cavalcade3","crawler","dorado","dubsta","granger","granger3600lx","gresleyxt","hellion","jubilee","kamacho","landstalker2","mesa","montagne","montagnexl","reblagts","riataclassic","toros","xls"]],["Pickups","c82e2dbe",["bison","bison1800","bison3800","bison900","bobcatxl","caracara4x4","contender","montagnepu","rancher","rebel","reclaimer","reclaimerclassic","riata","sandking_4dr","sandkingxt","walton","yosemite1500"]],["Sports","9ef3195e",["banshee","carbonizzare","comet7","cometretro","coquette","coquette4","growler","mambagt","neon","schafter3","sentinelclassic2","sultan","wymankitcar"]],["Supercars","37a38f02",["cheetah2","emerus","furia","infernus2","italirsx","tempesta","thrax","vitello","zorrusso"]],["Vans","5f3ef66d",["boxville","burrito","journey","minivan","moocher","rumpo","shifter","shuttle","speedo","spritz","trotter","vivanite","youga2","yougaxl"]],["Utility","7fe14bbb",["airtug","caddy","caddy2","forklift","golfcarthotrod","ripley","taco","telehandler","towtruck"]],["Muscle Cars","797cf81e",["buccaneer","chino","coquette2","declasse500","devanity","deviant","dominator","dominator7","dominator9","dominatorclassic","ganado","gauntlet4","gauntlet5","hermes","manana","phoenix","picador","slamvan","stallion","stanier55","transgressor","tulip","tulip2","vamos","vigero3","yosemite"]],["Sedans","b34a29b2",["animus","asterope2","bogan","buffalo","buffalo6","chavosxs","emperor","feroci","greta","grouse","impaler5","impaler6","intruder","jugular","lowline","meritlx","parkland","pmp700","primo","raiden","schafters","stanier","stanierg2","sugoi","sungrazer","tailgater2","vstr","willard","woodland"]],["Bikes","8e0937f5",["alvinov1","aphid","avarus","blazer4","bmx","carbonrs","cliffhanger","cruiser","crusher","double","eboost","enduro","erode","esskey","fcr","lectro","lombike","manchez","mobilityscooter","nightblade2","nimbe","ragno","sanchez","scorcher","sfb1000","sovereign107","tribike","verus","zombieb"]],["Watercraft","1022c6ab",["airgator","azure","blade500","bombora","calder","clarion","cretacean","dibnah","dinghy","flatdeck","fortune","hemming","kayak","lurepredator","marquis","nepa","pontoon","rhode","seaenchantress","seashark","sedna","shasa","skivvy","speeder700gt","squalo","tao","torlan","yakuruna"]],["Aircraft","436bbda1",["216cstreamer","crake","dodo","duster","duster2","jet","jet2","mallard","mammatus","maverick","nimbus","seasparrow","shamal","supervolito","swift","volatus"]]];
  const COMP_GAMENAME = {"airgator":"airboat","bombora":"s23","willard":"transient","digger":"excavator","mobilityscooter":"mobility","lurepredator":"l35p","seashark":"hydroblast","seaenchantress":"seaenchantr","dominatorbuggy":"dominatorbu","supervolito":"svolito"}, COMP_HELD = ["216cstreamer","calder","swift","deviant","riataclassic","transgressor","wymankitcar","stanier55"];
  function compAppend(js, type, hashes, flag) {
    const k = js.codeIndex(0xdbf71c51), b = k < 0 ? null : js.block(0xdbf71c51);
    if (!b || !Array.isArray(b.$0x1b02caf4)) throw new Error("no compendium in this save");
    const i = b.$0x1b02caf4.findIndex((e) => e.$0x53786a88 === type);
    if (i < 0) throw new Error("compendium type missing");
    const P = ["CodeSaveBlocks", k, K.WRAP, "$0xdbf71c51", "$0x1b02caf4", i];
    for (const [key, vals] of [["$0x872289a1", hashes.map((h) => String(h >>> 0))], ["$0x4b621302", hashes.map(() => String(flag))]]) {
      const e = b.$0x1b02caf4[i][key];
      if (e && Array.isArray(e.$data)) { const t = js.tokens(P.concat(key, "$data")); js.setTokens(P.concat(key, "$data"), t.concat(vals)); }
      else { const [kk, s, z] = js.span(P.concat(key)); js.replaceSpan(kk, s, z, enc.encode(`{"$content":"int_array","$data":[${vals.join(",")}]}`)); }
    }
  }
  function compListed(js, type) {
    const b = js.block(0xdbf71c51), e = b && (b.$0x1b02caf4 || []).find((x) => x.$0x53786a88 === type);
    return new Set(arr(e && e.$0x872289a1).map((x) => Number(x) >>> 0));
  }
  function doAnimals(se, js) {
    const have = compListed(js, 1), add = COMP_ANIMALS.map((h) => parseInt(h, 16) >>> 0).filter((h) => !have.has(h));
    if (!add.length) return 0;
    compAppend(js, 1, add, 1);
    se.add("studied", "animals", ST_OWNER, add.length); se.add("studied", 0x4fa68fa3, ST_OWNER, add.length);
    se.put(TP, "animalsdiscovered", ST_OWNER, pct32(se.get("studied", "animals"), 100));
    return add.length;
  }
  function doWeapons(se, js) {
    const have = compListed(js, 5), add = COMP_WEAPONS.map(([h, c]) => [parseInt(h, 16) >>> 0, c]).filter(([h]) => !have.has(h));
    if (!add.length) return 0;
    compAppend(js, 5, add.map((x) => x[0]), 1);
    se.add("studied", "weapons", ST_OWNER, add.filter((x) => x[1] >= 1).length);
    se.add("studied", 0x8dc8c123, ST_OWNER, add.filter((x) => x[1] === 2).length);
    se.put(TP, "weaponsdiscovered", ST_OWNER, pct32(se.get("studied", 0x8dc8c123), 50));
    return add.length;
  }
  function doVehicleComp(se, js) {
    const have = compListed(js, 3), base = se.get("studied", 0x2b12592f), need = Math.max(0, 200 - base);
    const keyOf = (m) => joaat(COMP_GAMENAME[m] || m) >>> 0;
    const pool = []; for (const [, q, models] of COMP_PAGES) for (const m of models) if (!COMP_HELD.includes(m) && !have.has(keyOf(m))) pool.push([m, q]);
    const add = pool.slice(0, need);
    if (!add.length) return 0;
    compAppend(js, 3, add.map(([m]) => keyOf(m)), 1);
    se.add("studied", "vehicles", ST_OWNER, add.length); se.add("studied", 0x2b12592f, ST_OWNER, add.length);
    const per = {}; add.forEach(([, q]) => { per[q] = (per[q] || 0) + 1; });
    for (const [q, n] of Object.entries(per)) se.add("studied", parseInt(q, 16) >>> 0, ST_OWNER, n);
    se.put(TP, "vehiclesdiscovered", ST_OWNER, pct32(base + add.length, 200));
    return add.length;
  }
  // Stunts (savedit.stunt_edits): every stunt of each type in this save found and completed, with the unique counters.
  const STUNT_GROUPS = [[["011ee08f","01a33da4","08c932bb","0c502675","0c900c07","0e21e0eb","105e920c","125302be","13c25f39","16e21f8c","17ceb165","18823e2f","1b88834a","1fcc27aa","24f5ae57","25e2d344","2fbc25bc","2ff538ab","30f0e1b9","32417154","3504d25d","373d542f","377e2232","3c75f6cc","3f2ba53a","3f8f1b57","4166c660","41ed8b56","44dd4183","46f27850","48c74474","4a80ce4d","4b79e561","4d933cb0","52eb6f34","539f8131","54aa62be","559c7f38","55d2c2b4","58a4c853","593d7116","59595ae4","5a422dd7","5b7a79e4","5e763118","5e98869c","601d27c0","62850abd","6290d1bc","657ebfd1","691b8672","6d387e11","7118f4a5","7467d053","752a6268","75b418f5","788cb89d","78dd4c11","79bbbacb","7c7d34c6","7d8b886b","7e56e367","7f0ba314","85d18b51","88330501","8e053b2a","8ed57340","9040ae2e","9091783d","92ec799f","944b917c","958ea035","96ceebce","976ea50d","9c63a76d","9d4d1a7f","a17a84c9","a1d16713","a5aef8d8","a91d7c20","ab20f637","adfa3106","aec7c278","b0196546","b0b9812d","b31668b1","b3b0bab3","b5435cae","b60120ef","b626d016","b7a66c81","b85fd62e","ba78a15f","bd923a5b","be559d13","be61ac82","bf96c584","c4faeec7","c66fc8a4","c670813c","c6db2963","cb262fb4","ccac12a8","cf5fc9c5","d093870d","d14b81ab","d192446b","d1f3fab5","d1f68892","d4124e89","d4f5105d","d5cf9d99","d6b6df87","d935cb32","d9864cce","dc573b3e","dcc2b4ef","df13d6ac","e16e9528","e2244e3d","e24ba0d2","e98e410c","ebc5ec72","ee50908e","ef6c7c1e","f97f47ca","f9f87031","fa0ede68","fa94d6c5"], [["stuntjumps", 130]]], [["00d37f7e","2e659782","33660bdf","4b1f92f9","5fbc2528","6529959d","678823fa","74ca74bc","787ad1e0","80bedf2f","82a9d80c","83b4e4c6","9dd99902","9edfcc01","9fcfcdb7","a5b8dcbf","c3e3f933","c68b69bd","cd240fa5","d2cade3c","ed5a8256","f07b85e8","f5f2dfe7","f8008cf3","fec8e89f"], [["basejumps", 25]]], [["00f581fb","020b4d28","0213b8a7","025a1674","0344bfeb","0357a8e5","05dd9cac","0809c20f","08d436c0","09231bd7","0a47b971","0ac4d013","0af2fa79","0c13a8ff","0d96faf7","0eba434b","0f70a7e9","1129f71f","123bae9f","1723b89c","183096fe","18b1a6f8","1974a595","19f5f481","1c725b4b","1cb803c7","1ce0eb61","202d6e43","22eefdd9","23d52189","24382ad2","25019e77","2665216d","26c6218d","27b52345","28fd9ebd","2a284189","2aaa084e","2ab0c6a8","2bd33b2f","2cbc5b37","2d47c46f","2d4db59c","2dcdaca9","2df1c30e","2edbc51f","317ef7ce","320734e0","332ff582","337847bd","341a3c1a","35b31df8","3849dd79","38568a26","39221922","39b184a6","3cfdce23","3dc7522b","3f95d755","3ff345a5","40825258","41e1993b","41e70b9b","44757dac","471d5527","47206146","47d83d92","48821fc4","4ae5035f","4b9c7fd5","4f1173e1","50100729","5116b407","5116b582","51657300","51f1da72","523d21a6","53647e29","551d3097","5694f1b2","5816ea87","58cf2623","59950d80","59bca626","59d4ddb1","5c31e538","5c64ab57","5e401a88","5f9821b1","630c692b","6394c1a8","63b6cbda","643c81e5","686d7d0f","69cfd0d0","69d07a10","6bab5a75","6bcd32e7","6bfb171d","6d56f11b","6e327d08","7320d769","73f064af","742b8e43","744d5d3e","7495d600","74de4e70","76148139","767b1717","76905c13","77a71568","77b08bf5","78204b07","7ac3dff0","7aef4d19","7b0242d6","7b8de296","7bdc57ca","7be59364","7c030329","7d9cbdb3","7decaf49","7e808a37","7fe2862f","815ce5c6","81e91db5","82ba768a","82e4f979","838385b4","83f4ec0b","84d429ac","866a9e0c","868114d4","89b295d6","8a9336ac","8d977ebb","8e0d0bd2","8e6916f5","912b3d8f","93b474d6","93d47bc9","95953e01","95ae3114","973cc978","98100555","984d3e15","9a614ff8","9e2d607e","9e5cf14b","a2ee4924","a3a46531","a4c5cb84","a63c9cbe","a90176a3","a9d97c52","abaeb24c","abbc1708","ac9d92d1","aefb8ba2","af1c78ce","af5144f5","b027188a","b02e1560","b099e9cb","b0bf6723","b18664dc","b214522d","b2d352b0","b4266550","b4636c65","b65abcdc","b7bc87ce","b7c3d411","b7c47a8a","b8cca887","badb3347","bb95d6db","bc221e68","bce8b8d8","bd702c0a","be5c031b","bec111cb","bff78e0c","c02d017c","c257f96f","c275cc10","c5d926c6","c7d2f575","c8dc08fd","c96a728e","ca79e01f","caf0b658","cb0cdade","ccb3c3d9","cd300831","cd74a2d4","cf0e1445","cf858236","d1047324","d22a3a86","d37218a0","d482fd85","d56dbb7d","d62e9f2a","d70a17ed","d75e295d","d8e4c177","d92038c4","d93a081b","dcbcc23e","dd33fa48","dd7a21bf","dd92b1c5","de759e4a","de99b389","dfed72ca","e3842ff1","e3c3b1db","e41c3216","e7b926b1","eb2efa41","eb670059","ef0aedec","ef89c2af","f04e0f5c","f1e8faa4","f2756387","f3f80730","f426f69e","f4402009","f5bb8e22","f6d0e96e","f6dd8917","f6e4d4be","f7bc6981","fa30b568","fa3ff29b","fc00abce","fccf9242","fe2bd295","feef3372","ffa456e0"], [["underthebridge", 202], ["knifeflights", 40]]]];
  function doStunts(se) {
    const uniq = {};
    for (const [hashes, counters] of STUNT_GROUPS) {
      const rows = hashes.map((h) => parseInt(h, 16) >>> 0).filter((h) => se.has("completionstate", h));
      for (const h of rows) {
        if (se.has("found", h)) se.put("found", h, ST_OWNER, true);
        if (!se.get("completionstate", h)) se.put("completionstate", h, ST_OWNER, 1);
        if (se.has("numtimescompleted", h) && !se.get("numtimescompleted", h)) se.put("numtimescompleted", h, ST_OWNER, 1);
      }
      const totals = counters.map((c) => c[1]), whole = totals.reduce((a, b) => a + b, 0), n = rows.length;
      let parts = counters.length === 1 ? [n] : n === whole ? totals : totals.map((t) => Math.floor((n * t) / whole));
      parts[0] += n - parts.reduce((a, b) => a + b, 0);
      counters.forEach(([q], i) => { uniq[q] = parts[i]; });
    }
    for (const [q, v] of Object.entries(uniq)) {
      if (se.has("uniquestuntscompleted", q)) se.put("uniquestuntscompleted", q, ST_OWNER, v);
      if (se.has("numfound", q)) se.put("numfound", q, ST_OWNER, v);
      if (se.has("stuntscompleted", q)) se.put("stuntscompleted", q, ST_OWNER, Math.max(se.get("stuntscompleted", q), v));
    }
    const total = Object.values(uniq).reduce((a, b) => a + b, 0);
    se.put("uniquestuntscompleted", "totalstunts", ST_OWNER, total);
    if (se.has("stuntscompleted", "totalstunts")) se.put("stuntscompleted", "totalstunts", ST_OWNER, Math.max(se.get("stuntscompleted", "totalstunts"), total));
    se.put(TP, "totalstunts", ST_OWNER, Math.round(Math.min(100, (total * 100) / 300) * 1e6) / 1e6);
    return total;
  }
  const DOABLE = { stunts: "full", animals: "full", weapons: "full", vehicles: "full", bankjobs: "full", paydayloans: "full", smashngrabs: "full", stickups: "full", vaults: "full", challenges: "full", meditation: "full", hoops: "full", videogames: "full", races: "full", racechallenges: "full", shootingranges: "full", pool: "full",
    minigolf: "full", drones: "full", bret: "counter", narcotics: "full", jewelry: "full", markedbills: "full", vehiclesfenced: "full" };
  function completion(js) {
    const se = new StatEdit(js);
    const lines = CHECKLIST.map(([key, q, label, of, weight, counter, unit]) => {
      const pct = se.get(TP, q, ST_OWNER, null);
      let value = null;
      if (counter) value = se.get(counter[0], counter[1], counter[2], null);
      if (typeof value === "boolean") value = null;
      if (value === null && pct !== null && of) value = Math.round((pct * of) / 100);
      return { key, label, of, weight, unit: unit || "", percent: pct, value, shown: of && value !== null ? Math.min(value, of) : value,
        done: pct !== null && pct >= 100, can: !!DOABLE[key] && pct !== null && pct < 100 };
    });
    return { lines, overall: se.get(TP, 0, ST_OWNER, null), computed: overallOf(se) };
  }
  function complete(js, keys, opts = {}) {
    const ch = opts.character === "jason" ? "jason" : "lucia", se = new StatEdit(js), done = [], robs = [];
    for (const key of keys) {
      if (!DOABLE[key]) throw new Error(`${key} can't be completed yet`);
      let n;
      if (ROB_LINES[key]) { robs.push(key); continue; }
      if (key === "stunts") n = doStunts(se);
      else if (key === "animals") n = doAnimals(se, js);
      else if (key === "weapons") n = doWeapons(se, js);
      else if (key === "vehicles") n = doVehicleComp(se, js);
      else if (key === "challenges") n = doChallenges(se, js);
      else if (key === "meditation") n = doMeditation(se, ch);
      else if (key === "hoops") n = doHoops(se, js);
      else if (FENCE_LINES[key]) n = doFence(se, key, ch);
      else n = ACT_DO[key](se);
      done.push([key, n]);
    }
    if (robs.length) done.push(["robberies", doRobberies(se, js, robs)]);
    const r = finishEdit(js, se);
    return { done, ...r };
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
    ammoTypes, missingAmmo, addAmmo, stats, looks, wearing, vehicles, vehRecord, setPlate, registerVehicle, importVehicle, canRegister, addVehicle, addableCars, completion, complete, cheats, unlockCheats, setCheats: (m) => { CHEATS = m; }, setTemplates: (m) => { TEMPLATES = m; for (const [id, T] of Object.entries(m)) if (T.item !== undefined && T.cfg !== undefined) {
      ITEM_MODEL[T.item >>> 0] = ITEM_MODEL[T.item >>> 0] || id; ITEM_OF_MODEL[id] = ITEM_OF_MODEL[id] || T.item >>> 0;
      if (CONFIG_OF_MODEL[id] === undefined) CONFIG_OF_MODEL[id] = T.cfg; } }, car, garages, ownedWithoutRecord, findValue, pathStr, parsePath, asav, Settings, sfo, kind, locate };
})();
if (typeof module !== "undefined") module.exports = G6;
