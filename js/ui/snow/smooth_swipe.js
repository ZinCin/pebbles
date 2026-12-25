'use strict';
function snowSmPointer(x, y, ts) {
  const p = SM.ptr;
  if (!p) { SM.ptr = { x, y, t: ts }; return; }
  const dt = Math.max(1, ts - p.t) / 1000, vx = (x - p.x) / dt, vy = (y - p.y) / dt, sp = Math.hypot(vx, vy);
  const ax = p.x, ay = p.y;
  p.x = x; p.y = y; p.t = ts;
  if (sp < 160 || sp > 12000) return;
  smwSwipe(ax, ay, x, y, Math.max(-1600, Math.min(1600, vx)), Math.max(-1600, Math.min(1600, vy)), sp);
}
function smwSwipe(ax, ay, bx, by, vx, vy, sp) {
  if (document.querySelector('.dlg:not([hidden])')) return;
  const R = 16, k = Math.min(1, Math.max(0.25, (sp - 160) / 900)), steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
  let emit = 0;
  for (const s of SMC.list) {
    for (let st = 1; st <= steps; st++) {
      const px = ax + (bx - ax) * st / steps, py = ay + (by - ay) * st / steps;
      if (px < s.x0 - R || px > s.x1 + R) continue;
      const i0 = Math.floor((px - s.x0) / SMC_STEP), span = Math.ceil(R / SMC_STEP);
      for (let j = i0 - span; j <= i0 + span; j++) {
        if (j < 0 || j >= s.n || s.h[j] < 0.2) continue;
        const hx = s.x0 + j * SMC_STEP + 1, dx = Math.abs(hx - px);
        if (dx > R) continue;
        const base = smcBase(s, j), prof = base - s.h[j];
        if (py < prof - 12 || py > base + 5) continue;
        const rm = s.h[j] * k * (1 - dx / R) * 0.75;
        if (rm < 0.04) continue;
        s.h[j] -= rm;
        if (emit < 16 && Math.random() < rm * 0.9 && SM.flakes.length < 700) {
          emit++;
          const f = smfMake(hx, prof - 1, false);
          f.size = 2 + Math.random() * 2.6; f.type = 0; f.px = f.y;
          f.vx = vx * (0.18 + Math.random() * 0.2) + (Math.random() - 0.5) * 50; f.vy = vy * (0.18 + Math.random() * 0.2) - 30 - Math.random() * 70;
          SM.flakes.push(f);
        }
      }
    }
  }
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  for (const f of SM.flakes) {
    let t = ((f.x - ax) * dx + (f.y - ay) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const qx = ax + dx * t - f.x, qy = ay + dy * t - f.y, d = Math.hypot(qx, qy);
    if (d > 26) continue;
    const w = (1 - d / 26) * 0.3;
    f.vx = Math.max(-500, Math.min(500, f.vx + vx * w)); f.vy = Math.max(-400, Math.min(500, f.vy + vy * w));
  }
}
