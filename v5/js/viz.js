/* readouts: when she tells you something she knows, the screen shows the measurement itself. Every one is drawn from the real value */
'use strict';
const VZ = { seis: [], lastPtr: null };
function vr(x, y, w, h, col) { ctx.fillStyle = col || C.ink; ctx.fillRect(snap(x), snap(y), Math.max(S.s, snap(w)), Math.max(S.s, snap(h))); }
function vframe(x, y, w, h, col, t) { const u = S.s * (t || 1); vr(x, y, w, u, col); vr(x, y + h - u, w, u, col); vr(x, y, u, h, col); vr(x + w - u, y, u, h, col); }
function bigText(str, x, y, k, col) { ctx.font = fontPx(S.F * k); ctx.fillStyle = col || C.ink; for (let i = 0; i < str.length; i++) if (str[i] !== ' ') ctx.fillText(str[i], snap(x + i * S.cw * k), snap(y)); ctx.font = fontPx(S.F); }
const vlabel = (str, x, y, col) => text(str, x, y + BASE * S.s, { col: col || C.mid });       /* y = top of a text row */
const blink = ms => Math.floor(S.t / (ms || 400)) % 2 === 0;

/* your hand, live: the phone's own shaking, or how fast the cursor is moving */
function sampleSeis() { let v = 0;
  if (coarse && MO.has && MO.s.length) v = clamp((MO.s[MO.s.length - 1].m - 9.81) / 2.5, -1, 1);
  else if (B.ptr) { if (VZ.lastPtr) v = clamp(Math.hypot(B.ptr.x - VZ.lastPtr.x, B.ptr.y - VZ.lastPtr.y) / 30, 0, 1) * (VZ.seis.length % 2 ? 1 : -1); VZ.lastPtr = { x: B.ptr.x, y: B.ptr.y }; }
  VZ.seis.push(v); if (VZ.seis.length > 500) VZ.seis.shift(); }
function drawSeis(x, y, w, h) { const u = S.s, n = Math.floor(w / u), mid = y + h / 2, len = VZ.seis.length; vr(x, mid, w, u, C.dim);
  for (let i = 0; i < n; i++) { const v = VZ.seis[len - n + i] || 0; if (Math.abs(v) < .02) continue; const yy = mid - v * h / 2; vr(x + i * u, Math.min(mid, yy), u, Math.abs(yy - mid) + u, Math.abs(v) > .5 ? C.hot : C.ink); } }
function identBits(id) { const h = cyrb(id + 'mark'), b = []; for (let i = 0; i < 15; i++) b.push(parseInt(h[i], 16) % 2); return b; }
function drawIdent(x, y, cell) { const b = identBits(ID); for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const cc = c < 3 ? c : 4 - c; if (b[r * 3 + cc]) vr(x + c * cell, y + r * cell, cell, cell, C.ink); } }

const VIZ = {
  battery(g) { const u = S.s, lvl = X.battLevel === null ? 0 : X.battLevel, bw = 70 * u, bh = 30 * u, n = Math.ceil(lvl / 10);
    vframe(g.x, g.y, bw, bh, C.ink, 2); vr(g.x + bw, g.y + bh / 2 - 5 * u, 3 * u, 10 * u, C.ink);
    for (let i = 0; i < 10; i++) { const on = i < n, edge = X.charging ? i === n : i === n - 1, x = g.x + 5 * u + i * 6 * u;
      if (edge ? blink(350) : on) vr(x, g.y + 5 * u, 5 * u, bh - 10 * u, edge ? C.hot : C.ink); else if (!on) vr(x + 2 * u, g.y + bh / 2 - u, u, 2 * u, C.dim); }
    bigText(lvl + '%', g.x, g.y + bh + 30 * u, 2, C.ink); vlabel(X.charging ? 'CHARGING' : 'DRAINING', g.x + 4 * S.cw * 2 + S.cw, g.y + bh + 14 * u, X.charging ? C.mid : C.hot); },
  clock(g) { const d = new Date(), u = S.s, s = ((d.getHours() % 12) || 12) + (blink(500) ? ':' : ' ') + p2(d.getMinutes()) + (blink(500) ? ':' : ' ') + p2(d.getSeconds());
    bigText(s, g.x, g.y + 26 * u, 2, C.ink); vlabel((d.getHours() < 12 ? 'AM ' : 'PM ') + d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase(), g.x, g.y + 34 * u); vlabel(tz.toUpperCase().slice(0, S.wrapCols), g.x, g.y + 34 * u + S.lh, C.dim); },
  stopwatch(g) { const s = Math.floor(here() / 1000), u = S.s; bigText(p2(Math.floor(s / 60)) + (blink(500) ? ':' : ' ') + p2(s % 60), g.x, g.y + 26 * u, 2, C.ink); vlabel('WITH ME', g.x, g.y + 34 * u); },
  ident(g) { const u = S.s, c = 9 * u; vframe(g.x, g.y, c * 5 + 6 * u, c * 5 + 6 * u, C.mid); drawIdent(g.x + 3 * u, g.y + 3 * u, c);
    const tx = g.x + c * 5 + 6 * u + S.cw; vlabel(ID, tx, g.y, C.ink); vlabel('VISIT ' + VISIT, tx, g.y + S.lh); },
  device(g) { const u = S.s;
    if (coarse) { const ph = 76 * u, pw = Math.round(ph * Math.min(screen.width, screen.height) / Math.max(screen.width, screen.height) / u) * u; vframe(g.x, g.y, pw, ph, C.ink, 2); vframe(g.x + 4 * u, g.y + 6 * u, pw - 8 * u, ph - 14 * u, C.dim); vr(g.x + pw / 2 - 5 * u, g.y + ph - 5 * u, 10 * u, u, C.ink);
      const tx = g.x + pw + S.cw; vlabel(screen.width + 'x' + screen.height, tx, g.y, C.ink); vlabel('@' + (devicePixelRatio || 1) + 'x', tx, g.y + S.lh); if (nav.hardwareConcurrency) vlabel(nav.hardwareConcurrency + ' CORES', tx, g.y + S.lh * 2, C.dim); }
    else { const k = 90 * u / screen.width, sw = 90 * u, sh = screen.height * k; vframe(g.x, g.y, sw, sh, C.ink, 2); vr(g.x + sw / 2 - 10 * u, g.y + sh + 3 * u, 20 * u, 2 * u, C.ink);
      const wx = clamp((window.screenX || 0) * k, 0, sw - 8 * u), wy = clamp((window.screenY || 0) * k, 0, sh - 8 * u), ww = clamp(outerWidth * k, 8 * u, sw - wx), wh = clamp(outerHeight * k, 8 * u, sh - wy);
      vr(g.x + wx + 2 * u, g.y + wy + 2 * u, ww - 4 * u, wh - 4 * u, blink(600) ? C.mid : C.dim);
      const tx = g.x + sw + S.cw * 2; vlabel('SCREEN ' + screen.width + 'x' + screen.height, tx, g.y, C.ink); vlabel('ME ' + innerWidth + 'x' + innerHeight, tx, g.y + S.lh); } },
  seismo(g) { drawSeis(g.x, g.y, g.w, Math.min(g.h, S.lh * 4)); vlabel(coarse ? 'YOUR HAND' : 'YOUR CURSOR', g.x, g.y + Math.min(g.h, S.lh * 4) + 2 * S.s, C.dim); },
  voices(g, age) { const names = voicesNow().map(v => v.name.toUpperCase().slice(0, S.wrapCols - 2)), n = names.length; if (!n) return; const rows = Math.min(5, n), ci = Math.max(0, voicesNow().indexOf(V.voice)), spin = age < 1400;
    const start = spin ? Math.floor(age / 70) : ci - Math.floor(rows / 2);
    for (let i = 0; i < rows; i++) { const k = ((start + i) % n + n) % n, mine = !spin && k === ci; text((mine ? '> ' : '  ') + names[k], g.x, g.y + i * S.lh + BASE * S.s, { col: mine ? C.hot : i === Math.floor(rows / 2) && spin ? C.mid : C.dim }); } },
  tapmap(g) { const u = S.s, ph = 80 * u, pw = Math.round(ph * innerWidth / innerHeight / u) * u; vframe(g.x, g.y, pw, ph, C.mid, 2);
    (B.tapPts || []).forEach((p, i, a) => vr(g.x + 3 * u + p[0] * (pw - 8 * u), g.y + 3 * u + p[1] * (ph - 8 * u), 2 * u, 2 * u, i === a.length - 1 && blink(300) ? C.hot : C.ink));
    const tx = g.x + pw + S.cw; vlabel((B.tapPts || []).length + ' TOUCHES', tx, g.y, C.ink); if (B.hand) vlabel(B.hand.toUpperCase(), tx, g.y + S.lh); },
  calendar(g) { const u = S.s, c = 12 * u, gp = 3 * u, today = new Date();
    for (let i = 0; i < 14; i++) { const d = new Date(today.getTime() - (13 - i) * 864e5), on = mem.days.includes(d.toDateString()), x = g.x + (i % 7) * (c + gp), y = g.y + Math.floor(i / 7) * (c + gp);
      if (i === 13) { if (blink(400)) vr(x, y, c, c, C.hot); else vframe(x, y, c, c, C.hot); } else if (on) vr(x, y, c, c, C.ink); else vframe(x, y, c, c, C.dim); }
    vlabel('YOU, LAST 14 DAYS', g.x, g.y + 2 * (c + gp) + 2 * u, C.dim); },
  screens(g) { const u = S.s, w = 46 * u, h = 30 * u; vr(g.x, g.y, w, h, C.ink); vr(g.x + w / 2 - 6 * u, g.y + h + 2 * u, 12 * u, 2 * u, C.ink); vframe(g.x + w + 6 * u, g.y, w, h, blink(700) ? C.mid : C.dim, 2); vr(g.x + w + 6 * u + w / 2 - 6 * u, g.y + h + 2 * u, 12 * u, 2 * u, C.dim);
    vlabel('ME', g.x, g.y + h + 6 * u, C.ink); vlabel('NOT ME', g.x + w + 6 * u, g.y + h + 6 * u, C.dim); },
  tabs(g) { const u = S.s, w = 44 * u, h = 13 * u; for (let i = 0; i < 2; i++) { const x = g.x + i * (w + 3 * u); vframe(x, g.y, w, h, i ? (blink(500) ? C.hot : C.mid) : C.ink); vlabel('her', x + 4 * u, g.y - 2 * u, i ? C.mid : C.ink); } vr(g.x, g.y + h, g.w, u, C.dim); vlabel('ME, TWICE', g.x, g.y + h + 6 * u, C.dim); },
  signal(g) { const u = S.s; for (let i = 0; i < 5; i++) { const h = (6 + i * 6) * u, live = Math.floor(S.t / 300) % 6 > i; vr(g.x + i * 9 * u, g.y + 32 * u - h, 6 * u, h, live ? C.ink : C.dim); } vlabel('YOUR DATA', g.x + 50 * u, g.y + 14 * u, C.dim); },
  dnt(g, age) { const on = age < 1600 || (age < 2600 && blink(160)); text('[' + (on ? 'X' : ' ') + '] DO NOT TRACK', g.x, g.y + BASE * S.s, { col: on ? C.ink : C.dim }); },
  pages(g) { const u = S.s, n = clamp(X.pagesBefore, 1, 7); for (let i = 0; i <= n; i++) { const x = g.x + i * 8 * u, y = g.y + i * 4 * u, me = i === n; vr(x, y, 22 * u, 28 * u, C.bg); if (me) vr(x, y, 22 * u, 28 * u, C.ink); else vframe(x, y, 22 * u, 28 * u, C.mid); } },
  tallyLeaves(g) { tally(g, B.leaves); }, tallyStops(g) { tally(g, B.stops); },
  blocks(g, age) { const u = S.s, c = 6 * u, gp = 2 * u, per = Math.floor(g.w / (c + gp)), n = Math.min(S.count, per * 5), shown = Math.min(n, Math.floor(age / 45));
    for (let i = 0; i < shown; i++) vr(g.x + (i % per) * (c + gp), g.y + Math.floor(i / per) * (c + gp), c, c, i === n - 1 ? (blink(300) ? C.hot : C.mid) : C.ink); },
  geo(g) { const u = S.s, r = 44 * u, p = X.geo || mem.geo; if (!p) return; vframe(g.x, g.y, r, r, C.mid); vr(g.x + r / 2, g.y + 2 * u, u, r - 4 * u, C.dim); vr(g.x + 2 * u, g.y + r / 2, r - 4 * u, u, C.dim);
    const k = (S.t / 900) % 1; vframe(g.x + r / 2 - k * r / 2, g.y + r / 2 - k * r / 2, k * r, k * r, C.dim); if (blink(300)) vr(g.x + r / 2 - u, g.y + r / 2 - u, 3 * u, 3 * u, C.hot);
    const tx = g.x + r + S.cw; vlabel(Math.abs(p.lat).toFixed(4) + (p.lat >= 0 ? ' N' : ' S'), tx, g.y, C.ink); vlabel(Math.abs(p.lon).toFixed(4) + (p.lon >= 0 ? ' E' : ' W'), tx, g.y + S.lh, C.ink); },
};
function tally(g, n) { const u = S.s; let x = g.x; for (let i = 0; i < Math.min(n, 25); i++) { if (i % 5 === 4) { for (let k = 0; k < 14; k++) vr(x - 18 * u + k * u * 1.2, g.y + 13 * u - k * u, 2 * u, u, C.hot); x += 6 * u; } else { vr(x, g.y, 2 * u, 14 * u, C.ink); x += 4 * u; } } }

/* where a readout goes: under her line, above the controls */
function vizRegion() { const L = S.lines[0]; let rows = 0; if (L) L.beats.forEach(b => { rows += b.rows.length; }); const top = rowY((L ? L.row + rows : 4) + 1); return { x: S.mx, y: top, w: S.wrapCols * S.cw, h: Math.max(S.lh * 2, S.H - S.lh * 1.4 - top) }; }
function drawViz() {
  sampleSeis();
  const v = S.viz; if (!v || S.flood || !VIZ[v.id]) return; if (!v.t0) v.t0 = S.t; const age = S.t - v.t0, g = vizRegion();
  ctx.save(); ctx.beginPath(); ctx.rect(0, g.y - S.s, S.W, g.h * clamp(age / 350, 0, 1) + S.s * 2); ctx.clip();        /* it draws itself in from the top */
  try { VIZ[v.id](g, age); } catch (e) { console.error(e); } ctx.restore();
}
/* the time you promised, kept where you can see it */
function drawStay() { const st = S.stay; if (!st) return; const left = st.limit - (here() - st.t0), over = left < 0, s = Math.floor(Math.abs(left) / 1000);
  text((over ? 'OVER +' : 'STAY ') + p2(Math.floor(s / 60)) + ':' + p2(s % 60), S.mx, S.H - 5 * S.s, { col: over ? (blink(500) ? C.hot : C.mid) : C.dim }); }
