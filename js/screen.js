/* the screen. Rules:
   1 one character grid, one column
   2 black is the resting state: her line, your control, nothing else
   3 noise is her file: rows of your data, one row per thing she has, shown only when she takes something
   4 a character changes once, from undecided to decided, left to right as she says it
   5 her words at the top, your control at the bottom, her count in the corner
   6 damage (rows shifting sideways) only when you resist */
'use strict';
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d', { alpha: false });
const C = { bg: '#07000a', ink: '#ff2e8e', hot: '#ffd0e6', mid: '#b3186a', dim: '#5c0f35', faint: '#2a0618' };
const GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?<>/\\';
const S = {
  W: 0, H: 0, F: 20, cw: 10, lh: 22, t: 0, mx: 0,
  cam: { x: 0, y: 0, tx: 0, ty: 0 },
  count: 0, status: false,
  tearAmt: 0, tearUntil: 0,
  lines: [], layers: [], wipe: null, flood: null, hush: false,
  file: [], cursor: null, notes: [],
};
const fontPx = px => px + 'px VT323, ui-monospace, monospace';

function resize() {
  S.W = innerWidth; S.H = innerHeight; cv.width = S.W; cv.height = S.H;
  S.F = coarse ? clamp(Math.round(S.W / 16.5), 19, 28) : clamp(Math.round(S.H / 26), 22, 36);
  ctx.font = fontPx(S.F); S.cw = Math.max(6, ctx.measureText('M').width); S.lh = Math.round(S.F * 1.15);
  S.fF = Math.round(S.F * 0.72); ctx.font = fontPx(S.fF); S.fcw = Math.max(5, ctx.measureText('M').width); S.flh = Math.round(S.fF * 1.0);
  S.wrapCols = Math.max(14, Math.min(32, Math.floor((S.W - 32) / S.cw)));
  S.mx = Math.round((S.W - S.wrapCols * S.cw) / 2);          /* the left edge of the one column */
}
addEventListener('resize', () => { resize(); bus.emit('resize'); });

/* ---------- her file ---------- */
function fileAdd(s) { if (!s) return; S.file.push(String(s)); if (S.file.length > 80) S.file.shift(); }
/* she takes something: her file shows for a moment, one row per thing she has, then clears */
function flood(ms) { if (S.count < 1) return; S.flood = { t0: S.t, ms: calm ? 300 : (ms || clamp(420 + S.count * 22, 420, 950)) }; }
const scramble = () => flood(700);
function drawFlood() {
  const f = S.flood; if (!f) return; const p = (S.t - f.t0) / f.ms; if (p >= 1) { S.flood = null; return; }
  const maxRows = Math.floor(S.H / S.lh) - 3, rows = Math.min(S.count, maxRows), cols = Math.ceil(S.W / S.cw) + 1;
  const shown = Math.ceil(rows * clamp(p / .5, 0, 1)), gone = Math.floor(rows * clamp((p - .65) / .35, 0, 1));
  ctx.font = fontPx(S.F);
  for (let j = gone; j < shown; j++) {
    const src = (S.file[(S.file.length - 1 - j + S.file.length * 4) % Math.max(1, S.file.length)] || ID) + '  ';
    const off = Math.floor(S.t / 70 + j * 5) % src.length; let row = ''; while (row.length < cols) row += src; row = (row + row).substr(off, cols);
    ctx.fillStyle = j === shown - 1 ? C.mid : C.dim; ctx.fillText(row, 0, S.H - (j + 2) * S.lh + S.lh * .8);
  }
}

/* ---------- her words ---------- */
function wrap(t, cols) { const out = []; let line = ''; for (const w of String(t).split(' ')) { if ((line + ' ' + w).trim().length > cols && line) { out.push(line); line = ''; } line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
function newLine(beats, o) {
  o = o || {};
  S.lines = S.lines.filter(l => l.pinned);                       /* the last line is gone the moment she starts the next */
  const L = { beats: beats.map(b => ({ t: b, rows: wrap(b, S.wrapCols), chars: null, shown: false })), small: !!o.small, y: o.y };
  L.beats.forEach(b => { b.chars = b.rows.map(r => Array.from(r).map(c => ({ c, at: -1 }))); });
  S.lines.push(L); return L;
}
function showBeat(L, i) { const b = L.beats[i]; if (b) b.shown = true; }
/* decide the characters of beat i up to index n, in reading order */
function reveal(L, i, n) {
  const b = L.beats[i]; if (!b) return; b.shown = true; let k = 0, d = 0;
  b.chars.forEach(row => { row.forEach(ch => { if (k < n && ch.at < 0) { ch.at = S.t + (calm ? 0 : 40 + d * 22); d++; } k++; }); k++; });
}
function revealAll(L) { L.beats.forEach((b, i) => reveal(L, i, 1e9)); }
function dissolve(L) { S.lines = S.lines.filter(x => x !== L); }
function clearLines() { S.lines = []; }
function drawLines() {
  for (const L of S.lines) {
    const sz = L.small ? S.fF : S.F, lh = L.small ? S.flh * 1.2 : S.lh, cw = L.small ? S.fcw : S.cw;
    let y = (L.y !== undefined ? L.y : .16) * S.H; ctx.font = fontPx(sz);
    for (const b of L.beats) {
      if (!b.shown) continue;
      for (const row of b.chars) {
        if (S.flood) { ctx.fillStyle = C.bg; ctx.fillRect(0, y - S.cam.y, S.W, lh); }       /* her words clear their own row */
        let x = S.mx - S.cam.x; const yy = y + lh * .8 - S.cam.y;
        for (const ch of row) {
          if (ch.c !== ' ' && ch.at >= 0) {
            if (S.t < ch.at) { ctx.fillStyle = C.mid; ctx.fillText(GLY[(Math.random() * GLY.length) | 0], x, yy); }
            else { ctx.fillStyle = S.t < ch.at + 120 ? C.hot : C.ink; ctx.fillText(ch.c, x, yy); }
          }
          x += cw;
        }
        y += lh;
      }
      y += lh * .5;
    }
  }
}
/* plain text on the grid. o.a dims it; q is kept as a dimmer for old callers */
function text(str, x, y, o) {
  o = o || {}; const sz = o.sz || S.F; ctx.font = fontPx(sz); const cw = sz === S.F ? S.cw : sz === S.fF ? S.fcw : ctx.measureText('M').width;
  const a = (o.a === undefined ? 1 : o.a) * (o.q === undefined ? 1 : clamp(o.q, .25, 1));
  ctx.globalAlpha = a; ctx.fillStyle = o.col || C.ink; ctx.fillText(str, o.center ? Math.round(x - str.length * cw / 2) : x, y); ctx.globalAlpha = 1;
  return str.length * cw;
}

/* ---------- damage and wipes ---------- */
function tear(amount, ms) { const a = calm ? amount * .2 : amount; S.tearAmt = Math.max(S.tearAmt, a); S.tearUntil = Math.max(S.tearUntil, S.t + (ms || 400)); }
function clarity() {}
function wipe(ms) { return new Promise(res => { const bars = []; for (let y = 0; y < S.H; y += S.lh) bars.push({ y, d: Math.random() * .4 }); S.wipe = { t0: S.t, ms: calm ? 200 : (ms || 600), bars, res }; }); }
function drawWipe() {
  const w = S.wipe; if (!w) return; const p = (S.t - w.t0) / w.ms; ctx.fillStyle = C.bg;
  for (const b of w.bars) { const k = clamp((p - b.d) / .5, 0, 1); const len = Math.min(1, k * 2) * S.W, off = k > .5 ? (k - .5) * 2 * S.W : 0; ctx.fillRect(off, b.y, len - off, S.lh); }
  if (p >= 1.05) { S.wipe = null; w.res(); }
}
/* whole rows slide sideways by whole characters */
function applyTear() {
  if (S.t > S.tearUntil) { S.tearAmt = 0; return; }
  if (Math.floor(S.t / 70) === applyTear.last) { applyTear.bands.forEach(shiftBand); return; }
  applyTear.last = Math.floor(S.t / 70); const n = 1 + Math.floor(S.tearAmt * 5), rows = Math.floor(S.H / S.lh); applyTear.bands = [];
  for (let i = 0; i < n; i++) applyTear.bands.push({ y: ((Math.random() * rows) | 0) * S.lh, h: S.lh * (1 + ((Math.random() * 2) | 0)), dx: (Math.random() < .5 ? -1 : 1) * (1 + ((Math.random() * 8 * S.tearAmt) | 0)) * S.cw });
  applyTear.bands.forEach(shiftBand);
}
applyTear.bands = [];
function shiftBand(b) { ctx.drawImage(cv, 0, b.y, S.W, b.h, b.dx, b.y, S.W, b.h); ctx.fillStyle = C.bg; if (b.dx > 0) ctx.fillRect(0, b.y, b.dx, b.h); else ctx.fillRect(S.W + b.dx, b.y, -b.dx, b.h); }

/* ---------- her count, her cursor, her notes ---------- */
function drawStatus() {
  if (!S.status) return; const y = S.flh * 1.6 + 6;
  text(ID, S.mx, y, { sz: S.fF, col: C.mid }); const c = 'FILE ' + String(S.count).padStart(3, '0');
  text(c, S.W - S.mx - c.length * S.fcw, y, { sz: S.fF, col: C.mid });
}
function drawCursor() {
  const c = S.cursor; if (!c || !c.on) return; const x = c.x - S.cam.x, y = c.y - S.cam.y, k = S.F / 22;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 17); ctx.lineTo(4.5, 13); ctx.lineTo(8, 20); ctx.lineTo(10.5, 19); ctx.lineTo(7, 12); ctx.lineTo(12.5, 12); ctx.closePath();
  ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
}
function drawNotes() { for (const n of S.notes) wrap(n.t, S.wrapCols).forEach((l, i) => text(l, n.x - S.cam.x, n.y + i * S.lh - S.cam.y, { center: true, col: n.col })); }

/* ---------- the loop ---------- */
let lastDraw = now();
function frame(t) {
  S.t = t; lastDraw = now();
  S.cam.x += (S.cam.tx - S.cam.x) * .06; S.cam.y += (S.cam.ty - S.cam.y) * .06;
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, S.W, S.H);
  drawFlood();
  drawNotes();
  for (const d of S.layers) { try { d(t); } catch (e) { console.error(e); } }
  drawLines();
  drawStatus();
  drawCursor();
  applyTear();
  drawWipe();
  requestAnimationFrame(frame);
}
document.fonts && document.fonts.load(fontPx(20)).then(() => { resize(); bus.emit('resize'); }).catch(() => {});
resize();
requestAnimationFrame(frame);
const screenAlive = () => now() - lastDraw < 900;
