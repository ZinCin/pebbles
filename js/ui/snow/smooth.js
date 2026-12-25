'use strict';
const SM = { on: false, cv: null, cx: null, w: 0, h: 0, dpr: 1, raf: 0, last: 0, flakes: [], dark: null, spr: null, ptr: null, wind: 0, tk: 0, acc: 0 };

function snowSmResize() {
  SM.dpr = Math.min(2, window.devicePixelRatio || 1);
  SM.w = window.innerWidth; SM.h = window.innerHeight;
  SM.cv.width = Math.round(SM.w * SM.dpr); SM.cv.height = Math.round(SM.h * SM.dpr);
}
function snowSmColor() {
  const dark = typeof effectiveDark === 'function' ? !!effectiveDark() : true;
  if (dark === SM.dark && SM.spr) return;
  SM.dark = dark; SM.spr = smfSprites(dark);
}
function snowSmSync(want) {
  if (want === SM.on) return;
  SM.on = want; SM.cv.hidden = !want;
  if (want) {
    snowSmResize(); SM.dark = null; snowSmColor(); smfPrefill();
    SM.last = 0; SM.ptr = null;
    if (!SM.raf) SM.raf = requestAnimationFrame(snowSmLoop);
  } else {
    cancelAnimationFrame(SM.raf); SM.raf = 0; SM.flakes.length = 0;
    if (SM.cx) { SM.cx.setTransform(1, 0, 0, 1, 0, 0); SM.cx.clearRect(0, 0, SM.cv.width, SM.cv.height); }
  }
}
function snowSmLoop(t) {
  SM.raf = 0;
  if (!SM.on) return;
  const dt = Math.min(0.05, (t - (SM.last || t)) / 1000); SM.last = t;
  SM.tk++;
  SM.wind = Math.sin(t * 0.00027) * 14 + Math.sin(t * 0.00071 + 1.3) * 9;
  smcUpdate(dt);
  smfStep(dt);
  const cx = SM.cx;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.clearRect(0, 0, SM.cv.width, SM.cv.height);
  smcDraw(cx);
  smfDraw(cx);
  SM.raf = requestAnimationFrame(snowSmLoop);
}
