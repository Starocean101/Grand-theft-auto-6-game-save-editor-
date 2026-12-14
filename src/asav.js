/* GTA VI ASAV story-save codec for StarOcean101's editor: opens packed story saves and packs them again, in the
   browser, with no network requests. Format and parameters as documented by alfizari/GTA-6-Save-decrypt
   (gta6_save_tool.py, blob cba660ad947fbbc3fbcba53fb52784eeee2419f1); header checksum findings credited upstream to
   earthonion. Our own JavaScript. */
const G6Asav = (() => {
  "use strict";
  const HEADER = 0x170, TAG = 32, MAX_BYTES = 128 * 1024 * 1024;
  const hex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
  const KEY = hex("76a15074d1daeea87a1d19efac61e8bab3cce5a19658c5f5cb998d2261919eb2");
  const COUNTER = hex("6370edc3c58aa56eaac4550b68556e06");
  const INNER = [0x4710eaaa,0x037ccc2c,0x6f0951e4,0xf47e5cab,0x4336b48a,0xd406ccbd,0xffb06142,0x3ab12b69];
  const OUTER = [0x249f1d72,0x38af7fb4,0xfb751a8b,0x18cc9974,0x1983ca88,0x9600194a,0x1f423665,0x81b17751];
  const SHA_K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const magic = b => String.fromCharCode(...b.subarray(0, 4));
  const pause = () => new Promise(resolve => setTimeout(resolve, 0));
  const require = (ok, message) => { if (!ok) throw new Error(message); };
  function equal(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function checksum(header) {
    let h = 0x4bf672ed;
    for (let i = 0; i < HEADER; i++) {
      const byte = i >= 0x160 && i < 0x164 ? 0 : (header[i] << 24) >> 24;
      h = (h + byte) >>> 0; h = (h + (h << 10)) >>> 0; h ^= h >>> 6;
    }
    h = (h + (h << 3)) >>> 0; h ^= h >>> 11;
    return (h + (h << 15)) >>> 0;
  }
  const rotate = (x, n) => (x >>> n) | (x << (32 - n));
  function hashFromState(input, state) {
    // These states have already absorbed a 64-byte prefix.
    const bytes = new Uint8Array(Math.ceil((input.length + 9) / 64) * 64);
    bytes.set(input); bytes[input.length] = 128;
    const dv = view(bytes), bits = (input.length + 64) * 8;
    dv.setUint32(bytes.length - 8, Math.floor(bits / 0x100000000));
    dv.setUint32(bytes.length - 4, bits >>> 0);
    const h = Uint32Array.from(state), w = new Uint32Array(64);
    for (let off = 0; off < bytes.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + 4 * i);
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        w[i] = w[i - 16] + (rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3)) + w[i - 7] + (rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10));
      }
      let [a,b,c,d,e,f,g,j] = h;
      for (let i = 0; i < 64; i++) {
        const t = (j + (rotate(e,6) ^ rotate(e,11) ^ rotate(e,25)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) >>> 0;
        const u = ((rotate(a,2) ^ rotate(a,13) ^ rotate(a,22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        j=g; g=f; f=e; e=(d+t)>>>0; d=c; c=b; b=a; a=(t+u)>>>0;
      }
      const round = [a,b,c,d,e,f,g,j];
      for (let i = 0; i < 8; i++) h[i] += round[i];
    }
    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i++) view(out).setUint32(4 * i, h[i]);
    return out;
  }
  const tag = bytes => hashFromState(hashFromState(bytes, INNER), OUTER);

  // AES-256 fallback for local files and browsers without Web Crypto.
  const xtime = x => ((x << 1) ^ ((x & 128) ? 0x11b : 0)) & 255;
  function multiply(a, b) {
    let n = 0;
    while (b) { if (b & 1) n ^= a; a = xtime(a); b >>>= 1; }
    return n;
  }
  let aesSchedule, sbox;
  function prepareAes() {
    sbox = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      let inverse = 0;
      if (i) { inverse = 1; let base = i, exponent = 254;
        while (exponent) { if (exponent & 1) inverse = multiply(inverse, base); base = multiply(base, base); exponent >>>= 1; }
      }
      let value = inverse ^ 0x63;
      for (let k = 1; k <= 4; k++) value ^= ((inverse << k) | (inverse >>> (8 - k))) & 255;
      sbox[i] = value;
    }
    aesSchedule = new Uint8Array(240); aesSchedule.set(KEY);
    let rc = 1;
    for (let off = 32; off < 240; off += 4) {
      let a = Array.from(aesSchedule.subarray(off - 4, off));
      if (off % 32 === 0) { a = [sbox[a[1]] ^ rc, sbox[a[2]], sbox[a[3]], sbox[a[0]]]; rc = xtime(rc); }
      else if (off % 32 === 16) a = a.map(x => sbox[x]);
      for (let k = 0; k < 4; k++) aesSchedule[off + k] = aesSchedule[off - 32 + k] ^ a[k];
    }
  }
  function aesBlock(block) {
    let a = block.slice();
    for (let i = 0; i < 16; i++) a[i] ^= aesSchedule[i];
    for (let round = 1; round <= 14; round++) {
      const b = new Uint8Array(16);
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) b[row + 4 * col] = sbox[a[row + 4 * ((col + row) % 4)]];
      if (round < 14) for (let col = 0; col < 16; col += 4) {
        const [x,y,z,w] = b.subarray(col, col + 4), sum = x ^ y ^ z ^ w;
        b[col] ^= sum ^ xtime(x ^ y); b[col+1] ^= sum ^ xtime(y ^ z);
        b[col+2] ^= sum ^ xtime(z ^ w); b[col+3] ^= sum ^ xtime(w ^ x);
      }
      for (let i = 0; i < 16; i++) b[i] ^= aesSchedule[round * 16 + i];
      a = b;
    }
    return a;
  }
  async function crypt(bytes) {
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (subtle) {
      try {
        const key = await subtle.importKey("raw", KEY, "AES-CTR", false, ["encrypt"]);
        return new Uint8Array(await subtle.encrypt({name:"AES-CTR", counter:COUNTER, length:128}, key, bytes));
      } catch (_) { /* Continue with the local implementation. */ }
    }
    if (!aesSchedule) prepareAes();
    const out = new Uint8Array(bytes.length), counter = COUNTER.slice();
    for (let i = 0; i < bytes.length; i += 16) {
      const block = aesBlock(counter);
      for (let j = 0; j < 16 && i + j < bytes.length; j++) out[i+j] = bytes[i+j] ^ block[j];
      for (let j = 15; j >= 0; j--) { counter[j]++; if (counter[j]) break; }
      if (i && i % 65536 === 0) await pause();
    }
    return out;
  }
  function decompress(input, length) {
    require(length >= 16 && length <= MAX_BYTES, "The decoded save size is outside the supported 128 MiB limit.");
    const output = new Uint8Array(length);
    let src = 0, dst = 0;
    function extended(n) {
      if (n === 15) { let next;
        do { require(src < input.length, "Truncated LZ4 length."); next = input[src++]; n += next; } while (next === 255);
      }
      return n;
    }
    while (src < input.length) {
      const token = input[src++], literals = extended(token >>> 4);
      require(src + literals <= input.length && dst + literals <= length, "Invalid LZ4 literal range.");
      output.set(input.subarray(src, src + literals), dst); src += literals; dst += literals;
      if (src === input.length) break;
      require(src + 2 <= input.length, "Truncated LZ4 match.");
      const distance = input[src++] | (input[src++] << 8), count = extended(token & 15) + 4;
      require(distance > 0 && distance <= dst && dst + count <= length, "Invalid LZ4 match range.");
      for (let k = 0; k < count; k++) { output[dst] = output[dst - distance]; dst++; }
    }
    require(dst === length, "The decoded save length does not match its header.");
    return output;
  }
  function compress(input) {
    // Greedy raw LZ4 with the required five literal bytes at the end.
    const out = new Uint8Array(input.length + Math.ceil(input.length / 255) + 32);
    const table = new Int32Array(65536); table.fill(-1);
    let used = 0, anchor = 0, pos = 0;
    const dv = view(input), end = input.length - 5;
    function length(n) { while (n >= 255) { out[used++] = 255; n -= 255; } out[used++] = n; }
    function literals(start, finish) { out.set(input.subarray(start, finish), used); used += finish - start; }
    while (pos <= input.length - 12) {
      const word = dv.getUint32(pos, true), index = (Math.imul(word, 0x9e3779b1) >>> 16);
      let ref = table[index]; table[index] = pos;
      if (ref < 0 || pos - ref > 65535 || dv.getUint32(ref, true) !== word) { pos++; continue; }
      let finish = pos + 4;
      while (finish < end && input[finish] === input[ref + finish - pos]) finish++;
      const count = pos - anchor, match = finish - pos - 4, distance = pos - ref;
      out[used++] = (Math.min(count, 15) << 4) | Math.min(match, 15);
      if (count >= 15) length(count - 15);
      literals(anchor, pos); out[used++] = distance & 255; out[used++] = distance >>> 8;
      if (match >= 15) length(match - 15);
      pos = anchor = finish;
    }
    const rest = input.length - anchor;
    out[used++] = Math.min(rest, 15) << 4;
    if (rest >= 15) length(rest - 15);
    literals(anchor, input.length);
    return out.slice(0, used);
  }
  function parseHeader(bytes) {
    require(bytes.length >= HEADER && magic(bytes) === "ASAV", "Incomplete ASAV header.");
    const dv = view(bytes);
    require(dv.getUint32(4,true) === 1 && dv.getUint32(8,true) === 1 && dv.getUint32(12,true) === 3,
      "Unsupported ASAV story save. This editor supports version 1, kind 1, storage mode 3.");
    require(dv.getUint32(16,true) === 0x180 && dv.getUint32(20,true) === HEADER,
      "Unsupported ASAV flags or header size.");
    require(dv.getUint32(0x160,true) === checksum(bytes), "ASAV header checksum failed.");
    const stored = dv.getUint32(0x168,true), clear = dv.getUint32(0x18,true), decoded = dv.getUint32(0x1c,true);
    require(stored <= bytes.length && stored >= HEADER + TAG + 16 && (stored - HEADER - TAG) % 16 === 0,
      "ASAV stored length is invalid or the save is truncated.");
    require(stored <= MAX_BYTES && decoded >= HEADER + 16 && decoded <= MAX_BYTES && clear >= HEADER && clear <= stored - TAG,
      "ASAV sizes are invalid or exceed the supported 128 MiB limit.");
    return {stored, clear, decoded};
  }
  function validateJsav(bytes) {
    require(bytes.length >= 16 && bytes.length <= MAX_BYTES && magic(bytes) === "JSAV", "Decoded file is not a complete JSAV save.");
    const dv = view(bytes), code = dv.getUint32(8,true), script = dv.getUint32(12,true);
    const count = code + script, tableEnd = 16 + count * 20;
    require(dv.getUint32(4,true) === 3 && tableEnd <= bytes.length, "Invalid JSAV version or block index.");
    const decoder = new TextDecoder("utf-8", {fatal:true});
    let bodyStart = tableEnd;
    while (bodyStart < bytes.length && bytes[bodyStart] === 0) bodyStart++;
    let bodyEnd = bytes.length;
    while (bodyEnd > bodyStart && bytes[bodyEnd-1] === 0) bodyEnd--;
    const doc = JSON.parse(decoder.decode(bytes.subarray(bodyStart,bodyEnd)));
    require(Array.isArray(doc.CodeSaveBlocks) && Array.isArray(doc.ScriptSaveBlocks) &&
      doc.CodeSaveBlocks.length === code && doc.ScriptSaveBlocks.length === script, "JSAV block counts disagree with its JSON.");
    let previous = bodyStart;
    const ids = new Set();
    for (let i = 0; i < count; i++) {
      const r = 16 + i * 20, hash = "$0x" + dv.getUint32(r,true).toString(16).padStart(8,"0");
      const offset = dv.getUint32(r+12,true), size = dv.getUint32(r+16,true), end = offset + size;
      require(offset >= previous && size > 0 && end <= bodyEnd, "JSAV block range is invalid.");
      const group = i < code ? "$0x7a47cb05" : "$0x24d043f2";
      const block = JSON.parse(decoder.decode(bytes.subarray(offset,end)));
      const expected = i < code ? doc.CodeSaveBlocks[i] : doc.ScriptSaveBlocks[i-code];
      require(block[group] && Object.hasOwn(block[group], hash) && expected[group] && Object.hasOwn(expected[group], hash) && !ids.has(group+hash),
        "JSAV block identity disagrees with its index.");
      // Verify the indexed slice is the very same JSON block in the document.
      require(JSON.stringify(block) === JSON.stringify(expected), "JSAV index points at different block contents.");
      ids.add(group+hash); previous = end;
    }
    return bytes;
  }
  async function decrypt(raw, progress = () => {}) {
    progress("Checking save integrity…"); await pause();
    const header = parseHeader(raw), end = header.stored - TAG;
    require(equal(tag(raw.subarray(0,end)), raw.subarray(end,header.stored)), "ASAV integrity check failed. The save is damaged or unsupported.");
    progress("Decrypting story save…");
    const plain = await crypt(raw.subarray(HEADER,end)), padding = plain[plain.length-1];
    require(padding >= 1 && padding <= 16 && plain.subarray(plain.length-padding).every(v => v === padding), "ASAV padding check failed.");
    const packed = plain.subarray(0,plain.length-padding);
    require(packed.length + HEADER === header.clear, "ASAV compressed length disagrees with its header.");
    progress("Reading story data…"); await pause();
    return validateJsav(decompress(packed, header.decoded - HEADER));
  }
  async function encrypt(jsav, template, progress = () => {}) {
    validateJsav(jsav);
    const original = await decrypt(template);
    if (equal(jsav, original)) return template.slice();
    const header = parseHeader(template);
    progress("Compressing edited story save…"); await pause();
    const packed = compress(jsav), padding = 16 - packed.length % 16;
    require(equal(decompress(packed, jsav.length), jsav), "LZ4 compression verification failed.");
    const padded = new Uint8Array(packed.length + padding); padded.set(packed); padded.fill(padding,packed.length);
    progress("Encrypting edited story save…");
    const encrypted = await crypt(padded), stored = HEADER + encrypted.length + TAG;
    const physical = template.length > header.stored ? Math.max(template.length,stored) : stored;
    const out = new Uint8Array(physical); out.set(template.subarray(0,physical)); out.set(encrypted,HEADER);
    const dv = view(out);
    dv.setUint32(0x18,HEADER+packed.length,true); dv.setUint32(0x1c,HEADER+jsav.length,true);
    // The game's Continue loads the save with the newest time in the header (offset 0x20, u64 Unix seconds; Save
    // Garage 1.52.0 encsave.py). Date the edit now so Continue and the next autosave don't pass it over.
    dv.setBigUint64(0x20, BigInt(Math.floor(Date.now() / 1000)), true);
    dv.setUint32(0x168,stored,true); dv.setUint32(0x160,checksum(out),true);
    out.set(tag(out.subarray(0,stored-TAG)),stored-TAG);
    progress("Verifying rebuilt save…"); await pause();
    require(equal(await decrypt(out),jsav), "Rebuilt save failed verification.");
    return out;
  }
  return {decrypt, encrypt};
})();
if (typeof module !== "undefined") module.exports = G6Asav;
