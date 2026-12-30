'use strict';

const AS_STEPS = ['auto', 'off', '3', '10', '30', '60', '300'];
function asLabel(v) { const s = S(); return v === 'auto' ? s.saveAuto : v === 'off' ? s.saveOff : +v >= 60 ? (+v / 60) + ' ' + s.unitM : v + ' ' + s.unitS; }
const PUZZLES_ON = false, RADIAL_ON = false, LIBRARY_ON = true;
const SCREENS = ['scrMenu', 'scrCreate', 'scrLoad', 'scrLibrary', 'scrPuzzles', 'editor'];
function showScreen(id) {
  for (const s of SCREENS) { const el = $(s); el.classList.remove('scr-fwd', 'scr-back'); el.hidden = s !== id; }
  const t = $(id); void t.offsetWidth; t.classList.add(id === 'scrMenu' ? 'scr-back' : 'scr-fwd'); hydrateIcons(document);
}
function mk(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

const DLGS = ['langDlg', 'menuDlg', 'settingsDlg', 'guideDlg', 'bpDlg', 'exportDlg', 'linkDlg', 'palDlg', 'keysDlg', 'cfgDlg', 'foDlg', 'fpDlg'];
function anyDialog() { return DLGS.some(id => !$(id).hidden); }
function closeTopDialog() {
  const open = DLGS.filter(id => !$(id).hidden);
  if (open.length) $(open[open.length - 1]).hidden = true;
  if (!$('editor').hidden) cv.focus();
}
let LASTP = null;
window.addEventListener('pointerdown', e => { LASTP = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
function setOrigin(el) {
  if (!el) return; const r = el.getBoundingClientRect();
  if (LASTP && performance.now() - LASTP.t < 800 && r.width) el.style.setProperty('--to', Math.round(LASTP.x - r.left) + 'px ' + Math.round(LASTP.y - r.top) + 'px'); else el.style.removeProperty('--to');
}
function sliderSpring() {
  let active = null;
  const isR = el => el instanceof HTMLInputElement && el.type === 'range';
  const snap = (r, raw) => { const stp = +r.dataset.step || 1, mn = +r.min || 0, mx = r.max === '' ? 100 : +r.max; return Math.min(mx, Math.max(mn, +(Math.round((raw - mn) / stp) * stp + mn).toFixed(6))); };
  document.addEventListener('pointerdown', e => {
    const r = e.target; if (!isR(r)) return;
    if (!r.dataset.step) r.dataset.step = r.step && r.step !== 'any' ? r.step : '1';
    r.step = 'any'; r.classList.remove('spring'); r.style.setProperty('--off', '0px'); active = r;
  }, true);
  document.addEventListener('input', e => {
    const r = e.target; if (!isR(r) || !r.dataset.step) return;
    const raw = +r.value, v = snap(r, raw), mn = +r.min || 0, mx = r.max === '' ? 100 : +r.max;
    r.style.setProperty('--off', (mx > mn ? (raw - v) / (mx - mn) * Math.max(0, r.clientWidth - 20) : 0).toFixed(1) + 'px');
    r.value = v;
  }, true);
  const rel = () => { const r = active; active = null; if (!r) return; r.classList.add('spring'); r.style.setProperty('--off', '0px'); };
  window.addEventListener('pointerup', rel, true); window.addEventListener('pointercancel', rel, true);
  document.addEventListener('keydown', e => {
    const r = e.target; if (!isR(r) || !r.dataset.step) return;
    const stp = +r.dataset.step || 1, mn = +r.min || 0, mx = r.max === '' ? 100 : +r.max;
    const k = { ArrowLeft: -stp, ArrowDown: -stp, ArrowRight: stp, ArrowUp: stp, PageDown: -stp * 10, PageUp: stp * 10 }[e.key];
    let v = k !== undefined ? snap(r, +r.value + k) : e.key === 'Home' ? mn : e.key === 'End' ? mx : null;
    if (v === null) return;
    e.preventDefault(); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true }));
  }, true);
}
function autoGrow(ta) {
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight + 2, Math.round(innerHeight * 0.4)) + 'px';
}
document.addEventListener('input', e => { if (e.target instanceof HTMLTextAreaElement) autoGrow(e.target); });
function growAll(root) { root.querySelectorAll('textarea').forEach(autoGrow); }
function openDlg(id) { $(id).hidden = false; setOrigin($(id).querySelector('.card')); growAll($(id)); requestAnimationFrame(() => growAll($(id))); }

async function goMenu() {
  if (E.running) togglePlay();
  E.batch = 0;
  await stopWorker();
  if (E.meta && !E.tutorial) await saveNow(false);
  E.meta = null; E.tutorial = null; E.puzzle = null; $('puzzle').hidden = true;
  DLGS.forEach(id => { $(id).hidden = true; });
  showScreen('scrMenu');
}
function openWorldMenu() {
  const t = !!E.tutorial || !!E.puzzle;
  $('menuMeta').hidden = t; $('menuExport').hidden = t;
  if (!t) { $('menuName').value = E.meta.name; $('menuDesc').value = E.meta.desc || ''; }
  openDlg('menuDlg');
}

const CELL_L = { '--c-wire': '#39434d', '--c-kill': '#cc3b32', '--c-cmp': '#2b66d9', '--c-dup': '#17905f', '--c-wire2': '#6657d6', '--c-src': '#d4820a', '--c-disp': '#7a4dd6', '--c-btn': '#c24a1a', '--c-rand': '#b5338a', '--c-switch': '#0f8a9d', '--c-div': '#9a5b0e' };
const CELL_D = { '--c-wire': '#c5ced8', '--c-kill': '#ff6e64', '--c-cmp': '#709cff', '--c-dup': '#45c28d', '--c-wire2': '#9b8cff', '--c-src': '#f2a93c', '--c-disp': '#ad8fff', '--c-btn': '#ff8c5e', '--c-rand': '#f06bbd', '--c-switch': '#4fd0e4', '--c-div': '#e0a060' };
const PAL_GEN_ORDER = ['sunset', 'arctic', 'paper', 'terminal', 'pastel', 'lavender', 'rose', 'graphite', 'ocean', 'sand', 'mint', 'plum', 'ember'];
const PAL_ORDER = ['default', 'contrast', 'warm', 'sea', 'moss', 'viridis', ...PAL_GEN_ORDER, 'black', 'custom'];
const PAL_FIXED = ['black', 'custom'];
const PAL_X = {
  sea: { d: ['#101a1e', '#0c1518', '#16232a', '#24363f', '#dcebf0', '#86a2ad', '#3fb7d4', '#06181e', '#ee7a6a', '#162126', '#22323a', '#32454f', '#8aa6b1'],
         l: ['#e6eef1', '#f1f7f9', '#fbfeff', '#c8d8de', '#16262d', '#587480', '#16799a', '#ffffff', '#b8321f', '#d6e3e8', '#c0d1d8', '#a5b9c1', '#7d98a4'] },
  moss: { d: ['#131a13', '#0f150f', '#1a231a', '#2b382b', '#e0ecd8', '#8fa585', '#7dc65a', '#0d1a08', '#ee7a5f', '#192119', '#273227', '#374537', '#93a888'],
          l: ['#e8eee0', '#f3f8ec', '#fcfff7', '#ccd8be', '#1d2a16', '#5d7350', '#3f7d22', '#ffffff', '#b8321f', '#d8e3cb', '#c3d1b2', '#a9b99a', '#819372'] },
  viridis: { d: ['#120a1c', '#0e0716', '#1a1226', '#2e2342', '#ece8f4', '#9c92b0', '#5ec962', '#0a1a0c', '#fde725', '#1b1426', '#2a2038', '#3d3150', '#a79cbc'],
             l: ['#f1eef6', '#f8f6fb', '#ffffff', '#d8d2e4', '#1f1830', '#6b6280', '#21708e', '#ffffff', '#a88c00', '#e2dcec', '#cdc5dc', '#b4abc6', '#8a819f'] },
};

const PAL_GEN = {"sunset": [345, 35, 8], "arctic": [200, 30, 195], "paper": [45, 25, 25], "terminal": [140, 30, 140], "pastel": [270, 25, 320], "lavender": [265, 35, 265], "rose": [340, 30, 340], "graphite": [215, 8, 210], "ocean": [215, 45, 205], "sand": [38, 30, 28], "mint": [160, 30, 165], "plum": [300, 30, 310], "ember": [10, 15, 12]};
function hsl(h, s, l) { s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
for (const k in PAL_GEN) {
  const [h, s, ah] = PAL_GEN[k], dark = k === 'terminal' || k === 'ember';
  PAL_X[k] = {
    d: [hsl(h, s * 0.55, dark ? 6 : 10), hsl(h, s * 0.55, dark ? 4 : 8), hsl(h, s * 0.5, dark ? 10 : 14), hsl(h, s * 0.45, 22), hsl(h, 20, 92), hsl(h, 18, 62), hsl(ah, 70, 64), hsl(h, 40, 8), '#ff7268', hsl(h, s * 0.5, 13), hsl(h, s * 0.45, 20), hsl(h, s * 0.4, 28), hsl(h, 12, 60)],
    l: [hsl(h, s, 93), hsl(h, s, 97), hsl(h, s * 0.6, 99), hsl(h, s * 0.6, 84), hsl(h, 30, 15), hsl(h, 14, 42), hsl(ah, 65, 38), '#ffffff', '#b8321f', hsl(h, s * 0.6, 88), hsl(h, s * 0.5, 80), hsl(h, s * 0.4, 70), hsl(h, 12, 50)] };
}
const CELL_X = {
  sea: { d: { '--c-wire': '#cfe0e6', '--c-kill': '#ff7a6a', '--c-cmp': '#6aa8ff', '--c-dup': '#3fd1a0', '--c-wire2': '#9a9cf5', '--c-src': '#f0b24a', '--c-disp': '#b19af0', '--c-btn': '#ff9a6a', '--c-rand': '#f07ac0', '--c-switch': '#3fd8e6', '--c-div': '#e0b070' }, l: { '--c-wire': '#2a3f4a', '--c-kill': '#cc3b32', '--c-cmp': '#2b66d9', '--c-dup': '#17905f', '--c-wire2': '#6657d6', '--c-src': '#c27a0a', '--c-disp': '#7a4dd6', '--c-btn': '#c24a1a', '--c-rand': '#b5338a', '--c-switch': '#0f8a9d', '--c-div': '#8a5a14' } },
  moss: { d: { '--c-wire': '#d4e4cc', '--c-kill': '#ff7a6a', '--c-cmp': '#6aa8ff', '--c-dup': '#4fd47a', '--c-wire2': '#9a9cf5', '--c-src': '#e8b84a', '--c-disp': '#b19af0', '--c-btn': '#ff9a6a', '--c-rand': '#f07ac0', '--c-switch': '#3fd0c0', '--c-div': '#d8b070' }, l: { '--c-wire': '#2d4020', '--c-kill': '#cc3b32', '--c-cmp': '#2b66d9', '--c-dup': '#1f8f3f', '--c-wire2': '#6657d6', '--c-src': '#b87a0a', '--c-disp': '#7a4dd6', '--c-btn': '#c24a1a', '--c-rand': '#b5338a', '--c-switch': '#0f8a7d', '--c-div': '#80601a' } },
  viridis: { d: { '--c-wire': '#d6dbe8', '--c-kill': '#fde725', '--c-cmp': '#4cc3d9', '--c-dup': '#5ec962', '--c-wire2': '#7a8ff0', '--c-src': '#b5de2b', '--c-disp': '#b48ae6', '--c-btn': '#f2994a', '--c-rand': '#e86aa8', '--c-switch': '#21c0a6', '--c-div': '#e6c24a' }, l: { '--c-wire': '#2c3550', '--c-kill': '#b59b00', '--c-cmp': '#2a6fb0', '--c-dup': '#1f9e57', '--c-wire2': '#4a52b8', '--c-src': '#7da000', '--c-disp': '#6a3fb0', '--c-btn': '#c2561a', '--c-rand': '#b0357a', '--c-switch': '#12877b', '--c-div': '#8a6a10' } },
};
function lum(c) { const p = parseHex(c); return (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255; }
function normHex(v) {
  v = v.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) v = v.replace(/./g, '$&$&');
  return /^[0-9a-f]{6}$/.test(v) ? '#' + v : null;
}
function tokensFor(name, dark) {
  const T = (bg, field, panel, line, ink, muted, accent, aink, danger, grid, grid2, axis, stone, sink) => ({ '--bg': bg, '--field': field, '--panel': panel, '--line': line, '--ink': ink, '--muted': muted, '--accent': accent, '--accent-ink': aink, '--danger': danger, '--grid': grid, '--grid2': grid2, '--axis': axis, '--stone': stone, '--stone-ink': sink });
  if (name === 'default') return dark
    ? { ...T('#14171a', '#101316', '#1b2025', '#2c333a', '#e6e9ec', '#929ca6', '#6a96ff', '#0b1220', '#ff7268', '#1c2329', '#2a333b', '#3a454f', '#98a1ab', '#12161a'), ...CELL_D }
    : { ...T('#f4f5f6', '#fbfbfc', '#ffffff', '#dde1e5', '#1b2127', '#66707a', '#2563eb', '#ffffff', '#c9372c', '#e3e7eb', '#d2d8de', '#bcc4cc', '#8d959e', '#ffffff'), ...CELL_L };
  if (name === 'contrast') return dark
    ? { ...T('#000000', '#000000', '#000000', '#9a9a9a', '#ffffff', '#dddddd', '#ffd400', '#000000', '#ff5a4d', '#2a2a2a', '#555555', '#ffffff', '#e0e0e0', '#000000'), '--c-wire': '#ffffff', '--c-kill': '#ff5a4d', '--c-cmp': '#6fa0ff', '--c-dup': '#3ddc97', '--c-wire2': '#b0a4ff', '--c-src': '#ffc247', '--c-disp': '#c9a8ff', '--c-btn': '#ff9a6a', '--c-rand': '#ff6fd0', '--c-switch': '#4de8ff', '--c-div': '#ffa860' }
    : { ...T('#ffffff', '#ffffff', '#ffffff', '#7a7a7a', '#000000', '#333333', '#0033cc', '#ffffff', '#b00000', '#d0d0d0', '#9a9a9a', '#000000', '#333333', '#ffffff'), '--c-wire': '#000000', '--c-kill': '#c00000', '--c-cmp': '#0033cc', '--c-dup': '#006b3c', '--c-wire2': '#4b2fd0', '--c-src': '#a85a00', '--c-disp': '#6a1fc0', '--c-btn': '#b02e00', '--c-rand': '#a0006e', '--c-switch': '#006c80', '--c-div': '#7a3a00' };
  if (name === 'warm') return dark
    ? { ...T('#1c1812', '#16130e', '#231e16', '#382f22', '#eadfca', '#a39578', '#e8934f', '#1c1208', '#ee7a5f', '#211c14', '#2f281d', '#433a2a', '#a8997c', '#16130e'), ...CELL_D }
    : { ...T('#f1e9db', '#f8f2e6', '#fffaf0', '#dccfb8', '#2b2216', '#78694f', '#b4531b', '#ffffff', '#b8321f', '#e6dcc9', '#d5c7ab', '#bfae8c', '#8f7f66', '#ffffff'), ...CELL_L };
  if (name === 'black') return { ...T('#000000', '#000000', '#0b0b0b', '#242424', '#e9e9e9', '#8a8a8a', '#6a96ff', '#0b1220', '#ff7268', '#101010', '#1c1c1c', '#2c2c2c', '#9a9a9a', '#000000'), ...CELL_D };
  if (PAL_X[name]) { const k = dark ? 'd' : 'l', v = PAL_X[name][k]; return { ...T(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], v[12], dark ? v[1] : '#ffffff'), ...(CELL_X[name] || CELL_X.sea)[k] }; }
  const c = Cfg.custom, d = lum(c.bg) < 0.5;
  const m = (t, a) => mixHex(a || c.bg, c.ink, t), aink = lum(c.accent) < 0.55 ? '#ffffff' : '#000000';
  return { ...T(c.bg, m(0.02), mixHex(c.bg, d ? '#ffffff' : '#ffffff', d ? 0.05 : 0.6), m(0.15), c.ink, m(0.55), c.accent, aink, d ? '#ff7268' : '#c9372c', m(0.07), m(0.14), m(0.3), m(0.5), c.bg), ...(d ? CELL_D : CELL_L) };
}
function effectiveDark() {
  if (Cfg.pal === 'black') return true;
  if (Cfg.pal === 'custom') return lum(Cfg.custom.bg) < 0.5;
  if (Cfg.theme === 'dark') return true;
  if (Cfg.theme === 'light') return false;
  try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; }
}
function applyTheme() {
  const el = document.documentElement, st = el.style;
  for (const k of Object.keys(tokensFor('default', false))) st.removeProperty(k);
  if (Cfg.pal === 'black' || Cfg.pal === 'custom') el.setAttribute('data-theme', effectiveDark() ? 'dark' : 'light');
  else if (Cfg.theme === 'auto') el.removeAttribute('data-theme'); else el.setAttribute('data-theme', Cfg.theme);
  if (Cfg.pal !== 'default') { const tk = tokensFor(Cfg.pal, effectiveDark()); for (const k in tk) st.setProperty(k, tk[k]); }
  try { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(el).getPropertyValue('--bg').trim() || '#f4f5f6'; } catch (e) {}
  Look.readTheme(); if (cv) { refreshPalette(); need(); }
}
function palCard(n) {
  const tk = tokensFor(n, PAL_FIXED.includes(n) ? true : effectiveDark()), b = mk('button', 'palcard'); b.dataset.pal = n;
  const pv = mk('span', 'pv2'); pv.style.background = tk['--bg'];
  const add = (l, t, w, h, c, r) => { const i = document.createElement('i'); i.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px;background:${c};border-radius:${r || 3}px`; pv.appendChild(i); };
  add(8, 8, 28, 46, tk['--panel'], 5);
  [['--ink', 14, 14], ['--accent', 14, 26], ['--muted', 14, 38]].forEach(([k, x, y]) => add(x, y, 16, 6, tk[k], 3));
  add(44, 8, 60, 8, tk['--ink'], 3); add(44, 22, 44, 6, tk['--muted'], 3); add(44, 34, 30, 16, tk['--accent'], 6);
  const nm = mk('span', '', S().pal[n]); b.append(pv, nm);
  b.onclick = () => { Cfg.pal = n; Cfg.save(); applyTheme(); syncSettings(); };
  return b;
}
function buildPalRow() {
  const row = $('palRow'); row.innerHTML = '';
  for (const n of PAL_ORDER) row.appendChild(palCard(n));
  const tk = tokensFor(Cfg.pal, PAL_FIXED.includes(Cfg.pal) ? true : effectiveDark()), pr = $('palPrev'); pr.innerHTML = '';
  for (const k of ['--bg', '--panel', '--accent']) { const i = document.createElement('i'); i.style.background = tk[k]; pr.appendChild(i); }
  $('palName').textContent = S().pal[Cfg.pal];
}
function buildPalRow2() { const tk = tokensFor(Cfg.pal, PAL_FIXED.includes(Cfg.pal) ? true : effectiveDark()), pr = $('palPrev'); pr.innerHTML = ''; for (const k of ['--bg', '--panel', '--accent']) { const i = document.createElement('i'); i.style.background = tk[k]; pr.appendChild(i); } $('palName').textContent = S().pal[Cfg.pal]; }
function drawBgPrev(style) {
  const cv = $('bgPrev'); if (!cv || !cv.clientWidth) return;
  const k = window.devicePixelRatio || 1, W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), z = 16 * k;
  g.fillStyle = Look.C.bg; g.fillRect(0, 0, W, H);
  const ox = W / 2 - 32 * z, oy = H / 2 - 32 * z;
  drawBackground(g, style || Cfg.bgStyle || 'grid', ox, oy, Math.floor(-ox / z), Math.ceil((W - ox) / z), Math.floor(-oy / z), Math.ceil((H - oy) / z), W, H, z, Cfg.bgChunks);
}
function buildBgRow() {
  const row = $('bgRow'); row.innerHTML = '';
  for (const n of ['grid', 'checker', 'dots', 'cross', 'none']) {
    const b = mk('button', 'btn small', S().bg[n]); b.dataset.bg = n;
    b.onclick = () => { Cfg.bgStyle = n; Cfg.save(); syncSettings(); need(); };
    row.appendChild(b);
  }
}
function buildLangList() {
  const box = $('langList'); box.innerHTML = '';
  for (const l of LANGS) {
    const b = mk('button', 'fpick' + (l.code === Cfg.lang ? ' on' : ''), l.name);
    b.onclick = () => { Cfg.lang = l.code; Cfg.save(); relang(); syncSettings(); $('langDlg').hidden = true; };
    box.appendChild(b);
  }
}
function relang() {
  document.documentElement.lang = Cfg.lang; applyLang(); buildPalRow(); buildBgRow(); hydrateIcons(document);
  if (!$('editor').hidden) {
    $('worldTitle').textContent = E.puzzle ? S().puzzles : E.meta ? E.meta.name : S().tutorial;
    syncPlay(); updateSpeed(); refreshPalette(); onModeChange(); updateHud();
    if (E.puzzle) { puzzleText(); pzSolveSync(); }
    if (E.tutorial) {
      const L = LESSONS[E.tutorial.i], tx = tr(L), s = S();
      $('lessonStep').textContent = s.tutorialOf(E.tutorial.i, LESSONS.length);
      $('lessonTitle').textContent = tx[0]; richText($('lessonText'), tx[1]);
      $('lessonNextT').textContent = E.tutorial.i === LESSONS.length - 1 ? s.finish : s.next;
    }
  }
  if (!$('scrLoad').hidden) renderLoad();
  if (!$('scrLibrary').hidden) renderLibrary();
  if (!$('scrPuzzles').hidden) renderPuzzles();
}
function richText(el, html) {
  el.innerHTML = html;
  el.querySelectorAll('kbd').forEach(k => { if (!k.className) { const t = remapKeys(k.textContent); if (t) k.replaceWith(keysFrag(t)); else k.remove(); } });
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('kbd') && /\{\d+\}/.test(walk.currentNode.nodeValue)) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const frag = document.createDocumentFragment();
    n.nodeValue.split(/\{(\d+)\}/).forEach((part, i) => {
      if (i % 2 === 0) { frag.append(part); return; }
      const cell = S().cell[+part]; if (!cell) { frag.append(part); return; }
      const im = document.createElement('img'); im.className = 'cni'; im.src = radIconImg(+part); im.alt = ''; frag.append(im, cell[0]);
    });
    n.replaceWith(frag);
  }
}
function infoRow(info, cells, tail) {
  const a = []; if (Cfg.listInfo.cells) a.push(cells); if (Cfg.listInfo.date) a.push(tail);
  if (a.length) info.appendChild(metaRow(...a));
}
function metaRow(...a) { const d = mk('div', 'sub meta'); a.forEach(t => d.appendChild(mk('span', '', t))); return d; }
const FPS_STEPS = [0, 10, 15, 20, 24, 30, 45, 50, 60, 75, 90, 100, 120, 144, 165, 180, 240], ANIM_BASE = { seg: 200, dlg: 240, ui: 120, sw: 200, toast: 180, wheel: 150, tool: 160, press: 90, pick: 300, card: 160, menu: 260, panel: 240, page: 300, st: 38 };
function applyAnim() {
  const st = document.documentElement.style; document.documentElement.dataset.corner = Cfg.corner;
  for (const k in ANIM_BASE) { const v = k === 'st' ? Cfg.anim.stag : Cfg.anim[k]; st.setProperty('--a-' + k, v ? Math.round(ANIM_BASE[k] * 100 / v) + 'ms' : '0ms'); }
  const on = k => Cfg.anim[k] > 0;
  st.setProperty('--rs', on('tool') ? '1.15' : '1'); st.setProperty('--sh', on('tool') ? '3px' : '0px'); st.setProperty('--xr', on('tool') ? '90deg' : '0deg'); st.setProperty('--hs', on('tool') ? '1.08' : '1'); st.setProperty('--hr', on('tool') ? '6deg' : '0deg');
  st.setProperty('--sg', on('stag') ? '1' : '0'); st.setProperty('--ps', on('press') ? '0.93' : '1'); st.setProperty('--pk', on('pick') ? '1.25' : '1'); st.setProperty('--cy', on('card') ? '-2px' : '0px');
}
function segUpdate(seg) {
  let ind = seg.querySelector(':scope > .segind'); if (!ind) { ind = document.createElement('i'); ind.className = 'segind'; seg.prepend(ind); }
  const on = seg.querySelector(':scope > .btn.on'); if (!on || !on.offsetWidth) { ind.style.opacity = 0; return; }
  const first = !ind.dataset.ready; if (first) ind.style.transition = 'none';
  ind.style.opacity = 1; ind.style.left = on.offsetLeft + 'px'; ind.style.top = on.offsetTop + 'px'; ind.style.width = on.offsetWidth + 'px'; ind.style.height = on.offsetHeight + 'px';
  if (first) { ind.dataset.ready = 1; void ind.offsetWidth; ind.style.transition = ''; }
}
function segAll() { document.querySelectorAll('.seg').forEach(segUpdate); }
function segInit() {
  const mo = new MutationObserver(m => { const s = new Set(); m.forEach(r => { const sg = r.target.closest && r.target.closest('.seg'); if (sg) s.add(sg); }); s.forEach(segUpdate); });
  document.querySelectorAll('.seg').forEach(sg => mo.observe(sg, { attributes: true, attributeFilter: ['class'], subtree: true }));
  new MutationObserver(() => requestAnimationFrame(segAll)).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  window.addEventListener('resize', segAll);
}
const CFG_KEYS = ['pebble-cfg', 'pebble-folders', 'pebble-wf', 'pebble-pfolders', 'pebble-pf', 'pebble-view'];
function cfgExportText() { const o = {}; for (const k of CFG_KEYS) { try { const v = localStorage.getItem(k); if (v) o[k] = v; } catch (e) {} } return 'PEBBLECFG1:' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
function cfgImportText(t) {
  const s = S(); t = (t || '').trim(); if (!t.startsWith('PEBBLECFG1:')) return s.cfgBad;
  try { const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(11))))); for (const k of CFG_KEYS) if (typeof o[k] === 'string') localStorage.setItem(k, o[k]); } catch (e) { return s.cfgBad; }
  location.reload(); return '';
}
function cfgIoBind() {
  $('cfgOpen').onclick = () => { $('cfgText').value = cfgExportText(); $('cfgMsg').textContent = ''; openDlg('cfgDlg'); };
  $('cfgCopy').onclick = async () => { try { await navigator.clipboard.writeText($('cfgText').value); $('cfgMsg').textContent = S().copied; } catch (e) { $('cfgText').select(); } };
  $('cfgApply').onclick = () => { $('cfgMsg').textContent = cfgImportText($('cfgText').value); };
}
const BAR = 62, MBAR = 58;
function effectiveTb() {
  if (document.body.classList.contains('mobile')) return document.body.classList.contains('short') ? 'r' : Cfg.tbPos === 't' ? 't' : 'b';
  return Cfg.tbPos;
}
const POS_RECT = {
  tbPos: { l: [4, 4, 7, 30], r: [45, 4, 7, 30], tl: [4, 4, 22, 7], t: [4, 4, 48, 7], tr: [30, 4, 22, 7], bl: [4, 27, 22, 7], b: [4, 27, 48, 7], br: [30, 27, 22, 7] },
  hudPos: { tl: [4, 4, 18, 9], tr: [34, 4, 18, 9], bl: [4, 25, 18, 9], br: [34, 25, 18, 9], off: null },
  hintsPos: { tl: [4, 4, 22, 5], tr: [30, 4, 22, 5], bl: [4, 29, 22, 5], br: [30, 29, 22, 5], off: null },
};
function buildPosModels() {
  document.querySelectorAll('[data-pos]').forEach(g => {
    const key = g.dataset.pos; g.innerHTML = '';
    for (const v in POS_RECT[key]) {
      const r = POS_RECT[key][v], b = document.createElement('button');
      b.className = 'posb'; b.dataset.v = v; b.setAttribute('aria-label', v);
      b.innerHTML = `<svg viewBox="0 0 56 38" width="56" height="38"><rect class="scr" x="0.75" y="0.75" width="54.5" height="36.5" rx="4"/>${r ? `<rect class="blk" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="2"/>` : '<path class="blk" d="M18 10L38 28M38 10L18 28" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/>'}</svg>`;
      b.onclick = () => { Cfg[key] = v; Cfg.save(); applyLayout(); need(); };
      g.appendChild(b);
    }
  });
  const box = $('infoSeg'); box.innerHTML = '';
  for (const k of INFO_KEYS) {
    const l = document.createElement('label'); l.className = 'chk'; l.dataset.k = k;
    const t = document.createElement('span'), i = document.createElement('input'); i.type = 'checkbox';
    i.onchange = () => { Cfg.info[k] = i.checked; Cfg.save(); updateHud(); };
    l.append(t, i); box.appendChild(l);
  }
}
function applyLayout() {
  const body = document.body, tb = effectiveTb(), mob = body.classList.contains('mobile');
  for (const t of ['l', 'r', 't', 'b', 'bl', 'br', 'tl', 'tr']) body.classList.toggle('tb-' + t, tb === t);
  body.style.setProperty('--top-off', (tb === 't' || tb === 'tr' ? BAR : 0) + 'px');
  const mbar = $('mbar'); mbar.style.bottom = (8 + (tb === 'b' ? BAR : 0)) + 'px';
  const y = { tl: 0, tr: 0, bl: mob ? MBAR : 0, br: mob ? MBAR : 0 }, pal = $('palette').getBoundingClientRect();
  const put = (el, c, gap, base, dx, dy) => {
    const st = el.style, g = 'var(--g' + c[1] + ')';
    st.left = st.right = st.top = st.bottom = 'auto';
    st[c[1] === 'l' ? 'left' : 'right'] = dx ? `calc(${g} + ${dx}px)` : gap ? g : '0px';
    st[c[0] === 't' ? 'top' : 'bottom'] = base + y[c] + dy + 'px';
  };
  const hit = el => { const r = el.getBoundingClientRect(); return r.width && r.left < pal.right + 6 && r.right > pal.left - 6 && r.top < pal.bottom + 6 && r.bottom > pal.top - 6; };
  const place = (el, c, gap, base) => {
    put(el, c, gap, base, 0, 0);
    if (hit(el) || (tb === 'r' && c[1] === 'r')) { const side = tb === 'l' || tb === 'r'; put(el, c, gap, base, side ? BAR : 0, side ? 0 : BAR); }
  };
  const rb = $('radBtn'); if (mob && RADIAL_ON) { place(rb, 'br', true, 8); y.br += 60; }
  const mini = $('mini'), mh = mob ? 80 : 112;
  if (Cfg.minimap) { place(mini, 'br', false, 0); y.br += mh + 6; }
  const hc = Cfg.hintsPos, hn = $('hints'); hn.hidden = hc === 'off';
  if (hc !== 'off') { place(hn, hc, true, hc[0] === 't' ? 8 : 10); hn.classList.toggle('r', hc[1] === 'r'); y[hc] += (hn.offsetHeight || 20) + 4; }
  const hud = $('hud'); hud.hidden = Cfg.hudPos === 'off';
  if (Cfg.hudPos !== 'off') { place(hud, Cfg.hudPos, true, Cfg.hudPos[0] === 't' ? 8 : 10); hud.classList.toggle('r', Cfg.hudPos[1] === 'r'); }
  document.querySelectorAll('[data-lay]').forEach(s => s.querySelectorAll('.btn').forEach(b => b.classList.toggle('on', Cfg[s.dataset.lay] === b.dataset.v)));
  document.querySelectorAll('#infoSeg .chk').forEach(l => { l.firstChild.textContent = S()['info_' + l.dataset.k]; l.lastChild.checked = Cfg.info[l.dataset.k]; });
  document.querySelectorAll('[data-pos]').forEach(g => g.querySelectorAll('.posb').forEach(b => b.classList.toggle('on', Cfg[g.dataset.pos] === b.dataset.v)));
}
const LI_KEYS = FOLDERS_ON ? ['preview', 'cells', 'date', 'desc', 'tags'] : ['preview', 'cells', 'date', 'desc'];
function buildListSettings() {
  const seg = $('viewSeg'), sw = $('liSw'); seg.innerHTML = ''; sw.innerHTML = '';
  for (const [v, ic, k] of [['cards', 'rows', 'viewCards'], ['list', 'list', 'viewList'], ['tiles', 'tiles', 'viewTiles']]) {
    const b = mk('button', 'btn small'); b.dataset.v = v; b.innerHTML = '<span class="ic">' + icon(ic) + '</span><span></span>'; b.lastChild.dataset.i = k;
    b.onclick = () => { Cfg.view = v; Cfg.save(); syncSettings(); }; seg.appendChild(b);
  }
  for (const k of LI_KEYS) {
    const l = mk('label', 'chk'), t = mk('span'), i = document.createElement('input'); i.type = 'checkbox'; t.dataset.i = 'li_' + k;
    i.onchange = () => { Cfg.listInfo[k] = i.checked; Cfg.save(); syncSettings(); }; l.dataset.k = k; l.append(t, i); sw.appendChild(l);
  }
  $('colsRng').oninput = e => { Cfg.cols = +e.target.value; Cfg.save(); syncSettings(); };
  applyLang();
}
function renderListPrev() {
  const s = S(), box = $('lvPrev'); box.innerHTML = ''; box.className = listClass(); box.style.setProperty('--cols', colsNow());
  const tags = ['#3e63dd', '#30a46c'], count = Cfg.view === 'tiles' ? colsNow() : 3;
  for (let k = 0; k < count; k++) {
    const n = k % 3 + 1, name = k < 3 ? [s.pvName1, s.pvName2, s.pvName3][k] : s.pvWorld + ' ' + (k + 1);
    const row = mk('div', 'row wcard'), info = mk('div', 'info'), acts = mk('div', 'corner'), pv = mk('div', 'pv');
    const w0 = new World(); for (let i = 0; i < 5 + n * 3; i++) w0.setCell(i % 5, i / 5 | 0, i % 3 ? 1 : 3, i % 4, 0);
    row.append(pv, info, acts); box.appendChild(row); mountPreview(pv, w0, { x0: 0, y0: 0, x1: 4, y1: 3 });
    info.appendChild(mk('div', 'nm', name));
    if (Cfg.listInfo.desc && k % 3 === 0) info.appendChild(mk('div', 'desc', s.pvDesc));
    infoRow(info, s.cells(n * 12), fmtDate(Date.now() - k * 864e5));
    for (const ic of ['pin', 'copy', 'download', 'trash']) { const b = mk('span', 'ibtn'); b.innerHTML = '<span class="ic">' + icon(ic) + '</span>'; acts.appendChild(b); }
  }
}
function syncSettings() {
  applyLayout();
  document.querySelectorAll('#viewSeg .btn').forEach(b => b.classList.toggle('on', Cfg.view === b.dataset.v));
  document.querySelectorAll('#liSw .chk').forEach(l => { l.lastChild.checked = Cfg.listInfo[l.dataset.k]; });
  $('colsRng').value = Cfg.cols; $('colsVal').textContent = Cfg.cols; $('colsRng').disabled = Cfg.view !== 'tiles';
  renderListPrev();
  $('asRng').value = AS_STEPS.indexOf(Cfg.autoSave); $('asVal').textContent = asLabel(Cfg.autoSave);
  $('nfRng').value = Cfg.numFrom; $('nfVal').textContent = Cfg.numFrom;
  $('fpsRng').value = Math.max(0, FPS_STEPS.indexOf(Cfg.fps)); $('fpsVal').textContent = Cfg.fps ? Cfg.fps : S().fpsAuto;
  document.querySelectorAll('[data-an]').forEach(r => { const k = r.dataset.an; r.value = Cfg.anim[k]; document.querySelector('[data-anv="' + k + '"]').textContent = Cfg.anim[k] ? Cfg.anim[k] + '%' : S().animOff; });
  $('optTips').checked = Cfg.hideTips;
  $('langName').textContent = langInfo().name;
  for (const [id, v] of [['thAuto', 'auto'], ['thLight', 'light'], ['thDark', 'dark']]) $(id).classList.toggle('on', Cfg.theme === v);
  for (const [id, v] of [['mbAuto', 'auto'], ['mbOn', 'on'], ['mbOff', 'off']]) $(id).classList.toggle('on', Cfg.mobile === v);
  document.querySelectorAll('#stSeg [data-st]').forEach(b => b.classList.toggle('on', Cfg.stoneSize === +b.dataset.st));
  $('sqZoom').value = Cfg.sqZoom; $('sqZoomV').textContent = Cfg.sqZoom + ' px';
  $('stAlpha').value = Math.round(Cfg.stoneAlpha * 100); $('stAlphaV').textContent = Math.round(Cfg.stoneAlpha * 100) + '%';
  for (const b of $('palRow').children) b.classList.toggle('on', b.dataset.pal === Cfg.pal);
  buildPalRow2();
  for (const b of $('bgRow').children) b.classList.toggle('on', b.dataset.bg === Cfg.bgStyle);
  drawBgPrev();
  $('customRow').hidden = Cfg.pal !== 'custom';
  for (const [id, key] of [['cBg', 'bg'], ['cInk', 'ink'], ['cAcc', 'accent']]) { if (document.activeElement !== $(id)) $(id).value = Cfg.custom[key]; $(id + 'S').style.background = Cfg.custom[key]; }
  $('optHilite').checked = Cfg.hilite; $('scaleVal').textContent = Math.round(Cfg.scale * 100) + '%';
  $('optAlt').checked = Cfg.altMode; $('optSq').checked = Cfg.corner === 'squircle'; document.querySelectorAll('#snowSeg [data-sn]').forEach(b => b.classList.toggle('on', Cfg.snow === b.dataset.sn)); $('optDblSkip').checked = Cfg.dblSkip; $('optBgRun').checked = Cfg.bgRun; $('bgRunWarn').classList.toggle('show', Cfg.bgRun); $('optSnowRow').hidden = !snowSeason(); $('optSqRow').hidden = !(window.CSS && CSS.supports('corner-shape', 'squircle')); $('optAutoDir').checked = Cfg.autoDir;
  $('optChunks').checked = Cfg.bgChunks; drawBgPrev(); $('optMini').checked = Cfg.minimap; $('optRuler').checked = Cfg.ruler;
}
function openSettings() { radOnSettingsOpen(); syncSettings(); openDlg('settingsDlg'); }

function openGuide() {
  const s = S(), box = $('guideBody'); box.innerHTML = '';
  const cells = mk('div', 'gcells');
  for (const t of [1, 5, 3, 4, 8, 10, 7, 9, 2, 6, 12, 11]) {
    const row = mk('div', 'gcell'), c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    const g = c.getContext('2d'); g.scale(1, 1);
    drawIcon(g, t, t === 10 ? 1 : 0, 0, 0, 48, 2);
    const txt = mk('div'); txt.append(mk('div', 'nm', s.cell[t][0]), mk('div', 'sub', s.cell[t][1]));
    row.append(c, txt); cells.appendChild(row);
  }
  box.appendChild(cells);
  box.appendChild(mk('h3', '', s.keysTitle));
  const keys = mk('div', 'keys');
  for (const it of s.keys) {
    if (it.length === 1) { keys.appendChild(mk('div', 'h', it[0])); continue; }
    const kk = remapKeys(it[0]); if (!kk) continue;
    const k = mk('div'); k.appendChild(keysFrag(kk)); keys.append(k, mk('div', '', it[1]));
  }
  box.appendChild(keys);
  openDlg('guideDlg');
}

const EXP = { data: null, items: null, name: '', latin: false, desc: '', noDesc: false, view: null, anchor: false, seed: false, hasSeed: false };
const expDesc = () => EXP.noDesc ? '' : EXP.desc;
const expCode = fmt => EXP.items ? exportBundle(EXP.items, fmt) : exportWorld(EXP.data, EXP.name, fmt, expDesc(), EXP.anchor ? EXP.view : null, EXP.hasSeed && EXP.seed);
async function renderExport() {
  $('fmtCjk').classList.toggle('on', !EXP.latin); $('fmtLatin').classList.toggle('on', EXP.latin);
  $('exportText').value = S().preparing; $('exportInfo').textContent = ''; $('exportLink').disabled = true;
  try {
    const text = await expCode(EXP.latin);
    $('exportText').value = text; $('exportInfo').textContent = S().symbols + text.length;
    const link = $('exportLink'), tooBig = (EXP.latin ? text.length : text.length * 1.75 * 1.4) > LINK_MAX;
    link.disabled = tooBig; link.dataset.tip = tooBig ? S().linkTooBig : '';
  } catch (err) { $('exportText').value = ''; $('exportInfo').textContent = err.message; }
}
function exportBundleDialog(items, name) {
  Object.assign(EXP, { data: null, items, name, desc: '', noDesc: false, view: null, anchor: false, hasSeed: false }); $('expAnchorRow').hidden = true; $('expSeedRow').hidden = true;
  $('exportTitle').textContent = name; $('expNoDesc').checked = false; $('expDescRow').hidden = true;
  openDlg('exportDlg'); renderExport();
}
function exportDialog(data, name, desc, view) {
  EXP.view = view || null; EXP.anchor = false; $('expAnchor').checked = false; $('expAnchorRow').hidden = !view;
  EXP.data = data; EXP.items = null; EXP.name = name; EXP.hasSeed = hasRand(data); EXP.seed = true; $('expSeed').checked = true; $('expSeedRow').hidden = !EXP.hasSeed; EXP.desc = desc || ''; EXP.noDesc = false;
  $('exportTitle').textContent = S().exportTitle; $('expNoDesc').checked = false; $('expDescRow').hidden = !EXP.desc;
  openDlg('exportDlg'); renderExport();
}
async function downloadExport(bin) {
  const body = bin ? await expCode('bin') : $('exportText').value; if (!body) return;
  await saveFile((EXP.name || 'world').replace(/[\\/:*?"<>|]+/g, '_') + (bin ? '.pebble' : '.txt'), new Blob([body], { type: bin ? 'application/octet-stream' : 'text/plain;charset=utf-8' }));
}
const LINK_MAX = 8000;
function shareBase() { return location.href.split('#')[0]; }
async function copyShareLink() {
  try {
    const code = await expCode(true);
    const url = shareBase() + '#w-' + code;
    try { await navigator.clipboard.writeText(url); toast(S().linkCopied + ' (' + url.length + ')'); }
    catch (e) { $('exportText').value = url; $('exportText').focus(); $('exportText').select(); toast(S().selectedCopy); }
  } catch (err) { toast(err.message); }
}
let linkPending = null;
const PLAN_MARK = 'pebble:plan';
async function importBundle(items) {
  const folder = { id: 'f' + Date.now().toString(36), name: S().bundleFolder, color: FOLD.colors[0], icon: 'folder' };
  let nw = 0, np = 0;
  for (const it of items) {
    if (it.desc === PLAN_MARK) {
      FOLD.scope = 'p'; const p = planFromData(it.name, it.data); await Store.savePlan(p);
      FOLD.add(p.id, folder.id); np++;
    } else {
      FOLD.scope = 'w'; const w = new World(); w.fromData(it.data);
      const meta = newMeta(it.name, it.desc); meta.cells = w.cellCount(); meta.thumb = makeThumb(w); await Store.save(meta, w.toData(true));
      FOLD.add(meta.id, folder.id); nw++;
    }
  }
  for (const sc of nw ? ['w'] : []) { FOLD.scope = sc; FOLD.saveList([...FOLD.list(), folder]); }
  if (np) { FOLD.scope = 'p'; FOLD.saveList([...FOLD.list(), folder]); }
  toast(S().bundleDone(items.length));
  goMenu();
}
async function offerImport(text, title) {
  const box = $('linkInfo'); box.textContent = ''; linkPending = null;
  $('linkDlg').querySelector('h3').textContent = title;
  try {
    const r = await importWorld(text);
    if (r.bundle) { linkPending = { bundle: r.bundle }; box.appendChild(mk('div', 'nm', S().bundleN(r.bundle.length))); $('linkOpen').textContent = S().bundleSave; $('linkOpen').hidden = false; openDlg('linkDlg'); return; }
    const w = new World(); w.fromData(r.data);
    if ((r.desc || '').startsWith(UPZ.MARK)) { const pz = puzzleFromShared(r.name, w, r.desc); linkPending = { puz: pz }; box.appendChild(mk('div', 'nm', pz.ru[0])); if (pz.ru[1]) box.appendChild(mk('div', 'note', pz.ru[1])); $('linkOpen').hidden = false; $('linkOpen').textContent = S().puzAdd; openDlg('linkDlg'); return; }
    $('linkOpen').textContent = S().linkOpen;
    linkPending = { name: r.name || S().newWorld, w, desc: r.desc || '', view: r.view };
    box.appendChild(mk('div', 'nm', linkPending.name));
    if (linkPending.desc) box.appendChild(mk('div', 'note', linkPending.desc));
    box.appendChild(mk('div', 'note', S().cells(w.cellCount())));
    $('linkOpen').hidden = false;
  } catch (err) { box.textContent = S().linkBad; $('linkOpen').hidden = true; }
  openDlg('linkDlg');
}
async function handleHash() {
  const m = /^#w-([A-Za-z]+)$/.exec(location.hash || ''); if (!m) return;
  try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) { try { location.hash = ''; } catch (e2) {  } }
  offerImport(m[1], S().linkTitle);
}
async function importFile(f) {
  if (!f) return;
  const bin = /\.pebble$/i.test(f.name);
  if (f.size > (bin ? 600e6 : 200e6)) { toast(S().tooBig); return; }
  offerImport(bin ? new Uint8Array(await f.arrayBuffer()) : await f.text(), S().fileTitle);
}
async function copyText(id) {
  const el = $(id);
  try { await navigator.clipboard.writeText(el.value); toast(S().copied); }
  catch (e) { el.focus(); el.select(); toast(S().selectedCopy); }
}

async function openPlans() {
  $('bpSearch').value = ''; await renderPlans(); openDlg('bpDlg');
}
let bpAll = false;
function mountPreview(host, w, b) {
  const c = document.createElement('canvas'); host.appendChild(c);
  const cw = b.x1 - b.x0 + 1, ch = b.y1 - b.y0 + 1;
  const draw = () => {
    const Wd = host.clientWidth, Hd = host.clientHeight; if (!Wd || !Hd) return;
    const dpr = Math.min(devicePixelRatio || 1, 3), raw = Math.min(Wd / (cw + 1), Hd / (ch + 1)), z = raw >= 2 ? Math.floor(raw * dpr) / dpr : raw;
    c.style.width = Wd + 'px'; c.style.height = Hd + 'px'; c.width = Math.round(Wd * dpr); c.height = Math.round(Hd * dpr);
    try { renderWorld(c.getContext('2d'), w, { x: (b.x0 + b.x1 + 1) / 2, y: (b.y0 + b.y1 + 1) / 2, z }, Wd, Hd, dpr, false, null, true); } catch (e) { }
  };
  new ResizeObserver(draw).observe(host); draw();
}
function planPreview(host, p) {
  const w = new World(); for (const q of p.cells) w.setCell(q.dx, q.dy, q.t, q.d, q.s);
  mountPreview(host, w, { x0: 0, y0: 0, x1: Math.max(0, p.w - 1), y1: Math.max(0, p.h - 1) });
}
async function renderPlans() {
  const s = S(), box = $('bpList');
  let list = []; try { list = await Store.plans(); } catch (e) { list = []; }
  box.innerHTML = ''; box.className = listClass(); box.style.setProperty('--cols', colsNow());
  list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const q = $('bpSearch').value.trim().toLowerCase(); if (q) list = list.filter(p => (p.name || '').toLowerCase().includes(q));
  renderFolderBar('p', 'bpFold'); const psel = FOLD.sel;
  if (psel !== 'all') list = list.filter(p => FOLD.has(p.id, psel));
  if (!list.length) box.appendChild(mk('div', 'empty', q ? s.nothingFound : s.bpNone));
  const shown = bpAll || q ? list : list.slice(0, 4);
  for (const p of shown) {
    const row = mk('div', 'row wcard' + (p.pinned ? ' pinned' : '')), info = mk('div', 'info'), acts = mk('div', 'corner');
    info.append(mk('div', 'nm', p.name)); infoRow(info, s.cells(p.cells.length), p.w + 'x' + p.h);
    FOLD.scope = 'p'; if (FOLDERS_ON && psel === 'all' && Cfg.listInfo.tags) info.appendChild(foldTags(p.id));
    const pin = iconBtn('pin', p.pinned ? s.unpin : s.pin, async () => { p.pinned = !p.pinned; await Store.savePlan(p); renderPlans(); });
    if (p.pinned) pin.classList.add('on');
    const exp = iconBtn('download', s.bpExport, () => exportDialog(planToData(p), p.name));
    const del = iconBtn('trash', s.del, () => {}); armIcon(del, async () => { await Store.removePlan(p.id); FOLD.scope = 'p'; FOLD.clear(p.id); renderPlans(); });
    const fol = iconBtn('folder', s.foldMove, () => openFolderPick(p.id, 'p'));
    row.draggable = true; row.ondragstart = e => { e.dataTransfer.setData('text/plain', JSON.stringify({ k: 'p', id: p.id })); };
    acts.append(...(FOLDERS_ON ? [pin, fol, exp, del] : [pin, exp, del]));
    row.onclick = () => { E.clip = { cells: p.cells.map(c => ({ ...c })), w: p.w, h: p.h }; E.paste = 'copy'; E.grab = null; $('bpDlg').hidden = true; refreshPalette(); onModeChange(); cv.focus(); };
    const pv = mk('div', 'pv'); row.append(pv, info, acts); box.appendChild(row); queuePreview(pv, async () => planPreview(pv, p)); continue;
  }
  if (list.length > 4 && !q) { const m = mk('button', 'btn small', bpAll ? s.bpLess : s.bpMore(list.length)); m.onclick = () => { bpAll = !bpAll; renderPlans(); }; box.appendChild(m); }
}
function armDelete(btn, fn) {
  let armed = null; const label = btn.textContent;
  btn.onclick = () => {
    if (!armed) { btn.textContent = S().delSure; btn.classList.add('danger'); armed = setTimeout(() => { armed = null; btn.textContent = label; btn.classList.remove('danger'); }, 3000); return; }
    clearTimeout(armed); fn();
  };
}

async function nextWorldName() {
  let n = 0;
  try { for (const m of await Store.list()) { const r = /^(?:Новый мир|New world) (\d+)$/.exec(m.name || ''); if (r) n = Math.max(n, +r[1]); } } catch (e) {}
  return S().newWorldN(n + 1);
}
function newMeta(name, desc) {
  const now = Date.now();
  return { id: Store.newId(), name: name || S().newWorld, desc: desc || '', created: now, modified: now, cells: 0, view: { x: 0.5, y: 0.5, z: 40 } };
}
function markTutSeen() { try { localStorage.setItem('pebble-tut-seen', '1'); } catch (e) { } $('goTutorial').classList.remove('hot'); }
async function createAndOpen(name, world, desc, view) {
  markTutSeen();
  const meta = newMeta(name, desc);
  meta.cells = world.cellCount(); meta.thumb = makeThumb(world);
  await Store.save(meta, world.toData(true));
  openEditor(world, meta, view || meta.view);
}
async function openSaved(id) {
  const rec = await Store.load(id);
  if (!rec) return;
  const w = new World(); w.fromData(rec.data);
  openEditor(w, rec.meta, rec.meta.view);
}
function fmtDate(ts) { try { const d = new Date(ts), t = langInfo().tag; return d.toLocaleDateString(t, { dateStyle: 'medium' }) + ' ' + d.toLocaleTimeString(t, { timeStyle: 'short' }); } catch (e) { return ''; } }
async function duplicateWorld(id) {
  const r = await Store.load(id); if (!r) return;
  const now = Date.now(), m = { ...r.meta, id: Store.newId(), name: (r.meta.name + S().copySuffix).slice(0, 60), created: now, modified: now };
  await Store.save(m, r.data);
}
function worldBounds(w) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of w.chunks.values()) for (let i = 0; i < 1024; i++) if (c.type[i] || c.st[i]) {
    const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5);
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < x0 ? null : { x0, y0, x1, y1 };
}

let previewQueue = Promise.resolve();
function queuePreview(host, job) {
  previewQueue = previewQueue.then(() => new Promise(r => setTimeout(r, 0))).then(() => host.isConnected ? job() : null).catch(() => {});
}

function makeThumb(w) {
  const b = worldBounds(w); if (!b) return '';
  const cw = b.x1 - b.x0 + 1, ch = b.y1 - b.y0 + 1, sc = Math.min(192 / cw, 128 / ch);
  if (sc >= 3) return '';
  const pw = Math.max(1, Math.ceil(cw * sc)), ph = Math.max(1, Math.ceil(ch * sc)), cnt = new Uint16Array(pw * ph), col = new Uint8Array(pw * ph);
  for (const c of w.chunks.values()) for (let i = 0; i < 1024; i++) {
    const t = c.type[i]; if (!t && !c.st[i]) continue;
    const px = Math.min(pw - 1, Math.floor((c.cx * 32 + (i & 31) - b.x0) * sc)), py = Math.min(ph - 1, Math.floor((c.cy * 32 + (i >> 5) - b.y0) * sc)), k = py * pw + px;
    cnt[k]++; if (t || !col[k]) col[k] = t || 255;
  }
  const rgb = [], C = Look.C, per = Math.max(1, 1 / (sc * sc));
  for (let t = 0; t <= 12; t++) rgb[t] = parseHex(C.t[t] || C.stone);
  rgb[255] = parseHex(C.stone);
  const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph;
  const g = cv.getContext('2d'), im = g.createImageData(pw, ph);
  for (let k = 0; k < cnt.length; k++) {
    if (!cnt[k]) continue;
    const q = rgb[col[k]] || rgb[255];
    im.data[k * 4] = q[0]; im.data[k * 4 + 1] = q[1]; im.data[k * 4 + 2] = q[2]; im.data[k * 4 + 3] = Math.round(110 + 145 * Math.min(1, cnt[k] / per));
  }
  g.putImageData(im, 0, 0);
  try { return cv.toDataURL('image/png'); } catch (e) { return ''; }
}
function thumbPreview(host, url) {
  const im = new Image(); im.src = url; im.alt = ''; im.style.cssText = 'width:100%;height:100%;object-fit:contain'; host.appendChild(im);
}
function worldPreview(host, data) {
  const w = new World(); w.fromData(data); const b = worldBounds(w);
  if (b) mountPreview(host, w, b);
}
function iconBtn(name, tip, fn) {
  const b = mk('button', 'ibtn'); b.innerHTML = icon(name); b.setAttribute('aria-label', tip);
  b.onclick = e => { e.stopPropagation(); fn(b, e); }; return b;
}
function armIcon(b, fn) {
  let armed = null, tip = '';
  b.onclick = e => {
    e.stopPropagation();
    if (!armed) { b.classList.add('danger'); b.dataset.tip = S().delSure; armed = setTimeout(() => { armed = null; b.classList.remove('danger'); b.dataset.tip = tip; }, 3000); return; }
    clearTimeout(armed); fn();
  };
}
async function renderLoad() {
  const s = S(), box = $('myWorlds');
  let list = []; try { list = await Store.list(); } catch (e) { list = []; }
  showScreen('scrLoad'); box.innerHTML = '';
  $('importMsg').textContent = '';
  renderFolderBar('w', 'foldBar'); renderSortBar();
  for (const m of list.filter(m => m.trashed)) {
    try { const r = await Store.load(m.id); if (r) { delete r.meta.trashed; await Store.save(r.meta, r.data); } } catch (e) {  }
    delete m.trashed;
  }
  if (FOLDERS_ON && FOLD.sel !== 'all') list = list.filter(m => FOLD.has(m.id, FOLD.sel));
  const q = $('loadSearch').value.trim().toLowerCase(); if (q) list = list.filter(m => (m.name || '').toLowerCase().includes(q));
  sortWorlds(list); box.className = listClass(); box.style.setProperty('--cols', colsNow());
  if (!list.length) box.appendChild(mk('div', 'empty', q ? s.nothingFound : s.noWorlds));
  for (const m of list) {
    const row = mk('div', 'row wcard' + (m.pinned ? ' pinned' : '')), info = mk('div', 'info'), acts = mk('div', 'corner');
    info.append(mk('div', 'nm', m.name));
    if (m.desc && Cfg.listInfo.desc) info.appendChild(mk('div', 'desc', m.desc));
    infoRow(info, s.cells(m.cells || 0), fmtDate(m.modified));
    if (m.kind === 'puzzle') { const t = mk('span', 'ptag'); const i = mk('span', 'ic'); i.innerHTML = icon('puzzle'); t.append(i, s.puzTag); info.appendChild(t); }
    if (FOLDERS_ON && FOLD.sel === 'all' && Cfg.listInfo.tags) info.appendChild(foldTags(m.id));
    const pin = iconBtn('pin', m.pinned ? s.unpin : s.pin, async () => { const r = await Store.load(m.id); if (r) { r.meta.pinned = !m.pinned; await Store.save(r.meta, r.data); } renderLoad(); });
    if (m.pinned) pin.classList.add('on');
    const dup = iconBtn('copy', s.duplicate, async () => { await duplicateWorld(m.id); renderLoad(); });
    const exp = iconBtn('download', s.export, async () => { const r = await Store.load(m.id); if (r) exportDialog(r.data, m.name, m.desc); });
    const del = iconBtn('trash', s.del, () => {}); armIcon(del, async () => { await Store.remove(m.id); FOLD.clear(m.id); renderLoad(); });
    const fol = iconBtn('folder', s.foldMove, () => openFolderPick(m.id, 'w'));
    acts.append(...(FOLDERS_ON ? [pin, fol, dup, exp, del] : [pin, dup, exp, del]));
    row.draggable = true; row.ondragstart = e => { e.dataTransfer.setData('text/plain', JSON.stringify({ k: 'w', id: m.id })); };
    const pv = mk('div', 'pv'); row.append(pv, info, acts);
    row.tabIndex = 0; row.onclick = () => openSaved(m.id); row.onkeydown = e => { if (e.key === 'Enter') openSaved(m.id); };
    box.appendChild(row);
    if (m.thumb) thumbPreview(pv, m.thumb);
    else if ((m.cells || 0) < 3e6) queuePreview(pv, async () => { const r = await Store.load(m.id); if (r) worldPreview(pv, r.data); });
  }
}
async function doImport(text, target) {
  const msg = target === 'plan' ? $('bpMsg') : $('importMsg'), s = S();
  msg.textContent = s.reading;
  await new Promise(r => setTimeout(r, 30));
  try {
    const r = await importWorld(text);
    if (target === 'plan') { await Store.savePlan(planFromData(r.name, r.data)); msg.textContent = s.bpImported; $('bpImportText').value = ''; renderPlans(); }
    else { const w = new World(); w.fromData(r.data); await createAndOpen(r.name || s.newWorld, w, r.desc); }
  } catch (err) { msg.textContent = s.badCode; }
}
const tutProgress = () => { try { return Math.max(0, +localStorage.getItem('pebble-tut') || 0); } catch (e) { return 0; } };
function startTutorial(from) { const i = typeof from === 'number' ? Math.min(from, LESSONS.length - 1) : 0; openEditor(new World(), null, null, { i }); loadLesson(i); }

const PZ = {
  load() { try { return JSON.parse(localStorage.getItem('pebble-puz') || '{}') || {}; } catch (e) { return {}; } },
  save(o) { try { localStorage.setItem('pebble-puz', JSON.stringify(o)); } catch (e) {  } },
};
function pzLockInfo(p, prog) {
  const q = p.needs && PUZZLES.find(z => z.id === p.needs.after);
  return q && !(prog[q.id] && prog[q.id].done) ? S().pzNeedAfter(tr(q)[0]) : null;
}
const PZ_MAP = { w: 230, h: 96, gx: 60, gy: 70, pad: 40, x: 0, y: 0, k: 1 };
function pzLayout(items) {
  const m = PZ_MAP, kids = {}, pos = {}, slot = m.w + m.gx;
  items.forEach(p => { const a = p.needs ? p.needs.after : null; (kids[a] = kids[a] || []).push(p); });
  let leaf = 0;
  const cols = p => {
    const ks = kids[p.id] || [];
    if (!ks.length) return (pos[p.id] = { cx: leaf++ * slot }).cx;
    const cs = ks.map(cols); return (pos[p.id] = { cx: (cs[0] + cs[cs.length - 1]) / 2 }).cx;
  };
  const rows = (p, y) => {
    pos[p.id].y = y;
    const ks = kids[p.id] || []; if (!ks.length) return;
    const spread = Math.max(...ks.map(k => Math.abs(pos[k.id].cx - pos[p.id].cx)));
    pos[p.id].spread = spread;
    ks.forEach(k => rows(k, y + m.h + m.gy + spread));
  };
  (kids[null] || []).forEach(cols); (kids[null] || []).forEach(r => rows(r, 0));
  const x0 = Math.min(...items.map(p => pos[p.id].cx)) - m.w / 2;
  for (const id in pos) { pos[id].x = pos[id].cx - m.w / 2 - x0 + m.pad; pos[id].y += m.pad; }
  return pos;
}
const PZ_UNIT = 30;
function pzMapMove() {
  $('pzMapIn').style.transform = 'translate(' + PZ_MAP.x + 'px,' + PZ_MAP.y + 'px) scale(' + PZ_MAP.k + ')';
  const cv = $('pzBg'), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  if (!W) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'), z = PZ_UNIT * PZ_MAP.k, ox = PZ_MAP.x, oy = PZ_MAP.y;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = Look.C.bg; g.fillRect(0, 0, W, H);
  drawBackground(g, Cfg.bgStyle || 'grid', ox, oy, Math.floor(-ox / z), Math.ceil((W - ox) / z), Math.floor(-oy / z), Math.ceil((H - oy) / z), W, H, z, Cfg.bgChunks);
}
function renderPuzzles() {
  showScreen('scrPuzzles');
  const m = PZ_MAP, inner = $('pzMapIn'), prog = PZ.load(); inner.innerHTML = '';
  const items = PUZZLES.concat([ENDLESS_NODE]), lay = pzLayout(items);
  const W = Math.max(...items.map(p => lay[p.id].x)) + m.w + m.pad, H = Math.max(...items.map(p => lay[p.id].y)) + m.h + m.pad;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'pzlines'); svg.setAttribute('width', W); svg.setAttribute('height', H);
  inner.style.width = W + 'px'; inner.style.height = H + 'px'; inner.appendChild(svg);
  const solved = p => prog[p.id] && prog[p.id].done;
  let firstOpen = null;
  items.forEach(p => {
    const pos = lay[p.id], endless = p === ENDLESS_NODE, par = p.needs && items.find(z => z.id === p.needs.after);
    const lock = endless ? (PUZZLES.every(solved) ? null : S().pzNeedAll) : pzLockInfo(p, prog), done = solved(p);
    if (!lock && !done && !firstOpen) firstOpen = pos;
    if (par) {
      const q = lay[par.id], x1 = q.x + m.w / 2, y1 = q.y + m.h, x2 = pos.x + m.w / 2, y2 = pos.y, ym = y1 + m.gy / 2;
      const ln = document.createElementNS(NS, 'path');
      ln.setAttribute('d', x1 === x2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}V${ym}L${x2} ${ym + Math.abs(x2 - x1)}V${y2}`);
      ln.setAttribute('class', lock ? 'lk' : 'op'); svg.appendChild(ln);
      if (lock) { const l = mk('span', 'pzlock'); l.innerHTML = icon('lock'); l.style.left = x2 + 'px'; l.style.top = (y2 - m.gy / 4) + 'px'; inner.appendChild(l); }
    }
    const b = mk('button', 'pzc'); b.style.left = pos.x + 'px'; b.style.top = pos.y + 'px'; b.style.width = m.w + 'px'; b.style.height = m.h + 'px';
    const idx = PUZZLES.indexOf(p);
    b.append(mk('div', 'num', endless ? S().pzEndlessNum(endlessCount()) : S().pzOf(idx, PUZZLES.length)), mk('div', 'nm', endless ? S().pzEndless : tr(p)[0]));
    if (lock) { b.classList.add('lockd'); b.appendChild(mk('div', 'sub', lock)); }
    else {
      if (done) { b.classList.add('done'); const ok = mk('span', 'ok'); ok.innerHTML = icon('check'); b.appendChild(ok); }
      b.onclick = () => { if (!pzDragged) endless ? openEndless() : openPuzzle(idx); };
    }
    inner.appendChild(b);
  });
  const vp = $('pzMap'), t = firstOpen || lay[PUZZLES[0].id];
  PZ_MAP.x = vp.clientWidth / 2 - (t.x + m.w / 2) * PZ_MAP.k;
  PZ_MAP.y = vp.clientHeight / 2 - (t.y + m.h / 2) * PZ_MAP.k;
  pzMapMove();
  renderUserPuzzles();
}
let pzDragged = false;
function initPzMap() {
  const vp = $('pzMap'), ptr = new Map(); let d = null, pinch = null;
  const zoomAt = (px, py, k) => {
    k = Math.min(2.5, Math.max(0.2, k));
    PZ_MAP.x = px - (px - PZ_MAP.x) * k / PZ_MAP.k; PZ_MAP.y = py - (py - PZ_MAP.y) * k / PZ_MAP.k; PZ_MAP.k = k; pzMapMove();
  };
  const dist = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  vp.addEventListener('pointerdown', e => {
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 2) { pinch = { d: dist(), k: PZ_MAP.k }; d = null; pzDragged = true; }
    else d = { x: e.clientX, y: e.clientY, ox: PZ_MAP.x, oy: PZ_MAP.y };
    if (ptr.size === 1) pzDragged = false;
  });
  window.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return;
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptr.size === 2) {
      const [a, b] = [...ptr.values()], r = vp.getBoundingClientRect();
      zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, pinch.k * dist() / pinch.d); return;
    }
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!pzDragged && Math.hypot(dx, dy) < 5) return;
    pzDragged = true; vp.classList.add('drag'); PZ_MAP.x = d.ox + dx; PZ_MAP.y = d.oy + dy; pzMapMove();
  });
  const up = e => {
    ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; if (!ptr.size) d = null;
    vp.classList.remove('drag'); setTimeout(() => { if (!ptr.size) pzDragged = false; }, 0);
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  vp.addEventListener('wheel', e => {
    e.preventDefault(); const r = vp.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, PZ_MAP.k * Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
  window.addEventListener('resize', () => { if (!$('scrPuzzles').hidden) pzMapMove(); });
}
function puzzleText() {
  const p = E.puzzle.p, i = E.puzzle.i, les = E.puzzle.lesson, tx = les === undefined ? tr(p) : tr(LESSONS[les]);
  $('pzNum').textContent = les !== undefined ? S().tutorialOf(les, LESSONS.length) : p.user ? S().upzOne : S().pzOf(i, PUZZLES.length); $('pzTitle').textContent = tx[0]; richText($('pzText'), tx[1] + (p.solution && les === undefined ? '<div class="note">' + S().pzBest(solutionSize(p)) + '</div>' : ''));
  $('worldTitle').textContent = tx[0];
}
function savePuzzleCells() {
  if (E.puzzle.endless) return;
  const p = E.puzzle.p, all = PZ.load(), o = all[p.id] || {};
  o.cells = puzzleCellsOf(E.world, p, E.puzzle.pst).map(c => [c.x, c.y, c.t, c.d, c.s]); all[p.id] = o; PZ.save(all);
}
function endlessCount() { try { return +localStorage.getItem('pebble-endless') || 0; } catch (e) { return 0; } }
let endlessBusy = false;
async function openEndless() {
  if (endlessBusy) return;
  endlessBusy = true; toast(S().pzGen);
  const seed = (Date.now() % 1e6) + 1;
  const p = await genEndless(seed, () => new Promise(r => setTimeout(r, 0)));
  endlessBusy = false;
  if (!p) { toast(S().errGeneric); return; }
  openPuzzle(-1, p);
  E.puzzle.endless = true; $('pzNum').textContent = S().pzEndlessNum(endlessCount());
}
function openPuzzle(i, up) {
  const p = up || PUZZLES[i], saved = (PZ.load()[p.id] || {}).cells || [];
  const cells = saved.map(c => ({ x: c[0], y: c[1], t: c[2], d: c[3], s: c[4] || 0 })).filter(c => puzzleCanEditP(p, c.x, c.y, c.t));
  const w = puzzleFresh(p, cells, 0);
  openEditor(w, null, { x: p.view[0], y: p.view[1], z: p.view[2] });
  E.puzzle = { p, i: up ? -1 : i, user: !!up, pst: {} }; for (const c of cells) if (c.s) E.puzzle.pst[c.x + ',' + c.y] = c.s; E.tutorial = null; $('lesson').hidden = true; $('puzzle').hidden = false; $('pzList2').hidden = false; $('pzSolve').hidden = true; $('pzPrev').hidden = true; $('pzNext').classList.remove('primary');
  $('pzMsg').textContent = ''; $('pzMsg').className = ''; $('pzNext').hidden = true;
  puzzleText(); refreshPalette(); onModeChange(); pzSolveSync(); need();
}
function pzSolveSync() {
  const on = !!(E.puzzle && E.puzzle.ghost), b = $('pzSolve');
  b.querySelector('.ic').innerHTML = icon(on ? 'eyeoff' : 'eye'); b.querySelector('[data-i]').textContent = on ? S().pzHide : S().pzSolve;
}
function puzzleRebuild() {
  if (!E.puzzle) return;
  const p = E.puzzle.p;
  E.world = puzzleFresh(p, puzzleCellsOf(E.world, p, E.puzzle.pst), 0);
  E.running = false; E.batch = 0; E.snap = null; syncPlay(); savePuzzleCells();
  $('pzMsg').textContent = ''; $('pzMsg').className = ''; need();
}
function puzzleCanEdit(x, y, nt, ns) { return puzzleCanEditP(E.puzzle.p, x, y, nt, ns); }
function puzzleDenied() { if (!puzzleDenied.t || performance.now() - puzzleDenied.t > 1500) { toast(S().pzLocked); puzzleDenied.t = performance.now(); } }
async function saveSolution(p, cells) {
  if (!cells.length || E.puzzle.user) return;
  try {
    const old = (await Store.plans()).find(q => q.id === 'pz-' + p.id); if (old && old.cells.length <= cells.length) return;
    const x0 = Math.min(...cells.map(c => c.x)), y0 = Math.min(...cells.map(c => c.y));
    const plan = { id: 'pz-' + p.id, name: tr(p)[0], w: Math.max(...cells.map(c => c.x)) - x0 + 1, h: Math.max(...cells.map(c => c.y)) - y0 + 1, created: Date.now(), cells: cells.map(c => ({ dx: c.x - x0, dy: c.y - y0, t: c.t, d: c.d, s: 0 })) };
    await Store.savePlan(plan);
  } catch (e) {  }
}
function puzzleCheckNow() {
  const p = E.puzzle.p, cells = puzzleCellsOf(E.world, p, E.puzzle.pst), r = puzzleCheck(p, cells), m = $('pzMsg'), s = S();
  if (r.ok) {
    m.textContent = s.pzSolved(); m.className = 'good';
    if (E.puzzle.lesson !== undefined) { $('pzNext').hidden = E.puzzle.lesson >= LESSONS.length - 1; return; }
    if (E.puzzle.endless) { if (!E.puzzle.counted) { E.puzzle.counted = true; try { localStorage.setItem('pebble-endless', endlessCount() + 1); } catch (e) { } } $('pzNum').textContent = s.pzEndlessNum(endlessCount()); $('pzNext').hidden = false; return; }
    saveSolution(p, cells);
    const all = PZ.load(), o = all[p.id] || {}; o.done = true; o.n = o.n ? Math.min(o.n, cells.length) : cells.length; all[p.id] = o; PZ.save(all);
    { const pr = PZ.load(), nx = E.puzzle.user ? null : PUZZLES.find(q => q.needs && q.needs.after === p.id); $('pzNext').hidden = !nx || !!pzLockInfo(nx, pr); }
  } else { m.className = 'bad'; m.textContent = r.failed === -2 ? s.pzTooMany(p.max) : s.pzFail(r.failed, r.got, r.want); }
}

function showError(msg) {
  let b = $('errbar'); if (!b) { b = mk('div'); b.id = 'errbar'; document.body.appendChild(b); }
  b.textContent = msg; b.hidden = false; clearTimeout(showError.t); showError.t = setTimeout(() => { b.hidden = true; }, 5000);
}
async function boot() {
  for (const c of LANG_CODES) { STR[c] = STR[c] || {}; if (c !== 'en') Object.setPrototypeOf(STR[c], STR.en); }
  Cfg.load();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {  });
  for (const sc of ['w', 'p']) { FOLD.scope = sc; for (const f of FOLD.list()) if (f.id === 'fsol' || /^(решения задач|решения|solutions|puzzle solutions)$/i.test(f.name)) removeFolder(f.id, sc); }
  window.addEventListener('error', () => showError(S().errGeneric));
  window.addEventListener('unhandledrejection', () => showError(S().errGeneric));
  const ok = await Store.init();
  document.documentElement.lang = Cfg.lang; applyTheme(); initEditor(); buildPalRow(); buildBgRow(); applyLang(); hydrateIcons(document); applyView();
  $('storeWarn').hidden = ok;
  document.querySelectorAll('[data-go="menu"]').forEach(b => { b.onclick = () => showScreen('scrMenu'); });
  $('goCreate').onclick = async () => { $('newName').value = await nextWorldName(); $('newDesc').value = ''; showScreen('scrCreate'); $('newName').focus(); $('newName').select(); };
  initLibrary(); $('goLoad').onclick = () => { $('loadSearch').value = ''; renderLoad(); };
  $('loadSearch').oninput = renderLoad; $('bpSearch').oninput = renderPlans; $('exportAll').onclick = exportEverything; $('goTutorial').onclick = () => { markTutSeen(); startTutorial(); }; try { if (!localStorage.getItem('pebble-tut-seen')) $('goTutorial').classList.add('hot'); } catch (e) { }
  window.addEventListener('beforeunload', e => { if ((!Store.persistent || (Cfg.autoSave === 'off' && E.dirtySave)) && E.meta && !E.tutorial) { e.preventDefault(); e.returnValue = ''; } }); if (PUZZLES_ON) { $('goPuzzles').onclick = renderPuzzles; initPzMap(); } else $('goPuzzles').hidden = true;
  $('goSettings').onclick = openSettings; $('goGuide').onclick = openGuide;
  const create = async () => createAndOpen($('newName').value.trim() || await nextWorldName(), new World(), $('newDesc').value.trim());
  $('doCreate').onclick = create;
  $('newName').addEventListener('keydown', e => { if (e.key === 'Enter') create(); });
  $('doImport').onclick = () => { const t = $('importText').value; if (!t.trim()) { $('importMsg').textContent = S().pasteCode; return; } doImport(t, 'world'); };
  $('importFile').onchange = async e => { const f = e.target.files[0]; if (f) await importFile(f); e.target.value = ''; };
  $('bpImportBtn').onclick = () => { const t = $('bpImportText').value; if (t.trim()) doImport(t, 'plan'); };

  $('pzCheck').onclick = puzzleCheckNow;
  $('pzClear').onclick = () => { const p = E.puzzle.p; E.world = puzzleFresh(p, [], 0); E.puzzle.pst = {}; E.undo = []; E.redo = []; E.running = false; E.snap = null; syncPlay(); savePuzzleCells(); $('pzMsg').textContent = ''; need(); };
  $('pzSolve').onclick = () => {
    const q = E.puzzle; if (!q) return;
    if (q.ghost) q.ghost = null;
    else {
      const gw = new World(); for (const b of q.p.solution) placeBlock(gw, b[0], b[1], b[2]);
      q.ghost = [];
      for (const c of gw.chunks.values()) for (let i = 0; i < 1024; i++) if (c.type[i] || c.st[i]) q.ghost.push([c.cx * 32 + (i & 31), c.cy * 32 + (i >> 5), c.type[i], c.dir[i] | (c.disp[i] << 3), stOf(c, i)]);
    }
    pzSolveSync(); need();
  };
  $('pzPrev').onclick = () => loadLesson(E.puzzle.lesson - 1);
  $('pzNext').onclick = () => { if (E.puzzle.lesson !== undefined) loadLesson(E.puzzle.lesson + 1); else if (E.puzzle.endless) openEndless(); else openPuzzle(PUZZLES.indexOf(PUZZLES.find(q => q.needs && q.needs.after === E.puzzle.p.id))); };
  $('pzList2').onclick = () => { E.puzzle = null; $('puzzle').hidden = true; if (E.running) togglePlay(); renderPuzzles(); };

  $('menuResume').onclick = closeTopDialog;
  $('menuName').addEventListener('input', () => { if (E.meta) { E.meta.name = $('menuName').value.trim() || S().newWorld; $('worldTitle').textContent = E.meta.name; E.dirtySave = true; } });
  $('menuDesc').addEventListener('input', () => { if (E.meta) { E.meta.desc = $('menuDesc').value.trim(); E.dirtySave = true; } });
  $('menuExport').onclick = () => { $('menuDlg').hidden = true; exportDialog(E.world.toData(), E.meta.name, E.meta.desc, { x: E.view.x, y: E.view.y, z: E.view.z }); };
  $('foSave').onclick = saveFolderEdit; $('foDel').onclick = deleteFolder; $('foExp').onclick = exportFolder;
  $('menuSettings').onclick = openSettings; $('menuMain').onclick = goMenu;

  document.querySelectorAll('.tab').forEach(t => { t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t));
    document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== t.dataset.tab; });
    drawBgPrev();
  }; });
  $('langOpen').onclick = () => { buildLangList(); openDlg('langDlg'); };
  $('goLang').onclick = $('langOpen').onclick;
  for (const [id, v] of [['thAuto', 'auto'], ['thLight', 'light'], ['thDark', 'dark']]) $(id).onclick = () => { Cfg.theme = v; Cfg.save(); syncSettings(); applyTheme(); buildPalRow(); };
  if (!Cfg.radial) Cfg.radial = radDefaults();
  $('palOpen').onclick = () => openDlg('palDlg');
  document.querySelectorAll('[data-lay]').forEach(s => s.querySelectorAll('.btn').forEach(b => { b.onclick = () => { Cfg[s.dataset.lay] = b.dataset.v; Cfg.save(); applyLayout(); need(); }; }));
  buildPosModels(); buildListSettings(); applyLayout(); cfgIoBind();
  document.addEventListener('click', () => document.querySelectorAll('.dd.open').forEach(d => d.classList.remove('open')));
  $('radBtn').hidden = !RADIAL_ON; $('goLibrary').hidden = !LIBRARY_ON; document.querySelector('.tab[data-tab=rad]').hidden = !RADIAL_ON;
  const noCopy = e => { const t = e.target; if (!t || !t.closest || !t.closest('input, textarea')) e.preventDefault(); };
  for (const n of ['copy', 'cut', 'selectstart', 'dragstart']) document.addEventListener(n, noCopy);
  radBindSettings(); radInit(); segInit(); keysBind(); sliderSpring();
  document.querySelectorAll('#stSeg [data-st]').forEach(b => { b.onclick = () => { Cfg.stoneSize = +b.dataset.st; Cfg.save(); syncSettings(); need(); }; });
  $('btnReport').onclick = copyReport;
  $('aboutVer').textContent = APP_VERSION; loadVersion();
  $('sqZoom').oninput = e => { Cfg.sqZoom = +e.target.value; Cfg.save(); syncSettings(); need(); };
  $('stAlpha').oninput = e => { Cfg.stoneAlpha = +e.target.value / 100; Cfg.save(); syncSettings(); need(); };
  $('asRng').oninput = e => { Cfg.autoSave = AS_STEPS[+e.target.value]; Cfg.save(); syncSettings(); };
  $('nfRng').oninput = e => { Cfg.numFrom = +e.target.value; Cfg.save(); syncSettings(); need(); };
  $('fpsRng').oninput = e => { Cfg.fps = FPS_STEPS[+e.target.value]; Cfg.save(); syncSettings(); };
  $('optTips').onchange = e => { Cfg.hideTips = e.target.checked; Cfg.save(); hideTip(); };
  document.querySelectorAll('[data-an]').forEach(r => { r.oninput = () => { Cfg.anim[r.dataset.an] = +r.value; Cfg.save(); applyAnim(); syncSettings(); }; });
  const RESET_KEYS = {
    gen: ['theme', 'pal', 'custom', 'scale', 'autoSave', 'fps', 'stoneSize', 'stoneAlpha', 'sqZoom', 'mobile'],
    lists: ['cols', 'view', 'listInfo'],
    field: ['bgStyle', 'bgChunks', 'tbPos', 'hudPos', 'hintsPos', 'info', 'minimap', 'ruler', 'hilite', 'numFrom'],
    ctl: ['altMode', 'autoDir', 'dblSkip', 'bgRun', 'corner', 'snow', 'keys', 'hideTips'],
  };
  document.querySelectorAll('[data-reset]').forEach(b => {
    b.onclick = () => {
      for (const k of RESET_KEYS[b.dataset.reset]) Cfg[k] = JSON.parse(JSON.stringify(CFG_DEFAULT[k]));
      Cfg.save(); applyTheme(); buildPalRow(); applyView(); syncSettings(); need();
    };
  });
  $('animReset').onclick = () => { for (const k in Cfg.anim) Cfg.anim[k] = ANIM_ZERO.includes(k) ? 0 : 100; Cfg.save(); applyAnim(); syncSettings(); };
  applyAnim();
  for (const [id, v] of [['mbAuto', 'auto'], ['mbOn', 'on'], ['mbOff', 'off']]) $(id).onclick = () => { Cfg.mobile = v; Cfg.save(); syncSettings(); applyView(); };
  for (const [id, key] of [['cBg', 'bg'], ['cInk', 'ink'], ['cAcc', 'accent']]) $(id).onchange = () => { const h = normHex($(id).value); if (h) { Cfg.custom[key] = h; Cfg.save(); applyTheme(); buildPalRow(); } $(id).value = Cfg.custom[key]; syncSettings(); };
  const stepScale = d => { Cfg.scale = Math.round(Math.max(0.8, Math.min(1.5, Cfg.scale + d)) * 10) / 10; Cfg.save(); applyView(); syncSettings(); };
  $('scaleDown').onclick = () => stepScale(-0.1); $('scaleUp').onclick = () => stepScale(0.1);
  $('optHilite').onchange = () => { Cfg.hilite = $('optHilite').checked; Cfg.save(); need(); };
  document.querySelectorAll('.fold').forEach(b => { b.onclick = () => $(b.dataset.fold).classList.toggle('folded'); });
  document.querySelectorAll('#snowSeg [data-sn]').forEach(b => { b.onclick = () => { Cfg.snow = b.dataset.sn; Cfg.save(); syncSettings(); if (typeof snowSync === 'function') snowSync(); }; });
  $('optDblSkip').onchange = () => { Cfg.dblSkip = $('optDblSkip').checked; Cfg.save(); };
  $('optBgRun').onchange = () => { Cfg.bgRun = $('optBgRun').checked; Cfg.save(); syncSettings(); };
  $('optSq').onchange = () => { Cfg.corner = $('optSq').checked ? 'squircle' : 'round'; Cfg.save(); applyAnim(); };
  $('optAutoDir').onchange = () => { Cfg.autoDir = $('optAutoDir').checked; Cfg.save(); };
  $('optAlt').onchange = () => { Cfg.altMode = $('optAlt').checked; Cfg.save(); };
  $('optMini').onchange = () => { Cfg.minimap = $('optMini').checked; Cfg.save(); applyView(); };
  $('optChunks').onchange = () => { Cfg.bgChunks = $('optChunks').checked; Cfg.save(); drawBgPrev(); need(); };
  $('optRuler').onchange = () => { Cfg.ruler = $('optRuler').checked; Cfg.save(); need(); };

  $('exportDownload').onclick = () => downloadExport(false); $('exportBin').onclick = () => downloadExport(true); $('exportLink').onclick = copyShareLink;
  $('linkOpen').onclick = async () => { if (!linkPending) return; $('linkDlg').hidden = true; const p = linkPending; linkPending = null; if (p.bundle) { await importBundle(p.bundle); return; }
    if (p.puz) { const a = UPZ.load(); a.push(p.puz); UPZ.save(a); toast(S().puzAdded); renderPuzzles(); return; } await createAndOpen(p.name, p.w, p.desc, p.view ? { x: p.view.x, y: p.view.y, z: Math.max(MINZ, Math.min(140, p.view.z)) } : null); };
  window.addEventListener('hashchange', handleHash); handleHash();
  $('fmtCjk').onclick = () => { EXP.latin = false; renderExport(); };
  $('fmtLatin').onclick = () => { EXP.latin = true; renderExport(); };
  $('exportCopy').onclick = () => copyText('exportText');
  $('expSeed').onchange = e => { EXP.seed = e.target.checked; renderExport(); };
  $('expAnchor').onchange = e => { EXP.anchor = e.target.checked; renderExport(); };
  $('expNoDesc').onchange = e => { EXP.noDesc = e.target.checked; renderExport(); };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => { $(b.dataset.close).hidden = true; if (!$('editor').hidden) cv.focus(); }; });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && $('editor').hidden && anyDialog()) closeTopDialog(); });

  let dragN = 0;
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  window.addEventListener('dragenter', e => { if (hasFiles(e)) { dragN++; $('drop').hidden = false; } });
  window.addEventListener('dragleave', e => { if (hasFiles(e) && --dragN <= 0) { dragN = 0; $('drop').hidden = true; } });
  window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); dragN = 0; $('drop').hidden = true; importFile(e.dataTransfer.files[0]); });
  const retheme = () => { if (Cfg.theme === 'auto' || Cfg.pal === 'default') applyTheme(); };
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme); } catch (e) {  }
  showScreen('scrMenu');
  snowInit();
  let seen = true; try { seen = !!localStorage.getItem('pebble-tut-seen') || !!localStorage.getItem('pebble-welcome'); } catch (e) { }
  if (!seen) {
    const done = () => { try { localStorage.setItem('pebble-welcome', '1'); } catch (e) { } $('welcomeDlg').hidden = true; };
    $('welcomeYes').onclick = () => { done(); markTutSeen(); startTutorial(); };
    $('welcomeNo').onclick = done;
    $('welcomeDlg').querySelector('.card').addEventListener('click', e => e.stopPropagation());
    setTimeout(() => openDlg('welcomeDlg'), 400);
  }
}
boot();
