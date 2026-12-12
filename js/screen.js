/* the screen: a field of characters made of your data, her words decoding out of it, and damage when you resist */
'use strict';
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d', { alpha: false });
const C = { bg: '#07000a', ink: '#ff2e8e', hot: '#ffd0e6', mid: '#b3186a', dim: '#5c0f35', faint: '#2a0618' };
const GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*+=?<>[]{}/\\|:;^~_';
const S = {
  W: 0, H: 0, F: 20, cw: 10, lh: 22, cols: 0, rows: 0, t: 0,
  cam: { x: 0, y: 0, tx: 0, ty: 0 },            /* the view; she can move it */
  count: 0,                                     /* how much she has on you: the field thickens with it */
  agitation: 0,                                 /* how hard the field churns right now */
  tearAmt: 0, tearUntil: 0, clearUntil: 0,
  lines: [], layers: [], wipe: null, black: 0, hush: false,
  file: [],                                     /* the strings the field is made of */
  cursor: null,                                 /* her drawing of your cursor, laptop */
  notes: [],                                    /* words placed in the world: the line she wrote before you came */
};
const fontPx = px => px + 'px VT323, ui-monospace, monospace';

/* ---------- size ---------- */
function resize() {
  S.W = innerWidth; S.H = innerHeight;
  cv.width = S.W; cv.height = S.H;
  S.F = coarse ? clamp(Math.round(S.W / 16.5), 19, 28) : clamp(Math.round(S.H / 24), 24, 42);
  ctx.font = fontPx(S.F); S.cw = Math.max(6, ctx.measureText('M').width); S.lh = Math.round(S.F * 1.08);
  S.fF = Math.round(S.F * 0.8); ctx.font = fontPx(S.fF); S.fcw = Math.max(5, ctx.measureText('M').width); S.flh = Math.round(S.fF * 1.0);
  S.cols = Math.ceil(S.W / S.fcw) + 2; S.rows = Math.ceil(S.H / S.flh) + 2;
  buildField(); S.wrapCols = Math.max(14, Math.min(30, Math.floor((S.W - 40) / S.cw)));
}
addEventListener('resize', () => { resize(); bus.emit('resize'); });

/* ---------- the field: your data, as noise ---------- */
let FIELD = null, fieldCv = document.createElement('canvas'), fctx = fieldCv.getContext('2d');
function fileText() { return S.file.join('  ') + '  '; }
function buildField() {
  fieldCv.width = S.cols * S.fcw; fieldCv.height = S.rows * S.flh;
  const n = S.cols * S.rows; FIELD = new Array(n);
  const src = fileText() || GLY;
  for (let i = 0; i < n; i++) FIELD[i] = { c: src[(i * 7) % src.length], on: false, a: 0 };
  fctx.fillStyle = C.bg; fctx.fillRect(0, 0, fieldCv.width, fieldCv.height);
}
function density() { return clamp(0.035 + S.count * 0.022, 0.035, 0.62); }
function drawCell(i) {
  const f = FIELD[i], x = (i % S.cols) * S.fcw, y = Math.floor(i / S.cols) * S.flh;
  fctx.fillStyle = C.bg; fctx.fillRect(x, y, S.fcw, S.flh);
  if (!f.on) return;
  fctx.fillStyle = f.a > .7 ? C.mid : f.a > .35 ? C.dim : C.faint; fctx.fillText(f.c, x, y + S.flh * .82);
}
function churn(k) {
  if (!FIELD) return; const src = fileText(); const d = density(); fctx.font = fontPx(S.fF);
  for (let j = 0; j < k; j++) {
    const i = (Math.random() * FIELD.length) | 0, f = FIELD[i];
    f.on = Math.random() < d; f.c = src.length > 4 ? src[(Math.random() * src.length) | 0] : pick(GLY); f.a = Math.random();
    if (f.c === ' ') f.on = false; drawCell(i);
  }
}
function scramble() { churn(FIELD ? FIELD.length : 0); }
function fileAdd(s) { if (!s) return; S.file.push(String(s)); if (S.file.length > 80) S.file.shift(); }

/* ---------- her words ---------- */
function wrap(t, cols) { const out = []; let line = ''; for (const w of String(t).split(' ')) { if ((line + ' ' + w).trim().length > cols && line) { out.push(line); line = ''; } line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
/* a line is a few beats; each beat's characters decode when she reaches their word */
function newLine(beats, o) {
  o = o || {};
  S.lines.forEach(l => { if (!l.dying) dissolve(l); });
  const L = { beats: beats.map(b => ({ t: b, rows: wrap(b, S.wrapCols), chars: null, shown: false })), born: S.t, dying: 0, small: !!o.small, y: o.y, pinned: o.pinned };
  L.beats.forEach(b => { b.chars = b.rows.map(r => Array.from(r).map(c => ({ c, at: -1, g: pick(GLY) }))); });
  S.lines.push(L); return L;
}
function showBeat(L, i) { const b = L.beats[i]; if (b) b.shown = true; }
/* reveal characters of beat i up to index n (in the beat's text) */
function reveal(L, i, n) {
  const b = L.beats[i]; if (!b) return; b.shown = true; let k = 0;
  b.chars.forEach(row => { row.forEach(ch => { if (k < n && ch.at < 0) ch.at = S.t + 60 + Math.random() * (calm ? 60 : 260); k++; }); k++; });
}
function revealAll(L) { L.beats.forEach((b, i) => reveal(L, i, 1e9)); }
function dissolve(L) { if (L.dying) return; L.dying = S.t; setTimeout(() => { S.lines = S.lines.filter(x => x !== L); }, 650); }
function clearLines() { S.lines.forEach(dissolve); }

function layoutLine(L) {
  const sz = L.small ? S.fF : S.F, lh = L.small ? S.flh : S.lh;
  let rows = 0; L.beats.forEach(b => { if (b.shown) rows += b.rows.length + 0.35; });
  const top = (L.y !== undefined ? L.y * S.H : S.H * 0.34) - rows * lh / 2;
  return { sz, lh, top };
}
function drawLines() {
  for (const L of S.lines) {
    const { sz, lh, top } = layoutLine(L); let y = top;
    ctx.font = fontPx(sz); ctx.textAlign = 'left';
    const fade = L.dying ? clamp(1 - (S.t - L.dying) / 550, 0, 1) : 1; if (L.dying) y -= (1 - fade) * lh * 1.5;
    /* while she speaks, the noise backs away from her words */
    if (!L.dying) { let rows = 0, wmax = 0; L.beats.forEach(b => { if (b.shown) { rows += b.rows.length + .35; b.rows.forEach(r => { wmax = Math.max(wmax, r.length); }); } });
      if (rows) { const cwl = L.small ? S.fcw : S.cw, bw = wmax * cwl + cwl * 3; ctx.globalAlpha = .88; ctx.fillStyle = C.bg; ctx.fillRect((S.W - bw) / 2 - S.cam.x, top - lh * .25 - S.cam.y, bw, rows * lh + lh * .3); ctx.globalAlpha = 1; } }
    for (const b of L.beats) {
      if (!b.shown) continue;
      for (const row of b.chars) {
        const w = row.length * (L.small ? S.fcw : S.cw); let x = Math.round((S.W - w) / 2) - S.cam.x;
        for (const ch of row) {
          const yy = y + lh * .8 - S.cam.y;
          if (ch.c !== ' ') {
            if (ch.at < 0) { /* not reached yet: nothing */ }
            else if (S.t < ch.at || (L.dying && Math.random() > fade)) {
              if (Math.random() < .35) ch.g = pick(GLY);
              ctx.globalAlpha = L.dying ? fade * .7 : .85; ctx.fillStyle = C.mid; ctx.fillText(ch.g, x, yy);
            } else { ctx.globalAlpha = fade; ctx.fillStyle = S.t < ch.at + 90 ? C.hot : C.ink; ctx.fillText(ch.c, x, yy); }
          }
          x += L.small ? S.fcw : S.cw;
        }
        y += lh;
      }
      y += lh * .35;
    }
    ctx.globalAlpha = 1;
  }
}
/* plain text anywhere, optionally half-decoded (q: 0 = noise, 1 = clear) */
function text(str, x, y, o) {
  o = o || {}; const sz = o.sz || S.F; ctx.font = fontPx(sz); const cw = sz === S.F ? S.cw : (sz === S.fF ? S.fcw : ctx.measureText('M').width);
  const q = o.q === undefined ? 1 : o.q; let cx = o.center ? x - str.length * cw / 2 : x;
  for (let i = 0; i < str.length; i++) {
    const c = str[i]; if (c !== ' ') {
      const clear = q >= 1 || ((i * 9301 + 49297) % 233) / 233 < q && Math.random() > .04;
      ctx.globalAlpha = o.a === undefined ? 1 : o.a; ctx.fillStyle = clear ? (o.col || C.ink) : C.dim; ctx.fillText(clear ? c : pick(GLY), cx, y);
    }
    cx += cw;
  }
  ctx.globalAlpha = 1; return str.length * cw;
}

/* ---------- damage, wipes, clarity ---------- */
function tear(amount, ms) { const a = calm ? amount * 0.2 : amount; S.tearAmt = Math.max(S.tearAmt, a); S.tearUntil = Math.max(S.tearUntil, S.t + (ms || 500)); S.agitation = Math.max(S.agitation, a); }
function clarity(ms) { S.clearUntil = S.t + (ms || 700); }
/* black bars sweep across, like the reference: she clears the space */
function wipe(ms) { return new Promise(res => { const bars = []; for (let y = 0; y < S.H; y += S.lh * .9) bars.push({ y, h: S.lh * (.5 + Math.random() * .9), d: Math.random() * .45 }); S.wipe = { t0: S.t, ms: ms || 700, bars, res }; }); }
function drawWipe() {
  const w = S.wipe; if (!w) return; const p = (S.t - w.t0) / w.ms; ctx.fillStyle = C.bg;
  for (const b of w.bars) { const k = clamp((p - b.d) / .55, 0, 1); const len = (k < .5 ? k * 2 : 1) * S.W, off = k > .5 ? (k - .5) * 2 * S.W : 0; ctx.fillRect(off, b.y, len - off, b.h); }
  if (p >= 1.1) { S.wipe = null; w.res(); }
}
function applyTear() {
  if (S.t > S.tearUntil) { S.tearAmt *= .85; if (S.tearAmt < .01) { S.tearAmt = 0; return; } }
  const a = S.tearAmt, n = 1 + Math.floor(a * 7);
  for (let i = 0; i < n; i++) {
    const y = Math.random() * S.H, h = 2 + Math.random() * S.lh * (0.4 + a * 2.2), dx = (Math.random() - .5) * S.W * .22 * a;
    ctx.drawImage(cv, 0, y, S.W, h, dx, y, S.W, h);
    if (Math.random() < a * .8) { ctx.globalAlpha = .18 + a * .35; ctx.fillStyle = C.ink; const sx = Math.random() * S.W * .6; ctx.fillRect(sx, y, S.W * (.15 + Math.random() * .6) * a + 20, Math.max(2, h * .5)); ctx.globalAlpha = 1; }
  }
}

/* ---------- her cursor (laptop) and notes in the world ---------- */
function drawCursor() {
  const c = S.cursor; if (!c || !c.on) return; const x = c.x - S.cam.x, y = c.y - S.cam.y, k = S.F / 22;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 17); ctx.lineTo(4.5, 13); ctx.lineTo(8, 20); ctx.lineTo(10.5, 19); ctx.lineTo(7, 12); ctx.lineTo(12.5, 12); ctx.closePath();
  ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
}
function drawNotes() { for (const n of S.notes) { const lines = wrap(n.t, S.wrapCols); lines.forEach((l, i) => text(l, n.x - S.cam.x, n.y + i * S.lh - S.cam.y, { center: true, q: n.q === undefined ? 1 : n.q, col: n.col })); } }

/* ---------- the loop ---------- */
let lastDraw = now();
function frame(t) {
  S.t = t; lastDraw = now();
  S.cam.x += (S.cam.tx - S.cam.x) * .06; S.cam.y += (S.cam.ty - S.cam.y) * .06;
  const quiet = S.t < S.clearUntil;
  /* the field churns slowly when you're calm, hard when you resist */
  S.agitation *= .97; const k = quiet ? 0 : Math.floor((calm ? 3 : 6) + S.agitation * 220);
  churn(k);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, S.W, S.H);
  if (!quiet && !S.hush) { const ox = -((S.cam.x % S.fcw) + S.fcw) % S.fcw, oy = -((S.cam.y % S.flh) + S.flh) % S.flh; ctx.drawImage(fieldCv, ox, oy); }
  if (S.black > 0) { ctx.globalAlpha = S.black; ctx.fillStyle = C.bg; ctx.fillRect(0, 0, S.W, S.H); ctx.globalAlpha = 1; }
  drawNotes();
  for (const d of S.layers) { try { d(t); } catch (e) { console.error(e); } }
  drawLines();
  drawCursor();
  applyTear();
  drawWipe();
  requestAnimationFrame(frame);
}
document.fonts && document.fonts.load(fontPx(20)).catch(() => {});
resize();
requestAnimationFrame(frame);
const screenAlive = () => now() - lastDraw < 900;
