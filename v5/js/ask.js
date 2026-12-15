/* how you answer her. On a computer: nod or shake, with your hand. On a phone: two words to touch.
   And a scale, one to ten. She keeps how you got to your answer, not only the answer */
'use strict';
const ASK = { ui: null, log: [], taught: false };
const tNow = () => Math.round(now() - B.t0);
const YN_X = { yes: .27, no: .73 }, ynY = () => ST.mirrorOff ? .86 : .62;   /* below your face, when your face is there */

/* up and down is yes, side to side is no. A nod is one continuous movement; wandering doesn't add up */
function readHead() {
  const seg = Math.min(S.W, S.H) * .035; let ax = null, ay = null, sx = 0, sy = 0, rx = 0, ry = 0, ex = 0, ey = 0, allX = 0, allY = 0, done = false, lastRev = now(), res;
  const p = new Promise(r => { res = r; });
  const fin = a => { if (done) return; done = true; removeEventListener('pointermove', mv); res({ a, mixed: a === 'yes' ? allX >= 2 : a === 'no' ? allY >= 2 : false }); };
  const mv = e => { if (e.pointerType === 'touch') return; const x = e.clientX, y = e.clientY; if (!ax) { ax = { x, y }; ay = { x, y }; return; }
    const dx = x - ax.x, dy = y - ay.y, tn = now();
    if (tn - lastRev > 1300) { rx = ry = 0; ex = ey = 0; }
    if (Math.abs(dx) > seg) { const d = Math.sign(dx); if (sx && d !== sx) { rx++; allX++; lastRev = tn; } sx = d; ax = { x, y }; ex += Math.abs(dx); }
    if (Math.abs(dy) > seg) { const d = Math.sign(dy); if (sy && d !== sy) { ry++; allY++; lastRev = tn; } sy = d; ay = { x, y }; ey += Math.abs(dy); }
    if (ry >= 3 && ey > ex * 1.6) fin('yes'); else if (rx >= 3 && ex > ey * 1.6) fin('no'); };
  addEventListener('pointermove', mv, { passive: true });
  return { p, stop: () => fin(null) };
}
/* two words. You can put your finger on one and slide to the other; it counts where you let go */
function touchYN() {
  const ui = { kind: 'yn', over: null, first: null, mixed: false, track: [], done: undefined }; let done = false, res; const p = new Promise(r => { res = r; }); ASK.ui = ui;
  const which = () => { if (!CR.me || !CR.me.d || Math.abs(CR.me.y - ynY()) > .1) return null; return Math.abs(CR.me.x - YN_X.yes) < .2 ? 'yes' : Math.abs(CR.me.x - YN_X.no) < .2 ? 'no' : null; };
  const mv = () => { const w = which(); if (w === ui.over) return; if (w && ui.first && w !== ui.first) ui.mixed = true; if (w && !ui.first) ui.first = w; ui.over = w; ui.track.push([tNow(), w]); };
  const up = () => { if (ui.over) fin(ui.over); };
  const fin = a => { if (done) return; done = true; removeEventListener('pointerdown', mv); removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
    ui.done = a; setTimeout(() => { if (ASK.ui === ui) ASK.ui = null; }, a ? 600 : 0); res({ a, mixed: ui.mixed, track: ui.track }); };
  addEventListener('pointerdown', mv); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up);
  return { p, stop: () => fin(null) };
}
async function ask(key, q) {
  ST.asking = true; if (typeof CODE !== 'undefined') CODE.freeze = true;
  const t0 = tNow(), L = coarse ? touchYN() : readHead(), beats = [q];
  if (!coarse && !ASK.taught) { ASK.taught = true; beats.push('Nod or shake.', 'With your hand.'); }
  await say(beats); const tEnd = tNow();
  let r = await Promise.race([L.p, new Promise(res => setTimeout(() => res(null), FAST ? 500 : 13000))]);
  if (!r) { L.stop(); r = { a: FAST ? 'yes' : null }; }                 /* ?fast answers for you: testing only */
  const t1 = tNow(), e = { key, q, t0, tEnd, t1, a: r.a, ms: Math.max(0, t1 - tEnd), mixed: !!r.mixed, track: r.track || null, ui: coarse ? 'yn' : null };
  ASK.log.push(e); ST.asking = false; if (typeof CODE !== 'undefined') CODE.freeze = false; return e;
}

/* one to ten: where your hand is along the row. A click sets it; on a phone, letting go does */
const SC_Y = .6, SC_X0 = .08, SC_DX = .84 / 9;
function scaleAt() { if (!CR.me || (coarse && !CR.me.d) || Math.abs(CR.me.y - SC_Y) > .17) return null; return clamp(Math.round((CR.me.x - SC_X0) / SC_DX) + 1, 1, 10); }
async function askScale(beats) {
  ST.asking = true; if (typeof CODE !== 'undefined') CODE.freeze = true;
  const ui = { kind: 'scale', n: null, track: [], done: undefined }, t0 = tNow();
  await say(beats); const tEnd = tNow(); ASK.ui = ui;
  let fin = false, res; const p = new Promise(r => { res = r; });
  const mv = () => { const n = scaleAt(); if (n !== ui.n && !(coarse && n === null)) { ui.n = n; ui.track.push([tNow(), n]); } };
  const set = () => { if (ui.n && !fin) { fin = true; res(ui.n); } };
  const dn = e => { mv(); if (e.pointerType !== 'touch') set(); }, up = e => { if (e.pointerType === 'touch') set(); };
  addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerdown', dn); addEventListener('pointerup', up);
  let n = await Promise.race([p, new Promise(r => setTimeout(() => r(null), FAST ? 500 : 16000))]);
  if (!n && FAST) { n = 6; const tt = tNow(); ui.track = [[tt - 2600, 8], [tt - 700, 6]]; }
  removeEventListener('pointermove', mv); removeEventListener('pointerdown', dn); removeEventListener('pointerup', up);
  ui.n = n; ui.done = n; setTimeout(() => { if (ASK.ui === ui) ASK.ui = null; }, 900);
  const t1 = tNow(), e = { key: 'look10', q: beats[0], t0, tEnd, t1, a: n, ms: Math.max(0, t1 - tEnd), track: ui.track, ui: 'scale' };
  ASK.log.push(e); ST.asking = false; if (typeof CODE !== 'undefined') CODE.freeze = false; return e;
}

/* ---------- drawing them (and drawing them again, later, as they were) ---------- */
function word(str, nx, ny, col) { const x = nx * S.W - str.length * S.cw / 2, y = ny * S.H;
  ctx.fillStyle = C.bg; ctx.fillRect(snap(x - S.cw), snap(y - S.lh * .8), snap(str.length * S.cw + S.cw * 2), snap(S.lh * 1.2));
  text(str, x, y, { col }); ctx.fillStyle = col; ctx.fillRect(snap(x), snap(y + S.s * 2), snap(str.length * S.cw), S.s); }
function drawYN(over, done) { for (const w of ['yes', 'no']) word(w, YN_X[w], ynY(), done !== undefined && done !== null ? (done === w ? C.hot : C.faint) : over === w ? C.hot : C.ink); }
function drawScale(n, done) { for (let k = 1; k <= 10; k++) { const s = String(k), x = (SC_X0 + (k - 1) * SC_DX) * S.W, y = SC_Y * S.H, on = k === n;
    if (on) { ctx.fillStyle = C.ink; ctx.fillRect(snap(x - S.cw * (s.length / 2 + .5)), snap(y - S.lh * .78), snap(S.cw * (s.length + 1)), snap(S.lh * 1.1)); }
    text(s, x, y, { center: true, col: on ? C.bg : done ? C.faint : C.mid }); } }
S.layers.push(() => { const u = ASK.ui; if (!u || CR.replay) return; if (u.kind === 'yn') drawYN(u.over, u.done); else drawScale(u.n, u.done); });
/* what a track said at a moment */
function trackAt(track, T) { let v = null; for (const p of track || []) { if (p[0] <= T) v = p[1]; else break; } return v; }
