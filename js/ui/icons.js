'use strict';

const ICONS = {
  world: '<circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5c-2.2 2.2-2.2 8.8 0 11M8 2.5c2.2 2.2 2.2 8.8 0 11"/>',
  eye: '<path d="M1.8 8s2.4-4.2 6.2-4.2S14.2 8 14.2 8s-2.4 4.2-6.2 4.2S1.8 8 1.8 8z"/><circle cx="8" cy="8" r="1.8"/>',
  eyeoff: '<path d="M1.8 8s2.4-4.2 6.2-4.2S14.2 8 14.2 8s-2.4 4.2-6.2 4.2S1.8 8 1.8 8z"/><circle cx="8" cy="8" r="1.8"/><path d="M3 13L13 3"/>',
  menu: '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/>',
  play: '<path d="M5 3l8 5-8 5z" fill="currentColor"/>',
  pause: '<path d="M5.5 3v10M10.5 3v10" stroke-width="2.6"/>',
  step: '<path d="M3.5 3l7 5-7 5z" fill="currentColor"/><path d="M13 3v10" stroke-width="2.2"/>',
  rewind: '<path d="M8 3L3 8l5 5M13 3L8 8l5 5"/>',
  stepBack: '<path d="M12.5 3l-7 5 7 5z" fill="currentColor"/><path d="M3 3v10" stroke-width="2.2"/>',
  undo: '<path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 4 0 010 8H7"/>',
  redo: '<path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a4 4 0 000 8H9"/>',
  minus: '<path d="M3.5 8h9"/>', plus: '<path d="M3.5 8h9M8 3.5v9"/>',
  gauge: '<path d="M2 12a6 6 0 1 1 12 0M8 12l2.5-4"/>',
  fast: '<path d="M2.5 3.5L7 8l-4.5 4.5M8.5 3.5L13 8l-4.5 4.5"/>',
  bookmark: '<path d="M4.5 3.5A1 1 0 015.5 2.5h5a1 1 0 011 1V13l-3.5-2.8L4.5 13z"/>',
  globe: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12 M8 2c-2.4 1.7-2.4 10.3 0 12 M8 2c2.4 1.7 2.4 10.3 0 12"/>',
  search: '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2L13.5 13.5"/>',
  shelf: '<path d="M2.5 13.5h11M3.5 13.5V4.2h2.6v9.3M6.1 13.5V2.8h2.6v10.7M9.3 13.5l1.8-9.9 2.4.5-1.8 9.4"/>',
  book: '<path d="M2.3 4c1.6-.9 4-.9 5.7.3 1.7-1.2 4.1-1.2 5.7-.3v8.2c-1.6-.9-4-.9-5.7.3-1.7-1.2-4.1-1.2-5.7-.3z M8 4.3v8.2"/>',
  gear: '<path d="M12.78 6.52 L14.50 6.88 L14.50 9.12 L12.78 9.48 L12.42 10.33 L13.39 11.81 L11.81 13.39 L10.33 12.42 L9.48 12.78 L9.12 14.50 L6.88 14.50 L6.52 12.78 L5.67 12.42 L4.19 13.39 L2.61 11.81 L3.58 10.33 L3.22 9.48 L1.50 9.12 L1.50 6.88 L3.22 6.52 L3.58 5.67 L2.61 4.19 L4.19 2.61 L5.67 3.58 L6.52 3.22 L6.88 1.50 L9.12 1.50 L9.48 3.22 L10.33 3.58 L11.81 2.61 L13.39 4.19 L12.42 5.67z"/><circle cx="8" cy="8" r="2.2"/>',
  folder: '<path d="M2.5 5.5A1.5 1.5 0 014 4h2.6l1.4 1.5h4A1.5 1.5 0 0113.5 7v4.5A1.5 1.5 0 0112 13H4a1.5 1.5 0 01-1.5-1.5z"/>',
  puzzle: '<path d="M6 3H3v3.2a1.4 1.4 0 010 2.8V13h3.2a1.4 1.4 0 012.8 0H13V9.8a1.4 1.4 0 000-2.8V3H9.8a1.4 1.4 0 00-2.8 0z"/>',
  cap: '<path d="M1.5 6L8 3l6.5 3L8 9z M4 7.6v3.2c1.6 1.4 6.4 1.4 8 0V7.6"/>',
  up: '<path d="M3.5 10L8 5.5l4.5 4.5"/>',
  down: '<path d="M3.5 6L8 11l4.5-5"/>',
  left: '<path d="M10 3.5L5.5 8l4.5 4.5"/>',
  right: '<path d="M6 3.5L10.5 8 6 12.5"/>',
  back: '<path d="M10 3L5 8l5 5"/>', next: '<path d="M6 3l5 5-5 5"/>',
  rows: '<path d="M2.5 3.5h11v3.5h-11zM2.5 9h11v3.5h-11z"/>',
  tiles: '<path d="M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5h-4.5zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5h-4.5z"/>',
  next: '<path d="M3 8h9.5M8.5 4l4 4-4 4"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  x: '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/>',
  paste: '<rect x="3.5" y="3.5" width="9" height="10" rx="1.8"/><path d="M6 3.5V3a1 1 0 011-1h2a1 1 0 011 1v.5M6 8h4M6 10.5h4"/>',
  tile: '<rect x="2.5" y="2.5" width="4.8" height="4.8" rx="1.2"/><rect x="8.7" y="2.5" width="4.8" height="4.8" rx="1.2"/><rect x="2.5" y="8.7" width="4.8" height="4.8" rx="1.2"/><rect x="8.7" y="8.7" width="4.8" height="4.8" rx="1.2"/>',
  copy: '<rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.8"/><path d="M3 10.5V4.8A1.8 1.8 0 014.8 3h5.7"/>',
  cut: '<circle cx="4.5" cy="11.5" r="1.7"/><circle cx="4.5" cy="4.5" r="1.7"/><path d="M5.8 5.7L13 12M5.8 10.3L13 4"/>',
  trash: '<path d="M2.8 4.5h10.4M6.2 4.5V3.4a.9.9 0 01.9-.9h1.8a.9.9 0 01.9.9v1.1M4.2 4.5l.6 7.8a1.2 1.2 0 001.2 1.1h4a1.2 1.2 0 001.2-1.1l.6-7.8"/>',
  rotate: '<path d="M12.5 8a4.5 4.5 0 11-1.6-3.4M11.2 1.8v3h-3"/>',
  mirror: '<path d="M8 2v12" stroke-dasharray="1.6 1.6"/><path d="M6 4.5L2.5 8 6 11.5z M10 4.5L13.5 8 10 11.5z"/>',
  pebbles: '<circle cx="5" cy="10.5" r="2.3"/><circle cx="11" cy="10.5" r="2.3"/><circle cx="8" cy="5" r="2.3"/>',
  upload: '<path d="M8 10V2.8M5 5.6l3-2.9 3 2.9M3 9.8v2.2A1.5 1.5 0 004.5 13.5h7A1.5 1.5 0 0013 12V9.8"/>',
  download: '<path d="M8 2.8V10M5 7.2l3 2.9 3-2.9M3 9.8v2.2A1.5 1.5 0 004.5 13.5h7A1.5 1.5 0 0013 12V9.8"/>',
  link: '<path d="M6.7 9.3a2.8 2.8 0 003.9 0l2-2a2.8 2.8 0 00-3.9-3.9l-.6.6M9.3 6.7a2.8 2.8 0 00-3.9 0l-2 2a2.8 2.8 0 003.9 3.9l.6-.6"/>',
  check: '<path d="M3 8.5l3.4 3.5L13 4.5"/>',
  disp: '<rect x="2.8" y="2.8" width="10.4" height="10.4" rx="2.4"/><path d="M5.6 8h4.8"/>',
  eraser: '<path d="M3.2 10.2l5-6a1.2 1.2 0 011.7-.2l2.7 2.3a1.2 1.2 0 01.1 1.7l-4 4.6H5.5a1.2 1.2 0 01-.9-.4zM7 13h6"/>',
  pipette: '<path d="M10.5 2.5l3 3-1.4 1.4-3-3zM9 5.5L3.5 11v2.5H6L11.5 8"/>',
  select: '<path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3"/>',
  hand: '<path d="M5 8V4.2a1 1 0 012 0V7M7 7V3.2a1 1 0 012 0V7M9 7V4a1 1 0 012 0v5.5c0 2-1.4 3.7-3.5 3.7C5.6 13.2 5 12 4 10.3L3.3 9A1 1 0 015 8z"/>',
  home: '<path d="M2.5 8L8 3l5.5 5M4 7v6h8V7"/>',
  star: '<path d="M8 2.3l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.5 4.4 13.4l.7-4L2.2 6.6l4-.6z"/>',
  list: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5"/>',
  tt: '<path d="M2.5 4h11M8 4v9M5.5 13h5"/>',
  map: '<path d="M2 4l4-1.5 4 1.5 4-1.5V12l-4 1.5L6 12l-4 1.5zM6 2.5V12M10 4v9.5"/>',
  edit: '<path d="M3 13l.6-3L10.5 3l2.5 2.5L6 12.4z"/>',
  restart: '<path d="M13 8a5 5 0 11-1.5-3.5"/><path d="M12.8 2.2v2.6H10.2"/>',
  pin: '<path d="M6 2.5h4l-.6 4 2.1 2.2v1H8.8V14L8 14.5 7.2 14V9.7H4.5v-1l2.1-2.2z"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1.6"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2"/>',
  grid: '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M2.5 8h11M8 2.5v11"/>',
  heart: '<path d="M8 13.5S2.5 10 2.5 6a2.8 2.8 0 015.5-.8A2.8 2.8 0 0113.5 6c0 4-5.5 7.5-5.5 7.5z"/>',
  bolt: '<path d="M9 2L4 9h4l-1 5 5-7H8z"/>',
  flag: '<path d="M4 14V2.5M4 3h8l-2 2.5L12 8H4"/>',
  tag: '<path d="M2.5 8.5V3h5.5l5.5 5.5-5.5 5.5zM5.5 5.5h.01"/>',
  key: '<circle cx="5" cy="10" r="2.5"/><path d="M7 8.5L13 2.5M11 4.5l1.5 1.5"/>',
  cube: '<path d="M8 1.8l5.2 2.9v6.6L8 14.2l-5.2-2.9V4.7zM2.8 4.7L8 7.6l5.2-2.9M8 7.6v6.6"/>',
  bulb: '<path d="M5.5 11c0-1-1.5-1.8-1.5-3.8a4 4 0 018 0c0 2-1.5 2.8-1.5 3.8zM6 13h4M6.8 14.5h2.4"/>',
  target: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.2"/>',
  flask: '<path d="M6 2h4M6.5 2v4L3 12.5a1 1 0 00.9 1.5h8.2a1 1 0 00.9-1.5L9.5 6V2M4.8 10h6.4"/>',
  rocket: '<path d="M8 1.8c2.5 1.5 3.5 4 3.5 6.5L10 11H6L4.5 8.3C4.5 5.8 5.5 3.3 8 1.8zM6 11l-1.5 2.5M10 11l1.5 2.5M8 6.3h.01"/>',
  leaf: '<path d="M3 13C3 7 7 3 13.5 2.5 13 9 9.5 13 3 13zM3 13l5-5"/>',
  sun: '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"/>',
  moon: '<path d="M12.5 9.5A5.5 5.5 0 016.5 3.5a5.5 5.5 0 106 6z"/>',
  cloud: '<path d="M4.5 12.5a3 3 0 01-.3-6 4 4 0 017.6 1 2.5 2.5 0 01-.3 5z"/>',
  fire: '<path d="M8 14c-2.5 0-4-1.7-4-3.8 0-2 1.5-3 2-5 1.2.7 1.8 1.7 2 2.8.8-.7 1.2-2 1-3.5 2 1.5 3 3.3 3 5.5 0 2.2-1.5 4-4 4z"/>',
  gift: '<path d="M2.5 6h11v2.5h-11zM3.5 8.5v5h9v-5M8 6v7.5M8 6S6 6 5.5 4.5 7 2.5 8 6zM8 6s2 0 2.5-1.5S9 2.5 8 6z"/>',
  camera: '<path d="M2 5h2.5L5.5 3.5h5L11.5 5H14v8H2zM8 11.2a2.4 2.4 0 100-4.8 2.4 2.4 0 000 4.8z"/>',
  clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
  chip: '<path d="M4.5 4.5h7v7h-7zM6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14"/>',
  wrench: '<path d="M10.5 2.5a3.5 3.5 0 00-3.2 4.7L2.5 12l1.5 1.5 4.8-4.8a3.5 3.5 0 004.7-3.2l-2 2-1.5-.5-.5-1.5z"/>',
  bug: '<path d="M5.5 5a2.5 2.5 0 015 0v4.5a2.5 2.5 0 01-5 0zM2.5 6.5L5.5 8M13.5 6.5L10.5 8M2.5 11l3-1M13.5 11l-3-1M6.5 2.7L5.5 1.5M9.5 2.7l1-1.2"/>',
  shield: '<path d="M8 1.8l5 1.8v4c0 3-2 5-5 6.4-3-1.4-5-3.4-5-6.4v-4z"/>',
  crown: '<path d="M2.5 11.5L2 5l3.5 3L8 3.5 10.5 8 14 5l-.5 6.5zM2.5 13.5h11"/>',
  diamond: '<path d="M4.5 3h7l3 3.5L8 14 1.5 6.5zM1.5 6.5h13M6 3l-1 3.5L8 14l3-7.5L10 3"/>',
  anchor: '<circle cx="8" cy="3.8" r="1.5"/><path d="M8 5.3V14M5 8h6M2.5 9.5C3 12.5 5.5 14 8 14s5-1.5 5.5-4.5"/>',
  compass: '<circle cx="8" cy="8" r="6"/><path d="M10.8 5.2L9.2 9.2 5.2 10.8 6.8 6.8z"/>',
  pen: '<path d="M3 13l.7-3L10.5 3.2a1.4 1.4 0 012 2L5.7 12.3zM9.5 4.2l2.3 2.3"/>',
  trophy: '<path d="M5 2.5h6v4a3 3 0 01-6 0zM5 4H2.5c0 2 1 3 2.7 3M11 4h2.5c0 2-1 3-2.7 3M8 9.5v2.5M5.5 13.5h5"/>',
  smile: '<circle cx="8" cy="8" r="6"/><path d="M5.5 9.5c.7 1.2 1.6 1.8 2.5 1.8s1.8-.6 2.5-1.8M6 6.3h.01M10 6.3h.01"/>',
  music: '<path d="M6 12.3V3.5l7-1.5v8.8M6 12.3a1.8 1.8 0 11-1.8-1.8A1.8 1.8 0 016 12.3zM13 10.8a1.8 1.8 0 11-1.8-1.8 1.8 1.8 0 011.8 1.8z"/>',
  user: '<circle cx="8" cy="5.5" r="2.8"/><path d="M2.8 14c.5-3 2.4-4.5 5.2-4.5s4.7 1.5 5.2 4.5"/>',
  mail: '<path d="M2 3.5h12v9H2zM2 4l6 5 6-5"/>',
};
function icon(name) {
  return '<svg class="icsvg" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}
function hydrateIcons(root) {
  (root || document).querySelectorAll('[data-ic]').forEach(el => { if (el.dataset.icDone !== el.dataset.ic) { el.innerHTML = icon(el.dataset.ic); el.dataset.icDone = el.dataset.ic; } });
}

const KEYWORDS = new Set(['Shift', 'Ctrl', 'Alt', 'Tab', 'Esc', 'Enter', 'Home', 'Колесо', 'Wheel', 'стрелки', 'Стрелки', 'Arrows', 'Пробел', 'Space', 'ЛКМ', 'ПКМ', 'СКМ', 'LMB', 'RMB', 'MMB', 'Клавиши', 'Keys']);
const ARROWP = ['M8 13V3.5M4.5 7L8 3.5 11.5 7', 'M13 8H3.5M7 4.5L3.5 8 7 11.5', 'M8 3v9.5M4.5 9L8 12.5 11.5 9', 'M3 8h9.5M9 4.5L12.5 8 9 11.5'];
function keysFrag(str) {
  const fr = document.createDocumentFragment();
  const mk = (cls, html, txt) => { const k = document.createElement('kbd'); if (cls) k.className = cls; if (html) k.innerHTML = html; else k.textContent = txt; return k; };
  const toks = str.split(/\s+/).filter(Boolean);
  const okAll = toks.every(t => t.split(/\+(?=.)/).every(p => { p = p.replace(/,$/, ''); return p.length <= 4 || KEYWORDS.has(p); }));
  if (!okAll) { fr.appendChild(mk('', '', str)); return fr; }
  const sep = t => { const s = document.createElement('span'); s.className = 'ksep'; s.textContent = t; fr.appendChild(s); };
  toks.forEach((tok, i) => {
    let tail = ''; if (tok.length > 1 && tok.endsWith(',')) { tail = ','; tok = tok.slice(0, -1); }
    if (tok === '/' && toks.length > 1) sep('/');
    else {
      const parts = tok.length > 1 ? tok.split(/\+(?=.)/) : [tok];
      parts.forEach((p, j) => {
        if (j) sep('+');
        if (/^(стрелки|Стрелки|Arrows)$/.test(p)) ARROWP.forEach(d => fr.appendChild(mk('ar', '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>')));
        else if (/^(Пробел|Space)$/.test(p)) fr.appendChild(mk('sp', '<svg viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7v3.5h12V7"/></svg>'));
        else fr.appendChild(mk('', '', p));
      });
    }
    if (tail) sep(',');
  });
  return fr;
}
