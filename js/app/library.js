'use strict';

const LIB_DIR = 'library/', LINKS_FILE = 'links.txt';
const SOCIAL = [
  ['telegram', 'Telegram', 'https://telegram.org/', 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z'],
  ['discord', 'Discord', 'https://discord.com/', 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z'],
  ['github', 'GitHub', 'https://github.com/', 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'],
];
const LIB_REPO = 'https://github.com/ZinCin/pebbles/';
function libSuggestUrl() {
  const tpl = JSON.stringify({ type: 'world', name: { ru: '', en: '' }, desc: { ru: '', en: '' }, author: '', date: new Date().toISOString().slice(0, 10), version: 1, tags: [], code: '' }, null, 2) + '\n';
  return LIB_REPO + 'new/main/library?filename=' + encodeURIComponent('my-world/world.json') + '&value=' + encodeURIComponent(tpl);
}
const LIB = { items: null, failed: false, filter: 'all' };

async function fetchText(path) {
  try { const r = await fetch(path, { cache: 'no-cache' }); if (r.ok) return await r.text(); } catch (e) {  }
  return null;
}

async function loadLinks() {
  const text = (await fetchText(LINKS_FILE)) || LIB_EMBED.links, out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([a-z]+)\s*=\s*(https?:\/\/\S+)\s*$/i.exec(line);
    if (m) out[m[1].toLowerCase()] = m[2];
  }
  return out;
}
async function renderSocial() {
  const box = $('social'); if (!box) return;
  const links = await loadLinks(); box.innerHTML = '';
  for (const [id, name, def, path] of SOCIAL) {
    const a = document.createElement('a');
    a.href = links[id] || def; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'soc'; a.setAttribute('aria-label', name);
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + path + '"/></svg>';
    box.appendChild(a);
  }
}

const libAddedGet = () => {
  try {
    const raw = JSON.parse(localStorage.getItem('pebble-lib-added') || '{}');
    return new Map(Array.isArray(raw) ? raw.map(id => [id, { v: 1 }]) : Object.entries(raw));
  } catch (e) { return new Map(); }
};
const libAddedPut = (id, rec) => { const m = libAddedGet(); m.set(id, rec); try { localStorage.setItem('pebble-lib-added', JSON.stringify(Object.fromEntries(m))); } catch (e) {  } };
const libText = o => (o && typeof o === 'object') ? (o[Cfg.lang] || o.en || o.ru || '') : (o || '');

const libId = n => n.replace(/\/world\.json$/i, '').replace(/\.json$/i, '');
const libIsEntry = n => /^[^/]+\/world\.json$/i.test(n) || (/^[^/]+\.json$/i.test(n) && n !== 'index.json');
async function libNames() {
  const names = new Set();
  let reached = false;
  try { const t = await fetchText(LIB_DIR + 'index.json'); if (t) { reached = true; for (const n of JSON.parse(t)) if (libIsEntry(n)) names.add(n); } } catch (e) {}
  const host = location.hostname;
  if (!reached && host.endsWith('.github.io')) {
    const owner = host.split('.')[0], seg = location.pathname.split('/')[1] || '', repo = seg && !seg.includes('.') ? seg : owner + '.github.io';
    for (const base of ['', 'docs/', 'site/']) {
      try {
        const r = await fetch('https://api.github.com/repos/' + owner + '/' + repo + '/contents/' + base + 'library');
        if (!r.ok) continue;
        reached = true;
        for (const f of await r.json()) {
          if (f.type === 'dir') names.add(f.name + '/world.json');
          else if (libIsEntry(f.name)) names.add(f.name);
        }
        break;
      } catch (e) {}
    }
  }
  return { names: [...names], reached };
}
async function libLoad() {
  if (LIB.items) return;
  const { names, reached } = await libNames(), items = [];
  const raw = await Promise.all(names.map(async n => {
    try { const t = await fetchText(LIB_DIR + n); return [n, t ? JSON.parse(t) : null]; } catch (e) { return [n, null]; }
  }));
  const src = reached ? raw.filter(x => x[1]) : Object.entries(LIB_EMBED.items);
  for (const [n, o] of src) {
    if (!o || !o.code || (o.type !== 'world' && o.type !== 'plan')) continue;
    const it = { ...o, id: libId(n), ts: Date.parse(o.date) || 0 };
    try {
      it.read = await importWorld(String(o.code).trim());
      const w = new World(); w.fromData(it.read.data); it.cells = w.cellCount();
    } catch (e) { continue; }
    items.push(it);
  }
  LIB.items = items;
}
async function libRead(it) { return it.read; }
async function libAdd(it) {
  const r = await libRead(it), name = libText(it.name) || r.name;
  let ref;
  if (it.type === 'plan') { const p = planFromData(name, r.data); await Store.savePlan(p); ref = p.id; }
  else {
    const w = new World(); w.fromData(r.data);
    const meta = newMeta(name, libText(it.desc) || r.desc);
    meta.cells = w.cellCount(); meta.thumb = makeThumb(w); meta.author = it.author || ''; meta.source = 'library:' + it.id;
    await Store.save(meta, w.toData(true)); ref = meta.id;
  }
  libAddedPut(it.id, { v: it.version || 1, ref });
  return ref;
}

async function libUpdate(it, rec) {
  const r = await libRead(it);
  let ref = rec.ref;
  if (!ref && it.type !== 'plan') ref = ((await Store.list()).find(m => m.source === 'library:' + it.id) || {}).id;
  if (!ref) throw new Error('not found');
  if (it.type === 'plan') {
    const old = (await Store.plans()).find(p => p.id === ref); if (!old) throw new Error('not found');
    const p = planFromData(old.name, r.data); p.id = ref; p.created = old.created; if (old.pinned) p.pinned = true;
    await Store.savePlan(p);
  } else {
    const cur = await Store.load(ref); if (!cur) throw new Error('not found');
    const w = new World(); w.fromData(r.data);
    cur.meta.cells = w.cellCount(); cur.meta.thumb = makeThumb(w); cur.meta.modified = Date.now();
    await Store.save(cur.meta, w.toData(true));
  }
  libAddedPut(it.id, { v: it.version || 1, ref });
}
function libNorm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); }
async function renderLibrary() {
  const s = S(), box = $('libList');
  await libLoad();
  box.className = listClass(); box.style.setProperty('--cols', colsNow()); box.innerHTML = '';
  renderSortBar('libSort', renderLibrary);
  $('libSuggest').href = libSuggestUrl();
  for (const b of $('libFilter').children) b.classList.toggle('on', b.dataset.f === LIB.filter);
  const qs = libNorm($('libSearch').value).split(' ').filter(Boolean), q = qs.length;
  let items = LIB.items.filter(it => LIB.filter === 'all' || (LIB.filter === 'plan') === (it.type === 'plan'));
  items = items.map(it => ({ it, name: libText(it.name), created: it.ts, modified: it.ts, cells: it.cells || 0 }));
  if (q) items = items.filter(x => { const h = libNorm(x.name + ' ' + libText(x.it.desc) + ' ' + (x.it.author || '') + ' ' + (x.it.tags || []).join(' ')); return qs.every(w => h.includes(w)); });
  sortWorlds(items);
  if (!items.length) { box.appendChild(mk('div', 'empty', q ? s.nothingFound : s.libEmpty)); return; }
  const added = libAddedGet();
  for (const { it, name } of items) {
    const row = mk('div', 'row wcard'), info = mk('div', 'info'), acts = mk('div', 'corner'), pv = mk('div', 'pv');
    const rec = added.get(it.id), outdated = rec && (it.version || 1) > (rec.v || 1);
    const fail = e => toast(s.failed + e.message);
    const addIt = async () => { try { const ref = await libAdd(it); toast(it.type === 'plan' ? s.libAddedPlan : s.libAddedWorld); await renderLibrary(); return ref; } catch (e) { fail(e); } };
    info.append(mk('div', 'nm', name));
    const d = libText(it.desc); if (d && Cfg.listInfo.desc) info.appendChild(mk('div', 'desc', d));
    infoRow(info, s.cells(it.cells || 0), it.date ? fmtDay(it.date) : '');
    if (it.author) info.appendChild(metaRow(s.libBy + ' ' + it.author));
    const kind = mk('span', 'tkind'); kind.innerHTML = icon(it.type === 'plan' ? 'bookmark' : 'world'); kind.dataset.tip = it.type === 'plan' ? s.libPlan : s.libWorld; row.appendChild(kind);
    acts.append(iconBtn('play', s.libOpen, async () => {
      if (it.type === 'plan') {
        if (!rec) await libAdd(it).catch(fail);
        const r = await libRead(it).catch(fail); if (!r) return;
        const p = planFromData(libText(it.name), r.data);
        await createAndOpen(s.newWorld, new World());
        E.clip = { cells: p.cells.map(c => ({ ...c })), w: p.w, h: p.h }; E.paste = 'copy'; E.grab = null; refreshPalette(); onModeChange(); need();
        return;
      }
      const ref = rec ? rec.ref : await libAdd(it).catch(fail);
      if (ref) openSaved(ref);
    }));
    if (outdated) {
      const up = iconBtn('restart', s.libUpdate, () => {});
      armIcon(up, async () => { try { await libUpdate(it, rec); toast(s.libUpdated); renderLibrary(); } catch (e) { fail(e); } });
      up.classList.add('on'); acts.append(up);
    }
    const add = iconBtn(rec ? 'check' : 'plus', rec ? s.libAdded : s.libAdd, () => { if (!rec) addIt(); });
    if (rec) add.classList.add('on');
    acts.append(add);
    row.tabIndex = 0;
    row.onclick = () => { if (!rec) addIt(); else toast(s.libAlready); };
    row.onkeydown = e => { if (e.key === 'Enter') row.onclick(); };
    row.append(pv, info, acts); box.appendChild(row);
    queuePreview(pv, async () => { const r = await libRead(it); if (it.type === 'plan') planPreview(pv, planFromData('', r.data)); else worldPreview(pv, r.data); });
  }
}
function fmtDay(d) { try { return new Date(d).toLocaleDateString(langInfo().tag, { dateStyle: 'medium' }); } catch (e) { return d; } }
function openLibrary() { showScreen('scrLibrary'); $('libSearch').value = ''; LIB.items = null; renderLibrary(); }
function initLibrary() {
  $('goLibrary').onclick = openLibrary; $('libSearch').oninput = renderLibrary;
  for (const b of $('libFilter').children) b.onclick = () => { LIB.filter = b.dataset.f; renderLibrary(); };
  renderSocial();
}
