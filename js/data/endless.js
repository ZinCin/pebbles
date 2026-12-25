'use strict';

const ENDLESS_NODE = { id: 'endless', needs: { after: 'toggle' } };
const ENDLESS = { W: 7, H: 4, ticks: 36, grid: [2, 4, 7], types: [[1, 36], [3, 22], [4, 8], [12, 10], [5, 8], [2, 4]] };

function rngOf(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function endlessRun(cells, io, a, b, ticks) {
  const w = new World();
  w.setCell(0, io.ya, 1, 1, 0); w.setCell(0, io.yb, 1, 1, 0);
  for (const k in cells) { const c = cells[k]; w.setCell(c[0], c[1], c[2], c[3], 0); }
  w.setStones(0, io.ya, a); w.setStones(0, io.yb, b);
  const x = ENDLESS.W + 1, out = [];
  for (let t = 1; t <= ticks + 14; t++) { w.step(); if (t === ticks) out.push(w.stAt(x, io.o1), w.stAt(x, io.o2)); }
  out.push(w.stAt(x, io.o1), w.stAt(x, io.o2));
  return out;
}

function endlessScore(cells, io) {
  const T = ENDLESS.ticks, g = ENDLESS.grid, rows = [];
  for (const a of g) for (const b of g) {
    const r = endlessRun(cells, io, a, b, T);
    if (r[0] !== r[2] || r[1] !== r[3] || r[0] > 40 || r[1] > 40) return null;
    rows.push([a, b, r[0], r[1]]);
  }
  const d1 = new Set(rows.map(r => r[2])), d2 = new Set(rows.map(r => r[3]));
  let depA = 0, depB = 0;
  for (const r of rows) for (const q of rows) {
    if (r[0] === q[0] && r[1] !== q[1] && (r[2] !== q[2] || r[3] !== q[3])) depB = 1;
    if (r[1] === q[1] && r[0] !== q[0] && (r[2] !== q[2] || r[3] !== q[3])) depA = 1;
  }
  let gad = 0, n = 0, kinds = new Set();
  for (const k in cells) { n++; if ([3, 4, 12].includes(cells[k][2])) { gad++; kinds.add(cells[k][2]); } }
  const same = rows.every(r => r[2] === r[0] || r[2] === r[1]) || rows.every(r => r[3] === r[0] || r[3] === r[1]);
  const ok = d1.size >= 3 && d2.size >= 3 && depA && depB && gad >= 2 && kinds.size >= 2 && n >= 8 && n <= 15 && !same && d1.size + d2.size >= 7 && rows.filter(r => r[2] !== r[3]).length >= 4;
  return { score: Math.min(d1.size, 6) + Math.min(d2.size, 6) + Math.min(rows.filter(r => r[2] !== r[3]).length, 6) - Math.max(0, n - 12) + (depA + depB) * 4 + Math.min(kinds.size, 3) * 2 + Math.min(gad, 4), ok, rows };
}

function endlessBackbone(rnd, io) {
  const cells = {}, W = ENDLESS.W, H = ENDLESS.H;
  const path = (ya, yo) => {
    let x = 1, y = ya; const pts = [[x, y]];
    while (x < W || y !== yo) {
      if (y !== yo && (x === W || rnd() < 0.4)) y += Math.sign(yo - y); else x++;
      pts.push([x, y]);
    }
    pts.forEach((p, i) => {
      const n = pts[i + 1] || [W + 1, yo], d = n[0] > p[0] ? 1 : n[1] > p[1] ? 2 : 0;
      cells[p[0] + ',' + p[1]] = [p[0], p[1], 1, d];
    });
  };
  path(io.ya, io.o1); path(io.yb, io.o2);
  return cells;
}

function endlessMutate(cells, rnd) {
  const W = ENDLESS.W, H = ENDLESS.H, out = Object.assign({}, cells), keys = Object.keys(out);
  let x, y;
  if (keys.length && rnd() < 0.6) { const c = out[keys[Math.floor(rnd() * keys.length)]]; x = c[0] + [0, 1, 0, -1][Math.floor(rnd() * 4)]; y = c[1] + [-1, 0, 1, 0][Math.floor(rnd() * 4)]; }
  else { x = 1 + Math.floor(rnd() * W); y = Math.floor(rnd() * (H + 1)); }
  if (x < 1 || x > W || y < 0 || y > H) return out;
  const k = x + ',' + y;
  if (rnd() < 0.25) { delete out[k]; return out; }
  let r = rnd() * 96, t = 1;
  for (const [tt, wt] of ENDLESS.types) { if (r < wt) { t = tt; break; } r -= wt; }
  const d = t === 3 || t === 12 ? Math.floor(rnd() * 8) : Math.floor(rnd() * 4);
  out[k] = [x, y, t, d];
  return out;
}

async function genEndless(seed, yieldFn) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const rnd = rngOf(seed * 131 + attempt * 7919 + 1), H = ENDLESS.H, rows = [0, 1, 2, 3, 4].slice(0, H + 1);
    const pick = () => rows.splice(Math.floor(rnd() * rows.length), 1)[0];
    const io = { ya: pick(), yb: pick(), o1: pick(), o2: pick() };
    let cells = endlessBackbone(rnd, io), cur = endlessScore(cells, io);
    if (!cur) continue;
    for (let it = 0; it < 1200; it++) {
      if (yieldFn && it % 40 === 0) await yieldFn();
      const c2 = endlessMutate(cells, rnd), s2 = endlessScore(c2, io);
      if (!s2) continue;
      if (s2.score >= cur.score) { cells = c2; cur = s2; }
      if (cur.ok && cur.score >= 18) return endlessPuzzle(seed, cells, io, rnd);
    }
  }
  return null;
}

function endlessPuzzle(seed, cells, io, rnd) {
  const W = ENDLESS.W, H = ENDLESS.H, T = ENDLESS.ticks, seen = new Set(), pairs = [];
  while (pairs.length < 8) { const a = 1 + Math.floor(rnd() * 9), b = 1 + Math.floor(rnd() * 9), k = a + ',' + b; if (!seen.has(k)) { seen.add(k); pairs.push([a, b]); } }
  const tests = pairs.map(([a, b]) => {
    const r = endlessRun(cells, io, a, b, T);
    return { a, b, x: r[0], y: r[1], inject: [[0, 0, io.ya, a], [0, 0, io.yb, b]], ticks: T, expect: [[W + 1, io.o1, r[0]], [W + 1, io.o2, r[1]]] };
  });
  const labels = { ru: ['A', 'B'], en: ['A', 'B'] }, above = io.ya < io.yb, outAbove = io.o1 < io.o2;
  const ex = (a, b, x, y) => `A=${a}, B=${b}: ` + (outAbove ? `X=${x}, Y=${y}` : `X=${y}, Y=${x}`);
  const lines = tests.slice(0, 6).map(t => ex(t.a, t.b, t.x, t.y)).join('<br>');
  const inRu = above ? 'A сверху, B снизу' : 'B сверху, A снизу', inEn = above ? 'A on top, B below' : 'B on top, A below';
  const p = {
    id: 'endless-' + seed, endless: true, seed, view: [(W + 1) / 2, H / 2 + 0.5, Math.max(30, Math.min(60, Math.floor(Math.min(720 / (W + 4), 480 / (H + 3)))))],
    region: [1, 0, W, H], allow: [1, 2, 3, 4, 5, 7, 12], fixed: [[0, io.ya, ['wr']], [0, io.yb, ['wr']]], lock: [[W + 1, io.o1], [W + 1, io.o2]], tests,
    ru: ['Бесконечный уровень', `Входы: ${inRu}. Выходы: X сверху, Y снизу. Найдите правило по примерам, проверка идёт и по другим числам.<br>${lines}`],
    en: ['Endless level', `Inputs: ${inEn}. Outputs: X on top, Y below. Find the rule from the examples, other numbers are checked too.<br>${lines}`],
  };
  p.ref = Object.values(cells).map(c => ({ x: c[0], y: c[1], t: c[2], d: c[3] }));
  return puzzleCheck(p, p.ref).ok ? p : null;
}

