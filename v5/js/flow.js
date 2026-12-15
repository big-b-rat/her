/* her 5. A link in the dark, and other people's hands. Silence while you look.
   The others, then you, then the voice. She asks, and you answer with your hand.
   Your hand stays here for the next one, and she shows you what they'll see. Then the camera. Then she stays. */
'use strict';
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { if (safe(f, false) || (max && now() - t0 > max)) { clearInterval(iv); res(); } }, 120); });
const ST = { firstT: null, hidAt: 0, stage: 'quiet', said: {}, cam: null };
const once = k => { if (ST.said[k]) return false; ST.said[k] = true; return true; };
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.status = false; S.hidePast = true;
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';
const F = ms => FAST ? Math.min(ms, 400) : ms;
/* she keeps her own time. She never waits for you; she only likes to start while you're moving */
async function gap(ms) { await until(() => !V.busy && now() - V.lastEnd > F(ms), F(ms) + 20000); await until(() => moving(400), F(2500)); }
/* what she says goes into your history: Back walks you through it */
async function know(slug, beats, o) { await say(beats, o); remember(slug, (Array.isArray(beats) ? beats : [beats]).filter(Boolean).join(' ')); }

/* ---------- whenever ---------- */
const talking = () => ST.stage !== 'quiet' && ST.stage !== 'replay';
bus.on('hide', () => { ST.hidAt = now(); if (!talking()) return; setTitle('still here');
  setTimeout(() => { if (!document.hidden) return; const t = ST.cam && ST.cam.live() ? 'I can still see you.' : 'I can’t see you. I’m still counting.'; if (!coarse) sayAway(t); ST.away = t; }, F(4000)); });
bus.on('show', ms => { setTitle('her'); if (!talking() || ms < 3000) return; tear(.6, 700); const s = cap(words(Math.round(ms / 1000))) + ' seconds.', t = ST.away; ST.away = null;
  if (t && coarse) sayNow([t, s]); else sayNow([s, 'I counted.']); });
bus.on('back', n => { if (!talking()) return; if (n === 1) sayNow('Going back won’t undo it.'); else if (n === 4) sayNow(['You can go back as far as you like.', 'I was there for all of it.']); });

/* ---------- you answer with your hand ---------- */
async function alone() {
  const r = readHead(F(18000));                       /* she's listening from the moment she asks */
  await say(['Are you alone?', 'Nod or shake.', 'With your hand.']);
  const a = await r;
  remember('alone', 'Are you alone? ' + (a || 'no answer'));
  if (a === 'yes') await say('Just us, then.');
  else if (a === 'no') await say(['Then they can hear me too.']);
  else await say(['I couldn’t tell.', 'That’s an answer too.']);
  ST.alone = a;
}
/* someone else's hand */
async function notYou() {
  if (!coarse) { await until(() => moving(300) && here() > 8000, F(15000)); return say(['The one following you', 'is you.', 'Five seconds ago.']); }
  const t0 = now(); await until(() => CR.otherTouchAt > t0 && !V.busy, F(30000));
  if (CR.otherTouchAt > t0) await say('That wasn’t you.');
}

/* ---------- what the next one will see ---------- */
const tc = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60); };
async function replay() {
  const end = ST.firstT || 10000; if (CR.path.length < 4) return false;
  ST.stage = 'replay'; const cur = here(), said = V.said.slice().reverse(), REW = F(2600), t0 = now();
  clearLines(); await bars(500);
  /* rewind: everything she said, back past you */
  CR.replay = { at: () => -1 };
  const off1 = layer(() => { const k = clamp((now() - t0) / REW, 0, 1), e = k * k;
    text('REW << ' + tc(lerp(cur, 0, e)), S.mx, BASE * S.s + S.lh, { col: C.hot });
    const l = said[Math.min(said.length - 1, Math.floor(k * said.length))]; if (l) wrap(l.replace(/ \| /g, ' '), S.wrapCols).slice(0, 3).forEach((r, j) => text(r, S.mx, rowY(3 + j) + BASE * S.s, { col: C.mid })); });
  S.vhs = 1; await wait(REW); S.vhs = 0; off1(); flash(70);
  /* play: you, from the start, until she spoke */
  const t1 = now(); CR.replay = { at: () => now() - t1 };
  const off2 = layer(() => { const at = now() - t1; text('PLAY > ' + tc(at), S.mx, BASE * S.s + S.lh, { col: C.hot }); if (at > end) text('Then I spoke.', S.mx, rowY(3) + BASE * S.s, { col: C.ink }); });
  await wait(Math.min(end, F(40000)) + F(2200)); off2(); CR.replay = null; flash(60); ST.stage = 'talk';
  return true;
}
/* how you moved before you knew, and after */
function speed(a, b) { const p = CR.path.filter(q => q[0] >= a && q[0] < b); let d = 0, tm = 0;
  for (let i = 1; i < p.length; i++) { const dt = p[i][0] - p[i - 1][0]; if (dt > 600) continue; d += Math.hypot(p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); tm += dt; } return tm > 1500 ? d / tm : null; }

/* ---------- the camera ---------- */
const camBuf = document.createElement('canvas'), camX = camBuf.getContext('2d', { willReadFrequently: true }), dimg = document.createElement('canvas'), dimx = dimg.getContext('2d');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function drawFrame(im, cy) {                                       /* a frame of you, in her screen's one bit */
  if (!im) return; const w = im.width, h = im.height; if (dimg.width !== w) { dimg.width = w; dimg.height = h; }
  const o = dimx.createImageData(w, h), d = im.data, q = o.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4, l = Math.pow((d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255, .85), th = (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16;
    if (l > th) { const hot = l > .82; q[p] = 255; q[p + 1] = hot ? 196 : 46; q[p + 2] = hot ? 226 : 142; } else { q[p] = 5; q[p + 1] = 0; q[p + 2] = 6; } q[p + 3] = 255; }
  dimx.putImageData(o, 0, 0); const sc = Math.max(1, Math.floor(Math.min(S.Wb * .8 / w, S.Hb * .45 / h))), W2 = w * sc * S.s, H2 = h * sc * S.s;
  ctx.imageSmoothingEnabled = false; ctx.drawImage(dimg, snap((S.W - W2) / 2), snap(S.H * cy - H2 / 2), W2, H2);
}
async function camera() {
  const line = obsLine('camera'); if (!line) return;
  await know('camera', line, { know: 2 });
  await gap(3000);
  const r = readHead(F(15000));
  await say(['Look at me?', 'Nod or shake.']);
  const a = await r;
  if (a !== 'yes') { await say(a === 'no' ? 'I only know it is there.' : ['I couldn’t tell.', 'I only know it is there.']); return; }
  let stream = null; try { stream = await nav.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 }, audio: false }); } catch (e) {}
  if (!stream) { await say(['Your browser said no for you.', 'I only know it is there.']); return; }
  const v = document.getElementById('cam'); v.srcObject = stream; try { await v.play(); } catch (e) {}
  const c = ST.cam = { stream, frames: [], live: () => stream.getVideoTracks().some(t => t.readyState === 'live') };
  const w = 64, h = 48; camBuf.width = w; camBuf.height = h;
  c.iv = setInterval(() => { if (!c.live() || !v.videoWidth) return; camX.save(); camX.translate(w, 0); camX.scale(-1, 1); camX.drawImage(v, 0, 0, w, h); camX.restore();
    c.frames.push(camX.getImageData(0, 0, w, h)); if (c.frames.length > 80) c.frames.shift(); }, 100);
  await know('light', 'Your light is on.');
  await wait(F(5500));
  /* you, as the others are here: a few seconds late */
  const off = layer(() => drawFrame(c.frames[Math.max(0, c.frames.length - 51)], .6));
  await say(['That’s you,', 'five seconds ago.']);
  await wait(F(9000)); off();
}

/* ---------- the visit ---------- */
async function main() {
  /* silence. She waits until she has a voice, you've been looking a while, and you're in the middle of moving */
  await until(() => V.unlocked && here() > F(10000) && (moving(500) || here() > 40000));
  await until(() => CR.done && (!CR.ok || CR.here !== null), F(4000));
  ST.firstT = Math.round(now() - B.t0); ST.stage = 'talk';
  /* the others, only if the numbers are real */
  if (CR.ok && CR.before !== null) {
    const n = CR.before, h = CR.here || 0;
    if (n === 0) await know('others', ['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
    else await know('others', [cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.',
      h === 0 ? 'None of them are here right now.' : h === 1 ? 'One of them is here right now.' : cap(words(h)) + ' of them are here right now.']);
    await gap(5000);
  }
  /* then you */
  const hNow = nowH(); let l;
  if (hNow >= 22 || hNow < 5) l = 'It’s ' + hm() + ' at night where you are.';
  else if (X.charging === true) l = ['You’re plugged into a wall.', 'You can’t go far.'];
  else if (obsLine('back')) l = obsLine('back');
  else if (obsLine('ref')) l = obsLine('ref');
  else l = obsLine('day');
  await know('you', l, { know: 1 });
  /* then the voice */
  await gap(5000);
  const n = voicesNow().length, nm = voiceName();
  if (n > 1) await know('voice', ['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : []), { know: 1 });
  /* she asks */
  await gap(6000); await alone();
  await gap(5000); await notYou();
  /* your hand stays */
  if (CR.ok) { await gap(5000); await know('stays', ['When you go,', 'your hand stays here.', 'The next one will see it.']); }
  /* what they'll see */
  await gap(3500); await say('This is what they’ll see.');
  if (await replay()) {
    await gap(2500); await know('before', ['You were easier to read', 'before you knew.']);
    const a = speed(0, ST.firstT), b = speed(ST.firstT, here());
    if (a && b && b < a * .7) await say(['You’ve slowed down', 'since I started talking.']);
    else if (a && b && b > a * 1.4) await say(['You’ve been moving faster', 'since I started talking.']);
  }
  /* stop */
  await gap(6000); await say(['If you want me to stop,', 'stay still.']);
  const m0 = CR.moved; await wait(F(9000));
  if (CR.moved - m0 > 3) await say(['Your hand moved.', 'So I won’t.']);
  else { await say('Good.'); await wait(F(2500)); await say('I didn’t say I would.'); }
  /* the camera */
  await gap(6000); await camera();
  /* then she stays. Now and then she counts */
  ST.stage = 'stay'; let k = 0;
  while (true) { await wait(F(120000 + Math.random() * 90000)); if (!V.busy) await say([cap(words(++k)) + '.', 'Still counting.']); }
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(main).catch(e => console.error(e));
window.__her = { ST, S, V, CR };
