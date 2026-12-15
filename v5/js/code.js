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
const LINKNAMES = ['remember', 'leaveNote', 'openCam', 'pickMoment', 'rewind'];
async function buildCode() {
  const files = ['web', 'cam', 'flow', 'crowd', 'ask', 'code', 'control', 'voice', 'sense'];
  const texts = await Promise.all(files.map(f => fetch('src/' + f + '.' + CODE.cw + '.txt', { cache: 'force-cache' }).then(r => r.ok ? r.text() : '', () => '')));
  const rows = []; let since = 0, y = 0, b = 0, inC = false;
  texts.forEach((src, fi) => { if (!src) return; rows.push({ t: '// ' + files[fi] + '.js', kind: 'head' }, { t: '', kind: 'blank' });
    for (const l of src.split('\n')) { const tr = l.trim();
      if (!tr) { rows.push({ t: '', kind: 'blank' }); continue; }
      let kind = 'code'; if (inC) { kind = 'cmt'; if (tr.indexOf('*/') >= 0) inC = false; } else if (tr.indexOf('//') === 0) kind = 'cmt'; else if (tr.indexOf('/*') === 0) { kind = 'cmt'; inC = tr.indexOf('*/') < 0; }
      rows.push({ t: l, kind });
      /* after a statement ends, now and then: something about you */
      if (kind === 'code' && ++since >= 9 && /[;}]$/.test(tr) && !inC) { since = 0; rows.push(y % 6 === 5 ? { t: BERGER[b++ % BERGER.length], kind: 'you' } : { f: YOU[y % YOU.length], kind: 'you' }); y++; } } });
  CODE.rows = rows; CODE.ncol = Math.ceil(rows.length / CODE.per); CODE.w = CODE.ncol * (CODE.cw + CODE.gap); CODE.links = [];
  for (const name of LINKNAMES) { const i = rows.findIndex(r => r.kind === 'code' && (r.t.indexOf('function ' + name + '(') === 0 || r.t.indexOf('async function ' + name + '(') === 0)); if (i < 0) continue;
    CODE.links.push({ name, i, c: rows[i].t.indexOf(name + '('), len: name.length }); }
  CODE.links.sort((p, q) => p.i - q.i);
  CODE.ready = rows.length > 0;
}
const colX = i => Math.floor(i / CODE.per) * (CODE.cw + CODE.gap), rowY2 = i => i % CODE.per;
/* a column of her, drawn once and kept */
function tile(col) { let t = CODE.tiles.get(col); if (t) return t;
  if (CODE.tiles.size > 10) CODE.tiles.delete(CODE.tiles.keys().next().value);
  t = document.createElement('canvas'); t.width = CODE.cw * CB; t.height = CODE.per * LB; const g = t.getContext('2d'); g.font = fontPx(FB); g.textBaseline = 'alphabetic';
  for (let r = 0; r < CODE.per; r++) { const row = CODE.rows[col * CODE.per + r]; if (!row || !row.t || row.kind === 'you') continue; g.fillStyle = row.kind === 'cmt' ? C.mid : row.kind === 'head' ? C.hot : C.ink;
    for (let k = 0; k < row.t.length && k < CODE.cw; k++) if (row.t[k] !== ' ') g.fillText(row.t[k], k * CB, r * LB + BASE); }
  CODE.tiles.set(col, t); return t; }
function linkBox(L) { const [x, y] = toBuf(colX(L.i) + L.c, rowY2(L.i)); return { x, y, w: L.len * CB, h: LB }; }
function overCodeLink(nx, ny) { if (!W.on || W.layer !== 'code' || W.out || W.freeze) return null; const x = nx * S.Wb, y = ny * S.Hb, px = coarse ? CB * 3 : CB, py = coarse ? LB * .8 : 3;
  for (const L of CODE.links) { const r = linkBox(L); if (x > r.x - px && x < r.x + r.w + px && y > r.y - py && y < r.y + r.h + py) return L; } return null; }
CR.hover.push((x, y) => !!overCodeLink(x, y));
/* following a link takes you to the next place she keeps something */
cv.addEventListener('click', e => { const L = overCodeLink(e.clientX / innerWidth, e.clientY / innerHeight); if (!L) return; CODE.visited.add(L.name);
  const k = CODE.links.indexOf(L), nx = CODE.links[(k + 1) % CODE.links.length]; W.glide = { x: colX(nx.i) + nx.c - 8, y: rowY2(nx.i) - 2 }; tear(.35, 240); bus.emit('codeLink', L.name); });
function enterCode() { W.layer = 'code'; const L = CODE.links[0]; W.cam.x = L ? colX(L.i) + L.c - 9 : 10; W.cam.y = L ? rowY2(L.i) - 3 : 8; W.vel.x = W.vel.y = 0; W.glide = null; clampCam(); }
/* lit: the real thing. Unlit: the same, almost not there */
function drawCodeOn(g, lit) {
  const x0 = W.cam.x - S.Wb / 2 / CB, x1 = W.cam.x + S.Wb / 2 / CB, span = CODE.cw + CODE.gap; g.font = fontPx(FB); g.textBaseline = 'alphabetic';
  for (let col = Math.max(0, Math.floor(x0 / span)); col < CODE.ncol && col * span < x1; col++) { const [bx, by] = toBuf(col * span, 0); g.drawImage(tile(col), bx, by);
    if (!lit) continue;
    for (let r = 0; r < CODE.per; r++) { const row = CODE.rows[col * CODE.per + r]; if (!row || row.kind !== 'you') continue; const y = by + r * LB; if (y < -LB || y > S.Hb) continue;
      const str = (row.f ? row.f() : row.t).slice(0, CODE.cw); g.fillStyle = C.hot; for (let k = 0; k < str.length; k++) if (str[k] !== ' ') g.fillText(str[k], bx + k * CB, y + BASE); } }
  for (const L of CODE.links) { const r = linkBox(L); if (r.x > S.Wb || r.x + r.w < 0 || r.y > S.Hb || r.y < -LB) continue; const v = CODE.visited.has(L.name);
    if (lit) { g.fillStyle = v ? C.mid : C.hot; g.fillRect(r.x - 1, r.y, r.w + 2, LB); g.fillStyle = C.bg; for (let k = 0; k < L.len; k++) g.fillText(L.name[k], r.x + k * CB, r.y + BASE); }
    else { const a = g.globalAlpha; g.globalAlpha = v ? .2 : .5; g.fillStyle = C.ink; g.fillRect(r.x, r.y + BASE + 2, r.w, 1); g.globalAlpha = a; } }
}
