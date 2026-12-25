'use strict';

const KEYACTS = [
  ...RAD_ACTIONS.filter(a => a.id !== 'sub' && a.id !== 'F1').map(a => ({ code: a.id, ru: a.ru, en: a.en, t: a.t, ic: a.ic })),
  { code: 'KeyW', ru: 'Направление: вверх', en: 'Direction: up', ic: 'up' }, { code: 'KeyD', ru: 'Направление: вправо', en: 'Direction: right', ic: 'right' },
  { code: 'KeyA', ru: 'Направление: влево', en: 'Direction: left', ic: 'left' }, { code: 'KeyS', ru: 'Направление: вниз', en: 'Direction: down', ic: 'down' },
  { code: 'KeyE', ru: 'Выделение (держать)', en: 'Select (hold)', ic: 'select' },
  { code: 'BracketLeft', ru: 'Медленнее', en: 'Slower', ic: 'down' }, { code: 'BracketRight', ru: 'Быстрее', en: 'Faster', ic: 'up' },
];
const KEY_ACT_CODES = new Set(KEYACTS.map(a => a.code));
const KEY_CHAR = { Space: ' ', Slash: '/', Backquote: '`', Period: '.', Comma: ',', BracketLeft: '[', BracketRight: ']', Tab: 'Tab', Home: 'Home', Backslash: '\\', Minus: '-', Equal: '=' };
function keyChar(code) { if (KEY_CHAR[code]) return KEY_CHAR[code]; if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase(); if (/^Digit\d$/.test(code)) return code.slice(5); return code; }
let keyRev = null, keyRevFor = '';
function keyRevMap() {
  const sig = JSON.stringify(Cfg.keys || {}); if (keyRev && sig === keyRevFor) return keyRev;
  keyRev = {}; keyRevFor = sig;
  for (const a of KEYACTS) { const b = (Cfg.keys && a.code in Cfg.keys) ? Cfg.keys[a.code] : a.code; if (b) keyRev[b] = a.code; }
  return keyRev;
}
const KEY_MODS = ['Ctrl', 'Alt', 'Shift', 'Meta'];
function keySplit(b) { const p = String(b).split('+'); const code = p.pop(); return { mods: p, code }; }
function keyJoin(mods, code) { return KEY_MODS.filter(m => mods.includes(m)).concat(code).join('+'); }
function keySigOf(e, code) { const m = []; if (e.ctrlKey) m.push('Ctrl'); if (e.altKey) m.push('Alt'); if (e.shiftKey) m.push('Shift'); if (e.metaKey) m.push('Meta'); return keyJoin(m, code); }
function keyProxy(e, code, used) {
  used = used || [];
  const sh = !!e.shiftKey && !used.includes('Shift');
  return { code, key: sh && /^Key/.test(code) ? keyChar(code).toUpperCase() : keyChar(code), ctrlKey: !!e.ctrlKey && !used.includes('Ctrl'), metaKey: !!e.metaKey && !used.includes('Meta'), shiftKey: sh, altKey: !!e.altKey && !used.includes('Alt'), repeat: e.repeat, target: e.target, preventDefault() { e.preventDefault(); }, stopPropagation() { if (e.stopPropagation) e.stopPropagation(); } };
}
function keyIn(e) {
  if (!Cfg.keys || !Object.keys(Cfg.keys).length) return e;
  const r = keyRevMap(), sg = keySigOf(e, e.code);
  if (sg in r) { const used = keySplit(sg).mods; return r[sg] === e.code && !used.length ? e : keyProxy(e, r[sg], used); }
  if (e.code in r) return r[e.code] === e.code ? e : keyProxy(e, r[e.code], []);
  if (e.ctrlKey || e.metaKey) return e;
  if (KEY_ACT_CODES.has(e.code)) return null;
  return e;
}

const KEY_TOK = { '~': 'Backquote', '/': 'Slash', ',': 'Comma', '.': 'Period', '[': 'BracketLeft', ']': 'BracketRight', Space: 'Space', 'Пробел': 'Space', Tab: 'Tab', Home: 'Home', Delete: 'Delete', Backspace: 'Backspace', '-': 'Minus', '=': 'Equal' };
function keyTokCode(t) {
  if (/^[A-Za-z]$/.test(t)) return 'Key' + t.toUpperCase();
  if (/^\d$/.test(t)) return 'Digit' + t;
  return KEY_TOK[t] || '';
}
function keyBound(code) {
  if (code === 'KeyH' && Cfg.radial && Cfg.radial.key) return Cfg.radial.key;
  return Cfg.keys && code in Cfg.keys ? Cfg.keys[code] : code;
}
function keyShow(code) {
  if (code.includes('+')) { const q = keySplit(code); return q.mods.concat(keyShow(q.code)).join('+'); }
  if (/^Mouse\d+$/.test(code)) return radKeyName(code);
  if (code === 'Backquote') return '~';
  if (code === 'Space') return S().keySpace;
  const c = keyChar(code); return c.length === 1 ? c.toUpperCase() : c;
}
function remapKeys(str) {
  const out = [];
  for (let tok of String(str).split(/\s+/).filter(Boolean)) {
    let tail = ''; if (tok.length > 1 && tok.endsWith(',') && !tok.endsWith('+,')) { tail = ','; tok = tok.slice(0, -1); }
    if (tok === 'WASD') { out.push(['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(c => { const k = keyBound(c); return k ? keyShow(k) : '-'; }).join('') + tail); continue; }
    const m = /^(\d)-(\d)$/.exec(tok);
    const list = m ? Array.from({ length: m[2] - m[1] + 1 }, (_, i) => String(+m[1] + i)) : [tok];
    for (const one of list) {
      const parts = one.length > 1 ? one.split(/\+(?=.)/) : [one], last = parts.pop(), code = keyTokCode(last);
      if (!code || !KEY_ACT_CODES.has(code) && code !== 'KeyH') { out.push(one + tail); continue; }
      const b = keyBound(code); if (!b) continue;
      out.push(parts.concat(keyShow(b)).join('+') + tail);
    }
  }
  const r = out.join(' ');
  return r.length > 1 ? r.replace(/(?<!\+),$/, '') : r;
}
function remapTitle(s) {
  return String(s).replace(/\s*\(([^()]+)\)\s*$/, (m, k) => { const r = remapKeys(k); return r ? ' (' + r + ')' : ''; });
}

function kpEnsure() {
  const k = Cfg.kprof;
  if (!k || !Array.isArray(k.list) || !k.list.length) Cfg.kprof = { cur: 0, list: [{ n: '', k: {}, r: 'KeyH' }] };
  if (!(Cfg.kprof.cur >= 0 && Cfg.kprof.cur < Cfg.kprof.list.length)) Cfg.kprof.cur = 0;
}
function kpCommit() {
  kpEnsure(); const p = Cfg.kprof.list[Cfg.kprof.cur];
  p.k = { ...Cfg.keys }; p.r = Cfg.radial ? Cfg.radial.key : 'KeyH';
}
function kpApply(i) {
  kpEnsure(); Cfg.kprof.cur = i; const p = Cfg.kprof.list[i];
  Cfg.keys = { ...p.k }; if (Cfg.radial) Cfg.radial.key = p.r; Cfg.save();
}
function kpName(p) { return p.n || S().kpDefault; }

function keyMouseInit() {
  const held = new Map();
  const fake = (e, used) => keyProxy({ shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, repeat: false, target: document.body, preventDefault() {}, stopPropagation() {} }, used.code, used.mods);
  window.addEventListener('pointerdown', e => {
    if (e.button < 3 || $('editor').hidden || anyDialog()) return;
    const r = keyRevMap(), sg = keySigOf(e, 'Mouse' + e.button);
    let code = r[sg], mods = code ? keySplit(sg).mods : [];
    if (!code) { code = r['Mouse' + e.button]; mods = []; }
    if (!code || (Cfg.radial.key === 'Mouse' + e.button)) return;
    e.preventDefault(); held.set(e.button, { code, mods }); onKeyDown(fake(e, { code, mods }));
  }, true);
  window.addEventListener('pointerup', e => {
    const h = held.get(e.button); if (!h) return; held.delete(e.button);
    onKeyUp(fake(e, h));
  }, true);
  window.addEventListener('auxclick', e => { if (e.button >= 3 && keyRevMap()[keySigOf(e, 'Mouse' + e.button)]) e.preventDefault(); }, true);
}

const KEYUI = { wait: null, conflict: null, naming: null };
function keyLabel(code) { if (!code) return S().keyNone; return keyShow(code); }
function keyCur(a) { return a.code in (Cfg.keys || {}) ? Cfg.keys[a.code] : a.code; }
function keyOwner(code, except) {
  for (const o of KEYACTS) if (o.code !== except && keyCur(o) === code) return tr(o);
  if (Cfg.radial.key === code && except !== 'KeyH') return S().radTitle;
  return '';
}
function keyApply(act, code) {
  if (!Cfg.keys) Cfg.keys = {};
  if (code) {
    for (const o of KEYACTS) if (o.code !== act.code && keyCur(o) === code) Cfg.keys[o.code] = '';
    if (Cfg.radial.key === code) Cfg.radial.key = '';
  }
  if (code === act.code) delete Cfg.keys[act.code]; else Cfg.keys[act.code] = code;
  Cfg.save();
}
function keySet(act, code) {
  const other = code ? keyOwner(code, act.code) : '';
  if (other) { KEYUI.conflict = { act, code, other }; return; }
  keyApply(act, code);
}
function keyRender() {
  if (typeof onModeChange === 'function' && $('editor') && !$('editor').hidden) { refreshPalette(); onModeChange(); }
  const box = $('keysList'), T = S(); box.innerHTML = '';
  kpEnsure();
  const bar = mk('div', 'kpbar'), kp = Cfg.kprof;
  if (KEYUI.naming) {
    const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 40; inp.value = KEYUI.naming.v; inp.placeholder = T.kpName;
    const ok = iconBtn('check', T.save, () => {
      const v = inp.value.trim() || T.kpNew;
      if (KEYUI.naming.mode === 'add') { kpCommit(); kp.list.push({ n: v, k: {}, r: 'KeyH' }); kpApply(kp.list.length - 1); } else { kp.list[kp.cur].n = v; Cfg.save(); }
      KEYUI.naming = null; keyRender();
    });
    const no = iconBtn('x', T.keyCancel, () => { KEYUI.naming = null; keyRender(); });
    inp.onkeydown = e => { if (e.key === 'Enter') ok.click(); else if (e.key === 'Escape') { e.stopPropagation(); no.click(); } };
    bar.append(inp, ok, no); box.appendChild(bar); setTimeout(() => inp.focus(), 0);
  } else {
    const dd = mk('div', 'dd'), cur = mk('button', 'btn small ddb'), menu = mk('div', 'ddl');
    cur.innerHTML = '<span></span><span class="ic">' + icon('down') + '</span>'; cur.firstChild.textContent = kpName(kp.list[kp.cur]); cur.setAttribute('aria-label', T.kpTitle);
    cur.onclick = e => { e.stopPropagation(); dd.classList.toggle('open'); };
    kp.list.forEach((p, i) => {
      const it = mk('button', 'it' + (i === kp.cur ? ' on' : ''), kpName(p));
      it.onclick = () => { kpCommit(); kpApply(i); keyRender(); };
      menu.appendChild(it);
    });
    dd.append(cur, menu); dd.style.flex = '1'; cur.style.width = '100%'; cur.style.justifyContent = 'space-between';
    const add = iconBtn('plus', T.kpAdd, () => { KEYUI.naming = { mode: 'add', v: '' }; keyRender(); });
    const ren = iconBtn('edit', T.kpRename, () => { KEYUI.naming = { mode: 'ren', v: kp.list[kp.cur].n }; keyRender(); });
    const del = iconBtn('trash', T.kpDelete, () => {});
    if (kp.list.length > 1) armIcon(del, () => { kp.list.splice(kp.cur, 1); kpApply(Math.max(0, kp.cur - 1)); keyRender(); }); else del.style.visibility = 'hidden';
    bar.append(dd, add, ren, del); box.appendChild(bar);
  }
  if (KEYUI.conflict) {
    const c = KEYUI.conflict, w = mk('div', 'kconf'), m = mk('span', '', T.keyConflict.replace('{k}', keyShow(c.code)).replace('{a}', c.other));
    const y = mk('button', 'btn small primary', T.keyReplace), n = mk('button', 'btn small', T.keyCancel);
    y.onclick = () => { keyApply(c.act, c.code); KEYUI.conflict = null; keyRender(); };
    n.onclick = () => { KEYUI.conflict = null; keyRender(); };
    w.append(m, y, n); box.appendChild(w);
  }
  const row = (icHtml, label, cur, def, onwait, onreset) => {
    const r = mk('div', 'keyrow'), l = mk('span', 'kl'); l.innerHTML = icHtml; l.appendChild(document.createTextNode(label));
    const b = mk('button', 'btn small kb' + (KEYUI.wait === label ? ' on' : ''), KEYUI.wait === label ? T.radPress : keyLabel(cur)); b.onclick = onwait;
    const rs = iconBtn('restart', T.keyReset, onreset); rs.style.visibility = cur === def ? 'hidden' : 'visible';
    r.append(l, b, rs); box.appendChild(r);
  };
  const c = Cfg.radial;
  row('<span class="ic">' + icon('menu') + '</span>', T.radTitle, c.key, 'KeyH', () => keyWait(T.radTitle, code => { if (code) { for (const o of KEYACTS) if (keyCur(o) === code) Cfg.keys[o.code] = ''; c.key = code; c.on = true; Cfg.save(); } }), () => { c.key = 'KeyH'; Cfg.save(); keyRender(); });
  for (const a of KEYACTS) {
    const ico = a.t ? `<img src="${radIconImg(a.t)}" width="16" height="16" alt="">` : `<span class="ic">${icon(a.ic || 'x')}</span>`;
    row(ico, tr(a), keyCur(a), a.code, () => keyWait(tr(a), code => { if (code !== null) keySet(a, code); }), () => { KEYUI.conflict = null; keySet(a, a.code); keyRender(); });
  }
}
function keyWait(label, done) {
  if (KEYUI.wait) return; KEYUI.wait = label; KEYUI.conflict = null; keyRender();
  const fin = code => { KEYUI.wait = null; window.removeEventListener('keydown', kd, true); window.removeEventListener('pointerdown', md, true); if (code !== undefined) done(code); keyRender(); };
  const kd = e => {
    e.preventDefault(); e.stopImmediatePropagation();
    if (/^(Shift|Control|Alt|Meta|OS)(Left|Right)?$/.test(e.code)) return;
    const bare = !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey;
    if (bare && (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'Delete')) return fin('');
    fin(keySigOf(e, e.code));
  };
  const md = e => { if (e.button >= 3) { e.preventDefault(); e.stopImmediatePropagation(); fin(keySigOf(e, 'Mouse' + e.button)); } else if (!e.target.closest('.kb')) fin(undefined); };
  window.addEventListener('keydown', kd, true); window.addEventListener('pointerdown', md, true);
}
function keysOpen() { KEYUI.wait = null; KEYUI.conflict = null; KEYUI.naming = null; keyRender(); openDlg('keysDlg'); }
function keysBind() {
  $('keysOpen').onclick = keysOpen;
  $('keysResetAll').onclick = () => { Cfg.keys = {}; Cfg.radial.key = 'KeyH'; KEYUI.conflict = null; Cfg.save(); keyRender(); };
  keyMouseInit();
}
