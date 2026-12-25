'use strict';


const PUZZLES = [
  { id: 'deliver', view: [3, 0.5, 60], region: [1, 0, 5, 0], allow: [1], fixed: [[0, 0, ['wr']]], lock: [[6, 0]],
    tests: [{ inject: [[0, 0, 0, 3]], ticks: 12, expect: [[6, 0, 3]] }, { inject: [[0, 0, 0, 7]], ticks: 12, expect: [[6, 0, 7]] }],
    solution: [[1, 0, ['wr wr wr wr wr']]],
    ru: ['Доставка', 'Доставьте камни из первой клетки в отмеченную клетку справа.'],
    en: ['Delivery', 'Bring the pebbles from the first cell to the marked cell on the right.'] },
  { id: 'turn', view: [3, 1.5, 56], region: [1, 0, 5, 2], allow: [1], fixed: [[0, 0, ['wr . x']], [2, 1, ['x']]], lock: [[5, 3]],
    tests: [{ inject: [[0, 0, 0, 4]], ticks: 20, expect: [[5, 3, 4]] }],
    solution: [[1, 0, ['wd']], [1, 1, ['wd']], [1, 2, ['wr wr wr wr wd']]],
    ru: ['Обход', 'Клетки с крестиком уничтожают камни. Доставьте все камни в отмеченную клетку.'],
    en: ['Detour', 'Cells with a cross destroy pebbles. Bring all the pebbles to the marked cell.'] },
  { id: 'sum', view: [2.5, 1, 56], region: [1, 0, 3, 2], allow: [1], fixed: [[0, 0, ['wr']], [0, 2, ['wr']]], lock: [[3, 1]],
    tests: [{ inject: [[0, 0, 0, 3], [0, 0, 2, 4]], ticks: 15, expect: [[3, 1, 7]] }, { inject: [[0, 0, 0, 1], [2, 0, 2, 1]], ticks: 15, expect: [[3, 1, 2]] }, { inject: [[0, 0, 0, 6]], ticks: 15, expect: [[3, 1, 6]] }],
    solution: [[1, 0, ['wr wr wd']], [1, 2, ['wr wr wu']]],
    ru: ['Сумма', 'Сложите оба числа камней в отмеченной клетке.'],
    en: ['Sum', 'Add both numbers of pebbles together in the marked cell.'] },
  { id: 'bridge', view: [3, 2, 52], region: [1, 1, 5, 3], allow: [1, 5], fixed: [[0, 2, ['wr']], [3, 0, ['wd']]], lock: [[6, 2], [3, 4]],
    tests: [{ inject: [[0, 0, 2, 2], [0, 3, 0, 5]], ticks: 25, expect: [[6, 2, 2], [3, 4, 5]] }, { inject: [[0, 0, 2, 4], [3, 3, 0, 1]], ticks: 25, expect: [[6, 2, 4], [3, 4, 1]] }],
    solution: [[1, 2, ['wr Wr wd wr wr']], [3, 1, ['wd']], [3, 3, ['wd']]],
    ru: ['Мост', 'Два потока пересекаются. Каждый должен прийти в свою отмеченную клетку, не смешавшись с другим.'],
    en: ['Bridge', 'Two streams cross. Each must reach its own marked cell without mixing with the other.'] },
  { id: 'wall', view: [3.5, 2, 48], region: [1, 0, 6, 4], allow: [1, 5], max: 6, fixed: [[0, 2, ['wr']], [3, 0, ['x', 'x', 'x', 'x', 'x']]], lock: [[7, 2]],
    tests: [{ inject: [[0, 0, 2, 5]], ticks: 25, expect: [[7, 2, 5]] }, { inject: [[0, 0, 2, 1]], ticks: 25, expect: [[7, 2, 1]] }],
    solution: [[1, 2, ['wr Wr']], [4, 2, ['wr wr wr']]],
    ru: ['Стена', 'Проведите камни сквозь стену. Можно поставить не больше шести клеток.'],
    en: ['The wall', 'Get the pebbles through the wall. You may place at most six cells.'] },
  { id: 'gap', view: [3.5, 0.5, 52], region: [1, 0, 6, 0], allow: [5], max: 3, fixed: [[0, 0, ['wr']]], lock: [[7, 0]],
    tests: [{ inject: [[0, 0, 0, 5]], ticks: 20, expect: [[7, 0, 5]] }],
    solution: [[1, 0, ['Wr . Wr . Wr']]],
    ru: ['Через пропасть', 'Разрешены только двойные проводники, не больше трёх. До цели семь клеток.'],
    en: ['Across the gap', 'Only double wires are allowed, at most three. The target is seven cells away.'] },
  { id: 'triple', view: [5, 2, 48], region: [3, 1, 7, 3], allow: [1, 4], fixed: [[5, 4, ['wu']]], lock: [[5, 0]],
    tests: [{ inject: [[0, 5, 4, 5]], ticks: 25, expect: [[5, 0, 12]] }, { inject: [[0, 5, 4, 3]], ticks: 25, expect: [[5, 0, 6]] }, { inject: [[0, 5, 4, 1]], ticks: 25, expect: [[5, 0, 0]] }],
    solution: [[5, 1, ['wu']], [4, 2, ['wr wu wl']], [4, 3, ['wu du wu']]],
    ru: ['Утроение', 'Из n камней в отмеченной клетке должно оказаться 3(n-1). Из пяти камней получается двенадцать.'],
    en: ['Tripling', 'From n pebbles the marked cell must receive 3(n-1). Five pebbles become twelve.'] },
  { id: 'threshold', view: [3, 2.5, 52], region: [1, 2, 5, 3], allow: [1, 3], fixed: [[3, 4, ['wu']]], lock: [[0, 2], [6, 2], [3, 1]],
    tests: [
      { inject: [[0, 3, 1, 3], [0, 3, 4, 5]], ticks: 25, expect: [[6, 2, 5], [0, 2, 0]] },
      { inject: [[0, 3, 1, 3], [0, 3, 4, 2]], ticks: 25, expect: [[6, 2, 0], [0, 2, 2]] },
      { inject: [[0, 3, 1, 3], [0, 3, 4, 3]], ticks: 25, expect: [[6, 2, 0], [0, 2, 3]] },
      { inject: [[0, 3, 1, 3], [0, 3, 4, 9]], ticks: 25, expect: [[6, 2, 9], [0, 2, 0]] }],
    solution: [[3, 3, ['wu']], [1, 2, ['wl wl cu wr wr']]],
    ru: ['Порог', 'В клетке над стрелкой лежат 3 камня. Если пришло строго больше трёх, камни должны оказаться в правой отмеченной клетке, иначе в левой.'],
    en: ['Threshold', 'The cell above the arrow holds 3 pebbles. If strictly more than three arrive, the pebbles must end up in the right marked cell, otherwise in the left one.'] },
  { id: 'divide', view: [3, 3, 52], region: [1, 3, 5, 4], allow: [1, 12], fixed: [[3, 5, ['wu']]], lock: [[0, 3], [6, 3], [3, 2]],
    tests: [
      { inject: [[0, 3, 2, 2], [0, 3, 5, 7]], ticks: 25, expect: [[6, 3, 3], [0, 3, 1]] },
      { inject: [[0, 3, 2, 2], [0, 3, 5, 10]], ticks: 25, expect: [[6, 3, 5], [0, 3, 0]] },
      { inject: [[0, 3, 2, 2], [0, 3, 5, 1]], ticks: 25, expect: [[6, 3, 0], [0, 3, 1]] }],
    solution: [[3, 4, ['wu']], [1, 3, ['wl wl vu wr wr']]],
    ru: ['Деление на два', 'Разделите число на два. Целая часть должна прийти в правую отмеченную клетку, остаток в левую. В клетке над стрелкой лежат 2 камня.'],
    en: ['Divide by two', 'Divide the number by two. The whole part must arrive in the right marked cell, the remainder in the left one. The cell above the arrow holds 2 pebbles.'] },
  { id: 'compare', view: [3.5, 2, 44], region: [1, 0, 6, 4], allow: [1, 3], fixed: [[0, 3, ['wr']], [0, 0, ['wr']]], lock: [[7, 2], [0, 2], [4, 1]],
    tests: [
      { inject: [[0, 0, 3, 5], [0, 0, 0, 3]], ticks: 40, expect: [[7, 2, 5], [0, 2, 0]] },
      { inject: [[0, 0, 3, 2], [0, 0, 0, 6]], ticks: 40, expect: [[7, 2, 0], [0, 2, 2]] },
      { inject: [[0, 0, 3, 4], [0, 0, 0, 4]], ticks: 40, expect: [[7, 2, 0], [0, 2, 4]] },
      { inject: [[0, 0, 3, 7]], ticks: 40, expect: [[7, 2, 7], [0, 2, 0]] }],
    solution: [[1, 0, ['wr wr wr wd']], [1, 3, ['wd']], [1, 4, ['wr wr wr wu']], [4, 3, ['wu']], [4, 2, ['cu']], [5, 2, ['wr wr']], [1, 2, ['wl wl wl']]],
    ru: ['Сравнение', 'Два проводника с камнями. Если у нижнего камней строго больше, чем у верхнего, все камни должны оказаться в правой отмеченной клетке, иначе в левой.'],
    en: ['Comparison', 'Two wires hold pebbles. If the lower one has strictly more than the upper one, all pebbles must end up in the right marked cell, otherwise in the left one.'] },
  { id: 'timer', view: [3, 1, 52], region: [1, 0, 5, 2], allow: [1], fixed: [[0, 0, ['wr']]], lock: [[6, 2]],
    tests: [{ inject: [[0, 0, 0, 1]], ticks: 30, win: [[0, 13, 6, 2, 0, 0], [13, 15, 6, 2, 1, 1]], expect: [[6, 2, 1]] }],
    solution: [[1, 0, ['wr wr wr wd']], [2, 1, ['wl wl wl']], [1, 1, ['wd']], [1, 2, ['wr wr wr wr wr']]],
    ru: ['Таймер', 'Камень должен прийти в отмеченную клетку ровно на четырнадцатом такте: не раньше и не позже.'],
    en: ['Timer', 'The pebble must arrive in the marked cell exactly on the fourteenth tick: not earlier and not later.'] },
  { id: 'toggle', view: [-2, -2, 40], region: [-6, -5, 2, 2], allow: [1, 2, 3, 5, 6, 12], fixed: [[0, 3, ['wu']]], lock: [[0, -1], [-6, -5]], pre: [[0, -1, 2]],
    tests: [{'inject': [[10, 0, 3, 1], [50, 0, 3, 1], [90, 0, 3, 1], [130, 0, 3, 1]], 'ticks': 170, 'win': [[27, 35, -6, -5, 7, 8], [77, 89, -6, -5, 0, 0], [107, 115, -6, -5, 7, 8], [157, 169, -6, -5, 0, 0]]}, {'inject': [[10, 0, 3, 1], [41, 0, 3, 1], [72, 0, 3, 1]], 'ticks': 110, 'win': [[27, 35, -6, -5, 7, 8], [68, 71, -6, -5, 0, 0], [89, 97, -6, -5, 7, 8]]}, {'inject': [], 'ticks': 60, 'win': [[20, 59, -6, -5, 0, 0]]}],
    solution: [[0, 0, ['vu']], [1, 0, ['x']], [2, 0, ['wu']], [0, 1, ['fu']], [1, 1, ['wr']], [2, 1, ['wu']], [0, 2, ['wu']], [-4, 0, ['su']], [-3, 0, ['sr']], [-2, 0, ['cr']], [-1, 0, ['wr']], [-2, 1, ['x']], [-1, 1, ['wu']], [0, -2, ['wl']], [2, -2, ['Wl']], [2, -1, ['wu']], [-5, -5, ['wl']], [-3, -5, ['Wl']], [-2, -5, ['wl']], [-6, -4, ['wu']], [-3, -4, ['sd']], [-2, -4, ['wu']], [-6, -3, ['wu']], [-4, -3, ['x']], [-3, -3, ['cd']], [-2, -3, ['wu']], [-6, -2, ['wu']], [-5, -2, ['x']], [-4, -2, ['wl']], [-3, -2, ['wl']], [-2, -2, ['wl']], [-1, -2, ['wd']], [-6, -1, ['wu']], [-5, -1, ['wl']], [-4, -1, ['cu']], [-3, -1, ['x']], [-2, -1, ['wu']], [-1, -1, ['wd']]],
    ru: ['Т-триггер', 'Один вход и один выход. Каждый камень на входе переключает выход: он либо выдаёт по камню каждый такт, либо молчит. Камни на входе приходят не чаще чем раз в 30 тактов. В клетке над делителем лежат 2 камня.'],
    en: ['T flip-flop', 'One input and one output. Every pebble arriving at the input flips the output: it either emits a pebble every tick or stays silent. Input pebbles come no more often than every 30 ticks. The cell above the divider holds 2 pebbles.'] },
];

function puzzleLockSet(p) {
  const s = new Set();
  const add = (x, y) => s.add(x + ',' + y);
  for (const b of p.fixed) { const w = new World(); placeBlock(w, b[0], b[1], b[2]); for (const c of w.chunks.values()) for (let i = 0; i < 1024; i++) if (c.type[i]) add(c.cx * 32 + (i & 31), c.cy * 32 + (i >> 5)); }
  for (const q of p.lock) add(q[0], q[1]);
  return s;
}
function solutionSize(p) {
  const w = new World();
  for (const b of p.solution) placeBlock(w, b[0], b[1], b[2]);
  let n = 0;
  for (const c of w.chunks.values()) for (let i = 0; i < 1024; i++) if (c.type[i]) n++;
  return n;
}
function puzzleBase(p) {
  const w = new World();
  for (const b of p.fixed) placeBlock(w, b[0], b[1], b[2]);
  return w;
}
function putCell(w, c) { if (c.t) w.setCell(c.x, c.y, c.t, c.d, c.s || 0); else if (c.s) w.setStones(c.x, c.y, c.s); }
function puzzleFresh(p, cells, ti) {
  const w = puzzleBase(p);
  for (const c of cells) putCell(w, c);
  const pre = p.pre || [];
  for (const q of pre) w.setStones(q[0], q[1], q[2]);
  if (ti !== undefined) for (const inj of p.tests[ti].inject) if (inj[0] === 0) w.setStones(inj[1], inj[2], addSt(w.valAt(inj[1], inj[2]), inj[3]));
  return w;
}
function puzzleCheck(p, cells) {
  if (p.max && cells.length > p.max) return { ok: false, failed: -2 };
  for (let ti = 0; ti < p.tests.length; ti++) {
    const T = p.tests[ti], w = puzzleBase(p);
    for (const c of cells) putCell(w, c);
    for (const q of p.pre || []) w.setStones(q[0], q[1], q[2]);
    const wins = T.win || [], rec = new Map();
    for (const q of wins) if (q[0] === 0) rec.set('0,' + q[2] + ',' + q[3], 0);
    for (let t = 0; t < T.ticks; t++) {
      for (const inj of T.inject) if (inj[0] === t) w.setStones(inj[1], inj[2], addSt(w.valAt(inj[1], inj[2]), inj[3]));
      w.step();
      for (const q of wins) if (t + 1 === q[0] || t + 1 === q[1]) rec.set((t + 1) + ',' + q[2] + ',' + q[3], w.valAt(q[2], q[3]));
    }
    for (const q of wins) {
      const d = rec.get(q[1] + ',' + q[2] + ',' + q[3]) - rec.get(q[0] + ',' + q[2] + ',' + q[3]);
      if (!(d >= q[4] && d <= q[5])) return { ok: false, failed: ti, got: d, want: q[4] === q[5] ? q[4] : q[4] + '-' + q[5], at: [q[2], q[3]] };
    }
    for (const e of (T.expect || [])) { const got = w.valAt(e[0], e[1]); if (got !== e[2]) return { ok: false, failed: ti, got, want: e[2], at: [e[0], e[1]] }; }
  }
  return { ok: true, failed: -1 };
}
function puzzleCellsOf(world, p, pst) {
  const r = p.region, out = [], lock = puzzleLockSet(p), seen = new Set();
  const inside = (x, y) => !lock.has(x + ',' + y) && (!r || (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]));
  for (const c of world.chunks.values()) for (let i = 0; i < 1024; i++) {
    const t = c.type[i]; if (!t && !(pst ? 0 : c.st[i])) continue;
    const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5), k = x + ',' + y;
    if (!inside(x, y)) continue;
    seen.add(k); out.push({ x, y, t, d: c.dir[i] | (c.disp[i] << 3), s: pst ? pst[k] || 0 : stOf(c, i) });
  }
  if (pst) for (const k in pst) {
    if (seen.has(k) || !pst[k]) continue;
    const [x, y] = k.split(',').map(Number);
    if (inside(x, y)) out.push({ x, y, t: 0, d: 0, s: pst[k] });
  }
  return out;
}
function puzzleCanEditP(p, x, y, nt, ns) {
  const r = p.region;
  if (r && (x < r[0] || x > r[2] || y < r[1] || y > r[3])) return false;
  if (puzzleLockSet(p).has(x + ',' + y)) return false;
  return nt === undefined || nt === 0 || !p.allow || p.allow.includes(nt);
}

