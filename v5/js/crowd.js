/* the crowd. Every hand that has moved through here, played back as it moved; the ones here now, live;
   and yours, among them. Each hand shows the way it touched the page: a mouse as a pointer, a finger as a touch.
   One of them is you, a few seconds ago.
   What is kept: a random id per browser, and each visit's movement as points on the screen (0..1). Nothing else. */
'use strict';
const SB_URL = 'https://iieuppduarnfqaitzghy.supabase.co', SB_KEY = 'sb_publishable_ZY_SsuIxa5-MNg0tZNTXhQ_U3kbOICe';
const rhex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const CR = { me: null, path: [], pd: [], pu: [], ghosts: [], live: new Map(), walks: [], ok: false, done: false, before: null, here: null, db: null, ch: null,
  vid: (() => { try { let s = localStorage.getItem('her-sid'); if (!s || !/^[0-9a-f]{12}$/.test(s)) { s = rhex(6); localStorage.setItem('her-sid', s); } return s; } catch (e) { return rhex(6); } })(),
  sess: rhex(8), lastMove: 0, moved: 0, clicks: [], heads: [], dark: 0, resist: 0, otherTouchAt: 0, echoAt: 0, touch: coarse };
const DELAY = 5000, MAXG = 5;
const t = () => now() - B.t0;
const moving = ms => now() - CR.lastMove < (ms || 600);

/* ---------- your hand. flag 1: pressed (a click, or a finger going down). flag 2: a finger lifting ---------- */
function recMe(flag) { const p = CR.me; if (!p) return; const tt = Math.round(t()), last = CR.path[CR.path.length - 1];
  if (!flag && last && tt - last[0] < 80) return; if (CR.path.length >= 3000) return;
  const pt = [tt, +p.x.toFixed(4), +p.y.toFixed(4)]; if (flag) pt.push(flag); CR.path.push(pt);
  const d = flag === 1 ? 1 : flag === 2 ? 0 : (CR.pd.length ? CR.pd[CR.pd.length - 1] : 0); CR.pd.push(d);
  CR.pu.push(flag === 2 ? tt : (CR.pu.length ? CR.pu[CR.pu.length - 1] : -1e9)); }
function pickAt(x, y) { let best = null, bd = .05;
  for (const h of CR.heads) { if (h.kind === 'me') continue; const d = Math.hypot((h.x - x) * S.W / S.H, h.y - y + (h.touch ? 0 : .012)); if (d < bd) { bd = d; best = h; } }
  return best || { kind: 'me' }; }
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') unlockVoice();            /* iOS only lets her speak from the end of a touch; see touchend */
  const x = e.clientX / innerWidth, y = e.clientY / innerHeight;
  if (e.pointerType === 'touch') { CR.touch = true; CR.me = { x, y, d: true }; }
  else { CR.touch = false; CR.me = { x, y }; CR.clicks.push({ x, y, at: now() }); }
  fence(); recMe(1); CR.lastMove = now(); sendLive(true);
  if (CR.asking) CR.pick = Object.assign({ t: now() }, pickAt(CR.me.x, CR.me.y));
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') { if (!CR.me || !CR.me.d) return; CR.me.x = e.clientX / innerWidth; CR.me.y = e.clientY / innerHeight; }
  else { CR.touch = false; CR.me = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; }
  fence(); CR.lastMove = now(); CR.moved++; recMe(0); sendLive();
}, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType === 'touch' && CR.me) { CR.me.d = false; CR.me.upAt = now(); recMe(2); sendLive(true); } });
addEventListener('pointercancel', e => { if (e.pointerType === 'touch' && CR.me) { CR.me.d = false; CR.me.upAt = now(); recMe(2); } });
addEventListener('touchend', unlockVoice, { passive: true });
addEventListener('click', unlockVoice);
addEventListener('keydown', unlockVoice);
if (!coarse) cv.classList.add('noc');

/* the edges close in. Your hand stops where the dark starts */
const lit = () => Math.max(.12, 1 - CR.dark * .9) - .05;
function fence() { if (!CR.me || CR.dark <= 0) return; const L = lit(), hx = L / (2 * .92), hy = L / 2;
  const x = clamp(CR.me.x, .5 - hx, .5 + hx), y = clamp(CR.me.y, .5 - hy, .5 + hy);
  if (x !== CR.me.x || y !== CR.me.y) { CR.me.x = x; CR.me.y = y; if (++CR.resist % 10 === 0) { tear(.3 + Math.min(.5, CR.resist / 300), 240); bus.emit('resist'); } } }
const mask = document.createElement('canvas'), BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let maskK = -1;
function drawMask(q) {
  if (q <= 0) return; q = Math.round(q * 40) / 40;
  if (q !== maskK || mask.width !== S.Wb || mask.height !== S.Hb) { maskK = q; mask.width = S.Wb; mask.height = S.Hb; const m = mask.getContext('2d'), id = m.createImageData(S.Wb, S.Hb);
    for (let y = 0; y < S.Hb; y++) for (let x = 0; x < S.Wb; x++) {
      const dx = Math.abs(x / S.Wb - .5) * 2, dy = Math.abs(y / S.Hb - .5) * 2, d = Math.max(dx * .92, dy);
      const v = clamp((d - (1 - q * .9)) / .28, 0, 1), th = (BAYER4[(y & 3) * 4 + (x & 3)] + .5) / 16, o = (y * S.Wb + x) * 4;
      if (v > th) { id.data[o] = 5; id.data[o + 1] = 0; id.data[o + 2] = 6; id.data[o + 3] = 255; }
      else if (v > 0 && v > th - .1) { id.data[o] = 110; id.data[o + 1] = 18; id.data[o + 2] = 64; id.data[o + 3] = 255; } }
    m.putImageData(id, 0, 0); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(mask, 0, 0); ctx.restore();
}
S.layers.push(() => { if (CR.darkT0) CR.dark = clamp((now() - CR.darkT0) / CR.darkMs, 0, 1); drawMask(CR.dark); });
function closeIn(ms) { CR.darkT0 = now(); CR.darkMs = ms; }

/* ---------- the one thing on the page: a link ---------- */
const LINK = { t: 'Seeing comes before words.', visited: false, rows: [], box: null };
function linkGeo() { const rows = wrap(LINK.t, Math.max(10, S.wrapCols)), w = Math.max(...rows.map(r => r.length)) * S.cw, h = rows.length * S.lh;
  const x = (S.W - w) / 2, y = S.H * .5 - h / 2; LINK.rows = rows; LINK.box = { x, y, w, h }; return LINK.box; }
const overLink = (nx, ny) => { const b = LINK.box; if (!b || CR.replay) return false; const x = nx * S.W, y = ny * S.H; return x > b.x - S.cw && x < b.x + b.w + S.cw && y > b.y - S.lh * .3 && y < b.y + b.h + S.lh * .2; };
function drawLink() { const b = linkGeo(), hot = CR.me && !CR.touch && overLink(CR.me.x, CR.me.y), col = LINK.visited ? C.mid : hot ? C.hot : C.ink;
  ctx.fillStyle = C.bg; ctx.fillRect(snap(b.x - S.cw * .5), snap(b.y), snap(b.w + S.cw), snap(b.h));
  LINK.rows.forEach((r, i) => { const y = b.y + i * S.lh + BASE * S.s; text(r, b.x + (b.w - r.length * S.cw) / 2, y, { col }); ctx.fillStyle = col; ctx.fillRect(snap(b.x + (b.w - r.length * S.cw) / 2), snap(y + S.s * 2), snap(r.length * S.cw), S.s); }); }
cv.addEventListener('click', e => { if (!LINK.visited && overLink(e.clientX / innerWidth, e.clientY / innerHeight)) { LINK.visited = true; try { history.pushState({ her: 'seen' }, '', '#seen'); } catch (err) {} bus.emit('link'); } });

/* ---------- a recorded walk ---------- */
function idxAt(path, tt) { let lo = 0, hi = path.length - 1; if (tt <= path[0][0]) return 0; if (tt >= path[hi][0]) return hi;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m][0] <= tt) lo = m; else hi = m; } return lo; }
function prep(w) { w.touch = w.path.some(p => p[3] === 2); w.d = []; w.u = []; let d = 0, u = -1e9;
  for (const p of w.path) { if (p[3] === 1) d = 1; if (p[3] === 2) { d = 0; u = p[0]; } w.d.push(d); w.u.push(u); } return w; }
function spawn(first) {
  const used = new Set(CR.ghosts.map(g => g.w.vid)), pool = CR.walks.filter(w => !used.has(w.vid)); if (!pool.length) return;
  const w = pool[(Math.random() * pool.length) | 0], end = w.path[w.path.length - 1][0];
  CR.ghosts.push({ w, off: first ? Math.random() * end * .6 : 0, born: now(), end, hold: 3000 + Math.random() * 6000, lastClick: -1, wasDown: 0 });
}
function stepGhosts() {
  CR.ghosts = CR.ghosts.filter(g => now() - g.born + g.off < g.end + g.hold);
  if (CR.ghosts.length < Math.min(MAXG, CR.walks.length) && chance(.012)) spawn(false);
}

/* ---------- the shared part ---------- */
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function crowdStart() {
  try { await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'); } catch (e) { return; }
  try {
    const db = CR.db = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const [v, w] = await Promise.all([
      db.from('visitors').select('id', { count: 'exact', head: true }),
      db.from('walks').select('sess,vid,path,at').neq('sess', CR.sess).order('at', { ascending: false }).limit(40)]);
    if (!w.error) { CR.walks = (w.data || []).filter(r => Array.isArray(r.path) && r.path.length > 8 && r.path[r.path.length - 1][0] > 4000).map(prep).filter(w => w.touch === coarse); for (let i = 0; i < Math.min(MAXG - 2, CR.walks.length); i++) spawn(true); }
    else console.warn(w.error.message);
    if (!v.error) { CR.before = v.count || 0; CR.ok = true; } else console.warn(v.error.message);
    const ch = CR.ch = db.channel('her-room', { config: { presence: { key: CR.vid }, broadcast: { self: false } } });
    ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(); CR.here = Object.keys(st).filter(k => k !== CR.vid).length; for (const k of CR.live.keys()) if (!st[k]) CR.live.delete(k); });
    ch.on('broadcast', { event: 'p' }, ({ payload: p }) => { if (!p || p.i === CR.vid) return; const o = CR.live.get(p.i) || {};
      if (o.d && !p.d) o.upAt = now(); if (!o.d && p.d) CR.otherTouchAt = now(); o.x = p.x; o.y = p.y; o.d = p.d; o.touch = !!p.t; o.t = now(); if (o.touch === coarse) CR.live.set(p.i, o); else CR.live.delete(p.i); });
    ch.subscribe(async s => { if (s === 'SUBSCRIBED') { try { await ch.track({ at: Date.now() }); } catch (e) {} } });
  } catch (e) { console.warn(e); }
}
let lastSend = 0;
function sendLive(force) { if (!CR.ch || !CR.me || (!force && now() - lastSend < 110)) return; lastSend = now();
  try { CR.ch.send({ type: 'broadcast', event: 'p', payload: { i: CR.vid, x: +CR.me.x.toFixed(4), y: +CR.me.y.toFixed(4), d: CR.me.d ? 1 : 0, t: CR.touch ? 1 : 0 } }); } catch (e) {} }
/* your walk is kept, for whoever comes next */
function keep(final) {
  if (!CR.ok || CR.path.length < 8) return;
  const body = JSON.stringify({ s: CR.sess, vid: CR.vid, p: CR.path });
  try { fetch(SB_URL + '/rest/v1/rpc/keep', { method: 'POST', keepalive: !!final && body.length < 60000, headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body }).catch(() => {}); } catch (e) {}
  if (CR.me) try { fetch(SB_URL + '/rest/v1/rpc/stand', { method: 'POST', keepalive: !!final, headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ vid: CR.vid, px: +(CR.me.x * 100).toFixed(2), py: +(CR.me.y * 100).toFixed(2) }) }).catch(() => {}); } catch (e) {}
}
setInterval(() => { if (now() - CR.lastMove < 20000) keep(false); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(true); });
addEventListener('pagehide', () => keep(true));
crowdStart().finally(() => { CR.done = true; });

/* ---------- drawing ---------- */
const P = (x, y) => [x * S.W, y * S.H];
/* a pointer, the ordinary kind: an outline with a stem */
const PTR = ['X', 'XX', 'X#X', 'X##X', 'X###X', 'X####X', 'X#####X', 'X##XXXX', 'X#X#X', 'XX.X#X', 'X...X#X', '.....XX'];
function drawPtr(x, y, col) { const u = S.s; x = snap(x); y = snap(y);
  PTR.forEach((row, r) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === 'X') { ctx.fillStyle = col; ctx.fillRect(x + i * u, y + r * u, u, u); } else if (c === '#') { ctx.fillStyle = C.bg; ctx.fillRect(x + i * u, y + r * u, u, u); } } }); }
/* a touch: the ring a phone draws under a finger */
const RING = (() => { const out = [], R = 7; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (Math.abs(d - R) < .55 || d < 1.1) out.push([x, y]); } return out; })();
function drawRing(x, y, col, k) { const u = S.s * (k || 1); x = snap(x); y = snap(y); ctx.fillStyle = col; for (const [i, j] of RING) ctx.fillRect(snap(x + i * u), snap(y + j * u), S.s, S.s); }
const TRAIL = 5, TDT = 55, TCOL = () => [C.faint, C.faint, C.dim, C.dim, C.mid];
/* every hand leaves a trail: copies of itself, fading, the way old pointers did */
function trailed(posAt, head, draw) { const cols = TCOL();
  for (let k = TRAIL; k >= 1; k--) { const p = posAt(k * TDT); if (!p) continue; if (Math.hypot((p[0] - head[0]) * S.W, (p[1] - head[1]) * S.H) < S.s * 2) continue; draw(...P(p[0], p[1]), cols[TRAIL - k]); }
  draw(...P(head[0], head[1]), C.ink); }
/* a hand: pointer, or finger. A finger only shows while it touches, and for a moment after it lifts */
function hand(touch, down, sinceUp, head, posAt) {
  if (!touch) { trailed(posAt, head, overLink(head[0], head[1]) ? (x, y, c) => drawHand(x - S.s * 2, y, c) : drawPtr); return true; }
  if (down) { trailed(posAt, head, drawRing); return true; }
  if (sinceUp < 500) drawRing(...P(head[0], head[1]), sinceUp < 220 ? C.mid : C.dim, 1 + sinceUp / 500 * .7);
  return false;
}
function histAt(h, d) { const tt = now() - d; let q = null; for (const x of h) { if (x[0] <= tt) q = x; else break; } return q && [q[1], q[2]]; }
function clickMark(x, y, age) { if (age > 500) return; const k = age / 500, r = (2 + k * 5) * S.s; ctx.fillStyle = k < .5 ? C.ink : C.mid;
  const [cx, cy] = P(x, y); ctx.fillRect(snap(cx - r), snap(cy), S.s, S.s); ctx.fillRect(snap(cx + r), snap(cy), S.s, S.s); ctx.fillRect(snap(cx), snap(cy - r), S.s, S.s); ctx.fillRect(snap(cx), snap(cy + r), S.s, S.s); }
function drawWorld() {
  if (CR.replay) { const v = LINK.visited; LINK.visited = false; drawLink(); LINK.visited = v; return drawReplay(); }
  drawLink();
  stepGhosts(); CR.heads = []; fence();
  /* the recorded ones */
  for (const g of CR.ghosts) { const w = g.w, tt = Math.min(now() - g.born + g.off, g.end), i = idxAt(w.path, tt), p = w.path[i];
    if (!w.touch) { for (let j = Math.max(0, g.lastClick); j < w.path.length && w.path[j][0] <= tt; j++) if (w.path[j][3] === 1) { g.clickAt = now(); g.cx = w.path[j][1]; g.cy = w.path[j][2]; g.lastClick = j + 1; }
      if (g.clickAt) clickMark(g.cx, g.cy, now() - g.clickAt); }
    if (w.touch && w.d[i] && !g.wasDown) CR.otherTouchAt = now(); g.wasDown = w.d[i];
    if (hand(w.touch, w.d[i], tt - w.u[i], [p[1], p[2]], d => { const q = w.path[idxAt(w.path, tt - d)]; return [q[1], q[2]]; }))
      CR.heads.push({ kind: 'ghost', touch: w.touch, x: p[1], y: p[2], at: w.at, mine: w.vid === CR.vid }); }
  /* the ones here now */
  for (const [, o] of CR.live) { o.sx = o.sx === undefined ? o.x : lerp(o.sx, o.x, .25); o.sy = o.sy === undefined ? o.y : lerp(o.sy, o.y, .25);
    (o.h = o.h || []).push([now(), o.sx, o.sy]); if (o.h.length > 40) o.h.shift();
    if (hand(o.touch, o.d, now() - (o.upAt || 0), [o.sx, o.sy], d => histAt(o.h, d))) CR.heads.push({ kind: 'live', touch: o.touch, x: o.sx, y: o.sy }); }
  /* you, a few seconds ago */
  if (!coarse && CR.path.length && t() > DELAY) { const T1 = t() - DELAY, i = idxAt(CR.path, T1), p = CR.path[i], tch = CR.touch;
    if (tch && CR.pd[i] && !CR.echoWas) CR.echoAt = now(); CR.echoWas = CR.pd[i];
    if (p[0] <= T1 && hand(tch, CR.pd[i], T1 - CR.pu[i], [p[1], p[2]], d => { const q = CR.path[idxAt(CR.path, T1 - d)]; return [q[1], q[2]]; }))
      CR.heads.push({ kind: 'delayed', touch: tch, x: p[1], y: p[2] }); }
  /* you */
  for (const c of CR.clicks) clickMark(c.x, c.y, now() - c.at); if (CR.clicks.length > 8) CR.clicks.shift();
  if (CR.me) { (CR.mh = CR.mh || []).push([now(), CR.me.x, CR.me.y]); if (CR.mh.length > 40) CR.mh.shift();
    if (hand(CR.touch, CR.me.d, now() - (CR.me.upAt || 0), [CR.me.x, CR.me.y], d => histAt(CR.mh, d))) CR.heads.push({ kind: 'me', x: CR.me.x, y: CR.me.y }); }
}
/* ---------- the next one will see this: your walk, alone, from the start ---------- */
function drawReplay() { const R = CR.replay, tt = R.at(); if (tt < 0) return; const path = CR.path, i = idxAt(path, tt), p = path[i];
  if (!p || p[0] > tt) return; hand(CR.touch, CR.pd[i], tt - CR.pu[i], [p[1], p[2]], d => { const q = path[idxAt(path, tt - d)]; return [q[1], q[2]]; });
  if (!CR.touch && p[3] === 1 && tt - p[0] < 400) clickMark(p[1], p[2], tt - p[0]); }

/* ---------- answering with your hand: up and down is yes, side to side is no ---------- */
function readHead(ms) { return new Promise(res => {
  const seg = Math.min(S.W, S.H) * .035; let last = null, ax = null, ay = null, sx = 0, sy = 0, rx = 0, ry = 0, ex = 0, ey = 0, done = false, lastRev = now();
  const fin = v => { if (done) return; done = true; removeEventListener('pointermove', mv); res(v); };
  const mv = e => { if (e.pointerType === 'touch' && !(CR.me && CR.me.d)) return; const x = e.clientX, y = e.clientY; if (!last) { last = { x, y }; ax = { x, y }; ay = { x, y }; return; }
    const dx = x - ax.x, dy = y - ay.y, tn = now();
    if (tn - lastRev > 1300) { rx = ry = 0; ex = ey = 0; }                 /* a nod is one continuous movement; wandering doesn't add up */
    if (Math.abs(dx) > seg) { const d = Math.sign(dx); if (sx && d !== sx) { rx++; lastRev = tn; } sx = d; ax = { x, y }; ex += Math.abs(dx); }
    if (Math.abs(dy) > seg) { const d = Math.sign(dy); if (sy && d !== sy) { ry++; lastRev = tn; } sy = d; ay = { x, y }; ey += Math.abs(dy); }
    if (ry >= 3 && ey > ex * 1.6) fin('yes'); else if (rx >= 3 && ex > ey * 1.6) fin('no'); };
  addEventListener('pointermove', mv, { passive: true }); setTimeout(() => fin(null), ms); }); }
window.__crowd = CR;
