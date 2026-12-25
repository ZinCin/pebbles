'use strict';

const RAD_ACTIONS = [
  { id: 'Digit1', t: 1, ru: 'Проводник', en: 'Wire' }, { id: 'Digit2', t: 5, ru: 'Двойной проводник', en: 'Double wire' }, { id: 'Digit3', t: 3, ru: 'Компаратор', en: 'Comparator' },
  { id: 'Digit4', t: 4, ru: 'Дубликатор', en: 'Duplicator' }, { id: 'Digit5', t: 8, ru: 'Кнопка', en: 'Button' }, { id: 'Digit6', t: 10, ru: 'Переключатель', en: 'Switch' },
  { id: 'Digit7', t: 12, ru: 'Делитель', en: 'Divider' }, { id: 'Digit8', t: 9, ru: 'Рандомайзер', en: 'Randomizer' }, { id: 'Digit9', t: 2, ru: 'Уничтожающая', en: 'Destroyer' },
  { id: 'Digit0', t: 6, ru: 'Источник', en: 'Source' }, { id: 'KeyI', ic: 'disp', ru: 'Дисплей', en: 'Display' },
  { id: 'KeyC', ic: 'pebbles', ru: 'Камни', en: 'Pebbles' }, { id: 'KeyT', ic: 'tt', ru: 'Символ', en: 'Symbol' },
  { id: 'KeyR', ic: 'eraser', ru: 'Ластик', en: 'Eraser' }, { id: 'KeyQ', ic: 'pipette', ru: 'Пипетка', en: 'Eyedropper' },
  { id: 'Space', ic: 'play', ru: 'Старт / пауза', en: 'Run / pause' }, { id: 'Period', ic: 'step', ru: 'Один такт', en: 'One tick' }, { id: 'Comma', ic: 'undo', ru: 'Такт назад', en: 'Tick back' },
  { id: 'KeyZ', ic: 'undo', ru: 'Отменить', en: 'Undo' }, { id: 'KeyY', ic: 'redo', ru: 'Вернуть', en: 'Redo' },
  { id: 'KeyV', ic: 'copy', ru: 'Вставить', en: 'Paste' }, { id: 'KeyX', ic: 'cut', ru: 'Вырезать', en: 'Cut' }, { id: 'KeyF', ic: 'mirror', ru: 'Отразить', en: 'Mirror' },
  { id: 'KeyM', ic: 'pebbles', ru: 'Число камней', en: 'Pebble count' }, { id: 'KeyN', ic: 'fast', ru: 'N тактов', en: 'N ticks' }, { id: 'KeyG', ic: 'gauge', ru: 'Произвольная скорость', en: 'Custom speed' },
  { id: 'KeyB', ic: 'bookmark', ru: 'Схемы', en: 'Blueprints' },
  { id: 'Home', ic: 'home', ru: 'К началу', en: 'Home' }, { id: 'Backquote', ic: 'x', ru: 'Снять выбор', en: 'Deselect' },
  { id: 'Tab', ic: 'menu', ru: 'Меню мира', en: 'World menu' }, { id: 'F1', ic: 'book', ru: 'Гайд', en: 'Guide' },
  { id: 'sub', ic: 'menu', ru: 'Вложенное меню', en: 'Submenu', special: true },
];
const RAD_BY = Object.fromEntries(RAD_ACTIONS.map(a => [a.id, a]));
const RAD_COLORS = ['#ef6a5e', '#f2a93c', '#e6c24a', '#4fc77d', '#3fd0b8', '#4fb0e8', '#6a8cff', '#9b8cff', '#c785e8', '#f06bbd', '#8a8f98', '#ffffff'];
const radDefName = a => RAD_BY[a] ? tr(RAD_BY[a]) : '';
const sl = (a, extra) => Object.assign({ a, name: radDefName(a), w: 1, icon: '', color: '' }, extra || {});
function radDefaults() {
  return { v: 2, key: 'KeyH', size: 1, dead: 14, slices: ['Digit1', 'Digit3', 'Digit4', 'Digit7', 'Space', 'Period', 'KeyR', 'KeyV'].map(a => sl(a)) };
}
function radCleanList(arr, depth, mig) {
  const out = [];
  if (!Array.isArray(arr)) return out;
  for (const s of arr.slice(0, 16)) {
    if (!s || typeof s.a !== 'string' || !(RAD_BY[s.a] || s.a.startsWith('plan:'))) continue;
    const o = sl(s.a, { name: String(mig ? (s.hide ? '' : s.name || radDefName(s.a)) : s.name || '').slice(0, 18), w: Number.isInteger(s.w) && s.w >= 1 && s.w <= 8 ? s.w : 1, icon: ICONS[s.icon] ? s.icon : '', color: /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '' });
    if (s.a === 'sub') { if (depth >= 2) continue; o.sub = radCleanList(s.sub, depth + 1, mig); if (o.sub.length < 2) o.sub = [sl('Digit1'), sl('Digit3'), sl('Digit4')]; }
    out.push(o);
  }
  return out;
}
function radClean(o) {
  const d = radDefaults(); if (!o || typeof o !== 'object') return d;
  const num = (v, lo, hi, def) => typeof v === 'number' && v >= lo && v <= hi ? v : def;
  const out = { v: 2, key: typeof o.key === 'string' && /^[A-Za-z0-9]{2,20}$/.test(o.key) ? o.key : d.key, size: num(o.size, 0.6, 1.6, 1), dead: num(o.dead, 4, 50, 14), slices: radCleanList(o.slices, 0, o.v !== 2) };
  if (out.slices.length < 2) out.slices = d.slices; return out;
}
const RAD = { open: false, px: 0, py: 0, ox: 0, oy: 0, cx: 0, cy: 0, hot: -1, plans: [], cache: new Map(), stack: [], list: null, slices: [], t0: 0, shown: false };
const RAD_CFG = () => Cfg.radial;
const radDur = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a-wheel')) || 0;
const radActLabel = a => a.startsWith('plan:') ? ((RAD.plans.find(p => 'plan:' + p.id === a) || {}).name || '?') : tr(RAD_BY[a]);
const radLabel = s => { const a = RAD_BY[s.a]; return a && (s.name === a.ru || s.name === a.en) ? tr(a) : s.name; };
function radKeyName(code) {
  if (code === 'Mouse3') return S().mouseBack;
  if (code === 'Mouse4') return S().mouseFwd;
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace('Backquote', '~').replace('Slash', '/').replace('Space', 'Space');
}
function radIconImg(t) {
  const key = t + ':'; if (RAD.cache.has(key)) return RAD.cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  drawIcon(g, t, t === 10 ? 1 : 0, 0, 0, 48, 2); const u = c.toDataURL(); RAD.cache.set(key, u); return u;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(n, at, p) { const e = document.createElementNS(SVGNS, n); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; }
const ease = k => 1 - Math.pow(1 - k, 3);
function radTick(dur, fn, done) {
  if (!dur) { fn(1); if (done) done(); return; }
  const t0 = performance.now();
  const f = t => { const k = Math.min(1, (t - t0) / dur); fn(k); if (k < 1) requestAnimationFrame(f); else if (done) done(); };
  requestAnimationFrame(f);
}

function radSpans(list) {
  const total = list.reduce((t, s) => t + (s.w || 1), 0), unit = 2 * Math.PI / total, off = -(list[0].w || 1) * unit / 2, out = []; let c = 0;
  for (const s of list) { const w = s.w || 1; out.push([off + c * unit, off + (c + w) * unit]); c += w; }
  return out;
}
function radIndexAt(list, dx, dy) {
  const sp = radSpans(list); let a = Math.atan2(dy, dx) + Math.PI / 2; const lo = sp[0][0];
  a = ((a - lo) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) + lo;
  for (let i = 0; i < sp.length; i++) if (a >= sp[i][0] && a < sp[i][1]) return i;
  return sp.length - 1;
}
function radDraw(svg, list, R, o) {
  o = o || {}; const r0 = R * 0.3, spans = radSpans(list), gap = Math.max(3, R * 0.035), sw = Math.max(6, R * 0.07), h = (gap + sw) / 2, ri = r0 + sw / 2, ro = R - sw / 2, out = [];
  const fs = R * 0.07, P = (r, a, sg) => { const t = Math.sqrt(r * r - h * h), nx = -Math.sin(a), ny = Math.cos(a); return (t * Math.cos(a) + sg * h * nx).toFixed(2) + ' ' + (t * Math.sin(a) + sg * h * ny).toFixed(2); };
  list.forEach((s, i) => {
    const step = spans[i][1] - spans[i][0], ac = -Math.PI / 2 + (spans[i][0] + spans[i][1]) / 2, a0 = ac - step / 2, a1 = ac + step / 2;
    const g = svgEl('g', { class: 'rs' + (o.sel === i ? ' sel' : '') }, svg);
    const path = svgEl('path', { d: `M ${P(ri, a0, 1)} L ${P(ro, a0, 1)} A ${ro} ${ro} 0 0 1 ${P(ro, a1, -1)} L ${P(ri, a1, -1)} A ${ri} ${ri} 0 0 0 ${P(ri, a0, 1)} Z`, class: 'rp', 'stroke-width': sw }, g);
    if (s.color) path.style.setProperty('--sc', s.color);
    const mr = (r0 + R) / 2, ix = Math.cos(ac) * mr, iy = Math.sin(ac) * mr, act = s.a.startsWith('plan:') ? { ic: 'bookmark' } : RAD_BY[s.a], isz = R * 0.22, arcw = (step * mr - gap) * 0.9;
    let txt = radLabel(s) || '', lab = false;
    if (txt) { const maxc = Math.floor(arcw / (fs * 0.56)); if (maxc >= 3) { if (txt.length > maxc) txt = txt.slice(0, maxc - 1) + '...'; lab = true; } }
    const bh = lab ? isz + fs * 1.4 : isz, top = iy - bh / 2;
    if (s.icon || act.ic) {
      const ic = svgEl('svg', { x: ix - isz / 2, y: top, width: isz, height: isz, viewBox: '0 0 16 16', fill: 'none', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'ri' }, g);
      ic.innerHTML = ICONS[s.icon || act.ic]; if (s.color) ic.style.stroke = s.color;
    } else svgEl('image', { href: radIconImg(act.t), x: ix - isz / 2, y: top, width: isz, height: isz }, g);
    if (lab) { const tx = svgEl('text', { x: ix, y: top + bh - fs * 0.2, 'text-anchor': 'middle', class: 'rt' }, g); tx.style.fontSize = fs.toFixed(1) + 'px'; tx.textContent = txt; }
    if (s.a === 'sub') { const d = svgEl('path', { d: `M ${(Math.cos(ac) * (R - R * 0.06)).toFixed(1)} ${(Math.sin(ac) * (R - R * 0.06)).toFixed(1)} l ${(Math.cos(ac) * 5).toFixed(1)} ${(Math.sin(ac) * 5).toFixed(1)}`, class: 'rsubm' }, g); d.style.stroke = s.color || ''; }
    out.push({ g, a0, a1, ac, ax: Math.cos(ac) * r0, ay: Math.sin(ac) * r0 });
  });
  return { slices: out, r0 };
}
function radSvg(box, R) {
  const svg = svgEl('svg', { width: 2 * R + 4, height: 2 * R + 4, viewBox: `${-R - 2} ${-R - 2} ${2 * R + 4} ${2 * R + 4}` }, box); return svg;
}
function radBuild(list, cx, cy) {
  const box = $('rad'), R = 150 * RAD_CFG().size; box.innerHTML = ''; box.style.opacity = 1;
  const m = R + 8; RAD.cx = Math.max(m, Math.min(innerWidth - m, cx)); RAD.cy = Math.max(m, Math.min(innerHeight - m, cy));
  const svg = radSvg(box, R); svg.style.left = (RAD.cx - R - 2) + 'px'; svg.style.top = (RAD.cy - R - 2) + 'px'; RAD.svg = svg;
  const d = radDraw(svg, list, R); RAD.slices = d.slices; RAD.R = R; RAD.r0 = d.r0; RAD.list = list; RAD.hot = -1;
  const mid = svgEl('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'rc' }, svg); mid.style.fontSize = Math.round(R * 0.075) + 'px'; RAD.mid = mid;
  const dur = radDur(), stag = dur * 0.18;
  d.slices.forEach(s => { s.g.style.opacity = 0; });
  const t0 = performance.now(); const tick = t => {
    let alive = false;
    d.slices.forEach((s, i) => { const k = Math.max(0, Math.min(1, (t - t0 - i * stag) / Math.max(dur, 1))), e = ease(k), sc = 0.6 + 0.4 * e; if (k < 1) alive = true;
      s.g.setAttribute('transform', `translate(${s.ax} ${s.ay}) scale(${sc}) translate(${-s.ax} ${-s.ay})`); s.g.style.opacity = e; });
    if (alive && RAD.svg === svg) requestAnimationFrame(tick);
  };
  if (dur > 0) requestAnimationFrame(tick); else d.slices.forEach(s => { s.g.style.opacity = 1; s.g.removeAttribute('transform'); });
}
function radOpen() {
  if (!RADIAL_ON) return;
  RAD.stack = []; RAD.ox = RAD.px; RAD.oy = RAD.py; RAD.open = true; RAD.t0 = performance.now(); RAD.shown = false;
  radBuild(RAD_CFG().slices, RAD.px, RAD.py); const box = $('rad'); box.hidden = false;
  box.style.visibility = 'visible';
  document.body.classList.add('radopen');
}
function radHotAt(dx, dy) {
  if (Math.hypot(dx, dy) < RAD_CFG().dead) return -1;
  return radIndexAt(RAD.list, dx, dy);
}
function radMove(x, y) {
  RAD.px = x; RAD.py = y; if (!RAD.open) return;
  const dx = x - RAD.ox, dy = y - RAD.oy, h = radHotAt(dx, dy);
  if (h >= 0 && RAD.list[h].a === 'sub' && Math.hypot(dx, dy) > RAD.R * 0.95) { RAD.stack.push(RAD.list); RAD.ox = x; RAD.oy = y; radBuild(RAD.list[h].sub, x, y); return; }
  if (h === RAD.hot) return;
  if (RAD.hot >= 0) RAD.slices[RAD.hot].g.classList.remove('hot');
  RAD.hot = h; if (h >= 0) RAD.slices[h].g.classList.add('hot');
  RAD.mid.textContent = h >= 0 ? radLabel(RAD.list[h]) : '';
}
function radClose(run) {
  if (!RAD.open) return;
  const dx = RAD.px - RAD.ox, dy = RAD.py - RAD.oy, h = radHotAt(dx, dy), s = h >= 0 ? RAD.list[h] : null; RAD.open = false;
  const box = $('rad'), svg = RAD.svg; document.body.classList.remove('radopen');
  radTick(box.style.visibility === 'hidden' ? 0 : radDur() * 0.7, k => { box.style.opacity = 1 - ease(k); svg.style.transform = `scale(${1 - 0.08 * ease(k)})`; }, () => { if (!RAD.open) { box.hidden = true; svg.style.transform = ''; } });
  if (run && s && s.a !== 'sub') radRun(s.a);
}
function radRun(a) {
  if (a.startsWith('plan:')) { const p = RAD.plans.find(q => 'plan:' + q.id === a); if (p) { E.clip = { cells: p.cells.map(c => ({ ...c })), w: p.w, h: p.h }; E.sel = null; E.tool = 'none'; E.paste = 'copy'; E.grab = null; refreshPalette(); onModeChange(); need(); } return; }
  const ctrl = a === 'KeyV' || a === 'KeyX';
  if (a === 'KeyV') { doPaste(); return; } if (a === 'KeyX') { doCut(); return; }
  if (a === 'Space') { togglePlay(); return; }
  if (a === 'F1') { openGuide(); return; }
  onKeyDown({ key: a === 'Slash' ? '/' : a.replace(/^Key/, '').toLowerCase(), code: a, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false, target: document.body, preventDefault() {} });
}
async function radLoadPlans() { try { RAD.plans = await Store.plans(); } catch (e) { RAD.plans = []; } }
function radIsKey(e) { return e.code === RAD_CFG().key; }
function radKeyDown(e) {
  if (!RADIAL_ON) return false;
  if (!radIsKey(e)) return false;
  if (inField(e) || anyDialog() || !$('numBox').hidden || $('editor').hidden || (E.tool === 'text' && E.textCur)) return false;
  e.preventDefault(); if (!e.repeat && !RAD.open) radOpen(); return true;
}
function radKeyUp(e) { if (RAD.open && radIsKey(e)) radClose(true); }
function radInit() {
  window.addEventListener('pointermove', e => radMove(e.clientX, e.clientY), true);
  window.addEventListener('pointerdown', e => {
    RAD.px = e.clientX; RAD.py = e.clientY;
    if (e.button >= 3 && RAD_CFG().key === 'Mouse' + e.button && !anyDialog() && !$('editor').hidden) { e.preventDefault(); if (!RAD.open) radOpen(); }
  }, true);
  window.addEventListener('pointerup', e => { if (e.button >= 3 && RAD.open && RAD_CFG().key === 'Mouse' + e.button) radClose(true); }, true);
  const rb = $('radBtn');
  rb.addEventListener('pointerdown', e => { e.preventDefault(); const r = rb.getBoundingClientRect(); RAD.px = r.left + r.width / 2; RAD.py = r.top + r.height / 2; if (!RAD.open) { radOpen(); radMove(e.clientX, e.clientY); } });
  window.addEventListener('pointerup', () => { if (RAD.open && !RAD_CFG().key.startsWith('Mouse')) { if (RAD.fromBtn) { RAD.fromBtn = false; radClose(true); } } }, true);
  rb.addEventListener('pointerdown', () => { RAD.fromBtn = true; });
  window.addEventListener('blur', () => radClose(false));
  window.addEventListener('contextmenu', e => { if (RAD.open) e.preventDefault(); });
  radLoadPlans();
}

const RADUI = { path: [], sel: 0, drag: null };
function radList() { let l = Cfg.radial.slices; for (const i of RADUI.path) l = l[i].sub; return l; }
function radSave(anim) { Cfg.save(); radRenderSettings(anim); }
function radPopup(anchor, build) {
  const old = $('radPop'); if (old) old.remove();
  const p = document.createElement('div'); p.id = 'radPop'; document.body.appendChild(p);
  const close = () => { p.classList.add('out'); setTimeout(() => p.remove(), parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a-menu')) || 0); window.removeEventListener('pointerdown', out, true); };
  const out = e => { if (!p.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) close(); };
  build(p, close);
  const r = anchor.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight;
  p.style.setProperty('--to', Math.round(r.width / 2) + 'px ' + (r.bottom + 6 + ph > innerHeight - 8 ? ph + 'px' : '-6px'));
  p.style.left = Math.max(8, Math.min(innerWidth - pw - 8, r.left)) + 'px';
  p.style.top = (r.bottom + 6 + ph > innerHeight - 8 ? Math.max(8, r.top - ph - 6) : r.bottom + 6) + 'px';
  setTimeout(() => window.addEventListener('pointerdown', out, true), 0);
}
function radActIcon(a, size) {
  const act = a.startsWith('plan:') ? { ic: 'bookmark' } : RAD_BY[a];
  if (act.ic) return `<span class="ic">${icon(act.ic)}</span>`;
  return `<img src="${radIconImg(act.t)}" width="${size || 18}" height="${size || 18}" alt="">`;
}
function radPickAction(anchor, cur, onpick) {
  radPopup(anchor, (p, close) => {
    const T = S();
    p.className = 'radpop list';
    const grp = (label, items) => { if (!items.length) return; const h = document.createElement('div'); h.className = 'gh'; h.textContent = label; p.appendChild(h);
      items.forEach(([v, t]) => { const b = document.createElement('button'); b.className = 'it' + (v === cur ? ' on' : ''); b.innerHTML = radActIcon(v) + '<span></span>'; b.lastChild.textContent = t; b.onclick = () => { close(); onpick(v); }; p.appendChild(b); }); };
    grp(T.radGCells, RAD_ACTIONS.filter(a => a.t).map(a => [a.id, tr(a)]));
    grp(T.radGTools, RAD_ACTIONS.filter(a => !a.t).map(a => [a.id, tr(a)]));
    grp(T.radGPlans, RAD.plans.map(q => ['plan:' + q.id, q.name]));
  });
}
function radPickIcon(anchor, cur, onpick) {
  radPopup(anchor, (p, close) => {
    p.className = 'radpop grid';
    const mk = (k, label) => { const b = document.createElement('button'); b.className = 'it' + (cur === k ? ' on' : ''); if (k) b.innerHTML = icon(k); else b.textContent = label; b.setAttribute('aria-label', k || label); b.onclick = () => { close(); onpick(k); }; p.appendChild(b); };
    mk('', S().radIconDef); Object.keys(ICONS).forEach(k => mk(k));
  });
}
function radPickColor(anchor, cur, onpick) {
  radPopup(anchor, (p, close) => {
    p.className = 'radpop colors';
    const T = S();
    const none = document.createElement('button'); none.className = 'it none' + (!cur ? ' on' : ''); none.textContent = T.radNoColor; none.onclick = () => { close(); onpick(''); }; p.appendChild(none);
    RAD_COLORS.forEach(c => { const b = document.createElement('button'); b.className = 'it sw' + (cur === c ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { close(); onpick(c); }; p.appendChild(b); });
    const row = document.createElement('div'); row.className = 'it custom'; const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 7; inp.placeholder = '#6a8cff'; inp.value = cur || ''; inp.setAttribute('aria-label', T.radColorCustom);
    const ok = () => { const v = inp.value.trim().replace(/^([0-9a-f]{6})$/i, '#$1'); if (/^#[0-9a-f]{6}$/i.test(v)) { close(); onpick(v.toLowerCase()); } };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok(); }; inp.onchange = ok; row.appendChild(inp); p.appendChild(row);
  });
}
function radRenderSettings(anim, prevOrder) {
  const c = Cfg.radial, T = S(); if (!$('radPrev')) return;
  $('radSizeR').value = Math.round(c.size * 100); $('radSizeV').textContent = Math.round(c.size * 100) + '%';
  $('radDeadR').value = c.dead; $('radDeadV').textContent = c.dead + ' px';
  const list = radList(); if (RADUI.sel >= list.length) RADUI.sel = list.length - 1; if (RADUI.sel < 0) RADUI.sel = 0;
  const box = $('radPrev'); box.innerHTML = ''; const R = 100 * c.size, svg = radSvg(box, R);
  const d = radDraw(svg, list, R, { sel: RADUI.sel }); RADUI.geo = d; RADUI.svg = svg;
  d.slices.forEach((s, i) => { s.g.style.cursor = 'grab'; s.g.dataset.i = i; });
  const crumb = svgEl('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'rc' }, svg); crumb.style.fontSize = '11px'; crumb.textContent = RADUI.path.length ? '< ' + T.radBack : '';
  const mid = svgEl('circle', { r: R * 0.3 - 4, fill: 'transparent', style: RADUI.path.length ? 'cursor:pointer' : '' }, svg); mid.onclick = () => { if (RADUI.path.length) { RADUI.sel = RADUI.path.pop(); radRenderSettings(); } };
  svg.insertBefore(mid, crumb);
  if (anim && prevOrder) {
    const stepDeg = 360 / list.reduce((t, s) => t + (s.w || 1), 0), dur = radDur() || 0;
    radTick(dur ? Math.max(dur, 120) : 0, k => { const e = ease(k); d.slices.forEach((s, j) => { const from = prevOrder[j]; s.g.setAttribute('transform', `rotate(${((from - j) * stepDeg * (1 - e)).toFixed(2)})`); }); }, () => d.slices.forEach(s => s.g.removeAttribute('transform')));
  }
  radRenderEditor();
}
function radRenderEditor() {
  const T = S(), box = $('radEd'), list = radList(), s = list[RADUI.sel]; box.innerHTML = ''; if (!s) return;
  const row = (label, el) => { const r = document.createElement('div'); r.className = 'redrow'; const l = document.createElement('span'); l.textContent = label; r.append(l, el); box.appendChild(r); return r; };
  const act = document.createElement('button'); act.className = 'btn small pickb'; act.innerHTML = radActIcon(s.a, 16) + '<span></span>'; act.lastChild.textContent = radActLabel(s.a);
  act.onclick = () => radPickAction(act, s.a, v => { s.a = v; if (v === 'sub' && !s.sub) s.sub = [sl('Digit1'), sl('Digit3'), sl('Digit4')]; radSave(); });
  row(T.radAction, act);
  const nm = document.createElement('input'); nm.type = 'text'; nm.maxLength = 18; nm.value = radLabel(s); nm.setAttribute('aria-label', T.radName);
  nm.oninput = () => { s.name = nm.value; Cfg.save(); radDrawPreviewOnly(); }; row(T.radName, nm);
  const spanSeg = document.createElement('span'); spanSeg.className = 'seg';
  const stp = (ic, d) => { const b = document.createElement('button'); b.className = 'btn small icon'; b.innerHTML = '<span class="ic">' + icon(ic) + '</span>'; b.disabled = d < 0 ? (s.w || 1) <= 1 : (s.w || 1) >= 8; b.onclick = () => { s.w = (s.w || 1) + d; radSave(); }; return b; };
  const sv = document.createElement('span'); sv.className = 'stepv'; sv.textContent = s.w || 1;
  spanSeg.append(stp('minus', -1), sv, stp('plus', 1));
  row(T.radSpan, spanSeg);
  const ib = document.createElement('button'); ib.className = 'btn small pickb'; const ia = s.a.startsWith('plan:') ? { ic: 'bookmark' } : RAD_BY[s.a], ik = s.icon || ia.ic;
  ib.innerHTML = ik ? icon(ik) : `<img src="${radIconImg(ia.t)}" width="16" height="16" alt="">`; ib.onclick = () => radPickIcon(ib, s.icon, v => { s.icon = v; radSave(); }); row(T.radIcon, ib);
  const cb = document.createElement('button'); cb.className = 'btn small pickb'; cb.innerHTML = `<i class="cdot2" style="background:${s.color || 'var(--muted)'}"></i>`; cb.onclick = () => radPickColor(cb, s.color, v => { s.color = v; radSave(); }); row(T.radColor, cb);
  const bar = document.createElement('div'); bar.className = 'redbar';
  if (s.a === 'sub') { const b = document.createElement('button'); b.className = 'btn small'; b.innerHTML = '<span class="ic">' + icon('next') + '</span><span></span>'; b.lastChild.textContent = T.radEnter; b.onclick = () => { RADUI.path.push(RADUI.sel); RADUI.sel = 0; radSave(); }; bar.appendChild(b); }
  const add = document.createElement('button'); add.className = 'btn small'; add.innerHTML = '<span class="ic">' + icon('plus') + '</span><span></span>'; add.lastChild.textContent = T.radAdd; add.disabled = list.length >= 16;
  add.onclick = () => { list.push(sl('Digit1')); RADUI.sel = list.length - 1; radSave(); }; bar.appendChild(add);
  const del = document.createElement('button'); del.className = 'btn small danger'; del.innerHTML = '<span class="ic">' + icon('trash') + '</span><span></span>'; del.lastChild.textContent = T.radDel; del.disabled = list.length <= 2;
  del.onclick = () => { list.splice(RADUI.sel, 1); RADUI.sel = Math.max(0, RADUI.sel - 1); radSave(); }; bar.appendChild(del);
  box.appendChild(bar);
}
function radDrawPreviewOnly() { const keep = RADUI.sel; radRenderSettings(); RADUI.sel = keep; }
function radBindSettings() {
  const c = () => Cfg.radial;
  $('radSizeR').oninput = e => { c().size = +e.target.value / 100; radSave(); };
  $('radDeadR').oninput = e => { c().dead = +e.target.value; radSave(); };
  $('radReset').onclick = () => { Cfg.radial = radDefaults(); RADUI.path = []; RADUI.sel = 0; radSave(); };
  const prev = $('radPrev'); let dg = null;
  prev.addEventListener('pointerdown', e => {
    const g = e.target.closest('.rs'); if (!g) return; const i = +g.dataset.i; if (RADUI.sel !== i) { RADUI.sel = i; radRenderSettings(); }
    dg = { i, x: e.clientX, y: e.clientY, on: false, to: i }; prev.setPointerCapture(e.pointerId);
  });
  prev.addEventListener('pointermove', e => {
    if (!dg) return; if (!dg.on && Math.hypot(e.clientX - dg.x, e.clientY - dg.y) < 8) return; dg.on = true;
    const r = prev.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 12) return;
    dg.to = radIndexAt(radList(), dx, dy);
    prev.querySelectorAll('.rs').forEach((g, k) => g.classList.toggle('drop', k === dg.to && k !== dg.i));
  });
  prev.addEventListener('pointerup', () => {
    if (!dg) return; const d = dg; dg = null; prev.querySelectorAll('.rs').forEach(g => g.classList.remove('drop'));
    if (!d.on || d.to === d.i) return;
    const list = radList(), n = list.length, order = list.map((_, k) => k), [mv] = order.splice(d.i, 1); order.splice(d.to, 0, mv);
    const item = list.splice(d.i, 1)[0]; list.splice(d.to, 0, item); RADUI.sel = d.to; Cfg.save(); radRenderSettings(true, order);
  });
}
function radOnSettingsOpen() { RADUI.path = []; RADUI.sel = 0; radLoadPlans().then(() => radRenderSettings()); radRenderSettings(); }
