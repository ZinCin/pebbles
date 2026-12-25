'use strict';

const UPZ = {
  key: 'pebble-upz', MARK: 'PEBBLEPZ1:',
  load() { try { const a = JSON.parse(localStorage.getItem(this.key) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
  save(a) { try { localStorage.setItem(this.key, JSON.stringify(a)); } catch (e) {  UPZ.mem = a; } },
};
const UT = { 1: 'w', 2: 'x', 3: 'c', 4: 'd', 5: 'W', 6: 's', 7: 'o', 8: 'b', 9: 'R', 10: 'S', 12: 'v' };
function cellToken(t, d, s) {
  if (t === 11) return '#' + String.fromCodePoint(s || 63);
  let l = UT[t]; if (!l) return null;
  if ((t === 3 && (d & 4)) ) l = 'f'; if (t === 10 && (d & 4)) l = 'Z';
  return l + (DIRECTIONAL[t] ? 'urdl'[d & 3] : '');
}
function worldCells(w, pred) {
  const out = [];
  for (const c of w.chunks.values()) for (let i = 0; i < 1024; i++) {
    const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5);
    if (pred && !pred(x, y)) continue;
    if (c.type[i] || c.st[i]) out.push({ x, y, t: c.type[i], d: c.dir[i], s: stOf(c, i), tok: c.type[i] ? cellToken(c.type[i], c.dir[i], stOf(c, i)) : null });
  }
  return out;
}
function buildUserPuzzle(world0, region, cases, title, text) {
  const inR = (x, y) => x >= region.x0 && x <= region.x1 && y >= region.y0 && y <= region.y1;
  const fixedCells = worldCells(world0, (x, y) => !inR(x, y)).filter(c => c.tok);
  const sol = worldCells(world0, inR).filter(c => c.tok);
  const allow = [...new Set(sol.map(c => c.t).filter(t => t !== 11))]; if (!allow.length) allow.push(1);
  const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  let x0 = region.x0, y0 = region.y0, x1 = region.x1, y1 = region.y1;
  for (const c of fixedCells) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); }
  const z = Math.max(24, Math.min(56, Math.floor(Math.min(760 / (x1 - x0 + 3), 480 / (y1 - y0 + 3)))));
  return {
    id, user: true, view: [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, z], region: [region.x0, region.y0, region.x1, region.y1], allow,
    fixed: fixedCells.map(c => [c.x, c.y, [c.tok]]), lock: [], pre: [], tests: cases,
    solution: sol.map(c => [c.x, c.y, [c.tok]]), ru: [title, text], en: [title, text],
  };
}
function recordCase(world, region, ticks) {
  const inR = (x, y) => x >= region.x0 && x <= region.x1 && y >= region.y0 && y <= region.y1;
  const inject = worldCells(world, (x, y) => !inR(x, y)).filter(c => c.t !== 11 && c.s > 0).map(c => [0, c.x, c.y, c.s]);
  const w = new World(); w.fromData(world.toData());
  for (let i = 0; i < ticks; i++) w.step();
  const expect = worldCells(w, (x, y) => !inR(x, y)).filter(c => c.t !== 11 && c.s > 0).map(c => [c.x, c.y, c.s]);
  return { inject, ticks, expect };
}
function renderUserPuzzles() {
  const box = $('upzList'), s = S(), prog = PZ.load(); box.innerHTML = '';
  const all = UPZ.load(); $('upzSec').hidden = !all.length;
  all.forEach((p, i) => {
    const b = mk('div', 'pzc'), done = prog[p.id] && prog[p.id].done;
    b.append(mk('div', 'num', s.upzOne), mk('div', 'nm', tr(p)[0]));
    if (tr(p)[1]) b.appendChild(mk('div', 'sub', tr(p)[1]));
    if (done) { b.classList.add('done'); const ok = mk('span', 'ok'); ok.innerHTML = icon('check'); b.appendChild(ok); }
    const acts = mk('div', 'corner upz');
    acts.append(iconBtn('download', s.export, () => shareUserPuzzle(p)), (() => { const d = iconBtn('trash', s.del, () => {}); armIcon(d, () => { const a = UPZ.load(); a.splice(i, 1); UPZ.save(a); renderUserPuzzles(); }); return d; })());
    b.append(acts); b.onclick = () => openPuzzle(-1, p); box.appendChild(b);
  });
}
function shareUserPuzzle(p) {
  const w = new World(); for (const b of p.fixed) placeBlock(w, b[0], b[1], b[2]);
  const pack = { t: p.ru, r: p.region, a: p.allow, T: p.tests, m: p.max || 0, l: p.lock || [] };
  exportDialog(w.toData(), p.ru[0], UPZ.MARK + JSON.stringify(pack));
}
function puzzleFromShared(name, w, desc) {
  const pack = JSON.parse(desc.slice(UPZ.MARK.length));
  if (!Array.isArray(pack.T) || !Array.isArray(pack.r) || pack.r.length !== 4 || !Array.isArray(pack.a)) throw new Error('bad');
  const fixed = worldCells(w).filter(c => c.tok).map(c => [c.x, c.y, [c.tok]]);
  let x0 = pack.r[0], y0 = pack.r[1], x1 = pack.r[2], y1 = pack.r[3];
  for (const f of fixed) { x0 = Math.min(x0, f[0]); x1 = Math.max(x1, f[0]); y0 = Math.min(y0, f[1]); y1 = Math.max(y1, f[1]); }
  const z = Math.max(24, Math.min(56, Math.floor(Math.min(760 / (x1 - x0 + 3), 480 / (y1 - y0 + 3)))));
  const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const t = Array.isArray(pack.t) ? [String(pack.t[0] || name).slice(0, 80), String(pack.t[1] || '').slice(0, 1000)] : [name, ''];
  return { id, user: true, view: [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, z], region: pack.r.map(Number), allow: pack.a.map(Number), fixed, lock: Array.isArray(pack.l) ? pack.l : [], max: +pack.m || 0, pre: [], tests: pack.T, ru: t, en: t };
}
