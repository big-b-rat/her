/* how you answer her: you tap (or click) one of the answers. She keeps how long you took, what you touched first, and where your cursor set off to */
'use strict';
const UI = { active: null };
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }
const hitR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function choose(options, o) {
  o = o || {};
  return new Promise(res => {
    const t0 = now(), n = options.length, labs = options.map(l => l.toUpperCase()), maxL = Math.max(...labs.map(l => l.length));
    const st = { hover: -1, last: -1, first: -1, lean: -1, back: 0, misses: 0, done: false, picked: -1, hl: -1, start: B.ptr ? { x: B.ptr.x, y: B.ptr.y } : null, touched: false };
    /* a row if the answers fit side by side, otherwise a stack; always at the bottom, where the thumb is */
    const geo = () => {
      const rects = [], colW = S.wrapCols * S.cw, h = snap(S.lh * 1.5), bottom = S.H - S.lh * 1.4, phone = S.W < 600;
      if (n > 4) { const per = phone ? 5 : n, gap = S.s * 2, w = snap((Math.min(colW, S.W - S.mx * 2) - gap * (per - 1)) / per), rowsN = Math.ceil(n / per), x0 = snap((S.W - (w * per + gap * (per - 1))) / 2);
        for (let i = 0; i < n; i++) rects.push({ x: x0 + (i % per) * (w + gap), y: snap(bottom - (rowsN - Math.floor(i / per)) * (h + gap)), w, h }); return rects; }
      const w = (maxL + 2 + (o.deco ? 6 : 0)) * S.cw, gap = S.cw * (phone ? 1 : 3), total = n * w + (n - 1) * gap;
      if (!phone && total <= S.W * .92) { const x0 = snap((S.W - total) / 2), y = snap(S.H * .68 - h / 2); for (let i = 0; i < n; i++) rects.push({ x: x0 + i * (w + gap), y, w, h }); return rects; }
      const sw = phone ? colW : Math.max(w, S.cw * 14), sx = phone ? S.mx : snap((S.W - sw) / 2), g2 = snap(S.lh * .4);
      for (let i = 0; i < n; i++) rects.push({ x: sx, y: snap(bottom - (n - i) * h - (n - 1 - i) * g2), w: sw, h }); return rects;
    };
    let R = geo(); const onResize = () => { R = geo(); }; bus.on('resize', onResize);
    UI.active = { kind: 'choose', options, rects: () => R, sync: !!o.sync };
    const hit = (x, y) => R.findIndex(r => hitR({ x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 }, x, y));
    const enter = i => { st.hover = i; if (i < 0 || i === st.last) return; if (st.last >= 0) st.back++; if (st.first < 0) st.first = i; st.last = i; };
    function finish(i, timedOut) {
      if (st.done) return; st.done = true; st.picked = i; UI.active = null;
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('click', click); removeEventListener('keydown', key);
      const first = st.first >= 0 ? st.first : st.lean >= 0 ? st.lean : i;
      const r = { i, label: options[i], ms: now() - t0, first, back: Math.max(0, st.back - (first !== i ? 1 : 0)), restarts: 0, misses: st.misses, timedOut: !!timedOut, touched: st.touched };
      r.wentOtherFirst = n > 1 && first !== i; r.slow = r.ms > 8000; r.hesitant = r.wentOtherFirst || r.back >= 1;
      if (o.sync) { try { o.sync(r); } catch (e) { console.error(e); } }
      ST.slides.push({ q: o.id || options.join('/'), i, ms: Math.round(r.ms), first, back: r.back, opts: options });
      if (r.hesitant) ST.backtracks += r.back + (r.wentOtherFirst ? 1 : 0);
      if (r.slow) ST.slow++;
      fileAdd((o.id || 'q') + ':' + options[i] + ' ' + Math.round(r.ms) + 'ms');
      setTimeout(() => { off(); res(r); }, 300);                 /* your answer stays lit for a moment */
    }
    function down(e) { if (st.done) return; st.touched = true; const i = hit(e.clientX, e.clientY); if (i < 0) st.misses++; enter(i); }
    function move(e) { if (st.done) return; const i = hit(e.clientX, e.clientY); if (e.pointerType !== 'touch' || e.buttons || e.pressure > 0) enter(i);
      /* laptop: which answer the cursor set off toward, before it arrived anywhere */
      if (!coarse && st.lean < 0 && st.start) { const dx = e.clientX - st.start.x, dy = e.clientY - st.start.y, d = Math.hypot(dx, dy);
        if (d > 110) { let b = -1, bd = 9; R.forEach((r, k) => { const vx = r.x + r.w / 2 - st.start.x, vy = r.y + r.h / 2 - st.start.y, c = Math.acos(clamp((dx * vx + dy * vy) / (d * Math.hypot(vx, vy) || 1), -1, 1)); if (c < bd) { bd = c; b = k; } }); st.lean = bd < .5 ? b : -2; } }
      if (!st.start) st.start = { x: e.clientX, y: e.clientY }; }
    /* a permission has to be asked inside a real tap, so those answers wait for the click itself */
    function up(e) { if (st.done || o.sync) return; const i = hit(e.clientX, e.clientY); if (i >= 0) finish(i); else st.hover = -1; }
    function click(e) { if (st.done) return; const i = hit(e.clientX, e.clientY); if (i >= 0) finish(i); }
    function key(e) { if (st.done) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1; st.hl = clamp(st.hl < 0 ? (d < 0 ? n - 1 : 0) : st.hl + d, 0, n - 1); e.preventDefault(); }
      else if ((e.key === 'Enter' || e.key === ' ') && st.hl >= 0) { st.touched = true; finish(st.hl); } }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('click', click); addEventListener('keydown', key);
    if (o.timeout) setTimeout(() => { if (!st.done && !st.touched) finish(o.autoIndex || 0, true); }, FAST ? 400 : o.timeout);
    const born = now();
    const off = layer(() => {
      /* the answers type themselves in, one after another */
      R.forEach((r, i) => { const age = now() - born - i * 90; if (age < 0) return;
        const on = st.picked === i || (st.picked < 0 && (st.hover === i || st.hl === i)), gone = st.picked >= 0 && st.picked !== i;
        box(r.x, r.y, r.w, r.h, on, gone ? C.faint : C.ink);
        const shown = Math.min(labs[i].length, Math.floor(age / 22));
        text(labs[i].slice(0, shown), r.x + r.w / 2 - labs[i].length * S.cw / 2, r.y + r.h / 2 + 4.5 * S.s, { col: on ? C.bg : gone ? C.faint : C.ink });
        if (o.deco) o.deco(i, r, on, gone); });
    });
  });
}

/* press and hold: for as long as she can watch */
function hold(o) {
  o = o || {};
  return new Promise(res => {
    const r = snap(Math.min(S.W * .42, S.lh * 4)), c = { x: S.W / 2, y: S.H * (o.y || 0.66) }; let t = null, done = false, moves = 0, last = null;
    UI.active = { kind: 'hold', c };
    const down = e => { if (done || Math.abs(e.clientX - c.x) > r * .7 || Math.abs(e.clientY - c.y) > r * .7) return; t = now(); last = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    const move = e => { if (t === null) return; if (Math.hypot(e.clientX - last.x, e.clientY - last.y) > 3) { moves++; last = { x: e.clientX, y: e.clientY }; } };
    const up = () => { if (t === null || done) return; done = true; UI.active = null; const ms = now() - t; off(); cv.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      fileAdd('held ' + Math.round(ms) + 'ms'); res({ ms, moves }); };
    cv.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    if (o.timeout) setTimeout(() => { if (t === null && !done) { done = true; UI.active = null; off(); cv.removeEventListener('pointerdown', down); res({ ms: 0, moves: 0, never: true }); } }, FAST ? 500 : o.timeout);
    const off = layer(() => {
      const held = t !== null, x = c.x - r / 2, y = c.y - r / 2;
      box(x, y, r, r, false, held ? C.hot : C.ink);
      if (held) { /* it fills while you hold, and she counts */
        const sec = (now() - t) / 1000, rowsN = Math.floor(r / S.s) - 4, fill = Math.min(rowsN, Math.floor(sec * 3)); ctx.fillStyle = C.ink;
        for (let k = 0; k < fill; k += 2) ctx.fillRect(snap(x) + 2 * S.s, snap(y + r) - (k + 3) * S.s, snap(r) - 4 * S.s, S.s);
        text(String(Math.floor(sec)).padStart(2, '0'), c.x, y - S.lh * .4, { center: true, col: C.hot }); }
      else if (Math.floor(S.t / 500) % 2) { ctx.fillStyle = C.ink; ctx.fillRect(snap(c.x - S.s * 2), snap(c.y - S.s * 2), S.s * 4, S.s * 4); }
    });
  });
}

/* typing: the secret, the name. Stays on this device. */
const ti = document.getElementById('ti');
function typeIn(o) {
  o = o || {};
  return new Promise(res => {
    ti.value = ''; let dels = 0, maxLen = 0, first = null, done = false, lastT = now();
    UI.active = { kind: 'type' };
    const t0 = now();
    const inp = e => { lastT = now(); if (first === null) first = now(); if (e.inputType && e.inputType.indexOf('delete') === 0) dels++; maxLen = Math.max(maxLen, ti.value.length); };
    const kd = e => { if (e.key === 'Enter') { e.preventDefault(); end(); } };
    const end = () => { if (done) return; done = true; UI.active = null; ti.removeEventListener('input', inp); ti.removeEventListener('keydown', kd); ti.blur(); off();
      const v = ti.value.trim(); res({ text: v, dels, shrank: maxLen > v.length + 2, ms: now() - t0, wait: first ? first - t0 : null }); };
    ti.addEventListener('input', inp); ti.addEventListener('keydown', kd);
    try { ti.focus({ preventScroll: true }); } catch (e) { ti.focus(); }
    const tick = setInterval(() => { if (done) { clearInterval(tick); return; } const idle = now() - lastT;
      if ((!ti.value && idle > (FAST ? 600 : 22000)) || (ti.value && idle > (FAST ? 600 : 14000))) { clearInterval(tick); end(); } }, 300);
    const tapToType = () => { if (!done) try { ti.focus({ preventScroll: true }); } catch (x) {} };
    cv.addEventListener('click', tapToType);
    const row = Math.max(6, Math.round(S.N * .42));
    const off0 = layer(() => {
      const v = ti.value.slice(-(S.wrapCols - 3)), blink = Math.floor(S.t / 450) % 2, y = rowY(row) + BASE * S.s;
      text('> ' + v + (blink ? '_' : ''), S.mx, y, { col: C.hot }); ctx.fillStyle = C.mid; ctx.fillRect(S.mx, rowY(row + 1), S.wrapCols * S.cw, S.s);
    });
    const off = () => { off0(); cv.removeEventListener('click', tapToType); };
  });
}

/* drawing yourself: kept for the portrait */
function drawPad(o) {
  o = o || {};
  return new Promise(res => {
    const pad = { x: S.mx, y: snap(S.H * .4), w: S.wrapCols * S.cw, h: snap(S.H * .44) };
    const strokes = []; let cur = null, firstY = null, lastT = now(), done = false, firstAt = null;
    UI.active = { kind: 'draw', box: pad };
    const down = e => { if (done || !hitR(pad, e.clientX, e.clientY)) return; cur = [[e.clientX, e.clientY]]; strokes.push(cur); if (firstY === null) { firstY = (e.clientY - pad.y) / pad.h; firstAt = now(); } lastT = now(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    const move = e => { if (!cur) return; cur.push([clamp(e.clientX, pad.x, pad.x + pad.w), clamp(e.clientY, pad.y, pad.y + pad.h)]); lastT = now(); };
    const up = () => { cur = null; lastT = now(); };
    cv.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
    const tick = setInterval(() => { if (done) return; const idle = now() - lastT;
      if ((!strokes.length && idle > (FAST ? 600 : 20000)) || (strokes.length && !cur && idle > (FAST ? 600 : 4500))) end(); }, 250);
    const end = () => { done = true; UI.active = null; clearInterval(tick); off(); cv.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      let img = null; if (strokes.length) { const c = document.createElement('canvas'); c.width = 64; c.height = Math.round(64 * pad.h / pad.w); const x = c.getContext('2d'); x.strokeStyle = '#ff2e8e'; x.lineWidth = 2;
        strokes.forEach(s => { x.beginPath(); s.forEach((p, i) => { const px = (p[0] - pad.x) / pad.w * c.width, py = (p[1] - pad.y) / pad.h * c.height; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); }); img = c.toDataURL(); }
      res({ strokes: strokes.length, firstY, ms: firstAt ? lastT - firstAt : 0, img }); };
    const off = layer(() => {
      box(pad.x, pad.y, pad.w, pad.h, false, C.dim); ctx.fillStyle = C.ink;
      strokes.forEach(s => { for (let i = 0; i < s.length; i++) { const a = s[Math.max(0, i - 1)], b = s[i], d = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / S.s));
        for (let k = 0; k <= d; k++) ctx.fillRect(snap(lerp(a[0], b[0], k / d)), snap(lerp(a[1], b[1], k / d)), S.s * 2, S.s * 2); } });
    });
  });
}
