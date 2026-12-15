/* under the dark: her own source, laid out to be read. Too dim to read until a light falls on it.
   What she knows about you is written into it, where she found it out. A few names are links. */
'use strict';
const CODE = { ready: false, rows: [], per: 46, cw: coarse ? 28 : 44, gap: 6, w: 0, ncol: 0, tiles: new Map(), links: [], visited: new Set() };
const BERGER = ['// Seeing comes before words.', '// We only see what we look at.', '// To look is an act of choice.'];
/* what she knows, kept up to date as she learns it */
const YOU = [
  () => '// you: ' + ID,
  () => '// ' + hm() + ' ' + band(nowH()),
  () => X.battLevel !== null ? '// ' + X.battLevel + '%' + (X.charging ? ', plugged in' : '') : '// battery: withheld',
  () => '// ' + voicesNow().length + ' voices',
  () => '// ' + (CR.before !== null ? CR.before : '?') + ' before you',
  () => '// here ' + Math.round(here() / 1000) + 's',
  () => '// ' + innerWidth + ' x ' + innerHeight,
  () => '// moved ' + CR.moved + ' times',
  () => '// alone: ' + (ST.alone || '?'),
  () => '// behind you: ' + (ST.behind || '?'),
  () => '// looked away: ' + B.leaves,
  () => '// camera: ' + (ST.cam ? 'on' : X.devices && X.devices.videoinput ? 'there' : 'none'),
];
/* things she can do to the browser you're in. Each is one press away, and says so */
const ACTS = [
  { name: 'screen', say: '// I take the whole screen.', call: 'takeTheScreen()', ok: () => canFull() },
  { name: 'eye', say: '// I take your eye.', call: 'takeYourEye()', ok: () => canLock() },
  { name: 'buzz', say: '// I touch you back.', call: 'touchYou()', ok: () => canBuzz },
  { name: 'print', say: '// I print what I have on you.', call: 'printYou()', ok: () => true },
];
async function buildCode() {
  const files = ['web', 'cam', 'flow', 'crowd', 'ask', 'code', 'control', 'voice', 'sense'];
  const texts = await Promise.all(files.map(f => fetch('src/' + f + '.' + CODE.cw + '.txt', { cache: 'force-cache' }).then(r => r.ok ? r.text() : '', () => '')));
  const rows = [{ t: '// her', kind: 'head' }, { t: '// press what is underlined.', kind: 'you' }, { t: '', kind: 'blank' }]; let since = 0, y = 0, b = 0, inC = false; CODE.links = [];
  for (const a of ACTS) { if (!safe(a.ok, false)) continue; rows.push({ t: a.say, kind: 'you' }); CODE.links.push({ name: a.name, i: rows.length, c: 0, len: a.call.length, word: a.call }); rows.push({ t: a.call, kind: 'act' }, { t: '', kind: 'blank' }); }
  while (rows.length % CODE.per) rows.push({ t: '', kind: 'blank' });        /* her source starts in the next column */
  texts.forEach((src, fi) => { if (!src) return; rows.push({ t: '// ' + files[fi] + '.js', kind: 'head' }, { t: '', kind: 'blank' });
    for (const l of src.split('\n')) { const tr = l.trim();
      if (!tr) { rows.push({ t: '', kind: 'blank' }); continue; }
      let kind = 'code'; if (inC) { kind = 'cmt'; if (tr.indexOf('*/') >= 0) inC = false; } else if (tr.indexOf('//') === 0) kind = 'cmt'; else if (tr.indexOf('/*') === 0) { kind = 'cmt'; inC = tr.indexOf('*/') < 0; }
      rows.push({ t: l, kind });
      /* after a statement ends, now and then: something about you */
      if (kind === 'code' && ++since >= 9 && /[;}]$/.test(tr) && !inC) { since = 0; rows.push(y % 6 === 5 ? { t: BERGER[b++ % BERGER.length], kind: 'you' } : { f: YOU[y % YOU.length], kind: 'you' }); y++; } } });
  CODE.rows = rows; CODE.ncol = Math.ceil(rows.length / CODE.per); CODE.w = CODE.ncol * (CODE.cw + CODE.gap);
  CODE.ready = rows.length > 0;
}
const colX = i => Math.floor(i / CODE.per) * (CODE.cw + CODE.gap), rowY2 = i => i % CODE.per;
/* a column of her, drawn once and kept */
function tile(col) { let t = CODE.tiles.get(col); if (t) return t;
  if (CODE.tiles.size > 10) CODE.tiles.delete(CODE.tiles.keys().next().value);
  t = document.createElement('canvas'); t.width = CODE.cw * CB; t.height = CODE.per * LB; const g = t.getContext('2d'); g.font = fontPx(FB); g.textBaseline = 'alphabetic';
  for (let r = 0; r < CODE.per; r++) { const row = CODE.rows[col * CODE.per + r]; if (!row || !row.t || row.kind === 'you' || row.kind === 'act') continue; g.fillStyle = row.kind === 'cmt' ? C.mid : row.kind === 'head' ? C.hot : C.ink;
    for (let k = 0; k < row.t.length && k < CODE.cw; k++) if (row.t[k] !== ' ') g.fillText(row.t[k], k * CB, r * LB + BASE); }
  CODE.tiles.set(col, t); return t; }
function linkBox(L) { const [x, y] = toBuf(colX(L.i) + L.c, rowY2(L.i)); return { x, y, w: L.len * CB, h: LB }; }
function overCodeLink(nx, ny) { if (!W.on || W.layer !== 'code' || W.out || W.freeze) return null; const x = nx * S.Wb, y = ny * S.Hb, px = coarse ? CB * 3 : CB, py = coarse ? LB * .8 : 3;
  for (const L of CODE.links) { const r = linkBox(L); if (x > r.x - px && x < r.x + r.w + px && y > r.y - py && y < r.y + r.h + py) return L; } return null; }
CR.hover.push((x, y) => !!overCodeLink(x, y));
/* pressing one does it. It runs inside your press, which is the only time a browser allows these */
cv.addEventListener('click', e => { const L = overCodeLink(e.clientX / innerWidth, e.clientY / innerHeight); if (!L) return; const first = !CODE.visited.has(L.name); CODE.visited.add(L.name); bus.emit('codeLink', { name: L.name, first }); });
function enterCode() { W.layer = 'code'; W.cam.x = coarse ? 11 : 16; W.cam.y = 6; W.vel.x = W.vel.y = 0; W.glide = null; clampCam(); }
/* lit: the real thing. Unlit: the same, almost not there */
function drawCodeOn(g, lit) {
  const x0 = W.cam.x - S.Wb / 2 / CB, x1 = W.cam.x + S.Wb / 2 / CB, span = CODE.cw + CODE.gap; g.font = fontPx(FB); g.textBaseline = 'alphabetic';
  for (let col = Math.max(0, Math.floor(x0 / span)); col < CODE.ncol && col * span < x1; col++) { const [bx, by] = toBuf(col * span, 0); g.drawImage(tile(col), bx, by);
    if (!lit) continue;
    for (let r = 0; r < CODE.per; r++) { const row = CODE.rows[col * CODE.per + r]; if (!row || row.kind !== 'you') continue; const y = by + r * LB; if (y < -LB || y > S.Hb) continue;
      const str = (row.f ? row.f() : row.t).slice(0, CODE.cw); g.fillStyle = C.hot; for (let k = 0; k < str.length; k++) if (str[k] !== ' ') g.fillText(str[k], bx + k * CB, y + BASE); } }
  for (const L of CODE.links) { const r = linkBox(L); if (r.x > S.Wb || r.x + r.w < 0 || r.y > S.Hb || r.y < -LB) continue; const v = CODE.visited.has(L.name);
    if (lit) { g.fillStyle = v ? C.mid : C.hot; for (let k = 0; k < L.len; k++) g.fillText(L.word[k], r.x + k * CB, r.y + BASE); g.fillRect(r.x, r.y + BASE + 2, r.w, 1); }
    else { const a = g.globalAlpha; g.globalAlpha = v ? .25 : .7; g.fillStyle = C.ink; g.fillRect(r.x, r.y + BASE + 2, r.w, 1); g.globalAlpha = a; } }
}
