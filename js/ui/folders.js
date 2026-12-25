'use strict';

const FOLDERS_ON = false;
const VIEWS = ['cards', 'list', 'tiles'];
const FOLD = {
  colors: ['#e5484d', '#f76b15', '#d9a006', '#30a46c', '#12a594', '#3e63dd', '#8e4ec6', '#d6409f'],
  icons: ['', 'folder', 'star', 'bookmark', 'puzzle', 'cap', 'book', 'map', 'home', 'pebbles', 'grid', ...Object.keys({ heart: 0, bolt: 0, flag: 0, tag: 0, key: 0, cube: 0, bulb: 0, target: 0, flask: 0, rocket: 0, leaf: 0, sun: 0, moon: 0, cloud: 0, fire: 0, gift: 0, camera: 0, clock: 0, chip: 0, wrench: 0, bug: 0, shield: 0, crown: 0, diamond: 0, anchor: 0, compass: 0, pen: 0, trophy: 0, smile: 0, music: 0, user: 0, mail: 0 })],
  scope: 'w', sels: { w: 'all', p: 'all' }, sortKey: 'modified', sortDir: -1, edit: null,
  get sel() { return this.sels[this.scope]; }, set sel(v) { this.sels[this.scope] = v; },
  K() { return this.scope === 'p' ? { l: 'pebble-pfolders', m: 'pebble-pf' } : { l: 'pebble-folders', m: 'pebble-wf' }; },
  refresh() { if (this.scope === 'p') renderPlans(); else renderLoad(); },
  list() { try { const a = JSON.parse(localStorage.getItem(FOLD.K().l) || '[]'); return Array.isArray(a) ? a.filter(f => f && f.id && f.name) : []; } catch (e) { return FOLD['memList' + FOLD.scope] || []; } },
  saveList(a) { try { localStorage.setItem(FOLD.K().l, JSON.stringify(a)); } catch (e) { FOLD['memList' + FOLD.scope] = a; } },
  map() { try { const o = JSON.parse(localStorage.getItem(FOLD.K().m) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return FOLD['memMap' + FOLD.scope] || {}; } },
  saveMap(o) { try { localStorage.setItem(FOLD.K().m, JSON.stringify(o)); } catch (e) { FOLD['memMap' + FOLD.scope] = o; } },
  ids(wid) { const v = FOLD.map()[wid]; return Array.isArray(v) ? v : v ? [v] : []; },
  of(wid) { const all = FOLD.list(); return FOLD.ids(wid).map(id => all.find(f => f.id === id)).filter(Boolean); },
  has(wid, fid) { return FOLD.ids(wid).includes(fid); },
  toggle(wid, fid) {
    const m = FOLD.map(), a = FOLD.ids(wid), i = a.indexOf(fid);
    if (i < 0) a.push(fid); else a.splice(i, 1);
    if (a.length) m[wid] = a; else delete m[wid];
    FOLD.saveMap(m);
  },
  add(wid, fid) { if (!FOLD.has(wid, fid)) FOLD.toggle(wid, fid); },
  clear(wid) { const m = FOLD.map(); delete m[wid]; FOLD.saveMap(m); },
};
function foldTags(wid) {
  const box = mk('div', 'tags');
  for (const f of FOLD.of(wid)) box.appendChild(foldTag(f));
  return box;
}
function foldTag(f) {
  const t = mk('span', 'ftag'); t.style.background = f.color;
  if (f.icon) { const i = mk('span', 'ic'); i.innerHTML = icon(f.icon); t.appendChild(i); }
  t.appendChild(document.createTextNode(f.name)); return t;
}
function renderFolderBar(scope, barId) {
  FOLD.scope = scope || 'w';
  const s = S(), bar = $(barId || 'foldBar'); bar.innerHTML = '';
  const sc = FOLD.scope;
  const chip = (id, label, f, icn) => {
    const b = mk('button', 'fchip' + (FOLD.sel === id ? ' on' : ''));
    if (icn) { const i = mk('span', 'ic'); i.innerHTML = icon(icn); b.appendChild(i); }
    b.ondragover = e => { e.preventDefault(); b.classList.add('drop'); }; b.ondragleave = () => b.classList.remove('drop');
    b.ondrop = e => { e.preventDefault(); b.classList.remove('drop'); let d; try { d = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (x) { return; } if (d) foldDrop(d, id, sc); };
    if (f) { b.draggable = true; b.ondragstart = e => { e.dataTransfer.setData('text/plain', JSON.stringify({ k: 'f', id })); }; }
    if (f) { b.style.setProperty('--fc', f.color); if (f.icon) { const i = mk('span', 'ic'); i.innerHTML = icon(f.icon); b.appendChild(i); } else { b.appendChild(mk('span', 'dot')); } }
    b.appendChild(document.createTextNode(label)); b.onclick = () => { FOLD.scope = scope || 'w'; FOLD.sel = FOLD.sel === id && f ? 'all' : id; FOLD.refresh(); }; return b;
  };
  if (!FOLDERS_ON) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.appendChild(chip('all', s.foldAll));
  if (FOLDERS_ON) for (const f of FOLD.list()) bar.appendChild(chip(f.id, f.name, f));
  const add = iconBtn('plus', s.foldNew, () => openFolderEdit(null, scope)); bar.appendChild(add);
  const cur = FOLD.list().find(f => f.id === FOLD.sel);
  if (cur) { bar.appendChild(iconBtn('edit', s.foldEdit, () => openFolderEdit(cur, scope))); }
}
function foldDrop(d, target, sc) {
  FOLD.scope = sc;
  if (d.k === 'f') {
    if (target === 'all' || target === d.id) return;
    const l = FOLD.list(), a = l.findIndex(f => f.id === d.id), b = l.findIndex(f => f.id === target); if (a < 0 || b < 0) return;
    const [it] = l.splice(a, 1); l.splice(b, 0, it); FOLD.saveList(l); FOLD.refresh(); return;
  }
  if (d.k !== sc) return;
  if (target !== 'all') FOLD.add(d.id, target);
  FOLD.refresh();
}
function renderSortBar(barId = 'sortBar', again = renderLoad) {
  const s = S(), bar = $(barId); bar.innerHTML = '';
  const opts = [['name', s.sortName], ['created', s.sortCreated], ['modified', s.sortModified], ['cells', s.sortSize]];
  bar.appendChild(mk('span', 'note', s.sortBy));
  const dd = mk('div', 'dd'), cur = mk('button', 'btn small ddb'), menu = mk('div', 'ddl');
  cur.innerHTML = '<span></span><span class="ic">' + icon('down') + '</span>'; cur.firstChild.textContent = opts.find(o => o[0] === FOLD.sortKey)[1];
  cur.onclick = e => { e.stopPropagation(); dd.classList.toggle('open'); };
  for (const [k, l] of opts) {
    const b = mk('button', 'it' + (FOLD.sortKey === k ? ' on' : ''), l);
    b.onclick = () => { FOLD.sortKey = k; FOLD.sortDir = k === 'name' ? 1 : -1; again(); };
    menu.appendChild(b);
  }
  dd.append(cur, menu); bar.appendChild(dd);
  bar.appendChild(iconBtn(FOLD.sortDir > 0 ? 'up' : 'down', FOLD.sortDir > 0 ? s.sortAsc : s.sortDesc, () => { FOLD.sortDir = -FOLD.sortDir; again(); }));
}
function listClass() { return 'stack vl v-' + Cfg.view + (Cfg.listInfo.preview ? '' : ' nopv'); }
function colsNow() { return document.body.classList.contains('mobile') ? Math.min(Cfg.cols, 2) : Cfg.cols; }
function sortWorlds(list) {
  const k = FOLD.sortKey, d = FOLD.sortDir;
  const val = m => k === 'name' ? (m.name || '').toLowerCase() : k === 'created' ? (m.created || m.modified || 0) : k === 'cells' ? (m.cells || 0) : (m.modified || 0);
  return list.sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || (val(a) < val(b) ? -d : val(a) > val(b) ? d : 0));
}
function openFolderEdit(f, scope) {
  FOLD.scope = scope || 'w';
  FOLD.edit = f ? { ...f } : { id: 'f' + Date.now().toString(36), name: '', color: FOLD.colors[FOLD.list().length % FOLD.colors.length], icon: '', fresh: true };
  $('foName').value = FOLD.edit.name; $('foDel').hidden = !f; $('foExp').hidden = !f; drawFolderEdit(); openDlg('foDlg');
}
function drawFolderEdit() {
  const e = FOLD.edit, sw = $('foColors'), ic = $('foIcons'); sw.innerHTML = ''; ic.innerHTML = '';
  for (const c of FOLD.colors) { const b = mk('button', 'cdot' + (e.color === c ? ' on' : '')); b.style.background = c; b.onclick = () => { e.color = c; drawFolderEdit(); }; sw.appendChild(b); }
  for (const n of FOLD.icons) { const b = mk('button', 'ibtn' + (e.icon === n ? ' on' : '')); b.innerHTML = n ? icon(n) : '<span class="none">-</span>'; b.onclick = () => { e.icon = n; drawFolderEdit(); }; ic.appendChild(b); }
}
async function exportFolder() {
  const e = FOLD.edit, scope = FOLD.scope, items = [];
  if (scope === 'p') {
    for (const p of await Store.plans()) if (FOLD.has(p.id, e.id)) items.push({ name: p.name, data: planToData(p), desc: PLAN_MARK });
  } else {
    for (const m of await Store.list()) if (FOLD.has(m.id, e.id)) { const r = await Store.load(m.id); if (r) items.push({ name: r.meta.name, data: r.data, desc: r.meta.desc || '' }); }
  }
  if (!items.length) { toast(S().folderEmptyExp); return; }
  $('foDlg').hidden = true; exportBundleDialog(items, e.name);
}
function saveFolderEdit() {
  const e = FOLD.edit; e.name = $('foName').value.trim().slice(0, 24); if (!e.name) { $('foName').focus(); return; }
  const a = FOLD.list(), i = a.findIndex(f => f.id === e.id), o = { id: e.id, name: e.name, color: e.color, icon: e.icon };
  if (i >= 0) a[i] = o; else a.push(o); FOLD.saveList(a); FOLD.sel = e.id; $('foDlg').hidden = true; FOLD.refresh();
}
function removeFolder(id, scope) {
  FOLD.scope = scope;
  FOLD.saveList(FOLD.list().filter(f => f.id !== id));
  const m = FOLD.map();
  for (const k of Object.keys(m)) { const a = FOLD.ids(k).filter(x => x !== id); if (a.length) m[k] = a; else delete m[k]; }
  FOLD.saveMap(m);
}
function deleteFolder() {
  removeFolder(FOLD.edit.id, FOLD.scope);
  FOLD.sel = 'all'; $('foDlg').hidden = true; FOLD.refresh();
}
function openFolderPick(wid, scope) {
  FOLD.scope = scope || 'w';
  const s = S(), box = $('fpList'); box.innerHTML = '';
  for (const f of FOLD.list()) {
    const b = mk('button', 'fpick' + (FOLD.has(wid, f.id) ? ' on' : '')); b.appendChild(foldTag(f));
    const ck = mk('span', 'ic fpck'); ck.innerHTML = FOLD.has(wid, f.id) ? icon('check') : ''; b.appendChild(ck);
    b.onclick = () => { FOLD.toggle(wid, f.id); openFolderPick(wid, scope); FOLD.refresh(); };
    box.appendChild(b);
  }
  if (!FOLD.list().length) box.appendChild(mk('div', 'note', s.foldEmpty));
  openDlg('fpDlg');
}
