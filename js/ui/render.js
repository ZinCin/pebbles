'use strict';

const FONT = 'Nunito, "Segoe UI", sans-serif';
const DISP_COL = ['', '#4c6ef5', '#15aabf', '#12b886', '#82c91e', '#fab005', '#fd7e14', '#fa5252', '#e64980', '#be4bdb', '#7950f2', '#868e96', '#343a40', '#f1f3f5', '#ffd8a8', '#a5d8ff'];
function hsl2hex(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
}
const dispCache = new Map();
function dispInfo(n) {
  const i = typeof n === 'bigint' ? 100000 : Math.min(n, 100000);
  let r = dispCache.get(i);
  if (!r) {
    const col = i <= 15 ? DISP_COL[i] : hsl2hex((i * 47) % 360, 62 + (i % 3) * 8, 42 + ((i >> 2) % 4) * 6);
    const v = parseInt(col.slice(1), 16);
    r = { col, dark: (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) < 150, pk: ((255 << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0 };
    if (dispCache.size > 5000) dispCache.clear();
    dispCache.set(i, r);
  }
  return r;
}

function parseHex(c) {
  c = (c || '').trim();
  let m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) { const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
  m = /^#([0-9a-f]{3})$/i.exec(c);
  if (m) { const v = m[1]; return [parseInt(v[0] + v[0], 16), parseInt(v[1] + v[1], 16), parseInt(v[2] + v[2], 16)]; }
  m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(c);
  if (m) return [+m[1], +m[2], +m[3]];
  return [128, 128, 128];
}
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function mixHex(a, b, t) { const p = parseHex(a), q = parseHex(b); return toHex([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
const Look = {
  C: {},
  icons: [],
  packed: [],
  rev: 0,
  readTheme() {
    this.rev++;
    const cs = getComputedStyle(document.documentElement);
    const g = n => cs.getPropertyValue(n).trim();
    this.C = {
      bg: g('--field'), grid: g('--grid'), grid2: g('--grid2'), axis: g('--axis'), stone: g('--stone'), stoneInk: g('--stone-ink'),
      accent: g('--accent'), ink: g('--ink'), muted: g('--muted'), panel: g('--panel'),
      t: [null, g('--c-wire'), g('--c-kill'), g('--c-cmp'), g('--c-dup'), g('--c-wire2'), g('--c-src'), g('--c-disp'), g('--c-btn'), g('--c-rand'), g('--c-switch'), g('--ink'), g('--c-div')],
    };
    this.C.alt = mixHex(this.C.bg, this.C.ink, 0.025);
    const pk = c => { const v = parseHex(c); return (255 << 24) | (v[2] << 16) | (v[1] << 8) | v[0]; };
    this.packed = this.C.t.map(c => c ? pk(c) : 0); this.packedStone = pk(this.C.stone);
  },
};
(function buildIcons() {
  const poly = (pts, close) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; };
  const rpoly = (pts, r) => {
    const p = new Path2D(), n = pts.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(pts[n - 1], pts[0]); p.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], m = mid(a, b); p.arcTo(a[0], a[1], m[0], m[1], r); }
    p.closePath(); return p;
  };
  const rrect = (x, y, w, h, r) => rpoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
  const join = (...ps) => { const p = new Path2D(); ps.forEach(q => p.addPath(q)); return p; };
  const mir = pts => pts.map(q => [-q[0], q[1]]);
  const circle = (x, y, r) => { const p = new Path2D(); p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); return p; };
  const I = Look.icons;
  const wire = [[-.3, .12], [0, -.18], [.3, .12]];
  I[1] = [{ stroke: poly(wire) }];
  I[2] = [{ stroke: join(poly([[-.24, -.24], [.24, .24]]), poly([[.24, -.24], [-.24, .24]])) }];
  const cmp = [[-.31, .18], [-.05, -.08], [.21, .18]], bar = [[.07, -.2], [.33, .06]];
  I[3] = [{ stroke: join(poly(cmp), poly(bar)) }, { stroke: join(poly(mir(cmp)), poly(mir(bar))) }];
  I[4] = [{ stroke: rpoly([[-.3, -.3], [.3, -.3], [.3, .3], [0, .08], [-.3, .3]], .07) }];
  I[5] = [{ stroke: join(poly([[-.26, -.04], [0, -.3], [.26, -.04]]), poly([[-.26, .24], [0, -.02], [.26, .24]])) }];
  I[6] = [{ stroke: join(circle(0, .2, .15), poly([[0, .05], [0, -.4]]), poly([[-.15, -.25], [0, -.4], [.15, -.25]])) }];
  I[7] = [{ stroke: join(rrect(-.34, -.34, .68, .68, .14), poly([[-.1, -.44], [.1, -.44]])), body: rrect(-.34, -.34, .68, .68, .14) }];
  I[8] = [{ stroke: new Path2D('M0 -.364 L.212 -.152 A.3 .3 0 1 1 -.212 -.152 Z'), fill: circle(0, .06, .085) }];
  I[11] = [{ stroke: join(poly([[-.28, -.28], [.28, -.28]]), poly([[0, -.28], [0, .3]]), poly([[-.14, .3], [.14, .3]])) }];
  const dv = [[-.17, -.2], [0, -.38], [.17, -.2]], db = [[-.3, .04], [.3, .04]];
  I[12] = [{ stroke: join(poly(dv), poly(db)), fill: circle(-.17, .3, .075) }, { stroke: join(poly(dv), poly(db)), fill: circle(.17, .3, .075) }];
  const pill = rrect(-.15, -.3, .3, .6, .15);
  I[9] = [{ stroke: wire.length ? join(poly(wire)) : null, fill: join(circle(-.14, .27, .06), circle(.14, .27, .06)) }];
  I[10] = [{ stroke: pill, fill: circle(0, .15, .08) }, { stroke: pill, fill: circle(0, -.15, .08), bg: pill }];
})();

const ROT = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function fmtBig(b) {
  const h = b.toString(16);
  if (h.length <= 2500) { const d = b.toString(); return d[0] + '.' + d.slice(1, 3) + 'e' + (d.length - 1); }
  const lg = Math.log10(parseInt(h.slice(0, 13), 16)) + (h.length - 13) * 1.2041199826559248, e = Math.floor(lg);
  return (Math.floor(Math.pow(10, lg - e) * 100) / 100).toFixed(2) + 'e' + e;
}
function fmtN(n) {
  if (typeof n === 'bigint') return n <= 999999999999999n ? fmtN(Number(n)) : fmtBig(n);
  if (n >= 1e15) return fmtBig(BigInt(n));
  if (n < 10000) return String(n);
  if (n < 1e6) return (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.0', '') + 'k';
  if (n < 1e9) return (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.0', '') + 'M';
  if (n < 1e12) return (n / 1e9).toFixed(n < 1e10 ? 1 : 0).replace('.0', '') + 'G';
  return (n / 1e12).toFixed(n < 1e13 ? 1 : 0).replace('.0', '') + 'T';
}
const dispCol = s => dispInfo(s).col;

const Sprites = { key: '', map: new Map(), S: 0 };
function spriteData(t, d, z, dpr) {
  const S = Math.max(2, Math.ceil(z * dpr)), key = S + '|' + Look.rev;
  if (Sprites.key !== key) { Sprites.key = key; Sprites.map.clear(); Sprites.S = S; }
  const id = t * 8 + (d & 7);
  let sp = Sprites.map.get(id);
  if (!sp) {
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'); drawIcon(g, t, d, 0, 0, S, 1);
    sp = new Uint32Array(g.getImageData(0, 0, S, S).data.buffer); Sprites.map.set(id, sp);
  }
  return sp;
}
function rasterBegin(W, H, dpr) {
  const R = Raster, bw = Math.max(1, Math.ceil(W * dpr)), bh = Math.max(1, Math.ceil(H * dpr));
  if (!R.cv || R.w !== bw || R.h !== bh) {
    R.cv = document.createElement('canvas'); R.cv.width = bw; R.cv.height = bh; R.g = R.cv.getContext('2d');
    R.img = R.g.createImageData(bw, bh); R.buf = new Uint32Array(R.img.data.buffer); R.w = bw; R.h = bh;
  }
  R.buf.fill(0); return R;
}
function rasterBlit(R, sp, S, x, y) {
  const bw = R.w, bh = R.h, buf = R.buf;
  for (let yy = 0; yy < S; yy++) {
    const py = y + yy; if (py < 0 || py >= bh) continue;
    for (let xx = 0; xx < S; xx++) { const px = x + xx, v = sp[yy * S + xx]; if (v >>> 24 && px >= 0 && px < bw) buf[py * bw + px] = v; }
  }
}
function rasterFlush(ctx, R, dpr) {
  R.g.putImageData(R.img, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(R.cv, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function drawIcon(ctx, t, d, sx, sy, z, dpr) {
  const ic = Look.icons[t];
  if (!ic) return;
  const v = ic[ic.length > 1 && ((d >> 2) & 1) ? 1 : 0];
  const r = ROT[d & 3], s = z * dpr;
  ctx.setTransform(s * r[0], s * r[1], -s * r[1], s * r[0], (sx + z / 2) * dpr, (sy + z / 2) * dpr);
  ctx.lineWidth = Math.max(0.085, 1.3 / z);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = Look.C.t[t]; ctx.fillStyle = Look.C.t[t];
  if (v.bg) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.3; ctx.fill(v.bg); ctx.globalAlpha = a0; }
  if (v.stroke) ctx.stroke(v.stroke);
  if (v.fill) ctx.fill(v.fill);
}

const SPOS = [
  null,
  [[.80, .20]],
  [[.70, .27], [.86, .13]],
  [[.70, .28], [.86, .28], [.78, .14]],
  [[.70, .14], [.86, .14], [.70, .30], [.86, .30]],
  [[.68, .12], [.88, .12], [.68, .32], [.88, .32], [.78, .22]],
];
(function () {
  const X = [0.68, 0.78, 0.88], Y = [0.12, 0.22, 0.32], two = [X[0], X[2]];
  SPOS[6] = []; for (const y of Y) for (const x of two) SPOS[6].push([x, y]);
  SPOS[7] = SPOS[6].concat([[X[1], Y[1]]]);
  SPOS[9] = []; for (const y of Y) for (const x of X) SPOS[9].push([x, y]);
  SPOS[8] = SPOS[9].filter((q, k) => k !== 4);
})();
function addStones(path, texts, s, sx, sy, z, fl) {
  if (s <= 0) return;
  if (fl) {
    if (z < 14) return;
    const r = z * 0.21, pk = dispInfo(s).pk, lum = 0.299 * (pk & 255) + 0.587 * ((pk >> 8) & 255) + 0.114 * ((pk >> 16) & 255);
    texts.push(sx + z - r - z * 0.03, sy + r + z * 0.03, s, r, lum < 150 ? '#ffffff' : '#1b2127', 1);
    return;
  }
  if (s < (fl ? Math.max(Cfg.numFrom, 6) : Cfg.numFrom)) {
    const r = z * (s >= 6 ? 0.042 : s === 5 ? 0.058 : 0.07) * Cfg.stoneSize, P = SPOS[s];
    const k = Cfg.stoneSize;
    for (let j = 0; j < P.length; j++) { const cx = sx + (0.78 + (P[j][0] - 0.78) * k) * z, cy = sy + (0.21 + (P[j][1] - 0.21) * k) * z; path.moveTo(cx + r, cy); path.arc(cx, cy, r, 0, 6.2832); }
  } else {
    const r = z * 0.21 * Math.min(1.15, Cfg.stoneSize), cx = sx + z - r - z * 0.03, cy = sy + r + z * 0.03;
    path.moveTo(cx + r, cy); path.arc(cx, cy, r, 0, 6.2832);
    if (z >= 22) texts.push(cx, cy, s, r, 0, 0);
  }
}
function drawStoneTexts(ctx, texts) {
  if (!texts.length) return;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let k = 0; k < texts.length; k += 6) {
    const str = fmtN(texts[k + 2]), r = texts[k + 3], big = texts[k + 5];
    ctx.fillStyle = big ? texts[k + 4] : Look.C.stoneInk;
    const size = big ? Math.min(r * 1.5, (r * 2.3) / (str.length * 0.62)) : Math.min(r * 1.15, (r * 1.7) / (str.length * 0.62));
    ctx.font = '800 ' + size + 'px ' + FONT;
    ctx.fillText(str, texts[k], texts[k + 1] + size * 0.04);
  }
}

function drawDisplayBody(ctx, s, sx, sy, z, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const a = ctx.globalAlpha;
  if (s > 0) { ctx.fillStyle = dispCol(s); ctx.fillRect(sx, sy, z + 0.5, z + 0.5); }
  else { ctx.fillStyle = Look.C.t[7]; ctx.globalAlpha = a * 0.1; ctx.fillRect(sx, sy, z + 0.5, z + 0.5); ctx.globalAlpha = a; }
}
function drawSymbol(ctx, code, sx, sy, z) {
  if (z < 7 || !code) return;
  const ch = String.fromCodePoint(code);
  ctx.fillStyle = Look.C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 ' + (z * 0.78) + 'px ' + FONT;
  ctx.fillText(ch, sx + z / 2, sy + z / 2 + z * 0.04);
}

function drawCellFull(ctx, t, d, s, sx, sy, z, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (t === 11) { drawSymbol(ctx, s, sx, sy, z); return; }
  const fl = d & 8;
  if (fl) drawDisplayBody(ctx, s, sx, sy, z, dpr);
  if (t) drawIcon(ctx, t, d, sx, sy, z, dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (s > 0) {
    const p = new Path2D(), tx = [];
    addStones(p, tx, s, sx, sy, z, fl);
    ctx.globalAlpha = Cfg.stoneAlpha;
    ctx.fillStyle = Look.C.stone; ctx.fill(p);
    drawStoneTexts(ctx, tx);
    ctx.globalAlpha = 1;
  }
}

function drawBackgroundStyle(ctx, style, ox, oy, x0, x1, y0, y1, W, H, z) {
  const C = Look.C;
  const lines = (step, col) => {
    ctx.lineWidth = 1; ctx.strokeStyle = col; ctx.beginPath();
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const px = Math.round(ox + x * z) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, H); }
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const py = Math.round(oy + y * z) + 0.5; ctx.moveTo(0, py); ctx.lineTo(W, py); }
    ctx.stroke();
  };
  if (style === 'grid') {
    if (z < 5) return;
    if (z >= 12) lines(1, C.grid); else if (z >= 7) lines(2, C.grid);
    lines(8, C.grid2);
  } else if (style === 'checker') {
    if (z < 6) return;
    ctx.fillStyle = C.alt; ctx.beginPath(); const q = Math.ceil(z);
    for (let y = y0; y <= y1; y++) { const py = Math.round(oy + y * z); for (let x = x0 + (((x0 + y) & 1) ? 0 : 1); x <= x1; x += 2) ctx.rect(Math.round(ox + x * z), py, q, q); }
    ctx.fill();
  } else if (style === 'dots') {
    if (z < 8) return;
    ctx.fillStyle = C.grid2; const r = Math.max(0.9, z * 0.045); ctx.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = ox + (x + 0.5) * z, py = oy + (y + 0.5) * z; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, 6.2832); }
    ctx.fill();
  } else if (style === 'cross') {
    if (z < 10) return;
    ctx.strokeStyle = C.grid2; ctx.lineWidth = 1; ctx.beginPath(); const h = Math.min(4, z * 0.12);
    for (let y = y0; y <= y1 + 1; y++) for (let x = x0; x <= x1 + 1; x++) { const px = Math.round(ox + x * z) + 0.5, py = Math.round(oy + y * z) + 0.5; ctx.moveTo(px - h, py); ctx.lineTo(px + h, py); ctx.moveTo(px, py - h); ctx.lineTo(px, py + h); }
    ctx.stroke();
  }
}

function drawBackground(ctx, style, ox, oy, x0, x1, y0, y1, W, H, z, chunks) {
  drawBackgroundStyle(ctx, style, ox, oy, x0, x1, y0, y1, W, H, z);
  if (!chunks) return;
  const step = z >= 1.5 ? 32 : 256;
  if (step * z < 5) return;
  ctx.lineWidth = 2; ctx.strokeStyle = Look.C.axis; ctx.beginPath();
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const px = Math.round(ox + x * z); ctx.moveTo(px, 0); ctx.lineTo(px, H); }
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const py = Math.round(oy + y * z); ctx.moveTo(0, py); ctx.lineTo(W, py); }
  ctx.stroke();
}

function drawRuler(ctx, view, W, H) {
  const z = view.z, C = Look.C;
  let step = 1; for (const k of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000, 1000000]) { step = k; if (k * z >= 46) break; }
  const ox = W / 2 - view.x * z, oy = H / 2 - view.y * z;
  ctx.font = '700 11px ' + FONT; ctx.fillStyle = C.muted; ctx.strokeStyle = C.axis; ctx.lineWidth = 1;
  let lw = 0;
  const x0 = Math.floor(-ox / z), x1 = Math.ceil((W - ox) / z), y0 = Math.floor(-oy / z), y1 = Math.ceil((H - oy) / z);
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) lw = Math.max(lw, ctx.measureText(String(y)).width);
  lw = Math.ceil(lw) + 10;
  ctx.globalAlpha = 0.82; ctx.fillStyle = C.panel; ctx.fillRect(0, 0, W, 17); ctx.fillRect(0, 17, lw, H - 17); ctx.globalAlpha = 1;
  ctx.fillStyle = C.muted; ctx.textBaseline = 'middle';
  ctx.beginPath();
  ctx.textAlign = 'center';
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) {
    const px = ox + x * z;
    if (px < lw || px > W) continue;
    ctx.moveTo(Math.round(px) + 0.5, 12); ctx.lineTo(Math.round(px) + 0.5, 17);
    ctx.fillText(String(x), px + z / 2 > W - 14 ? px : Math.min(px + z / 2, W - 12), 7);
  }
  ctx.textAlign = 'right';
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) {
    const py = oy + y * z;
    if (py < 17 || py > H) continue;
    ctx.moveTo(lw - 4, Math.round(py) + 0.5); ctx.lineTo(lw, Math.round(py) + 0.5);
    ctx.fillText(String(y), lw - 6, Math.max(24, py + Math.min(z, 18) / 2));
  }
  ctx.stroke();
}

const Mini = { bx0: 0, by0: 0, sc: 1, bbox: null, t: 0, oc: null, key: '', ct: 0 };
function miniBounds(w) {
  let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
  const coarse = w.chunks.size > 3000;
  for (const c of w.chunks.values()) {
    if (coarse) { x0 = Math.min(x0, c.cx * 32); x1 = Math.max(x1, c.cx * 32 + 31); y0 = Math.min(y0, c.cy * 32); y1 = Math.max(y1, c.cy * 32 + 31); continue; }
    const t = c.type, st = c.st;
    for (let i = 0; i < N; i++) {
      if (!t[i] && !st[i]) continue;
      const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return x0 > x1 ? null : [x0, y0, x1 + 1, y1 + 1];
}
function miniContent(w, bb, cw, ch, now) {
  const sc0 = Math.min(cw / (bb[2] - bb[0]), ch / (bb[3] - bb[1]), 8), key = bb.join() + '|' + sc0 + '|' + Look.packed[1] + Look.C.ink;
  if (Mini.oc && Mini.key === key && now - Mini.ct < (w.chunks.size > 2000 ? 1500 : 120)) return sc0;
  if (Mini.oc && Mini.key === key && Mini.lastKick !== Mini.ct) { Mini.lastKick = Mini.ct; clearTimeout(Mini.kick); Mini.kick = setTimeout(() => { Mini.ct = 0; if (window.E) E.need = true; }, 130); return sc0; }
  const ow = Math.max(1, Math.ceil((bb[2] - bb[0]) * sc0)), oh = Math.max(1, Math.ceil((bb[3] - bb[1]) * sc0));
  const oc = Mini.oc && Mini.oc.width === ow && Mini.oc.height === oh ? Mini.oc : Object.assign(document.createElement('canvas'), { width: ow, height: oh });
  const g = oc.getContext('2d'), img = g.createImageData(ow, oh), buf = new Uint32Array(img.data.buffer), P = Look.packed;
  const blk = Math.max(1, Math.round(sc0)), txt = [];
  for (const c of w.chunks.values()) {
    const t = c.type, st = c.st, bx = c.cx * 32 - bb[0], by = c.cy * 32 - bb[1];
    if (bx + 32 < 0 || by + 32 < 0 || bx > bb[2] - bb[0] || by > bb[3] - bb[1]) continue;
    for (let i = 0; i < N; i++) {
      const ty = t[i]; if (!ty && !st[i]) continue;
      const px = Math.floor((bx + (i & 31)) * sc0), py = Math.floor((by + (i >> 5)) * sc0);
      if (px < 0 || py < 0 || px >= ow || py >= oh) continue;
      if (ty === 11 && sc0 >= 3.5) { txt.push(st[i], px, py); continue; }
      const col = ty ? P[ty] : Look.packedStone;
      for (let a = 0; a < blk && py + a < oh; a++) for (let b = 0; b < blk && px + b < ow; b++) buf[(py + a) * ow + px + b] = col;
    }
  }
  g.putImageData(img, 0, 0);
  if (txt.length) {
    g.fillStyle = Look.C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + (sc0 * 1.1).toFixed(1) + 'px ' + FONT;
    for (let k = 0; k < txt.length; k += 3) if (txt[k]) g.fillText(String.fromCodePoint(txt[k]), txt[k + 1] + blk / 2, txt[k + 2] + blk / 2);
  }
  Mini.oc = oc; Mini.key = key; Mini.ct = now;
  return sc0;
}
function drawMinimap(cv, w, view, W, H) {
  const g = cv.getContext('2d'), cw = cv.width, ch = cv.height, C = Look.C, z = view.z;
  const now = performance.now();
  if (now - Mini.t > 350 || Mini.bbox === null) { Mini.bbox = miniBounds(w) || false; Mini.t = now; }
  const vx0 = view.x - W / 2 / z, vx1 = view.x + W / 2 / z, vy0 = view.y - H / 2 / z, vy1 = view.y + H / 2 / z;
  let bx0 = vx0, by0 = vy0, bx1 = vx1, by1 = vy1;
  const bb = Mini.bbox;
  if (bb) { bx0 = Math.min(bx0, bb[0]); by0 = Math.min(by0, bb[1]); bx1 = Math.max(bx1, bb[2]); by1 = Math.max(by1, bb[3]); }
  const pad = Math.max(1, (bx1 - bx0) * 0.04); bx0 -= pad; bx1 += pad; by0 -= pad; by1 += pad;
  const sc = Math.min(cw / (bx1 - bx0), ch / (by1 - by0), 8);
  bx0 -= (cw / sc - (bx1 - bx0)) / 2; by0 -= (ch / sc - (by1 - by0)) / 2;
  Mini.bx0 = bx0; Mini.by0 = by0; Mini.sc = sc;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.bg; g.fillRect(0, 0, cw, ch);
  if (bb) {
    const sc0 = miniContent(w, bb, cw, ch, now);
    g.imageSmoothingEnabled = false;
    g.drawImage(Mini.oc, (bb[0] - bx0) * sc, (by0 === undefined ? 0 : (bb[1] - by0) * sc), Mini.oc.width * sc / sc0, Mini.oc.height * sc / sc0);
  }
  g.strokeStyle = C.accent; g.lineWidth = 1.5;
  g.strokeRect((vx0 - bx0) * sc + 0.5, (vy0 - by0) * sc + 0.5, Math.max(3, (vx1 - vx0) * sc), Math.max(3, (vy1 - vy0) * sc));
}

const Raster = { cv: null, g: null, img: null, buf: null, w: 0, h: 0 };
function visibleChunks(w, cx0, cx1, cy0, cy1) {
  const out = [];
  if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > w.chunks.size * 2) {
    for (const c of w.chunks.values()) if (c.cx >= cx0 && c.cx <= cx1 && c.cy >= cy0 && c.cy <= cy1) out.push(c);
  } else {
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const c = w.getChunk(cx, cy, false); if (c) out.push(c); }
  }
  return out;
}

function chunkTint(c) {
  const cnt = new Uint16Array(256), type = c.type, st = c.st; let n = 0, ds = 0, dn = 0;
  for (let i = 0; i < 1024; i++) { const t = type[i]; if (t === 11) continue; if (t || c.disp[i]) { n++; if (c.disp[i] && st[i] > 0) { dn++; ds += st[i]; } else cnt[t || 255]++; } else if (st[i]) { cnt[255]++; n++; } }
  if (!n) return 0;
  let best = 255; for (let t = 1; t <= 12; t++) if (cnt[t] > cnt[best] || best === 255 && cnt[t] && cnt[t] >= cnt[255]) best = t;
  const nd = n - dn, aN = nd > 0 ? Math.max(6, Math.round(255 * nd / 1024)) : 0, aD = dn > 0 ? Math.round(90 + 165 * Math.min(1, dn / 256)) : 0;
  if (aD >= aN) return ((dispInfo(Math.max(1, Math.round(ds / dn))).pk & 0xffffff) | (aD << 24)) >>> 0;
  const base = best === 255 ? Look.packedStone : Look.packed[best];
  return (((base & 0xffffff) | (aN << 24)) >>> 0);
}
const CB = { img: null, buf: null };
function chunkBitmap(c) {
  if (c.bc && c.bv === c.ver && c.br === Look.rev) return c.bc;
  if (!CB.img) { CB.img = new ImageData(32, 32); CB.buf = new Uint32Array(CB.img.data.buffer); }
  const buf = CB.buf, P = Look.packed, type = c.type, st = c.st, stone = (Look.packedStone | 0xff000000) >>> 0, dispOff = ((P[7] & 0xffffff) | 0x1a000000) >>> 0;
  for (let i = 0; i < 1024; i++) {
    const t = type[i], s = st[i];
    buf[i] = t === 11 ? 0 : c.disp[i] ? (s > 0 ? dispInfo(s).pk : dispOff) : s > 0 ? stone : t ? P[t] : 0;
  }
  if (!c.bc) { c.bc = document.createElement('canvas'); c.bc.width = c.bc.height = 32; c.bg = c.bc.getContext('2d'); }
  c.bg.putImageData(CB.img, 0, 0); c.bv = c.ver; c.br = Look.rev;
  return c.bc;
}
const OV = { w: null, mods: -1, rev: -1, t: 0, bx: 0, by: 0, dims: [], bufs: [], cvs: [] };
function ovBuild(w) {
  let x0 = 1e18, x1 = -1e18, y0 = 1e18, y1 = -1e18;
  for (const c of w.chunks.values()) { if (c.cx < x0) x0 = c.cx; if (c.cx > x1) x1 = c.cx; if (c.cy < y0) y0 = c.cy; if (c.cy > y1) y1 = c.cy; }
  if (x1 < x0) return false;
  let bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  if (bw * bh > 12e6) return false;
  OV.bx = x0; OV.by = y0; OV.dims = [[bw, bh]]; OV.cvs = [];
  const b0 = OV.bufs[0] && OV.bufs[0].length >= bw * bh && OV.dims0 === bw * bh ? OV.bufs[0] : new Uint32Array(bw * bh);
  b0.fill(0); OV.dims0 = bw * bh;
  for (const c of w.chunks.values()) {
    if (c.mv !== c.ver || c.mt !== Look.rev) { c.mt = Look.rev; c.mc = chunkTint(c); c.mv = c.ver; }
    if (c.mc) b0[(c.cy - y0) * bw + c.cx - x0] = c.mc;
  }
  OV.bufs = [b0];
  let pb = b0, pw = bw, ph = bh;
  while (pw > 1 || ph > 1) {
    const nw = (pw + 1) >> 1, nh = (ph + 1) >> 1, nb = new Uint32Array(nw * nh);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < 2; dy++) { const yy = y * 2 + dy; if (yy >= ph) break; for (let dx = 0; dx < 2; dx++) { const xx = x * 2 + dx; if (xx >= pw) break; const v = pb[yy * pw + xx]; if (!v) continue; const al = v >>> 24; r += (v & 255) * al; g += ((v >> 8) & 255) * al; b += ((v >> 16) & 255) * al; a += al; } }
      if (a) nb[y * nw + x] = ((Math.max(1, Math.round(a / 4)) << 24) | (((b / a) | 0) << 16) | (((g / a) | 0) << 8) | ((r / a) | 0)) >>> 0;
    }
    OV.bufs.push(nb); OV.dims.push([nw, nh]); pb = nb; pw = nw; ph = nh;
  }
  return true;
}
function ovGet(w) {
  const now = performance.now();
  if (OV.w === w && OV.rev === Look.rev && OV.bufs.length) {
    if (OV.mods === w.mods) return OV;
    if (now - OV.t < 250) return OV;
  }
  if (!ovBuild(w)) { OV.w = null; OV.bufs = []; return null; }
  OV.w = w; OV.rev = Look.rev; OV.mods = w.mods; OV.t = now;
  return OV;
}
function drawOverview(ctx, w, ox, oy, W, H, z, dpr) {
  const o = ovGet(w); if (!o) return false;
  const k = z * dpr, L = Math.min(o.bufs.length - 1, k * 32 < 1 ? Math.ceil(Math.log2(1 / (32 * k))) : 0), [lw, lh] = o.dims[L];
  let cv = o.cvs[L];
  if (!cv) { cv = o.cvs[L] = document.createElement('canvas'); cv.width = lw; cv.height = lh; const g = cv.getContext('2d'), im = g.createImageData(lw, lh); new Uint32Array(im.data.buffer).set(o.bufs[L]); g.putImageData(im, 0, 0); }
  const sc = 32 * z * (1 << L), dx = ox + o.bx * 32 * z, dy = oy + o.by * 32 * z;
  const sx0 = Math.max(0, Math.floor(-dx / sc)), sx1 = Math.min(lw, Math.ceil((W - dx) / sc)), sy0 = Math.max(0, Math.floor(-dy / sc)), sy1 = Math.min(lh, Math.ceil((H - dy) / sc));
  if (sx1 <= sx0 || sy1 <= sy0) return true;
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  ctx.drawImage(cv, sx0, sy0, sx1 - sx0, sy1 - sy0, dx + sx0 * sc, dy + sy0 * sc, (sx1 - sx0) * sc, (sy1 - sy0) * sc);
  return true;
}
function rasterWorld(ctx, list, ox, oy, W, H, z, dpr0) {
  const dpr = z < 2.5 ? 1 : dpr0;
  const R = Raster, bw = Math.max(1, Math.ceil(W * dpr)), bh = Math.max(1, Math.ceil(H * dpr));
  if (!R.cv || R.w !== bw || R.h !== bh) {
    R.cv = document.createElement('canvas'); R.cv.width = bw; R.cv.height = bh; R.g = R.cv.getContext('2d');
    R.img = R.g.createImageData(bw, bh); R.buf = new Uint32Array(R.img.data.buffer); R.w = bw; R.h = bh;
  }
  const buf = R.buf, P = Look.packed, stone = ((Look.packedStone & 0xffffff) | 0x80000000) >>> 0, k = z * dpr, q = k > 1 ? Math.ceil(k) : 1;
  buf.fill(0);
  if (k < 0.5) {
    const side = Math.max(1, Math.ceil(32 * k));
    for (const c of list) {
      if (c.mv !== c.ver || c.mt !== Look.rev) { c.mt = Look.rev; c.mc = chunkTint(c); c.mv = c.ver; }
      if (!c.mc) continue;
      const px = Math.floor((ox + c.cx * 32 * z) * dpr), py = Math.floor((oy + c.cy * 32 * z) * dpr);
      for (let yy = Math.max(0, py); yy < Math.min(bh, py + side); yy++) for (let xx = Math.max(0, px); xx < Math.min(bw, px + side); xx++) buf[yy * bw + xx] = c.mc;
    }
    R.g.putImageData(R.img, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(R.cv, 0, 0, Math.round(W * dpr0), Math.round(H * dpr0)); ctx.setTransform(dpr0, 0, 0, dpr0, 0, 0);
    return;
  }
  const oxd = ox * dpr, oyd = oy * dpr, cp = new Int32Array(32), rp = new Int32Array(32), spr = k >= 10, S = Math.max(2, Math.ceil(k)), dsz = q >= 3 ? Math.max(1, Math.round(q * 0.28)) : 0, st1 = (Look.packedStone | 0xff000000) >>> 0;
  const dispOff = ((Look.packed[7] & 0xffffff) | 0x1a000000) >>> 0;
  for (const c of list) {
    const type = c.type, dir = c.dir, st = c.st, dpf = c.disp, bx = oxd + c.cx * 32 * k, by = oyd + c.cy * 32 * k;
    for (let j = 0; j < 32; j++) { cp[j] = Math.floor(bx + j * k); rp[j] = Math.floor(by + j * k); }
    for (let ly = 0; ly < 32; ly++) {
      const py = rp[ly]; if (py + q <= 0 || py >= bh) continue;
      for (let lx = 0, i = ly << 5; lx < 32; lx++, i++) {
        const t = type[i], s = st[i], fl = dpf[i]; if ((!t && !s && !fl) || t === 11) continue;
        const px = cp[lx]; if (px + q <= 0 || px >= bw) continue;
        const fillBox = col => {
          if (q === 1) buf[py * bw + px] = col;
          else { const xa = Math.max(0, px), xb = Math.min(bw, px + q); for (let yy = Math.max(0, py); yy < Math.min(bh, py + q); yy++) buf.fill(col, yy * bw + xa, yy * bw + xb); }
        };
        if (fl) fillBox(s > 0 ? dispInfo(s).pk : dispOff);
        if (spr && t && t !== 11) rasterBlit(R, spriteData(t, dir[i], z, dpr), S, px, py);
        else if (!fl) {
          const col = t ? P[t] : stone;
          if (q === 1) { if (k < 1) { const i0 = py * bw + px, na = Math.min(255, (buf[i0] >>> 24) + Math.max(1, Math.round((col >>> 24) * k * k))); buf[i0] = ((col & 0xffffff) | (na << 24)) >>> 0; } else buf[py * bw + px] = col; }
          else { const xa = Math.max(0, px), xb = Math.min(bw, px + q); for (let yy = Math.max(0, py); yy < Math.min(bh, py + q); yy++) buf.fill(col, yy * bw + xa, yy * bw + xb); }
        }
        if (dsz && s > 0 && (t || fl)) {
          const xa = Math.max(0, px + q - dsz - 1), xb = Math.min(bw, px + q - 1);
          if (xb > xa) for (let yy = Math.max(0, py + 1); yy < Math.min(bh, py + 1 + dsz); yy++) buf.fill(st1, yy * bw + xa, yy * bw + xb);
        }
      }
    }
  }
  R.g.putImageData(R.img, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  ctx.drawImage(R.cv, 0, 0, Math.round(W * dpr0), Math.round(H * dpr0));
  ctx.setTransform(dpr0, 0, 0, dpr0, 0, 0);
}

function renderWorld(ctx, w, view, W, H, dpr, showGrid, style, noAxis, clear) {
  const C = Look.C, z = view.z;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  if (clear) ctx.clearRect(0, 0, W, H); else { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H); }
  const ox = W / 2 - view.x * z, oy = H / 2 - view.y * z;
  const x0 = Math.floor(-ox / z), x1 = Math.ceil((W - ox) / z);
  const y0 = Math.floor(-oy / z), y1 = Math.ceil((H - oy) / z);

  const bgStyle = showGrid ? (style || Cfg.bgStyle || 'grid') : 'none';
  const chunks = showGrid && !style && Cfg.bgChunks;
  if (bgStyle !== 'none' || chunks) { drawBackground(ctx, bgStyle, ox, oy, x0, x1, y0, y1, W, H, z, chunks); ctx.globalAlpha = 1; }
  ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.beginPath();
  if (!noAxis) {
  const ax = Math.round(ox) + 0.5, ay = Math.round(oy) + 0.5;
  if (ax >= 0 && ax <= W) { ctx.moveTo(ax, 0); ctx.lineTo(ax, H); }
  if (ay >= 0 && ay <= H) { ctx.moveTo(0, ay); ctx.lineTo(W, ay); }
  }
  ctx.stroke();

  const cx0 = x0 >> 5, cx1 = x1 >> 5, cy0 = y0 >> 5, cy1 = y1 >> 5;
  const small = z < 3;
  const sp = new Path2D(), tx = [], syms = [];
  const vis = z < 14 && z * dpr < 0.5 && (x1 - x0) * (y1 - y0) > 3000 ? [] : visibleChunks(w, cx0, cx1, cy0, cy1), useSprites = !small && z < 16 && (x1 - x0) * (y1 - y0) > 6000;
  if (z < 14 && (x1 - x0) * (y1 - y0) > 3000) { if (z * dpr < 0.5 && drawOverview(ctx, w, ox, oy, W, H, z, dpr)) return;
    if (z * dpr < 3 && vis.length <= 2500) { ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; const cs = 32 * z; for (const c of vis) ctx.drawImage(chunkBitmap(c), Math.round(ox + c.cx * cs), Math.round(oy + c.cy * cs), Math.ceil(cs), Math.ceil(cs)); return; } rasterWorld(ctx, visibleChunks(w, cx0, cx1, cy0, cy1), ox, oy, W, H, z, dpr); return; }
  const RS = useSprites ? rasterBegin(W, H, dpr) : null;
  for (const c of vis) {
    const cx = c.cx, cy = c.cy;
    const lx0 = Math.max(0, x0 - cx * 32), lx1 = Math.min(31, x1 - cx * 32);
    const ly0 = Math.max(0, y0 - cy * 32), ly1 = Math.min(31, y1 - cy * 32);
    const type = c.type, dir = c.dir, st = c.st, dpf = c.disp;
    for (let ly = ly0; ly <= ly1; ly++) for (let lx = lx0; lx <= lx1; lx++) {
      const i = (ly << 5) | lx, t = type[i];
      let s = st[i];
      if (!t && !s && !dpf[i]) continue;
      if (s === Infinity) s = t === 11 ? 0 : c.bg.get(i);
      const sx = ox + (cx * 32 + lx) * z, sy = oy + (cy * 32 + ly) * z;
      if (small) {
        if (t === 11) continue;
        ctx.fillStyle = dpf[i] ? (s > 0 ? dispCol(s) : C.t[7]) : t ? C.t[t] : C.stone;
        ctx.globalAlpha = t || dpf[i] ? 1 : 0.5;
        const q = Math.ceil(z); ctx.fillRect(Math.round(sx), Math.round(sy), q, q);
        continue;
      }
      if (t === 11) { syms.push(s, sx, sy); continue; }
      const fl = dpf[i];
      if (fl) drawDisplayBody(ctx, s, sx, sy, z, dpr);
      if (t) {
        if (useSprites) rasterBlit(RS, spriteData(t, dir[i], z, dpr), Sprites.S, Math.round(sx * dpr), Math.round(sy * dpr));
        else drawIcon(ctx, t, dir[i], sx, sy, z, dpr);
      }
      if (s > 0) addStones(sp, tx, s, sx, sy, z, fl);
    }
  }
  if (useSprites) rasterFlush(ctx, RS, dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  if (!small) {
    ctx.globalAlpha = Cfg.stoneAlpha;
    ctx.fillStyle = C.stone; ctx.fill(sp);
    drawStoneTexts(ctx, tx);
    ctx.globalAlpha = 1;
    for (let k = 0; k < syms.length; k += 3) drawSymbol(ctx, syms[k], syms[k + 1], syms[k + 2], z);
  }
}
