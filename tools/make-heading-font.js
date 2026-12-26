// Makes assets/fonts/merriweather-120-light.woff from Merriweather_120pt-Light.ttf: only the characters English pages use, so it is small.
// Run: node tools/make-heading-font.js
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = path.join(__dirname, '../assets/fonts/');
const b = fs.readFileSync(dir + 'Merriweather_120pt-Light.ttf');
const T = {};
for (let i = 0, n = b.readUInt16BE(4); i < n; i++) {
  const o = 12 + i * 16;
  T[b.toString('latin1', o, o + 4)] = b.subarray(b.readUInt32BE(o + 8), b.readUInt32BE(o + 8) + b.readUInt32BE(o + 12));
}
const long = T.head.readInt16BE(50) === 1, count = T.maxp.readUInt16BE(4);
const at = g => long ? T.loca.readUInt32BE(g * 4) : T.loca.readUInt16BE(g * 2) * 2;
// character -> glyph (cmap format 4)
let sub = null;
for (let i = 0; i < T.cmap.readUInt16BE(2); i++) { const o = T.cmap.readUInt32BE(8 + i * 8); if (T.cmap.readUInt16BE(o) === 4) sub = T.cmap.subarray(o); }
const seg = sub.readUInt16BE(6) / 2;
function glyph(c) {
  for (let i = 0; i < seg; i++) {
    if (c > sub.readUInt16BE(14 + i * 2)) continue;
    const start = sub.readUInt16BE(16 + seg * 2 + i * 2), delta = sub.readUInt16BE(16 + seg * 4 + i * 2), p = 16 + seg * 6 + i * 2, range = sub.readUInt16BE(p);
    if (c < start) return 0;
    if (!range) return (c + delta) & 65535;
    const g = sub.readUInt16BE(p + range + (c - start) * 2);
    return g ? (g + delta) & 65535 : 0;
  }
  return 0;
}
const chars = [];
for (let c = 32; c < 384; c++) chars.push(c);
chars.push(0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026, 0x20b9);
const keep = new Set([0]);
(function add(list) {
  list.forEach(g => {
    if (keep.has(g) && g) return;
    keep.add(g);
    const d = T.glyf.subarray(at(g), at(g + 1));
    if (!d.length || d.readInt16BE(0) >= 0) return;
    for (let o = 10, f; ;) {                                    // built from other glyphs
      f = d.readUInt16BE(o); add([d.readUInt16BE(o + 2)]);
      o += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0);
      if (!(f & 32)) break;
    }
  });
})(chars.map(glyph));
// the other glyphs become empty; numbers stay the same, so all other tables still fit
const parts = [], loca = Buffer.alloc((count + 1) * 4);
let size = 0;
for (let g = 0; g < count; g++) {
  loca.writeUInt32BE(size, g * 4);
  if (!keep.has(g)) continue;
  let d = T.glyf.subarray(at(g), at(g + 1));
  if (d.length % 4) d = Buffer.concat([d, Buffer.alloc(4 - d.length % 4)]);
  parts.push(d); size += d.length;
}
loca.writeUInt32BE(size, count * 4);
T.glyf = Buffer.concat(parts); T.loca = loca;
T.head = Buffer.from(T.head); T.head.writeInt16BE(1, 50); T.head.writeUInt32BE(0, 8);
// a list of characters with only the ones that are in it, so a missing one comes from the next font instead of being blank
const have = chars.filter(c => glyph(c)), runs = [];
have.forEach(c => { const l = runs[runs.length - 1], g = glyph(c); if (l && c === l[1] + 1 && g - c === l[2] - l[0]) l[1] = c; else runs.push([c, c, g]); });
runs.push([0xffff, 0xffff, 0]);
const n = runs.length, cm = Buffer.alloc(12 + 16 + n * 8), p2 = 1 << Math.floor(Math.log2(n));
cm.writeUInt16BE(1, 2); cm.writeUInt16BE(3, 4); cm.writeUInt16BE(1, 6); cm.writeUInt32BE(12, 8);
[4, 16 + n * 8, 0, n * 2, p2 * 2, Math.log2(p2), (n - p2) * 2].forEach((v, i) => cm.writeUInt16BE(v, 12 + i * 2));
runs.forEach((r, i) => {
  cm.writeUInt16BE(r[1], 26 + i * 2); cm.writeUInt16BE(r[0], 28 + n * 2 + i * 2);
  cm.writeUInt16BE((r[0] === 0xffff ? 1 : r[2] - r[0]) & 65535, 28 + n * 4 + i * 2);
});
T.cmap = cm;
// pair spacing: GPOS holds it for every glyph (850 KB), so the pairs of the kept characters go into a small kern table
const P = T.GPOS, u = o => P.readUInt16BE(o), feats = u(6), looks = u(8), list = new Set();
for (let i = 0; i < u(feats); i++) {
  const o = feats + 2 + i * 6;
  if (P.toString('latin1', o, o + 4) === 'kern') for (let f = feats + u(o + 4), k = 0; k < u(f + 2); k++) list.add(u(f + 4 + k * 2));
}
function covered(o, g) {
  for (let i = 0, k = u(o + 2); i < k; i++) {
    if (u(o) === 1) { if (u(o + 4 + i * 2) === g) return i; }
    else if (g >= u(o + 4 + i * 6) && g <= u(o + 6 + i * 6)) return u(o + 8 + i * 6) + g - u(o + 4 + i * 6);
  }
  return -1;
}
function group(o, g) {
  if (u(o) === 1) { const i = g - u(o + 2); return i >= 0 && i < u(o + 4) ? u(o + 6 + i * 2) : 0; }
  for (let i = 0; i < u(o + 2); i++) if (g >= u(o + 4 + i * 6) && g <= u(o + 6 + i * 6)) return u(o + 8 + i * 6);
  return 0;
}
const words = v => { let c = 0; for (; v; v &= v - 1) c++; return c; };
const tables = [...list].sort((x, y) => x - y).map(i => {
  const l = looks + u(looks + 2 + i * 2), out = [];
  for (let k = 0; k < u(l + 4); k++) {
    let o = l + u(l + 6 + k * 2), type = u(l);
    if (type === 9) { type = u(o + 2); o += P.readUInt32BE(o + 4); }
    if (type === 2) out.push(o);
  }
  return out;
});
function pair(l, r) {
  let total = 0;
  tables.forEach(subs => {
    for (const o of subs) {
      const i = covered(o + u(o + 2), l), f1 = u(o + 4), f2 = u(o + 6), w = words(f1) + words(f2);
      if (i < 0) continue;
      let v = -1;
      if (u(o) === 1) {
        const set = o + u(o + 10 + i * 2);
        for (let k = 0; k < u(set); k++) if (u(set + 2 + k * (1 + w) * 2) === r) v = set + 4 + k * (1 + w) * 2;
        if (v < 0) continue;
      } else v = o + 16 + (group(o + u(o + 8), l) * u(o + 14) + group(o + u(o + 10), r)) * w * 2;
      if (f1 & 4) total += P.readInt16BE(v + words(f1 & 3) * 2);
      break;
    }
  });
  return total;
}
const common = [...new Set(chars.filter(c => c < 127 || c > 0x2000).map(glyph))].filter(Boolean).sort((x, y) => x - y), pairs = [];
common.forEach(l => common.forEach(r => { const v = pair(l, r); if (v) pairs.push([l, r, v]); }));
const k2 = 1 << Math.floor(Math.log2(pairs.length)), K = Buffer.alloc(18 + pairs.length * 6);
[0, 1, 0, 14 + pairs.length * 6, 1, pairs.length, (k2 * 6) & 65535, Math.log2(k2), ((pairs.length - k2) * 6) & 65535].forEach((v, i) => K.writeUInt16BE(v, i * 2));
pairs.forEach((x, i) => { K.writeUInt16BE(x[0], 18 + i * 6); K.writeUInt16BE(x[1], 20 + i * 6); K.writeInt16BE(x[2], 22 + i * 6); });
T.kern = K;
T.post = Buffer.from(T.post.subarray(0, 32)); T.post.writeUInt32BE(0x30000, 0);                  // without the glyphs' names
['GPOS', 'GSUB', 'GDEF', 'DSIG', 'STAT', 'meta'].forEach(t => delete T[t]);                     // joined letters point to glyphs that are gone
const names = Object.keys(T).sort(), pad = x => (x + 3) & ~3;
const sum = d => { let s = 0; const q = Buffer.concat([d, Buffer.alloc(pad(d.length) - d.length)]); for (let i = 0; i < q.length; i += 4) s = (s + q.readUInt32BE(i)) >>> 0; return s; };
// checksum of the whole font, as if it were a plain ttf
const flat = Buffer.alloc(12 + names.length * 16), e = Math.floor(Math.log2(names.length));
flat.writeUInt32BE(0x10000, 0); flat.writeUInt16BE(names.length, 4); flat.writeUInt16BE(16 << e, 6); flat.writeUInt16BE(e, 8); flat.writeUInt16BE(names.length * 16 - (16 << e), 10);
let off = flat.length, all = 0;
names.forEach((t, i) => { const o = 12 + i * 16; flat.write(t, o, 'latin1'); flat.writeUInt32BE(sum(T[t]), o + 4); flat.writeUInt32BE(off, o + 8); flat.writeUInt32BE(T[t].length, o + 12); off += pad(T[t].length); all = (all + sum(T[t])) >>> 0; });
const headSum = sum(T.head);
T.head.writeUInt32BE((0xB1B0AFBA - ((all + sum(flat)) >>> 0)) >>> 0, 8);
const H = Buffer.alloc(44 + names.length * 20), body = [];
let o = H.length;
names.forEach((t, i) => {
  let z = zlib.deflateSync(T[t], { level: 9 }); if (z.length >= T[t].length) z = T[t];
  const q = 44 + i * 20;
  H.write(t, q, 'latin1'); H.writeUInt32BE(o, q + 4); H.writeUInt32BE(z.length, q + 8); H.writeUInt32BE(T[t].length, q + 12); H.writeUInt32BE(t === 'head' ? headSum : sum(T[t]), q + 16);
  body.push(z, Buffer.alloc(pad(z.length) - z.length)); o += pad(z.length);
});
H.write('wOFF', 0, 'latin1'); H.writeUInt32BE(0x10000, 4); H.writeUInt32BE(o, 8); H.writeUInt16BE(names.length, 12); H.writeUInt32BE(off, 16); H.writeUInt16BE(1, 20);
fs.writeFileSync(dir + 'merriweather-120-light.woff', Buffer.concat([H, ...body]));
console.log(have.length + ' characters, ' + pairs.length + ' pairs, ' + Math.round(o / 1024) + ' KB', names.map(t => t.trim() + ' ' + T[t].length).join(', '));
