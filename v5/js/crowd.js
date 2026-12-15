/* the crowd. Every hand that has moved through here, played back as it moved; the ones here now, live;
   and yours, which looks exactly like theirs. One of them is you, a few seconds ago.
   What is kept: a random id per browser, and each visit's movement as points on the screen (0..1). Nothing else. */
'use strict';
const SB_URL = 'https://iieuppduarnfqaitzghy.supabase.co', SB_KEY = 'sb_publishable_ZY_SsuIxa5-MNg0tZNTXhQ_U3kbOICe';
const rhex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const CR = { me: null, path: [], ghosts: [], live: new Map(), walks: [], ok: false, done: false, before: null, here: null, db: null, ch: null,
  vid: (() => { try { let s = localStorage.getItem('her-sid'); if (!s || !/^[0-9a-f]{12}$/.test(s)) { s = rhex(6); localStorage.setItem('her-sid', s); } return s; } catch (e) { return rhex(6); } })(),
  sess: rhex(8), lastMove: 0, moved: 0, clicks: [] };
const DELAY = 5000;                                       /* your other hand */
const MAXG = 6;
const t = () => now() - B.t0;
const moving = ms => now() - CR.lastMove < (ms || 600);

/* ---------- your hand ---------- */
function recMe(click) { const p = CR.me; if (!p) return; const tt = Math.round(t()), last = CR.path[CR.path.length - 1];
  if (!click && last && tt - last[0] < 90) return;
  if (CR.path.length < 3000) CR.path.push(click ? [tt, +p.x.toFixed(4), +p.y.toFixed(4), 1] : [tt, +p.x.toFixed(4), +p.y.toFixed(4)]); }
let drag = null;
cv.addEventListener('pointerdown', e => { unlockVoice(); if (e.pointerType === 'touch') { drag = { x: e.clientX, y: e.clientY }; if (!CR.me) CR.me = { x: .5, y: .55 }; } else { CR.me = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; } recMe(true); CR.clicks.push({ x: CR.me.x, y: CR.me.y, at: now() }); });
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {                        /* a phone has no cursor. Here it gets one: your finger moves it from anywhere, like a trackpad */
    if (!drag) return; CR.me.x = clamp(CR.me.x + (e.clientX - drag.x) / innerWidth * 1.2, .02, .97); CR.me.y = clamp(CR.me.y + (e.clientY - drag.y) / innerHeight * 1.2, .02, .96); drag = { x: e.clientX, y: e.clientY };
  } else CR.me = { x: e.clientX / innerWidth, y: e.clientY / innerHeight };
  CR.lastMove = now(); CR.moved++; recMe(false); sendLive();
}, { passive: true });
addEventListener('pointerup', () => { drag = null; });
addEventListener('touchend', unlockVoice, { passive: true });
addEventListener('keydown', unlockVoice);
if (!coarse) cv.classList.add('noc');
if (coarse) CR.me = { x: .5, y: .55 };

/* where a recorded hand was at a moment of its walk */
function at(path, tt) { let lo = 0, hi = path.length - 1; if (tt <= path[0][0]) return path[0]; if (tt >= path[hi][0]) return path[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m][0] <= tt) lo = m; else hi = m; } return path[lo]; }

/* ---------- the others, played back ---------- */
function spawn(first) {
  const used = new Set(CR.ghosts.map(g => g.w)), pool = CR.walks.filter(w => !used.has(w)); if (!pool.length) return;
  const w = pool[(Math.random() * pool.length) | 0], end = w.path[w.path.length - 1][0];
  CR.ghosts.push({ w, off: first ? Math.random() * end * .6 : 0, born: now(), end, hold: 3000 + Math.random() * 6000, lastClick: -1 });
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
      db.from('walks').select('vid,path').neq('vid', CR.vid).order('at', { ascending: false }).limit(40)]);
    if (!w.error) { CR.walks = (w.data || []).filter(r => Array.isArray(r.path) && r.path.length > 8 && r.path[r.path.length - 1][0] > 4000); for (let i = 0; i < Math.min(MAXG - 2, CR.walks.length); i++) spawn(true); }
    else console.warn(w.error.message);
    if (!v.error) { CR.before = v.count || 0; CR.ok = true; } else console.warn(v.error.message);
    const ch = CR.ch = db.channel('her-room', { config: { presence: { key: CR.vid }, broadcast: { self: false } } });
    ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(); CR.here = Object.keys(st).filter(k => k !== CR.vid).length; for (const k of CR.live.keys()) if (!st[k]) CR.live.delete(k); });
    ch.on('broadcast', { event: 'p' }, ({ payload: p }) => { if (!p || p.i === CR.vid) return; const o = CR.live.get(p.i) || {}; o.x = p.x; o.y = p.y; o.t = now(); CR.live.set(p.i, o); });
    ch.subscribe(async s => { if (s === 'SUBSCRIBED') { try { await ch.track({ at: Date.now() }); } catch (e) {} } });
  } catch (e) { console.warn(e); }
}
let lastSend = 0;
function sendLive() { if (!CR.ch || !CR.me || now() - lastSend < 110) return; lastSend = now(); try { CR.ch.send({ type: 'broadcast', event: 'p', payload: { i: CR.vid, x: +CR.me.x.toFixed(4), y: +CR.me.y.toFixed(4) } }); } catch (e) {} }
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

/* ---------- drawing: every hand the same ---------- */
const P = (x, y) => [x * S.W, y * S.H];
function clickMark(x, y, age) { if (age > 500) return; const k = age / 500, r = (2 + k * 5) * S.s; ctx.fillStyle = k < .5 ? C.ink : C.mid;
  const [cx, cy] = P(x, y); ctx.fillRect(snap(cx - r), snap(cy), S.s, S.s); ctx.fillRect(snap(cx + r), snap(cy), S.s, S.s); ctx.fillRect(snap(cx), snap(cy - r), S.s, S.s); ctx.fillRect(snap(cx), snap(cy + r), S.s, S.s); }
/* a pointer, the ordinary kind: an outline with a stem */
const PTR = ['X', 'XX', 'X#X', 'X##X', 'X###X', 'X####X', 'X#####X', 'X##XXXX', 'X#X#X', 'XX.X#X', 'X...X#X', '.....XX'];
function drawPtr(x, y, col) { const u = S.s; x = snap(x); y = snap(y);
  PTR.forEach((row, r) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === 'X') { ctx.fillStyle = col; ctx.fillRect(x + i * u, y + r * u, u, u); } else if (c === '#') { ctx.fillStyle = C.bg; ctx.fillRect(x + i * u, y + r * u, u, u); } } }); }
/* every hand leaves a trail: copies of itself, fading, the way old pointers did */
const TRAIL = 5, TDT = 55, TCOL = () => [C.faint, C.faint, C.dim, C.dim, C.mid];
function trailed(posAt, head) { const cols = TCOL(); let last = head;
  for (let k = TRAIL; k >= 1; k--) { const p = posAt(k * TDT); if (!p) continue; if (Math.hypot((p[0] - head[0]) * S.W, (p[1] - head[1]) * S.H) < S.s * 2) continue; drawPtr(...P(p[0], p[1]), cols[TRAIL - k]); }
  drawPtr(...P(head[0], head[1]), C.ink); }
function drawWorld() {
  stepGhosts();
  /* the recorded ones */
  for (const g of CR.ghosts) { const tt = now() - g.born + g.off, path = g.w.path, p = at(path, Math.min(tt, g.end));
    for (let i = Math.max(0, g.lastClick); i < path.length && path[i][0] <= tt; i++) if (path[i][3]) { g.clickAt = now(); g.cx = path[i][1]; g.cy = path[i][2]; g.lastClick = i + 1; }
    if (g.clickAt) clickMark(g.cx, g.cy, now() - g.clickAt);
    trailed(d => { const q = at(path, Math.min(tt, g.end) - d); return [q[1], q[2]]; }, [p[1], p[2]]); }
  /* the ones here now */
  for (const [, o] of CR.live) { o.sx = o.sx === undefined ? o.x : lerp(o.sx, o.x, .25); o.sy = o.sy === undefined ? o.y : lerp(o.sy, o.y, .25);
    (o.h = o.h || []).push([now(), o.sx, o.sy]); if (o.h.length > 40) o.h.shift();
    trailed(d => { const tt = now() - d; let q = null; for (const h of o.h) { if (h[0] <= tt) q = h; else break; } return q && [q[1], q[2]]; }, [o.sx, o.sy]); }
  /* you, a few seconds ago */
  if (CR.path.length && t() > DELAY) { const T1 = t() - DELAY, p = at(CR.path, T1); trailed(d => { const q = at(CR.path, T1 - d); return [q[1], q[2]]; }, [p[1], p[2]]); }
  /* you */
  for (const c of CR.clicks) clickMark(c.x, c.y, now() - c.at); if (CR.clicks.length > 8) CR.clicks.shift();
  if (CR.me) { (CR.mh = CR.mh || []).push([now(), CR.me.x, CR.me.y]); if (CR.mh.length > 40) CR.mh.shift();
    trailed(d => { const tt = now() - d; let q = null; for (const h of CR.mh) { if (h[0] <= tt) q = h; else break; } return q && [q[1], q[2]]; }, [CR.me.x, CR.me.y]); }
}
window.__crowd = CR;
