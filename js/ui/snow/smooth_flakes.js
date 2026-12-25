'use strict';
function smHash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function smNoise(x) {
  const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f), a = smHash(i), b = smHash(i + 1);
  return a + (b - a) * t;
}
function smfSprites(dark) {
  const col = dark ? '255,255,255' : '128,164,214';
  const make = (sz, fn) => {
    const c = document.createElement('canvas'); c.width = c.height = sz * 3;
    const x = c.getContext('2d'); x.scale(3, 3); x.translate(sz / 2, sz / 2); fn(x, sz / 2); return c;
  };
  const dot = make(10, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(' + col + ',1)'); g.addColorStop(0.45, 'rgba(' + col + ',0.9)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 6.2832); x.fill(); });
  const soft = make(20, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(' + col + ',0.75)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 6.2832); x.fill(); });
  const star = make(24, (x, r) => {
    x.strokeStyle = 'rgba(' + col + ',0.95)'; x.lineWidth = 1.15; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      x.save(); x.rotate(k * Math.PI / 3);
      x.beginPath(); x.moveTo(0, 0); x.lineTo(r * 0.86, 0);
      x.moveTo(r * 0.5, 0); x.lineTo(r * 0.72, r * 0.2); x.moveTo(r * 0.5, 0); x.lineTo(r * 0.72, -r * 0.2);
      x.stroke(); x.restore();
    }
  });
  const hex = make(20, (x, r) => {
    x.strokeStyle = 'rgba(' + col + ',0.9)'; x.lineWidth = 1.1; x.lineJoin = 'round';
    x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); } x.closePath(); x.stroke();
    x.fillStyle = 'rgba(' + col + ',0.35)'; x.fill();
    x.beginPath(); x.arc(0, 0, r * 0.12, 0, 6.2832); x.fillStyle = 'rgba(' + col + ',1)'; x.fill();
  });
  const needle = make(20, (x, r) => {
    x.strokeStyle = 'rgba(' + col + ',0.9)'; x.lineWidth = 1.2; x.lineCap = 'round';
    x.beginPath(); x.moveTo(-r * 0.6, 0); x.lineTo(r * 0.6, 0); x.moveTo(0, -r * 0.6); x.lineTo(0, r * 0.6); x.stroke();
  });
  return [dot, soft, star, hex, needle];
}
function smfMake(x, y, amb) {
  const r = Math.random(), type = r < 0.42 ? 0 : r < 0.6 ? 1 : r < 0.8 ? 2 : r < 0.93 ? 3 : 4;
  const size = type === 0 ? 2.4 + Math.random() * 2.8 : type === 1 ? 7 + Math.random() * 6 : type === 2 ? 8 + Math.random() * 7 : type === 3 ? 6 + Math.random() * 5 : 6 + Math.random() * 4;
  return { x, y, px: y, vx: 0, vy: 20, size, type, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 1.6, ph: Math.random() * 6.28, fr: 0.5 + Math.random() * 1.1, am: 6 + Math.random() * 16, ty: 18 + size * 2.6 + Math.random() * 14, al: type === 1 ? 0.55 + Math.random() * 0.3 : 0.7 + Math.random() * 0.3, amb };
}
function smfTarget() { return Math.max(40, Math.min(220, SM.w * SM.h / 8500)); }
function smfPrefill() {
  SM.flakes.length = 0;
  const n = smfTarget() * 0.9 | 0;
  for (let i = 0; i < n; i++) SM.flakes.push(smfMake(Math.random() * SM.w, Math.random() * SM.h, true));
}
function smfStep(dt) {
  const F = SM.flakes, t = performance.now() / 1000;
  let amb = 0;
  for (const f of F) if (f.amb) amb++;
  const tgt = smfTarget();
  if (amb < tgt) {
    SM.acc += dt * tgt / 22 * (amb < tgt * 0.6 ? 3 : 1);
    while (SM.acc >= 1) { SM.acc -= 1; F.push(smfMake(Math.random() * (SM.w + 80) - 40, -12, true)); }
  }
  const k1 = Math.min(1, dt * 2.2), k2 = Math.min(1, dt * 1.6);
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    f.vx += (Math.sin(t * f.fr + f.ph) * f.am + SM.wind * (0.4 + f.size * 0.05) - f.vx) * k1;
    f.vy += (f.ty + Math.cos(t * f.fr * 0.8 + f.ph) * 5 - f.vy) * k2;
    f.px = f.y; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
    if (f.y > SM.h + 12 || f.x < -60 || f.x > SM.w + 60 || smcHit(f)) { F[i] = F[F.length - 1]; F.pop(); }
  }
}
function smfDraw(cx) {
  const d = SM.dpr, S = SM.spr;
  for (const f of SM.flakes) {
    if (f.y < -14) continue;
    const c = Math.cos(f.rot) * d, s = Math.sin(f.rot) * d;
    cx.setTransform(c, s, -s, c, f.x * d, f.y * d);
    cx.globalAlpha = f.al;
    const z = f.size * (f.type === 0 ? 1.6 : 1);
    cx.drawImage(S[f.type], -z / 2, -z / 2, z, z);
  }
  cx.globalAlpha = 1; cx.setTransform(1, 0, 0, 1, 0, 0);
}
