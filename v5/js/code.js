/* the dark. A page far bigger than your screen: her own source, too dim to read.
   It lights only around hands, yours and the others'. What she knows about you is written into it.
   A few words are links. Following one takes you deeper, and she does something. */
'use strict';
const CODE = { on: false, ready: false, rows: [], cw: coarse ? 26 : 46, per: coarse ? 36 : 40, gap: 4, links: [], cam: { x: 0, y: 0, tx: 0, ty: 0 }, drag: null, visited: new Set(), R: 1, out: false, freeze: false };
const UNLIT = '#200513';
const BERGER = ['// Seeing comes before words.', '// We only see what we look at.', '// To look is an act of choice.'];
/* what she knows, kept up to date as she learns it */
const YOU = [
  () => '// you: ' + ID,
  () => '// ' + hm() + ' ' + band(nowH()),
  () => X.battLevel !== null ? '// ' + X.battLevel + '%' + (X.charging ? ', plugged in' : '') : '// battery: withheld',
  () => '// ' + voicesNow().length + ' voices. this one: ' + (V.voice ? V.voice.name.replace(/\s*\(.*$/, '') : '?'),
  () => '// ' + (CR.before !== null ? CR.before : '?') + ' before you',
  () => '// here ' + Math.round(here() / 1000) + 's',
  () => '// ' + innerWidth + ' x ' + innerHeight,
  () => '// hand moved ' + CR.moved + ' times',
  () => '// alone: ' + (ST.alone || '?'),
  () => '// behind you: ' + (ST.behind || '?'),
  () => '// looked away ' + B.leaves + ' times',
  () => '// camera: ' + (ST.cam ? 'on' : X.devices && X.devices.videoinput ? 'there' : 'none'),
];
/* her links: a word in her own code, and what happens if you follow it */
const LINKDEFS = [
  { name: 'remember', find: 'function remember(', word: 'remember', ok: () => true },
  { name: 'note', find: 'function leaveNote(', word: 'leaveNote', ok: () => !!(navigator.clipboard && navigator.clipboard.writeText) },
  { name: 'full', find: 'function goFull(', word: 'goFull', ok: () => canFull() },
  { name: 'hand', find: 'function lockHand(', word: 'lockHand', ok: () => canLock() },
  { name: 'buzz', find: 'function buzz(', word: 'buzz', ok: () => canBuzz },
];
async function buildCode() {
  const files = ['web', 'control', 'flow', 'ask', 'crowd', 'code', 'cam', 'voice', 'sense'];
  const texts = await Promise.all(files.map(f => fetch('js/' + f + '.js', { cache: 'force-cache' }).then(r => r.ok ? r.text() : '', () => '')));
  const rows = []; let n = 0, y = 0, b = 0;
  texts.forEach((src, fi) => { if (!src) return; rows.push({ t: '// ' + files[fi] + '.js', kind: 'head' });
    src.split('\n').forEach(l => { l = l.replace(/\t/g, '  ').replace(/^(\s+)/, m => ' '.repeat(Math.min(6, m.length >> 1))); if (!l.trim()) return;
      for (let i = 0, first = true; i < l.length; i += first ? CODE.cw : CODE.cw - 2, first = false) { rows.push({ t: (first ? '' : '  ') + l.substr(i, first ? CODE.cw : CODE.cw - 2), kind: 'code' });
        if (++n % 7 === 3) rows.push({ f: YOU[y++ % YOU.length], kind: 'you' });
        if (n % 61 === 30) rows.push({ t: BERGER[b++ % BERGER.length], kind: 'you' }); } }); });
  CODE.rows = rows; CODE.links = [];
  for (const d of LINKDEFS) { if (!safe(d.ok, false)) continue; const i = rows.findIndex(r => r.kind === 'code' && r.t.indexOf(d.find) === 0); if (i < 0) continue;
    CODE.links.push({ name: d.name, i, c: rows[i].t.indexOf(d.word), len: d.word.length, to: 0 }); }
  CODE.links.sort((p, q) => p.i - q.i);
  /* each link lands you near the next one; the last drops you far inside */
  CODE.links.forEach((L, k) => { L.to = CODE.links[k + 1] ? CODE.links[k + 1].i : Math.min(rows.length - 1, L.i + CODE.per * 6); });
  CODE.ready = rows.length > 0;
}
const colOf = i => Math.floor(i / CODE.per) * (CODE.cw + CODE.gap), rowOf = i => i % CODE.per;
const fieldW = () => Math.ceil(CODE.rows.length / CODE.per) * (CODE.cw + CODE.gap) * S.cw, fieldH = () => CODE.per * S.lh;
function panCode(dx, dy) { CODE.cam.tx = clamp(CODE.cam.tx + dx, -S.W * .4, Math.max(0, fieldW() - S.W * .5)); CODE.cam.ty = clamp(CODE.cam.ty + dy, -S.H * .4, Math.max(0, fieldH() - S.H * .5)); }
/* put row i a little off-centre, so you have to reach for it */
function goTo(i, fx, fy) { CODE.cam.tx = colOf(i) * S.cw - S.W * (fx === undefined ? .3 : fx); CODE.cam.ty = rowOf(i) * S.lh - S.H * (fy === undefined ? .55 : fy); panCode(0, 0); }
function enterCode() { CODE.on = true; CODE.out = false; CODE.R = 1; goTo(CODE.links.length ? CODE.links[0].i : 0, .45, .72); CODE.cam.x = CODE.cam.tx; CODE.cam.y = CODE.cam.ty; }
function exitCode() { CODE.on = false; CODE.drag = null; }
/* a mouse can drag the page; anything can tap a link */
cv.addEventListener('pointerdown', e => { if (!CODE.on) return; CODE.drag = { x: e.clientX, y: e.clientY, moved: 0, mouse: e.pointerType !== 'touch' }; });
addEventListener('pointermove', e => { const d = CODE.drag; if (!CODE.on || !d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY; if (d.mouse && !CODE.freeze) panCode(-dx, -dy); }, { passive: true });
addEventListener('pointerup', e => { const d = CODE.drag; if (!CODE.on || !d) return; CODE.drag = null; if (d.moved < 14) clickCode(e.clientX, e.clientY); });
addEventListener('wheel', e => { if (CODE.on && !CODE.freeze) panCode(e.deltaX, e.deltaY); }, { passive: true });
function linkRect(L) { return { x: (colOf(L.i) + L.c) * S.cw - CODE.cam.x, y: rowOf(L.i) * S.lh - CODE.cam.y, w: L.len * S.cw, h: S.lh }; }
function clickCode(x, y) { if (CODE.out || CODE.freeze) return; const px = coarse ? S.cw * 2.5 : S.cw, py = coarse ? S.lh * .9 : S.lh * .25;
  for (const L of CODE.links) { const r = linkRect(L); if (x > r.x - px && x < r.x + r.w + px && y > r.y - py && y < r.y + r.h + py) {
    const first = !CODE.visited.has(L.name); CODE.visited.add(L.name); goTo(L.to); tear(.4, 260); bus.emit('codeLink', { name: L.name, first }); return; } } }
/* every hand carries a light. Yours gets smaller */
function codeLights() { const out = [], R0 = S.cw * (coarse ? 6 : 8.5);
  if (CR.me) { const a = coarse ? (CR.me.d ? 1 : clamp(1 - (now() - (CR.me.upAt || 0)) / 2500, 0, 1)) : 1; if (a > 0 && CODE.R > .02) out.push({ x: CR.me.x * S.W, y: CR.me.y * S.H, R: R0 * CODE.R * (.6 + .4 * a), k: a }); }
  if (!CR.hideOthers) for (const h of CR.heads) if (h.kind !== 'me') out.push({ x: h.x * S.W, y: h.y * S.H, R: R0 * .7 * Math.max(.5, CODE.R), k: .7 });
  return out; }
function drawCode() {
  const cam = CODE.cam;
  /* push toward an edge and the page slides that way */
  if (CR.me && CR.inside !== false && !CODE.freeze && !CODE.out && !CODE.drag && !document.pointerLockElement && (!coarse || CR.me.d)) { const e = .11, sp = S.cw * .4, m = CR.me;
    if (m.x < e) panCode(-sp * (1 - m.x / e), 0); else if (m.x > 1 - e) panCode(sp * (1 - (1 - m.x) / e), 0);
    if (m.y < e) panCode(0, -sp * (1 - m.y / e)); else if (m.y > 1 - e) panCode(0, sp * (1 - (1 - m.y) / e)); }
  cam.x += (cam.tx - cam.x) * .12; cam.y += (cam.ty - cam.y) * .12;
  if (CODE.out) return;
  const Ls = codeLights(), span = CODE.cw + CODE.gap, ncol = Math.ceil(CODE.rows.length / CODE.per);
  const c0 = Math.floor(cam.x / S.cw) - 1, c1 = c0 + S.cols + 3, r0 = Math.max(0, Math.floor(cam.y / S.lh) - 1), r1 = Math.min(CODE.per, r0 + S.N + 3);
  for (let col = Math.max(0, Math.floor(c0 / span)); col < ncol; col++) { const x0 = col * span; if (x0 > c1) break; if (x0 + CODE.cw < c0) continue;
    for (let r = r0; r < r1; r++) { const row = CODE.rows[col * CODE.per + r]; if (!row) continue;
      const str = row.f ? row.f() : row.t, y = r * S.lh - cam.y + BASE * S.s, ym = y - S.lh * .35, near = Ls.filter(l => Math.abs(ym - l.y) < l.R);
      for (let k = 0; k < str.length; k++) { const ch = str[k]; if (ch === ' ') continue; const x = (x0 + k) * S.cw - cam.x; if (x < -S.cw || x > S.W) continue;
        let l = 0; for (const q of near) { const d = Math.hypot((x + S.cw / 2 - q.x) / 1.2, ym - q.y); if (d < q.R) l = Math.max(l, (1 - d / q.R) * q.k); }
        ctx.fillStyle = row.kind === 'you' ? (l > .3 ? C.hot : l > .1 ? C.ink : UNLIT) : (l > .55 ? C.ink : l > .3 ? C.mid : l > .1 ? C.dim : UNLIT);
        ctx.fillText(ch, snap(x), snap(y)); } } }
  /* a link can always just be made out: an underline in the dark */
  for (const L of CODE.links) { const r = linkRect(L); if (r.x > S.W || r.x + r.w < 0 || r.y > S.H || r.y < -S.lh) continue; const v = CODE.visited.has(L.name);
    let l = 0; for (const q of Ls) { const d = Math.hypot(r.x + r.w / 2 - q.x, r.y + S.lh * .5 - q.y); if (d < q.R) l = Math.max(l, 1 - d / q.R); }
    ctx.fillStyle = v ? (l > .2 ? C.mid : C.faint) : (l > .2 ? C.hot : C.mid); ctx.fillRect(snap(r.x), snap(r.y + BASE * S.s + S.s * 2), snap(r.w), S.s);
    if (l > .1) { ctx.fillStyle = v ? C.mid : C.hot; for (let k = 0; k < L.len; k++) ctx.fillText(CODE.rows[L.i].t[L.c + k], snap(r.x + k * S.cw), snap(r.y + BASE * S.s)); } }
}
