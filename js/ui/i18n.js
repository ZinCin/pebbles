'use strict';

const oneOf = (...a) => v => a.includes(v);
const between = (lo, hi) => v => typeof v === 'number' && v >= lo && v <= hi;
const isHex = v => /^#[0-9a-f]{6}$/i.test(v);
const INFO_KEYS = ['xy', 'tick', 'tps', 'fps', 'zoom', 'cells'];

const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ANIM_ZERO = ['pan', 'zoom'];
const Cfg = {
  lang: 'ru', theme: 'auto', pal: 'default', custom: { bg: '#f4f5f6', ink: '#1b2127', accent: '#2563eb' },
  bgStyle: 'checker', hideTips: false, altMode: false, autoDir: true, corner: 'round', snow: 'smooth', dblSkip: false, bgRun: false, snowSeason: 0, minimap: false, hilite: false, ruler: false, bgChunks: false,
  scale: 1, mobile: 'auto', numFrom: 6, autoSave: 'auto', fps: 0, stoneSize: 1, stoneAlpha: 1, sqZoom: 1.5,
  tbPos: 'l', hudPos: 'br', hintsPos: 'off', info: { xy: true, tick: true, tps: true, fps: true, zoom: true, cells: false },
  cols: 3, view: 'cards', listInfo: { preview: true, cells: true, date: true, desc: true, tags: true },
  radial: null, keys: {}, kprof: null, anim: REDUCE ? { dlg: 0, ui: 0, sw: 0, toast: 0, wheel: 0, seg: 0, pan: 0, zoom: 0, tool: 0, press: 0, pick: 0, card: 0, menu: 0, panel: 0, page: 0, stag: 0 } : { dlg: 100, ui: 100, sw: 100, toast: 100, wheel: 100, seg: 100, pan: 100, zoom: 100, tool: 100, press: 100, pick: 100, card: 100, menu: 100, panel: 100, page: 100, stag: 100 },
  CHECK: {
    theme: oneOf('auto', 'light', 'dark'), pal: v => PAL_ORDER.includes(v), bgStyle: oneOf('grid', 'checker', 'dots', 'cross', 'none'),
    hideTips: v => typeof v === 'boolean', altMode: v => typeof v === 'boolean', autoDir: v => typeof v === 'boolean', corner: oneOf('round', 'squircle'), snow: oneOf('off', 'smooth', 'pixel'), dblSkip: v => typeof v === 'boolean', bgRun: v => typeof v === 'boolean', snowSeason: v => Number.isInteger(v) && v >= 0 && v < 3000,
    minimap: v => typeof v === 'boolean', hilite: v => typeof v === 'boolean', ruler: v => typeof v === 'boolean', bgChunks: v => typeof v === 'boolean',
    scale: between(0.8, 1.5), mobile: oneOf('auto', 'on', 'off'), numFrom: v => Number.isInteger(v) && v >= 1 && v <= 10, autoSave: oneOf('auto', 'off', '3', '10', '30', '60', '300'), fps: v => FPS_STEPS.includes(v),
    stoneSize: oneOf(0.78, 1, 1.3), stoneAlpha: between(0, 1), sqZoom: between(0.5, 6), tbPos: oneOf('l', 'r', 't', 'b', 'bl', 'br', 'tl', 'tr'), hudPos: oneOf('tl', 'tr', 'bl', 'br', 'off'),
    hintsPos: oneOf('tl', 'tr', 'bl', 'br', 'off'), cols: between(2, 5), view: oneOf('cards', 'list', 'tiles'),
  },
  load() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem('pebble-cfg') || '{}') || {}; } catch (e) {}
    if (o.snow === false) o.snow = 'off'; else if (o.snow === true) o.snow = 'smooth';
    this.lang = LANG_CODES.includes(o.lang) ? o.lang : detectLang();
    for (const k in this.CHECK) if (this.CHECK[k](o[k])) this[k] = o[k];
    if (o.custom && isHex(o.custom.bg) && isHex(o.custom.ink) && isHex(o.custom.accent)) this.custom = o.custom;
    if (o.listInfo) for (const k in this.listInfo) if (typeof o.listInfo[k] === 'boolean') this.listInfo[k] = o.listInfo[k];
    if (o.info) for (const k of INFO_KEYS) if (typeof o.info[k] === 'boolean') this.info[k] = o.info[k];
    if (o.anim && o.animV !== 2) { delete o.anim.pan; delete o.anim.zoom; }
    if (o.anim) for (const k in this.anim) if (between(0, 300)(o.anim[k])) this.anim[k] = o.anim[k];
    if (o.keys && typeof o.keys === 'object') for (const k in o.keys) if (typeof o.keys[k] === 'string') this.keys[k] = o.keys[k];
    this.radial = radClean(o.radial);
    if (o.kprof && Array.isArray(o.kprof.list)) this.kprof = { cur: +o.kprof.cur || 0, list: o.kprof.list.filter(p => p && typeof p.k === 'object').slice(0, 30).map(p => ({ n: String(p.n || '').slice(0, 40), k: Object.fromEntries(Object.entries(p.k || {}).filter(e => typeof e[1] === 'string')), r: typeof p.r === 'string' ? p.r : 'KeyH' })) };
  },
  save() {
    if (typeof kpCommit === 'function') kpCommit();
    const o = { animV: 2, lang: this.lang, custom: this.custom, info: this.info, listInfo: this.listInfo, anim: this.anim, radial: this.radial, keys: this.keys, kprof: this.kprof };
    for (const k in this.CHECK) o[k] = this[k];
    try { localStorage.setItem('pebble-cfg', JSON.stringify(o)); } catch (e) {}
  },
};
const CFG_DEFAULT = JSON.parse(JSON.stringify(Cfg));

const LANGS = [
  { code: 'ru', name: 'Русский', tag: 'ru-RU' },
  { code: 'en', name: 'English', tag: 'en-GB' },
  { code: 'uk', name: 'Українська', tag: 'uk-UA' },
  { code: 'be', name: 'Беларуская', tag: 'be-BY' },
  { code: 'fr', name: 'Français', tag: 'fr-FR' },
  { code: 'es', name: 'Español', tag: 'es-ES' },
  { code: 'de', name: 'Deutsch', tag: 'de-DE' },
  { code: 'zh', name: '中文', tag: 'zh-CN' },
  { code: 'ja', name: '日本語', tag: 'ja-JP' },
];
const LANG_CODES = LANGS.map(l => l.code);
const STR = {};
const langInfo = () => LANGS.find(l => l.code === Cfg.lang);
const tr = o => o[Cfg.lang] || o.en;
function detectLang() {
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANG_CODES.includes(nav) ? nav : 'en';
}
function S() { return STR[Cfg.lang]; }
function applyLang() {
  const s = S();
  document.documentElement.lang = Cfg.lang;
  loadCjkFont();
  document.querySelectorAll('[data-i]').forEach(el => { const v = s[el.dataset.i]; if (typeof v === 'string') el.textContent = v; });
  document.querySelectorAll('[data-ph]').forEach(el => { el.placeholder = s[el.dataset.ph] || ''; });
  document.querySelectorAll('[data-tt]').forEach(el => { el.dataset.tip = s[el.dataset.tt] || ''; });
}

function loadCjkFont() {
  const fam = { zh: 'Noto+Sans+SC', ja: 'Noto+Sans+JP' }[Cfg.lang];
  if (!fam || document.getElementById('cjkFont')) return;
  const l = document.createElement('link');
  l.id = 'cjkFont'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=' + fam + ':wght@400;700;800&display=swap';
  document.head.appendChild(l);
}
