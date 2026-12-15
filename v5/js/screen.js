/* the screen: a low-resolution character display, shown through a CRT.
   Everything is drawn small (one font pixel = one buffer pixel) on a fixed character grid,
   then a shader gives it the tube: glow, scanlines, rows that smear into bars, tearing, roll.
   What each effect means:
   - the flood (dense rows of your own data, then smear, then black) = she is about to tell you something she knows
   - solid bars = she is taking something
   - tearing = you resisted
   - rewind = she plays you back */
'use strict';
const cv = document.getElementById('cv');                       /* what you see, and what you touch */
const buf = document.createElement('canvas');                   /* what she draws on */
const ctx = buf.getContext('2d', { alpha: false });
const C = { bg: '#050006', ink: '#ff2e8e', hot: '#ffc4e2', mid: '#c01b72', dim: '#6e1240', faint: '#3a0a22' };
const GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#%&*+=?<>[]{}/\\:;^~_';
const FB = 16, CB = 7, LB = 18, BASE = 13;                      /* buffer pixels: font, cell width, row height, baseline */
const S = {
  W: 0, H: 0, s: 3, F: 48, cw: 21, lh: 54, Wb: 0, Hb: 0, N: 0, cols: 0, wrapCols: 19, mx: 0, t: 0,
  cam: { x: 0, y: 0, tx: 0, ty: 0 },
  count: 0, status: false, lastCount: 0, countT: -1e9,
  lines: [], layers: [], flood: null, bars: null, hush: false,
  tearAmt: 0, tearUntil: 0, flashUntil: 0, vhs: 0, jit: null, nextJit: 4000,
  rows: [], file: [], cursor: null, notes: [], past: [], hidePast: false,
};
const fontPx = px => px + 'px VT323, ui-monospace, monospace';
const snap = v => Math.round(v / S.s) * S.s;
const rowY = j => j * S.lh;

function resize() {
  S.W = innerWidth; S.H = innerHeight;
  S.s = S.W < 600 ? S.W / 184 : clamp(S.H / 225, 3, 5.5);
  S.F = FB * S.s; S.cw = CB * S.s; S.lh = LB * S.s; S.fF = S.F; S.fcw = S.cw; S.flh = S.lh; S.px = S.s;
  S.Wb = Math.ceil(S.W / S.s); S.Hb = Math.ceil(S.H / S.s); buf.width = S.Wb; buf.height = S.Hb;
  S.N = Math.ceil(S.Hb / LB); S.cols = Math.floor(S.Wb / CB);
  S.wrapCols = Math.min(30, S.cols - 1);
  S.mx = snap((S.W - S.wrapCols * S.cw) / 2);
  const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(S.W * dpr); cv.height = Math.round(S.H * dpr);
  glResize();
}
addEventListener('resize', () => { resize(); bus.emit('resize'); });

/* ---------- drawing on the grid ---------- */
function glyph(c, x, y) { ctx.fillText(c, snap(x), snap(y)); }
/* text on the grid; x,y in screen pixels, y is the baseline. o.center centres it on x. o.a / o.q dim it */
function text(str, x, y, o) {
  o = o || {}; ctx.font = fontPx(S.F); const a = (o.a === undefined ? 1 : o.a) * (o.q === undefined ? 1 : clamp(o.q, .25, 1));
  ctx.globalAlpha = a; ctx.fillStyle = o.col || C.ink; let cx = snap(o.center ? x - str.length * S.cw / 2 : x); const yy = snap(y);
  for (let i = 0; i < str.length; i++) { if (str[i] !== ' ') ctx.fillText(str[i], cx, yy); cx += S.cw; }
  ctx.globalAlpha = 1; return str.length * S.cw;
}
function box(x, y, w, h, on, col) { x = snap(x); y = snap(y); w = snap(w); h = snap(h);
  ctx.fillStyle = on ? (col || C.ink) : C.bg; ctx.fillRect(x, y, w, h);
  if (!on) { ctx.fillStyle = col || C.ink; const p = S.s; ctx.fillRect(x, y, w, p); ctx.fillRect(x, y + h - p, w, p); ctx.fillRect(x, y, p, h); ctx.fillRect(x + w - p, y, p, h); } }

/* ---------- her file ---------- */
function fileAdd(s) { if (!s) return; S.file.push(String(s)); if (S.file.length > 80) S.file.shift(); }
function rowString(len) { let out = '';
  while (out.length < len) { const r = Math.random();
    if (r < .2) out += ' '.repeat(2 + ((Math.random() * 6) | 0));
    else if (r < .45) { let g = ''; const n = 3 + ((Math.random() * 9) | 0); for (let i = 0; i < n; i++) g += GLY[(Math.random() * GLY.length) | 0]; out += g; }
    else out += (S.file[(Math.random() * S.file.length) | 0] || ID).replace(/\s+/g, '_').slice(0, 26); }
  return out; }
/* dense rows of your data fill the screen, each scrolling its own way; then row by row they smear into bars and go dark */
function flood(ms) {
  const f = { t0: S.t, ms: calm ? 450 : (ms || 1500), rows: [] };
  for (let j = 0; j < S.N; j++) f.rows.push({ str: rowString(S.cols * 3), sp: (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 26), br: Math.random() < .3 ? 2 : Math.random() < .6 ? 1 : 0, born: Math.random() * .07, die: .4 + Math.random() * .42, off: (Math.random() * 99) | 0 });
  S.flood = f;
}
const scramble = () => flood(1000);
function lineRows() { const set = {}; let first = 99; S.lines.forEach(L => { let r = L.row; L.beats.forEach(b => { if (b.shown) b.rows.forEach(() => { set[r] = 1; first = Math.min(first, r); r++; }); }); }); set.first = first; return set; }
function drawFlood() {
  const f = S.flood; if (!f) return; const p = (S.t - f.t0) / f.ms; if (p >= 1) { S.flood = null; return; }
  const taken = lineRows(), el = (S.t - f.t0) / 1000; ctx.font = fontPx(S.F);
  for (let j = (S.status ? 1 : 0); j < S.N; j++) {
    if (taken[j]) continue; const r = f.rows[j]; if (!r) continue;
    const streak = taken.first < 99 && (j === taken.first - 1 || j === taken.first - 2) && p > .7 && p < .93;
    if (!streak && (p < r.born || p > r.die)) continue;
    const fx = S.rows[j];
    if (streak) { fx.st = 1; fx.sy = (rowY(j) + 9 * S.s) / S.H; }
    else fx.sm = Math.max(fx.sm, clamp((p - (r.die - .13)) / .13, 0, 1));
    const n = r.str.length, off = ((Math.floor(el * r.sp) + r.off) % n + n) % n;
    ctx.fillStyle = streak ? C.ink : r.br === 2 ? C.ink : r.br === 1 ? C.mid : C.dim; const y = rowY(j) + BASE * S.s;
    for (let i = 0; i <= S.cols; i++) { const c = r.str[(off + i) % n]; if (c !== ' ') ctx.fillText(c, i * S.cw, y); }
  }
}
/* solid bars: she is taking something */
function bars(ms) { return new Promise(res => { const rows = []; for (let j = 0; j < S.N; j++) rows.push({ a: Math.random() < .6 ? 0 : Math.random() * .3, len: .25 + Math.random() * .85, d: Math.random() * .25, on: Math.random() < .8 });
  S.bars = { t0: S.t, ms: calm ? 160 : (ms || 520), rows, res }; }); }
const wipe = bars;
function drawBars() {
  const b = S.bars; if (!b) return; const p = (S.t - b.t0) / b.ms; ctx.fillStyle = C.ink;
  b.rows.forEach((r, j) => { if (!r.on) return; const k = clamp((p - r.d) / .4, 0, 1), q = clamp((p - .5 - r.d * .6) / .35, 0, 1), x0 = (r.a + q * r.len) * S.W, x1 = (r.a + k * r.len) * S.W;
    if (x1 > x0) ctx.fillRect(snap(x0), rowY(j) + 2 * S.s, snap(x1 - x0), S.lh - 4 * S.s); });
  if (p >= 1) { S.bars = null; b.res(); }
}
function tear(amount, ms) { const a = calm ? amount * .15 : amount; S.tearAmt = Math.max(S.tearAmt, a); S.tearUntil = Math.max(S.tearUntil, S.t + (ms || 400)); }
function flash(ms) { if (!calm) S.flashUntil = S.t + (ms || 90); }
function clarity() {}

/* ---------- her words ---------- */
function wrap(t, cols) { const out = []; let line = ''; for (const w of String(t).split(' ')) { if ((line + ' ' + w).trim().length > cols && line) { out.push(line); line = ''; } line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
function newLine(beats, o) {
  o = o || {}; settleLines();
  /* she writes over herself: in the place you're looking, only the newest thing stays */
  if (!o.screen) S.past = S.past.filter(P => Math.abs(P.ox - S.cam.x) > S.W * .7 || Math.abs(P.oy - S.cam.y) > S.H * .6);
  const L = { beats: beats.map(b => ({ t: b, rows: wrap(b, S.wrapCols), chars: null, shown: false })), row: o.y !== undefined ? Math.max(1, Math.round(o.y * S.N)) : 2 };
  L.beats.forEach(b => { b.chars = b.rows.map(r => Array.from(r).map(c => ({ c, at: -1 }))); });
  L.live = true; L.world = !o.screen; S.lines.push(L); return L;
}
function showBeat(L, i) { const b = L.beats[i]; if (b) b.shown = true; }
function reveal(L, i, n) { const b = L.beats[i]; if (!b) return; b.shown = true; let k = 0, d = 0;
  b.chars.forEach(row => { row.forEach(ch => { if (k < n && ch.at < 0) { ch.at = S.t + (calm ? 0 : 50 + d * 26); d++; } k++; }); k++; }); }
function revealAll(L) { L.beats.forEach((b, i) => reveal(L, i, 1e9)); }
function dissolve(L) { S.lines = S.lines.filter(x => x !== L); }
/* a finished line stays on the canvas, where it was said */
function pinLine(L) { if (!L || !L.live) return; L.live = false; L.ox = S.cam.x; L.oy = S.cam.y; }
function settleLines() { S.lines.forEach(L => { pinLine(L); if (L.world && L.beats.some(b => b.shown)) { S.past.push(L); if (S.past.length > 40) S.past.shift(); } }); S.lines = []; }
function clearLines() { settleLines(); }
const HALO = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2]];
function drawLineAt(L, ox, oy, past) {
  let r = L.row;
  for (const b of L.beats) { if (!b.shown) continue;
    for (const row of b.chars) { const y = rowY(r) + BASE * S.s + oy; if (y < -S.lh || y > S.H + S.lh) { r++; continue; } let x = S.mx + ox;
      /* her words keep a thin edge of dark around each letter, so they read over anything without a box behind them */
      if (!past) { ctx.fillStyle = C.bg; let hx = x; for (const ch of row) { if (ch.c !== ' ' && ch.at >= 0 && S.t >= ch.at) for (const [dx, dy] of HALO) glyph(ch.c, hx + dx * S.s, y + dy * S.s); hx += S.cw; } }
      for (const ch of row) { if (ch.c !== ' ' && ch.at >= 0) {
          if (past) { ctx.fillStyle = C.dim; glyph(ch.c, x, y); }
          else if (S.t < ch.at) { ctx.fillStyle = C.mid; glyph(GLY[(Math.random() * GLY.length) | 0], x, y); }
          else { ctx.fillStyle = S.t < ch.at + 140 ? C.hot : C.ink; glyph(ch.c, x, y); } }
        x += S.cw; }
      r++; } }
}
function drawLines() {
  ctx.font = fontPx(S.F);
  if (!S.hidePast) for (const L of S.past) drawLineAt(L, L.ox - S.cam.x, L.oy - S.cam.y, true);
  for (const L of S.lines) { if (L.live) drawLineAt(L, 0, 0, false); else drawLineAt(L, L.ox - S.cam.x, L.oy - S.cam.y, false); }
}

/* ---------- her count, her cursor, her notes ---------- */
function drawStatus() {
  if (!S.status) return; if (S.count !== S.lastCount) { S.lastCount = S.count; S.countT = S.t; }
  const y = BASE * S.s, c = 'FILE ' + String(S.count).padStart(3, '0'), hot = S.t - S.countT < 500;
  text(ID, S.mx, y, { col: C.dim }); text(c, S.mx + (S.wrapCols - c.length) * S.cw, y, { col: hot ? C.hot : C.dim });
}
const ARROW = [1, 2, 3, 4, 5, 6, 7, 8, 4, 2];
function drawArrow(x, y, col, k) { const u = S.s * (k || 1); x = snap(x); y = snap(y); ctx.fillStyle = col; ARROW.forEach((w, r) => ctx.fillRect(x + (r > 7 ? (r - 6) * u : 0), y + r * u, w * u, u)); }
const HAND = ['  ##    ', '  ##    ', '  ##    ', '  ###### ', '##########', '##########', ' #########', '  ####### ', '  ###### '];
function drawHand(x, y, col) { const u = S.s; x = snap(x - 2.5 * u); y = snap(y); ctx.fillStyle = col; HAND.forEach((row, r) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + i * u, y + r * u, u, u); }); }
function drawCursor() { const c = S.cursor; if (!c || !c.on) return; drawHand(c.x, c.y, C.hot); }
function drawNotes() { for (const n of S.notes) wrap(n.t, S.wrapCols).forEach((l, i) => text(l, n.x - S.cam.x, n.y + i * S.lh - S.cam.y, { center: true, col: n.col })); }

/* ---------- the tube ---------- */
let gl = null, G = null;
const VS = 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
const FS_BLUR = 'precision mediump float; uniform sampler2D t; uniform vec2 d; uniform float flip; varying vec2 v;' +
  'void main(){ vec2 u = vec2(v.x, mix(v.y, 1. - v.y, flip)); vec3 c = texture2D(t, u).rgb * .227;' +
  'c += (texture2D(t, u + d * 1.38).rgb + texture2D(t, u - d * 1.38).rgb) * .316; c += (texture2D(t, u + d * 3.23).rgb + texture2D(t, u - d * 3.23).rgb) * .07; gl_FragColor = vec4(c, 1.); }';
const FS_OUT = 'precision mediump float; uniform sampler2D tex, bloom, rows; uniform vec2 res; uniform float T, shift, wave, flashA, calmA, roll; varying vec2 v;' +
  'float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }' +
  'void main(){ vec2 uv = v; uv.y += wave * sin(uv.x * 7.5 + T * 5.) * .05; uv.y = fract(uv.y + roll);' +
  'vec4 r = texture2D(rows, vec2(.5, uv.y)); float sm = r.r, dx = (r.g - .5) * 2., st = r.b;' +
  'uv.x = fract(uv.x + dx * .5 + shift); float y = st > .01 ? r.a + (rnd(vec2(floor(uv.x * res.x), 3.)) - .5) * .012 : uv.y;' +
  'vec3 c; if (sm > .01) { vec3 a = vec3(0.); for (int i = 0; i < 14; i++) { float fx = (float(i) + rnd(vec2(float(i), uv.y * 40.))) / 14.; a += texture2D(tex, vec2(fract(uv.x + (fx - .5) * sm), y)).rgb; } c = a / 14. * (1. + sm * 1.6); }' +
  'else c = texture2D(tex, vec2(uv.x, y)).rgb;' +
  'vec3 b = texture2D(bloom, vec2(uv.x, 1. - y)).rgb;' +
  'float sl = .62 + .38 * cos(uv.y * res.y * 6.2832);' +                      /* one scanline per buffer row */
  'float ph = .9 + .1 * cos(uv.x * res.x * 6.2832 * 2.);' +
  'vec3 o = c * sl * 1.1 + b * 1.3 * ph * (1. - .8 * c.r) * (1. - .9 * smoothstep(.5, .85, b.r));' +
  'o.gb += smoothstep(.7, 1.3, o.r) * (1. - smoothstep(.5, .85, b.r)) * vec2(.55, .36);' +                       /* the brightest cores go pale */
  'o += vec3(.05, .0, .02) * b.r * 1.5;' +
  'o += (rnd(uv * res + T) - .5) * .035 * (1. - calmA);' +
  'o *= 1. - (1. - calmA) * .05 * rnd(vec2(floor(T * 24.), 2.));' +
  'vec2 q = v - .5; o *= 1. - dot(q, q) * .55;' +
  'o = mix(o, vec3(1., .3, .62), flashA); gl_FragColor = vec4(o, 1.); }';
function prog(fs) { const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
function tex(filter) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function glInit() {
  try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl');
    G = { blur: prog(FS_BLUR), out: prog(FS_OUT), tBuf: tex(gl.LINEAR), tRows: tex(gl.NEAREST), f: [] };
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let i = 0; i < 2; i++) { const t = tex(gl.LINEAR), fb = gl.createFramebuffer(); G.f.push({ t, fb }); }
  } catch (e) { console.warn('tube off:', e.message); gl = null; G = null; }
}
function glResize() { if (!gl) return; G.f.forEach(o => { gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S.Wb, S.Hb, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
let fallback = null;
function present() {
  if (!gl) { fallback = fallback || cv.getContext('2d'); if (!fallback) return; fallback.imageSmoothingEnabled = false; fallback.drawImage(buf, 0, 0, cv.width, cv.height); return; }
  const rowsData = new Uint8Array(S.N * 4); S.rows.forEach((r, j) => { rowsData[j * 4] = r.sm * 255; rowsData[j * 4 + 1] = 128 + clamp(r.dx, -1, 1) * 127; rowsData[j * 4 + 2] = r.st * 255; rowsData[j * 4 + 3] = clamp(r.sy, 0, 1) * 255; });
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tBuf); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.tRows); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, S.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, rowsData);
  /* glow: blur across, then down */
  gl.viewport(0, 0, S.Wb, S.Hb); gl.useProgram(G.blur.p); gl.uniform1i(G.blur.u.t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.f[0].fb); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tBuf); gl.uniform2f(G.blur.u.d, 1.4 / S.Wb, 0); gl.uniform1f(G.blur.u.flip, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.f[1].fb); gl.bindTexture(gl.TEXTURE_2D, G.f[0].t); gl.uniform2f(G.blur.u.d, 0, 1.4 / S.Hb); gl.uniform1f(G.blur.u.flip, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(G.out.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tBuf); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.f[1].t);
  const u = G.out.u; gl.uniform1i(u.tex, 0); gl.uniform1i(u.bloom, 1); gl.uniform1i(u.rows, 2); gl.uniform2f(u.res, S.Wb, S.Hb); gl.uniform1f(u.T, (S.t / 1000) % 1000);
  gl.uniform1f(u.shift, S.fxShift || 0); gl.uniform1f(u.wave, S.fxWave || 0); gl.uniform1f(u.roll, S.fxRoll || 0); gl.uniform1f(u.flashA, S.t < S.flashUntil ? .4 : 0); gl.uniform1f(u.calmA, calm ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- the loop ---------- */
let lastDraw = now(), tearBands = [], tearTick = -1;
function effects() {
  S.rows = []; for (let j = 0; j < S.N; j++) S.rows.push({ sm: 0, dx: 0, st: 0, sy: 0 });
  S.fxShift = 0; S.fxWave = 0; S.fxRoll = 0;
  /* you resisted: rows slide and smear */
  if (S.t < S.tearUntil) { const tick = Math.floor(S.t / 70); if (tick !== tearTick) { tearTick = tick; tearBands = []; const n = 1 + Math.floor(S.tearAmt * 5);
      for (let i = 0; i < n; i++) tearBands.push({ j: (Math.random() * S.N) | 0, h: 1 + ((Math.random() * 2) | 0), dx: (Math.random() - .5) * S.tearAmt * .9, sm: Math.random() < .35 ? .8 : 0 }); }
    tearBands.forEach(b => { for (let k = 0; k < b.h; k++) { const r = S.rows[b.j + k]; if (r) { r.dx = b.dx; r.sm = b.sm; } } }); }
  else S.tearAmt = 0;
  /* she is rewinding you: the whole picture slips */
  if (S.vhs > 0) { const tk = Math.floor(S.t / 90), h = Math.abs(Math.sin(tk * 91.7)); S.fxShift = h > .55 ? (h - .55) * 1.6 * S.vhs : 0; S.fxWave = Math.abs(Math.sin(tk * 13.1)) > .7 ? S.vhs : 0; S.fxRoll = Math.abs(Math.sin(tk * 37.3)) > .86 ? .08 * S.vhs : 0;
    for (let i = 0; i < 3; i++) { const j = (Math.abs(Math.sin(tk * 7.7 + i * 3.1)) * S.N) | 0, r = S.rows[j]; if (r) { r.sm = .9; r.dx = Math.sin(tk + i) * .4; } } }
  /* at rest the tube is never quite still */
  if (!calm && !S.flood && S.t > S.nextJit) { S.jit = { j: (Math.random() * S.N) | 0, until: S.t + 90, dx: (Math.random() - .5) * .08 }; S.nextJit = S.t + 3500 + Math.random() * 7000; }
  if (S.jit && S.t < S.jit.until && S.rows[S.jit.j]) S.rows[S.jit.j].dx = S.jit.dx;
}
function frame(t) {
  lastDraw = now();
  /* she can decide how fast you see */
  if (S.fps && t - (S.lastF || 0) < 1000 / S.fps) { requestAnimationFrame(frame); return; } S.lastF = t;
  S.t = t;
  S.cam.x += (S.cam.tx - S.cam.x) * .06; S.cam.y += (S.cam.ty - S.cam.y) * .06;
  effects();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = C.bg; ctx.fillRect(0, 0, S.Wb, S.Hb); ctx.setTransform(1 / S.s, 0, 0, 1 / S.s, 0, 0); ctx.textBaseline = 'alphabetic';
  if (typeof drawWorld === 'function') { try { drawWorld(); } catch (e) { console.error(e); } }
  drawFlood();
  drawNotes();
  if (typeof drawViz === 'function') drawViz();
  for (const d of S.layers) { try { d(t); } catch (e) { console.error(e); } }
  drawLines();
  drawStatus();
  if (typeof drawStay === 'function') drawStay();
  drawCursor();
  drawBars();
  present();
  requestAnimationFrame(frame);
}
glInit();
document.fonts && document.fonts.load(fontPx(16)).then(() => { resize(); bus.emit('resize'); }).catch(() => {});
resize();
requestAnimationFrame(frame);
const screenAlive = () => now() - lastDraw < 900;
