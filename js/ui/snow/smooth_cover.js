'use strict';
const SMC = { map: new WeakMap(), list: [], obst: [], tk: 0 };
const SMC_STEP = 2, SMC_EDGE = 18;

function smcEls() {
  const out = [];
  for (const el of document.querySelectorAll('.screen:not([hidden]) :is(.btn, .wcard, .card)')) {
    if (el.parentElement && el.parentElement.closest('.card, .wcard, .btn')) continue;
    let r = el.getBoundingClientRect();
    if (r.width < 50 || r.height < 18 || r.bottom < -40 || r.top > SM.h + 40) continue;
    const ow = el.offsetWidth, oh = el.offsetHeight;
    if (ow && oh && (Math.abs(r.width - ow) > 0.5 || Math.abs(r.height - oh) > 0.5) && r.width / ow < 1.3 && r.width / ow > 0.7) {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      r = { left: cx - ow / 2, right: cx + ow / 2, top: cy - oh / 2, bottom: cy + oh / 2, width: ow, height: oh };
    }
    out.push([el, r]);
  }
  return out;
}
function smcMake(el, n) {
  const seed = Math.random() * 500;
  const s = { el, n, h: new Float32Array(n), cap: new Float32Array(n), room: new Float32Array(n), nc: new Float32Array(n), x0: 0, x1: 0, top: 0, bottom: 0, w: 0, rad: 0, seed, fresh: true };
  for (let i = 0; i < n; i++) { const a = smNoise(i / 8 + seed), b = smNoise(i / 26 + seed * 1.7); s.nc[i] = 4 + 15 * a * a + 6 * b; }
  return s;
}
function smcResample(s, n) {
  const h = new Float32Array(n), nc = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = Math.min(s.n - 1, Math.floor(i * s.n / n)); h[i] = s.h[j]; nc[i] = s.nc[j]; }
  s.h = h; s.nc = nc; s.cap = new Float32Array(n); s.room = new Float32Array(n); s.n = n;
}
function smcBase(s, i) {
  const d = i * SMC_STEP + 1, e = Math.min(d, s.w - d), R = Math.min(s.rad, s.w / 2, (s.bottom - s.top) / 2);
  if (e >= R || R < 1) return s.top;
  const q = R - e;
  return s.top + R - Math.sqrt(Math.max(0, R * R - q * q));
}
function smcObstacles(list) {
  const ob = list.map(s => ({ l: s.x0, r: s.x1, b: s.bottom, s }));
  const h1 = document.querySelector('.screen:not([hidden]) h1');
  if (h1) {
    const r = document.createRange(); r.selectNodeContents(h1);
    for (const q of r.getClientRects()) if (q.width > 2) ob.push({ l: q.left, r: q.right, b: q.bottom, s: null });
  }
  return ob;
}
function smcCaps(s, ob) {
  for (let i = 0; i < s.n; i++) {
    const d = i * SMC_STEP + 1, x = s.x0 + d;
    let room = 999;
    for (const o of ob) if (o.s !== s && o.l <= x && o.r >= x && o.b <= s.top + 2) { const g = s.top - o.b; if (g < room) room = g; }
    const e = Math.min(d, s.w - d);
    let c = s.nc[i];
    if (e < SMC_EDGE) { const q = (SMC_EDGE - e) / SMC_EDGE; c *= Math.sqrt(Math.max(0, 1 - q * q)); }
    s.room[i] = room;
    s.cap[i] = Math.max(0, Math.min(c, room - 2));
  }
}
function smcSmooth(s, k) {
  const { h, n } = s, t = SMC.tmp && SMC.tmp.length >= n ? SMC.tmp : (SMC.tmp = new Float32Array(n));
  for (let i = 0; i < n; i++) t[i] = h[i] + k * ((i > 0 ? h[i - 1] : 0) + (i < n - 1 ? h[i + 1] : 0) - 2 * h[i]);
  for (let i = 0; i < n; i++) h[i] = Math.min(t[i], s.cap[i]);
}
function smcSeed(s) {
  for (let i = 0; i < s.n; i++) s.h[i] = s.cap[i] * (0.5 + 0.5 * smNoise(i / 5 + s.seed * 2.3));
  for (let r = 0; r < 7; r++) smcSmooth(s, 0.22);
  s.fresh = false;
}
function smcUpdate(dt) {
  const seen = [];
  for (const [el, r] of smcEls()) {
    let s = SMC.map.get(el);
    const n = Math.max(4, Math.ceil(r.width / SMC_STEP));
    if (!s) { s = smcMake(el, n); SMC.map.set(el, s); }
    else if (Math.abs(s.n - n) > 1) smcResample(s, n);
    s.x0 = r.left; s.x1 = r.right; s.top = r.top; s.bottom = r.bottom; s.w = r.width;
    s.rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    seen.push(s);
  }
  SMC.list = seen;
  const ob = smcObstacles(seen);
  for (const s of seen) { smcCaps(s, ob); if (s.fresh) smcSeed(s); }
  SMC.tk++;
  if (SMC.tk % 2 === 0) for (const s of seen) smcSmooth(s, 0.12);
  else for (const s of seen) for (let i = 0; i < s.n; i++) if (s.h[i] > s.cap[i]) s.h[i] = s.cap[i];
}
function smcLand(s, i, amt) {
  const W = [0.08, 0.2, 0.44, 0.2, 0.08];
  for (let k = -2; k <= 2; k++) { const j = i + k; if (j < 0 || j >= s.n) continue; s.h[j] = Math.min(s.cap[j], s.h[j] + amt * W[k + 2]); }
}
function smcHit(f) {
  for (const s of SMC.list) {
    if (f.x < s.x0 || f.x > s.x1 || f.y < s.top - 30 || f.y > s.bottom) continue;
    const i = Math.min(s.n - 1, Math.max(0, Math.floor((f.x - s.x0) / SMC_STEP)));
    const prof = smcBase(s, i) - s.h[i];
    if (f.y >= prof) {
      if (f.px <= prof && s.room[i] > 8 && f.amb !== 0) smcLand(s, i, 0.35 + f.size * 0.07);
      else if (f.px <= prof && s.room[i] > 8) smcLand(s, i, 0.2);
      return true;
    }
  }
  return false;
}
function smcDraw(cx) {
  const d = SM.dpr, dark = SM.dark;
  cx.setTransform(d, 0, 0, d, 0, 0);
  for (const s of SMC.list) {
    if (s.bottom < 0 || s.top > SM.h + 30) continue;
    const n = s.n, H = s.h;
    let maxh = 0; for (let i = 0; i < n; i++) if (H[i] > maxh) maxh = H[i];
    if (maxh < 0.4) continue;
    const g = cx.createLinearGradient(0, s.top - maxh, 0, s.top + 3);
    if (dark) { g.addColorStop(0, '#f6f8fc'); g.addColorStop(1, '#d7e0ee'); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dbe7f6'); }
    let i = 0;
    while (i < n) {
      if (H[i] < 0.25) { i++; continue; }
      let j = i; while (j < n && H[j] >= 0.25) j++;
      const x = k => s.x0 + k * SMC_STEP + SMC_STEP / 2;
      cx.beginPath();
      cx.moveTo(x(i) - 1, smcBase(s, i));
      for (let k = i; k < j; k++) cx.lineTo(x(k), smcBase(s, k) - H[k]);
      cx.lineTo(x(j - 1) + 1, smcBase(s, j - 1));
      for (let k = j - 1; k >= i; k--) cx.lineTo(x(k), smcBase(s, k) + 0.6);
      cx.closePath();
      cx.fillStyle = g; cx.fill();
      cx.beginPath();
      for (let k = i; k < j; k++) { const px = x(k), py = smcBase(s, k) - H[k]; if (k === i) cx.moveTo(px, py); else cx.lineTo(px, py); }
      cx.lineWidth = 1.2; cx.lineJoin = 'round';
      cx.strokeStyle = dark ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,1)'; cx.stroke();
      if (!dark) { cx.lineWidth = 0.8; cx.strokeStyle = 'rgba(110,145,190,0.45)'; cx.stroke(); }
      i = j;
    }
  }
}
