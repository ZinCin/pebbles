'use strict';

const TOK = { '.': 0, w: 1, x: 2, c: 3, f: 3, d: 4, W: 5, s: 6, o: 7, b: 8, R: 9, S: 10, Z: 10, v: 12 };
const TDIR = { u: 0, r: 1, d: 2, l: 3 };

function placeBlock(world, ox, oy, rows) {
  rows.forEach((row, y) => {
    row.trim().split(/\s+/).forEach((tok, x) => {
      if (tok === '.') return;
      const sm = /^#(.)$/u.exec(tok);
      if (sm) { world.setCell(ox + x, oy + y, 11, 0, sm[1].codePointAt(0)); return; }
      const m = /^([.wxcfdWsobRSZv])([urdl])?(?:\+(\d+))?$/.exec(tok);
      if (!m) throw new Error('плохой токен: ' + tok);
      const t = TOK[m[1]];
      let d = m[2] ? TDIR[m[2]] : (m[1] === 'o' ? 1 : 0);
      if (m[1] === 'f' || m[1] === 'Z') d |= 4;
      world.setCell(ox + x, oy + y, t, d, m[3] ? +m[3] : 0);
    });
  });
}
function buildBlocks(world, blocks) { for (const b of blocks) placeBlock(world, b[0], b[1], b[2]); }

const LESSONS = [
  { view: [3.5, 0.5, 60], blocks: [[0, 0, [".+1 .+2 .+3 .+4 .+5 .+6 .+10 .+1234"]]],
    ru: ["Мир", "Мир это бесконечное клеточное поле. Каждая клетка хранит неотрицательное целое число камней, здесь есть клетки с 1, 2, 3, 4, 5, 6, 10 и 1234 камнями.<br>Зажмите левую кнопку мыши, колесо или <kbd>стрелки</kbd>, чтобы перемещаться. Крутите колесо для смены масштаба."],
    en: ["World", "The world is an endless field of cells. Each cell holds a non-negative whole number of pebbles, here are cells with 1, 2, 3, 4, 5, 6, 10 and 1234 pebbles.<br>Hold the left mouse button, the wheel or the <kbd>arrows</kbd> to move around. Spin the wheel to zoom."] },
  { view: [2, 0.5, 64], blocks: [[0, 0, [".+1 . . . ."]]], hl: [[0, 0, 4, 1]],
    ru: ["Проводник", "Нажмите <kbd>1</kbd>, чтобы взять клетку {1}. Нажмите <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>, чтобы выбрать направление, и поставьте левой кнопкой мыши. Чтобы удалить, нажмите правую кнопку. {1} перемещает все свои камни на клетку вперёд. Зажмите среднюю кнопку мыши, чтобы перемещаться с выбранной клеткой.<br>Нажмите <kbd>.</kbd> для одного такта (движения) мира."],
    en: ["Wire", "Press <kbd>1</kbd> to take the {1} cell. Press <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> to choose the direction and place it with the left mouse button. To delete, press the right button. A wire moves all its pebbles one cell forward. Hold the middle mouse button to move around while holding a cell.<br>Press <kbd>.</kbd> for one tick (a move) of the world."] },
  { view: [2.5, 2.5, 56], blocks: [[0, 0, ["wr+3 wr wr wr wd", "wu . . . wd", "wu . . . wd", "wu . . . wd", "wu wl wl wl wl"]]],
    ru: ["Запуск", "Нажмите <kbd>Пробел</kbd>, чтобы запустить или остановить мир. Нажмите <kbd>]</kbd>, чтобы ускорить, и <kbd>[</kbd>, чтобы замедлить."],
    en: ["Running", "Press <kbd>Space</kbd> to start or stop the world. Press <kbd>]</kbd> to speed up and <kbd>[</kbd> to slow down."] },
  { view: [2, 1, 64], blocks: [[0, 0, [". wd+2 .", "wr+1 wr .", ". wu+4 ."]]],
    ru: ["Входы", "{1}, как и другие клетки, может принимать камни со всех сторон.<br>Нажмите <kbd>,</kbd>, чтобы отменить такт."],
    en: ["Inputs", "A wire, like other cells, can take pebbles from all sides.<br>Press <kbd>,</kbd> to undo a tick."] },
  { view: [3, 1.5, 56], pz: { id: 'tut-wire', region: [1, 0, 4, 2], allow: [1], fixed: [[0, 0, ['wr']], [0, 2, ['wr']]], lock: [[5, 2]],
      tests: [{ inject: [[0, 0, 0, 3], [0, 0, 2, 2]], ticks: 20, expect: [[5, 2, 5]] }, { inject: [[0, 0, 0, 6], [0, 0, 2, 1]], ticks: 20, expect: [[5, 2, 7]] }, { inject: [[0, 0, 2, 4]], ticks: 20, expect: [[5, 2, 4]] }],
      solution: [[1, 0, ['wr wr wd']], [3, 1, ['wd']], [3, 2, ['wr wr']], [1, 2, ['wr wr']]] },
    ru: ["Проверка", "Соберите камни из обеих начальных клеток в отмеченной. Верхний поток нужно провести с двумя поворотами, а у слияния проводник сам примет камни с двух сторон.<br>Нажмите <kbd>Z</kbd>, чтобы отменить, <kbd>Y</kbd>, чтобы повторить, <kbd>N</kbd>, чтобы мгновенно выполнить произвольное число тактов."],
    en: ["Check", "Bring the pebbles from both start cells to the marked one. The upper stream needs two turns, and at the merge a wire takes pebbles from both sides by itself.<br>Press <kbd>Z</kbd> to undo, <kbd>Y</kbd> to redo, <kbd>N</kbd> to run any number of ticks instantly."] },
  { view: [2, 0.5, 64], blocks: [[0, 0, ["x+3 .+2 x"]]],
    ru: ["Уничтожитель", "{2} клетка (<kbd>9</kbd>) уничтожает все свои камни каждый такт.<br>Нажмите <kbd>Shift</kbd> и кликните, чтобы добавить камень в клетку, <kbd>Alt</kbd> и кликните, чтобы убрать. Клавиши <kbd>+</kbd> и <kbd>-</kbd> добавляют и убирают камень под курсором, с зажатым <kbd>Shift</kbd> сразу по 10. Нажмите <kbd>M</kbd>, чтобы задать точное число камней."],
    en: ["Destroyer", "The {2} cell (<kbd>9</kbd>) destroys all its pebbles every tick.<br>Press <kbd>Shift</kbd> and click to add a pebble to a cell, <kbd>Alt</kbd> and click to remove one. The <kbd>+</kbd> and <kbd>-</kbd> keys add and remove a pebble under the cursor, 10 at once with <kbd>Shift</kbd> held. Press <kbd>M</kbd> to set the exact number of pebbles."] },
  { view: [2, 1, 60], blocks: [[0, 0, [". . .+3 . .", ". wl cu+4 wr ."]]],
    ru: ["Компаратор", "{3} (<kbd>3</kbd>): Сравнивает свои камни с камнями клетки перед собой. Строго больше: в сторону двух линий. Меньше или равно: в сторону одной линии."],
    en: ["Comparator", "{3} (<kbd>3</kbd>): Compares its pebbles with the pebbles of the cell in front. Strictly more: toward the two lines. Less or equal: toward the one line."] },
  { view: [2, 3, 56], blocks: [[0, 0, [". . .+4 . .", ". wl cu+4 wr ."]], [0, 4, [". . .+4 . .", ". wl cu+3 wr ."]]],
    ru: ["Меньше или равно", "Если камней в компараторе столько же или меньше, чем в клетке перед ним, все камни уходят влево от его направления. Туда, где только одна линия."],
    en: ["Less or equal", "If the {3} has the same number of pebbles or fewer than the cell in front, all of them go to the left of its direction. To the side with only one line."] },
  { view: [3.5, 2, 44], pz: { id: 'tut-cmp', region: [1, 0, 6, 4], allow: [1, 3], fixed: [[0, 3, ['wr']], [0, 0, ['wr']]], lock: [[7, 2], [0, 2], [4, 1]],
      solution: [[1, 0, ['wr wr wr wd']], [1, 3, ['wd']], [1, 4, ['wr wr wr wu']], [4, 3, ['wu']], [4, 2, ['cu']], [5, 2, ['wr wr']], [1, 2, ['wl wl wl']]],
      tests: [
        { inject: [[0, 0, 3, 5], [0, 0, 0, 3]], ticks: 40, expect: [[7, 2, 5], [0, 2, 0]] },
        { inject: [[0, 0, 3, 2], [0, 0, 0, 6]], ticks: 40, expect: [[7, 2, 0], [0, 2, 2]] },
        { inject: [[0, 0, 3, 4], [0, 0, 0, 4]], ticks: 40, expect: [[7, 2, 0], [0, 2, 4]] },
        { inject: [[0, 0, 3, 7]], ticks: 40, expect: [[7, 2, 7], [0, 2, 0]] }] },
    ru: ["Отражение", "Чтобы отразить компаратор, нажмите <kbd>F</kbd>, держа его в руке. Нажмите <kbd>~</kbd> или выберите ту же клетку, чтобы убрать клетку из руки.<br>Доставьте камни из нижней начальной клетки в правую отмеченную, если в ней камней больше, чем в верхней. Иначе в левую."],
    en: ["Mirror", "To mirror a {3}, press <kbd>F</kbd> while holding it. Press <kbd>~</kbd> or choose the same cell again to put the cell away.<br>Bring the pebbles from the lower start cell to the right marked cell if it has more pebbles than the upper one. Otherwise to the left one."] },
  { view: [5, 2.5, 56], blocks: [[0, 0, [". . . . . . .", ". . . du . . .", ". . . wu+3 . . .", ". . . wu+2 . . ."]]],
    ru: ["Дубликатор", "{4} (<kbd>4</kbd>) отдаёт влево, вперёд и вправо по камню меньше, чем у него было. Свои камни он уничтожает, назад не отдаёт. Из трёх получится по два в три стороны."],
    en: ["Duplicator", "The {4} (<kbd>4</kbd>) gives left, forward and right one pebble less than it had. It destroys its own and gives nothing back. Three become two in three directions."] },
  { view: [3.5, 2, 52], pz: { id: 'tut-dup', region: [1, 0, 5, 4], allow: [1, 4], fixed: [[0, 2, ['wr']]], lock: [[6, 2]],
      tests: [3, 5, 9].map(n => ({ inject: [[0, 0, 2, n]], ticks: 20, expect: [[6, 2, 3 * (n - 1)]] })),
      solution: [[1, 2, ['dr']], [1, 1, ['wr wr wr wr wd']], [2, 2, ['wr wr wr wr']], [1, 3, ['wr wr wr wr wu']]] },
    ru: ["Утроение", "Соберите всё, что отдаёт дубликатор, в одной отмеченной клетке. Каждая из трёх сторон получит на один камень меньше, чем было в дубликаторе."],
    en: ["Tripling", "Gather everything the {4} gives into one marked cell. Each of the three sides gets one pebble less than the {4} had."] },
  { view: [2, 2, 56], blocks: [[0, 0, [". . . . .", ". . wu . .", "wr+4 Wr wu wr .", ". . wu . .", ". . wu+3 . ."]]],
    ru: ["Двойной проводник", "{5} (<kbd>2</kbd>) передаёт камни через свою клетку, не смешивая их с другими."],
    en: ["Double wire", "The {5} (<kbd>2</kbd>) passes pebbles over its cell without mixing them with others."] },
  { view: [4, 2, 46], pz: { id: 'tut-wire2', region: [1, 0, 7, 4], allow: [1, 5], fixed: [[0, 0, ['wr']], [0, 2, ['wr']], [4, 0, ['x']], [4, 1, ['x']], [4, 2, ['x']], [4, 3, ['x']], [4, 4, ['x']]], lock: [[8, 2]],
      tests: [[3, 2], [5, 4], [1, 7]].map(([a, b]) => ({ inject: [[0, 0, 0, a], [0, 0, 2, b]], ticks: 25, win: [[0, 8, 8, 2, 0, 0], [8, 9, 8, 2, a + b, a + b]], expect: [[8, 2, a + b]] })),
      solution: [[1, 0, ['wr wr Wr']], [5, 0, ['wd', 'wd', 'wr']], [6, 2, ['wr wr']], [1, 2, ['wr wd']], [2, 3, ['wr Wr']], [5, 3, ['wu']]] },
    ru: ["Через стену", "{5} перепрыгивает через клетку, поэтому камни проходят над уничтожителями.<br>Проведите оба потока через стену и соедините в один, который придёт в отмеченную клетку ровно на девятом такте. Нижний путь короче, его придётся задержать."],
    en: ["Over the wall", "The {5} jumps over a cell, so pebbles pass above the {2}s.<br>Take both streams through the wall and merge them into one that reaches the marked cell exactly on the ninth tick. The lower path is shorter, so it has to be delayed."] },
  { view: [2, 1, 64], blocks: [[0, 0, ["sr wr wr wr ."]]],
    ru: ["Источник", "{6} (<kbd>0</kbd>) каждый такт кладёт по камню в клетку перед собой."],
    en: ["Source", "The {6} (<kbd>0</kbd>) puts one pebble into the cell in front of it every tick."] },
  { view: [3.5, 0.5, 60], blocks: [[0, 0, ["o o+1 o+2 o+3 o+4 o+5 o+8 o+12"]]],
    ru: ["Дисплей", "Любую клетку можно пометить дисплеем: нажмите <kbd>I</kbd> и кликните по клетке. Правая кнопка убирает пометку. Клетка работает как обычно, а её фон меняет цвет в зависимости от числа камней."],
    en: ["Display", "Any cell can be marked as a display: press <kbd>I</kbd> and click a cell. The right button removes the mark. The cell works as usual, and its background changes color depending on the number of pebbles."] },
  { view: [3, 1, 50], blocks: [[0, 0, ["br wr wr .", ". . . .", "wl wl wl Zr wr wr wr"]]],
    ru: ["Кнопка и переключатель", "{8} (<kbd>5</kbd>) бросает камень вперёд, когда на неё кликнули. {10} (<kbd>6</kbd>) включается кликом и каждый такт отдаёт камень: во включённом состоянии вперёд, в выключенном назад. Кликайте по ним, когда в руке нет клетки."],
    en: ["Button and switch", "The {8} (<kbd>5</kbd>) throws a pebble forward when clicked. The {10} (<kbd>6</kbd>) turns on with a click and gives a pebble every tick: forward while on, backward while off. Click them with no cell in hand."] },
  { view: [2.5, 0.5, 56], blocks: [[0, 0, ["wr+100 Rr . . .", "wr+40 Rr . . ."]]],
    ru: ["Рандомайзер", "{9} (<kbd>8</kbd>) пропускает каждый камень вперёд с шансом 50%. Из 100 камней пройдёт около 50, и каждый запуск немного другой."],
    en: ["Randomizer", "The {9} (<kbd>8</kbd>) lets each pebble through with a 50% chance. About 50 of 100 pebbles pass, and every run is a little different."] },
  { view: [2, 1, 60], blocks: [[0, 0, [". .+3 .", ". vu .", ". wu+7 .", ". wu+5 ."]]],
    ru: ["Делитель", "{12} (<kbd>/</kbd>): Делит свои камни на число камней перед собой. Остаток уходит в сторону точки, целая часть в другую. Если впереди пусто, все уходит в остаток. 7 на 3 даёт 2 и остаток 1."],
    en: ["Divider", "{12} (<kbd>/</kbd>): Divides its pebbles by the number of pebbles in front of it. The remainder goes toward the dot, the whole part to the other side. If the front is empty, everything goes to the remainder. 7 by 3 gives 2 and a remainder of 1."] },
  { view: [3.5, 2, 52], pz: { id: 'tut-div', region: [1, 0, 5, 3], allow: [1, 12], fixed: [[0, 3, ['wr']]], lock: [[6, 2], [0, 2], [3, 1]], pre: [[3, 1, 3]],
      tests: [[7, 2, 1], [12, 4, 0], [2, 0, 2], [10, 3, 1]].map(([n, q, r]) => ({ inject: [[0, 0, 3, n]], ticks: 25, expect: [[6, 2, q], [0, 2, r]] })),
      solution: [[1, 3, ['wr wr wu']], [3, 2, ['vu']], [4, 2, ['wr wr']], [1, 2, ['wl wl']]] },
    ru: ["Деление на три", "В отмеченной клетке над Делителем лежат три камня. Разделите на них поток: частное должно оказаться в правой отмеченной клетке, остаток в левой."],
    en: ["Divide by three", "The marked cell above the {12} holds three pebbles. Divide the stream by them: the quotient goes to the right marked cell and the remainder to the left one."] },
  { view: [2.5, 1, 56], blocks: [[0, 0, ["wr+2 wr wr", ". . .", "wr+1 wr wr"]]], hl: [[0, 0, 3, 1]],
    ru: ["Выделение", "Зажмите <kbd>E</kbd> и ведите мышью. Выделенное можно перетащить. <kbd>C</kbd> копирует, <kbd>X</kbd> вырезает, <kbd>V</kbd> вставляет, <kbd>A</kbd> <kbd>D</kbd> поворачивают, <kbd>F</kbd> отражает, <kbd>R</kbd> удаляет. <kbd>Shift+B</kbd> сохраняет схему."],
    en: ["Selection", "Hold <kbd>E</kbd> and move the mouse. The selection can be dragged. <kbd>C</kbd> copies, <kbd>X</kbd> cuts, <kbd>V</kbd> pastes, <kbd>A</kbd> <kbd>D</kbd> rotate, <kbd>F</kbd> mirrors, <kbd>R</kbd> deletes. <kbd>Shift+B</kbd> saves a blueprint."] },
  { view: [4, 1, 56], blocks: [[0, 0, ["#P #e #b #b #l #e"]]],
    ru: ["Символ", "{11} (<kbd>T</kbd>) показывает один знак. <kbd>Пробел</kbd> оставляет пустое место, <kbd>Enter</kbd> переводит строку, <kbd>Esc</kbd> выходит. Камней символ не хранит."],
    en: ["Symbol", "The {11} (<kbd>T</kbd>) shows one character. <kbd>Space</kbd> leaves a gap, <kbd>Enter</kbd> starts a new line, <kbd>Esc</kbd> exits. A symbol holds no pebbles."] },
  { view: [2, 0.5, 64], blocks: [[0, 0, ["wr+2 wr wr wr ."]]],
    ru: ["Дальше", "Меню открывает <kbd>Tab</kbd> или <kbd>Esc</kbd>, схемы лежат на <kbd>B</kbd>. Зажатая <kbd>H</kbd> открывает круговое меню. Остальные хоткеи можно посмотреть в Гайде."],
    en: ["Next", "<kbd>Tab</kbd> or <kbd>Esc</kbd> opens the menu, blueprints are on <kbd>B</kbd>. Hotkeys can be changed in the settings. Ready-made schemes wait in the library of the main menu, and all hotkeys are listed in the Guide."] },
];

