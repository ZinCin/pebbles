'use strict';

let APP_VERSION = 'Pebble Automaton 1.1.4';
const APP_BUILD = '2026-12-31';
function loadVersion() {
  fetch('version.txt', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
    t = t.trim().slice(0, 60);
    if (!t) return;
    APP_VERSION = t;
    const el = document.getElementById('aboutVer'); if (el) el.textContent = t;
  }).catch(() => {});
}

const ERRLOG = [];
function noteError(msg, where) { ERRLOG.push({ t: new Date().toISOString(), msg: String(msg).slice(0, 400), where: where || '' }); if (ERRLOG.length > 5) ERRLOG.shift(); }
window.addEventListener('error', e => noteError(e.message, (e.filename || '').split('/').pop() + ':' + e.lineno));
window.addEventListener('unhandledrejection', e => noteError(e.reason && e.reason.message || e.reason, 'promise'));
async function copyReport() {
  const w = E.world, last = ERRLOG[ERRLOG.length - 1];
  const lines = [APP_VERSION + ' (' + APP_BUILD + ')', 'Language: ' + Cfg.lang, 'Browser: ' + navigator.userAgent,
    'Screen: ' + innerWidth + 'x' + innerHeight + ' @' + (window.devicePixelRatio || 1) + ', ' + (document.body.classList.contains('mobile') ? 'mobile layout' : 'desktop layout'),
    'Storage: ' + (Store.persistent ? 'saved' : 'memory only'),
    'World: ' + (E.meta && w ? w.chunks.size + ' chunks' : 'none'),
    'Last error: ' + (last ? last.msg + ' (' + last.where + ', ' + last.t + ')' : 'none')];
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {  } ta.remove(); }
  toast(S().reportCopied);
}

async function saveFile(filename, data) {
  try {
    const dl = typeof hostDownloads === 'function' ? await hostDownloads() : null;
    if (dl) {
      try { await dl.save({ filename, data }); } catch (e) { if (e && e.code === 'rejected_extension') await dl.save({ filename: filename + '.txt', data }); else throw e; }
      return;
    }
  } catch (e) { if (e && e.code) return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], dir = [], d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), len = f.data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, time, true); h.setUint16(12, day, true);
    h.setUint32(14, crc, true); h.setUint32(18, len, true); h.setUint32(22, len, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, time, true); c.setUint16(14, day, true);
    c.setUint32(16, crc, true); c.setUint32(20, len, true); c.setUint32(24, len, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    dir.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + len;
  }
  const size = dir.reduce((a, p) => a + p.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

async function exportEverything() {
  const s = S(), enc = new TextEncoder(), used = new Set(), files = [];
  const uniq = (dir, name) => {
    const base = dir + (name || 'world').replace(/[\\/:*?"<>|]+/g, '_'); let n = base, i = 2;
    while (used.has(n)) n = base + ' (' + i++ + ')';
    used.add(n); return n + '.txt';
  };
  const worlds = (await Store.list()), plans = await Store.plans();
  for (const m of worlds) { const r = await Store.load(m.id); if (r) files.push({ name: uniq('', m.name), data: enc.encode(await exportWorld(r.data, m.name, true, m.desc || '', null, hasRand(r.data))) }); }
  for (const p of plans) files.push({ name: uniq('plans/', p.name), data: enc.encode(await exportWorld(planToData(p), p.name, true, '')) });
  if (!files.length) { toast(s.exportAllNone); return; }
  await saveFile('pebble-automaton-' + new Date().toISOString().slice(0, 10) + '.zip', makeZip(files));
  toast(s.exportAllDone(files.length));
}
