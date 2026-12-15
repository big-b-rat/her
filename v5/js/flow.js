/* her. What she looks at gets closer each time: the page, your device, your room, your face, the way you see yourself.
   1 you look: a link, other people's hands, silence
   2 she looks back: the others, you, the voice, your hand stays
   3 the dark: her own code, lit only around hands
   4 the room: are you alone, is anyone behind you, a camera pointed at you
   5 your face, if you let her
   6 she plays you back
   7 she stays */
'use strict';
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { const v = safe(f, false); if (v || (max && now() - t0 > max)) { clearInterval(iv); res(v); } }, 120); });
const ST = { stage: 'quiet', firstT: null, said: {}, used: new Set(), asking: false, alone: null, behind: null, rate: null, promised: false, cam: false, fix: null, note: false, full: false, awayN: 0, backN: 0, exitN: 0, away: null, hasCam: false };
const once = k => { if (ST.said[k]) return false; ST.said[k] = true; return true; };
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.status = false; S.hidePast = true;
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';
const F = ms => FAST ? Math.min(ms, 400) : ms;
const pause = ms => new Promise(r => setTimeout(r, F(ms)));
/* she keeps her own time. She never waits for you; she only likes to start while you're moving */
async function gap(ms) { await until(() => !V.busy && now() - V.lastEnd > F(ms), F(ms) + 20000); await until(() => moving(400), F(2500)); }
const quietFor = ms => until(() => !V.busy && now() - V.lastEnd > F(ms), F(ms) + 20000);
/* what she says goes into your history: the address says it short, the title says it her way */
async function tell(slug, title, beats, o) { await say(beats, o); remember(slug, title); }
/* the things she knows without asking, one at a time, each only once */
const POOL = ['priv', 'device', 'held', 'lowpower', 'battery', 'screens', 'data', 'dnt', 'text', 'tabs', 'ref', 'adblock', 'langs', 'dark', 'zoom', 'pages', 'stops', 'hand', 'time'];
function nextObs() { for (const id of POOL) { if (ST.used.has(id)) continue; const l = obsLine(id); if (l) { ST.used.add(id); return l; } } return null; }

/* ================= whenever: leaving, coming back, changing things ================= */
const talking = () => ST.stage !== 'quiet' && ST.stage !== 'rewind' && ST.stage !== 'door';
let lastReact = 0;
function react(k, beats, o) { if (!talking() || ST.asking || now() - lastReact < 9000 || !once(k)) return false; lastReact = now(); if (o && o.tear) tear(o.tear, 500); sayNow(beats); return true; }
/* leaving the tab. On a computer she goes on talking from it; on a phone she says it when you're back */
const AWAY = ['I can’t see you. I’m still counting.', 'Whatever you’re looking at is looking at you too.', 'This tab is still open. So am I.', 'Take your time. I have your hand.', 'Still counting.'];
const BACK = ['I counted.', 'Was it worth it?', 'I kept talking.', null];
bus.on('hide', () => { ST.hidAt = now(); if (ST.stage === 'quiet') return;
  setTimeout(() => { if (!document.hidden) return; let t;
    if (camLive()) t = once('awayCam') ? 'I can still see you.' : 'The light is still on.';
    else if (ST.promised && once('awayPromise')) t = 'You promised.';
    else t = AWAY[Math.min(ST.awayN++, AWAY.length - 1)];
    ST.away = t; sayAway(t); }, F(4000)); });
bus.on('show', ms => { if (ST.stage === 'quiet' || ms < 3000) return; tear(.6, 700); const s = cap(words(Math.round(ms / 1000))) + ' seconds.', t = ST.away; ST.away = null;
  if (ST.stage === 'rewind') return;
  if (t && coarse) sayNow([t, s]); else sayNow([s, BACK[Math.min(ST.backN++, BACK.length - 1)]]); });
/* heading for the way out: a few last words, different each time */
let lastExit = 0;
bus.on('exitIntent', () => { if (!talking() || ST.asking || V.busy || now() - lastExit < 8000) return; lastExit = now(); const n = ST.exitN++;
  const L = [['Going?'], ['Your hand stays.'], ST.note ? ['Close it, then.', 'Check your clipboard after.'] : ['Close it, then.', 'I’m in your history.'], ['You’re still here.']];
  if (n < L.length) { tear(.4, 400); sayNow(L[n]); } });
bus.on('back', n => { if (!talking()) return; if (n === 1) sayNow('Going back won’t undo it.'); else if (n === 3) sayNow(['Go back as far as you like.', 'I was there for all of it.']); });
bus.on('handLeft', () => react('handLeft', ['Your hand left.', 'I kept its place.']));
bus.on('copied', () => react('copied', 'Check what you copied.'));
bus.on('lookup', () => react('lookup', ['Looking me up?', 'Go on. Read me.'], { tear: .5 }));
bus.on('fullOut', () => { if (ST.full) react('fullOut', 'You found the way out.', { tear: .6 }); });
/* she notices what changes */
let lastArea = innerWidth * innerHeight, lastDpr = devicePixelRatio, lastLand = innerWidth > innerHeight, rz = 0;
bus.on('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const a = innerWidth * innerHeight, land = innerWidth > innerHeight;
  if (now() - (WEB.fullAt || -1e9) < 2500) { lastArea = a; return; }
  if (coarse) { if (land !== lastLand) react(land ? 'side' : 'upright', land ? 'You turned me on my side.' : 'Upright again.'); }
  else if (devicePixelRatio !== lastDpr) react('zoom', devicePixelRatio > lastDpr ? 'A closer look?' : 'Further away won’t help.');
  else if (a > lastArea * 1.08) react('bigger', 'You made room.'); else if (a < lastArea * .92) react('smaller', 'Smaller won’t help.');
  lastArea = a; lastDpr = devicePixelRatio; lastLand = land; }, 900); });
try { if (nav.getBattery) nav.getBattery().then(b => b.addEventListener('chargingchange', () => { if (b.charging) react('plugged', 'Back at the wall.'); else react('unplugged', ['You unplugged.', 'Going somewhere?']); })).catch(() => {}); } catch (e) {}
addEventListener('offline', () => react('offline', ['You went offline.', 'I’m already here.']));
/* the phone, as another kind of sound */
bus.on('beat', b => { if (b === 'This is one of them.') buzz('knock'); else if (b === 'Is anyone behind you?') setTimeout(() => buzz('behind'), 1700); });

/* ================= 2. she looks back ================= */
async function others() {
  if (!CR.ok || CR.before === null) return;                 /* she never makes up a number */
  const n = CR.before, h = CR.here || 0;
  if (n === 0) await tell('the-first', 'you were the first', ['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
  else await tell('not-the-first', 'you weren’t the first', [cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.',
    h === 0 ? 'None of them are here right now.' : h === 1 ? 'One of them is here right now.' : cap(words(h)) + ' of them are here right now.']);
  await gap(5000);
}
async function you() {
  const hNow = nowH();
  if (hNow >= 22 || hNow < 5) return tell('its-late', 'she knows what time it is', 'It’s ' + hm() + ' at night where you are.', { know: 1 });
  if (X.charging === true) return tell('plugged-in', 'she knows you can’t go far', ['You’re plugged into a wall.', 'You can’t go far.'], { know: 1 });
  if (obsLine('back')) return tell('you-came-back', 'you came back', obsLine('back'), { know: 1 });
  if (obsLine('ref')) { ST.used.add('ref'); return tell('where-you-were', 'she knows where you were', obsLine('ref'), { know: 1 }); }
  return tell('nowhere-to-be', 'she knows what time it is', obsLine('day'), { know: 1 });
}
async function voice() {
  const n = voicesNow().length, nm = voiceName(); if (n < 2) return;
  await tell('whose-voice', 'that’s your ' + device + ' talking', ['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : []), { know: 1 });
  if (nm) WEB.title = nm.toLowerCase();                      /* the tab takes her borrowed name */
}
async function notYou() {
  if (!coarse) { await until(() => moving(300), F(12000)); return say(['The one following you', 'is you.', 'Three seconds ago.']); }
  const t0 = now(); await until(() => CR.otherTouchAt > t0 && !V.busy, F(20000));
  if (CR.otherTouchAt > t0) await say('That wasn’t you.');
}

/* ================= 3. the dark ================= */
async function door() {
  ST.stage = 'door'; await quietFor(3500);
  LINK.t = 'We only see what we look at.'; LINK.visited = false; LINK.on = true; tear(.4, 300);
  let clicked = false; bus.on('link', () => { clicked = true; });
  await until(() => clicked, F(3000));
  if (!clicked) {                                            /* you don't have to click it. It gets clicked */
    const b = LINK.box, to = { x: (b.x + b.w * .5) / S.W, y: (b.y + b.h * .55) / S.H };
    if (!coarse && CR.me) { await takeHand(F(1500), to); CR.clicks.push({ x: to.x, y: to.y, at: now() }); }
    else { CR.fake = { x: to.x, y: to.y, at: now() }; buzz('tick'); await pause(650); }
    LINK.visited = true; await pause(380); }
  await until(() => CODE.ready, 3000);
  clearLines(); flash(80); tear(.7, 500); LINK.on = false; enterCode(); remember('inside-her', 'you went in'); ST.stage = 'dark';
}
/* links in her code: things you set off yourself. These run inside your click, which is the only time a browser allows them */
bus.on('codeLink', ({ name, first }) => { if (!first) return;
  if (name === 'remember') histCue();
  else if (name === 'note') leaveNote().then(ok => { if (ok) { ST.note = true; say(['I left something in your clipboard.', 'You’ll find it.']); } });
  else if (name === 'full') goFull().then(ok => { if (ok) { ST.full = true; say('Now there’s nothing else on your screen.'); } });
  else if (name === 'hand') { lockHand(); setTimeout(() => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }, 7000); }
  else if (name === 'buzz') { buzz('long'); say('That was me.'); } });
bus.on('locked', () => say('I have your hand.'));
bus.on('unlocked', ms => say(ms < 6500 ? 'You found the way out.' : 'You can have it back.'));
function histCue() { if (!once('hist')) return; say(['I’ve been writing this down.', 'It’s in your history.', coarse ? 'Hold the back button.' : 'Hold down Back.']); }
async function dark() {
  const t0 = now(), D = F(75000);
  const off = layer(() => { if (!CODE.out) CODE.R = lerp(1, .4, clamp((now() - t0) / D, 0, 1)); });
  await pause(9000);
  if (!coarse) await tell('every-pixel', 'she has every pixel', ['You gave me ' + n0(pxMine()) + ' pixels.', 'I’m using all of them.']);
  else { const l = nextObs(); if (l) await say(l); }
  await quietFor(11000);
  await say('I decide how fast you see.'); await slowYou(4, F(5000));
  await quietFor(9000);
  histCue();
  await quietFor(10000);
  { const l = nextObs(); if (l) await say(l); }
  await until(() => now() - t0 > D - F(5000) && !V.busy, D + 20000);
  off();
}

/* ================= 4. the room ================= */
async function room() {
  ST.stage = 'room';
  const a = await ask('alone', 'Are you alone?'); ST.alone = a.a;
  remember(a.a === 'no' ? 'not-alone' : 'alone', a.a === 'yes' ? 'you said you were alone' : a.a === 'no' ? 'you said you weren’t alone' : 'you wouldn’t say if you were alone');
  await say(a.a === 'yes' ? 'Just us, then.' : a.a === 'no' ? 'Don’t look at them.' : ['I couldn’t tell.', 'That’s an answer too.']);
  await pause(1500);
  const b = await ask('behind', 'Is anyone behind you?'); ST.behind = b.a;
  remember(b.a === 'yes' ? 'someone-behind-you' : 'behind-you', 'she asked what’s behind you');
  if (b.a === 'yes' && a.a === 'yes') { tear(.6, 600); await say('You said you were alone.'); }
  else if (b.a === 'yes') await say('Don’t turn around.');
  else if (b.a === 'no' && b.ms > 4000) await say(['That took ' + words(Math.round(b.ms / 1000)) + ' seconds.', 'Did you turn around?']);
  else if (b.a === 'no') await say('Sure.');
  else await say('You won’t say.');
  /* the light goes out */
  const r0 = CODE.R, t0 = now(); CR.hideOthers = true; CODE.freeze = true;
  await new Promise(res => { const off = layer(() => { const k = clamp((now() - t0) / F(1600), 0, 1); CODE.R = r0 * (1 - k); if (k >= 1) { off(); res(); } }); });
  CODE.out = true;
  await say('Hold still.'); buzz('heart'); await pause(4200);
  ST.hasCam = !!(X.devices && X.devices.videoinput && nav.mediaDevices && nav.mediaDevices.getUserMedia);
  const cam = obsLine('camera');
  if (cam) { await say(cam); remember('a-camera-pointed-at-you', 'she only knows it is there'); }
  else await say(['I can’t find a camera on this.', 'I’ll have to take your word for things.']);
  await pause(5000);
}

/* ================= 5. your face ================= */
async function face() {
  ST.stage = 'face';
  const r = await askScale(['How do you look right now?', 'One to ten.']); ST.rate = r.a;
  if (r.a) { await say(cap(words(r.a)) + '.'); remember(words(r.a) + '-out-of-ten', 'you gave yourself ' + (r.a === 8 ? 'an ' : 'a ') + words(r.a)); } else await say('You won’t say.');
  await pause(2500);
  let on = false;
  if (ST.hasCam) { const l = await ask('look', 'Look at me?'); if (l.a === 'yes') { on = await openCam(); if (!on) await say('Your browser said no for you.'); } }
  if (on) await mirror(); else await noLook();
}
async function mirror() {
  ST.cam = true; remember('light-on', 'you let her look'); await say('Your light is on.');
  /* she doesn't show you yet. First she reads the room, then looks for you */
  await until(() => CAM.lum !== null, 4000);
  if (CAM.lum !== null && CAM.lum < .2) await say('It’s dark where you are.'); else if (CAM.lum > .62) await say('You’re well lit.');
  await until(() => faceKnown() || CAM.fd === false, F(8000));
  if (faceKnown()) { if (CAM.face) await say('I can see your face.');
    else { await say(['I can’t find your face.', 'Come closer.']); const got = await until(() => faceKnown() && CAM.face, F(9000)); await say(got ? 'There you are.' : 'Still nothing.'); } }
  const p = await ask('promise', 'Promise you won’t look away.'); ST.promised = p.a === 'yes';
  if (p.a === 'no') await say('Honest.'); else if (!p.a) await say('No promise, then.');
  /* you, three seconds late */
  ST.mirrorOff = layer(() => drawFrame(frameAgo(3000), .58));
  let lostAt = 0; const watch = setInterval(() => { if (!ST.promised || !faceKnown() || ST.stage !== 'face') return; if (CAM.face) { lostAt = 0; return; } if (!lostAt) lostAt = now();
    if (now() - lostAt > 1600 && once('lookedAway')) { tear(.6, 600); sayNow('You looked away.'); } }, 300);
  await pause(9000);
  if (ST.rate) await say('You said ' + words(ST.rate) + '.');
  /* an order, and then she watches */
  const order = ST.rate === 10 ? 'Don’t touch anything.' : ST.rate ? 'Fix it.' : 'Sit up straight.';
  await say(order); const f0 = tNow(), h0 = CAM.hot; await pause(6500); const moved = CAM.hot - h0 >= 3;
  ST.fix = { t0: f0 - 400, t1: tNow(), key: moved ? CAM.hotT : null, moved, order };
  if (ST.rate === 10) await say(moved ? ['You moved.', 'I saw.'] : 'Good.');
  else await say(moved ? ['I saw that.', 'So did you.', 'Three seconds later.'] : 'You left it.');
  await pause(2500);
  const lk = await ask('looked', 'Do you like being looked at?');
  remember(lk.a === 'yes' ? 'likes-being-looked-at' : lk.a === 'no' ? 'doesnt-like-being-looked-at' : 'being-looked-at', 'she asked if you like being looked at');
  await say(lk.a === 'yes' ? ['Good.', 'I’m not finished.'] : lk.a === 'no' ? 'You let me anyway.' : 'You don’t know.');
  clearInterval(watch);
  /* the tab is you now */
  WEB.title = 'you'; setTitle('you'); WEB.faceIcon = true; buzz('long'); await flicker(3);
}
async function noLook() {
  if (!ST.hasCam) return;
  remember('you-said-no', 'you said no. she’s still here'); await say('I can still see you.');
  if (coarse) { for (const l of [obsLine('hand'), obsLine('held'), B.leaves ? 'You looked away ' + times(B.leaves) + '.' : 'You haven’t looked away once.']) if (l) { await pause(1200); await say(l); } }
}

/* ================= 6. she plays you back ================= */
const tc = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60); };
/* the most telling thing you did: changing your mind, taking too long, fixing yourself */
function pickMoment() {
  const out = [], secs = ms => words(Math.max(2, Math.round(ms / 1000)));
  if (ST.fix && ST.fix.moved) out.push({ score: 5, t0: ST.fix.t0, t1: ST.fix.t1, key: ST.fix.key, face: true, cap: [ST.fix.order, 'You did.'], end: 'You did that for me.' });
  for (const l of ASK.log) {
    if (l.ui === 'scale' && l.a) { let other = null;
      l.track.forEach((p, i) => { const nx = l.track[i + 1] ? l.track[i + 1][0] : l.t1; if (p[1] && p[1] !== l.a && nx - p[0] >= 450 && (!other || Math.abs(p[1] - l.a) > Math.abs(other.n - l.a))) other = { n: p[1], t: p[0] }; });
      let key = l.t1; for (let i = l.track.length - 1; i >= 0; i--) if (l.track[i][1] === l.a) { key = l.track[i][0]; break; }
      if (other) out.push({ score: 3.2 + Math.abs(other.n - l.a) * .3, t0: Math.max(l.tEnd, other.t - 600), t1: l.t1 + 500, key, ui: 'scale', track: l.track, cap: [cap(words(other.n)) + '.', 'Then ' + words(l.a) + '.'] });
      else if (l.ms > 4500) out.push({ score: 2.4, t0: l.tEnd, t1: l.t1 + 500, key, ui: 'scale', track: l.track, cap: ['It took you ' + secs(l.ms) + ' seconds', 'to say ' + words(l.a) + '.'] });
      continue; }
    if (l.a && l.mixed) out.push({ score: 3, t0: l.tEnd - 300, t1: l.t1 + 400, key: l.t1 - 450, ui: l.ui, track: l.track, cap: [l.q, l.ui === 'yn' ? (l.a === 'no' ? 'Yes. Then no.' : 'No. Then yes.') : (l.a === 'no' ? 'You started to nod.' : 'You started to shake your head.')] });
    else if (l.a && l.ms > 3500) out.push({ score: 2 + Math.min(1, l.ms / 9000), t0: l.tEnd - 200, t1: l.t1 + 400, key: l.t1 - 350, ui: l.ui, track: l.track, cap: [l.q, cap(secs(l.ms)) + ' seconds.'] });
    else if (!l.a) out.push({ score: 1.8, t0: l.tEnd - 200, t1: l.tEnd + 5000, key: l.tEnd + 2500, ui: l.ui, track: l.track, cap: [l.q, 'Nothing.'] });
    else if (l.key === 'behind') out.push({ score: 1.5, t0: l.tEnd - 300, t1: l.t1 + 400, key: l.t1 - 350, ui: l.ui, track: l.track, cap: [l.q, l.a === 'yes' ? 'Yes.' : 'No.'] });
  }
  out.push({ score: 1, t0: ST.firstT - 2500, t1: ST.firstT + 3500, key: ST.firstT, cap: ['The first thing I said.'] });
  out.sort((p, q) => q.score - p.score); const m = out[0];
  if (m.t1 - m.t0 > 6000) m.t0 = m.t1 - 6000; m.key = clamp(m.key || m.t1 - 600, m.t0 + 200, m.t1 - 100); return m;
}
async function rewind() {
  const m = pickMoment(); ST.stage = 'rewind';
  if (ST.mirrorOff) { ST.mirrorOff(); ST.mirrorOff = null; }
  await quietFor(600); clearLines();
  let T = tNow(), label = 'REW <<';
  CR.replay = { at: () => T };
  const off = layer(() => { const f = frameAtT(T); if (f) drawFrame(f, .58);
    if (m.ui === 'scale') drawScale(trackAt(m.track, T), null); else if (m.ui === 'yn') drawYN(trackAt(m.track, T), undefined);
    text(label + ' ' + tc(T), S.mx, BASE * S.s + S.lh, { col: C.hot }); });
  const sweep = (a, b, ms, ease) => { const s = now(); ms = FAST ? Math.min(ms, 250) : ms; return new Promise(res => { const iv = setInterval(() => { const k = clamp((now() - s) / ms, 0, 1); T = lerp(a, b, ease ? k * k * (3 - 2 * k) : k); if (k >= 1) { clearInterval(iv); res(); } }, 16); }); };
  const play = (a, b, sp, lab) => { label = lab; return sweep(a, b, (b - a) / sp); };
  const jerk = async to => { label = 'REW <<'; tear(.5, 220); buzz('glitch'); S.vhs = .7; await sweep(T, to, 240); S.vhs = 0; };
  const hold = async ms => { label = 'PAUSE ||'; tear(.25, 140); await pause(ms); };
  /* back through everything, to the moment */
  S.vhs = 1; await sweep(T, m.t1, 2800, true); S.vhs = 0; flash(70);
  const a = m.t0, b = m.t1, key = m.key;
  await jerk(a); await play(a, b, 1, 'PLAY >');
  sayNow(m.cap, { y: .8, screen: true });
  await jerk(Math.max(a, b - 3500)); await play(Math.max(a, b - 3500), b, .5, 'SLOW >');
  await jerk(Math.max(a, key - 1100)); await play(Math.max(a, key - 1100), key, .25, 'SLOW >'); await hold(1000); await play(key, Math.min(b, key + 600), .25, 'SLOW >');
  for (let i = 0; i < 3; i++) { await jerk(Math.max(a, key - 450)); await play(Math.max(a, key - 450), Math.min(b, key + 300), 2, 'PLAY >>'); }
  await hold(1500);
  await quietFor(300); off(); CR.replay = null; flash(60); clearLines();
  await pause(1200);
  if (m.end) await say(m.end); else if (CR.ok) await say(['That’s the part', 'the next one will see.']);
  await pause(2200);
  await tell('before-you-knew', 'you were easier to read before', ['You were easier to read', 'before you knew.']);
}

/* ================= 7. she stays ================= */
async function stay() {
  ST.stage = 'stay'; await pause(2500);
  /* the lights come up on the first page. Your own hand, from the beginning, is one of them now */
  flash(80); exitCode(); CODE.out = false; CODE.freeze = false; CR.hideOthers = false;
  LINK.t = 'Seeing comes before words.'; LINK.visited = true; LINK.on = true;
  if (CR.path.length > 20) { const w = prep({ vid: CR.vid + '*', path: slim(CR.path, 3000).map(p => p.slice()), at: new Date().toISOString() }); CR.ghosts.push({ w, off: 0, born: now(), end: w.path[w.path.length - 1][0], hold: 0, lastClick: -1, wasDown: 0, loop: true }); }
  await pause(9000); await say(['One of these is you.', 'From the beginning.']);
  let k = 0;
  while (true) { await pause(50000 + Math.random() * 60000); if (V.busy || document.hidden) continue; const l = nextObs(); await say(l || ['You’ve been here ' + dur(here()) + '.', k++ ? 'Still counting.' : 'Nobody’s making you stay.']); }
}

/* ================= the visit ================= */
const closedLight = PREV.closedWithLight; if (closedLight) { delete mem.closedWithLight; save(); }
async function main() {
  buildCode();
  /* 1. silence. She waits until she has a voice, you've been looking a while, and you're in the middle of moving */
  if (closedLight) { await until(() => V.unlocked); await pause(2500); ST.stage = 'talk'; await say(['Last time, you closed me', 'while I was looking at you.']); await pause(4000); }
  else await until(() => V.unlocked && here() > F(10000) && (moving(500) || here() > 40000));
  await until(() => CR.done && (!CR.ok || CR.here !== null), F(4000));
  ST.firstT = tNow(); ST.stage = 'talk';
  LINK.on = false; tear(.5, 260);                            /* the link goes when she starts */
  await others(); await you(); await gap(5000); await voice();
  await gap(5500); await notYou();
  if (CR.ok) { await gap(5000); await tell('your-hand-stays', 'your hand stays here', ['When you go,', 'your hand stays here.', 'The next one will see it.']); }
  await door();
  await dark();
  await room();
  await face();
  await rewind();
  await stay();
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(main).catch(e => console.error(e));
window.__her = { ST, S, V, CR, CODE, CAM, ASK, WEB };
