/* the canvas you explore. Dark, mostly empty. Everyone who came before left their cursor where it last stood;
   the ones here now are still moving. Far out, a line. At the edge, a note she wrote before you came. */
'use strict';
const W = { pan: null, panned: 0, lastPan: 0, lastMove: now(), ptr: null, box: null, resist: 0, lag: { x: 0, y: 0 }, lagK: 1, dark: 0, maskK: -1 };
const mask = document.createElement('canvas');
/* the world is measured in character cells, so a phone and a laptop share one map */
const toCell = (px, py) => ({ x: px / S.cw, y: py / S.lh });
const toPx = (cx, cy) => ({ x: cx * S.cw, y: cy * S.lh });
const worldPtr = () => W.ptr ? { x: W.ptr.x + S.cam.x, y: W.ptr.y + S.cam.y } : { x: S.cam.x + S.W / 2, y: S.cam.y + S.H / 2 };
const moving = ms => now() - Math.max(W.lastMove, W.lastPan) < (ms || 600);
const idleFor = () => now() - Math.max(W.lastMove, W.lastPan);

/* things that are there before you are */
const FAR = { t: 'Seeing comes before words.', cx: 74, cy: -46 };
const NOTE = { t: 'You got here at ' + hm() + '. ' + ID + '.', x: 0, y: 0, col: C.mid };
const placeNote = () => { NOTE.x = S.W * 1.55; NOTE.y = rowY(Math.round(S.N * .42)) + BASE * S.s; };
placeNote(); S.notes.push(NOTE); bus.on('resize', placeNote);
/* just outside the window, so a bigger window finds her already there */
const EDGE = { t: 'I was already here.', x: 0, y: 0, col: C.mid, set: false };
function placeEdge() { if (EDGE.found) return; EDGE.x = S.cam.x + S.W + S.cw * 12; EDGE.y = S.cam.y + S.H * .5; }

/* ---------- moving around ---------- */
const canPan = () => !UI.active && !W.frozen;
cv.addEventListener('pointerdown', e => { unlockVoice(); if (!canPan()) return; W.pan = { x: e.clientX, y: e.clientY, cx: S.cam.tx, cy: S.cam.ty }; });
addEventListener('pointermove', e => {
  W.ptr = { x: e.clientX, y: e.clientY }; W.lastMove = now();
  if (W.pan && canPan()) { panTo(W.pan.cx - (e.clientX - W.pan.x), W.pan.cy - (e.clientY - W.pan.y)); }
}, { passive: true });
addEventListener('pointerup', () => { W.pan = null; });
addEventListener('touchend', unlockVoice, { passive: true });
addEventListener('wheel', e => { if (!canPan()) return; panTo(S.cam.tx + e.deltaX, S.cam.ty + e.deltaY); }, { passive: true });
addEventListener('keydown', e => { unlockVoice(); if (!canPan()) return; const d = S.lh * 2, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]; if (k) panTo(S.cam.tx + k[0], S.cam.ty + k[1]); });
const LIMIT = () => ({ x: S.cw * 160, y: S.lh * 110 });
function panTo(x, y) {
  const L = LIMIT(); x = clamp(x, -L.x, L.x); y = clamp(y, -L.y, L.y);
  /* boxed in: the view can't go far from where she wants it */
  if (W.box) { const b = W.box, dx = x - b.cx, dy = y - b.cy, d = Math.hypot(dx, dy);
    if (d > b.r) { const k = b.r / d; x = b.cx + dx * k; y = b.cy + dy * k; W.resist++; if (W.resist % 12 === 0) { tear(.35 + Math.min(.5, W.resist / 400), 260); bus.emit('resist'); } } }
  W.panned += Math.hypot(x - S.cam.tx, y - S.cam.ty); S.cam.tx = x; S.cam.ty = y; W.lastPan = now();
}

/* ---------- boxing in: the edges close, the view narrows and starts to follow you, your hand comes late ---------- */
function boxIn(ms) {
  W.box = { cx: S.cam.tx, cy: S.cam.ty, r0: Math.max(S.W, S.H) * 1.2, r: Math.max(S.W, S.H) * 1.2, t0: now(), ms };
  W.darkT0 = now(); W.darkMs = ms;
}
function stepBox() {
  if (W.darkT0) W.dark = clamp((now() - W.darkT0) / W.darkMs, 0, 1);
  const b = W.box; if (!b) return;
  const k = clamp((now() - b.t0) / b.ms, 0, 1); b.r = lerp(b.r0, S.cw * 2, k * k);
  /* the view drifts after your hand */
  if (W.ptr && !W.pan && !W.frozen) { const p = worldPtr(), tx = p.x - S.W / 2, ty = p.y - S.H / 2; S.cam.tx += (tx - S.cam.tx) * .004 * k; S.cam.ty += (ty - S.cam.ty) * .004 * k; b.cx += (S.cam.tx - b.cx) * .02; b.cy += (S.cam.ty - b.cy) * .02; }
  W.lagK = lerp(1, .07, k);
}
function drawMask(q) {                                   /* the edges close in, as dots, on the same grid */
  if (q <= 0) return; q = Math.round(q * 40) / 40;
  if (q !== W.maskK || mask.width !== S.Wb || mask.height !== S.Hb) { W.maskK = q; mask.width = S.Wb; mask.height = S.Hb; const m = mask.getContext('2d'), id = m.createImageData(S.Wb, S.Hb);
    for (let y = 0; y < S.Hb; y++) for (let x = 0; x < S.Wb; x++) {
      const dx = Math.abs(x / S.Wb - .5) * 2, dy = Math.abs(y / S.Hb - .5) * 2, d = Math.max(dx * .92, dy);
      const v = clamp((d - (1 - q * .9)) / .28, 0, 1), th = (BAYER4[(y & 3) * 4 + (x & 3)] + .5) / 16, o = (y * S.Wb + x) * 4;
      if (v > th) { id.data[o] = 5; id.data[o + 1] = 0; id.data[o + 2] = 6; id.data[o + 3] = 255; }
      else if (v > 0 && v > th - .1) { id.data[o] = 110; id.data[o + 1] = 18; id.data[o + 2] = 64; id.data[o + 3] = 255; } }     /* the edge you can see coming */
    m.putImageData(id, 0, 0); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(mask, 0, 0); ctx.restore();
}
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/* ---------- drawing the world ---------- */
function drawWorld() {
  stepBox();
  const L = LIMIT(), cam = S.cam;
  /* sparse dots, so you can feel yourself moving */
  ctx.fillStyle = C.faint; const gx = S.cw * 8, gy = S.lh * 5, x0 = Math.floor(cam.x / gx) * gx, y0 = Math.floor(cam.y / gy) * gy;
  for (let y = y0; y < cam.y + S.H + gy; y += gy) for (let x = x0; x < cam.x + S.W + gx; x += gx) { if (Math.abs(x) > L.x + S.W || Math.abs(y) > L.y + S.H) continue; ctx.fillRect(snap(x - cam.x), snap(y - cam.y), S.s, S.s); }
  /* everyone who came before: their cursor, where it last stood */
  if (typeof NET !== 'undefined') {
    const ac = W.arrowsT && now() - W.arrowsT < 3500 ? C.mid : C.dim; for (const a of NET.arrows) { const p = toPx(a.x, a.y), x = p.x - cam.x, y = p.y - cam.y; if (x < -40 || y < -40 || x > S.W + 10 || y > S.H + 10) continue; drawArrow(x, y, ac); }
    /* the ones here now */
    for (const [, o] of NET.live) { o.sx = o.sx === undefined ? o.x : lerp(o.sx, o.x, .2); o.sy = o.sy === undefined ? o.y : lerp(o.sy, o.y, .2);
      const p = toPx(o.sx, o.sy), x = p.x - cam.x, y = p.y - cam.y; if (x < -40 || y < -40 || x > S.W + 10 || y > S.H + 10) continue; drawArrow(x, y, now() - o.t < 4000 ? C.ink : C.mid); }
  }
  /* far out */
  { const p = toPx(FAR.cx, FAR.cy); text(FAR.t, p.x - cam.x, p.y - cam.y, { center: true, col: C.mid }); }
  if (EDGE.set) wrap(EDGE.t, S.wrapCols).forEach((l, i) => text(l, EDGE.x - cam.x, EDGE.y + i * S.lh - cam.y, { col: C.mid }));
  /* you: a hand, which starts to come late */
  if (W.ptr && !coarse && !W.hideHand) { W.lag.x = lerp(W.lag.x || W.ptr.x, W.ptr.x, W.lagK); W.lag.y = lerp(W.lag.y || W.ptr.y, W.ptr.y, W.lagK); S.cursor = { on: true, x: W.lag.x + cam.x, y: W.lag.y + cam.y }; }
}
/* the dark goes over everything, her words included */
S.layers.push(() => drawMask(W.dark));
if (!coarse) cv.classList.add('noc');

/* she writes just outside your window, in case you make it bigger */
let lastW = innerWidth, lastH = innerHeight;
bus.on('resize', () => {
  if (!coarse && EDGE.set && !EDGE.found && (innerWidth > lastW + 40 || innerHeight > lastH + 40)) { EDGE.found = true; bus.emit('edgeFound'); }
  lastW = innerWidth; lastH = innerHeight;
});
setInterval(() => { if (!EDGE.found) { placeEdge(); EDGE.set = true; } }, 1000);
