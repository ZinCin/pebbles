'use strict';

const CH0 = 0x4E00;

function zz(v) { return v < 0 ? -2 * v - 1 : 2 * v; }
function unzz(v) { return v % 2 ? -(v + 1) / 2 : v / 2; }

class ByteWriter {
  constructor(size) { this.buf = new Uint8Array(size || 1024); this.n = 0; }
  need(k) {
    if (this.n + k <= this.buf.length) return;
    const nb = new Uint8Array(Math.max(this.buf.length * 2, this.n + k)); nb.set(this.buf.subarray(0, this.n)); this.buf = nb;
  }
  byte(b) { this.need(1); this.buf[this.n++] = b; }
  varint(v) { this.need(10); const a = this.buf; let n = this.n; while (v >= 128) { a[n++] = (v % 128) | 128; v = Math.floor(v / 128); } a[n++] = v; this.n = n; }
  bytes(u) { this.need(u.length); this.buf.set(u, this.n); this.n += u.length; }
  done() { return this.buf.subarray(0, this.n); }
}

function packWorld(data, name, desc, view, seed) {
  const ch = data.chunks.slice().sort((p, q) => p.cy - q.cy || p.cx - q.cx);
  const w = new ByteWriter(ch.length * 1100 + 4096), enc = new TextEncoder();
  let nbig = 0;
  for (const c of ch) if (c.bg && c.bg.size) nbig += c.bg.size;
  w.byte(seed ? 5 : nbig ? 4 : view ? 3 : desc ? 2 : 1);
  const nb = enc.encode(name || ''); w.varint(nb.length); w.bytes(nb);
  if (desc || view || nbig || seed) { const db = enc.encode((desc || '').slice(0, 30000)); w.varint(db.length); w.bytes(db); }
  if (nbig || seed) w.byte(view ? 1 : 0);
  if (view) { w.varint(zz(Math.round(view.x * 1000))); w.varint(zz(Math.round(view.y * 1000))); w.varint(Math.max(1, Math.round(view.z * 1e6))); }
  w.varint(data.tick || 0);
  w.varint(ch.length);
  let px = 0, py = 0;
  for (const c of ch) { w.varint(zz(c.cx - px)); w.varint(zz(c.cy - py)); px = c.cx; py = c.cy; }
  for (const c of ch) { w.need(1024); for (let i = 0; i < 1024; i++) w.buf[w.n++] = c.type[i] | (c.dir[i] << 4); }
  for (const c of ch) { w.need(1024 * 10); for (let i = 0; i < 1024; i++) w.varint(c.st[i] < Infinity ? c.st[i] : 0); }
  if (nbig || seed) {
    w.varint(nbig);
    ch.forEach((c, ci) => {
      if (!c.bg) return;
      for (const [i, b] of c.bg) {
        let h = b.toString(16); if (h.length % 2) h = '0' + h;
        const n = h.length / 2;
        w.varint(ci); w.varint(i); w.varint(n); w.need(n);
        for (let k = 0; k < n; k++) w.buf[w.n++] = parseInt(h.substr(k * 2, 2), 16);
      }
    });
  }
  if (seed) w.varint(data.rng >>> 0);
  return w.done();
}

function unpackWorld(u) {
  let p = 0;
  const get = () => { if (p >= u.length) throw new Error('обрыв данных'); return u[p++]; };
  const getVar = () => { let v = 0, m = 1, b; do { b = get(); v += (b & 127) * m; m *= 128; } while (b & 128); return v; };
  const ver = get();
  if (ver < 1 || ver > 5) throw new Error('неизвестная версия формата');
  const nl = getVar();
  const name = new TextDecoder().decode(u.subarray(p, p + nl)); p += nl;
  let desc = '';
  if (ver >= 2) { const dl = getVar(); if (dl > 40000) throw new Error('неверное описание'); desc = new TextDecoder().decode(u.subarray(p, p + dl)); p += dl; }
  let view = null;
  let hasView = ver === 3;
  if (ver >= 4) hasView = get() === 1;
  if (hasView) { const vx = unzz(getVar()) / 1000, vy = unzz(getVar()) / 1000, vz = getVar() / 1e6; view = { x: vx, y: vy, z: vz }; }
  const tick = getVar();
  const n = getVar();
  if (n > 4e6) throw new Error('слишком много чанков');
  const ch = []; let px = 0, py = 0;
  for (let k = 0; k < n; k++) {
    px += unzz(getVar()); py += unzz(getVar());
    ch.push({ cx: px, cy: py, type: new Uint8Array(1024), dir: new Uint8Array(1024), st: new Float64Array(1024) });
  }
  for (const c of ch) for (let i = 0; i < 1024; i++) {
    const b = get(); const t = b & 15, d = b >> 4;
    if (t > 12 || d > 15) throw new Error('неверная клетка');
    c.type[i] = t; c.dir[i] = d;
  }
  for (const c of ch) for (let i = 0; i < 1024; i++) c.st[i] = getVar();
  let rng;
  if (ver >= 4) {
    const nb2 = getVar();
    for (let k = 0; k < nb2; k++) {
      const ci = getVar(), i = getVar(), n = getVar();
      if (ci >= ch.length || i >= 1024 || n > 100000) throw new Error('неверное число');
      let h = '';
      for (let j = 0; j < n; j++) h += get().toString(16).padStart(2, '0');
      const b = BigInt('0x' + (h || '0'));
      const c = ch[ci];
      if (b > BigInt(MAXS)) { if (!c.bg) c.bg = new Map(); c.bg.set(i, b); c.st[i] = Infinity; }
      else c.st[i] = Number(b);
    }
  }
  if (ver === 5) rng = getVar();
  return { name, desc, view, data: rng === undefined ? { chunks: ch, tick } : { chunks: ch, tick, rng } };
}

async function pipe(bytes, stream) {
  const w = stream.writable.getWriter(); w.write(bytes).catch(() => {}); w.close().catch(() => {});
  const rd = stream.readable.getReader(), parts = []; let total = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    total += value.length; if (total > 1024 * 1024 * 1024) { try { await rd.cancel(); } catch (e) {} throw new Error('слишком большой мир'); }
    parts.push(value);
  }
  const out = new Uint8Array(total); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function toText(bytes) {
  const out = [0];
  let acc = 0, bits = 0;
  for (const b of bytes) {
    acc = (acc << 8) | b; bits += 8;
    while (bits >= 14) { out.push(CH0 + ((acc >> (bits - 14)) & 0x3fff)); bits -= 14; acc &= (1 << bits) - 1; }
  }
  let pad = 0;
  if (bits > 0) { pad = 14 - bits; out.push(CH0 + ((acc << pad) & 0x3fff)); }
  out[0] = CH0 + pad;
  return String.fromCharCode.apply(null, out);
}

function fromText(text) {
  const raw = new Uint16Array(text.length); let nv = 0;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); if (c >= CH0 && c < CH0 + 16384) raw[nv++] = c - CH0; }
  const v = raw.subarray(0, nv);
  if (v.length < 2) throw new Error('это не код мира');
  const pad = v[0];
  if (pad > 13) throw new Error('это не код мира');
  const total = ((v.length - 1) * 14 - pad) / 8;
  const out = new Uint8Array(Math.floor(total));
  let acc = 0, bits = 0, o = 0;
  for (let k = 1; k < v.length && o < out.length; k++) {
    acc = (acc << 14) | v[k]; bits += 14;
    while (bits >= 8 && o < out.length) { out[o++] = (acc >> (bits - 8)) & 255; bits -= 8; acc &= (1 << bits) - 1; }
  }
  return out;
}

const LAT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const LAT_BLOCK = 32;
function latLen(k) { let c = 0n, lim = 1n << BigInt(8 * k); let p = 1n; while (p < lim) { p *= 52n; c++; } return Number(c); }
function toLatin(bytes) {
  const n = bytes.length, rest = n % LAT_BLOCK || (n ? LAT_BLOCK : 0);
  let out = LAT[rest];
  for (let o = 0; o < n; o += LAT_BLOCK) {
    const k = Math.min(LAT_BLOCK, n - o);
    let v = 0n; for (let j = 0; j < k; j++) v = (v << 8n) | BigInt(bytes[o + j]);
    const len = latLen(k); let part = '';
    for (let j = 0; j < len; j++) { part = LAT[Number(v % 52n)] + part; v /= 52n; }
    out += part;
  }
  return out;
}
function fromLatin(text) {
  const idx = []; for (const ch of text) { const i = LAT.indexOf(ch); if (i >= 0) idx.push(i); }
  if (idx.length < 2) throw new Error('это не код мира');
  const rest = idx[0]; if (rest > LAT_BLOCK) throw new Error('это не код мира');
  const out = []; let p = 1;
  while (p < idx.length) {
    const left = idx.length - p;
    let k = LAT_BLOCK, len = latLen(k);
    if (left <= len) { k = rest; len = latLen(k); }
    if (left < len) throw new Error('код обрезан');
    let v = 0n; for (let j = 0; j < len; j++) v = v * 52n + BigInt(idx[p + j]);
    p += len;
    const bs = []; for (let j = 0; j < k; j++) { bs.unshift(Number(v & 255n)); v >>= 8n; }
    out.push(...bs);
  }
  return Uint8Array.from(out);
}

async function seal(raw, bundle, latin) {
  let body = null;
  if (typeof CompressionStream !== 'undefined') {
    try { body = await pipe(raw, new CompressionStream('deflate-raw')); } catch (e) { body = null; }
  }
  const packed = body && body.length < raw.length, payload = packed ? body : raw;
  const all = new Uint8Array(payload.length + 1); all[0] = (bundle ? 2 : 0) + (packed ? 1 : 0); all.set(payload, 1);
  if (latin === 'bin') return all;
  return latin ? toLatin(all) : toText(all);
}
const exportWorld = (data, name, latin, desc, view, seed) => seal(packWorld(data, name, desc, view, seed), false, latin);
function hasRand(data) { for (const c of data.chunks) for (let i = 0; i < c.type.length; i++) if (c.type[i] === 9) return true; return false; }

async function exportBundle(items, latin) {
  const parts = items.map(it => packWorld(it.data, it.name, it.desc));
  const raw = new Uint8Array(4 + parts.reduce((t, p) => t + 4 + p.length, 0)), dv = new DataView(raw.buffer);
  dv.setUint32(0, parts.length); let o = 4;
  for (const p of parts) { dv.setUint32(o, p.length); raw.set(p, o + 4); o += 4 + p.length; }
  return seal(raw, true, latin);
}

async function importWorld(text) {
  const all = text instanceof Uint8Array ? text : /[\u4E00-\u8DFF]/.test(text) ? fromText(text) : fromLatin(text);
  if (all.length < 2 || all[0] > 3) throw new Error('это не код мира');
  let raw = all.subarray(1);
  if (all[0] & 1) {
    if (typeof DecompressionStream === 'undefined') throw new Error('браузер не умеет распаковывать');
    raw = await pipe(raw, new DecompressionStream('deflate-raw'));
  }
  if (!(all[0] & 2)) return unpackWorld(raw);
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), n = dv.getUint32(0), items = []; let o = 4;
  for (let i = 0; i < n; i++) { const len = dv.getUint32(o); items.push(unpackWorld(raw.subarray(o + 4, o + 4 + len))); o += 4 + len; }
  return { bundle: items };
}

