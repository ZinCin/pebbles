'use strict';

const MINZ = 0.004;
const SPEEDS = [1, 2, 5, 10, 20, 50, 100, 250, 1000, Infinity];

const CELL_TOOLS = [
  { k: '1', t: 1 }, { k: '2', t: 5 }, { k: '3', t: 3 }, { k: '4', t: 4 }, { k: '5', t: 8 },
  { k: '6', t: 10 }, { k: '7', t: 12 }, { k: '8', t: 9 }, { k: '9', t: 2 }, { k: '0', t: 6 },
];
const MISC_TOOLS = [{ k: 'C', tool: 'stone', id: 'stone' }, { k: 'T', tool: 'text', id: 'text', t: 11 }, { k: 'I', tool: 'disp', id: 'disp' }];

const E = {
  world: new World(), meta: null, tutorial: null,
  view: { x: 0, y: 0, z: 40 },
  tool: 'none',
  brush: { t: 1, d: 1, flip: 0 },
  running: false, speedIdx: 1, acc: 0, last: 0, snap: null, batch: 0,
  sel: null, clip: null, paste: false, grab: null, hl: [],
  undo: [], redo: [], cur: null,
  mouse: { sx: 0, sy: 0, cx: 0, cy: 0, inside: false },
  keys: new Set(), vel: { x: 0, y: 0 }, zt: null, pt: null, grid: true, need: true,
  puzzleDirty: false, selHold: null, textCur: null, eraseMode: false, puzzle: null, force: false, selStat: null,
  dirtySave: false, lastSave: 0, saving: false,
  tw: { t0: 0, n: 0, tps: 0 }, fps: { t0: 0, n: 0, v: 0 },
  W: 0, H: 0, dpr: 1,
};
function need() { E.need = true; }
function cellOf(sx, sy) {
  const z = E.view.z;
  return [Math.floor(E.view.x + (sx - E.W / 2) / z), Math.floor(E.view.y + (sy - E.H / 2) / z)];
}

function beginEdit() { if (!E.cur) E.cur = []; }
function endEdit() {
  if (E.cur && E.cur.length) { E.undo.push(E.cur); if (E.undo.length > 300) E.undo.shift(); E.redo.length = 0; }
  E.cur = null;
}
function edit(x, y, nt, nd, ns) {
  const w = E.world;
  const ot = w.typeAt(x, y), od = w.dAt(x, y), os = w.valAt(x, y);
  if (E.puzzle && !E.force && !puzzleCanEdit(x, y, nt, ns)) { puzzleDenied(); return false; }
  if (ot === 11 && nt === undefined) return false;
  if (ot === 11 && nt !== undefined && nt !== 11 && ns === undefined) ns = 0;
  if (nt === 11 && ns === undefined) ns = os;
  let mask = 0;
  if (nt !== undefined) {
    const dd = (DIRECTIONAL[nt] ? (nd & (VARIANT[nt] ? 7 : 3)) : 0) | (nt ? nd & 8 : 0);
    if (nt !== ot || dd !== od) mask |= 1;
  }
  if (ns !== undefined) { ns = normSt(ns); if (ns !== os) mask |= 2; }
  if (!mask) return false;
  if (mask & 1) w.setType(x, y, nt, nd);
  if (mask & 2) { w.setStones(x, y, ns); pstNote(x, y, ns); }
  const solo = !E.cur;
  if (solo) beginEdit();
  E.cur.push([x, y, mask, ot, od, os, w.typeAt(x, y), w.dAt(x, y), w.valAt(x, y)]);
  if (solo) endEdit();
  if (!E.running) E.snap = null;
  if (E.puzzle && !E.force) E.puzzleDirty = true;
  E.dirtySave = true; need();
  return true;
}
function pstNote(x, y, n) { if (E.puzzle && E.puzzle.pst) { if (n) E.puzzle.pst[x + ',' + y] = n; else delete E.puzzle.pst[x + ',' + y]; } }
function applyEntries(list, undo) {
  const w = E.world;
  for (const e of (undo ? list.slice().reverse() : list)) {
    const [x, y, mask, ot, od, os, nt, nd, ns] = e;
    if (mask & 1) w.setType(x, y, undo ? ot : nt, undo ? od : nd);
    if (mask & 2) { w.setStones(x, y, undo ? os : ns); pstNote(x, y, undo ? os : ns); }
  }
  if (!E.running) E.snap = null;
  if (E.puzzle) E.puzzleDirty = true;
  E.dirtySave = true; need();
}
function undo() { endEdit(); const l = E.undo.pop(); if (l) { applyEntries(l, true); E.redo.push(l); } }
function redo() { endEdit(); const l = E.redo.pop(); if (l) { applyEntries(l, false); E.undo.push(l); } }

function interact(x, y) {
  const t = E.world.typeAt(x, y);
  if (t !== 8 && t !== 10) return false;
  E.force = true;
  if (t === 8) edit(x, y, undefined, undefined, addSt(E.world.valAt(x, y), 1));
  else edit(x, y, 10, E.world.dirAt(x, y) ^ 4);
  E.force = false; return true;
  return false;
}
function brushDir(x, y) {
  const b = E.brush;
  return (DIRECTIONAL[b.t] ? (b.d & 3) | (b.t === 3 || b.t === 12 ? b.flip << 2 : 0) : 0) | (b.t === 10 ? 4 : 0) | (x !== undefined && E.world.dispAt(x, y) ? 8 : 0);
}
function rotCell(d, step) { return (((d & 3) + step) & 3) | (d & 12); }

function nonEmptyIn(r) {
  const out = [], w = E.world;
  const cx0 = r.x0 >> 5, cx1 = r.x1 >> 5, cy0 = r.y0 >> 5, cy1 = r.y1 >> 5;
  const scan = c => {
    for (let i = 0; i < N; i++) {
      if (!c.type[i] && !c.st[i]) continue;
      const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5);
      if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) out.push({ x, y, t: c.type[i], d: c.dir[i] | (c.disp[i] << 3), s: stOf(c, i) });
    }
  };
  if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > w.chunks.size) {
    for (const c of w.chunks.values()) if (c.cx >= cx0 && c.cx <= cx1 && c.cy >= cy0 && c.cy <= cy1) scan(c);
  } else {
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const c = w.getChunk(cx, cy, false); if (c) scan(c); }
  }
  return out;
}
function xform(cells, w, h, op) {
  const out = [];
  for (const c of cells) {
    let nx, ny, d = c.d;
    if (op === 'cw') { nx = h - 1 - c.dy; ny = c.dx; if (DIRECTIONAL[c.t]) d = rotCell(d, 1); }
    else if (op === 'ccw') { nx = c.dy; ny = w - 1 - c.dx; if (DIRECTIONAL[c.t]) d = rotCell(d, 3); }
    else {
      nx = w - 1 - c.dx; ny = c.dy;
      if (DIRECTIONAL[c.t]) { const q = d & 3; d = (q === 1 ? 3 : q === 3 ? 1 : q) | (d & 12); if (c.t === 3 || c.t === 12) d ^= 4; }
    }
    out.push({ dx: nx, dy: ny, t: c.t, d, s: c.s });
  }
  return op === 'mir' ? { cells: out, w, h } : { cells: out, w: h, h: w };
}
function selCells() {
  const r = E.sel;
  return nonEmptyIn(r).map(c => ({ dx: c.x - r.x0, dy: c.y - r.y0, t: c.t, d: c.d, s: c.s }));
}
function copySel(quiet) {
  if (!E.sel) return false;
  const r = E.sel, cells = selCells();
  E.clip = { cells, w: r.x1 - r.x0 + 1, h: r.y1 - r.y0 + 1 };
  if (!quiet) toast(S().copiedN(cells.length));
  return true;
}
function clearSel() {
  if (!E.sel) return;
  beginEdit(); for (const c of nonEmptyIn(E.sel)) edit(c.x, c.y, 0, 0, 0); endEdit();
}
function placeClip(clip, ax, ay) {
  beginEdit(); for (const c of clip.cells) edit(ax + c.dx, ay + c.dy, c.t, c.d, c.s); endEdit();
}
function clipAnchor(cx, cy) {
  if (E.grab) return [cx - E.grab[0], cy - E.grab[1]];
  return [cx - (E.clip.w >> 1), cy - (E.clip.h >> 1)];
}
function selTransform(op) {
  const r = E.sel, list = selCells(), w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
  const res = xform(list, w, h, op);
  beginEdit();
  for (const c of list) edit(r.x0 + c.dx, r.y0 + c.dy, 0, 0, 0);
  for (const c of res.cells) edit(r.x0 + c.dx, r.y0 + c.dy, c.t, c.d, c.s);
  endEdit();
  E.sel = { x0: r.x0, y0: r.y0, x1: r.x0 + res.w - 1, y1: r.y0 + res.h - 1 };
}
function tileSel(a, b) {
  const r = E.sel; if (!r || a * b < 2) return;
  const list = selCells(), w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
  if (list.length * (a * b - 1) > 3000000 || a * w > 1e6 || b * h > 1e6) { toast(S().tileBig); return; }
  beginEdit();
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) {
    if (!i && !j) continue;
    const ox = r.x0 + i * w, oy = r.y0 + j * h;
    for (const c of list) edit(ox + c.dx, oy + c.dy, c.t, c.d, c.s);
  }
  endEdit();
  E.sel = { x0: r.x0, y0: r.y0, x1: r.x0 + a * w - 1, y1: r.y0 + b * h - 1 };
  need();
}
function startMove() {
  if (!E.sel || !copySel(true)) return;
  clearSel(); E.sel = null; E.paste = 'move'; need(); onModeChange();
}
function setSelStones(n) {
  const r = E.sel;
  if (!r) return;
  if ((r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1) > 20000) { toast('> 20000'); return; }
  beginEdit();
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) edit(x, y, undefined, undefined, n);
  endEdit();
}

function setDir(d) {
  if (E.paste && E.clip) { if (d === 3 || d === 1) { E.clip = xform(E.clip.cells, E.clip.w, E.clip.h, d === 1 ? 'cw' : 'ccw'); need(); } return; }
  if (E.sel) { if (d === 3 || d === 1) { selTransform(d === 1 ? 'cw' : 'ccw'); need(); } return; }
  E.brush.d = d; need();
}
function doFlip() {
  if (E.paste && E.clip) { E.clip = xform(E.clip.cells, E.clip.w, E.clip.h, 'mir'); need(); return; }
  if (E.sel) { selTransform('mir'); need(); return; }
  E.brush.flip ^= 1; need();
}
function pickTool(item) {
  E.paste = false;
  if (E.sel) { E.sel = null; }
  if (item.tool) { E.tool = E.tool === item.tool ? 'none' : item.tool; E.textCur = null; }
  else if (E.tool === 'brush' && E.brush.t === item.t) E.tool = 'none';
  else { E.tool = 'brush'; E.brush.t = item.t; }
  refreshPalette(); onModeChange(); need();
}
function cancelMode() {
  E.paste = false; E.grab = null; E.sel = null; E.tool = 'none'; E.textCur = null; E.selHold = null; E.eraseMode = false; E.pipeMode = false;
  refreshPalette(); onModeChange(); need();
}
function selHoldStart() {
  const m = E.mouse;
  if (!m.inside || E.selHold) return;
  E.paste = false; E.grab = null; E.sel = null;
  E.selHold = { ax: m.cx, ay: m.cy, moved: false };
  onModeChange(); need();
}
function selHoldMove() {
  const h = E.selHold, m = E.mouse; if (!h) return;
  if (m.cx !== h.ax || m.cy !== h.ay) h.moved = true;
  if (h.moved) E.sel = { x0: Math.min(h.ax, m.cx), y0: Math.min(h.ay, m.cy), x1: Math.max(h.ax, m.cx), y1: Math.max(h.ay, m.cy) };
}
function selHoldEnd() { if (!E.selHold) return; E.selHold = null; onModeChange(); need(); }
function selectionStats() {
  const r = E.sel; if (!r) return null;
  const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, key = r.x0 + ',' + r.y0 + ',' + w + ',' + h, now = performance.now();
  let st = E.selStat;
  if (!st || st.key !== key || (now - st.t > 250 && st.ver !== E.world.tick + ':' + E.undo.length)) {
    let n = 0; for (const c of nonEmptyIn(r)) if (c.t) n++;
    st = E.selStat = { key, w, h, n, t: now, ver: E.world.tick + ':' + E.undo.length };
  }
  return st;
}
function toolByKey(k) { return CELL_TOOLS.concat(MISC_TOOLS).find(q => q.k === k); }
function pipette() {
  const m = E.mouse; if (!m.inside) return;
  const w = E.world, t = w.typeAt(m.cx, m.cy);
  E.paste = false; E.sel = null;
  if (!t) { E.tool = 'none'; refreshPalette(); onModeChange(); need(); return; }
  if (t === 11) { E.tool = 'text'; E.textCur = { x: m.cx, y: m.cy, x0: m.cx }; refreshPalette(); onModeChange(); need(); return; }
  E.tool = 'brush'; E.brush.t = t;
  if (DIRECTIONAL[t]) { const d = w.dirAt(m.cx, m.cy); E.brush.d = d & 3; if (t === 3 || t === 12) E.brush.flip = (d >> 2) & 1; }
  refreshPalette(); onModeChange(); need();
}

function textType(ch) {
  const c = E.textCur; if (!c) return;
  const t = E.world.typeAt(c.x, c.y);
  if (t !== 0 && t !== 11) return;
  if (ch === ' ') edit(c.x, c.y, 0, 0, 0); else edit(c.x, c.y, 11, 0, ch.codePointAt(0));
  c.x++; need();
}
function textKey(e) {
  const c = E.textCur; if (!c) return false;
  if (e.key === 'Escape') { E.textCur = null; return true; }
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (e.key === 'Enter') { c.y++; c.x = c.x0; need(); return true; }
  if (e.key === 'Backspace') { c.x--; if (E.world.typeAt(c.x, c.y) === 11) edit(c.x, c.y, 0, 0, 0); need(); return true; }
  if (e.key === 'Delete') { if (E.world.typeAt(c.x, c.y) === 11) edit(c.x, c.y, 0, 0, 0); return true; }
  if (e.key.startsWith('Arrow')) { c.x += e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; c.y += e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; c.x0 = c.x; need(); return true; }
  if (e.key.length >= 1 && [...e.key].length === 1) { textType(e.key); return true; }
  return false;
}
function deleteAtMouse() {
  if (E.sel) { clearSel(); return; }
  const m = E.mouse; if (m.inside) edit(m.cx, m.cy, 0, 0, 0);
}

async function saveSelAsPlan(name, noStones) {
  if (!E.sel) { toast(S().noSel); return; }
  const r = E.sel;
  let cells = selCells();
  if (noStones) cells = cells.filter(c => c.t).map(c => ({ ...c, s: 0 }));
  if (!cells.length) { toast(S().bpEmpty); return; }
  await Store.savePlan({ id: Store.newId(), name: name || 'Plan', w: r.x1 - r.x0 + 1, h: r.y1 - r.y0 + 1, created: Date.now(), cells });
  toast(S().bpSaved);
}
function planToData(p) {
  const w = new World();
  for (const c of p.cells) w.setCell(c.dx, c.dy, c.t, c.d, c.s);
  const d = w.toData(); d.rng = 0; return d;
}
function planFromData(name, data) {
  const w = new World(); w.fromData(data);
  const cells = []; let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
  for (const c of w.chunks.values()) for (let i = 0; i < N; i++) {
    if (!c.type[i] && !c.st[i]) continue;
    const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    cells.push({ x, y, t: c.type[i], d: c.dir[i] | (c.disp[i] << 3), s: stOf(c, i) });
  }
  if (!cells.length) throw new Error('empty');
  return { id: Store.newId(), name: name || 'Plan', w: x1 - x0 + 1, h: y1 - y0 + 1, created: Date.now(), cells: cells.map(c => ({ dx: c.x - x0, dy: c.y - y0, t: c.t, d: c.d, s: c.s })) };
}
