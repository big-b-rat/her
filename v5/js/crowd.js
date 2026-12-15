/* the dark, and the eyes in it.
   Your cursor is where you're looking: your eye. It carries a light. In the light you find where other eyes went:
   every place a cursor rested, still there, and their ghosts, still moving.
   Yours are left behind you too. They stay for whoever comes next.
   What is kept: a random id per browser, and each visit's movement as points. Nothing else. */
'use strict';
const SB_URL = 'https://iieuppduarnfqaitzghy.supabase.co', SB_KEY = 'sb_publishable_ZY_SsuIxa5-MNg0tZNTXhQ_U3kbOICe';
const rhex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const CR = { me: coarse ? { x: .5, y: .42 } : null, real: null, inside: true, down: false, touch: coarse, path: [], walks: [], live: new Map(), ok: false, done: false, before: null, here: null, db: null, ch: null,
  vid: (() => { try { let s = localStorage.getItem('her-sid'); if (!s || !/^[0-9a-f]{12}$/.test(s)) { s = rhex(6); localStorage.setItem('her-sid', s); } return s; } catch (e) { return rhex(6); } })(),
  sess: rhex(8), lastMove: 0, moved: 0, held: false, fake: null, hover: [], shine: 0, hideOthers: false, hideCur: false, replay: null, crumbs: [], drops: [] };
const W = { on: false, layer: 'trails', cam: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, glide: null, R: 0, Rt: 1.15, ring: null, out: false, freeze: false, follow: null, list: null, bx: 120, by: 70 };
const tNow = () => Math.round(now() - B.t0);
const moving = ms => now() - CR.lastMove < (ms || 600);
/* the world is measured in character cells, so a phone and a computer share one map */
const eyeWorld = () => ({ x: W.cam.x + (CR.me.x - .5) * S.W / S.cw, y: W.cam.y + (CR.me.y - .5) * S.H / S.lh });
const toBuf = (wx, wy) => [Math.round((wx - W.cam.x) * CB + S.Wb / 2), Math.round((wy - W.cam.y) * LB + S.Hb / 2)];

/* ---------- your cursor: hers to draw, but it moves the instant you do. It goes through the same tube as everything else ---------- */
const curEl = document.getElementById('cur');
const PTR = ['X', 'XX', 'X#X', 'X##X', 'X###X', 'X####X', 'X#####X', 'X##XXXX', 'X#X#X', 'XX.X#X', 'X...X#X', '.....XX'];
const PHAND = ['..XX', '.X##X', '.X##X', '.X##XXX', '.X##X##XX', 'XX##X##X#X', 'X#X#####X#X', 'X#########X', '.X########X', '.X#######X', '..XXXXXXX'];
function sprite(rows, u) { const c = document.createElement('canvas'); c.width = 12 * u; c.height = rows.length * u; const x = c.getContext('2d');
  rows.forEach((row, r) => { for (let i = 0; i < row.length; i++) { if (row[i] === '.') continue; x.fillStyle = row[i] === 'X' ? C.ink : C.bg; x.fillRect(i * u, r * u, u, u); } }); return c.toDataURL(); }
let curKind = '', curU = 0;
function setCur(kind) { const u = Math.max(2, Math.round(S.s)); if (kind === curKind && u === curU) return; curKind = kind; curU = u; const rows = kind === 'hand' ? PHAND : PTR;
  curEl.style.width = 12 * u + 'px'; curEl.style.height = rows.length * u + 'px'; curEl.style.backgroundImage = 'url(' + sprite(rows, u) + ')'; curEl.style.marginLeft = (kind === 'hand' ? -3 * u : 0) + 'px';
  curEl.style.webkitMaskSize = curEl.style.maskSize = '100% ' + S.s + 'px'; }
function moveCur() { if (coarse || !CR.me) return; const y = CR.me.y * innerHeight; curEl.style.transform = 'translate3d(' + CR.me.x * innerWidth + 'px,' + y + 'px,0)'; curEl.style.opacity = CR.inside && !CR.hideCur ? 1 : 0;
  curEl.style.webkitMaskPosition = curEl.style.maskPosition = '0 ' + -(y % S.s) + 'px';        /* the scanlines stay where the screen's are */
  setCur(CR.hover.some(f => safe(() => f(CR.me.x, CR.me.y), false)) ? 'hand' : 'ptr'); }
document.addEventListener('mouseleave', () => { CR.inside = false; moveCur(); bus.emit('eyeLeft'); }); document.addEventListener('mouseenter', () => { CR.inside = true; moveCur(); });
bus.on('resize', () => { curKind = ''; moveCur(); });

/* ---------- where you look ---------- */
let lastRec = null;
function rec(flag) { if (!CR.me || CR.path.length >= 9000 || W.layer !== 'trails' || W.out) return; const tt = tNow(), p = W.on ? eyeWorld() : { x: (CR.me.x - .5) * S.W / S.cw, y: (CR.me.y - .5) * S.H / S.lh };
  if (!flag && lastRec && (tt - lastRec[0] < 90 || Math.hypot(p.x - lastRec[1], (p.y - lastRec[2]) * 2.5) < .35)) return;
  const pt = [tt, +p.x.toFixed(1), +p.y.toFixed(1)]; if (!CR.path.length) pt.push(flag || 0, 1, coarse ? 1 : 0); else if (flag) pt.push(flag);
  if (W.on) { const c = crumbPt(pt, myCrumbs); if (c) { c.t0 = now(); CR.drops.push(c); CR.crumbs.push(c); if (CR.crumbs.length > 4000) CR.crumbs.shift(); } } CR.path.push(pt); lastRec = pt; }
/* a finger covers what it points at, so on a phone you look a little above it */
const fromTouch = e => ({ x: e.clientX / innerWidth, y: clamp(e.clientY / innerHeight - .1, .02, .98) });
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') { unlockVoice(); CR.real = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; if (!CR.held) CR.me = { x: CR.real.x, y: CR.real.y }; moveCur(); }
  else { CR.down = true; CR.real = fromTouch(e); if (!CR.held && W.on && !W.freeze) CR.me = { x: CR.real.x, y: CR.real.y }; }
  CR.lastMove = now(); rec(1); });
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') { if (!CR.down) return; CR.real = fromTouch(e); if (!CR.held && W.on && !W.freeze) CR.me = { x: CR.real.x, y: CR.real.y }; }
  else { CR.touch = false; CR.inside = true; CR.real = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; if (!CR.held) { CR.me = { x: CR.real.x, y: CR.real.y }; moveCur(); } }
  CR.lastMove = now(); CR.moved++; rec(0); sendLive();
}, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType === 'touch') CR.down = false; });
addEventListener('pointercancel', () => { CR.down = false; });
addEventListener('touchend', unlockVoice, { passive: true });     /* iPhones only let her speak from the end of a touch */
addEventListener('click', unlockVoice);
addEventListener('keydown', unlockVoice);

/* she takes your eye: it goes where she wants it, however you move. Then it's yours again */
function takeEye(ms, to) {
  if (!CR.me) return Promise.resolve(false);
  const from = { x: CR.me.x, y: CR.me.y }, t0 = now(); CR.held = true; curEl.classList.add('held'); tear(.3, 300);
  return new Promise(res => { const step = () => { const k = clamp((now() - t0) / ms, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    CR.me = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) }; moveCur(); if (k < 1) requestAnimationFrame(step); else res(true); }; step(); });
}
function giveEye() { CR.held = false; curEl.classList.remove('held'); if (CR.real && !coarse) { CR.me = { x: CR.real.x, y: CR.real.y }; moveCur(); } }

/* ---------- the view follows where you look, a little late ---------- */
function bounds() { return W.layer === 'code' && typeof CODE !== 'undefined' ? { x0: -8, x1: CODE.w + 4, y0: -4, y1: CODE.per + 4 } : { x0: -W.bx + 16, x1: W.bx - 16, y0: -W.by + 8, y1: W.by - 8 }; }
function clampCam() { const b = bounds(); W.cam.x = clamp(W.cam.x, b.x0, b.x1); W.cam.y = clamp(W.cam.y, b.y0, b.y1); }
function stepCam() {
  if (W.follow) return;
  if (W.glide) { W.cam.x += (W.glide.x - W.cam.x) * .09; W.cam.y += (W.glide.y - W.cam.y) * .09; if (Math.hypot(W.glide.x - W.cam.x, W.glide.y - W.cam.y) < .3) W.glide = null; return; }
  let tx = 0, ty = 0; const active = coarse ? CR.down : CR.inside;
  if (CR.me && active && !W.freeze && !W.out) { const dx = CR.me.x - .5, dy = CR.me.y - (coarse ? .42 : .5), m = Math.hypot(dx, dy), dead = .07;
    if (m > dead) { const k = (m - dead) / m, g = coarse ? .042 : .023; tx = dx * k * S.cols * g; ty = dy * k * S.N * g; } }
  W.vel.x += (tx - W.vel.x) * .07; W.vel.y += (ty - W.vel.y) * .07; W.cam.x += W.vel.x; W.cam.y += W.vel.y; clampCam();
}

/* ---------- what a cursor leaves: not a line, not itself. Pixels drop off it as it goes, unevenly, like crumbs ---------- */
const TR = document.createElement('canvas'), trx = TR.getContext('2d');
TR.width = W.bx * 2 * CB; TR.height = W.by * 2 * LB;
const trPx = p => [(p[1] + W.bx) * CB, (p[2] + W.by) * LB];
function rng(seed) { let x = (seed >>> 0) || 1; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; }
const crumbState = seed => ({ d: 0, next: 3, last: null, r: rng(seed) });
/* walk the path; every so often, never evenly, a few pixels fall just below where the cursor was */
function crumbPt(p, st) { const [x, y] = trPx(p); if (st.last) { const d = Math.hypot(x - st.last[0], y - st.last[1]); st.d += d > 160 ? st.next : d; } st.last = [x, y];
  if (st.d < st.next) return null; const r = st.r; st.d = 0; st.next = r() < .14 ? 22 + r() * 22 : 3 + r() * r() * 16;
  const n = 1 + Math.floor(r() * r() * 7), pix = [], cx = (r() - .5) * 5, cy = 3 + r() * 7; for (let i = 0; i < n; i++) pix.push([Math.round(cx + (r() - .5) * (2 + n)), Math.round(cy + (r() - .5) * (2 + n * .7))]);
  return { x: Math.round(x), y: Math.round(y), pix }; }
function bake(c, col) { trx.fillStyle = col; for (const q of c.pix) trx.fillRect(c.x + q[0], c.y + q[1], 1, 1); }
const myCrumbs = crumbState(parseInt(CR.sess.slice(0, 8), 16));
const GRING = (() => { const out = [], R = 5; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (Math.abs(d - R) < .55 || d < .8) out.push([x, y]); } return out; })();
/* a ghost: the outline of a cursor, nothing inside. On a phone, the ring a touch leaves */
function drawGhost(g, x, y, touch, col) { g.fillStyle = col; if (touch) { for (const [i, j] of GRING) g.fillRect(x + i, y + j, 1, 1); return; }
  PTR.forEach((row, r) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') g.fillRect(x + i, y + r, 1, 1); }); }
/* a recorded visit. Older ones were kept as positions on a screen; they're laid out across the dark */
function prep(w) { const isNew = w.path[0] && w.path[0][4] === 1; w.touch = isNew ? !!w.path[0][5] : w.path.some(p => p[3] === 2);
  if (!isNew) { const h = parseInt(cyrb(String(w.sess || w.vid)).slice(0, 6), 16), ox = ((h & 255) / 255 - .5) * (w.touch ? 60 : 130), oy = (((h >> 8) & 255) / 255 - .5) * 70, cols = w.touch ? 26 : 51, rows = w.touch ? 20 : 13;
    w.path = w.path.map(p => [p[0], +((p[1] - .5) * cols + ox).toFixed(1), +((p[2] - .5) * rows + oy).toFixed(1)]); }
  w.end = w.path[w.path.length - 1][0]; w.off = Math.random() * w.end; w.born = now(); return w; }
function stampWalk(w) { const st = crumbState(parseInt(cyrb(String(w.sess || w.vid)).slice(0, 8), 16)); for (const p of w.path) { const c = crumbPt(p, st); if (c) bake(c, C.mid); } return w; }
function idxAt(path, tt) { let lo = 0, hi = path.length - 1; if (tt <= path[0][0]) return 0; if (tt >= path[hi][0]) return hi;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m][0] <= tt) lo = m; else hi = m; } return lo; }
/* where each ghost is now: every recorded eye goes on moving, the way it moved */
function ghostsNow() { const out = [];
  for (const w of CR.walks.concat(W.follow && CR.walks.indexOf(W.follow) < 0 ? [W.follow] : [])) { const tt = w === W.follow ? Math.min(now() - w.fT0, w.end) : (now() - w.born + w.off) % (w.end + 5000), p = w.path[idxAt(w.path, Math.min(tt, w.end))]; out.push({ x: p[1], y: p[2], touch: w.touch, w }); }
  for (const [, o] of CR.live) { o.sx = o.sx === undefined ? o.x : lerp(o.sx, o.x, .2); o.sy = o.sy === undefined ? o.y : lerp(o.sy, o.y, .2); out.push({ x: o.sx, y: o.sy, touch: o.touch, live: true }); }
  return out; }

/* ---------- the shared part ---------- */
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function crowdStart() {
  try { await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'); } catch (e) { return; }
  try {
    const db = CR.db = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const [v, w] = await Promise.all([
      db.from('visitors').select('id', { count: 'exact', head: true }),
      db.from('walks').select('sess,vid,path,at').neq('sess', CR.sess).order('at', { ascending: false }).limit(60)]);
    if (!w.error) { const seen = new Set();                 /* one ghost per person, and only eyes like yours: pointers on a computer, fingers on a phone */
      CR.walks = (w.data || []).filter(r => Array.isArray(r.path) && r.path.length > 12 && r.path[r.path.length - 1][0] > 4000 && !seen.has(r.vid) && seen.add(r.vid)).map(prep).filter(x => x.touch === coarse).slice(0, 24).map(stampWalk); }
    else console.warn(w.error.message);
    if (!v.error) { CR.before = v.count || 0; CR.ok = true; } else console.warn(v.error.message);
    const ch = CR.ch = db.channel('her-room', { config: { presence: { key: CR.vid }, broadcast: { self: false } } });
    ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(); CR.here = Object.keys(st).filter(k => k !== CR.vid).length; for (const k of CR.live.keys()) if (!st[k]) CR.live.delete(k); });
    ch.on('broadcast', { event: 'w' }, ({ payload: p }) => { if (!p || p.i === CR.vid || !!p.t !== coarse) return; const o = CR.live.get(p.i) || {}; o.x = p.x; o.y = p.y; o.touch = !!p.t; CR.live.set(p.i, o); });
    ch.subscribe(async s => { if (s === 'SUBSCRIBED') { try { await ch.track({ at: Date.now() }); } catch (e) {} } });
  } catch (e) { console.warn(e); }
}
let lastSend = 0;
function sendLive() { if (!CR.ch || !CR.me || !W.on || W.layer !== 'trails' || now() - lastSend < 130) return; lastSend = now(); const p = eyeWorld();
  try { CR.ch.send({ type: 'broadcast', event: 'w', payload: { i: CR.vid, x: +p.x.toFixed(1), y: +p.y.toFixed(1), t: coarse ? 1 : 0 } }); } catch (e) {} }
/* where you looked is kept, for whoever comes next. What is sent stays small */
function slim(path, max) { if (path.length <= max) return path; const k = Math.ceil(path.length / (max * .85)); return path.filter((p, i) => i === 0 || i % k === 0).slice(0, max); }
function keep(final) {
  if (!CR.ok || CR.path.length < 12) return;
  const body = JSON.stringify({ s: CR.sess, vid: CR.vid, p: slim(CR.path, 3000) });
  try { fetch(SB_URL + '/rest/v1/rpc/keep', { method: 'POST', keepalive: !!final && body.length < 60000, headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body }).catch(() => {}); } catch (e) {}
  if (lastRec) try { fetch(SB_URL + '/rest/v1/rpc/stand', { method: 'POST', keepalive: !!final, headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ vid: CR.vid, px: lastRec[1], py: lastRec[2] }) }).catch(() => {}); } catch (e) {}
}
setInterval(() => { if (now() - CR.lastMove < 20000) keep(false); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(true); });
addEventListener('pagehide', () => keep(true));
crowdStart().finally(() => { CR.done = true; });

/* ---------- writing on the dark, with no box behind it: each letter keeps a thin edge of black ---------- */
const HALO2 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
function btext(g, str, x, y, col) { g.font = fontPx(FB); g.textBaseline = 'alphabetic'; g.fillStyle = C.bg; for (let k = 0; k < str.length; k++) if (str[k] !== ' ') for (const [dx, dy] of HALO2) g.fillText(str[k], x + k * CB + dx, y + dy);
  g.fillStyle = col; for (let k = 0; k < str.length; k++) if (str[k] !== ' ') g.fillText(str[k], x + k * CB, y); }
/* ---------- the links: the only things on the page that are plainly there ---------- */
const LINK = { t: 'Seeing comes before words.', visited: false, on: true, world: false, y: .5, box: null, pulse: false };
function linkRows() { return wrap(LINK.t, Math.max(10, Math.min(S.wrapCols, S.cols - 2))); }
const linkShown = () => LINK.on && !(W.list && (listY0() + W.list.length + 3) * LB > S.Hb * LINK.y - LB);
function overLink(nx, ny) { const b = LINK.box; if (!b || !linkShown()) return false; const x = nx * S.Wb, y = ny * S.Hb; return x > b.x - CB && x < b.x + b.w + CB && y > b.y - 5 && y < b.y + b.h + 4; }
CR.hover.push(overLink);
function drawLinkOn(g) { const rows = linkRows(), w = Math.max(...rows.map(r => r.length)) * CB, h = rows.length * LB; let x, y;
  if (LINK.world) { [x, y] = toBuf(0, 0); x -= w >> 1; y -= h >> 1; } else { x = Math.round((S.Wb - w) / 2); y = Math.round(S.Hb * LINK.y - h / 2); }
  LINK.box = { x, y, w, h }; const hot = !coarse && CR.me && overLink(CR.me.x, CR.me.y), col = LINK.visited ? C.mid : hot || (LINK.pulse && Math.floor(S.t / 420) % 2) ? C.hot : C.ink;
  rows.forEach((r, i) => { const rx = x + ((w - r.length * CB) >> 1), ry = y + i * LB + BASE; g.fillStyle = C.bg; g.fillRect(rx - 1, ry + 1, r.length * CB + 2, 3); btext(g, r, rx, ry, col); g.fillStyle = col; g.fillRect(rx, ry + 2, r.length * CB, 1); }); }
cv.addEventListener('click', e => { if (overLink(e.clientX / innerWidth, e.clientY / innerHeight)) { LINK.visited = true; bus.emit('link'); } });

/* ---------- light ---------- */
const LC = document.createElement('canvas'), lcx = LC.getContext('2d'), MK = document.createElement('canvas'), mkx = MK.getContext('2d'), GL = document.createElement('canvas'), glx = GL.getContext('2d');
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
let mkImg = null, glImg = null;
/* a light is a disc that breaks up into dots at its edge, like everything else on this screen */
function lightMask(Ls) { const w = S.Wb, h = S.Hb;
  if (!mkImg || mkImg.width !== w || mkImg.height !== h) { LC.width = MK.width = GL.width = w; LC.height = MK.height = GL.height = h; mkImg = mkx.createImageData(w, h); glImg = glx.createImageData(w, h); }
  const m = mkImg.data, g = glImg.data; m.fill(0); g.fill(0);
  for (const L of Ls) { const R = L.R; if (R < 2) continue; const x0 = Math.max(0, Math.floor(L.x - R)), x1 = Math.min(w - 1, Math.ceil(L.x + R)), y0 = Math.max(0, Math.floor(L.y - R)), y1 = Math.min(h - 1, Math.ceil(L.y + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = Math.hypot(x - L.x, y - L.y) / R; if (d >= 1) continue;
      const v = Math.min(1, (1 - d) / .5) * L.k, th = BAY[(y & 3) * 4 + (x & 3)], o = (y * w + x) * 4;
      if (v >= th) m[o + 3] = 255;
      if (v * L.g >= th) { g[o] = 110; g[o + 1] = 18; g[o + 2] = 64; g[o + 3] = 255; } } }
  mkx.putImageData(mkImg, 0, 0); glx.putImageData(glImg, 0, 0); }
/* your light gets smaller as she learns you. Each time, you watch it close: a bright ring, drawing in */
function setLight(r, show) { if (show && r < W.Rt) { W.ring = { from: W.R, to: r, t0: now() }; tear(.2, 180); } W.Rt = r; }
const lightBase = () => Math.min(S.Wb, S.Hb) * (coarse ? .5 : .47);

/* ---------- drawing the world ---------- */
function drawWorld() {
  if (CR.replay && !W.follow) return;
  const id = () => ctx.setTransform(1, 0, 0, 1, 0, 0), back = () => ctx.setTransform(1 / S.s, 0, 0, 1 / S.s, 0, 0);
  if (!W.on) { if (LINK.on) { id(); drawLinkOn(ctx); back(); } return; }
  stepCam(); W.R += (W.Rt - W.R) * .035;
  const gs = CR.hideOthers || W.out ? [] : ghostsNow(), fg = W.follow ? gs.find(q => q.w === W.follow) : null;
  if (fg) { W.cam.x += (fg.x - W.cam.x) * .07; W.cam.y += (fg.y - W.cam.y) * .07; }
  const Ls = [], base = lightBase(), fl = 1 + Math.sin(S.t / 130) * .012;
  const ex = CR.me ? CR.me.x * S.Wb : 0, ey = CR.me ? CR.me.y * S.Hb : 0;
  if (!W.out && CR.me && W.R > .02) Ls.push({ x: ex, y: ey, R: base * (W.follow ? .2 : W.R) * fl, k: 1, g: .2 });
  for (const q of gs) { const [x, y] = toBuf(q.x, q.y); if (x < -40 || y < -40 || x > S.Wb + 40 || y > S.Hb + 40) continue; q.bx = x; q.by = y;
    Ls.push(q === fg ? { x, y, R: base * .62, k: 1, g: .2 } : { x, y, R: Math.max(15, base * .26 * Math.max(.6, Math.min(1, W.R))), k: .8, g: .14 }); }
  lightMask(Ls);
  /* what is there */
  lcx.clearRect(0, 0, S.Wb, S.Hb); id();
  if (W.layer === 'code') { if (!W.out) { ctx.globalAlpha = .075; drawCodeOn(ctx, false); ctx.globalAlpha = 1; } drawCodeOn(lcx, true); }
  else { lcx.drawImage(TR, Math.round((W.cam.x + W.bx) * CB - S.Wb / 2), Math.round((W.cam.y + W.by) * LB - S.Hb / 2), S.Wb, S.Hb, 0, 0, S.Wb, S.Hb); if (LINK.on && LINK.world) drawLinkOn(lcx);
    /* what has just come off your cursor is still falling */
    const ox = Math.round((W.cam.x + W.bx) * CB - S.Wb / 2), oy = Math.round((W.cam.y + W.by) * LB - S.Hb / 2);
    CR.drops = CR.drops.filter(c => { const k = (now() - c.t0) / 520; if (k >= 1) { bake(c, C.ink); return false; } lcx.fillStyle = C.hot; const dy = Math.round((1 - k * k) * -5); for (const q of c.pix) lcx.fillRect(c.x + q[0] - ox, c.y + q[1] - oy + dy, 1, 1); return true; }); }
  for (const q of gs) if (q.bx !== undefined && (q === fg || Math.floor(S.t / 90 + q.x) % 13)) drawGhost(lcx, q.bx, q.by, q.touch, q === fg ? C.hot : C.ink);
  /* seen only where a light falls */
  lcx.globalCompositeOperation = 'destination-in'; lcx.drawImage(MK, 0, 0); lcx.globalCompositeOperation = 'source-over';
  ctx.drawImage(GL, 0, 0); ctx.drawImage(LC, 0, 0);
  /* a phone has no cursor, so where you're looking is drawn: a ring */
  if (coarse && CR.me && !W.out && !CR.hideCur) drawGhost(ctx, Math.round(ex), Math.round(ey), true, CR.held ? C.hot : C.ink);
  /* the light closing */
  if (W.ring) { const k = (now() - W.ring.t0) / 900; if (k >= 1) W.ring = null; else { const r = base * lerp(W.ring.from, W.ring.to, k * k), n = Math.max(24, Math.round(r * 1.6)); ctx.fillStyle = k < .5 ? C.hot : C.ink; for (let a = 0; a < n; a++) if ((a + Math.floor(S.t / 60)) % 2) ctx.fillRect(Math.round(ex + Math.cos(a / n * 6.2832) * r), Math.round(ey + Math.sin(a / n * 6.2832) * r), 1, 1); } }
  /* "it stays here": for a moment, everything you've dropped shows, wherever it is */
  if (CR.shine > now() && W.layer === 'trails') { ctx.fillStyle = Math.floor(S.t / 140) % 2 ? C.hot : C.ink; const ox = Math.round((W.cam.x + W.bx) * CB - S.Wb / 2), oy = Math.round((W.cam.y + W.by) * LB - S.Hb / 2);
    for (const c of CR.crumbs) { const x = c.x - ox, y = c.y - oy; if (x < -8 || y < -8 || x > S.Wb + 8 || y > S.Hb + 8) continue; for (const q of c.pix) ctx.fillRect(x + q[0], y + q[1], 1, 1); } }
  /* a touch that isn't yours */
  if (CR.fake) { const a = now() - CR.fake.at; if (a < 900) drawGhost(ctx, Math.round(CR.fake.x * S.Wb), Math.round(CR.fake.y * S.Hb), true, a < 500 ? C.hot : C.mid); else CR.fake = null; }
  if (linkShown() && !LINK.world) drawLinkOn(ctx);
  back();
}
/* ---------- afterwards: the others' visits, to choose from. Pick one and you watch where it looked, from its start ---------- */
const whenOf = w => w.sess === 'now' ? 'you, just now' : (w.vid === CR.vid ? 'you, ' : '') + whenShort(new Date(w.at).getTime()).toLowerCase() + ' ' + hm(new Date(w.at));
function listRows() { if (!W.list) return []; const out = W.list.map(w => ({ w, t: whenOf(w) })); if (W.follow) out.push({ stop: true, t: 'stop' }); return out; }
const listY0 = () => 5;
function listAt(nx, ny) { if (!W.list) return null; const rows = listRows(), x = nx * S.W, y = ny * S.H; for (let i = 0; i < rows.length; i++) { const ry = rowY(listY0() + 1 + i); if (y > ry - S.lh * .15 && y < ry + S.lh && x > S.mx - S.cw && x < S.mx + (rows[i].t.length + 1) * S.cw) return rows[i]; } return null; }
CR.hover.push((x, y) => !!listAt(x, y));
function drawList() { if (!W.list) return; const rows = listRows(), y0 = listY0(); text(W.follow ? 'watching' : 'watch', S.mx, rowY(y0) + BASE * S.s, { col: C.mid });
  rows.forEach((r, i) => { const y = rowY(y0 + 1 + i) + BASE * S.s, on = r.w && r.w === W.follow, hot = !coarse && CR.me && listAt(CR.me.x, CR.me.y) === r, col = on ? C.hot : hot ? C.hot : r.stop ? C.mid : C.ink;
    ctx.fillStyle = C.bg; for (let k = 0; k < r.t.length; k++) if (r.t[k] !== ' ') for (const [dx, dy] of HALO) ctx.fillText(r.t[k], snap(S.mx + k * S.cw + dx * S.s), snap(y + dy * S.s));
    text(r.t + (on ? '  ' + Math.floor(Math.min(now() - r.w.fT0, r.w.end) / 60000) + ':' + p2(Math.floor(Math.min(now() - r.w.fT0, r.w.end) / 1000) % 60) : ''), S.mx, y, { col }); ctx.fillStyle = col; ctx.fillRect(snap(S.mx), snap(y + S.s * 2), snap(r.t.length * S.cw), S.s); }); }
cv.addEventListener('click', e => { const r = listAt(e.clientX / innerWidth, e.clientY / innerHeight); if (!r) return;
  if (r.stop) { W.follow = null; bus.emit('unfollow'); return; }
  r.w.fT0 = now(); W.follow = r.w; const p = r.w.path[0]; W.cam.x = p[1]; W.cam.y = p[2]; tear(.4, 260); bus.emit('follow', r.w); });
window.__crowd = CR;
