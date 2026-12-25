'use strict';

function simWorkerMain() {
  let overflow = false, w = null, fs = null, running = false, tps = 1, acc = 0, last = 0, flushedAt = 0, ticks = 0, gap = 30;
  const pending = [];
  const out = {
    n: 0, cap: 65536, cx: new Int32Array(65536), cy: new Int32Array(65536), idx: new Uint16Array(65536), val: new Float64Array(65536),
    grow() {
      this.cap *= 2;
      const x = new Int32Array(this.cap), y = new Int32Array(this.cap), i = new Uint16Array(this.cap), v = new Float64Array(this.cap);
      x.set(this.cx); y.set(this.cy); i.set(this.idx); v.set(this.val); this.cx = x; this.cy = y; this.idx = i; this.val = v;
    }
  };
  const touch = c => {
    if (c.dg === w.dgen) return;
    c.dg = w.dgen; (c.sh || (c.sh = new Float64Array(1024))).set(c.st); pending.push(c);
  };
  const collectOld = () => {
    for (let j = 0; j < pending.length; j++) {
      const c = pending[j], st = c.st, sh = c.sh;
      for (let i = 0; i < 1024; i++) {
        if (st[i] === sh[i]) continue;
        if (out.n === out.cap) out.grow();
        out.cx[out.n] = c.cx; out.cy[out.n] = c.cy; out.idx[out.n] = i; out.val[out.n] = st[i]; out.n++;
      }
    }
    pending.length = 0; w.dgen++;
  };
  const flush = () => {
    const f0 = performance.now();
    if (fs) fs.collect(out); else collectOld();
    const n = out.n, cx = out.cx.slice(0, n), cy = out.cy.slice(0, n), idx = out.idx.slice(0, n), val = out.val.slice(0, n);
    out.n = 0;
    postMessage({ cmd: 'delta', cx, cy, idx, val, tick: fs ? fs.tick : w.tick, rng: fs ? fs.rng : w.rng, ticks }, [cx.buffer, cy.buffer, idx.buffer, val.buffer]);
    ticks = 0; flushedAt = performance.now(); gap = Math.max(30, (flushedAt - f0) * 4);
  };
  const leaveFlat = () => {
    if (!fs) return;
    flush(); fs.writeBack(w); fs = null; w.track = pending;
  };
  const enterFlat = () => {
    if (pending.length) { pending.length = 0; }
    fs = FlatSim.compile(w);
    if (fs) w.track = null; else w.track = pending;
  };
  const stepOne = () => {
    if (fs) {
      if (!fs.step()) { leaveFlat(); enterFlat(); if (fs && !fs.step()) { leaveFlat(); w.step(); } }
    } else w.step();
    ticks++;
    if ((fs && fs.ovf) || w.ovf) { overflow = true; running = false; }
  };
  const loop = () => {
    if (!running) return;
    const t0 = performance.now();
    if (tps === Infinity) {
      while (performance.now() - t0 < 25) { for (let k = 0; k < 4; k++) stepOne(); }
    } else {
      acc += Math.min(100, t0 - last) * tps / 1000; last = t0;
      const cap = Math.max(3, tps * 0.2); if (acc > cap) acc = cap;
      while (acc >= 1 && performance.now() - t0 < 25) { stepOne(); acc--; }
    }
    if (overflow) { flush(); postMessage({ cmd: 'stopped', big: true }); return; }
    if (performance.now() - flushedAt >= gap && (ticks || (!fs && pending.length))) flush();
    setTimeout(loop, tps !== Infinity && acc < 1 ? 4 : 0);
  };
  const edit = (m) => {
    leaveFlat();
    const c0 = w.getChunk(m.x >> 5, m.y >> 5, false); if (c0) touch(c0);
    if (m.cmd === 'type') w.setType(m.x, m.y, m.t, m.d); else w.setStones(m.x, m.y, m.s);
    const c = w.getChunk(m.x >> 5, m.y >> 5, false); if (c && !c0) { c.sh = new Float64Array(1024); c.dg = w.dgen; pending.push(c); }
    enterFlat();
  };
  onmessage = e => {
    const m = e.data;
    if (m.cmd === 'init') {
      w = new World(); w.fromData(m.data); w.recOn = false; w.noBig = true; enterFlat();
      postMessage({ cmd: 'ready' });
    } else if (m.cmd === 'run') {
      tps = m.tps; if (!running) { running = true; last = performance.now(); acc = 0; flushedAt = last; loop(); }
    } else if (m.cmd === 'type' || m.cmd === 'stones') {
      edit(m);
    } else if (m.cmd === 'stop') {
      running = false; flush(); postMessage({ cmd: 'stopped' });
    }
  };
}
