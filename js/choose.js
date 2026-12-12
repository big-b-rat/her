/* every choice is a slide: your thumb or cursor travels from the bottom to an answer, and the path shows where you went first */
'use strict';
const UI = { active: null };
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }

function choose(options, o) {
  o = o || {};
  return new Promise(res => {
    const t0 = now(); const n = options.length;
    const st = { drag: null, k: { x: 0, y: 0 }, home: { x: 0, y: 0 }, path: [], nearest: -1, first: -1, back: 0, restarts: 0, maxDev: 0, hl: -1, done: false, touched: false, auto: null };
    /* lay the answers out so they always fit: big type if there's room, smaller if not, spaced by their real widths */
    const geo = () => {
      const y = S.H * (o.y || 0.66), labs = options.map(l => l.toUpperCase()), avail = S.W - 24;
      let sz = S.F, cw = S.cw, gap = Math.max(cw * 2, 18);
      const total = (c, g) => labs.reduce((a, l) => a + l.length * c, 0) + g * (n - 1);
      if (total(cw, gap) > avail) { sz = S.fF; cw = S.fcw; gap = Math.max(cw * 1.4, 12); }
      if (total(cw, gap) > avail) { gap = Math.max(6, (avail - total(cw, 0)) / Math.max(1, n - 1)); }
      let xs;
      if (n === 1) xs = [S.W / 2];
      else { const want = n === 2 ? S.W * .62 : S.W * .8, tw = total(cw, gap), stretch = Math.max(0, (Math.min(want, avail) - tw) / (n - 1));
        let x = S.W / 2 - (tw + stretch * (n - 1)) / 2; xs = labs.map(l => { const c = x + l.length * cw / 2; x += l.length * cw + gap + stretch; return c; }); }
      return { y, xs, sz, home: { x: S.W / 2, y: S.H * (o.homeY || 0.88) }, r: Math.max(30, Math.min(S.F * 1.6, (n > 1 ? (xs[1] - xs[0]) * .55 : 99))) };
    };
    let G = geo(); st.k = { ...G.home };
    UI.active = { kind: 'choose', options, geo: () => G, st };
    const onResize = () => { G = geo(); if (!st.drag) st.k = { ...G.home }; }; bus.on('resize', onResize);
    const near = (x, y) => { let b = -1, bd = 1e9; G.xs.forEach((ox, i) => { const d = Math.hypot(x - ox, y - G.y); if (d < bd) { bd = d; b = i; } }); return [b, bd]; };
    const toward = x => { let b = 0, bd = 1e9; G.xs.forEach((ox, i) => { const d = Math.abs(x - ox); if (d < bd) { bd = d; b = i; } }); return b; };
    const prog = y => clamp((G.home.y - y) / (G.home.y - G.y), 0, 1);
    function track(x, y) {
      st.path.push([x, y, now() - t0]); st.k = { x, y };
      const p = prog(y);
      if (p > .18) { const tw = toward(x), dx = Math.abs(x - G.home.x), span = Math.max(1, Math.abs(G.xs[n - 1] - G.xs[0]));
        /* where you went first: only once your hand clearly leans one way (straight up decides nothing, unless an answer sits straight above) */
        if (st.first < 0 && ((p > .3 && (dx > span * .14 || n % 2 === 1)) || p > .6)) st.first = tw;
        if (st.nearest >= 0 && tw !== st.nearest && Math.abs(x - G.xs[st.nearest]) > G.r) st.back++; st.nearest = tw; }
      if (n === 1) { const dx = Math.abs(x - G.xs[0]) / (S.W / 2); st.maxDev = Math.max(st.maxDev, dx); }
    }
    function finish(i, timedOut) {
      if (st.done) return; st.done = true; off(); offR(); UI.active = null;
      cv.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key);
      const r = { i, label: options[i], ms: now() - t0, first: st.first < 0 ? i : st.first, back: st.back, restarts: st.restarts, dev: st.maxDev, timedOut: !!timedOut, path: st.path, touched: st.touched };
      r.wentOtherFirst = n > 1 && r.first !== i; r.slow = r.ms > 7000; r.hesitant = r.back >= 1 || r.restarts >= 1 || r.wentOtherFirst;
      if (o.sync) { try { o.sync(r); } catch (e) { console.error(e); } }
      ST.slides.push({ q: o.id || options.join('/'), i, ms: Math.round(r.ms), first: r.first, back: r.back, restarts: r.restarts });
      if (r.hesitant) { ST.backtracks += r.back + r.restarts + (r.wentOtherFirst ? 1 : 0); tear(.35, 420); }
      if (r.slow) ST.slow++;
      fileAdd((o.id || 'q') + ':' + options[i] + ' ' + Math.round(r.ms) + 'ms');
      setTimeout(() => res(r), 120);
    }
    function down(e) {
      if (st.done || st.auto) return; const d = Math.hypot(e.clientX - st.k.x, e.clientY - st.k.y);
      if (d > G.r * 1.6) return;
      st.drag = e.pointerId; st.touched = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      track(e.clientX, e.clientY); e.preventDefault();
    }
    function move(e) { if (st.drag !== e.pointerId) return; track(e.clientX, clamp(e.clientY, G.y - G.r, G.home.y + 10)); }
    function up(e) {
      if (st.drag !== e.pointerId) return; st.drag = null;
      const [b, d] = near(st.k.x, st.k.y);
      if (d < G.r * 1.15) { st.k = { x: G.xs[b], y: G.y }; finish(b); return; }
      if (prog(st.k.y) > .12) st.restarts++;          /* let go halfway: back to the start, and she counted it */
      st.k = { ...G.home };
    }
    function key(e) {
      if (st.done) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { st.hl = clamp((st.hl < 0 ? (e.key === 'ArrowLeft' ? n : -1) : st.hl) + (e.key === 'ArrowLeft' ? -1 : 1), 0, n - 1); e.preventDefault(); }
      else if ((e.key === 'Enter' || e.key === ' ') && st.hl >= 0) { st.touched = true; finish(st.hl); }
    }
    cv.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key);
    const offR = () => {};
    /* nothing for a while: her dot does it for you */
    if (o.timeout) setTimeout(() => { if (st.done || st.touched) return; const target = o.autoIndex || 0; st.auto = { t0: now(), from: { ...st.k }, to: { x: G.xs[target], y: G.y } };
      setTimeout(() => finish(target, true), 1400); }, FAST ? 400 : o.timeout);
    const off = layer(() => {
      if (st.auto) { const p = clamp((now() - st.auto.t0) / 1300, 0, 1), e = p * p * (3 - 2 * p); st.k = { x: lerp(st.auto.from.x, st.auto.to.x, e), y: lerp(st.auto.from.y, st.auto.to.y, e) }; }
      const engaged = st.drag !== null || st.auto, cwl = G.sz === S.F ? S.cw : S.fcw, h = Math.round(G.sz * 1.6);
      /* the tracks: from the handle to each answer */
      ctx.strokeStyle = C.dim; ctx.lineWidth = 1; ctx.setLineDash([2, 6]);
      G.xs.forEach(x => { ctx.beginPath(); ctx.moveTo(G.home.x, G.home.y); ctx.lineTo(x, G.y + h / 2); ctx.stroke(); }); ctx.setLineDash([]);
      /* your path so far */
      if (st.path.length > 1) { ctx.fillStyle = C.mid; for (let j = 0; j < st.path.length; j += 2) ctx.fillRect(st.path[j][0] - 1, st.path[j][1] - 1, 2, 2); }
      /* the answers: boxes; the one you're heading for inverts */
      const heading = engaged && prog(st.k.y) > .18 ? toward(st.k.x) : -1;
      options.forEach((lab, i) => { const L = lab.toUpperCase(), pad = Math.min(cwl * .8, n > 1 ? Math.max(3, (G.xs[1] - G.xs[0]) * .04) : cwl), w = Math.round(L.length * cwl + pad * 2), x = Math.round(G.xs[i] - w / 2), y = Math.round(G.y - h / 2);
        const on = st.hl === i || heading === i;
        ctx.fillStyle = on ? C.ink : C.bg; ctx.fillRect(x, y, w, h); if (!on) { ctx.strokeStyle = C.mid; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1); }
        text(L, G.xs[i], G.y + G.sz * .3, { center: true, sz: G.sz, col: on ? C.bg : C.ink }); });
      /* the handle */
      const s = Math.round(S.F * 1.1), pulse = engaged ? 1 : .6 + (Math.sin(S.t / 380) * .5 + .5) * .4;
      ctx.globalAlpha = pulse; ctx.fillStyle = C.ink; ctx.fillRect(st.k.x - s / 2, st.k.y - s / 2, s, s); ctx.globalAlpha = 1;
      if (!engaged) { ctx.strokeStyle = C.mid; ctx.strokeRect(st.k.x - s / 2 - 4.5, st.k.y - s / 2 - 4.5, s + 9, s + 9); }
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
