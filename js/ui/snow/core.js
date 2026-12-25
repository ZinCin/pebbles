'use strict';
function snowSeason() {
  const d = new Date(), m = d.getMonth();
  return m === 11 || m <= 1 ? (m === 11 ? d.getFullYear() : d.getFullYear() - 1) : 0;
}
function snowMode() {
  let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
  return snowSeason() && !reduce && $('editor').hidden ? Cfg.snow : 'off';
}
function snowSync() {
  if (!$('editor').hidden) $('snowBar').hidden = true;
  const m = snowMode();
  snowPxSync(m === 'pixel'); snowSmSync(m === 'smooth');
  $('snow').style.imageRendering = m === 'pixel' ? 'pixelated' : 'auto';
}
function snowPlate(text, ask) {
  const bar = $('snowBar'); bar.innerHTML = '';
  const b = document.createElement(ask ? 'button' : 'div'); b.className = ask ? 'btn' : 'note'; b.textContent = text;
  if (ask) b.onclick = () => { Cfg.snow = 'off'; Cfg.save(); syncSettings(); snowSync(); snowPlate(S().snowOff, false); };
  bar.appendChild(b); bar.hidden = false;
  clearTimeout(snowPlate.t); snowPlate.t = setTimeout(() => { bar.hidden = true; }, ask ? 9000 : 6000);
}
function snowInit() {
  const cv = SNOW.cv = $('snow'); SNOW.cx = cv.getContext('2d'); snowColor(); SM.cv = cv; SM.cx = SNOW.cx;
  let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (SNOW.on) snowResize(); if (SM.on) snowSmResize(); }, 150); });
  window.addEventListener('pointermove', e => { const p = SNOW.ptr; p.vx = e.clientX - p.x; p.vy = e.clientY - p.y; if (Math.abs(p.vx) > 120 || Math.abs(p.vy) > 120) { p.vx = 0; p.vy = 0; } p.x = e.clientX; p.y = e.clientY; if (SM.on) snowSmPointer(e.clientX, e.clientY, e.timeStamp); }, { passive: true });
  document.addEventListener('pointerleave', () => { SNOW.ptr.x = -999; });
  window.addEventListener('scroll', e => {
    const t = e.target;
    if (!t || t === document || !t.classList || !t.classList.contains('screen')) { snowMark(); return; }
    const last = SNOW.sl.get(t) || 0, now = t.scrollTop;
    SNOW.sl.set(t, now);
    if (SNOW.on && t.id === SNOW.scr) SNOW.sd += now - last;
    snowMark();
  }, true);
  new MutationObserver(() => { snowMark(); setTimeout(snowSync, 0); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  setInterval(() => { if (SNOW.on) { snowMark(); snowColor(); } if (SM.on) snowSmColor(); }, 1000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { SNOW.dirty = true; });
  snowSync();
  const season = snowSeason();
  if (season && Cfg.snow !== 'off' && snowMode() !== 'off' && Cfg.snowSeason !== season) { Cfg.snowSeason = season; Cfg.save(); setTimeout(() => snowPlate(S().snowAsk, true), 1500); }
}
