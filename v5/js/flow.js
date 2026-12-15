/* her. What she looks at gets closer each time: the page, your device, your room, your face, the way you see yourself.
   0 a page with one link
   1 the dark: your hand is a light; in it, the trails of other hands
   2 she speaks: the others, you, your device, the voice, your hand stays
   3 under the dark: her own code
   4 the room: are you alone, is anyone behind you, a camera pointed at you
   5 your face, if you let her
   6 she plays you back
   7 she stays */
'use strict';
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { const v = safe(f, false); if (v || (max && now() - t0 > max)) { clearInterval(iv); res(v); } }, 100); });
const ST = { stage: 'page', firstT: null, said: {}, used: new Set(), asking: false, alone: null, behind: null, rate: null, promised: false, cam: false, fix: null, note: false, look: null, liked: null, awayN: 0, backN: 0, exitN: 0, away: null, hasCam: false, mirrorOff: null };
const once = k => { if (ST.said[k]) return false; ST.said[k] = true; return true; };
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.status = false; S.hidePast = true;
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';
const F = ms => FAST ? Math.min(ms, 350) : ms;
const pause = ms => new Promise(r => setTimeout(r, F(ms)));
/* her timing. sink: nothing, so what she said can land. gap: the same, and then she'd rather start while you're moving */
const sink = ms => until(() => !V.busy && now() - V.lastEnd > F(ms), F(ms) + 15000);
async function gap(ms) { await sink(ms); await until(() => moving(400), F(1800)); }
/* a line, the picture that goes with it, and the page it leaves in your history */
function vizOff(id) { if (id) setTimeout(() => { if (S.viz && S.viz.id === id && !V.busy) S.viz = null; }, F(3200)); }
async function tell(slug, title, beats, o) { o = o || {}; await say(beats, o); if (slug) remember(slug, title); vizOff(o.viz); }
/* the things she knows without asking, each only once */
const POOL = [['tabs', 'tabs'], ['data', 'signal'], ['priv'], ['device', 'device'], ['held'], ['lowpower'], ['battery', 'battery'], ['screens', 'screens'], ['dnt', 'dnt'], ['text'], ['ref'], ['adblock'], ['langs'], ['dark'], ['zoom'], ['time', 'stopwatch']];
function nextObs(only) { for (const [id, viz] of POOL) { if (ST.used.has(id) || (only && !only.includes(id))) continue; const l = obsLine(id); if (l) { ST.used.add(id); return { l, viz }; } } return null; }

/* ================= whenever: leaving, coming back, changing things ================= */
const talking = () => ST.stage !== 'page' && ST.stage !== 'quiet' && ST.stage !== 'rewind' && ST.stage !== 'door';
let lastReact = 0;
function react(k, beats, o) { if (!talking() || ST.asking || now() - lastReact < 9000 || !once(k)) return false; lastReact = now(); if (o && o.tear) tear(o.tear, 500); sayNow(beats); return true; }
/* leaving the tab. On a computer she goes on talking from it; on a phone she says it when you're back */
const AWAY = ['I can’t see you. I’m still counting.', 'Whatever you’re looking at is looking at you too.', 'This tab is still open. So am I.', 'Take your time. I have your hand.', 'Still counting.'];
const BACK = ['I counted.', 'Was it worth it?', 'I kept talking.', null];
bus.on('hide', () => { if (!talking() && ST.stage !== 'rewind') return;
  setTimeout(() => { if (!document.hidden) return; let t;
    if (camLive()) t = once('awayCam') ? 'I can still see you.' : 'The light is still on.';
    else if (ST.promised && once('awayPromise')) t = 'You promised.';
    else t = AWAY[Math.min(ST.awayN++, AWAY.length - 1)];
    ST.away = t; sayAway(t); }, F(4000)); });
bus.on('show', ms => { if (!talking() || ms < 3000) return; tear(.6, 700); const s = cap(words(Math.round(ms / 1000))) + ' seconds.', t = ST.away; ST.away = null;
  if (t && coarse) sayNow([t, s]); else sayNow([s, BACK[Math.min(ST.backN++, BACK.length - 1)]]); });
/* heading for the way out: a few last words, different each time */
let lastExit = 0;
bus.on('exitIntent', () => { if (!talking() || ST.asking || V.busy || now() - lastExit < 8000) return; lastExit = now(); const n = ST.exitN++;
  const L = [['Going?'], ['Your hand stays.'], ST.note ? ['Close me, then.', 'You’re taking something of mine with you.'] : ['Close me, then.', 'I’m in your history.'], ['You’re still here.']];
  if (n < L.length) { tear(.4, 400); sayNow(L[n]); } });
bus.on('back', n => { if (!talking()) return; if (n === 1) sayNow('Going back won’t undo it.'); else if (n === 3) sayNow(['Go back as far as you like.', 'I was there for all of it.']); });
bus.on('handLeft', () => react('handLeft', ['Your hand left.', 'I kept its place.']));
bus.on('copied', () => react('copied', 'Look at what you copied.'));
bus.on('lookup', () => react('lookup', ['Looking me up?', 'Go on. Read me.'], { tear: .5 }));
/* she notices what changes */
let lastArea = innerWidth * innerHeight, lastDpr = devicePixelRatio, lastLand = innerWidth > innerHeight, rz = 0;
bus.on('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const a = innerWidth * innerHeight, land = innerWidth > innerHeight;
  if (coarse) { if (land !== lastLand) react(land ? 'side' : 'upright', land ? 'You turned me on my side.' : 'Upright again.'); }
  else if (devicePixelRatio !== lastDpr) react('zoom', devicePixelRatio > lastDpr ? 'A closer look?' : 'Further away won’t help.');
  else if (a > lastArea * 1.08) react('bigger', 'You made room for me.'); else if (a < lastArea * .92) react('smaller', 'Smaller won’t help.');
  lastArea = a; lastDpr = devicePixelRatio; lastLand = land; }, 900); });
try { if (nav.getBattery) nav.getBattery().then(b => b.addEventListener('chargingchange', () => { if (b.charging) react('plugged', 'Back at the wall.'); else react('unplugged', ['You unplugged.', 'Going somewhere?']); })).catch(() => {}); } catch (e) {}
addEventListener('offline', () => react('offline', ['You went offline.', 'I’m already here.']));
/* things that happen on a word */
bus.on('beat', b => { if (b === 'This is one of them.') buzz('knock'); else if (b === 'Is anyone behind you?') setTimeout(() => buzz('behind'), 1700); else if (b === 'your hand stays here.') CR.shine = now() + 3600; });

/* ================= 2. she speaks ================= */
async function others() {
  if (!CR.ok || CR.before === null) return;                 /* she never makes up a number */
  const n = CR.before, h = CR.here || 0;
  if (n === 0) await tell('the-first', 'You are the first.', ['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
  else await tell('not-the-first', 'You are not the first.', [cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.',
    h === 0 ? 'None of them are here right now.' : h === 1 ? 'One of them is here right now.' : cap(words(h)) + ' of them are here right now.']);
  setLight(.9, true);
}
async function you() {
  const hNow = nowH();
  if (hNow >= 22 || hNow < 5) await tell('late', 'It’s late where you are.', 'It’s ' + hm() + ' at night where you are.', { know: 1, viz: 'clock' });
  else if (X.charging === true && X.battLevel !== null) { ST.used.add('battery'); await tell('cant-go-far', 'You can’t go far.', ['You’re plugged into a wall.', 'You can’t go far.'], { know: 1, viz: 'battery' }); }
  else if (obsLine('back')) await tell('came-back', 'You came back.', obsLine('back'), { know: 1, viz: 'calendar' });
  else if (obsLine('ref')) { ST.used.add('ref'); await tell('where-you-were', 'I know where you were.', obsLine('ref'), { know: 1 }); }
  else await tell('nowhere-to-be', 'You had nowhere to be.', obsLine('day'), { know: 1, viz: 'clock' });
  setLight(.8, true);
}
async function device1() { const o = nextObs(['tabs', 'data', 'battery', 'lowpower', 'screens', 'priv']); if (!o) return false; await say(o.l, { viz: o.viz }); vizOff(o.viz); setLight(.74, true); return true; }
async function voice() {
  const n = voicesNow().length, nm = voiceName(); if (n < 2) return;
  await tell('your-voice', 'This is your ' + device + '’s voice.', ['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : []), { know: 1, viz: 'voices' });
  setLight(.68, true);
}

/* ================= 3. under the dark ================= */
async function door() {
  ST.stage = 'door';
  LINK.t = 'We only see what we look at.'; LINK.visited = false; LINK.world = false; LINK.y = .5; LINK.pulse = false; LINK.on = true; tear(.4, 300);
  let clicked = false; bus.on('link', () => { clicked = true; });
  await until(() => clicked, F(2600));
  if (!clicked) {                                            /* you don't have to click it. It gets clicked */
    const b = LINK.box, to = { x: (b.x + b.w * .5) / S.Wb, y: (b.y + b.h * .6) / S.Hb };
    if (!coarse && CR.me) await takeHand(F(1400), to); else { CR.fake = { x: to.x, y: to.y, at: now() }; buzz('tick'); await pause(650); }
    LINK.visited = true; await pause(420); }
  await until(() => CODE.ready, 3000);
  clearLines(); S.viz = null; flash(80); tear(.8, 520); buzz('glitch'); LINK.on = false; enterCode(); giveHand(); remember('the-dark', 'You went under.'); ST.stage = 'dark';
}
async function under() {
  setLight(.66); await pause(6500);
  await say(['You’re reading me.', 'I’ve been reading you.']); setLight(.56, true);
  await sink(6000);
  if (!coarse) await say(['You gave me ' + n0(pxMine()) + ' pixels.', 'I’m using all of them.']); else { const o = nextObs(); if (o) await say(o.l); }
  setLight(.46, true); await sink(5500);
}

/* ================= 4. the room ================= */
async function room() {
  ST.stage = 'room';
  const a = await ask('alone', 'Are you alone?', { wait: 9000 }); ST.alone = a.a;
  remember(a.a === 'no' ? 'not-alone' : 'alone', a.a === 'yes' ? 'You said you were alone.' : a.a === 'no' ? 'You said you weren’t alone.' : 'You wouldn’t say if you were alone.');
  await say(a.a === 'yes' ? 'Just us, then.' : a.a === 'no' ? 'Don’t look at them.' : 'You’re not sure.'); setLight(.36, true);
  await sink(1600);
  const b = await ask('behind', 'Is anyone behind you?', { wait: 9000 }); ST.behind = b.a;
  remember('behind-you', b.a === 'yes' ? 'Someone is behind you.' : b.a === 'no' ? 'You said no one is behind you.' : 'You didn’t check behind you.');
  if (b.a === 'yes' && a.a === 'yes') { tear(.6, 600); await say('You said you were alone.'); }
  else if (b.a === 'yes') await say('Don’t turn around.');
  else if (b.a === 'no' && b.ms > 4000) await say(['That took ' + words(Math.round(b.ms / 1000)) + ' seconds.', 'Did you turn around?']);
  else if (b.a === null) await say('Don’t check.');
  setLight(.27, true);
  /* the light goes out */
  await sink(b.a === 'no' && b.ms <= 4000 ? 300 : 1200); W.freeze = true; setLight(0); tear(.3, 300);
  await until(() => W.R < .04, F(2500)); W.out = true; buzz('heart');
  await pause(3000);
  ST.hasCam = !!(X.devices && X.devices.videoinput && nav.mediaDevices && nav.mediaDevices.getUserMedia);
  const cam = obsLine('camera');
  if (cam) { await say(cam); remember('camera', 'There is a camera pointed at you.'); }
  else await say(['I can’t find a camera on this.', 'I’ll have to take your word for things.']);
  await sink(4500);
}

/* ================= 5. your face ================= */
/* something for later. It is written on your last click, because a click is the only time a browser lets her */
function noteText() { const d = new Date(), m = Math.max(1, Math.round(here() / 60000)), L = ['You were with her on ' + d.toLocaleDateString('en-GB', { weekday: 'long' }) + ' at ' + hm(d) + ' ' + band(d.getHours()) + '.', 'You stayed ' + plural(m, 'minute') + '.'];
  if (ST.alone) L.push(ST.alone === 'yes' ? 'You told her you were alone.' : 'You told her you weren’t alone.');
  if (ST.rate) L.push('You said you looked like ' + (ST.rate === 8 ? 'an ' : 'a ') + words(ST.rate) + '.');
  L.push(ST.cam ? 'You let her look at you.' : 'You wouldn’t let her look. She said she could still see you.');
  L.push('Your hand is still there.'); return L.join('\n'); }
const note = () => leaveNote(noteText()).then(ok => { if (ok) ST.note = true; });
async function face() {
  ST.stage = 'face';
  const r = await askScale('look10', ['How do you look right now?', 'One to ten.'], { wait: 14000 }); ST.rate = r.a;
  if (r.a) { await say(cap(words(r.a)) + '.'); remember(words(r.a), 'You gave yourself ' + (r.a === 8 ? 'an ' : 'a ') + words(r.a) + '.'); } else await say('You can’t say.');
  await sink(2200);
  let on = false;
  if (ST.hasCam) { const l = await ask('look', 'Look at me?', { wait: 11000, pick: w => { if (w === 'no') note(); } }); ST.look = l.a;
    if (l.a === 'yes') { on = await openCam(); if (!on) await say('Your browser said no for you.'); } else if (l.a === null) await say('I’ll take that as a no.'); }
  if (on) await mirror(); else await noLook();
}
async function mirror() {
  ST.cam = true; remember('light-on', 'You let me look.'); await say('Your light is on.');
  /* she doesn't show you yet. First she reads the room, then looks for you */
  await until(() => CAM.lum !== null, 4000);
  if (CAM.lum !== null && CAM.lum < .2) await say('It’s dark where you are.'); else if (CAM.lum > .62) await say('You’re well lit.');
  await until(() => faceKnown() || CAM.fd === false, F(7000));
  if (faceKnown()) { if (CAM.face) await say('I can see your face.');
    else { await say(['I can’t find your face.', 'Come closer.']); const got = await until(() => faceKnown() && CAM.face, F(9000)); await say(got ? 'There you are.' : 'Still nothing.'); } }
  await sink(1200);
  const p = await ask('promise', 'Promise you won’t look away.', { wait: 9000 }); ST.promised = p.a === 'yes';
  if (p.a === 'no') await say('Honest.'); else if (!p.a) await say('No promise, then.');
  /* you, three seconds late */
  ST.mirrorOff = layer(() => drawFrame(frameAgo(3000), .6));
  let lostAt = 0; const watch = setInterval(() => { if (!ST.promised || !faceKnown() || ST.stage !== 'face') return; if (CAM.face) { lostAt = 0; return; } if (!lostAt) lostAt = now();
    if (now() - lostAt > 1600 && once('lookedAway')) { tear(.6, 600); sayNow('You looked away.'); } }, 300);
  await pause(6000);
  if (ST.rate) { await say('So this is ' + (ST.rate === 8 ? 'an ' : 'a ') + words(ST.rate) + '.'); await sink(2400); }
  /* an order, and then she watches */
  const order = ST.rate === 10 ? 'Don’t touch anything.' : ST.rate ? 'Fix it.' : 'Sit up straight.';
  await say(order); const f0 = tNow(), h0 = CAM.hot; await pause(6000); const moved = CAM.hot - h0 >= 3;
  ST.fix = { t0: f0 - 400, t1: tNow(), key: moved ? CAM.hotT : null, moved, order };
  if (ST.rate === 10) await say(moved ? ['You moved.', 'I saw.'] : 'Good.');
  else { await say(moved ? ['I saw that.', 'So did you.', 'Three seconds later.'] : 'You left it.'); if (moved) remember('fixed', 'You fixed yourself for me.'); }
  await sink(2400);
  const lk = await ask('looked', 'Do you like being looked at?', { wait: 14000, pick: () => note() }); ST.liked = lk.a;
  remember('looked-at', lk.a === 'yes' ? 'You like being looked at.' : lk.a === 'no' ? 'You don’t like being looked at.' : 'You don’t know if you like being looked at.');
  await say(lk.a === 'yes' ? ['Good.', 'I’m not finished.'] : lk.a === 'no' ? 'You let me anyway.' : 'You don’t know.');
  clearInterval(watch); await sink(1800);
  WEB.faceIcon = true; buzz('long'); await flicker(3);
}
async function noLook() {
  if (!ST.hasCam) return;
  remember('said-no', 'You said no. I’m still looking.'); await say('I can still see you.');
  if (coarse) { for (const l of [obsLine('hand'), obsLine('held'), B.leaves ? 'You looked away ' + times(B.leaves) + '.' : 'You haven’t looked away once.']) if (l) { await sink(1000); await say(l); } }
  await sink(1800);
}

/* ================= 6. she plays you back ================= */
const tc = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60); };
/* the most telling thing you did: fixing yourself, changing your mind, taking too long */
function pickMoment() {
  const out = [], secs = ms => words(Math.max(2, Math.round(ms / 1000)));
  if (ST.fix && ST.fix.moved) out.push({ score: 5, t0: ST.fix.t0, t1: ST.fix.t1, key: ST.fix.key, q: ST.fix.order, cap: 'You did.', end: 'You did that for me.' });
  for (const l of ASK.log) { const base = { t0: l.tEnd - 300, t1: l.t1 + 450, key: l.t1 - 200, q: l.q, log: l };
    if (l.kind === 'sc' && l.a && l.other) out.push(Object.assign(base, { score: 3.2 + Math.abs(l.other - l.a) * .3, cap: [cap(words(l.other)) + '.', 'Then ' + words(l.a) + '.'] }));
    else if (l.kind === 'yn' && l.a && l.other) out.push(Object.assign(base, { score: 3.4, cap: [cap(l.other) + '.', 'Then ' + l.a + '.'] }));
    else if (l.a !== null && l.ms > 3500) out.push(Object.assign(base, { score: 2 + Math.min(1, l.ms / 9000), cap: cap(secs(l.ms)) + ' seconds.' }));
    else if (l.a === null) out.push(Object.assign(base, { score: 1.8, t1: l.tEnd + 5000, key: l.tEnd + 4000, cap: 'Nothing.' }));
    else out.push(Object.assign(base, { score: l.key === 'behind' ? 1.5 : l.key === 'alone' ? 1.2 : 1, cap: typeof l.a === 'number' ? cap(words(l.a)) + '.' : cap(l.a) + '.' })); }
  out.sort((p, q) => q.score - p.score); const m = out[0];
  if (m.t1 - m.t0 > 6000) m.t0 = m.t1 - 6000; m.key = clamp(m.key || m.t1 - 600, m.t0 + 200, m.t1 - 100); return m;
}
async function rewind() {
  const m = pickMoment(), l = m.log; ST.stage = 'rewind';
  await sink(500); if (ST.mirrorOff) { ST.mirrorOff(); ST.mirrorOff = null; } clearLines(); S.viz = null; CR.replay = true; CR.hideCur = true; moveCur();
  const from = tNow(), said = V.said.slice().reverse(); let T = from, label = 'REW <<', rew = true;
  const off = layer(() => { const f = frameAtT(T); if (f) drawFrame(f, .64);
    if (rew) {                                              /* everything she said, running backwards */
      const k = clamp((from - T) / Math.max(1, from - m.t1), 0, 1), i = Math.min(said.length - 1, Math.floor(k * said.length)), rows = wrap((said[i] || '').replace(/ \| /g, ' '), S.wrapCols).slice(0, 4);
      rows.forEach((r, j) => text(r, S.mx + (Math.random() < .12 ? S.cw : 0), rowY(Math.round(S.N * .42) + j) + BASE * S.s, { col: j % 2 ? C.mid : C.ink }));
    } else {
      wrap(m.q, S.wrapCols).forEach((r, j) => text(r, S.mx, rowY(3 + j) + BASE * S.s, { col: C.mid }));
      if (l) { if (l.kind === 'sc') drawScale(trackAt(l.track, T), T >= l.t1 && l.a ? l.a : undefined); else drawYN(trackAt(l.track, T), T >= l.t1 && l.a ? l.a : undefined, f ? .92 : .6);
        const p = ptAt(l.pts, T); if (p && T < l.t1 + 300) drawPtrAt(p[1], p[2], C.ink);
        /* how long you took, counted */
        const c = (clamp(T, l.tEnd, l.t1) - l.tEnd) / 1000, s = c.toFixed(2) + 's'; if (f) text(s, S.mx + (S.wrapCols - s.length) * S.cw, BASE * S.s + S.lh, { col: T >= l.t1 ? C.hot : C.ink }); else bigText(s, (S.W - s.length * S.cw * 2) / 2, S.H * .84, 2, T >= l.t1 ? C.hot : C.ink); } }
    text(label + ' ' + tc(T), S.mx, BASE * S.s + S.lh, { col: C.hot }); });
  const sweep = (a, b, ms, ease) => { const s = now(); ms = FAST ? Math.min(ms, 220) : ms; return new Promise(res => { const iv = setInterval(() => { const k = clamp((now() - s) / ms, 0, 1); T = lerp(a, b, ease ? k * k * (3 - 2 * k) : k); if (k >= 1) { clearInterval(iv); res(); } }, 16); }); };
  const play = (a, b, sp, lab) => { label = lab; return sweep(a, b, (b - a) / sp); };
  const jerk = async to => { label = 'REW <<'; tear(.5, 220); buzz('glitch'); S.vhs = .7; await sweep(T, to, 240); S.vhs = 0; };
  const hold = async ms => { label = 'PAUSE ||'; tear(.25, 140); await pause(ms); };
  S.vhs = 1; await sweep(T, m.t1, 3400, true); S.vhs = 0; flash(70); rew = false;
  const a = m.t0, b = m.t1, key = m.key;
  await jerk(a); await play(a, b, 1, 'PLAY >');
  sayNow(m.cap, { y: .3, screen: true });
  await jerk(Math.max(a, b - 3500)); await play(Math.max(a, b - 3500), b, .5, 'SLOW >');
  await jerk(Math.max(a, key - 1100)); await play(Math.max(a, key - 1100), key, .25, 'SLOW >'); await hold(1000); await play(key, Math.min(b, key + 600), .25, 'SLOW >');
  for (let i = 0; i < 3; i++) { await jerk(Math.max(a, key - 450)); await play(Math.max(a, key - 450), Math.min(b, key + 300), 2, 'PLAY >>'); }
  await hold(1400); await sink(300); off(); flash(60); clearLines();
  await pause(1200); await say(m.end || 'I kept that.');
  await sink(2200); await tell('before-you-knew', 'You were easier to read before you knew.', ['You were easier to read', 'before you knew.']);
  await sink(2600);
}

/* ================= 7. she stays ================= */
async function stay() {
  ST.stage = 'stay'; CR.hideCur = false; moveCur(); const dots = [];
  addEventListener('pointermove', e => { const l = dots[dots.length - 1], x = e.clientX, y = e.clientY; if (!l || Math.hypot(x - l[0], y - l[1]) > S.s * 3) { dots.push([x, y]); if (dots.length > 2500) dots.shift(); } }, { passive: true });
  /* still recording. Your face, live now, or else every move your hand makes */
  layer(() => { const live = camLive(); if (live) drawFrame(CAM.frames[CAM.frames.length - 1], coarse ? .53 : .58); else { ctx.fillStyle = C.mid; for (const d of dots) ctx.fillRect(snap(d[0]), snap(d[1]), S.s, S.s); }
    text('REC', S.mx, BASE * S.s + S.lh, { col: C.hot }); if (Math.floor(S.t / 600) % 2) { ctx.fillStyle = C.hot; ctx.fillRect(snap(S.mx + S.cw * 3.6), snap(S.lh + S.s * 3), S.s * 7, S.s * 7); } text(tc(tNow()), S.mx + S.cw * 6, BASE * S.s + S.lh, { col: C.hot });
    if (LINK.on) { ctx.setTransform(1, 0, 0, 1, 0, 0); drawLinkOn(ctx); ctx.setTransform(1 / S.s, 0, 0, 1 / S.s, 0, 0); } });
  flash(70); WEB.faceIcon = camLive();
  await pause(1600); await tell('still-watching', 'I’m still watching.', 'I’m still watching.', { y: .14, screen: true });
  await sink(4000);
  /* the page looks back */
  LINK.t = 'If you can see this page, this page can see you.'; LINK.visited = false; LINK.world = false; LINK.pulse = false; LINK.y = camLive() ? (coarse ? .9 : .92) : .6; LINK.on = true; tear(.3, 260);
  bus.on('link', () => { if (!ST.note) note(); });
  await pause(9000);
  if (ST.note && !V.busy) { await say(['I left you something.', 'It’s in your clipboard.', 'For later.'], { y: .14, screen: true }); await sink(9000); }
  if (once('hist')) await say(['Everything I said is in your history.', coarse ? 'Hold the back button.' : 'Hold down Back.'], { y: .14, screen: true });
  while (true) { await pause(60000 + Math.random() * 50000); if (V.busy || document.hidden) continue; const o = nextObs(); if (o) await say(o.l, { y: .14, screen: true }); }
}

/* ================= the visit ================= */
const closedLight = PREV.closedWithLight; if (closedLight) { delete mem.closedWithLight; save(); }
async function main() {
  buildCode();
  /* 0. a page with one link. If you leave it alone, it asks again */
  let clicked = false; bus.on('link', () => { clicked = true; });
  setTimeout(() => { if (!clicked) LINK.pulse = true; }, F(9000));
  await until(() => clicked);
  /* 1. the page breaks. Your hand is a light; the dark is full of where other hands went */
  ST.stage = 'quiet'; tear(.9, 520); flash(90); buzz('glitch'); await pause(260);
  LINK.world = true; LINK.pulse = false; W.on = true; W.R = .04; W.Rt = 1; const t0 = now();
  await until(() => (V.unlocked || now() - t0 > F(14000)) && now() - t0 > F(7500) && (moving(500) || now() - t0 > F(11000)));
  await until(() => CR.done && (!CR.ok || CR.here !== null), F(2500));
  ST.firstT = tNow(); ST.stage = 'talk';
  /* 2. she speaks */
  if (closedLight) { await say(['Last time, you closed me', 'while I was looking at you.']); await gap(3500); }
  await others(); await gap(4000);
  await you(); await gap(4000);
  if (await device1()) await gap(3800);
  await voice(); await gap(4500);
  if (CR.ok) { await tell('hand-stays', 'Your hand stays here.', ['When you go,', 'your hand stays here.', 'The next one will see it.']); setLight(.6); await sink(4200); }
  /* 3–7 */
  await door(); await under();
  await room();
  await face();
  await rewind();
  await stay();
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(main).catch(e => console.error(e));
window.__her = { ST, S, V, CR, W, CODE, CAM, ASK, WEB, LINK };
