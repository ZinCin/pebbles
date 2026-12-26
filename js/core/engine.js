'use strict';

const CS = 32, N = CS * CS;
const MAXS = 1e14, MAXSB = 100000000000000n;
const CLIM = 33554432;
const T = { EMPTY: 0, WIRE: 1, KILL: 2, CMP: 3, DUP: 4, WIRE2: 5, SRC: 6, DISP: 7, BTN: 8, RAND: 9, SWITCH: 10, SYM: 11, DIV: 12 };

const DIRECTIONAL = [0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1];
const VARIANT = [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1];

const PUSH = new Uint8Array([0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1]);
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

if (typeof BigInt.prototype.toJSON !== 'function') BigInt.prototype.toJSON = function () { return this.toString(); };
function normSt(v) {
  if (typeof v === 'string') { try { v = BigInt(v); } catch (e) { return 0; } }
  if (typeof v === 'bigint') return v < 0n ? 0 : v <= MAXSB ? Number(v) : v;
  v = Math.floor(v);
  if (!(v > 0)) return 0;
  return v <= MAXS ? v : BigInt(Math.min(v, Number.MAX_VALUE));
}
function addSt(a, b) { return normSt(typeof a === 'bigint' || typeof b === 'bigint' ? BigInt(a) + BigInt(b) : a + b); }
function stOf(c, i) { const v = c.st[i]; return v === Infinity ? c.bg.get(i) : v; }
class Chunk {
  constructor(cx, cy) {
    this.cx = cx; this.cy = cy;
    this.type = new Uint8Array(N);
    this.dir = new Uint8Array(N);
    this.disp = new Uint8Array(N);
    this.st = new Float64Array(N);
    this.mark = new Uint32Array(N);
    this.nb = new Array(9).fill(null);
    this.srcN = 0; this.bg = null;
    this.ver = 0; this.mv = -1; this.mc = 0; this.dg = 0; this.sh = null;
  }
  isEmpty() {
    const t = this.type, s = this.st, d = this.disp;
    for (let i = 0; i < N; i++) if (t[i] !== 0 || s[i] !== 0 || d[i]) return false;
    return true;
  }
}

class World {
  constructor() {
    this.chunks = new Map();
    this.tick = 0; this.rng = 123456789;
    this.clrC = []; this.clrI = [];
    this.curC = []; this.curI = []; this.curGen = 1;
    this.nextC = []; this.nextI = [];
    this.srcC = []; this.srcI = []; this.srcDirty = false;
    this.opC = []; this.opI = new Int32Array(4096); this.opD = new Float64Array(4096); this.opN = 0;
    this.bigN = 0; this.noBig = false; this.ovf = false; this.bopC = []; this.bopI = []; this.bopV = []; this.bopN = 0;
    this.track = null; this.dgen = 1; this.mods = 0; this.vc = 0;
    this.recOn = true; this.recMax = 1500000; this.recCount = 0; this.hist = []; this.redoN = 0;
  }
  dropHist() { if (this.hist.length) { this.hist = []; this.recCount = 0; } this.redoN = 0; }

  getChunk(cx, cy, create) {
    if (cx < -CLIM || cx >= CLIM || cy < -CLIM || cy >= CLIM) return null;
    const k = (cx + CLIM) * 67108864 + (cy + CLIM);
    let c = this.chunks.get(k);
    if (!c && create) { c = new Chunk(cx, cy); this.chunks.set(k, c); }
    return c || null;
  }
  nbr(c, ox, oy, create) {
    if (ox === 0 && oy === 0) return c;
    const j = (oy + 1) * 3 + ox + 1;
    let n = c.nb[j];
    if (n) return n;
    n = this.getChunk(c.cx + ox, c.cy + oy, create);
    if (n) c.nb[j] = n;
    return n;
  }
  typeAt(x, y) { const c = this.getChunk(x >> 5, y >> 5, false); return c ? c.type[((y & 31) << 5) | (x & 31)] : 0; }
  dirAt(x, y) { const c = this.getChunk(x >> 5, y >> 5, false); return c ? c.dir[((y & 31) << 5) | (x & 31)] : 0; }
  stAt(x, y) { const c = this.getChunk(x >> 5, y >> 5, false); return c ? c.st[((y & 31) << 5) | (x & 31)] : 0; }
  valAt(x, y) {
    const c = this.getChunk(x >> 5, y >> 5, false); if (!c) return 0;
    const i = ((y & 31) << 5) | (x & 31), v = c.st[i];
    return v === Infinity ? c.bg.get(i) : v;
  }
  putBig(c, i, b) {
    if (b > MAXSB) {
      if (c.st[i] !== Infinity) { this.bigN++; c.st[i] = Infinity; }
      if (!c.bg) c.bg = new Map();
      c.bg.set(i, b);
    } else {
      if (c.st[i] === Infinity) { this.bigN--; c.bg.delete(i); }
      c.st[i] = Number(b);
    }
  }

  touch(c, i) {
    if (PUSH[c.type[i]] && c.st[i] > 0 && c.mark[i] !== this.curGen) {
      c.mark[i] = this.curGen; this.curC.push(c); this.curI.push(i);
    }
  }
  setType(x, y, t, d) {
    if (t === 7) { t = 1; d = (d & 3) | 8; }
    this.dropHist();
    const c = this.getChunk(x >> 5, y >> 5, t !== 0);
    if (!c) return;
    const i = ((y & 31) << 5) | (x & 31);
    const old = c.type[i];
    if (isSrcT(old)) c.srcN--;
    if (isSrcT(t)) c.srcN++;
    if (isSrcT(old) || isSrcT(t)) this.srcDirty = true;
    c.type[i] = t; c.ver = ++this.vc; this.mods++;
    c.dir[i] = DIRECTIONAL[t] ? (d & (VARIANT[t] ? 7 : 3)) : 0;
    c.disp[i] = (d >> 3) & 1;
    this.touch(c, i);
  }
  dAt(x, y) { const c = this.getChunk(x >> 5, y >> 5, false); if (!c) return 0; const i = ((y & 31) << 5) | (x & 31); return c.dir[i] | (c.disp[i] << 3); }
  dispAt(x, y) { const c = this.getChunk(x >> 5, y >> 5, false); return c ? c.disp[((y & 31) << 5) | (x & 31)] : 0; }
  setDisp(x, y, on) {
    const c = this.getChunk(x >> 5, y >> 5, !!on); if (!c) return;
    const i = ((y & 31) << 5) | (x & 31); if (c.type[i] === 11) return;
    c.disp[i] = on ? 1 : 0; c.ver = ++this.vc; this.mods++;
  }
  setStones(x, y, s) {
    this.dropHist();
    let big = null;
    s = normSt(s);
    if (typeof s === 'bigint') { big = s; s = 0; }
    const c = this.getChunk(x >> 5, y >> 5, big !== null || s > 0);
    if (!c) return;
    const i = ((y & 31) << 5) | (x & 31);
    if (big !== null) this.putBig(c, i, big);
    else { if (c.st[i] === Infinity) { this.bigN--; c.bg.delete(i); } c.st[i] = s; }
    c.ver = ++this.vc; this.mods++;
    this.touch(c, i);
  }
  setCell(x, y, t, d, s) { this.setType(x, y, t, d); this.setStones(x, y, s); }

  clear() {
    this.dropHist();
    this.chunks.clear(); this.tick = 0; this.mods++; this.bigN = 0;
    this.curC = []; this.curI = []; this.curGen = 1; this.nextC = []; this.nextI = [];
    this.srcC = []; this.srcI = []; this.srcDirty = false;
  }

  pushOp(c, i, v) {
    const n = this.opN;
    this.opC[n] = c; this.opI[n] = i; this.opD[n] = v; this.opN = n + 1;
  }
  addOp(c, i, dx, dy, v) {
    let x = (i & 31) + dx, y = (i >> 5) + dy, t = c;
    if (x < 0 || x > 31 || y < 0 || y > 31) {
      t = this.nbr(c, x >> 5, y >> 5, true);
      if (!t) return;
      x &= 31; y &= 31;
    }
    const ti = (y << 5) | x;
    if (t.type[ti] === 11) return;
    this.pushOp(t, ti, v);
  }
  addBig(c, i, dx, dy, v) {
    if (v === 0n) return;
    let x = (i & 31) + dx, y = (i >> 5) + dy, t = c;
    if (x < 0 || x > 31 || y < 0 || y > 31) {
      t = this.nbr(c, x >> 5, y >> 5, true);
      if (!t) return;
      x &= 31; y &= 31;
    }
    const ti = (y << 5) | x;
    if (t.type[ti] === 11) return;
    const n = this.bopN;
    this.bopC[n] = t; this.bopI[n] = ti; this.bopV[n] = v; this.bopN = n + 1;
  }
  pushBig(c, i, v) { const n = this.bopN; this.bopC[n] = c; this.bopI[n] = i; this.bopV[n] = v; this.bopN = n + 1; }
  readBig(c, i, dx, dy) {
    let x = (i & 31) + dx, y = (i >> 5) + dy, t = c;
    if (x < 0 || x > 31 || y < 0 || y > 31) {
      t = this.nbr(c, x >> 5, y >> 5, false);
      if (!t) return 0;
      x &= 31; y &= 31;
    }
    const ti = (y << 5) | x;
    if (t.type[ti] === 11) return 0;
    const v = t.st[ti];
    return v === Infinity ? t.bg.get(ti) : v;
  }
  isqrtB(n) {
    if (n < 2n) return n;
    let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
    for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; }
  }
  binomB(n) {
    const u1 = (this.next() + 1) / 4294967297, u2 = this.next() / 4294967296;
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.283185307179586 * u2);
    const zz = BigInt(Math.round(z * 1000000));
    let k = n / 2n + zz * this.isqrtB(n) / 2000000n;
    if (k < 0n) k = 0n; if (k > n) k = n;
    return k;
  }
  bigCell(c, i, t, d) {
    const b = c.bg.get(i);
    switch (t) {
      case 1: this.pushBig(c, i, -b); this.addBig(c, i, DX[d], DY[d], b); break;
      case 8: this.pushBig(c, i, -b); this.addOp(c, i, DX[d], DY[d], 1); break;
      case 9: { this.pushBig(c, i, -b); this.addBig(c, i, DX[d], DY[d], this.binomB(b)); break; }
      case 2: this.pushBig(c, i, -b); break;
      case 3: {
        const dd = d & 3, flip = d >> 2;
        const f = this.readBig(c, i, DX[dd], DY[dd]);
        const o = ((b > f) !== (flip === 1)) ? (dd + 1) & 3 : (dd + 3) & 3;
        this.pushBig(c, i, -b); this.addBig(c, i, DX[o], DY[o], b); break;
      }
      case 4: {
        this.pushBig(c, i, -b);
        const v = b - 1n, l = (d + 3) & 3, r = (d + 1) & 3;
        this.addBig(c, i, DX[l], DY[l], v); this.addBig(c, i, DX[d], DY[d], v); this.addBig(c, i, DX[r], DY[r], v);
        break;
      }
      case 5: this.pushBig(c, i, -b); this.addBig(c, i, DX[d] * 2, DY[d] * 2, b); break;
      case 7: { const dd = d & 3; this.pushBig(c, i, -b); this.addBig(c, i, DX[dd], DY[dd], b); break; }
      case 12: {
        const dd = d & 3, f = this.readBig(c, i, DX[dd], DY[dd]);
        const rr = (dd + 1 + (d >> 2) * 2) & 3, ll = (dd + 3 - (d >> 2) * 2) & 3;
        this.pushBig(c, i, -b);
        if (f > 0) {
          const fb = typeof f === 'bigint' ? f : BigInt(f), q = b / fb, r = b - q * fb;
          this.addBig(c, i, DX[rr], DY[rr], q); this.addBig(c, i, DX[ll], DY[ll], r);
        } else this.addBig(c, i, DX[ll], DY[ll], b);
        break;
      }
    }
  }
  applyBig(ng, nc, ni, vc) {
    const oc = this.bopC, oi = this.bopI, ov = this.bopV, m = this.bopN;
    for (let k = 0; k < m; k++) {
      const c = oc[k], i = oi[k], v = ov[k];
      const o = c.st[i];
      this.putBig(c, i, (o === Infinity ? c.bg.get(i) : BigInt(o)) + v);
      c.ver = vc;
      if (v > 0n && PUSH[c.type[i]] && c.mark[i] !== ng) { c.mark[i] = ng; nc.push(c); ni.push(i); }
    }
    for (let k = 0; k < m; k++) { oc[k] = null; ov[k] = 0n; }
    this.bopN = 0;
  }
  next() { let x = this.rng | 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.rng = x; return x >>> 0; }
  binom(n) {
    if (n <= 64) { let k = 0; for (let j = 0; j < n; j++) if (this.next() >>> 31) k++; return k; }
    const u1 = (this.next() + 1) / 4294967297, u2 = this.next() / 4294967296;
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.283185307179586 * u2);
    return Math.max(0, Math.min(n, Math.round(n / 2 + z * Math.sqrt(n) / 2)));
  }
  readSt(c, i, dx, dy) {
    let x = (i & 31) + dx, y = (i >> 5) + dy, t = c;
    if (x < 0 || x > 31 || y < 0 || y > 31) {
      t = this.nbr(c, x >> 5, y >> 5, false);
      if (!t) return 0;
      x &= 31; y &= 31;
    }
    const ti = (y << 5) | x;
    return t.type[ti] === 11 ? 0 : t.st[ti];
  }
  rebuildSrc() {
    this.srcC = []; this.srcI = [];
    for (const c of this.chunks.values()) {
      if (c.srcN <= 0) continue;
      for (let i = 0; i < N; i++) if (isSrcT(c.type[i])) { this.srcC.push(c); this.srcI.push(i); }
    }
    this.srcDirty = false;
  }

  step() { this.redoN = 0; return this.stepCore(); }
  undoTick() {
    if (!this.hist.length) return false;
    const r = this.hist.pop(); this.recCount -= r.c.length;
    for (let k = r.c.length - 1; k >= 0; k--) { r.c[k].st[r.i[k]] = r.v[k]; r.c[k].ver = ++this.vc; }
    this.rng = r.rng; this.tick--; this.mods++;
    this.curC = r.actC; this.curI = r.actI; this.curGen++;
    for (let k = 0; k < this.curC.length; k++) this.curC[k].mark[this.curI[k]] = this.curGen;
    this.redoN++; return true;
  }
  redoTick() { if (!this.redoN) return false; const n = this.redoN; this.stepCore(); this.redoN = n - 1; return true; }
  stepCore() {
    if (this.srcDirty) this.rebuildSrc();
    const C = this.curC, I = this.curI, n = C.length;
    const rec = this.recOn && this.bigN === 0 ? { c: null, i: null, v: null, actC: C.slice(), actI: I.slice(), rng: this.rng } : null;
    const need = n * 4 + this.srcC.length * 2 + 16;
    if (this.opI.length < need) { const sz = Math.max(need, this.opI.length * 2); this.opI = new Int32Array(sz); this.opD = new Float64Array(sz); }
    this.opN = 0;
    for (let k = 0; k < n; k++) {
      const c = C[k], i = I[k], s = c.st[i];
      if (s <= 0) continue;
      const t = c.type[i], d = c.dir[i];
      if (s === Infinity) { this.bigCell(c, i, t, d); continue; }
      switch (t) {
        case 1:
          this.pushOp(c, i, -s); this.addOp(c, i, DX[d], DY[d], s); break;
        case 8:
          this.pushOp(c, i, -s); this.addOp(c, i, DX[d], DY[d], 1); break;
        case 9: {
          this.pushOp(c, i, -s);
          const k = this.binom(s);
          if (k > 0) this.addOp(c, i, DX[d], DY[d], k);
          break;
        }
        case 2:
          this.pushOp(c, i, -s); break;
        case 3: {
          const dd = d & 3, flip = d >> 2;
          const f = this.readSt(c, i, DX[dd], DY[dd]);
          const o = ((s > f) !== (flip === 1)) ? (dd + 1) & 3 : (dd + 3) & 3;
          this.pushOp(c, i, -s); this.addOp(c, i, DX[o], DY[o], s); break;
        }
        case 4: {
          this.pushOp(c, i, -s);
          const v = s - 1;
          if (v > 0) {
            const l = (d + 3) & 3, r = (d + 1) & 3;
            this.addOp(c, i, DX[l], DY[l], v);
            this.addOp(c, i, DX[d], DY[d], v);
            this.addOp(c, i, DX[r], DY[r], v);
          }
          break;
        }
        case 5:
          this.pushOp(c, i, -s); this.addOp(c, i, DX[d] * 2, DY[d] * 2, s); break;
        case 7: {
          const dd = d & 3; this.pushOp(c, i, -s); this.addOp(c, i, DX[dd], DY[dd], s); break;
        }
        case 12: {
          const dd = d & 3, f = this.readSt(c, i, DX[dd], DY[dd]);
          const rr = (dd + 1 + (d >> 2) * 2) & 3, ll = (dd + 3 - (d >> 2) * 2) & 3;
          this.pushOp(c, i, -s);
          if (f > 0 && f < Infinity) {
            const q = Math.floor(s / f), r = s - q * f;
            if (q > 0) this.addOp(c, i, DX[rr], DY[rr], q);
            if (r > 0) this.addOp(c, i, DX[ll], DY[ll], r);
          } else this.addOp(c, i, DX[ll], DY[ll], s);
          break;
        }
      }
    }
    const sc = this.srcC, si = this.srcI;
    for (let k = 0; k < sc.length; k++) {
      const q = sc[k], qi = si[k];
      if (q.type[qi] === 6) { const s6 = q.st[qi]; if (s6 === Infinity) this.pushBig(q, qi, -q.bg.get(qi)); else if (s6 > 0) this.pushOp(q, qi, -s6); { const sd = q.dir[qi] & 3; this.addOp(q, qi, DX[sd], DY[sd], 1); } }
      else { const dv = q.dir[qi], d = (dv & 4) ? (dv & 3) : (dv + 2) & 3; this.addOp(q, qi, DX[d], DY[d], 1); }
    }
    const ng = this.curGen + 1, nc = this.nextC, ni = this.nextI;
    nc.length = 0; ni.length = 0;
    const oc = this.opC, oi = this.opI, od = this.opD, m = this.opN, trk = this.track, dg = this.dgen;
    let rc = null, ri = null, rv = null;
    if (rec) { rc = new Array(m); ri = oi.slice(0, m); rv = new Float64Array(m); rec.c = rc; rec.i = ri; rec.v = rv; }
    const vc = ++this.vc, ov = [];
    for (let k = 0; k < m; k++) {
      const c = oc[k], i = oi[k], dv = od[k], st = c.st;
      if (rec) { rc[k] = c; rv[k] = st[i]; }
      if (trk && c.dg !== dg) { c.dg = dg; (c.sh || (c.sh = new Float64Array(N))).set(st); trk.push(c); }
      const o = st[i], v = o + dv; st[i] = v; c.ver = vc;
      if (v > MAXS) ov.push(c, i, o, dv);
      if (dv > 0 && PUSH[c.type[i]] && c.mark[i] !== ng) { c.mark[i] = ng; nc.push(c); ni.push(i); }
    }
    if (ov.length) {
      if (this.noBig) this.ovf = true;
      else for (let k = 0; k < ov.length; k += 4) {
        const c = ov[k], i = ov[k + 1], o = ov[k + 2];
        if (o === Infinity) c.bg.set(i, c.bg.get(i) + BigInt(ov[k + 3]));
        else if (c.st[i] !== Infinity) this.putBig(c, i, BigInt(c.st[i]));
      }
    }
    if (this.bopN) this.applyBig(ng, nc, ni, vc);
    this.curC = nc; this.curI = ni; this.nextC = C; this.nextI = I; this.curGen = ng;
    this.tick++; this.mods++;
    if (this.bigN > 0 && !this.noBig) { this.dropHist(); }
    else if (rec) {
      this.hist.push(rec); this.recCount += rec.c.length;
      let drop = 0;
      while (this.recCount > this.recMax && drop < this.hist.length - 1) this.recCount -= this.hist[drop++].c.length;
      if (drop) this.hist.splice(0, drop);
    }
    return m;
  }

  prune() {
    for (const [k, c] of this.chunks) if (c.isEmpty()) this.chunks.delete(k);
    for (const c of this.chunks.values()) c.nb.fill(null);
  }
  toData(share) {
    this.prune();
    const chunks = [];
    for (const c of this.chunks.values()) {
      chunks.push(share ? { cx: c.cx, cy: c.cy, type: c.type, dir: mergeDisp(c), st: c.st, bg: c.bg && c.bg.size ? c.bg : null } : { cx: c.cx, cy: c.cy, type: c.type.slice(), dir: mergeDisp(c), st: c.st.slice(), bg: c.bg && c.bg.size ? new Map(c.bg) : null });
    }
    return { chunks, tick: this.tick, rng: this.rng };
  }
  fromData(data) {
    this.clear();
    this.tick = data.tick || 0; this.rng = data.rng || 123456789;
    for (const d of data.chunks) {
      const c = this.getChunk(d.cx, d.cy, true);
      c.type.set(d.type); c.dir.set(d.dir); c.st.set(d.st);
      for (let i = 0; i < N; i++) {
        let t = c.type[i], q = c.dir[i];
        if (t === 7) { c.type[i] = t = 1; q = (q & 3) | 8; }
        c.disp[i] = (q >> 3) & 1; c.dir[i] = q & 7;
      }
      for (let i = 0; i < N; i++) {
        if (isSrcT(c.type[i])) c.srcN++;
        const v = c.st[i];
        if (v === Infinity) {
          const b = d.bg && d.bg.get(i);
          c.st[i] = 0;
          if (b) this.putBig(c, i, b);
        } else if (v > MAXS) { c.st[i] = 0; this.putBig(c, i, BigInt(v)); }
      }
    }
    this.srcDirty = true;
    for (const c of this.chunks.values()) for (let i = 0; i < N; i++) this.touch(c, i);
  }
  rebuildActive() {
    this.curGen++; this.curC = []; this.curI = []; this.nextC = []; this.nextI = [];
    for (const c of this.chunks.values()) for (let i = 0; i < N; i++) this.touch(c, i);
  }
  cellCount() {
    let n = 0;
    for (const c of this.chunks.values()) for (let i = 0; i < N; i++) if (c.type[i] !== 0 || c.st[i] > 0) n++;
    return n;
  }
}
function mergeDisp(c) {
  const r = c.dir.slice();
  for (let i = 0; i < N; i++) if (c.disp[i]) r[i] |= 8;
  return r;
}
function isSrcT(t) { return t === 6 || t === 10; }



const FLAT_MAX = 24e6;
const FPUSH = new Uint8Array(256);
for (let i = 0; i < PUSH.length; i++) FPUSH[i] = PUSH[i];

const DXs = [0, 1, 0, -1], DYs = [-1, 0, 1, 0];
function fTg(NB, id, dx, dy) {
  const i = id & 1023, x = (i & 31) + dx, y = (i >> 5) + dy;
  if (((x | y) & -32) === 0) return (id & -1024) | (y << 5) | x;
  return (NB[(id >> 10) * 9 + ((y >> 5) + 1) * 3 + (x >> 5) + 1] << 10) | ((y & 31) << 5) | (x & 31);
}

class FlatSim {
  static compile(world) {
    const KEY = (cx, cy) => (cx + 33554432) * 67108864 + (cy + 33554432);
    const real = [], map = new Map();
    for (const c of world.chunks.values()) { map.set(KEY(c.cx, c.cy), real.length); real.push(c); }
    if (!real.length) return null;
    const cxs = real.map(c => c.cx), cys = real.map(c => c.cy);
    for (let k = 0, n = real.length; k < n; k++) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const key = KEY(cxs[k] + dx, cys[k] + dy);
        if (!map.has(key)) { map.set(key, cxs.length); cxs.push(cxs[k] + dx); cys.push(cys[k] + dy); }
      }
      if (cxs.length * 1024 > FLAT_MAX) return null;
    }
    const slots = cxs.length, total = slots * 1024, f = new FlatSim();
    f.CX = Int32Array.from(cxs); f.CY = Int32Array.from(cys);
    const NB = f.NB = new Int32Array(slots * 9).fill(-1);
    for (let k = 0; k < slots; k++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const q = map.get(KEY(cxs[k] + dx, cys[k] + dy));
      if (q !== undefined) NB[k * 9 + (dy + 1) * 3 + dx + 1] = q;
    }
    const buf = new ArrayBuffer(total * 16); f.F = new Float64Array(buf); f.U = new Uint32Array(buf);
    const U = f.U, F = f.F;
    for (let k = 0; k < real.length; k++) {
      const c = real[k], base = k * 1024;
      for (let i = 0; i < 1024; i++) { F[(base + i) << 1] = c.st[i]; U[((base + i) << 2) + 2] = c.type[i] | (c.dir[i] << 8); }
    }
    f.SH = new Float64Array(total); for (let id = 0; id < total; id++) f.SH[id] = F[id << 1];
    f.win = new Int32Array(1 << 20); f.wn = 0; f.xs = new Int32Array(4096); f.xn = 0;
    f.real = real.length; f.slots = slots;
    const src = [], cur = [];
    for (let id = 0, e = real.length * 1024; id < e; id++) {
      const t = U[(id << 2) + 2] & 255;
      if (t === 6 || t === 10) src.push(id);
      if (FPUSH[t] && F[id << 1] > 0) cur.push(id);
    }
    f.src = Int32Array.from(src);
    f.cur = Int32Array.from(cur); f.n = cur.length;
    f.nxt = new Int32Array(Math.max(1024, cur.length * 2));
    f.opId = new Int32Array(1024); f.opD = new Float64Array(1024);
    f.gen = 1; f.tick = world.tick; f.rng = world.rng;
    for (const id of cur) U[(id << 2) + 3] = f.gen;
    f.worldChunks = real;
    return f;
  }

  next() { let x = this.rng | 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.rng = x; return x >>> 0; }
  binom(n) {
    if (n <= 64) { let k = 0; for (let j = 0; j < n; j++) if (this.next() >>> 31) k++; return k; }
    const u1 = (this.next() + 1) / 4294967297, u2 = this.next() / 4294967296;
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.283185307179586 * u2);
    return Math.max(0, Math.min(n, Math.round(n / 2 + z * Math.sqrt(n) / 2)));
  }

  step() {
    const F = this.F, U = this.U, NB = this.NB, cur = this.cur, n = this.n, src = this.src;
    const need = n * 4 + src.length * 2 + 16;
    if (this.opId.length < need) { const sz = Math.max(need, this.opId.length * 2); this.opId = new Int32Array(sz); this.opD = new Float64Array(sz); }
    const oi = this.opId, od = this.opD;
    let m = 0;
    this.addWin(cur, n); this.addWin(src, src.length);
    for (let k = 0; k < n; k++) {
      const id = cur[k], s = F[id << 1];
      if (s <= 0) continue;
      const meta = U[(id << 2) + 2], t = meta & 255, d = meta >>> 8;
      switch (t) {
        case 1: {
          oi[m] = id; od[m++] = -s;
          const g = fTg(NB, id, DXs[d], DYs[d]);
          if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = s; }
          break;
        }
        case 7: {
          oi[m] = id; od[m++] = -s;
          const g = fTg(NB, id, DXs[d & 3], DYs[d & 3]);
          if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = s; }
          break;
        }
        case 5: {
          oi[m] = id; od[m++] = -s;
          const g = fTg(NB, id, DXs[d] * 2, DYs[d] * 2);
          if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = s; }
          break;
        }
        case 2:
          oi[m] = id; od[m++] = -s;
          break;
        case 8: {
          oi[m] = id; od[m++] = -s;
          const g = fTg(NB, id, DXs[d], DYs[d]);
          if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = 1; }
          break;
        }
        case 9: {
          oi[m] = id; od[m++] = -s;
          const q = this.binom(s);
          if (q > 0) { const g = fTg(NB, id, DXs[d], DYs[d]); if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = q; } }
          break;
        }
        case 3: {
          const dd = d & 3, rg = fTg(NB, id, DXs[dd], DYs[dd]), f = (U[(rg << 2) + 2] & 255) === 11 ? 0 : F[rg << 1];
          const o = ((s > f) !== ((d >> 2) === 1)) ? (dd + 1) & 3 : (dd + 3) & 3;
          oi[m] = id; od[m++] = -s;
          const g = fTg(NB, id, DXs[o], DYs[o]);
          if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = s; }
          break;
        }
        case 4: {
          oi[m] = id; od[m++] = -s;
          const v = s - 1;
          if (v > 0) {
            let g = fTg(NB, id, DXs[(d + 3) & 3], DYs[(d + 3) & 3]);
            if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = v; }
            g = fTg(NB, id, DXs[d], DYs[d]);
            if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = v; }
            g = fTg(NB, id, DXs[(d + 1) & 3], DYs[(d + 1) & 3]);
            if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = v; }
          }
          break;
        }
        case 12: {
          const dd = d & 3, rg = fTg(NB, id, DXs[dd], DYs[dd]), f = (U[(rg << 2) + 2] & 255) === 11 ? 0 : F[rg << 1];
          const rr = (dd + 1 + (d >> 2) * 2) & 3, ll = (dd + 3 - (d >> 2) * 2) & 3;
          oi[m] = id; od[m++] = -s;
          if (f > 0) {
            const q = Math.floor(s / f), r = s - q * f;
            if (q > 0) { const g = fTg(NB, id, DXs[rr], DYs[rr]); if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = q; } }
            if (r > 0) { const g = fTg(NB, id, DXs[ll], DYs[ll]); if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = r; } }
          } else { const g = fTg(NB, id, DXs[ll], DYs[ll]); if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = s; } }
          break;
        }
      }
    }
    for (let k = 0; k < src.length; k++) {
      const id = src[k], meta = U[(id << 2) + 2];
      if ((meta & 255) === 6) {
        const s6 = F[id << 1];
        if (s6 > 0) { oi[m] = id; od[m++] = -s6; }
        const g = fTg(NB, id, DXs[(meta >>> 8) & 3], DYs[(meta >>> 8) & 3]);
        if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = 1; }
      } else {
        const dv = meta >>> 8, dd = (dv & 4) ? (dv & 3) : (dv + 2) & 3;
        const g = fTg(NB, id, DXs[dd], DYs[dd]);
        if ((U[(g << 2) + 2] & 255) !== 11) { oi[m] = g; od[m++] = 1; }
      }
    }
    const ng = this.gen + 1;
    if (this.nxt.length < m + 16) this.nxt = new Int32Array(Math.max(m + 16, this.nxt.length * 2));
    const nxt = this.nxt;
    let nn = 0, ov = null;
    for (let k = 0; k < m; k++) {
      const id = oi[k], dv = od[k], v = F[id << 1] + dv;
      F[id << 1] = v;
      if (v > MAXS) ov = true;
      if (dv > 0) {
        if (FPUSH[U[(id << 2) + 2] & 255] !== 0) { if (U[(id << 2) + 3] !== ng) { U[(id << 2) + 3] = ng; nxt[nn++] = id; } }
        else { if (this.xn === this.xs.length) this.growX(); this.xs[this.xn++] = id; }
      }
    }
    if (ov) this.ovf = true;
    this.nxt = cur; this.cur = nxt; this.n = nn; this.gen = ng; this.tick++;
    return true;
  }

  addWin(a, n) {
    if (this.wn + n > this.win.length) { const w2 = new Int32Array(Math.max(this.win.length * 2, this.wn + n)); w2.set(this.win.subarray(0, this.wn)); this.win = w2; }
    this.win.set(a.subarray(0, n), this.wn); this.wn += n;
  }
  growX() { const x = new Int32Array(this.xs.length * 2); x.set(this.xs); this.xs = x; }
  emit(list, n, out) {
    const F = this.F, SH = this.SH, CX = this.CX, CY = this.CY;
    for (let k = 0; k < n; k++) {
      const id = list[k], v = F[id << 1];
      if (v === SH[id]) continue;
      SH[id] = v;
      if (out.n === out.cap) out.grow();
      const q = out.n++, sl = id >> 10;
      out.cx[q] = CX[sl]; out.cy[q] = CY[sl]; out.idx[q] = id & 1023; out.val[q] = v;
    }
  }
  collect(out) {
    this.emit(this.win, this.wn, out); this.emit(this.cur, this.n, out); this.emit(this.xs, this.xn, out);
    this.wn = 0; this.xn = 0;
    if (this.win.length > (1 << 24)) this.win = new Int32Array(1 << 20);
  }

  writeBack(world) {
    const F = this.F, CX = this.CX, CY = this.CY;
    for (let sl = 0; sl < this.slots; sl++) {
      let c = sl < this.real ? this.worldChunks[sl] : null;
      for (let i = 0; i < 1024; i++) {
        const v = F[((sl << 10) + i) << 1];
        if (v === 0 && !c) continue;
        if (!c) { c = world.getChunk(CX[sl], CY[sl], true); if (!c) break; }
        c.st[i] = v;
      }
    }
    world.tick = this.tick; world.rng = this.rng; world.srcDirty = true;
    world.rebuildActive();
  }
}

