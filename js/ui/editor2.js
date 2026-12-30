'use strict';

const $ = id => document.getElementById(id);
let cv, cx2, drag = null, pinch = null;
const ptrs = new Map();

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 1900);
}

function showTip(el, title, body, key) {
  if (Cfg.hideTips) return;
  const tip = $('tip');
  tip.innerHTML = '';
  const h = document.createElement('div'); h.className = 'tt'; h.textContent = remapTitle(title);
  key = key ? remapKeys(key) : '';
  if (key) { const k = document.createElement('kbd'); k.textContent = key; h.append(' ', k); }
  tip.appendChild(h);
  if (body) { const p = document.createElement('div'); p.textContent = body; tip.appendChild(p); }
  tip.hidden = false;
  const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
  let left = r.right + 8, top = r.top;
  if (el.closest('#topbar')) { left = Math.max(8, Math.min(innerWidth - t.width - 8, r.left)); top = r.bottom + 8; } else if (r.width > r.height * 1.6 || left + t.width > innerWidth - 8) {
    left = Math.max(8, Math.min(innerWidth - t.width - 8, r.left));
    top = r.top - t.height - 8; if (top < 8) top = r.bottom + 8;
  }
  tip.style.left = left + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - t.height - 8, top)) + 'px';
}
function hideTip() { $('tip').hidden = true; }
function bindTips() {
  document.addEventListener('pointerover', e => {
    const el = e.target.closest && e.target.closest('[data-tip],[data-tool]');
    if (!el) return;
    if (el.dataset.tool) {
      const it = toolByKey(el.dataset.tool), s = S();
      if (it.t) showTip(el, s.cell[it.t][0], s.cell[it.t][1], it.k);
      else if (it.t === 0) showTip(el, s.tools[0], s.toolBrief[0], it.k);
      else showTip(el, s.tools[it.tool], s.toolBrief[it.tool], it.k);
    } else if (el.dataset.tip) showTip(el, el.dataset.tip, '', '');
  });
  document.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('[data-tip],[data-tool]')) hideTip(); });
  document.addEventListener('pointerdown', hideTip);
}

function buildPalette() {
  const box = $('palette'); box.innerHTML = '';
  const mk = it => {
    const b = document.createElement('button');
    b.className = 'tool'; b.dataset.tool = it.k; b.setAttribute('aria-label', it.k);
    b.innerHTML = '<canvas width="80" height="80"></canvas><span class="key">' + it.k + '</span>';
    b.addEventListener('click', () => pickTool(it));
    return b;
  };
  CELL_TOOLS.forEach(it => box.appendChild(mk(it)));
  const sep = document.createElement('div'); sep.className = 'psep'; box.appendChild(sep);
  MISC_TOOLS.forEach(it => box.appendChild(mk(it)));
  refreshPalette();
}
function refreshPalette() {
  const dpr = 2, z = 40;
  for (const b of $('palette').querySelectorAll('.tool')) {
    const it = toolByKey(b.dataset.tool);
    const on = it.tool ? E.tool === it.tool : (E.tool === 'brush' && E.brush.t === it.t);
    b.classList.toggle('on', on && !E.paste); b.lastChild.textContent = remapKeys(it.k);
    b.classList.toggle('dis', !!(E.puzzle && (it.tool === 'stone' || (it.t && E.puzzle.p.allow && !E.puzzle.p.allow.includes(it.t)))));
    const c = b.firstChild.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 80, 80); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (it.tool === 'stone') {
      c.fillStyle = Look.C.stone; c.beginPath();
      [[13, 25], [27, 25], [20, 13]].forEach(p => { c.moveTo(p[0] + 5.5, p[1]); c.arc(p[0], p[1], 5.5, 0, 6.3); }); c.fill();
    } else if (it.tool === 'disp') {
      [[9, 9, 1], [21, 9, 4], [9, 21, 7], [21, 21, 3]].forEach(q => { c.fillStyle = dispCol(q[2]); c.beginPath(); c.roundRect(q[0], q[1], 11, 11, 3); c.fill(); });
    } else drawIcon(c, it.t, it.t === 10 ? 1 : 0, 0, 0, z, dpr);
  }
}

function onModeChange() {
  const s = S();
  let list = s.hintsNone;
  if (E.paste) list = s.hintsPaste;
  else if (E.sel) list = s.hintsSel;
  else if (E.tool === 'select') list = s.hintsSelect;
  else if (E.tool === 'text') list = s.hintsText;
  else if (E.tool === 'brush') list = s.hintsBrush;
  else if (E.tool === 'stone') list = s.hintsStone;
  else if (E.tool === 'disp') list = s.hintsDisp;
  const box = $('hints'); box.innerHTML = '';
  if (Cfg.hintsPos !== 'off') for (const [k, txt] of list) {
    const kk = remapKeys(k); if (!kk) continue;
    const row = document.createElement('div');
    row.append(keysFrag(kk), ' ' + txt); box.appendChild(row);
  }
  need();
}
let tipV = null, tipS = '';
function updateCellTip() {
  const t = $('ctip'), m = E.mouse, now = performance.now();
  let show = false;
  if (m.inside && !m.touch && !drag && !E.selHold && now - m.t > 350 && !anyDialog()) {
    const n = E.world.typeAt(m.cx, m.cy) === 11 ? 0 : E.world.valAt(m.cx, m.cy);
    if (n >= 10000) {
      let num;
      if (typeof n === 'bigint') {
        if (tipV !== n) { tipV = n; const d = n.toString(); tipS = d.length > 90 ? d.slice(0, 60) + '… (' + fmtN(n) + ')' : n.toLocaleString(langInfo().tag); }
        num = tipS;
      } else num = n.toLocaleString(langInfo().tag);
      const str = S().stonesN(num);
      if (t.textContent !== str) t.textContent = str;
      t.classList.toggle('big', typeof n === 'bigint');
      t.style.left = Math.min(innerWidth - 150, m.px + 14) + 'px'; t.style.top = (m.py + 18) + 'px'; show = true;
    }
  }
  if (t.hidden === show) t.hidden = !show;
}
let cellsN = 0, cellsT = 0;
function updateHud() {
  const h = $('hud');
  h.hidden = Cfg.hudPos === 'off';
  if (h.hidden) return;
  const s = S(), w = E.world, m = E.mouse;
  const I = Cfg.info, ln = [];
  if (I.xy && m.inside) { const st = w.valAt(m.cx, m.cy); ln.push(s.xy + ': ' + m.cx + ', ' + m.cy + (st ? ' (' + (typeof st === 'bigint' ? fmtN(st) : st) + ')' : '')); }
  const t = [];
  if (I.tick) t.push(s.tick + ': ' + w.tick + (E.batch > 0 ? ' (+' + E.batch + ')' : ''));
  if (I.tps && E.running) t.push(E.tw.tps + ' ' + s.tps);
  if (I.fps) t.push(s.fps + ': ' + E.fps.v);
  if (I.zoom) t.push('x' + (E.view.z / 40 >= 0.1 ? (E.view.z / 40).toFixed(2) : (E.view.z / 40).toPrecision(2)));
  if (I.cells) { const now = performance.now(); if (now - cellsT > 500) { cellsN = w.cellCount(); cellsT = now; } t.push(s.cellsN + ': ' + cellsN); }
  if (t.length) ln.push(t.join(', '));
  h.textContent = ln.join('\n');
}

function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function updateMouse(e) { const [sx, sy] = pos(e), m = E.mouse; m.sx = sx; m.sy = sy; [m.cx, m.cy] = cellOf(sx, sy); m.inside = true; m.touch = e.pointerType === 'touch'; m.px = e.clientX; m.py = e.clientY; m.t = performance.now(); }
function lineCells(x0, y0, x1, y1, fn) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
  for (let n = 0; n < 5000; n++) {
    fn(x0, y0);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}
function hovOn() {
  const m = E.mouse; if (!m.inside) return false;
  if (!m.touch) return true;
  if (drag) return drag.kind !== 'pan' && drag.kind !== 'pinch';
  return !!pend;
}
const AUTO_DIR = [0, 1, 0, 0, 0, 1, 0, 1];
function autoLine(tx, ty) {
  const d = drag; let px = d.lc[0], py = d.lc[1];
  lineCells(px, py, tx, ty, (x, y) => {
    if (x === px && y === py) return;
    const ddx = x - px, ddy = y - py;
    E.brush.d = Math.abs(ddx) >= Math.abs(ddy) ? (ddx > 0 ? 1 : 3) : (ddy > 0 ? 2 : 0);
    edit(px, py, E.brush.t, brushDir(px, py));
    strokeApply(x, y);
    px = x; py = y;
  });
}
function strokeApply(x, y) {
  const d = drag, k = x + ',' + y;
  if (d.seen.has(k)) return;
  d.seen.add(k);
  if (d.kind === 'stone') edit(x, y, undefined, undefined, addSt(E.world.valAt(x, y), d.delta));
  else if (d.kind === 'paint') {
    if (Cfg.dblSkip && E.brush.t === 5 && (d.n = (d.n || 0) + 1) % 2 === 0) return;
    edit(x, y, E.brush.t, brushDir(x, y));
  }
  else if (d.kind === 'disp') {
    const t = E.world.typeAt(x, y); if (t === 11) return;
    if (d.on === undefined) d.on = d.delta < 0 ? false : !E.world.dispAt(x, y);
    edit(x, y, t, (E.world.dAt(x, y) & 7) | (d.on ? 8 : 0));
  }
  else if (d.kind === 'erase') edit(x, y, 0, 0);
}
function startStroke(kind, delta) {
  const m = E.mouse;
  beginEdit();
  drag = { kind, delta, seen: new Set(), lc: [m.cx, m.cy], t0: performance.now(), auto: kind === 'paint' && Cfg.autoDir && !!AUTO_DIR[E.brush.t] };
  strokeApply(m.cx, m.cy);
}
function inSel(x, y) { const r = E.sel; return r && x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; }
function dropMove(cx, cy) {
  const [ax, ay] = clipAnchor(cx, cy);
  placeClip(E.clip, ax, ay);
  E.sel = { x0: ax, y0: ay, x1: ax + E.clip.w - 1, y1: ay + E.clip.h - 1 };
  E.paste = false; E.grab = null; E.tool = 'none'; refreshPalette(); onModeChange();
}
const shiftOf = e => e.shiftKey || (Cfg.altMode && e.altKey);
const altRemove = e => e.altKey && !Cfg.altMode;
let pend = null;
function flushPend() {
  if (!pend) return;
  clearTimeout(pend.timer);
  const ev = pend.ev; pend = null; ev.replay = true; onDown(ev);
}
function dropPend() { if (pend) { clearTimeout(pend.timer); pend = null; } }
function onDown(e) {
  E.pt = null;
  cv.focus(); updateMouse(e);
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (!e.replay) cv.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch' && ptrs.size === 2) {
    dropPend();
    const recent = drag && drag.lc && performance.now() - drag.t0 < 450;
    cancelDrag();
    if (recent && E.undo.length) undo();
    drag = { kind: 'pinch' }; initPinch(); return;
  }
  if (e.pointerType === 'touch' && ptrs.size === 1 && !e.replay) {
    const ev = { button: e.button, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, clientX: e.clientX, clientY: e.clientY, pointerType: 'touch', pointerId: e.pointerId, preventDefault() { } };
    pend = { ev, timer: setTimeout(flushPend, 120) };
    return;
  }
  if (e.pointerType === 'touch' && ptrs.size === 3 && pinch) pinch.max = 3;
  if (ptrs.size > 1) return;
  const m = E.mouse;
  let b = e.button;
  if (b === 0 && e.ctrlKey && /Mac/i.test(navigator.platform || '')) b = 2;
  if (E.selHold && b === 0) return;
  if (E.pipeMode && b === 0) { E.pipeMode = false; E.mouse.inside = true; pipette(); for (const bb of $('mbar').querySelectorAll('[data-m=pipette]')) bb.classList.remove('on'); return; }
  if (b === 1) { drag = { kind: 'pan', lx: e.clientX, ly: e.clientY, moved: 99 }; cv.classList.add('grabbing'); e.preventDefault(); return; }
  if (b === 2) {
    if (E.paste) { E.paste = false; E.grab = null; refreshPalette(); onModeChange(); need(); return; }
    if (E.sel && inSel(m.cx, m.cy)) { E.sel = null; onModeChange(); need(); return; }
    if (E.tool === 'disp') startStroke('disp', -1);
    else if (E.tool === 'stone' || shiftOf(e)) startStroke('stone', E.tool === 'stone' && shiftOf(e) ? -10 : -1);
    else startStroke('erase');
    return;
  }
  if (b !== 0) return;
  if (E.paste && E.clip) {
    if (e.pointerType === 'touch') { drag = { kind: 'pastedrag' }; return; }
    if (E.paste === 'move') { dropMove(m.cx, m.cy); return; }
    const [ax, ay] = clipAnchor(m.cx, m.cy); placeClip(E.clip, ax, ay); return;
  }
  if (E.tool === 'text') { const t0 = E.world.typeAt(m.cx, m.cy); if (t0 === 0 || t0 === 11) { E.textCur = { x: m.cx, y: m.cy, x0: m.cx }; need(); } return; }
  if (E.eraseMode) { startStroke('erase'); return; }
  if (E.tool === 'select') {
    if (inSel(m.cx, m.cy)) drag = { kind: 'selmove', sx: e.clientX, sy: e.clientY, started: false };
    else drag = { kind: 'select', ax: m.cx, ay: m.cy, moved: false };
    return;
  }
  if (E.tool === 'disp') { startStroke('disp', 1); return; }
  if (altRemove(e)) { startStroke('stone', -1); return; }
  if (shiftOf(e) || E.tool === 'stone') { startStroke('stone', E.tool === 'stone' && shiftOf(e) ? 10 : 1); return; }
  if (E.tool === 'none') {
    if (inSel(m.cx, m.cy)) drag = { kind: 'selmove', sx: e.clientX, sy: e.clientY, started: false };
    else {
      drag = { kind: 'pan', lx: e.clientX, ly: e.clientY, moved: 0 }; cv.classList.add('grabbing');
      if (e.pointerType === 'touch') { const d0 = drag; d0.lp = setTimeout(() => { if (drag === d0 && d0.moved <= 4) { drag = null; cv.classList.remove('grabbing'); pipette(); if (navigator.vibrate) navigator.vibrate(15); } }, 500); }
    }
    return;
  }
  startStroke('paint');
}
function onMove(e) {
  if (pend && Math.abs(e.clientX - pend.ev.clientX) + Math.abs(e.clientY - pend.ev.clientY) > 8) flushPend();
  updateMouse(e);
  const p = ptrs.get(e.pointerId); if (p) { p[0] = e.clientX; p[1] = e.clientY; }
  const m = E.mouse;
  if (E.selHold) selHoldMove();
  if (drag) {
    if (drag.kind === 'pinch') movePinch();
    else if (drag.kind === 'pan') {
      const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved > 4) { E.view.x -= dx / E.view.z; E.view.y -= dy / E.view.z; E.dirtySave = true; }
      drag.lx = e.clientX; drag.ly = e.clientY;
    } else if (drag.kind === 'select') {
      if (m.cx !== drag.ax || m.cy !== drag.ay) drag.moved = true;
      if (drag.moved) { E.sel = { x0: Math.min(drag.ax, m.cx), y0: Math.min(drag.ay, m.cy), x1: Math.max(drag.ax, m.cx), y1: Math.max(drag.ay, m.cy) }; }
    } else if (drag.kind === 'selmove') {
      if (!drag.started && Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 5) {
        drag.started = true;
        const r = E.sel; E.grab = [m.cx - r.x0, m.cy - r.y0];
        const g = E.grab; startMove(); E.grab = g;
      }
    } else if (drag.lc && (drag.lc[0] !== m.cx || drag.lc[1] !== m.cy)) {
      if (drag.auto) autoLine(m.cx, m.cy); else lineCells(drag.lc[0], drag.lc[1], m.cx, m.cy, strokeApply);
      drag.lc = [m.cx, m.cy];
    }
  }
  need();
}
function onUp(e) {
  if (pend) { updateMouse(e); flushPend(); }
  ptrs.delete(e.pointerId);
  if (drag && drag.lp) clearTimeout(drag.lp);
  if (drag && drag.kind === 'pinch') { if (ptrs.size < 2) { if (pinch && pinch.mv < 14 && performance.now() - pinch.t0 < 300) { if (pinch.max === 3) redo(); else undo(); } drag = null; } return; }
  const m = E.mouse;
  if (drag && drag.kind === 'pastedrag') {
    updateMouse(e);
    if (E.paste === 'move') dropMove(m.cx, m.cy);
    else if (E.paste && E.clip) { const [ax, ay] = clipAnchor(m.cx, m.cy); placeClip(E.clip, ax, ay); }
    drag = null; need(); return;
  }
  if (drag) {
    if (drag.kind === 'pan' && drag.moved <= 4) { if (updateMouse(e), interact(m.cx, m.cy)) need(); }
    else if (drag.kind === 'select') {
      if (!drag.moved) { if (!interact(m.cx, m.cy)) E.sel = null; }
      onModeChange();
    } else if (drag.kind === 'selmove') {
      if (drag.started && E.paste === 'move') dropMove(m.cx, m.cy);
      else if (!interact(m.cx, m.cy)) { E.sel = null; onModeChange(); }
    }
    endEdit();
  }
  drag = null; cv.classList.remove('grabbing'); need();
}
function cancelDrag() { if (drag) { endEdit(); drag = null; } }
function onLeave() { if (!drag) { E.mouse.inside = false; need(); } }
function initPinch() {
  const a = [...ptrs.values()];
  pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), cx: (a[0][0] + a[1][0]) / 2, cy: (a[0][1] + a[1][1]) / 2, t0: performance.now(), mv: 0 };
}
function movePinch() {
  const a = [...ptrs.values()]; if (a.length < 2 || !pinch) return;
  const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), cx = (a[0][0] + a[1][0]) / 2, cy = (a[0][1] + a[1][1]) / 2;
  const r = cv.getBoundingClientRect(); pinch.mv += Math.abs(d - pinch.d) + Math.abs(cx - pinch.cx) + Math.abs(cy - pinch.cy);
  E.view.x -= (cx - pinch.cx) / E.view.z; E.view.y -= (cy - pinch.cy) / E.view.z;
  zoomAt(cx - r.left, cy - r.top, d / pinch.d);
  pinch.d = d; pinch.cx = cx; pinch.cy = cy;
}
function zoomAt(sx, sy, f) {
  const v = E.view, wx = v.x + (sx - E.W / 2) / v.z, wy = v.y + (sy - E.H / 2) / v.z;
  v.z = Math.max(MINZ, Math.min(140, v.z * f));
  v.x = wx - (sx - E.W / 2) / v.z; v.y = wy - (sy - E.H / 2) / v.z;
  E.dirtySave = true; need();
}
function onWheel(e) {
  e.preventDefault(); const [sx, sy] = pos(e), f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
  if (Cfg.anim.zoom) E.zt = { z: Math.max(MINZ, Math.min(140, (E.zt ? E.zt.z : E.view.z) * f)), sx, sy };
  else zoomAt(sx, sy, f);
  updateMouse(e);
}
function viewTo(x, y) {
  if (Cfg.anim.pan) E.pt = { x, y }; else { E.view.x = x; E.view.y = y; }
  E.dirtySave = true; need();
}

function inField(e) { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); }
const HANDLED = new Set(['KeyI', 'KeyG', 'KeyN', 'KeyM', 'KeyB', 'KeyQ', 'KeyR', 'KeyE', 'KeyC', 'KeyF', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyY', 'KeyX', 'KeyV', 'KeyT', 'Backquote', 'Period', 'Comma', 'Slash',
  'BracketLeft', 'BracketRight', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'Home', 'Delete', 'Backspace']);
function doPaste() { if (E.clip) { E.sel = null; E.tool = 'none'; E.paste = 'copy'; E.grab = null; refreshPalette(); onModeChange(); } else toast(S().clipEmpty); }
function doCut() { if (E.sel && copySel(true)) { clearSel(); toast(S().cut); } }
function tickUndo() { if (E.running) togglePlay(); E.batch = 0; updateProg(); if (E.world.undoTick()) { E.dirtySave = true; need(); } }
function tickRedo() { if (E.running) togglePlay(); if (E.world.redoTick()) { E.dirtySave = true; need(); } }
function onKeyDown(e0) {
  if ($('editor').hidden) return;
  if (radKeyDown(e0)) return;
  const e = keyIn(e0); if (!e) return;
  const k = e.key, code = e.code, ctrl = e.ctrlKey || e.metaKey;
  if (!$('numBox').hidden) { if (k === 'Escape') { closeNum(); e.preventDefault(); } return; }
  if (anyDialog()) {
    if (k === 'Escape' || code === 'Tab' || (code === 'KeyB' && !$('bpDlg').hidden && !inField(e)) || ((k === '?' || k === 'F1') && !$('guideDlg').hidden)) { e.preventDefault(); closeTopDialog(); }
    return;
  }
  if (inField(e)) return;
  if (E.tool === 'text' && E.textCur && textKey(e)) { e.preventDefault(); onModeChange(); return; }
  if (code === 'Tab') { e.preventDefault(); openWorldMenu(); return; }
  if (k === 'Escape') {
    if (E.paste || E.sel || E.tool !== 'none') cancelMode();
    else openWorldMenu();
    return;
  }
  if (ctrl) {
    if (code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (code === 'KeyY') { e.preventDefault(); redo(); }
    else if (code === 'KeyC') { e.preventDefault(); copySel(); }
    else if (code === 'KeyX') { e.preventDefault(); doCut(); }
    else if (code === 'KeyV') { e.preventDefault(); doPaste(); }
    else if (code === 'KeyS') { e.preventDefault(); saveNow(true); }
    else if (code === 'KeyA') { e.preventDefault(); selectAll(); }
    return;
  }
  if (HANDLED.has(code)) e.preventDefault();
  if (code === 'Space') { e.preventDefault(); if (!e.repeat) togglePlay(); return; }
  if (code.startsWith('Arrow') || code === 'ShiftLeft') { if (code !== 'ShiftLeft') e.preventDefault(); E.keys.add(code); return; }
  if (code === 'AltLeft' || code === 'AltRight') { if (Cfg.altMode) { e.preventDefault(); E.keys.add('ShiftLeft'); } return; }
  if (code === 'KeyE') {
    if (e.repeat) return;
    E.keys.add('KeyE');
    if (E.mouse.inside) selHoldStart(); else { E.sel = null; onModeChange(); need(); }
    return;
  }
  const dm = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (dm) { const it = toolByKey(dm[1]); if (it) pickTool(it); return; }
  if (e.repeat && code !== 'Equal' && code !== 'Minus') return;
  switch (code) {
    case 'Backquote': cancelMode(); return;
    case 'KeyW': setDir(0); return; case 'KeyD': setDir(1); return; case 'KeyS': setDir(2); return; case 'KeyA': setDir(3); return;
    case 'KeyF': doFlip(); return;
    case 'KeyQ': pipette(); return;
    case 'KeyR': deleteAtMouse(); return;
    case 'KeyZ': undo(); return;
    case 'KeyY': redo(); return;
    case 'KeyX': doCut(); return;
    case 'KeyV': doPaste(); return;
    case 'KeyC': if (E.sel) copySel(); else pickTool(MISC_TOOLS[0]); return;
    case 'KeyT': if (shiftOf(e)) { if (!E.sel) toast(S().noSel); else openNum('tile'); } else pickTool(MISC_TOOLS[1]); return;
    case 'KeyI': pickTool(MISC_TOOLS[2]); return;
    case 'KeyM': openNum('stones'); return;
    case 'KeyN': openNum('ticks'); return;
    case 'KeyG': openNum('speed'); return;
    case 'KeyB': if (shiftOf(e)) { if (!E.sel) toast(S().noSel); else openNum('bpname'); } else openPlans(); return;
    case 'Period': if (shiftOf(e)) tickRedo(); else stepOnce(); return;
    case 'Comma': if (shiftOf(e)) resetRun(); else tickUndo(); return;
    case 'BracketLeft': speedStep(-1); return;
    case 'BracketRight': speedStep(1); return;
    case 'Equal': case 'NumpadAdd': stoneAtMouse(shiftOf(e) ? 10 : 1); return;
    case 'Minus': case 'NumpadSubtract': stoneAtMouse(shiftOf(e) ? -10 : -1); return;
    case 'Delete': case 'Backspace': if (E.sel) clearSel(); return;
    case 'Home': viewTo(0, 0); return;
  }
  if (k === '?' || k === 'F1') { e.preventDefault(); openGuide(); }
}
function onKeyUp(e0) {
  radKeyUp(e0); const e = keyIn(e0); if (!e) return; E.keys.delete(e.code);
  if (e.code === 'KeyE' && E.selHold) { const moved = E.selHold.moved; selHoldEnd(); if (!moved) { E.sel = null; onModeChange(); need(); } }
  if (e.code === 'AltLeft' || e.code === 'AltRight') { E.keys.delete('ShiftLeft'); if (Cfg.altMode) e.preventDefault(); }
}
function stoneAtMouse(n) { const m = E.mouse; if (m.inside) edit(m.cx, m.cy, undefined, undefined, addSt(E.world.valAt(m.cx, m.cy), n)); }
function selectAll() {
  let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
  for (const c of E.world.chunks.values()) for (let i = 0; i < N; i++) {
    if (!c.type[i] && !c.st[i]) continue;
    const x = c.cx * 32 + (i & 31), y = c.cy * 32 + (i >> 5);
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x0 > x1) { toast(S().worldEmpty); return; }
  E.sel = { x0, y0, x1, y1 }; E.tool = 'none'; E.paste = false; refreshPalette(); onModeChange(); need();
}

let numMode = null;
function openNum(mode) {
  const s = S(), m = E.mouse;
  numMode = mode;
  $('numLabel').textContent = mode === 'speed' ? s.askTps : mode === 'ticks' ? s.howManyTicks : mode === 'bpname' ? s.bpName : mode === 'tile' ? s.tileAsk : s.howMany;
  const inp = $('numInput');
  inp.inputMode = mode === 'bpname' || mode === 'tile' ? 'text' : 'numeric';
  inp.value = mode === 'tile' ? E.tileLast || '2x2' : '';
  if (mode === 'stones' && !E.sel) { const cur = E.world.valAt(m.cx, m.cy); if (cur > 0) inp.value = String(cur); }
  $('numNoStones').hidden = mode !== 'bpname'; $('numNoStones').classList.remove('on');
  $('numBox').hidden = false;
  inp.focus(); inp.select(); setTimeout(() => { if (numMode) { inp.focus(); inp.select(); } }, 0);
}
function closeNum() { $('numBox').hidden = true; numMode = null; cv.focus(); }
function parseHuge(v) {
  v = v.replace(/[\s,_]/g, '');
  let m = /^(\d+)$/.exec(v);
  if (m) return m[1].length > 20000 ? null : normSt(BigInt(m[1]));
  m = /^(\d+)e\+?(\d+)$/i.exec(v);
  if (m) { if (m[1].length + +m[2] > 20000) return null; return normSt(BigInt(m[1]) * 10n ** BigInt(m[2])); }
  const n = Math.floor(Number(v));
  return isFinite(n) && n >= 0 ? normSt(n) : null;
}
function submitNum() {
  const v = $('numInput').value.trim(), mode = numMode, noStones = $('numNoStones').classList.contains('on');
  closeNum();
  if (mode === 'bpname') { saveSelAsPlan(v || S().bpDefault + ' ' + (Math.floor(Math.random() * 900) + 100), noStones); return; }
  if (mode === 'tile') {
    const m = /^(\d+)(?:\D+(\d+))?$/.exec(v);
    if (!m) return;
    const a = Math.min(1e6, +m[1]), b = m[2] === undefined ? a : Math.min(1e6, +m[2]);
    if (a < 1 || b < 1) return;
    E.tileLast = a + 'x' + b; tileSel(a, b); return;
  }
  if (v === '') return;
  if (mode === 'stones') {
    const hv = parseHuge(v);
    if (hv === null) return;
    if (E.sel) setSelStones(hv); else edit(E.mouse.cx, E.mouse.cy, undefined, undefined, hv);
    return;
  }
  const n = Math.floor(Number(v));
  if (!isFinite(n) || n < 0) return;
  if (mode === 'speed') { E.speedCustom = Math.max(1, Math.min(1e6, n)); updateSpeed(); return; }
  if (mode === 'ticks') runTicks(n);
  else if (mode === 'stones') {
    if (E.sel) setSelStones(n); else edit(E.mouse.cx, E.mouse.cy, undefined, undefined, n);
  }
}

function snapIfNeeded() { if (!E.snap) E.snap = E.world.toData(); }
function syncPlay() {
  const b = $('btnPlay'), sp = b.firstElementChild;
  sp.dataset.ic = E.running ? 'pause' : 'play'; hydrateIcons(b);
  b.dataset.tip = E.running ? S().pauseHint : S().play; b.classList.toggle('on', E.running);
}
function togglePlay() {
  if (E.batch > 0) { E.batch = 0; updateProg(); syncPlay(); return; }
  E.running = !E.running;
  if (E.running) { snapIfNeeded(); E.last = performance.now(); E.acc = 0; }
  syncPlay();
}
function stepOnce() {
  if (E.wk) { if (E.running) togglePlay(); afterWorker(stepOnce); return; }
  if (E.running) togglePlay();
  snapIfNeeded(); E.world.step(); E.dirtySave = true; syncPlay(); need();
}
function runTicks(n) {
  if (!n) return;
  if (E.wk) { if (E.running) togglePlay(); afterWorker(() => runTicks(n)); return; }
  if (E.running) togglePlay();
  snapIfNeeded(); E.batch = n; E.batchTotal = n; updateProg(); syncPlay();
}
function updateProg() {
  const bar = $('prog'); bar.hidden = E.batch <= 0;
  if (E.batch > 0) bar.firstElementChild.style.width = Math.min(100, (1 - E.batch / E.batchTotal) * 100) + '%';
}
function resetRun() {
  if (!E.snap) return;
  if (E.wk) { if (E.running) togglePlay(); afterWorker(resetRun); return; }
  E.batch = 0; updateProg(); if (E.running) togglePlay();
  E.world.fromData(E.snap); E.world.dropHist(); E.snap = null; E.dirtySave = true; need(); toast(S().restored);
}
function curSpeed() { return E.speedCustom || SPEEDS[E.speedIdx]; }
function speedStep(d) {
  if (E.speedCustom) { const v = E.speedCustom; E.speedIdx = d > 0 ? SPEEDS.findIndex(x => x > v) : SPEEDS.length - 1 - [...SPEEDS].reverse().findIndex(x => x < v); if (E.speedIdx < 0) E.speedIdx = SPEEDS.length - 1; E.speedCustom = 0; }
  else E.speedIdx = Math.max(0, Math.min(SPEEDS.length - 1, E.speedIdx + d));
  updateSpeed();
}
function updateSpeed() { const s = curSpeed(); $('speedLabel').textContent = s === Infinity ? S().max : s + ' ' + S().tps; }

function resize() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  E.W = Math.max(1, r.width); E.H = Math.max(1, r.height); E.dpr = dpr;
  cv.width = Math.round(E.W * dpr); cv.height = Math.round(E.H * dpr); need();
}

function startWorker() {
  const w = E.world, wk = new Worker(URL.createObjectURL(new Blob(["'use strict';\n" + ENGINE_SRC + '\n(' + simWorkerMain.toString() + ')();'], { type: 'text/javascript' })));
  const st = E.wk = { wk, world: w, ready: false, speed: null, done: null, stopping: false };
  const proto = World.prototype;
  w.setType = function (x, y, t, d) { proto.setType.call(this, x, y, t, d); wk.postMessage({ cmd: 'type', x, y, t, d }); };
  w.setStones = function (x, y, s) {
    s = normSt(s);
    if (typeof s === 'bigint') { killWorker(st); return w.setStones(x, y, s); }
    proto.setStones.call(this, x, y, s); wk.postMessage({ cmd: 'stones', x, y, s });
  };
  wk.onmessage = e => {
    const m = e.data;
    if (m.cmd === 'ready') { st.ready = true; return; }
    if (m.cmd === 'delta' || m.cmd === 'stopped') {
      if (m.cmd === 'delta') {
        let lc = null, lx = 0, ly = 0;
        for (let j = 0; j < m.idx.length; j++) {
          const x = m.cx[j], y = m.cy[j];
          if (!lc || x !== lx || y !== ly) { lc = w.getChunk(x, y, true); lx = x; ly = y; lc.ver = ++w.vc; }
          const dv = m.val[j];
          if (dv > MAXS) { lc.st[m.idx[j]] = 0; w.putBig(lc, m.idx[j], BigInt(dv)); } else lc.st[m.idx[j]] = dv;
        }
        w.tick = m.tick; w.rng = m.rng; w.mods++; E.tw.n += m.ticks; E.need = true; E.dirtySave = true;
      }
      if (m.cmd === 'stopped') {
        delete w.setType; delete w.setStones; wk.terminate(); if (E.wk === st) E.wk = null;
        w.dropHist(); w.rebuildActive(); w.srcDirty = true; E.wkEnd = performance.now(); if (st.done) st.done();
      }
    }
  };
  wk.onerror = () => { delete w.setType; delete w.setStones; wk.terminate(); if (E.wk === st) E.wk = null; E.wkEnd = performance.now() + 60000; E.wkOff = true; if (st.done) st.done(); };
  wk.postMessage({ cmd: 'init', data: w.toData(true) });
}
function killWorker(st) {
  const w = st.world;
  delete w.setType; delete w.setStones; st.wk.terminate(); if (E.wk === st) E.wk = null;
  w.dropHist(); w.rebuildActive(); w.srcDirty = true; E.wkEnd = performance.now(); if (st.done) st.done();
}
function stopWorker() {
  const st = E.wk; if (!st) return Promise.resolve();
  if (!st.stopping) { st.stopping = true; st.wk.postMessage({ cmd: 'stop' }); }
  return new Promise(res => { const prev = st.done; st.done = () => { if (prev) prev(); res(); }; });
}
const afterWorker = fn => { if (E.wk) stopWorker().then(fn); else fn(); };
function simulate(now) {
  if (E.wk && (!E.running || E.wk.world !== E.world || E.batch > 0)) stopWorker();
  if (E.wk) {
    const st = E.wk, sp = curSpeed();
    if (st.ready && !st.stopping && st.speed !== sp) { st.speed = sp; st.wk.postMessage({ cmd: 'run', tps: sp }); }
    E.last = now; return;
  }
  if (E.running && !E.batch && !E.puzzle && !E.tutorial && E.world.bigN === 0 && !E.wkOff && typeof Worker !== 'undefined' && E.stepMs > 1.5 && E.world.chunks.size >= 40 && now - (E.wkEnd || 0) > 2000) { startWorker(); E.last = now; return; }
  const t0 = performance.now(); let n = 0;
  const turbo = E.batch > 0 || (E.running && curSpeed() === Infinity), W0 = E.world;
  if (turbo && W0.recOn) { W0.recOn = false; W0.dropHist(); } else if (!turbo && !W0.recOn) W0.recOn = true;
  if (E.batch > 0) {
    while (E.batch > 0 && performance.now() - t0 < (E.budget || 12)) { const k = Math.min(E.batch, 16); for (let j = 0; j < k; j++) E.world.step(); E.batch -= k; n += k; }
    if (E.batch <= 0) E.batch = 0;
    updateProg();
    if (!E.batch) syncPlay();
  } else if (E.running) {
    const dt = Math.min(100, now - E.last); E.last = now;
    const tps = curSpeed();
    if (tps === Infinity) { while (performance.now() - t0 < (E.budget || 12)) { for (let k = 0; k < 16; k++) E.world.step(); n += 16; } }
    else {
      E.acc += dt * tps / 1000;
      const cap = Math.max(3, tps * 0.2); if (E.acc > cap) E.acc = cap;
      while (E.acc >= 1 && performance.now() - t0 < (E.budget || 12)) { E.world.step(); E.acc--; n++; }
    }
    if (n) E.stepMs = (E.stepMs || 0) * 0.7 + (performance.now() - t0) / n * 0.3;
  }
  if (n) { E.dirtySave = true; E.need = true; E.tw.n += n; }
  if (now - E.tw.t0 > 500) { E.tw.tps = Math.round(E.tw.n * 1000 / (now - E.tw.t0)); E.tw.n = 0; E.tw.t0 = now; }
}
const disCache = {};
function setDis(id, v) { if (disCache[id] === v) return; disCache[id] = v; $(id).disabled = v; }
function frame(now) {
  requestAnimationFrame(frame);
  if ($('editor').hidden) return;
  if (Cfg.fps && now - (frame.shown || 0) < 1000 / Cfg.fps - 2) return;
  frame.shown = now;
  E.fps.n++;
  if (now - E.fps.t0 >= 500) { E.fps.v = Math.round(E.fps.n * 1000 / (now - E.fps.t0)); E.fps.n = 0; E.fps.t0 = now; updateHud(); }
  const dtRaw = now - (frame.last || now);
  if (dtRaw > 0 && dtRaw < 200) {
    E.per = E.per ? Math.min(E.per * 1.002 + 0.01, dtRaw) : dtRaw;
    const lim = Math.max(E.per * 1.35, E.per + 3);
    if (dtRaw > lim) E.budget = Math.max(2, (E.budget || 12) * 0.8);
    else if (dtRaw < E.per * 1.15 + 1) E.budget = Math.min(12, (E.budget || 12) * 1.04 + 0.2);
  }
  const dt = Math.min(50, now - (frame.last || now)); frame.last = now;
  const v = E.view;
  const k = E.keys, sp = (k.has('ShiftLeft') ? 1500 : 600) / v.z;
  const want = { x: ((k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0)) * sp, y: ((k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0)) * sp };
  const vel = E.vel;
  if (Cfg.anim.pan) { const q = 1 - Math.exp(-dt * Cfg.anim.pan / 9000); vel.x += (want.x - vel.x) * q; vel.y += (want.y - vel.y) * q; if (!want.x && Math.abs(vel.x) < 0.5 / v.z) vel.x = 0; if (!want.y && Math.abs(vel.y) < 0.5 / v.z) vel.y = 0; }
  else { vel.x = want.x; vel.y = want.y; }
  if (vel.x || vel.y) { v.x += vel.x * dt / 1000; v.y += vel.y * dt / 1000; E.need = true; E.dirtySave = true; }
  if (E.zt) {
    const r = E.zt.z / v.z;
    if (Math.abs(Math.log(r)) < 0.002) { zoomAt(E.zt.sx, E.zt.sy, r); E.zt = null; }
    else zoomAt(E.zt.sx, E.zt.sy, Math.pow(r, 1 - Math.exp(-dt * Cfg.anim.zoom / 7000)));
  }
  if (E.pt) {
    const q = 1 - Math.exp(-dt * Cfg.anim.pan / 9000), dx = E.pt.x - v.x, dy = E.pt.y - v.y;
    if (Math.hypot(dx, dy) * v.z < 0.5) { v.x = E.pt.x; v.y = E.pt.y; E.pt = null; } else { v.x += dx * q; v.y += dy * q; }
    E.need = true; E.dirtySave = true;
  }
  if (E.puzzleDirty) { E.puzzleDirty = false; puzzleRebuild(); }
  simulate(now); updateCellTip();
  setDis('btnRewind', !E.snap); setDis('btnTUndo', !E.world.hist.length); setDis('btnTRedo', !E.world.redoN);
  if (E.need) { E.need = false; draw(); updateSelUI(); drawMini(); if (Cfg.hudPos !== 'off') updateHud(); }
  if (E.dirtySave && !E.saving && E.meta && Cfg.autoSave !== 'off' && now - E.lastSave > (Cfg.autoSave === 'auto' ? Math.max(4000, ((E.meta.cells || 0) / 40)) : +Cfg.autoSave * 1000)) saveNow(false);
}
function softFrame(ctx, x, y, w, h, col, fillA, strokeA, dash) {
  const r = Math.min(10, w / 4, h / 4);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.globalAlpha = fillA; ctx.fillStyle = col; ctx.fill();
  ctx.globalAlpha = strokeA; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash(dash ? [7, 6] : []); ctx.lineCap = 'round'; ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
}
function textOk(x, y) { const t = E.world.typeAt(x, y); return t === 0 || t === 11; }
const GH = { clip: null, z: 0, dpr: 0, rev: -1, cv: null, timer: 0 };
function ghostBitmap(clip, z, dpr) {
  const c = GH, fresh = c.clip === clip && c.rev === Look.rev && c.cv;
  if (fresh && c.z === z && c.dpr === dpr) return c;
  if (fresh && c.dpr === dpr && Math.abs(Math.log(z / c.z)) < 1.2) {
    clearTimeout(c.timer); c.timer = setTimeout(() => { c.z = 0; need(); }, 140); return c;
  }
  const w = new World(); w.recOn = false;
  for (const k of clip.cells) w.setCell(k.dx, k.dy, k.t, k.d, k.s);
  const f = Math.min(1, 4096 / (clip.w * z * dpr), 4096 / (clip.h * z * dpr)), pw = Math.max(1, Math.ceil(clip.w * z * dpr * f)), ph = Math.max(1, Math.ceil(clip.h * z * dpr * f));
  if (!c.cv) c.cv = document.createElement('canvas');
  c.cv.width = pw; c.cv.height = ph;
  const g = c.cv.getContext('2d'), zz = z * f;
  renderWorld(g, w, { x: clip.w / 2, y: clip.h / 2, z: zz }, pw / dpr, ph / dpr, dpr, false, 'none', true, true);
  c.clip = clip; c.z = z; c.dpr = dpr; c.rev = Look.rev; clearTimeout(c.timer);
  return c;
}
let rotShown = '';
function syncRot() {
  const b = document.querySelector('#mbar [data-m=rot]'); if (!b) return;
  const piece = !!(E.paste || E.sel), show = !piece && !!DIRECTIONAL[E.brush.t] && E.tool === 'brush', v = show ? String(E.brush.d & 3) : '';
  if (v === rotShown) return; rotShown = v;
  b.classList.toggle('hasdir', show); b.style.setProperty('--rd', (E.brush.d & 3) * 90 + 'deg');
}
function updateCursor() {
  syncRot();
  const m = E.mouse; let c = '';
  if (m.inside && !drag && E.tool === 'none' && !E.paste && !E.eraseMode && !E.selHold) { const t = E.world.typeAt(m.cx, m.cy); if (t === 8 || t === 10) c = 'pointer'; }
  else if (E.tool === 'text') c = 'text';
  if (cv.style.cursor !== c) cv.style.cursor = c;
}
function draw() {
  updateCursor();
  const ctx = cx2, W = E.W, H = E.H, dpr = E.dpr, z = E.view.z;
  renderWorld(ctx, E.world, E.view, W, H, dpr, E.grid);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (E.puzzle && E.puzzle.ghost) {
    const gox = W / 2 - E.view.x * z, goy = H / 2 - E.view.y * z;
    ctx.globalAlpha = 0.4;
    for (const g of E.puzzle.ghost) drawCellFull(ctx, g[2], g[3], g[4], gox + g[0] * z, goy + g[1] * z, z, dpr);
    ctx.globalAlpha = 1;
  }
  if (Cfg.ruler) drawRuler(ctx, E.view, W, H);
  const ox = W / 2 - E.view.x * z, oy = H / 2 - E.view.y * z, m = E.mouse;
  const sxOf = x => ox + x * z, syOf = y => oy + y * z;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const h of E.hl) {
    if (h[4]) softFrame(ctx, sxOf(h[0]) + 2, syOf(h[1]) + 2, h[2] * z - 4, h[3] * z - 4, Look.C.accent, 0.16, 0.95, false);
    else softFrame(ctx, sxOf(h[0]) + 1, syOf(h[1]) + 1, h[2] * z - 2, h[3] * z - 2, Look.C.accent, 0.08, 0.5, true);
  }
  if (E.puzzle) {
    if (!E.puzzle.lock) E.puzzle.lock = [...puzzleLockSet(E.puzzle.p)].map(k => k.split(',').map(Number));
    const r = E.puzzle.p.region;
    if (r) softFrame(ctx, sxOf(r[0]) + 1, syOf(r[1]) + 1, (r[2] - r[0] + 1) * z - 2, (r[3] - r[1] + 1) * z - 2, Look.C.accent, 0.06, 0.45, true);
    if (!E.puzzle.targets) { const seen = new Set(); E.puzzle.targets = []; for (const t of E.puzzle.p.tests) for (const e of (t.expect || []).concat((t.win || []).map(q => [q[2], q[3]]))) { const k = e[0] + ',' + e[1]; if (!seen.has(k)) { seen.add(k); E.puzzle.targets.push([e[0], e[1]]); } } }
    for (const q of E.puzzle.targets) {
      const x = sxOf(q[0]), y = syOf(q[1]);
      softFrame(ctx, x + 2, y + 2, z - 4, z - 4, Look.C.accent, 0.16, 0.95, false);
    }
  }
  if (E.tool === 'text') {
    const c = E.textCur, hv = hovOn() && !c ? { x: m.cx, y: m.cy } : null, q = c || hv;
    if (q) { const ok = textOk(q.x, q.y), col = ok ? Look.C.accent : Look.C.ink; softFrame(ctx, sxOf(q.x) + 1, syOf(q.y) + 1, z - 2, z - 2, col, ok ? 0.08 : 0.16, ok ? 0.95 : 0.7, false); if (c && ok) { ctx.fillStyle = Look.C.accent; ctx.fillRect(sxOf(c.x) + 4, syOf(c.y) + z - 7, z - 8, 3); } }
  }
  if (Cfg.hilite && m.inside && !m.touch && !(drag && drag.kind === 'pan')) {
    ctx.fillStyle = Look.C.ink; ctx.globalAlpha = 0.05;
    ctx.fillRect(sxOf(m.cx), 0, z, H); ctx.fillRect(0, syOf(m.cy), W, z); ctx.globalAlpha = 1;
  }
  if (E.sel && !E.paste) {
    const r = E.sel, w = (r.x1 - r.x0 + 1) * z, h = (r.y1 - r.y0 + 1) * z;
    softFrame(ctx, sxOf(r.x0) + 1, syOf(r.y0) + 1, w - 2, h - 2, Look.C.accent, 0.09, 0.7, false);
  }
  if (hovOn() && !(drag && drag.kind === 'pan')) {
    if (E.paste && E.clip) {
      const [ax, ay] = clipAnchor(m.cx, m.cy), gw = E.clip.w * z, gh = E.clip.h * z, gx = sxOf(ax), gy = syOf(ay);
      if (gx < W && gy < H && gx + gw > 0 && gy + gh > 0) {
        const gb = ghostBitmap(E.clip, z, dpr);
        ctx.globalAlpha = 0.65; ctx.imageSmoothingEnabled = true; ctx.drawImage(gb.cv, Math.round(gx * dpr) / dpr, Math.round(gy * dpr) / dpr, gw, gh);
      }
      ctx.globalAlpha = 1; softFrame(ctx, sxOf(ax) + 1, syOf(ay) + 1, E.clip.w * z - 2, E.clip.h * z - 2, Look.C.accent, 0.06, 0.55, true);
    } else {
      if (E.tool === 'brush' && E.brush.t && !drag) {
        ctx.globalAlpha = 0.5; drawCellFull(ctx, E.brush.t, brushDir(), 0, sxOf(m.cx), syOf(m.cy), z, dpr); ctx.globalAlpha = 1;
      }
      if ((E.tool !== 'none' && E.tool !== 'text') || E.eraseMode) { ctx.strokeStyle = Look.C.accent; ctx.lineWidth = 1.5; ctx.strokeRect(sxOf(m.cx) + 0.5, syOf(m.cy) + 0.5, z - 1, z - 1); }
    }
  }
}

function updateSelUI() {
  const bar = $('selbar'), st = E.sel && !E.paste;
  if (!st) { bar.hidden = true; return; }
  const sc = Cfg.scale || 1, z = E.view.z, r = E.sel;
  const sx = E.W / 2 + (r.x0 - E.view.x) * z, sy0 = E.H / 2 + (r.y0 - E.view.y) * z, sy1 = E.H / 2 + (r.y1 + 1 - E.view.y) * z;
  bar.hidden = false; $('selTools').hidden = !!E.selHold;
  const bw = bar.offsetWidth * sc, bh = bar.offsetHeight * sc;
  let x = Math.max(4, Math.min(E.W - bw - 4, sx)), y = sy1 + 6;
  if (y + bh > E.H - 4) y = sy0 - bh - 6;
  y = Math.max(4, Math.min(E.H - bh - 4, y));
  bar.style.left = x / sc + 'px'; bar.style.top = y / sc + 'px';
}
function drawMini() {
  const m = $('mini');
  m.hidden = !Cfg.minimap;
  if (!Cfg.minimap) return;
  try { drawMinimap(m, E.world, E.view, E.W, E.H); } catch (e) {}
}
function miniGo(e) {
  const m = $('mini'), r = m.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width * m.width, py = (e.clientY - r.top) / r.height * m.height;
  viewTo(Mini.bx0 + px / Mini.sc, Mini.by0 + py / Mini.sc);
}
function applyView() {
  document.documentElement.style.setProperty('--ui', Cfg.scale);
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const small = touch ? Math.min(innerWidth, innerHeight) < 900 : innerWidth <= 600;
  document.body.classList.toggle('mobile', Cfg.mobile === 'on' || (Cfg.mobile === 'auto' && small));
  document.body.classList.toggle('short', document.body.classList.contains('mobile') && innerWidth > innerHeight && innerHeight <= 520);
  $('mini').hidden = !Cfg.minimap; applyLayout(); need();
}
function mobAct(a) {
  if (a === 'select') { const on = E.tool !== 'select'; cancelMode(); if (on) { E.tool = 'select'; onModeChange(); } }
  else if (a === 'erase') { const on = !E.eraseMode; cancelMode(); E.eraseMode = on; }
  else if (a === 'pipette') { const on = !E.pipeMode; cancelMode(); E.pipeMode = on; }
  else if (a === 'paste') doPaste();
  else if (a === 'rot') { if (E.paste || E.sel) setDir(1); else setDir((E.brush.d + 1) & 3); }
  else if (a === 'mir') doFlip();
  else if (a === 'undo') undo(); else if (a === 'redo') redo();
  else if (a === 'num') { if (E.sel) openNum('stones'); else pickTool(MISC_TOOLS[0]); }
  else if (a === 'guide') openGuide();
  for (const b of $('mbar').querySelectorAll('[data-m]')) b.classList.toggle('on', (b.dataset.m === 'select' && E.tool === 'select') || (b.dataset.m === 'erase' && E.eraseMode) || (b.dataset.m === 'pipette' && !!E.pipeMode));
  need();
}
function selAct(a) {
  if (a === 'copy') copySel(); else if (a === 'cut') doCut(); else if (a === 'del') clearSel();
  else if (a === 'rot') { selTransform('cw'); } else if (a === 'mir') selTransform('mir');
  else if (a === 'num') openNum('stones'); else if (a === 'plan') openNum('bpname'); else if (a === 'tile') openNum('tile');
  else if (a === 'close') { E.sel = null; onModeChange(); }
  need();
}

async function saveNow(manual) {
  if (E.tutorial || !E.meta || E.saving) return;
  E.saving = true;
  try {
    const data = E.world.toData(true), m = E.meta;
    m.modified = Date.now(); m.cells = E.world.cellCount(); m.thumb = makeThumb(E.world); m.view = { x: E.view.x, y: E.view.y, z: E.view.z };
    await Store.save(m, data);
    E.dirtySave = false; E.lastSave = performance.now();
    if (manual) toast(Store.persistent ? S().saved : S().savedMem);
  } catch (err) { toast(S().saveFail); E.lastSave = performance.now(); }
  E.saving = false;
}

function openEditor(world, meta, view, tutorial) {
  E.world = world; E.meta = meta; E.tutorial = tutorial || null;
  E.undo = []; E.redo = []; E.cur = null; E.sel = null; E.paste = false; E.grab = null; E.tool = 'none'; E.hl = []; E.puzzle = null; E.textCur = null; E.eraseMode = false; E.selHold = null;
  $('puzzle').hidden = true; E.running = false; E.snap = null; E.acc = 0; E.batch = 0; E.dirtySave = false; E.lastSave = performance.now();
  E.view = view ? { x: view.x, y: view.y, z: view.z } : { x: 0.5, y: 0.5, z: 40 };
  $('worldTitle').textContent = meta ? meta.name : S().tutorial; $('memWarn').hidden = Store.persistent;
  $('lesson').hidden = !tutorial;
  showScreen('editor');
  syncPlay(); updateSpeed(); resize(); refreshPalette(); onModeChange(); updateHud(); need();
  cv.focus();
}
function loadLesson(i) {
  const L = LESSONS[i], s = S();
  try { localStorage.setItem('pebble-tut', i >= LESSONS.length - 1 ? '0' : String(i)); } catch (e) {  }
  if (L.pz) {
    const p = Object.assign({ view: L.view, ru: L.ru, en: L.en, tests: [], lock: [], fixed: [] }, L.pz);
    openPuzzle(-1, p);
    E.puzzle.lesson = i; E.tutorial = { i }; $('pzList2').hidden = true; $('pzSolve').hidden = !p.solution; $('pzPrev').hidden = false; $('pzNext').classList.add('primary');
    puzzleText();
    return;
  }
  const w = new World();
  buildBlocks(w, L.blocks);
  E.tutorial = { i };
  E.world = w; E.undo = []; E.redo = []; E.cur = null; E.sel = null; E.paste = false; E.tool = 'none'; E.hl = L.hl || []; E.puzzle = null; E.textCur = null;
  E.running = false; E.snap = null; E.acc = 0; E.batch = 0;
  E.view = { x: L.view[0], y: L.view[1], z: L.view[2] };
  $('puzzle').hidden = true; $('pzSolve').hidden = true; $('lesson').hidden = false;
  $('worldTitle').textContent = S().tutorial;
  const tx = tr(L);
  $('lessonStep').textContent = s.tutorialOf(i, LESSONS.length);
  $('lessonTitle').textContent = tx[0]; richText($('lessonText'), tx[1]);
  $('lessonPrev').disabled = i === 0;
  $('lessonNextT').textContent = i === LESSONS.length - 1 ? s.finish : s.next;
  syncPlay(); refreshPalette(); onModeChange(); need();
}

function initEditor() {
  cv = $('cv'); cx2 = cv.getContext('2d', { alpha: false });
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', e => { dropPend(); onUp(e); }); cv.addEventListener('pointerleave', onLeave);
  cv.addEventListener('wheel', onWheel, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  $('stage').addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { E.keys.clear(); selHoldEnd(); });
  window.addEventListener('resize', resize); new ResizeObserver(resize).observe(cv);
  $('speedLabel').onclick = $('btnSpeed').onclick = () => openNum('speed');
  $('numNoStones').onclick = e => e.currentTarget.classList.toggle('on');
  $('btnPlay').onclick = togglePlay; $('btnStep').onclick = stepOnce;
  $('speedDown').onclick = () => speedStep(-1); $('speedUp').onclick = () => speedStep(1);
  $('btnRunN').onclick = () => openNum('ticks');
  $('btnMenu').onclick = openWorldMenu; $('btnGuide').onclick = openGuide; $('btnPlans').onclick = openPlans;
  $('numOk').onclick = submitNum;
  $('numInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); submitNum(); }
    else if (!e.repeat && ((numMode === 'ticks' && e.code === 'KeyN') || (numMode === 'speed' && e.code === 'KeyG') || (numMode === 'stones' && e.code === 'KeyM'))) { e.preventDefault(); closeNum(); }
  });
  $('numClose').onclick = closeNum;
  $('lessonPrev').onclick = () => loadLesson(E.tutorial.i - 1);
  $('lessonNext').onclick = () => { if (E.tutorial.i === LESSONS.length - 1) goMenu(); else loadLesson(E.tutorial.i + 1); };
  $('lessonReset').onclick = () => loadLesson(E.tutorial.i);
  $('btnRewind').onclick = resetRun; $('btnTUndo').onclick = tickUndo; $('btnTRedo').onclick = tickRedo;
  $('selTools').addEventListener('click', e => { const b = e.target.closest('button'); if (b) selAct(b.dataset.act); });
  $('mbar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mobAct(b.dataset.m); });
  const mini = $('mini'); let mdrag = false;
  mini.addEventListener('pointerdown', e => { mdrag = true; mini.setPointerCapture(e.pointerId); miniGo(e); });
  mini.addEventListener('pointermove', e => { if (mdrag) miniGo(e); });
  mini.addEventListener('pointerup', () => { mdrag = false; });
  window.addEventListener('resize', applyView); window.addEventListener('orientationchange', () => setTimeout(() => { applyView(); resize(); }, 120));
  document.addEventListener('pointerdown', e => {
    if ($('editor').hidden || anyDialog() || e.button !== 0) return;
    const t = e.target; if (!t.closest || t.closest('#cv, #palette, button, input, textarea, #lesson, #puzzle, #selbar, #mbar, #mini, #numBox, .dlg, #tip')) return;
    if (E.paste || E.sel || E.tool !== 'none') cancelMode();
  });
  document.addEventListener('contextmenu', e => { if (!$('editor').hidden && !(e.target.closest && e.target.closest('textarea, input'))) e.preventDefault(); });
  for (const id of ['topbar', 'lesson']) $(id).addEventListener('click', e => { if (e.target.closest('button') && $('numBox').hidden) cv.focus(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (!Cfg.bgRun) {
      if (E.running || E.batch > 0) { E.batch = 0; E.running = false; syncPlay(); }
      if (E.wk) stopWorker();
    }
    if (Cfg.autoSave !== 'off') saveNow(false);
  });
  window.addEventListener('pagehide', () => { if (Cfg.autoSave !== 'off') saveNow(false); });
  bindTips(); buildPalette(); hydrateIcons(document); applyView();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { refreshPalette(); need(); });
  requestAnimationFrame(frame);
}
