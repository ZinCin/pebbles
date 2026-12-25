'use strict';


(function () {
  const R = [];
  const bboxView = (reg, extra) => {
    const x0 = Math.min(reg[0], ...extra.map(e => e[0])), x1 = Math.max(reg[2], ...extra.map(e => e[0]));
    const y0 = Math.min(reg[1], ...extra.map(e => e[1])), y1 = Math.max(reg[3], ...extra.map(e => e[1]));
    const w = x1 - x0 + 3, h = y1 - y0 + 3;
    return [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, Math.max(30, Math.min(60, Math.floor(Math.min(720 / w, 480 / h))))];
  };
  function lvl(id, rank, ru, en, o) {
    const ins = o.ins || [], outs = o.outs || [];
    const tests = o.tests || o.cases.map(c => {
      const res = o.f(...c);
      return { inject: ins.map((p, i) => [0, p[0], p[1], c[i]]), ticks: o.ticks || 40, expect: outs.map((p, i) => [p[0], p[1], res[i]]) };
    });
    const lock = (o.lock || []).concat(outs);
    R.push({ id, rank, view: o.view || bboxView(o.region, ins.concat(outs, lock)), region: o.region, allow: o.allow, max: o.max, fixed: o.fixed, lock, pre: o.pre, tests, solution: o.solution, needs: o.needs, ru, en });
  }
  const wr = (x, y, s) => [x, y, [s]];

  lvl('fork', 25, ['Развилка', 'Камни из первой клетки должны прийти в обе отмеченные клетки. В каждую по n-1.'], ['Fork', 'Pebbles from the first cell must reach both marked cells, n-1 into each.'], {
    region: [1, 0, 5, 4], allow: [1, 2, 4], fixed: [[0, 2, ['wr']]], ins: [[0, 2]], outs: [[6, 0], [6, 4]], cases: [[5], [2], [9]], f: n => [Math.max(n - 1, 0), Math.max(n - 1, 0)],
    solution: [[1, 2, ['dr']], [2, 2, ['x']], [1, 1, ['wu']], [1, 0, ['wr wr wr wr wr']], [1, 3, ['wd']], [1, 4, ['wr wr wr wr wr']]],
  });
  lvl('decrement', 28, ['Минус один', 'В отмеченную клетку должно прийти на один камень меньше, чем было в начале.'], ['Minus one', 'The marked cell must receive one pebble fewer than there was at the start.'], {
    region: [1, -1, 2, 1], allow: [1, 2, 4], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[3, 0]], cases: [[5], [1], [9], [2]], f: n => [Math.max(n - 1, 0)],
    solution: [[1, 0, ['wr dr']], [2, -1, ['x']], [2, 1, ['x']]],
  });
  lvl('minus3', 52, ['Минус три', 'В отмеченную клетку должно прийти на три камня меньше, но не меньше нуля.'], ['Minus three', 'The marked cell must receive three pebbles fewer, but not below zero.'], {
    region: [1, -1, 4, 1], allow: [1, 2, 4], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[5, 0]], cases: [[7], [3], [2], [12]], f: n => [Math.max(n - 3, 0)],
    solution: [[1, 0, ['wr dr dr dr']], [2, -1, ['x x x']], [2, 1, ['x x x']]],
  });
  lvl('twice', 33, ['Дважды n-1', 'В отмеченную клетку должно прийти 2(n-1) камней.'], ['Twice n-1', 'The marked cell must receive 2(n-1) pebbles.'], {
    region: [1, -1, 4, 1], allow: [1, 2, 4], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[4, 0]], cases: [[5], [3], [1], [2]], f: n => [2 * Math.max(n - 1, 0)],
    solution: [[1, 0, ['wr dr']], [3, 0, ['x']], [2, -1, ['wr wr wd']], [2, 1, ['wr wr wu']]],
  });
  lvl('fork3', 62, ['Три дороги', 'Каждая из трёх отмеченных клеток должна получить n-1 камней.'], ['Three roads', 'Each of the three marked cells must receive n-1 pebbles.'], {
    region: [1, 0, 5, 4], allow: [1, 4], fixed: [[0, 2, ['wr']]], ins: [[0, 2]], outs: [[6, 0], [6, 2], [6, 4]], cases: [[4], [7], [2]], f: n => [n - 1, n - 1, n - 1],
    solution: [[1, 2, ['dr wr wr wr wr']], [1, 1, ['wu']], [1, 0, ['wr wr wr wr wr']], [1, 3, ['wd']], [1, 4, ['wr wr wr wr wr']]],
  });

  lvl('tri-sum', 36, ['Три слагаемых', 'Сложите три числа камней в отмеченной клетке.'], ['Three addends', 'Add three numbers of pebbles together in the marked cell.'], {
    region: [1, 0, 3, 4], allow: [1], fixed: [[0, 0, ['wr']], [0, 2, ['wr']], [0, 4, ['wr']]], ins: [[0, 0], [0, 2], [0, 4]], outs: [[3, 2]], cases: [[1, 2, 3], [4, 0, 5], [7, 7, 7]], f: (a, b, c) => [a + b + c], ticks: 20,
    solution: [[1, 0, ['wr wr wd']], [3, 1, ['wd']], [1, 2, ['wr wr']], [1, 4, ['wr wr wu']], [3, 3, ['wu']]],
  });
  lvl('quad-sum', 54, ['Четыре слагаемых', 'Сложите четыре числа камней в отмеченной клетке.'], ['Four addends', 'Add four numbers of pebbles together in the marked cell.'], {
    region: [1, 0, 3, 6], allow: [1], fixed: [0, 2, 4, 6].map(y => [0, y, ['wr']]), ins: [[0, 0], [0, 2], [0, 4], [0, 6]], outs: [[3, 3]], cases: [[1, 2, 3, 4], [5, 0, 0, 9], [2, 2, 2, 2]], f: (a, b, c, d) => [a + b + c + d], ticks: 25,
    solution: [[1, 0, ['wr wr wd']], [3, 1, ['wd']], [3, 2, ['wd']], [1, 2, ['wr wr']], [1, 4, ['wr wr wu']], [3, 5, ['wu']], [3, 4, ['wu']], [1, 6, ['wr wr wu']]],
  });

  const divBase = k => ({ region: [1, 3, 5, 4], allow: [1, 12], fixed: [[3, 5, ['wu']]], ins: [[3, 5]], pre: [[3, 2, k]], lock: [[3, 2]], ticks: 30 });
  const divSol = [[3, 4, ['wu']], [1, 3, ['wl wl vu wr wr']]];
  const divCase = (id, rank, ru, en, k, which, cases) => lvl(id, rank, ru, en, Object.assign(divBase(k), {
    outs: which === 'r' ? [[6, 3]] : which === 'l' ? [[0, 3]] : [[0, 3], [6, 3]], cases,
    f: n => which === 'r' ? [Math.floor(n / k)] : which === 'l' ? [n % k] : [n % k, Math.floor(n / k)], solution: divSol,
  }));
  divCase('div3', 72, ['Треть', 'Над стрелкой лежат 3 камня. Целая часть от деления числа на три должна прийти в отмеченную клетку справа.'], ['A third', 'Three pebbles wait above the arrow. The whole part of dividing the number by three must reach the marked cell on the right.'], 3, 'r', [[10], [2], [9], [14]]);
  divCase('half', 71, ['Половина', 'Над стрелкой лежат 2 камня. Целая часть от деления числа на два должна прийти в отмеченную клетку справа.'], ['Half', 'Two pebbles wait above the arrow. The whole part of dividing the number by two must reach the marked cell on the right.'], 2, 'r', [[9], [2], [1], [20]]);
  divCase('mod3', 74, ['Остаток от трёх', 'Над стрелкой лежат 3 камня. В отмеченную клетку слева должен прийти остаток от деления числа на три.'], ['Remainder of three', 'Three pebbles wait above the arrow. The remainder of dividing the number by three must reach the marked cell on the left.'], 3, 'l', [[10], [2], [9], [14]]);
  divCase('mod5', 78, ['Остаток от пяти', 'Над стрелкой лежат 5 камней. В отмеченную клетку слева должен прийти остаток от деления на пять.'], ['Remainder of five', 'Five pebbles wait above the arrow. The remainder of dividing by five must reach the marked cell on the left.'], 5, 'l', [[23], [5], [4], [31]]);
  divCase('digits', 96, ['Десятки и единицы', 'Над стрелкой лежат 10 камней. Десятки должны прийти вправо, единицы влево.'], ['Tens and ones', 'Ten pebbles wait above the arrow. Tens must go right, ones left.'], 10, 'b', [[47], [9], [30], [99]]);

  const avgBase = (k, which) => ({
    region: [1, 0, 4, 2], allow: [1, 12], fixed: [[0, 0, ['wr']], [0, 2, ['wr']]], ins: [[0, 0], [0, 2]], pre: [[5, 1, k]], lock: [[5, 1]],
    outs: [which === 'q' ? [4, 2] : [4, 0]], ticks: 30,
  });
  lvl('average', 100, ['Половина суммы', 'Сложите два числа и разделите сумму на два. Целая часть должна прийти в отмеченную клетку. Справа от среднего ряда лежат 2 камня.'], ['Half the sum', 'Add two numbers and divide the sum by two. The whole part must reach the marked cell. Two pebbles wait to the right of the middle row.'],
    Object.assign(avgBase(2, 'q'), { cases: [[3, 4], [10, 1], [0, 1], [7, 9]], f: (a, b) => [Math.floor((a + b) / 2)], solution: [[1, 0, ['wr wd']], [1, 2, ['wr wu']], [2, 1, ['wr wr vr']]] }));
  lvl('sum-mod', 108, ['Сумма по модулю', 'Сложите два числа. В отмеченную клетку должен прийти остаток суммы от деления на три. Справа от среднего ряда лежат 3 камня.'], ['Sum modulo', 'Add two numbers. The marked cell must receive the remainder of the sum divided by three. Three pebbles wait to the right of the middle row.'],
    Object.assign(avgBase(3, 'r'), { cases: [[3, 4], [10, 1], [1, 1], [7, 9]], f: (a, b) => [(a + b) % 3], solution: [[1, 0, ['wr wd']], [1, 2, ['wr wu']], [2, 1, ['wr wr vr']]] }));

  const thrBase = k => ({ region: [1, 2, 5, 3], allow: [1, 3, 2], fixed: [[3, 4, ['wu']]], ins: [[3, 4]], pre: [[3, 1, k]], lock: [[3, 1]], ticks: 30 });
  lvl('over5', 82, ['Только крупные', 'Над стрелкой лежат 5 камней. Если пришло строго больше, они должны оказаться в отмеченной клетке справа. Иначе они не должны попасть ни в одну отмеченную клетку.'], ['Only large', 'Five pebbles wait above the arrow. If strictly more arrive they must end up in the marked cell on the right. Otherwise they must reach neither marked cell.'],
    Object.assign(thrBase(5), { outs: [[6, 2], [0, 2]], cases: [[9], [5], [3], [6]], f: n => [n > 5 ? n : 0, 0], solution: [[3, 3, ['wu']], [1, 2, ['x wl cu wr wr']]] }));
  lvl('upto2', 84, ['Не больше двух', 'Над стрелкой лежат 2 камня. Если пришло не больше двух, они должны оказаться в отмеченной клетке слева. Иначе они не должны попасть ни в одну отмеченную клетку.'], ['At most two', 'Two pebbles wait above the arrow. If no more than two arrive they must end up in the marked cell on the left. Otherwise they must reach neither marked cell.'],
    Object.assign(thrBase(2), { outs: [[0, 2], [6, 2]], cases: [[1], [2], [3], [8]], f: n => [n <= 2 ? n : 0, 0], solution: [[3, 3, ['wu']], [1, 2, ['wl wl cu x']]] }));

  const DIRS = [[0, -1, 'u'], [1, 0, 'r'], [0, 1, 'd'], [-1, 0, 'l']];
  function mazeLevel(id, rank, ru, en, map, o) {
    o = o || {};
    const H = map.length, W = map[0].length; let S = null, E = null; const fixed = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = map[y][x];
      if (ch === '#') fixed.push([x, y, ['x']]); else if (ch === 'S') S = [x, y]; else if (ch === 'E') E = [x, y];
    }
    fixed.push([S[0], S[1], ['wr']]);
    const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && map[y][x] !== '#' && map[y][x] !== 'S';

    const key = (x, y) => x + ',' + y, prev = new Map(), q = [[S[0] + 1, S[1]]]; prev.set(key(S[0] + 1, S[1]), null);
    let end = null;
    while (q.length && !end) {
      const [x, y] = q.shift();
      for (const [dx, dy, dc] of DIRS) for (const step of o.double ? [1, 2] : [1]) {
        const nx = x + dx * step, ny = y + dy * step;
        if (nx === E[0] && ny === E[1]) { prev.set('E', { from: [x, y], d: dc, step }); end = [x, y]; break; }
        if (!free(nx, ny) || (nx === E[0] && ny === E[1]) || prev.has(key(nx, ny))) continue;
        if (step === 2 && !(x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H)) continue;
        prev.set(key(nx, ny), { from: [x, y], d: dc, step }); q.push([nx, ny]);
      }
      if (end) break;
    }
    const cells = []; let cur = end, last = prev.get('E');
    cells.push([cur[0], cur[1], last.step === 2 ? 'W' + last.d : 'w' + last.d]);
    while (true) { const p = prev.get(key(cur[0], cur[1])); if (!p) break; cells.push([p.from[0], p.from[1], p.step === 2 ? 'W' + p.d : 'w' + p.d]); cur = p.from; }
    const solution = cells.map(c => [c[0], c[1], [c[2]]]);
    lvl(id, rank, ru, en, {
      region: [0, 0, W - 1, H - 1], allow: o.double ? [1, 5] : [1], max: o.max !== undefined ? o.max : solution.length,
      fixed, ins: [S], outs: [E], cases: [[3], [8]], f: n => [n], ticks: 60, solution,
    });
    R[R.length - 1].region = [0, 0, W - 1, H - 1];
  }
  mazeLevel('maze1', 20, ['Лабиринт', 'Проведите камни из первой клетки в отмеченную. Клетки с крестиком уничтожают камни.'], ['Labyrinth', 'Bring the pebbles from the first cell to the marked one. Crossed cells destroy pebbles.'], [
    'S...#...',
    '.##.#.#.',
    '.#..#.#.',
    '.#.##.#.',
    '.#....#E']);
  mazeLevel('maze2', 38, ['Спираль', 'Проведите камни в центр. Можно использовать не больше клеток, чем нужно для кратчайшего пути.'], ['Spiral', 'Bring the pebbles to the center. Use no more cells than the shortest path needs.'], [
    'S........',
    '########.',
    '.......#.',
    '.#####.#.',
    '.#E..#.#.',
    '.###.#.#.',
    '.....#...']);
  mazeLevel('maze3', 46, ['Через стену', 'Стены толщиной в одну клетку. Двойной проводник перепрыгивает через клетку. Уложитесь в предел клеток.'], ['Over the wall', 'The walls are one cell thick. A double wire jumps over a cell. Stay within the cell limit.'], [
    'S....#....',
    '.....#....',
    '.....#....',
    '.....#...E',
    '..........'].map((r, i) => i === 4 ? '#####.####' : r), { double: true });
  mazeLevel('maze4', 66, ['Забор', 'Забор из крестиков тянется поперёк поля, а проход далеко. Предел клеток не позволяет идти в обход.'], ['Fence', 'A fence of crosses stretches across the field and the gap is far away. The cell limit does not allow going around.'], [
    'S.......',
    '.#######',
    '.#.....E',
    '.#.###..',
    '.......#'], { double: true });
  mazeLevel('maze5', 90, ['Гребёнка', 'Камни должны добраться до отмеченной клетки. Предел клеток соответствует лучшему решению.'], ['Comb', 'The pebbles must reach the marked cell. The cell limit matches the best solution.'], [
    'S.#.#.#.#..',
    '..#.#.#.#..',
    '.##.#.#.#.#',
    '....#...#.E',
    '.####.###.#'], { double: true });

  lvl('delay', 44, ['Задержка', 'Камни должны прийти в отмеченную клетку ровно на восьмом такте: не раньше и не позже.'], ['Delay', 'The pebbles must arrive in the marked cell exactly on the eighth tick: not earlier and not later.'], {
    region: [1, 0, 3, 2], allow: [1], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[4, 0]],
    tests: [{ inject: [[0, 0, 0, 2]], ticks: 20, win: [[0, 7, 4, 0, 0, 0], [7, 8, 4, 0, 2, 2]], expect: [[4, 0, 2]] }, { inject: [[0, 0, 0, 5]], ticks: 20, win: [[0, 7, 4, 0, 0, 0], [7, 8, 4, 0, 5, 5]], expect: [[4, 0, 5]] }],
    solution: [[1, 0, ['wd']], [1, 1, ['wd']], [1, 2, ['wr wr wu']], [3, 1, ['wu']], [3, 0, ['wr']]],
  });
  lvl('sync', 76, ['Вместе', 'Первый поток входит в такт 0, второй в такт 6. Оба должны прийти в отмеченную клетку одновременно.'], ['Together', 'The first stream enters at tick 0, the second at tick 6. Both must arrive in the marked cell at the same moment.'], {
    region: [1, 0, 4, 2], allow: [1], fixed: [[0, 0, ['wr']], [0, 2, ['wr']]], ins: [[0, 0], [0, 2]], outs: [[1, 1]], lock: [[1, 1]],
    tests: [{ inject: [[0, 0, 0, 3], [6, 0, 2, 4]], ticks: 20, win: [[0, 7, 1, 1, 0, 0], [7, 8, 1, 1, 7, 7]], expect: [[1, 1, 7]] }, { inject: [[0, 0, 0, 1], [6, 0, 2, 5]], ticks: 20, win: [[0, 7, 1, 1, 0, 0], [7, 8, 1, 1, 6, 6]], expect: [[1, 1, 6]] }],
    solution: [[1, 0, ['wr wr wr wd']], [2, 1, ['wl wl wl']], [1, 2, ['wu']]],
  });

  lvl('minus2', 40, ['Минус два', 'В отмеченную клетку должно прийти на два камня меньше, но не меньше нуля.'], ['Minus two', 'The marked cell must receive two pebbles fewer, but not below zero.'], {
    region: [1, -1, 3, 1], allow: [1, 2, 4], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[4, 0]], cases: [[6], [2], [1], [10]], f: n => [Math.max(n - 2, 0)],
    solution: [[1, 0, ['wr dr dr']], [2, -1, ['x x']], [2, 1, ['x x']]],
  });
  lvl('baskets', 98, ['Три корзины', 'В клетке над первой стрелкой лежат 5 камней, в клетке слева от второй 2. Камни не больше двух должны прийти вниз, от трёх до пяти вверх, больше пяти направо.'], ['Three baskets', 'The cell above the first arrow holds 5 pebbles, the cell left of the second holds 2. No more than two pebbles go down, three to five go up, more than five go right.'], {
    region: [1, 3, 5, 6], allow: [1, 3, 2], fixed: [[3, 7, ['wu']]], ins: [[3, 7]], pre: [[3, 4, 5], [0, 5, 2]], lock: [[3, 4], [0, 5]],
    outs: [[1, 6], [1, 4], [6, 5]], cases: [[1], [2], [3], [5], [6], [9]], f: n => [n <= 2 ? n : 0, n > 2 && n <= 5 ? n : 0, n > 5 ? n : 0],
    solution: [[3, 6, ['wu']], [1, 5, ['cl wl']], [3, 5, ['cu']], [4, 5, ['wr wr']]],
  });
  divCase('mod4', 80, ['Остаток от четырёх', 'Над стрелкой лежат 4 камня. В отмеченную клетку слева должен прийти остаток от деления на четыре.'], ['Remainder of four', 'Four pebbles wait above the arrow. The remainder of dividing by four must reach the marked cell on the left.'], 4, 'l', [[13], [4], [3], [22]]);
  lvl('parts', 104, ['Сумма частей', 'Над стрелкой лежат 3 камня. Целая часть и остаток от деления числа на три должны сложиться в отмеченной клетке справа.'], ['Sum of parts', 'Three pebbles wait above the arrow. The whole part and the remainder of dividing the number by three must add up in the marked cell on the right.'], {
    region: [1, 1, 5, 4], allow: [1, 12], fixed: [[3, 5, ['wu']]], ins: [[3, 5]], pre: [[3, 2, 3]], lock: [[3, 2]], outs: [[6, 3]], cases: [[10], [2], [9], [14]], ticks: 40, f: n => [Math.floor(n / 3) + n % 3],
    solution: [[3, 4, ['wu']], [1, 3, ['wl wl vu wr wr']], [2, 2, ['wu']], [2, 1, ['wr wr wr wd']], [2, 3, ['wu']], [5, 2, ['wd']]],
  });
  lvl('long', 56, ['Долгая дорога', 'Камни должны прийти в отмеченную клетку ровно на двенадцатом такте. Поле небольшое.'], ['The long way', 'The pebbles must arrive in the marked cell exactly on the twelfth tick. The field is small.'], {
    region: [1, 0, 4, 2], allow: [1], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[5, 1]],
    tests: [{ inject: [[0, 0, 0, 2]], ticks: 25, win: [[0, 11, 5, 1, 0, 0], [11, 12, 5, 1, 2, 2]], expect: [[5, 1, 2]] }, { inject: [[0, 0, 0, 7]], ticks: 25, win: [[0, 11, 5, 1, 0, 0], [11, 12, 5, 1, 7, 7]], expect: [[5, 1, 7]] }],
    solution: [[1, 0, ['wd']], [1, 1, ['wd']], [1, 2, ['wr']], [2, 2, ['wu']], [2, 1, ['wu']], [2, 0, ['wr']], [3, 0, ['wd']], [3, 1, ['wd']], [3, 2, ['wr']], [4, 2, ['wu']], [4, 1, ['wr']]],
  });
  lvl('xbridge', 68, ['Двойной мост', 'Три потока пересекаются, и каждый должен дойти до своей отмеченной клетки.'], ['Double bridge', 'Three streams cross and each must reach its own marked cell.'], {
    region: [1, 1, 5, 5], allow: [1, 5], fixed: [[0, 2, ['wr']], [0, 4, ['wr']], [3, 0, ['wd']]], ins: [[0, 2], [0, 4], [3, 0]], outs: [[6, 2], [6, 4], [3, 6]], cases: [[2, 3, 4], [5, 1, 6], [1, 7, 2]], f: (a, b, c) => [a, b, c], ticks: 30,
    solution: [[1, 2, ['wr wr wr wr wr']], [1, 4, ['wr wr wr wr wr']], [3, 1, ['Wd']], [3, 3, ['Wd']], [3, 5, ['wd']]],
  });
  mazeLevel('maze6', 70, ['Кротовые норы', 'Стены толщиной в одну клетку. Уложитесь в предел клеток.'], ['Burrows', 'The walls are one cell thick. Stay within the cell limit.'], [
    'S...#...#..',
    '....#...#..',
    '.##.#.#.#.#',
    '....#.#...E',
    '.####.#####'], { double: true });
  mazeLevel('maze7', 110, ['Вокруг света', 'Дорога длинная, а предел клеток строгий. Ищите, где можно перепрыгнуть.'], ['Around the world', 'The road is long and the cell limit is strict. Look for places to jump.'], [
    'S..#.......',
    '...#.#####.',
    '.#.#.#...#.',
    '.#...#.#.#.',
    '.#####.#...',
    '.......#.#E']);

  const rotPt = (x, y, k) => { for (let i = 0; i < k; i++) { const t = x; x = -y; y = t; } return [x, y]; };
  const DR = 'urdl';
  const rotTok = (t, k) => { const m = /^([wxcfdWsobRSZv])([urdl])(.*)$/.exec(t); return m ? m[1] + DR[(DR.indexOf(m[2]) + k) % 4] + m[3] : t; };
  const flat = blocks => { const out = []; for (const [ox, oy, rows] of blocks) rows.forEach((row, y) => row.trim().split(/\s+/).forEach((tok, x) => { if (tok !== '.') out.push([ox + x, oy + y, tok]); })); return out; };
  const rotBlocks = (blocks, k) => flat(blocks).map(([x, y, t]) => { const p = rotPt(x, y, k); return [p[0], p[1], [rotTok(t, k)]]; });
  function rotated(o, k) {
    const P = p => rotPt(p[0], p[1], k), r = o.region, a = rotPt(r[0], r[1], k), b = rotPt(r[2], r[3], k);
    const n = Object.assign({}, o);
    n.region = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    n.fixed = rotBlocks(o.fixed, k); n.solution = rotBlocks(o.solution, k);
    n.ins = (o.ins || []).map(P); n.outs = (o.outs || []).map(P); n.lock = (o.lock || []).map(P);
    n.pre = (o.pre || []).map(q => { const p = P(q); return [p[0], p[1], q[2]]; });
    return n;
  }
  const dvo = (k, which, cases) => Object.assign(divBase(k), { outs: which === 'r' ? [[6, 3]] : which === 'l' ? [[0, 3]] : [[0, 3], [6, 3]], cases, f: n => which === 'r' ? [Math.floor(n / k)] : which === 'l' ? [n % k] : [n % k, Math.floor(n / k)], solution: divSol });
  lvl('over7', 86, ['Только очень крупные', 'Над стрелкой лежат 7 камней. Если пришло строго больше, они должны оказаться в отмеченной клетке, иначе нигде.'], ['Only the largest', 'Seven pebbles wait above the arrow. If strictly more arrive they must end up in the marked cell, otherwise nowhere.'],
    rotated(Object.assign(thrBase(7), { outs: [[6, 2], [0, 2]], cases: [[12], [7], [4], [8]], f: n => [n > 7 ? n : 0, 0], solution: [[3, 3, ['wu']], [1, 2, ['x wl cu wr wr']]] }), 1));
  lvl('mod7', 92, ['Остаток от семи', 'Рядом лежат 7 камней. В отмеченную клетку должен прийти остаток от деления на семь.'], ['Remainder of seven', 'Seven pebbles wait nearby. The remainder of dividing by seven must reach the marked cell.'],
    rotated(dvo(7, 'l', [[30], [7], [6], [50]]), 2));
  lvl('hundreds', 114, ['Сотни и остаток', 'Рядом лежат 100 камней. Сотни и остаток от деления на сто должны прийти в две отмеченные клетки.'], ['Hundreds and the rest', 'A hundred pebbles wait nearby. The hundreds and the remainder of dividing by a hundred must reach the two marked cells.'],
    rotated(dvo(100, 'b', [[345], [99], [100], [1000]]), 3));
  lvl('sum-side', 60, ['Сумма сбоку', 'Сложите четыре числа камней в отмеченной клетке.'], ['Sum from the side', 'Add four numbers of pebbles together in the marked cell.'],
    rotated({ region: [1, 0, 3, 6], allow: [1], fixed: [0, 2, 4, 6].map(y => [0, y, ['wr']]), ins: [[0, 0], [0, 2], [0, 4], [0, 6]], outs: [[3, 3]], cases: [[3, 1, 4, 1], [5, 9, 2, 6], [0, 0, 0, 8]], f: (a, b, c, d) => [a + b + c + d], ticks: 25,
      solution: [[1, 0, ['wr wr wd']], [3, 1, ['wd']], [3, 2, ['wd']], [1, 2, ['wr wr']], [1, 4, ['wr wr wu']], [3, 5, ['wu']], [3, 4, ['wu']], [1, 6, ['wr wr wu']]] }, 1));
  lvl('twice-up', 64, ['Дважды вверх', 'В отмеченную клетку должно прийти 2(n-1) камней.'], ['Twice upward', 'The marked cell must receive 2(n-1) pebbles.'],
    rotated({ region: [1, -1, 4, 1], allow: [1, 2, 4], fixed: [[0, 0, ['wr']]], ins: [[0, 0]], outs: [[4, 0]], cases: [[8], [4], [1], [3]], f: n => [2 * Math.max(n - 1, 0)],
      solution: [[1, 0, ['wr dr']], [3, 0, ['x']], [2, -1, ['wr wr wd']], [2, 1, ['wr wr wu']]] }, 3));
  lvl('avg3', 112, ['Среднее трёх', 'Сложите три числа и разделите сумму на три. Целая часть должна прийти в отмеченную клетку. Справа от среднего ряда лежат 3 камня.'], ['Average of three', 'Add three numbers and divide the sum by three. The whole part must reach the marked cell. Three pebbles wait to the right of the middle row.'], {
    region: [1, 0, 4, 4], allow: [1, 12], fixed: [0, 2, 4].map(y => [0, y, ['wr']]), ins: [[0, 0], [0, 2], [0, 4]], pre: [[5, 2, 3]], lock: [[5, 2]], outs: [[4, 3]],
    cases: [[3, 4, 5], [1, 1, 0], [9, 9, 9], [2, 5, 6]], f: (a, b, c) => [Math.floor((a + b + c) / 3)], ticks: 30,
    solution: [[1, 0, ['wr wr wd']], [3, 1, ['wd']], [3, 2, ['wr vr']], [1, 2, ['wu']], [1, 1, ['wr wd']], [2, 2, ['wr']], [1, 4, ['wr wr wu']], [3, 3, ['wu']]],
  });

  const OLD = ['deliver', 'turn', 'sum', 'bridge', 'wall', 'gap', 'triple', 'threshold', 'divide', 'compare', 'timer', 'toggle'];
  PUZZLES.forEach(p => { if (p.rank === undefined) p.rank = 10 * (OLD.indexOf(p.id) + 1) + 5; });
  for (const p of R) PUZZLES.push(p);
  const TXT = {"deliver": [["Доставка", "Камни из первой клетки должны дойти до отмеченной."], ["Delivery", "Get the pebbles from the first cell to the marked one."]], "maze1": [["Лабиринт", "Крестики уничтожают камни. Не больше 20 клеток."], ["Maze", "Crosses destroy pebbles. No more than 20 cells."]], "turn": [["Обход", "Крестики уничтожают камни."], ["Detour", "Crosses destroy pebbles."]], "fork": [["Развилка", "В каждую из двух клеток должно прийти n-1 камней."], ["Fork", "Each of the two cells must get n-1 pebbles."]], "decrement": [["Минус один", "Результат: n-1."], ["Minus one", "The result is n-1."]], "twice": [["Дважды n-1", "Результат: 2(n-1)."], ["Twice n-1", "The result is 2(n-1)."]], "sum": [["Сумма", "Сложите два числа."], ["Sum", "Add the two numbers."]], "tri-sum": [["Три числа", "Сложите три числа."], ["Three numbers", "Add the three numbers."]], "maze2": [["Спираль", "Не больше 37 клеток."], ["Spiral", "No more than 37 cells."]], "minus2": [["Минус два", "Результат: n-2, но не меньше нуля."], ["Minus two", "The result is n-2, but not below zero."]], "delay": [["Задержка", "Камни приходят на восьмой такт, не раньше и не позже."], ["Delay", "The pebbles arrive on tick eight, not earlier and not later."]], "bridge": [["Мост", "Каждый поток в свою клетку."], ["Bridge", "Each stream to its own cell."]], "maze3": [["Через стену", "Не больше 7 клеток."], ["Through the wall", "No more than 7 cells."]], "double": [["Удвоение", "Нужно вдвое больше камней, чем было."], ["Doubling", "Twice as many pebbles as at the start. There is a spare pebble below."]], "gap": [["Пропасть", "Не больше трёх клеток."], ["Chasm", "No more than three cells."]], "maze4": [["Забор", "Не больше 4 клеток."], ["Fence", "No more than 4 cells."]], "xbridge": [["Двойной мост", "Три потока, у каждого свой выход."], ["Double bridge", "Three streams, each with its own exit."]], "half": [["Половина", "Справа целая часть от деления на 2."], ["Half", "On the right, the whole part of the division by 2. The cell above the arrow holds 2 pebbles."]], "mod3": [["Остаток от трёх", "Слева остаток от деления на 3."], ["Remainder of three", "On the left, the remainder of the division by 3. The cell above the arrow holds 3 pebbles."]], "sync": [["Вместе", "Потоки входят на тактах 0 и 6 и должны прийти одновременно."], ["Together", "The streams enter on ticks 0 and 6 and must arrive at the same time."]], "over5": [["Только крупные", "Если пришло больше 5, камни справа, иначе нигде."], ["Large only", "If more than 5 came, the pebbles end up on the right, otherwise nowhere. The cell above the arrow holds 5 pebbles."]], "threshold": [["Порог", "Больше 3 справа, иначе слева."], ["Threshold", "More than 3 goes right, otherwise left. The cell above the arrow holds 3 pebbles."]], "divide": [["Деление на два", "Целая часть справа, остаток слева."], ["Divide by two", "The whole part on the right, the remainder on the left. The cell above the arrow holds 2 pebbles."]], "digits": [["Десятки и единицы", "Десятки вправо, единицы влево."], ["Tens and ones", "Tens to the right, ones to the left. The cell above the arrow holds 10 pebbles."]], "baskets": [["Три корзины", "До 2 вниз, от 3 до 5 вверх, больше 5 вправо."], ["Three baskets", "Up to 2 goes down, 3 to 5 goes up, more than 5 goes right."]], "average": [["Среднее", "Целая часть среднего двух чисел."], ["Average", "The whole part of the mean of two numbers."]], "parts": [["Сумма частей", "Целая часть и остаток от деления на 3 складываются справа."], ["Sum of parts", "The whole part and the remainder of the division by 3 are added on the right. The cell above the arrow holds 3 pebbles."]], "compare": [["Сравнение", "Если у нижнего строго больше, чем у верхнего, все камни справа, иначе слева."], ["Comparison", "If the lower one has strictly more than the upper one, all pebbles go right, otherwise left."]], "sum-mod": [["Сумма по модулю", "Остаток суммы от деления на 3."], ["Sum modulo", "The remainder of the sum divided by 3."]], "maze7": [["Вокруг света", "Не больше 20 клеток."], ["Around the world", "No more than 20 cells."]], "toggle": [["Т-триггер", "Каждый камень на входе переключает выход: он выдаёт камень каждый такт либо молчит. Камни на входе приходят не чаще чем раз в 30 тактов."], ["T flip-flop", "Each pebble on the input toggles the output: it gives a pebble every tick or stays silent. Input pebbles come no more often than once per 30 ticks."]]};
  for (const p of PUZZLES) { const t = TXT[p.id]; if (t) { p.ru = t[0]; p.en = t[1]; } }
  const R0 = R.length;
  lvl('swap2', 70, ["Обмен","Камни с верхнего входа должны прийти в нижний выход, с нижнего входа в верхний."], ["Swap","Pebbles from the upper input must reach the lower output, and from the lower input the upper output."], {
    view: [5.5, 1.5, 40], region: null, max: 24, fixed: [[0,0,["wr"]],[0,2,["wr"]]], ins: [[0,0],[0,2]], outs: [[9,0],[9,2]], cases: [[1,2],[4,7],[0,5],[6,3]], ticks: 60,
    f: (...a) => [1,0].map(i => a[i] * 1),
    solution: [[1,2,["wu"]],[1,1,["wr"]],[2,1,["wu"]],[2,0,["wr"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[1,0,["wu"]],[1,-1,["wr"]],[2,-1,["wr"]],[3,-1,["wr"]],[4,-1,["wr"]],[5,-1,["wr"]],[6,-1,["wr"]],[7,-1,["wr"]],[8,-1,["Wd"]],[8,1,["wd"]],[8,2,["wr"]]],
  });
  lvl('rot3', 72, ["Круг","Верхний вход идёт в нижний выход, средний в верхний, нижний в средний."], ["Circle","The upper input goes to the lower output, the middle input to the upper one, the lower input to the middle one."], {
    view: [5.5, 2.5, 40], region: null, max: 33, fixed: [[0,0,["wr"]],[0,2,["wr"]],[0,4,["wr"]]], ins: [[0,0],[0,2],[0,4]], outs: [[9,0],[9,2],[9,4]], cases: [[1,2,3],[4,0,7],[9,5,2]], ticks: 60,
    f: (...a) => [1,2,0].map(i => a[i] * 1),
    solution: [[1,0,["wd"]],[1,1,["Wd"]],[1,3,["wr"]],[2,3,["wr"]],[3,3,["wr"]],[4,3,["wr"]],[5,3,["wr"]],[6,3,["wr"]],[7,3,["wr"]],[8,3,["wd"]],[8,4,["wr"]],[1,2,["wr"]],[2,2,["wu"]],[2,1,["wu"]],[2,0,["wr"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[1,4,["wr"]],[2,4,["wr"]],[3,4,["Wu"]],[3,2,["wr"]],[4,2,["wr"]],[5,2,["wr"]],[6,2,["wr"]],[7,2,["wr"]],[8,2,["wr"]]],
  });
  lvl('halves', 74, ["Половинки","Два верхних входа должны прийти в два нижних выхода, два нижних входа в два верхних. Порядок внутри пар сохраняется."], ["Halves","The two upper inputs must reach the two lower outputs, the two lower inputs the two upper outputs. The order inside the pairs is kept."], {
    view: [6, 3.5, 34], region: null, max: 49, fixed: [[0,0,["wr"]],[0,2,["wr"]],[0,4,["wr"]],[0,6,["wr"]]], ins: [[0,0],[0,2],[0,4],[0,6]], outs: [[10,0],[10,2],[10,4],[10,6]], cases: [[1,2,3,4],[5,0,7,2],[9,6,3,1]], ticks: 60,
    f: (...a) => [2,3,0,1].map(i => a[i] * 1),
    solution: [[1,2,["wd"]],[1,3,["Wd"]],[1,5,["wr"]],[2,5,["wr"]],[3,5,["wr"]],[4,5,["wr"]],[5,5,["wr"]],[6,5,["wr"]],[7,5,["wr"]],[8,5,["wr"]],[9,5,["wd"]],[9,6,["wr"]],[1,6,["wr"]],[2,6,["Wu"]],[2,4,["wu"]],[2,3,["wu"]],[2,2,["wr"]],[3,2,["wr"]],[4,2,["wr"]],[5,2,["wr"]],[6,2,["wr"]],[7,2,["wr"]],[8,2,["wr"]],[9,2,["wr"]],[1,4,["Wr"]],[3,4,["wu"]],[3,3,["Wu"]],[3,1,["wu"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[9,0,["wr"]],[1,0,["wr"]],[2,0,["wd"]],[2,1,["Wr"]],[4,1,["wr"]],[5,1,["wr"]],[6,1,["wr"]],[7,1,["wr"]],[8,1,["wr"]],[9,1,["Wd"]],[9,3,["wd"]],[9,4,["wr"]]],
  });
  lvl('shuffle5', 76, ["Тасовка","Входы сверху вниз должны прийти в выходы с номерами 4, 5, 2, 3, 1. Выходы нумеруются сверху."], ["Shuffle","The inputs from top to bottom must reach the outputs numbered 4, 5, 2, 3, 1. Outputs are numbered from the top."], {
    view: [7, 4.5, 28], region: null, max: 72, fixed: [[0,0,["wr"]],[0,2,["wr"]],[0,4,["wr"]],[0,6,["wr"]],[0,8,["wr"]]], ins: [[0,0],[0,2],[0,4],[0,6],[0,8]], outs: [[12,0],[12,2],[12,4],[12,6],[12,8]], cases: [[1,2,3,4,5],[5,0,7,2,6],[9,6,3,1,8]], ticks: 60,
    f: (...a) => [4,2,3,0,1].map(i => a[i] * 1),
    solution: [[1,0,["wd"]],[1,1,["Wd"]],[1,3,["Wd"]],[1,5,["wr"]],[2,5,["wr"]],[3,5,["wr"]],[4,5,["wr"]],[5,5,["wr"]],[6,5,["wr"]],[7,5,["wr"]],[8,5,["wr"]],[9,5,["wr"]],[10,5,["wr"]],[11,5,["wd"]],[11,6,["wr"]],[1,2,["wr"]],[2,2,["wr"]],[3,2,["wr"]],[4,2,["wr"]],[5,2,["wr"]],[6,2,["wr"]],[7,2,["wr"]],[8,2,["wr"]],[9,2,["wr"]],[10,2,["wd"]],[10,3,["wd"]],[10,4,["Wd"]],[10,6,["wd"]],[10,7,["wr"]],[11,7,["wd"]],[11,8,["wr"]],[1,8,["wu"]],[1,7,["wr"]],[2,7,["wu"]],[2,6,["Wu"]],[2,4,["wu"]],[2,3,["Wu"]],[2,1,["wu"]],[2,0,["wr"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[9,0,["wr"]],[10,0,["wr"]],[11,0,["wr"]],[1,4,["Wr"]],[3,4,["wu"]],[3,3,["wr"]],[4,3,["wr"]],[5,3,["wr"]],[6,3,["wr"]],[7,3,["wr"]],[8,3,["wr"]],[9,3,["Wr"]],[11,3,["wu"]],[11,2,["wr"]],[1,6,["Wr"]],[3,6,["wr"]],[4,6,["Wu"]],[4,4,["wr"]],[5,4,["wr"]],[6,4,["wr"]],[7,4,["wr"]],[8,4,["wr"]],[9,4,["Wr"]],[11,4,["wr"]]],
  });
  lvl('share', 66, ["Раздача","Верхний вход должен попасть в верхний и нижний выходы, нижний вход в средний. Камней в каждом выходе столько же, сколько вошло."], ["Distribution","The upper input must reach the upper and the lower outputs, the lower input the middle one. Each output gets as many pebbles as entered."], {
    view: [5.5, 2.5, 40], region: null, max: 32, fixed: [[0,0,["wr"]],[0,4,["wr"]]], ins: [[0,0],[0,4]], outs: [[9,0],[9,2],[9,4]], cases: [[1,2],[4,0],[3,7],[0,5]], ticks: 60,
    f: (...a) => [0,1,0].map(i => a[i] * 1),
    solution: [[1,0,["wr"]],[1,-1,["wd+1"]],[2,0,["dr"]],[2,-1,["x"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[1,4,["wu"]],[1,3,["wu"]],[1,2,["wr"]],[2,2,["wr"]],[3,2,["wr"]],[4,2,["wr"]],[5,2,["wr"]],[6,2,["wr"]],[7,2,["wr"]],[8,2,["wr"]],[2,1,["wr"]],[3,1,["wr"]],[4,1,["wr"]],[5,1,["wr"]],[6,1,["wr"]],[7,1,["wr"]],[8,1,["Wd"]],[8,3,["wd"]],[8,4,["wr"]]],
  });
  lvl('broadcast', 68, ["Рассылка","Выходы сверху вниз должны получить: нижний вход, верхний вход, верхний вход, нижний вход. Камней столько же, сколько вошло."], ["Broadcast","From top to bottom the outputs must receive: the lower input, the upper input, the upper input, the lower input. The pebble counts are preserved."], {
    view: [5.5, 3.5, 36], region: null, max: 49, fixed: [[0,0,["wr"]],[0,6,["wr"]]], ins: [[0,0],[0,6]], outs: [[9,0],[9,2],[9,4],[9,6]], cases: [[1,2],[4,0],[3,7],[0,5]], ticks: 60,
    f: (...a) => [1,0,0,1].map(i => a[i] * 1),
    solution: [[1,0,["wr"]],[1,-1,["wd+1"]],[2,0,["dr"]],[2,-1,["x"]],[1,6,["wr"]],[1,7,["wu+1"]],[2,6,["dr"]],[2,7,["x"]],[3,6,["wr"]],[4,6,["wr"]],[5,6,["wr"]],[6,6,["wr"]],[7,6,["wr"]],[8,6,["wr"]],[2,5,["wu"]],[2,4,["wu"]],[2,3,["wu"]],[2,2,["wr"]],[3,2,["wu"]],[3,1,["wr"]],[4,1,["wu"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[3,0,["wu"]],[3,-1,["wr"]],[4,-1,["wr"]],[5,-1,["wr"]],[6,-1,["wr"]],[7,-1,["wr"]],[8,-1,["Wd"]],[8,1,["wd"]],[8,2,["wr"]],[2,1,["wl"]],[1,1,["wd"]],[1,2,["wd"]],[1,3,["Wr"]],[3,3,["wr"]],[4,3,["wr"]],[5,3,["wr"]],[6,3,["wr"]],[7,3,["wr"]],[8,3,["wd"]],[8,4,["wr"]]],
  });
  lvl('double', 58, ["Удвоение","В отмеченную клетку должно прийти вдвое больше камней, чем было в начале."], ["Doubling","The marked cell must receive twice as many pebbles as entered."], {
    view: [5.5, 1, 46], region: null, max: 21, fixed: [[0,0,["wr"]]], ins: [[0,0]], outs: [[9,0]], cases: [[0],[1],[3],[6]], ticks: 60,
    f: (...a) => [0].map(i => a[i] * 2),
    solution: [[1,0,["wr"]],[1,-1,["wd+1"]],[2,0,["dr"]],[2,-1,["x"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[2,1,["wr"]],[3,1,["wr"]],[4,1,["wr"]],[5,1,["wr"]],[6,1,["wr"]],[7,1,["wr"]],[8,1,["wr"]],[9,1,["wu"]]],
  });
  lvl('triplet', 67, ["Три копии","Каждый из трёх выходов должен получить столько же камней, сколько вошло."], ["Three copies","Each of the three outputs must receive as many pebbles as entered."], {
    view: [5.5, 2.5, 40], region: null, max: 28, fixed: [[0,2,["wr"]]], ins: [[0,2]], outs: [[9,0],[9,2],[9,4]], cases: [[0],[2],[5]], ticks: 60,
    f: (...a) => [0,0,0].map(i => a[i] * 1),
    solution: [[1,2,["wr"]],[1,3,["wu+1"]],[2,2,["dr"]],[3,2,["wr"]],[4,2,["wr"]],[5,2,["wr"]],[6,2,["wr"]],[7,2,["wr"]],[8,2,["wr"]],[2,1,["wu"]],[2,0,["wr"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[2,3,["wr"]],[3,3,["wr"]],[4,3,["wr"]],[5,3,["wr"]],[6,3,["wr"]],[7,3,["wr"]],[8,3,["wd"]],[8,4,["wr"]]],
  });
  lvl('mix', 69, ["Сумма и копия","Верхний выход должен получить сумму обоих входов, нижний выход столько же, сколько нижний вход."], ["Sum and copy","The upper output must receive the sum of both inputs, the lower output as many as the lower input."], {
    view: [5.5, 3, 40], region: null, max: 32, fixed: [[0,0,["wr"]],[0,4,["wr"]]], ins: [[0,0],[0,4]], outs: [[9,0],[9,4]], cases: [[1,2],[4,0],[3,7],[0,5]], ticks: 60,
    f: (...a) => [a[0]+a[1], a[1]],
    solution: [[1,4,["wr"]],[1,5,["wu+1"]],[2,4,["dr"]],[2,5,["x"]],[1,0,["wr"]],[2,0,["wr"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[3,4,["wu"]],[3,3,["wu"]],[3,2,["wu"]],[3,1,["wr"]],[4,1,["wr"]],[5,1,["wr"]],[6,1,["wr"]],[7,1,["wr"]],[8,1,["wr"]],[9,1,["wu"]],[2,3,["Wr"]],[4,3,["wr"]],[5,3,["wr"]],[6,3,["wr"]],[7,3,["wr"]],[8,3,["wr"]],[9,3,["wd"]]],
  });
  lvl('twin', 65, ["Пары","Выходы сверху вниз должны получить: верхний вход, верхний вход, нижний вход, нижний вход. Камней столько же, сколько вошло."], ["Pairs","From top to bottom the outputs must receive: the upper input, the upper input, the lower input, the lower input. The pebble counts are preserved."], {
    view: [6, 3.5, 36], region: null, max: 43, fixed: [[0,0,["wr"]],[0,6,["wr"]]], ins: [[0,0],[0,6]], outs: [[10,0],[10,2],[10,4],[10,6]], cases: [[1,2],[4,0],[3,7],[0,5]], ticks: 60,
    f: (...a) => [0,0,1,1].map(i => a[i] * 1),
    solution: [[1,0,["wr"]],[1,-1,["wd+1"]],[2,0,["dr"]],[2,-1,["x"]],[1,6,["wr"]],[1,7,["wu+1"]],[2,6,["dr"]],[2,7,["x"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[9,0,["wr"]],[2,1,["wr"]],[3,1,["wr"]],[4,1,["wr"]],[5,1,["wr"]],[6,1,["wr"]],[7,1,["wr"]],[8,1,["wr"]],[9,1,["wd"]],[9,2,["wr"]],[3,6,["wr"]],[4,6,["wr"]],[5,6,["wr"]],[6,6,["wr"]],[7,6,["wr"]],[8,6,["wr"]],[9,6,["wr"]],[2,5,["wu"]],[2,4,["wr"]],[3,4,["wr"]],[4,4,["wr"]],[5,4,["wr"]],[6,4,["wr"]],[7,4,["wr"]],[8,4,["wr"]],[9,4,["wr"]]],
  });
  lvl('crossmix', 73, ["Перекрёсток сумм","Выходы сверху вниз: нижний вход, сумма обоих входов, верхний вход."], ["Sum crossing","The outputs from top to bottom: the lower input, the sum of both inputs, the upper input."], {
    view: [6, 3.5, 36], region: null, max: 48, fixed: [[0,0,["wr"]],[0,4,["wr"]]], ins: [[0,0],[0,4]], outs: [[10,0],[10,2],[10,4]], cases: [[1,2],[4,0],[3,7],[0,5]], ticks: 60,
    f: (...a) => [a[1], a[0]+a[1], a[0]],
    solution: [[1,0,["wr"]],[1,-1,["wd+1"]],[2,0,["dr"]],[2,-1,["x"]],[1,4,["wr"]],[1,5,["wu+1"]],[2,4,["dr"]],[2,5,["x"]],[3,0,["wr"]],[4,0,["wr"]],[5,0,["wr"]],[6,0,["wr"]],[7,0,["wr"]],[8,0,["wr"]],[9,0,["wd"]],[9,1,["wr"]],[10,1,["wd"]],[3,4,["wu"]],[3,3,["wu"]],[3,2,["wr"]],[4,2,["wr"]],[5,2,["wr"]],[6,2,["wr"]],[7,2,["wr"]],[8,2,["wr"]],[9,2,["wr"]],[2,3,["Wr"]],[4,3,["Wu"]],[4,1,["Wu"]],[4,-1,["wr"]],[5,-1,["wr"]],[6,-1,["wr"]],[7,-1,["wr"]],[8,-1,["wr"]],[9,-1,["wr"]],[10,-1,["wd"]],[2,1,["wr"]],[3,1,["Wr"]],[5,1,["wr"]],[6,1,["wr"]],[7,1,["wr"]],[8,1,["Wd"]],[8,3,["wr"]],[9,3,["wr"]],[10,3,["wd"]]],
  });
  lvl('copy', 64, ['Копия', 'Оба отмеченных выхода должны получить столько же камней, сколько вошло.'], ['Copy', 'Both marked outputs must receive as many pebbles as entered.'], {
    view: [3, 2.5, 50], region: null, max: 11, fixed: [[0, 2, ['wr']]], ins: [[0, 2]], outs: [[4, 0], [4, 4]], cases: [[0], [1], [3], [6]], ticks: 30, f: n => [n, n],
    solution: [[1, 2, ['wr']], [1, 3, ['wu+1']], [2, 2, ['dr']], [3, 2, ['x']], [2, 1, ['wu']], [2, 0, ['wr wr']], [2, 3, ['wd']], [2, 4, ['wr wr']]],
  });
  const echoUp = Array.from({ length: 16 }, (_, i) => [2, -i, ['wu']]), echoDown = Array.from({ length: 16 }, (_, i) => [3, -15 + i, ['wd']]);
  lvl('echo', 78, ['Эхо', 'Камни должны прийти в отмеченную клетку сразу и ещё раз, после 34-го такта и до 46-го.'], ['Echo', 'The pebbles must reach the marked cell at once and then once more, after tick 34 and before tick 46.'], {
    view: [3.5, -6.5, 22], region: null, max: 48, fixed: [[0, 2, ['wr']]], ins: [[0, 2]], outs: [[4, 2]], ticks: 75,
    tests: [2, 5].map(n => ({ inject: [[0, 0, 2, n]], ticks: 75, win: [[0, 34, 4, 2, n, n], [34, 46, 4, 2, n, n], [46, 75, 4, 2, 0, 0]] })),
    solution: [[1, 2, ['wr']], [1, 3, ['wu+1']], [2, 2, ['dr']], [2, 3, ['x']], [3, 2, ['wr']], [2, 1, ['wu']]].concat(echoUp, [[2, -16, ['wr']], [3, -16, ['wd']]], echoDown, [[3, 1, ['wr']], [4, 1, ['wd']]]),
  });
  R.slice(R0).forEach(n => { const i = PUZZLES.findIndex(q => q.id === n.id); if (i >= 0) PUZZLES.splice(i, 1); PUZZLES.push(n); });
  const TREE = [
    ['maze3', null], ['double', 'maze3'], ['copy', 'double'], ['echo', 'copy'], ['triplet', 'copy'], ['twin', 'triplet'], ['share', 'triplet'], ['broadcast', 'share'],
    ['mix', 'broadcast'], ['crossmix', 'mix'],
    ['xbridge', 'maze3'], ['swap2', 'xbridge'], ['rot3', 'swap2'], ['halves', 'rot3'], ['shuffle5', 'halves'],
    ['sync', 'xbridge'], ['delay', 'sync'], ['long', 'delay'], ['toggle', 'long'],
    ['baskets', 'sync'], ['compare', 'baskets'], ['over7', 'compare'],
  ];
  const KEEP = TREE.map(t => t[0]), PARENT = {}; TREE.forEach(t => { if (t[1]) PARENT[t[0]] = t[1]; });
  for (let i = PUZZLES.length - 1; i >= 0; i--) if (!KEEP.includes(PUZZLES[i].id)) PUZZLES.splice(i, 1);
  PUZZLES.sort((a, b) => KEEP.indexOf(a.id) - KEEP.indexOf(b.id));
  const ANY = [1, 2, 3, 4, 5, 7, 12];
  const OWN = {
    long: [['Долгая дорога', 'Камни должны прийти в отмеченную клетку ровно на двенадцатом такте.'], ['Long way', 'The pebbles must reach the marked cell exactly on the twelfth tick.']],
    baskets: [['Три корзины', 'Каждое число должно попасть ровно в одну отмеченную клетку: не больше двух в нижнюю, от трёх до пяти в верхнюю, больше пяти в правую.'], ['Three baskets', 'Each number must land in exactly one marked cell: two or fewer in the lower one, from three to five in the upper one, more than five in the right one.']],
    over7: [['Только очень крупные', 'Если число строго больше семи, все камни должны оказаться в отмеченной клетке, иначе ни в одной.'], ['Only the very large', 'If the number is strictly greater than seven, all pebbles must end up in the marked cell, otherwise in none.']],
    toggle: [['Т-триггер', 'Выход начинает с покоя. Первый камень на входе включает выход: в отмеченную клетку приходит по камню каждый такт. Второй камень выключает его, третий снова включает, и так далее. Камни на входе приходят не чаще чем раз в 30 тактов.'], ['T flip-flop', 'The output starts idle. The first pebble at the input turns the output on: one pebble arrives in the marked cell every tick. The second pebble turns it off, the third turns it on again, and so on. Input pebbles come no more often than every 30 ticks.']],
  };
  PUZZLES.forEach(p => {
    p.needs = PARENT[p.id] ? { after: PARENT[p.id] } : undefined;
    if (OWN[p.id]) { p.ru = OWN[p.id][0]; p.en = OWN[p.id][1]; }
    if (p.pre) {
      for (const q of p.pre) { p.solution = p.solution.concat([[q[0], q[1], ['.+' + q[2]]]]); p.lock = p.lock.filter(l => l[0] !== q[0] || l[1] !== q[1]); }
      p.pre = undefined;
    }
    if (p.id !== 'gap' && !p.id.startsWith('maze')) { p.allow = p.id === 'toggle' ? [1, 2, 3, 4, 5, 6, 7, 12] : ANY; p.region = null; }
  });
})();
