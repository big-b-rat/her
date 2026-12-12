/* every choice is a slide: your thumb or cursor travels from the bottom to an answer, and the path shows where you went first */
'use strict';
const UI = { active: null };
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }

function choose(options, o) {
  o = o || {};
  return new Promise(res => {
    const t0 = now(), n = options.length, labs = options.map(l => l.toUpperCase()), maxL = Math.max(...labs.map(l => l.length));
    const st = { hover: -1, last: -1, first: -1, lean: -1, back: 0, misses: 0, done: false, picked: -1, hl: -1, start: B.ptr ? { x: B.ptr.x, y: B.ptr.y } : null, touched: false };
    /* phone: a stack of full-width buttons in the thumb zone. laptop: a row, spread out, so the cursor has to travel */
    const geo = () => {
      const rects = [], stack = coarse && n <= 4 && maxL > 2;
      if (stack) { const w = S.wrapCols * S.cw, h = Math.round(S.lh * 2.1), gap = Math.round(S.lh * .45), top = S.H * .9 - n * h - (n - 1) * gap;
        for (let i = 0; i < n; i++) rects.push({ x: S.mx, y: top + i * (h + gap), w, h, sz: S.F }); }
      else { const avail = coarse ? S.W - S.mx * 2 : Math.min(S.W * .78, 1100), gap = n > 4 ? 6 : coarse ? 10 : Math.max(24, avail * .06);
        let w = (avail - gap * (n - 1)) / n, sz = S.F; if (maxL * S.cw + S.cw > w) sz = S.fF; if (!coarse) w = Math.min(w, Math.max(maxL * S.cw + S.cw * 4, 120));
        const span = coarse ? avail : Math.min(avail, n === 1 ? w : n === 2 ? S.W * .46 : avail), step = n > 1 ? (span - w) / (n - 1) : 0, x0 = (S.W - span) / 2, h = Math.round(S.lh * 2.1), y = S.H * .66 - h / 2;
        for (let i = 0; i < n; i++) rects.push({ x: x0 + i * step, y, w, h, sz }); }
      return rects;
    };
    let G = geo(); const onResize = () => { G = geo(); }; bus.on('resize', onResize);
    UI.active = { kind: 'choose', options, rects: () => G, sync: !!o.sync };
    const hit = (x, y) => G.findIndex(r => x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 4 && y <= r.y + r.h + 4);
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
      setTimeout(() => { off(); res(r); }, 260);                 /* the answer stays lit for a moment: you see what you gave */
    }
    function down(e) { if (st.done) return; st.touched = true; const i = hit(e.clientX, e.clientY); if (i < 0) st.misses++; enter(i); }
    function move(e) { if (st.done) return; const i = hit(e.clientX, e.clientY); if (e.pointerType !== 'touch' || e.buttons || e.pressure > 0) enter(i);
      /* laptop: which answer the cursor set off toward, before it arrived anywhere */
      if (!coarse && st.lean < 0 && st.start) { const dx = e.clientX - st.start.x, dy = e.clientY - st.start.y, d = Math.hypot(dx, dy);
        if (d > 110) { let b = -1, bd = 9; G.forEach((r, k) => { const vx = r.x + r.w / 2 - st.start.x, vy = r.y + r.h / 2 - st.start.y, c = Math.acos(clamp((dx * vx + dy * vy) / (d * Math.hypot(vx, vy) || 1), -1, 1)); if (c < bd) { bd = c; b = k; } }); st.lean = bd < .5 ? b : -2; } }
      if (!st.start) st.start = { x: e.clientX, y: e.clientY }; }
    /* a permission has to be asked inside a real tap, so those answers wait for the click itself */
    function up(e) { if (st.done || o.sync) return; const i = hit(e.clientX, e.clientY); if (i >= 0) finish(i); else st.hover = -1; }
    function click(e) { if (st.done) return; const i = hit(e.clientX, e.clientY); if (i >= 0) finish(i); }
    function key(e) { if (st.done) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') { const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1; st.hl = clamp(st.hl < 0 ? (d < 0 ? n - 1 : 0) : st.hl + d, 0, n - 1); e.preventDefault(); }
      else if ((e.key === 'Enter' || e.key === ' ') && st.hl >= 0) { st.touched = true; finish(st.hl); } }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('click', click); addEventListener('keydown', key);
    if (o.timeout) setTimeout(() => { if (!st.done && !st.touched) finish(o.autoIndex || 0, true); }, FAST ? 400 : o.timeout);
    const born = now();
    const off = layer(() => {
      const a = clamp((now() - born) / 250, 0, 1);
      G.forEach((r, i) => { const on = st.picked === i || (st.picked < 0 && (st.hover === i || st.hl === i)), x = Math.round(r.x), y = Math.round(r.y), w = Math.round(r.w), h = Math.round(r.h);
        ctx.globalAlpha = a; ctx.fillStyle = on ? C.ink : C.bg; ctx.fillRect(x, y, w, h); if (!on) { ctx.strokeStyle = st.picked >= 0 ? C.dim : C.ink; ctx.lineWidth = 1.5; ctx.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5); } ctx.globalAlpha = 1;
        text(labs[i], x + w / 2, y + h / 2 + r.sz * .3, { center: true, sz: r.sz, col: on ? C.bg : st.picked >= 0 ? C.dim : C.ink, a }); });
    });
  });
}

/* press and hold: for as long as she can watch */
function hold(o) {
  o = o || {};
  return new Promise(res => {
    const c = { x: S.W / 2, y: S.H * (o.y || 0.7) }, r = Math.max(40, S.F * 2); let t = null, done = false, moves = 0, last = null;
    UI.active = { kind: 'hold', c };
    const down = e => { if (done || Math.hypot(e.clientX - c.x, e.clientY - c.y) > r * 1.5) return; t = now(); last = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    const move = e => { if (t === null) return; if (Math.hypot(e.clientX - last.x, e.clientY - last.y) > 3) { moves++; last = { x: e.clientX, y: e.clientY }; } };
    const up = () => { if (t === null || done) return; done = true; UI.active = null; const ms = now() - t; off(); cv.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      fileAdd('held ' + Math.round(ms) + 'ms'); res({ ms, moves }); };
    cv.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
    if (o.timeout) setTimeout(() => { if (t === null && !done) { done = true; UI.active = null; off(); cv.removeEventListener('pointerdown', down); res({ ms: 0, moves: 0, never: true }); } }, FAST ? 500 : o.timeout);
    const off = layer(() => {
      const held = t !== null; const s = held ? r * (1 + Math.sin((now() - t) / 300) * .04) : r * (.92 + Math.sin(S.t / 500) * .05);
      ctx.strokeStyle = held ? C.hot : C.ink; ctx.lineWidth = 2; ctx.strokeRect(c.x - s / 2, c.y - s / 2, s, s);
      if (held) { ctx.globalAlpha = .25; ctx.fillStyle = C.ink; ctx.fillRect(c.x - s / 2, c.y - s / 2, s, s); ctx.globalAlpha = 1; }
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
    const tapToType = e => { if (!done) try { ti.focus({ preventScroll: true }); } catch (x) {} };
    cv.addEventListener('pointerdown', tapToType);
    const off0 = layer(() => {
      const v = (o.mask ? ti.value.replace(/./g, '*') : ti.value).slice(-S.wrapCols + 2); const blink = Math.floor(S.t / 450) % 2;
      const y = S.H * (o.y || .56); text('> ' + v + (blink ? '_' : ' '), S.mx, y); ctx.fillStyle = C.mid; ctx.fillRect(S.mx, y + S.lh * .35, S.wrapCols * S.cw, 1);
    });
    const off = () => { off0(); cv.removeEventListener('pointerdown', tapToType); };
  });
}

/* drawing yourself: kept for the portrait */
function drawPad(o) {
  o = o || {};
  return new Promise(res => {
    const box = { x: S.W * .14, y: S.H * .44, w: S.W * .72, h: S.H * .34 };
    const strokes = []; let cur = null, firstY = null, lastT = now(), t0 = now(), done = false, firstAt = null;
    UI.active = { kind: 'draw', box };
    const inBox = e => e.clientX > box.x && e.clientX < box.x + box.w && e.clientY > box.y && e.clientY < box.y + box.h;
    const down = e => { if (done || !inBox(e)) return; cur = [[e.clientX, e.clientY]]; strokes.push(cur); if (firstY === null) { firstY = (e.clientY - box.y) / box.h; firstAt = now(); } lastT = now(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    const move = e => { if (!cur) return; cur.push([clamp(e.clientX, box.x, box.x + box.w), clamp(e.clientY, box.y, box.y + box.h)]); lastT = now(); };
    const up = () => { cur = null; lastT = now(); };
    cv.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
    const tick = setInterval(() => { if (done) return; const idle = now() - lastT;
      if ((!strokes.length && idle > (FAST ? 600 : 20000)) || (strokes.length && !cur && idle > (FAST ? 600 : 4500))) end(); }, 250);
    const end = () => { done = true; UI.active = null; clearInterval(tick); off(); cv.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      let img = null; if (strokes.length) { const c = document.createElement('canvas'); c.width = 96; c.height = 96 * box.h / box.w; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 2;
        strokes.forEach(s => { x.beginPath(); s.forEach((p, i) => { const px = (p[0] - box.x) / box.w * c.width, py = (p[1] - box.y) / box.h * c.height; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); }); img = c.toDataURL(); }
      res({ strokes: strokes.length, firstY, ms: firstAt ? lastT - firstAt : 0, img }); };
    const off = layer(() => {
      ctx.strokeStyle = C.faint; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.strokeRect(box.x, box.y, box.w, box.h); ctx.setLineDash([]);
      ctx.font = fontPx(S.fF); ctx.fillStyle = C.ink;
      strokes.forEach(s => { for (let i = 0; i < s.length; i += 1) ctx.fillText(GLY[(i * 7 + s.length) % GLY.length], s[i][0] - S.fcw / 2, s[i][1] + S.fF * .3); });
    });
  });
}
