'use strict';
const SNOW = { on: false, cv: null, cx: null, w: 0, h: 0, cs: 2, occ: null, solid: null, solid2: null, inq: null, q: [], qh: 0, parts: [], count: 0, ptr: { x: -999, y: -999, vx: 0, vy: 0 }, mv: { x: 0, y: 0 }, raf: 0, dirty: true, dirtyT: 0, seeded: false, t0: 0, scr: '', store: {}, sd: 0, amb: 0, sl: new WeakMap(), tk: 0, last: 0, acc: 0, wind: 0, img: null, nz: null, rgb: null };

function snowNoise(x) {
  if (!SNOW.nz) { SNOW.nz = new Float32Array(256); for (let i = 0; i < 256; i++) SNOW.nz[i] = Math.random(); }
  const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f), a = SNOW.nz[i & 255], b = SNOW.nz[(i + 1) & 255];
  return a + (b - a) * t;
}
function snowCap(x) {
  const a = snowNoise(x / 17), b = snowNoise(x / 55 + 100);
  return 2 + (a * a * 15 + b * 7 + snowNoise(x / 5 + 50) * 1.5) | 0;
}
function snowFree(S, x, y) {
  if (y < 0) return x >= 0 && x < S.w;
  if (x < 0 || x >= S.w || y >= S.h) return false;
  const i = y * S.w + x;
  return !S.occ[i] && !S.solid[i];
}
function snowDepth(S, x, y, max) {
  let n = 0;
  while (n < max && (y + n >= S.h || snowFree(S, x, y + n))) n++;
  return n;
}
function snowPush(S, x, y) {
  if (x < 0 || y < 0 || x >= S.w || y >= S.h) return;
  const i = y * S.w + x;
  if (!S.occ[i] || S.inq[i]) return;
  S.inq[i] = 1; S.q.push(i);
}
function snowWake(S, x, y) {
  snowPush(S, x, y - 1); snowPush(S, x - 1, y - 1); snowPush(S, x + 1, y - 1); snowPush(S, x - 1, y); snowPush(S, x + 1, y);
}
function snowSettle(S, x, y, mode) {
  const { w, h } = S;
  let k, lim = 70;
  if (mode === 0) {
    const L = snowNoise(x * 0.018 + 7.3), r = Math.random();
    k = r < 0.45 + L * 0.3 ? 1 : r < 0.9 ? 2 : 3;
    if (k === 1) lim = 3 + (Math.random() * 16 | 0);
    let n = 0; const cap = snowCap(x);
    while (n <= cap && y + 1 + n < h && S.occ[(y + 1 + n) * w + x]) n++;
    if (n >= cap) { k = 1; lim = 14; }
  } else if (mode === 2) { k = 1; lim = 1 + (Math.random() * 5 | 0); }
  else k = Math.random() < 0.82 ? 2 : 3;
  for (let s = 0; s < lim; s++) {
    while (y + 1 < h && snowFree(S, x, y + 1)) y++;
    if (y + 1 >= h) return -1;
    let dl = 0, dr = 0;
    if (snowFree(S, x - 1, y)) dl = snowDepth(S, x - 1, y, 6);
    if (snowFree(S, x + 1, y)) dr = snowDepth(S, x + 1, y, 6);
    const okl = dl >= k, okr = dr >= k;
    if (!okl && !okr) break;
    let dir;
    if (okl && okr) dir = dl === dr ? (Math.random() < 0.5 + S.wind * 3 ? 1 : -1) : (dl > dr ? -1 : 1);
    else dir = okl ? -1 : 1;
    x += dir;
  }
  while (y + 1 < h && snowFree(S, x, y + 1)) y++;
  if (y + 1 >= h || S.ceil[y * w + x]) return -1;
  if (mode === 0) {
    let n = 0; const cap = snowCap(x);
    while (n <= cap + 3 && y + 1 + n < h && S.occ[(y + 1 + n) * w + x]) n++;
    if (n > cap + 2) return -1;
  }
  return y * w + x;
}
function snowLand(S, x, y) {
  while (y > 0 && !snowFree(S, x, y)) y--;
  if (!snowFree(S, x, y)) return;
  for (let j = 1; j <= 6; j++) if (!snowFree(S, x, y - j) && y - j >= 0) return;
  const i = snowSettle(S, x, y, 0);
  if (i < 0) return;
  S.occ[i] = 1; S.count++;
  snowPush(S, i % S.w, i / S.w | 0);
}
function snowResize() {
  const cs = SNOW.cs, w = Math.ceil(innerWidth / cs), h = Math.ceil(innerHeight / cs);
  SNOW.cv.width = w; SNOW.cv.height = h; SNOW.w = w; SNOW.h = h;
  SNOW.ceil = new Uint8Array(w * h); SNOW.occ = new Uint8Array(w * h); SNOW.solid = new Uint8Array(w * h); SNOW.solid2 = new Uint8Array(w * h); SNOW.inq = new Uint8Array(w * h);
  SNOW.store = {}; SNOW.scr = ''; SNOW.q = []; SNOW.qh = 0; SNOW.parts.length = 0; SNOW.count = 0; SNOW.dirty = true; SNOW.seeded = false; SNOW.t0 = performance.now() + 700;
  SNOW.img = SNOW.cx.createImageData(w, h);
}
function snowFillRect(S, r, rad, buf) {
  const { w, h, cs } = S;
  const x0 = Math.max(0, Math.floor(r.left / cs)), x1 = Math.min(w - 1, Math.ceil(r.right / cs) - 1), y0 = Math.max(0, Math.floor(r.top / cs)), y1 = Math.min(h - 1, Math.ceil(r.bottom / cs) - 1);
  const R = Math.min(rad / cs, (r.width / cs) / 2, (r.height / cs) / 2), top = r.top / cs, bot = r.bottom / cs;
  for (let y = y0; y <= y1; y++) {
    let inset = 0;
    const dt = y + 0.5 - top, db = bot - (y + 0.5);
    if (R > 0.5) { const d = Math.min(dt, db); if (d < R) { const q = R - d; inset = Math.ceil(R - Math.sqrt(Math.max(0, R * R - q * q))); } }
    const a = Math.max(x0, x0 + inset), b = Math.min(x1, x1 - inset);
    if (b >= a) buf.fill(1, y * w + a, y * w + b + 1);
  }
}
function snowVisible(el) {
  for (let p = el; p; p = p.parentElement) if (p.hidden) return false;
  const c = getComputedStyle(el);
  return c.visibility !== 'hidden' && c.display !== 'none';
}
function snowCeil() {
  const S = SNOW, { w, h, cs, ceil } = S;
  ceil.fill(0);
  const h1 = document.querySelector('.screen:not([hidden]) h1');
  if (!h1 || !snowVisible(h1)) return;
  const r = document.createRange(); r.selectNodeContents(h1);
  for (const q of r.getClientRects()) {
    const x0 = Math.max(0, Math.floor(q.left / cs)), x1 = Math.min(w - 1, Math.ceil(q.right / cs)), y0 = Math.max(0, Math.floor(q.top / cs)), y1 = Math.min(h - 1, Math.ceil(q.bottom / cs));
    for (let y = y0; y <= y1; y++) ceil.fill(1, y * w + x0, y * w + x1 + 1);
  }
}
function snowMask() {
  const S = SNOW, { w, h } = S, buf = S.solid2, occ0 = S.occ;
  buf.fill(0);
  for (const el of document.querySelectorAll('.screen:not([hidden]) :is(.btn, .wcard, .card)')) {
    if (el.parentElement && el.parentElement.closest('.card, .wcard, .btn')) continue;
    let r = el.getBoundingClientRect();
    if (r.width < 50 || r.height < 18 || r.bottom < 0 || r.top > innerHeight || !snowVisible(el)) continue;
    const ow = el.offsetWidth, oh = el.offsetHeight;
    if (ow && oh && (Math.abs(r.width - ow) > 0.5 || Math.abs(r.height - oh) > 0.5) && r.width / ow < 1.3 && r.width / ow > 0.7) {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      r = { left: cx - ow / 2, right: cx + ow / 2, top: cy - oh / 2, bottom: cy + oh / 2, width: ow, height: oh };
    }
    const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    snowFillRect(S, r, rad, buf);
  }
  snowCeil();
  const cl = S.ceil;
  for (let i = 0; i < occ0.length; i++) if (occ0[i] && cl[i]) { occ0[i] = 0; S.count--; }
  let diff = false;
  for (let i = 0; i < buf.length; i++) if (buf[i] !== S.solid[i]) { diff = true; break; }
  S.dirty = false;
  if (!diff) { const { occ: o0, solid: s0 } = S; for (let i = 0; i < o0.length; i++) if (o0[i] && s0[i]) { o0[i] = 0; S.count--; } return; }
  const t = S.solid; S.solid = S.solid2; S.solid2 = t;
  const { occ, solid } = S;
  for (let i = 0; i < occ.length; i++) if (occ[i]) { if (solid[i]) { occ[i] = 0; S.count--; } else if (!S.inq[i]) { S.inq[i] = 1; S.q.push(i); } }
}
function snowMark() {
  if (SNOW.dirtyT) return;
  SNOW.dirtyT = setTimeout(() => { SNOW.dirtyT = 0; SNOW.dirty = true; }, 120); setTimeout(() => { SNOW.dirty = true; }, 450);
}
function snowSmooth(S, st, ya, yb) {
  const { w, h, occ, solid } = S;
  const sx = [], sb = [], sn = [], first = new Int32Array(w + 1);
  for (let x = 0; x < w; x++) {
    first[x] = sx.length;
    for (let y = Math.max(1, ya === undefined ? 1 : ya); y < (yb === undefined ? h : Math.min(h, yb)); y++) {
      if (!solid[y * w + x] || solid[(y - 1) * w + x]) continue;
      let n = 0, yy = y - 1;
      while (yy >= 0 && occ[yy * w + x]) { n++; yy--; }
      sx.push(x); sb.push(y); sn.push(n);
    }
  }
  first[w] = sx.length;
  const seg = (x, b) => {
    if (x < 0 || x >= w) return -1;
    let best = -1, bd = 3;
    for (let k = first[x]; k < first[x + 1]; k++) { const d = Math.abs(sb[k] - b); if (d < bd) { bd = d; best = k; } }
    return best;
  };
  const topAt = (x, b) => { const i = seg(x, b); return i < 0 ? b : sb[i] - sn[i]; };
  const RE = 7, out = new Int16Array(sx.length);
  for (let k = 0; k < sx.length; k++) {
    const x = sx[k], b = sb[k], T = b - sn[k];
    const avg = (2 * T + topAt(x - 1, b) + topAt(x + 1, b)) / 4;
    let v = Math.floor(b - (T + (avg - T) * st) + 0.5);
    let eL = 0, cb = b;
    for (let i = 1; i <= RE; i++) { const j = seg(x - i, cb); if (j < 0) break; cb = sb[j]; eL = i; }
    let eR = 0; cb = b;
    for (let i = 1; i <= RE; i++) { const j = seg(x + i, cb); if (j < 0) break; cb = sb[j]; eR = i; }
    const e = Math.min(eL, eR);
    if (e < RE) v = Math.min(v, Math.round(RE * Math.sqrt(1 - ((RE - e) / RE) ** 2)));
    out[k] = Math.max(0, v);
  }
  for (let k = 0; k < sx.length; k++) {
    const l = seg(sx[k] - 1, sb[k]), r = seg(sx[k] + 1, sb[k]);
    if (l < 0 || r < 0) { const o = l >= 0 ? l : r; if (o >= 0 && out[k] > out[o] + 1) out[k] = out[o] + 1; continue; }
    const hi = Math.max(out[l], out[r]), lo = Math.min(out[l], out[r]);
    if (out[k] > hi + 1) out[k] = hi + 1; else if (out[k] < lo - 1) out[k] = lo - 1;
  }
  for (let k = 0; k < sx.length; k++) {
    const x = sx[k], b = sb[k], n = sn[k];
    let free = 0; while (free < 40 && b - 1 - free >= 0 && !solid[(b - 1 - free) * w + x] && !S.ceil[(b - 1 - free) * w + x]) free++;
    const m = Math.max(0, Math.min(free, out[k]));
    if (m < n) for (let y = b - n; y < b - m; y++) { if (occ[y * w + x]) { occ[y * w + x] = 0; S.count--; } }
    else if (m > n) for (let y = b - m; y < b - n; y++) { if (!occ[y * w + x]) { occ[y * w + x] = 1; S.count++; } }
  }
}
function snowScreen() {
  const S = SNOW, el = document.querySelector('.screen:not([hidden])'), id = el ? el.id : '';
  if (id === S.scr) return;
  if (S.scr && S.occ) S.store[S.scr] = S.occ.slice();
  S.scr = id;
  S.occ.fill(0); S.count = 0; S.q.length = 0; S.qh = 0; S.inq.fill(0); S.sd = 0;
  const st = S.store[id];
  if (st) { S.occ.set(st); S.seeded = true; S.dirty = true; for (let i = 0; i < st.length; i++) if (st[i]) S.count++; }
  else { S.seeded = false; S.t0 = performance.now() + 350; S.dirty = true; }
}
function snowScroll() {
  const S = SNOW, { w, h, occ, solid } = S, d = Math.trunc(S.sd / S.cs);
  S.sd -= d * S.cs;
  if (!d) return;
  const n = Math.min(h, Math.abs(d));
  if (d > 0) { occ.copyWithin(0, n * w); occ.fill(0, (h - n) * w); solid.copyWithin(0, n * w); solid.fill(0, (h - n) * w); }
  else { occ.copyWithin(n * w, 0, (h - n) * w); occ.fill(0, 0, n * w); solid.copyWithin(n * w, 0, (h - n) * w); solid.fill(0, 0, n * w); }
  S.q.length = 0; S.qh = 0; S.inq.fill(0);
  let c = 0; for (let i = 0; i < occ.length; i++) if (occ[i]) c++;
  S.count = c;
  snowMask();
  if (S.seeded) { if (d > 0) snowSeed(h - n - 2, h); else snowSeed(0, n + 2); }
}
function snowSeed(ya, yb) {
  const S = SNOW, { w, h, solid, occ } = S, reg = ya !== undefined;
  S.seeded = true;
  if (!reg) { ya = 0; yb = h; }
  const tops = [];
  for (let x = 0; x < w; x++) for (let y = Math.max(1, ya); y < Math.min(h - 1, yb); y++) if (solid[y * w + x] && !solid[(y - 1) * w + x]) { tops.push(x); break; }
  if (!tops.length) return;
  const n = tops.length * 30;
  for (let i = 0; i < n; i++) {
    const x = tops[Math.random() * tops.length | 0] + ((Math.random() * 21 | 0) - 10);
    if (x < 0 || x >= w) continue;
    if (Math.random() * 20 > snowCap(x) * 1.1) continue;
    let y = reg ? Math.max(0, ya - 1) : 0;
    if (!snowFree(S, x, y)) continue;
    while (y + 1 < h && snowFree(S, x, y + 1)) y++;
    if (y + 1 >= h || y < ya - 1) continue;
    snowLand(S, x, y);
  }
  for (let r = 0; r < (reg ? 4 : 5); r++) snowSmooth(S, 0.6, reg ? ya : undefined, reg ? yb + 2 : undefined);
  if (reg) return;
  const m = Math.min(380, innerWidth * innerHeight / 4500) * 0.8 | 0;
  for (let i = 0; i < m; i++) snowSpawn(S, Math.random() * h);
}
function snowSpawn(S, y) {
  const x = Math.random() * S.w, big = Math.random() < 0.14;
  if (!snowFree(S, x | 0, y | 0)) return;
  S.parts.push({ x, y, vx: 0, vy: 0.1, ty: 0.15 + Math.random() * 0.15, ph: Math.random() * 6.28, fr: 0.012 + Math.random() * 0.02, am: 0.04 + Math.random() * 0.08, big, a: 1 });
  S.amb++;
}
function snowStep() {
  const S = SNOW, { w, h, occ, solid } = S;
  if (S.tk % 6 === 0) snowScreen();
  if (S.sd && Math.abs(S.sd) >= S.cs) snowScroll();
  if (S.dirty) snowMask();
  if (S.tk % 6 === 3 && document.getAnimations().some(a => a.playState === 'running')) S.dirty = true;
  if (!S.seeded && performance.now() > S.t0) { snowMask(); snowSeed(); }
  S.tk++;
  if (S.tk % 20 === 0) snowSmooth(S, 0.22);
  S.wind = Math.sin(S.tk * 0.0011) * 0.04 + Math.sin(S.tk * 0.0029 + 1.7) * 0.025;
  if (S.tk % 10 === 0) { let a = 0; for (const q of S.parts) if (q.a) a++; S.amb = a; }
  const tgt = Math.min(420, innerWidth * innerHeight / 3400);
  if (S.amb < tgt && S.parts.length < 1500) { const k = S.amb < tgt * 0.6 ? 3 : 1; for (let j = 0; j < k; j++) if (Math.random() < 0.24) snowSpawn(S, -2); }
  const pt = S.ptr, mv = S.mv;
  mv.x += (pt.vx / S.cs - mv.x) * 0.4; mv.y += (pt.vy / S.cs - mv.y) * 0.4; pt.vx *= 0.5; pt.vy *= 0.5;
  const hit = pt.x > -50, R = 5.5, px = pt.x / S.cs, py = pt.y / S.cs, sp = Math.hypot(mv.x, mv.y);
  if (hit) {
    const fling = Math.min(1, Math.max(0, (sp - 2.2) / 3));
    const qx = S.pp ? S.pp.x : px, qy = S.pp ? S.pp.y : py, dist = Math.hypot(px - qx, py - qy), steps = Math.max(1, Math.min(12, Math.ceil(dist / 3)));
    for (let st = 1; st <= steps; st++) {
      const cx0 = qx + (px - qx) * st / steps, cy0 = qy + (py - qy) * st / steps;
      const x0 = Math.max(0, Math.floor(cx0 - R)), x1 = Math.min(w - 1, Math.ceil(cx0 + R)), y0 = Math.max(0, Math.floor(cy0 - R)), y1 = Math.min(h - 1, Math.ceil(cy0 + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x;
        if (!occ[i]) continue;
        const dx = x + 0.5 - cx0, dy = y + 0.5 - cy0, dd = dx * dx + dy * dy;
        if (dd > R * R) continue;
        const d = Math.sqrt(dd) || 0.01;
        let nx = dx / d, ny = dy / d;
        if (sp > 0.3) { nx = nx * 0.5 + mv.x / sp * 0.5; ny = ny * 0.5 + mv.y / sp * 0.5; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; }
        occ[i] = 0; S.count--;
        snowWake(S, x, y);
        if (Math.random() < fling) {
          S.parts.push({ x: x + 0.5, y: y + 0.5, vx: mv.x * (0.45 + Math.random() * 0.3) + (Math.random() - 0.5) * 0.3, vy: mv.y * (0.45 + Math.random() * 0.3) - 0.15 - Math.random() * 0.3, ty: 0.14 + Math.random() * 0.12, ph: Math.random() * 6.28, fr: 0.015, am: 0.05, big: false });
          continue;
        }
        let placed = false;
        for (let a = 0; a < 6 && !placed; a++) {
          const k = R + 1.2 + a * 0.8, tx = Math.round(cx0 + nx * k + (Math.random() - 0.5) * 1.5), ty = Math.round(cy0 + ny * k);
          if (snowFree(S, tx, ty) && ty >= 0) { occ[ty * w + tx] = 1; S.count++; snowPush(S, tx, ty); placed = true; }
        }
        if (!placed) S.parts.push({ x: x + 0.5, y: y + 0.5, vx: nx * 0.1, vy: -0.05, ty: 0.16, ph: Math.random() * 6.28, fr: 0.015, am: 0.05, big: false });
      }
    }
    S.pp = { x: px, y: py };
  } else S.pp = null;
  const P = S.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p.vx += (Math.sin(S.tk * p.fr + p.ph) * p.am + S.wind - p.vx) * 0.04;
    p.vy += (p.ty - p.vy) * 0.03;
    if (hit) {
      const dx = p.x - px, dy = p.y - py, rr = R + 0.7;
      if (dx * dx + dy * dy < rr * rr) {
        const d = Math.sqrt(dx * dx + dy * dy) || 0.01, nx = dx / d, ny = dy / d;
        p.x = px + nx * rr; p.y = py + ny * rr;
        const rel = (mv.x - p.vx) * nx + (mv.y - p.vy) * ny;
        if (rel > 0) { p.vx += nx * rel * 0.9; p.vy += ny * rel * 0.9; }
      }
    }
    const sv = Math.hypot(p.vx, p.vy); if (sv > 2.6) { p.vx *= 2.6 / sv; p.vy *= 2.6 / sv; }
    const ox = Math.floor(p.x), oy = Math.floor(p.y);
    const nx = p.x + p.vx, ny = p.y + p.vy, cx = Math.floor(nx), cy = Math.floor(ny);
    if (cy >= h - 1 || cx < -8 || cx > w + 8 || ny < -12) { P[i] = P[P.length - 1]; P.pop(); continue; }
    if (cy < 0 || cx < 0 || cx >= w) { p.x = nx; p.y = ny; continue; }
    if (snowFree(S, cx, cy)) { p.x = nx; p.y = ny; continue; }
    if (oy >= 0 && ox >= 0 && ox < w && !snowFree(S, ox, oy)) { P[i] = P[P.length - 1]; P.pop(); continue; }
    const vert = cy !== oy && !snowFree(S, ox, cy), side = cx !== ox && !snowFree(S, cx, oy);
    if (side && !vert) { p.vx = -p.vx * 0.3; p.x += p.vx; p.y = ny; continue; }
    if (p.vy < 0 && cy < oy) { p.vy = 0.02; p.y = oy + 0.5; continue; }
    P[i] = P[P.length - 1]; P.pop();
    snowLand(S, ox, oy);
    if (p.big) { const bx = ox + (Math.random() < 0.5 ? -1 : 1); if (snowFree(S, bx, oy)) snowLand(S, bx, oy); }
  }
  let budget = 2600;
  while (S.qh < S.q.length && budget-- > 0) {
    const i = S.q[S.qh++]; S.inq[i] = 0;
    if (!occ[i]) continue;
    const x = i % w, y = i / w | 0;
    occ[i] = 0;
    const r = y >= h - 1 ? -1 : snowSettle(S, x, y, 1);
    if (r < 0) { S.count--; snowWake(S, x, y); continue; }
    occ[r] = 1;
    if (r !== i) { snowWake(S, x, y); snowPush(S, r % w, r / w | 0); }
  }
  if (S.qh > 4096) { S.q = S.q.slice(S.qh); S.qh = 0; }
  else if (S.qh >= S.q.length) { S.q.length = 0; S.qh = 0; }
  for (let x = 0; x < w; x++) { const i = (h - 1) * w + x; if (occ[i]) { occ[i] = 0; S.count--; } }
}
function snowDraw() {
  const S = SNOW, { w, h, occ, cx } = S, d = S.img.data, c = S.rgb;
  d.fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w; x < w; x++, i++) {
      if (!occ[i]) continue;
      const u1 = y > 0 && occ[i - w], u2 = y > 1 && occ[i - 2 * w], u3 = y > 2 && occ[i - 3 * w];
      const t = !u1 ? 0 : !u2 ? 1 : !u3 ? 2 : 3, k = c.t[t], o = i * 4, j = ((x * 7 + y * 13) & 3) - 1;
      d[o] = k[0] + j; d[o + 1] = k[1] + j; d[o + 2] = k[2] + j; d[o + 3] = 255;
    }
  }
  for (const p of S.parts) {
    const x = Math.floor(p.x), y = Math.floor(p.y);
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const o = (y * w + x) * 4, f = c.f;
    d[o] = f[0]; d[o + 1] = f[1]; d[o + 2] = f[2]; d[o + 3] = 255;
    if (p.big && x + 1 < w) { d[o + 4] = f[0]; d[o + 5] = f[1]; d[o + 6] = f[2]; d[o + 7] = 255; }
  }
  cx.putImageData(S.img, 0, 0);
}
function snowColor() {
  const dark = typeof effectiveDark === 'function' && effectiveDark();
  SNOW.rgb = dark
    ? { f: [255, 255, 255], t: [[250, 253, 255], [232, 240, 250], [214, 226, 242], [196, 211, 232]] }
    : { f: [96, 150, 220], t: [[236, 245, 255], [200, 223, 247], [180, 207, 238], [160, 191, 228]] };
}
function snowLoop(t) {
  SNOW.raf = 0;
  if (!SNOW.on) return;
  const dt = Math.min(50, t - (SNOW.last || t)); SNOW.last = t;
  SNOW.acc += dt;
  let n = 0;
  while (SNOW.acc >= 16.6 && n < 3) { snowStep(); SNOW.acc -= 16.6; n++; }
  if (n === 3) SNOW.acc = 0;
  if (n) snowDraw();
  SNOW.raf = requestAnimationFrame(snowLoop);
}
function snowPxSync(want) {
  if (want === SNOW.on) return;
  SNOW.on = want; SNOW.cv.hidden = !want;
  if (want) { snowColor(); if (!SNOW.occ || SNOW.cv.width !== Math.ceil(innerWidth / SNOW.cs)) snowResize(); SNOW.dirty = true; SNOW.last = 0; SNOW.acc = 0; if (!SNOW.raf) SNOW.raf = requestAnimationFrame(snowLoop); }
  else { cancelAnimationFrame(SNOW.raf); SNOW.raf = 0; SNOW.parts.length = 0; }
}
