/* how you answer her: two words, or a row of numbers. She keeps how you got to your answer, not only the answer */
'use strict';
const ASK = { ui: null, log: [] };
const YN_X = coarse ? { yes: .28, no: .72 } : { yes: .38, no: .62 }, ynY = () => ST.mirrorOff ? .9 : .6;     /* below your face, when your face is there */
const YN_L = { yes: 'yes', no: 'no' };
function ynAt(nx, ny) { if (Math.abs(ny - ynY()) > (coarse ? .07 : .06)) return null; const L = (ASK.ui && ASK.ui.labels) || YN_L, hw = w => Math.max(coarse ? .16 : .06, L[w].length * S.cw / S.W / 2 + .025); return Math.abs(nx - YN_X.yes) < hw('yes') ? 'yes' : Math.abs(nx - YN_X.no) < hw('no') ? 'no' : null; }
const SC_Y = .6, SC_X0 = coarse ? .08 : .22, SC_DX = (1 - SC_X0 * 2) / 9;
function scAt(nx, ny) { if (Math.abs(ny - SC_Y) > (coarse ? .12 : .08) || nx < SC_X0 - SC_DX * .6 || nx > 1 - SC_X0 + SC_DX * .6) return null; return clamp(Math.round((nx - SC_X0) / SC_DX) + 1, 1, 10); }
CR.hover.push((x, y) => { const u = ASK.ui; return !!u && u.done === undefined && (u.kind === 'yn' ? ynAt(x, y) : scAt(x, y)); });
/* she asks. The choices appear when she has finished asking, and go when you choose, or when you take too long */
async function choose(key, beats, kind, o) {
  o = o || {}; ST.asking = true; W.freeze = true;
  const t0 = tNow(); await say(beats, o.say); const tEnd = tNow(), at = kind === 'yn' ? ynAt : scAt;
  const ui = { kind, over: null, done: undefined, track: [], pts: [], labels: o.labels || null, head: o.head || null }; ASK.ui = ui; moveCur();
  let res, fin = false; const p = new Promise(r => { res = r; });
  const see = e => { const x = e.clientX / innerWidth, y = e.clientY / innerHeight, w = at(x, y), tt = tNow(); if (w !== ui.over) { ui.over = w; ui.track.push([tt, w]); }
    const l = ui.pts[ui.pts.length - 1]; if (!l || tt - l[0] > 50) ui.pts.push([tt, +x.toFixed(4), +y.toFixed(4)]); };
  const pick = e => { const w = at(e.clientX / innerWidth, e.clientY / innerHeight); if (w === null || fin) return; fin = true; see(e); if (o.pick) try { o.pick(w); } catch (err) {} res(w); };
  addEventListener('pointermove', see, { passive: true }); addEventListener('pointerdown', see, { passive: true }); cv.addEventListener('click', pick);
  let a = await Promise.race([p, new Promise(r => setTimeout(() => r(null), FAST ? 500 : o.wait || 10000))]); fin = true;
  if (a === null && FAST) { a = kind === 'yn' ? 'yes' : 6; if (kind === 'sc') { const tt = tNow(); ui.track = [[tt - 2600, 8], [tt - 700, 6]]; } }      /* ?fast answers for you: testing only */
  removeEventListener('pointermove', see); removeEventListener('pointerdown', see); cv.removeEventListener('click', pick);
  const t1 = tNow(); ui.done = a; ui.over = a;
  /* the one you chose stays a moment; the rest are already gone */
  await new Promise(r => setTimeout(r, a === null ? 0 : FAST ? 60 : 450)); ASK.ui = null; moveCur();
  /* did you rest on something else first */
  let other = null; ui.track.forEach((q, i) => { const nx = ui.track[i + 1] ? ui.track[i + 1][0] : t1; if (q[1] !== null && q[1] !== a && nx - q[0] >= 350 && (other === null || kind === 'yn' || Math.abs(q[1] - a) > Math.abs(other - a))) other = q[1]; });
  const e = { key, q: beats[0], kind, t0, tEnd, t1, a, ms: Math.max(0, t1 - tEnd), other: a === null ? null : other, track: ui.track, pts: ui.pts };
  e.labels = ui.labels; ASK.log.push(e); await new Promise(r => setTimeout(r, FAST ? 60 : o.after === undefined ? 900 : o.after));
  ST.asking = false; W.freeze = false; return e;
}
const ask = (key, q, o) => choose(key, Array.isArray(q) ? q : [q], 'yn', o);
const askScale = (key, beats, o) => choose(key, beats, 'sc', o);

/* ---------- drawing them (and drawing them again, later, as they were). Links, like any other: underlined, and lit when you're on them ---------- */
function word(str, nx, ny, col, on) { const x = nx * S.W - str.length * S.cw / 2, y = ny * S.H;
  if (on) { ctx.fillStyle = col; ctx.fillRect(snap(x - S.cw * .5), snap(y - S.lh * .78), snap(str.length * S.cw + S.cw), snap(S.lh * 1.12)); text(str, x, y, { col: C.bg }); return; }
  ctx.fillStyle = C.bg; for (let k = 0; k < str.length; k++) if (str[k] !== ' ') for (const [dx, dy] of HALO) ctx.fillText(str[k], snap(x + k * S.cw + dx * S.s), snap(y + dy * S.s));
  text(str, x, y, { col }); ctx.fillStyle = col; ctx.fillRect(snap(x), snap(y + S.s * 2), snap(str.length * S.cw), S.s); }
/* sometimes she asks the way a browser asks */
function drawHead(head, y) { const w = Math.max(...head.map(h => h.length), 22) * S.cw + S.cw * 2, x = (S.W - w) / 2, top = y * S.H - S.lh * (head.length + 1.2), h = S.lh * (head.length + 2.7);
  ctx.fillStyle = C.bg; ctx.fillRect(snap(x), snap(top), snap(w), snap(h)); ctx.fillStyle = C.mid; ctx.fillRect(snap(x), snap(top), snap(w), S.s); ctx.fillRect(snap(x), snap(top + h - S.s), snap(w), S.s); ctx.fillRect(snap(x), snap(top), S.s, snap(h)); ctx.fillRect(snap(x + w - S.s), snap(top), S.s, snap(h));
  head.forEach((t, i) => text(t, x + S.cw, top + S.lh * (i + .95), { col: i ? C.ink : C.mid })); }
function drawYN(over, done, y, labels, head) { const L = labels || YN_L, yy = y || ynY(); if (head) drawHead(head, yy); for (const w of ['yes', 'no']) { if (done !== undefined && done !== w) continue; word(L[w], YN_X[w], yy, done === w ? C.hot : C.ink, over === w || done === w); } }
function drawScale(n, done) { for (let k = 1; k <= 10; k++) { if (done !== undefined && done !== k) continue; word(String(k), SC_X0 + (k - 1) * SC_DX, SC_Y, done === k ? C.hot : C.ink, k === n || done === k); } }
S.layers.push(() => { const u = ASK.ui; if (!u || CR.replay) return; if (u.kind === 'yn') drawYN(u.over, u.done, 0, u.labels, u.head); else drawScale(u.over, u.done); });
/* what a track said at a moment; where your hand was */
function trackAt(track, T) { let v = null; for (const p of track || []) { if (p[0] <= T) v = p[1]; else break; } return v; }
function ptAt(pts, T) { let v = null; for (const p of pts || []) { if (p[0] <= T) v = p; else break; } return v; }
function drawPtrAt(nx, ny, col) { const u = S.s, x = snap(nx * S.W), y = snap(ny * S.H); if (coarse) { ctx.fillStyle = col; for (let a = 0; a < 24; a++) ctx.fillRect(snap(x + Math.cos(a / 24 * 6.283) * 7 * u), snap(y + Math.sin(a / 24 * 6.283) * 7 * u), u, u); return; }
  PTR.forEach((row, r) => { for (let i = 0; i < row.length; i++) { if (row[i] === '.') continue; ctx.fillStyle = row[i] === 'X' ? col : C.bg; ctx.fillRect(x + i * u, y + r * u, u, u); } }); }
