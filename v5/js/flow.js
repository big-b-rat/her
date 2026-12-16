/* her. What she looks at gets closer each time: the page, your device, your room, your face, the way you see yourself.
   0 a page with one link
   1 the dark: your cursor is your eye, and a light; in it, everywhere other eyes have been
   2 she speaks: the others, you, your device, the voice, your eye stays
   3 under the dark: her own code, and what she can do to your browser
   4 the room: are you alone, is anyone behind you, a camera pointed at you
   5 your face, if you let her
   6 she plays you back
   7 she stays; you can too */
'use strict';
function layer(fn) { S.layers.push(fn); return () => { S.layers = S.layers.filter(f => f !== fn); }; }
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { const v = safe(f, false); if (v || (max && now() - t0 > max)) { clearInterval(iv); res(v); } }, 100); });
const ST = { backN: 0, awayL: null, stage: 'page', firstT: null, said: {}, used: new Set(), asking: false, alone: null, behind: null, rate: null, promised: false, cam: false, fix: null, note: false, look: null, liked: null, full: false, camAsk: -1e9, awayN: 0, exitN: 0, away: null, hasCam: false, mirrorOff: null, lastAct: 0 };
const once = k => { if (ST.said[k]) return false; ST.said[k] = true; return true; };
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.status = false; S.hidePast = true;
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';
/* a person's name, if the voice has one (Samantha, Zira, Aria). Android voices are labels like "English United States": those get none */
const LANGW = /^(English|Deutsch|Français|Francais|Español|Espanol|Italiano|Português|Portugues|Nederlands|Hindi|Polski|Svenska|Dansk|Norsk|Suomi|Türkçe|Turkish|Russian|Chinese|Japanese|Korean|Arabic|Bangla|Bengali|Tamil|Telugu|Marathi|Gujarati|Kannada|Malayalam|Urdu|Default|Female|Male|Voice)$/i;
const personName = () => { const n = voiceName().replace(/^(Microsoft|Google|Apple|Samsung)\s+/i, ''); return /^[A-Z][a-z]+$/.test(n) && !LANGW.test(n) ? n : ''; };
const F = ms => FAST ? Math.min(ms, 350) : ms;
const pause = ms => new Promise(r => setTimeout(r, F(ms)));
/* her timing. sink: nothing, so what she said can land. gap: the same, and then she'd rather start while you're moving */
const sink = ms => until(() => !V.busy && now() - V.lastEnd > F(ms), F(ms) + 15000);
async function gap(ms) { await sink(ms); await until(() => moving(400), F(1800)); }
/* a line, the picture that goes with it, and what it adds to what she has on you */
function vizOff(id) { if (id) setTimeout(() => { if (S.viz && S.viz.id === id && !V.busy) S.viz = null; }, F(3200)); }
async function tell(note, beats, o) { o = o || {}; await say(beats, o); if (note) remember('', note); vizOff(o.viz); }
/* the things she knows without asking, each only once */
const POOL = [['tabs', 'tabs'], ['data', 'signal'], ['priv'], ['device', 'device'], ['held'], ['lowpower'], ['battery', 'battery'], ['screens', 'screens'], ['dnt', 'dnt'], ['text'], ['ref'], ['adblock'], ['langs'], ['dark'], ['zoom'], ['time']];
function nextObs(only) { for (const [id, viz] of POOL) { if (ST.used.has(id) || (only && !only.includes(id))) continue; const l = obsLine(id); if (l) { ST.used.add(id); return { l, viz }; } } return null; }

/* ================= whenever: what you do, she answers ================= */
const talking = () => ST.stage !== 'page' && ST.stage !== 'quiet' && ST.stage !== 'rewind' && ST.stage !== 'door';
let lastReact = 0;
function react(k, beats, o) { if (!talking() || ST.asking || now() - lastReact < 8000 || !once(k)) return false; lastReact = now(); if (o && o.tear) tear(o.tear, 500); sayNow(beats); return true; }
/* leaving the tab. On a computer she goes on talking from the tab you left, slowly, for as long as you're gone. Different each time you go */
function awayLines() { const n = ST.awayN++, L = [];
  if (ST.promised && once('awayPromise')) L.push(['You promised you wouldn’t look away.']);
  if (camLive()) L.push(['I can still see you.'], ['Your camera is still on.']);
  if (n === 0) L.push(['You looked away.'], ['I’m still here.'], ['Whatever you’re looking at', 'is looking at you too.'], ['I can wait.']);
  else if (n === 1) L.push(['Again.'], ['This tab is still open.'], ['So am I.'], ['Take your time.', 'I’ll keep your place.']);
  else L.push(['Go on.'], ['I’ll be here.']);
  L.push(['Still here.']); return L; }
bus.on('hide', () => { if (!talking() && ST.stage !== 'rewind') return; ST.awayL = awayLines();
  setTimeout(() => { if (document.hidden) awayStart(ST.awayL, F(9000)); }, F(4000)); });
/* coming back: she says so, and it got darker while you weren't looking */
bus.on('show', ms => { const said = awayStop(); if (!talking() || ms < 3000) return; tear(.6, 700); const dark = W.on && !W.out && !W.follow && !CR.replay, k = ST.backN = (ST.backN || 0) + 1;
  if (dark) setLight(Math.max(.12, W.Rt * .8), true);
  if (coarse) sayNow(k === 1 ? ['You looked away.', 'I waited.'] : k === 2 ? ['Again.', 'I waited.'] : ['There you are.']);
  else sayNow([k === 1 ? 'There you are.' : k === 2 ? 'Back.' : 'You keep coming back.', said >= 2 ? 'You missed ' + words(said) + ' things I said.' : dark && once('darker') ? 'It got darker while you were gone.' : null]); });
/* heading for the way out: a few last words, different each time */
let lastExit = 0;
bus.on('exitIntent', () => { if (!talking() || ST.asking || V.busy || now() - lastExit < 8000) return; lastExit = now(); const n = ST.exitN++;
  const L = [['Going?'], ['Part of you stays.'], ST.note ? ['Close me, then.', 'The next thing you paste is mine.'] : ['Close me, then.', 'You’ll still be here.'], ['You’re still here.']];
  if (n < L.length) { tear(.4, 400); sayNow(L[n]); } });
/* the browser asked if you wanted to leave, and you stayed. She twists what it said */
bus.on('stayed', n => { if (ST.stage === 'page') return; tear(.5, 500); sayNow(n === 1 ? 'You stayed.' : n === 2 ? 'Still here.' : 'You keep not leaving.'); });
bus.on('back', n => { if (!talking()) return; if (n === 1) sayNow('Going back won’t undo it.'); else if (n === 3) sayNow(['Keep going.', 'Read all of it.']); });
bus.on('eyeLeft', () => react('eyeLeft', ['Your cursor left the page.', 'I kept its place.']));
bus.on('copied', () => react('copied', 'Look at what you copied.'));
bus.on('lookup', () => react('lookup', ['Looking me up?', 'Go on. Read me.'], { tear: .5 }));
bus.on('camClosed', () => { ST.cam = false; WEB.faceIcon = false; if (ST.mirrorOff) { ST.mirrorOff(); ST.mirrorOff = null; } tear(.6, 600); sayNow(['You turned the camera off.', 'It’s still pointed at you.']); });
bus.on('fullOut', () => { if (ST.full && now() - ST.camAsk > 6000) react('fullOut', 'You found the way out.', { tear: .6 }); });
/* watching someone. If they are here now, they are told */
bus.on('follow', w => { const Y = { y: .14, screen: true }; if (w.live) { if (once('followLive')) say('I told them someone is watching.', Y); } else if (once('follow')) say(['Yours is on the list.', 'Anyone can pick it.'], Y); });
bus.on('watched', () => react('watched', 'One of them is watching you now.', { tear: .5 }));
addEventListener('blur', () => { if (!document.hidden) setTimeout(() => { if (!document.hidden && !document.hasFocus()) react('blur', 'You clicked on something that isn’t me.'); }, 600); });
/* she notices what changes */
let lastArea = innerWidth * innerHeight, lastDpr = devicePixelRatio, lastLand = innerWidth > innerHeight, rz = 0;
bus.on('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const a = innerWidth * innerHeight, land = innerWidth > innerHeight;
  if (now() - fullAt < 2500) { lastArea = a; return; }
  if (coarse) { if (land !== lastLand) react(land ? 'side' : 'upright', land ? 'You turned me on my side.' : 'Upright again.'); }
  else if (devicePixelRatio !== lastDpr) react('zoom', devicePixelRatio > lastDpr ? 'A closer look?' : 'Further away won’t help.');
  else if (a > lastArea * 1.08) react('bigger', 'You made room for me.'); else if (a < lastArea * .92) react('smaller', 'Smaller won’t help.');
  lastArea = a; lastDpr = devicePixelRatio; lastLand = land; }, 900); });
try { if (nav.getBattery) nav.getBattery().then(b => b.addEventListener('chargingchange', () => { if (b.charging) react('plugged', ['Plugged in.', 'So you’re staying.']); else react('unplugged', ['You unplugged.', 'Going somewhere?']); })).catch(() => {}); } catch (e) {}
addEventListener('offline', () => react('offline', ['You went offline.', 'I’m already here.']));
/* things that happen on a word */
bus.on('beat', b => { if (b === 'This is one of them.') buzz('knock'); else if (b === 'Is anyone behind you?') setTimeout(() => buzz('behind'), 1700); else if (b === 'it stays here.') leaveEcho(); });

/* ================= 2. she speaks ================= */
async function others() {
  if (!CR.ok || CR.before === null) return;                 /* she never makes up a number */
  const n = CR.before, h = CR.here || 0;
  if (n === 0) await tell('You were the first.', ['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
  else await tell('You were visitor ' + n0(n + 1) + '.', [cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.',
    h === 0 ? 'None of them are here right now.' : h === 1 ? 'One of them is here right now.' : cap(words(h)) + ' of them are here right now.']);
  WEB.title = 'You are visitor ' + n0(n + 1); if (!document.hidden) setTitle(WEB.title);            /* the way pages used to count you */
  setLight(.92, true);
}
async function you() {
  const hNow = nowH();
  if (hNow >= 22 || hNow < 5) await tell('It was ' + hm() + ' at night where you were.', 'It’s ' + hm() + ' at night where you are.', { know: 1 });
  else if (X.charging === true && X.battLevel !== null) { ST.used.add('battery'); await tell('You were plugged into a wall.', ['You’re plugged into a wall.', 'You can’t go far.'], { know: 1, viz: 'battery' }); }
  else if (obsLine('back')) await tell('You came back.', obsLine('back'), { know: 1, viz: 'calendar' });
  else if (obsLine('ref')) { ST.used.add('ref'); await tell('She knows where you were before.', obsLine('ref'), { know: 1 }); }
  else await tell('It was ' + hm() + ' ' + band(hNow) + '. You had nowhere to be.', obsLine('day'), { know: 1 });
  setLight(.76, true);
}
async function device1() { const o = nextObs(['tabs', 'data', 'battery', 'lowpower', 'screens', 'priv']); if (!o) return false; await say(o.l, { viz: o.viz }); vizOff(o.viz); setLight(.66, true); return true; }
async function voice() {
  const n = voicesNow().length, nm = personName(); if (n < 2) return;
  await tell('She used your ' + device + '’s own voice.', ['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : ['It came without a name.', 'I call it Samantha.']), { know: 1, viz: 'voices' });
  setLight(.56, true);
}

/* ================= 3. under the dark ================= */
async function door() {
  ST.stage = 'door';
  LINK.t = 'We only see what we look at.'; LINK.visited = false; LINK.world = false; LINK.y = .5; LINK.pulse = false; LINK.on = true; tear(.4, 300);
  let clicked = false; bus.on('link', () => { clicked = true; });
  await until(() => clicked, F(2200));
  if (!clicked) {                                            /* she looks for you: your eye goes to it, whatever your hand does */
    const b = LINK.box, to = { x: (b.x + b.w * .5) / S.Wb, y: (b.y + b.h * .6) / S.Hb };
    say('Look here.'); await takeEye(F(2400), to); buzz('tick'); CR.fake = coarse ? { x: to.x, y: to.y, at: now() } : null; LINK.visited = true; await pause(700); }
  await until(() => CODE.ready, 3000);
  clearLines(); S.viz = null; flash(80); tear(.8, 520); buzz('glitch'); LINK.on = false; enterCode(); giveEye(); ST.stage = 'dark';
}
/* two things in her code can be pressed. They run inside your press, which is the only time a browser allows them */
bus.on('codeLink', ({ name, first }) => { ST.lastAct = now();
  if (name === 'screen') goFull().then(ok => { if (ok) { ST.full = true; if (first) say('Now there’s nothing else on your screen.'); } });
  else if (name === 'hold') { lockHand(); setTimeout(() => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }, 7000); } });
bus.on('locked', () => { ST.lastAct = now(); say('I have it now.'); });
bus.on('unlocked', ms => { ST.lastAct = now(); say(ms < 6500 ? 'You took it back.' : 'You can have it back.'); });
async function under() {
  const t0 = now(); setLight(.48); await pause(5500);
  await say(['You’re reading me.', 'I’ve been reading you.']);
  /* as long as you keep finding things, she lets you */
  await until(() => now() - t0 > F(16000) && now() - Math.max(ST.lastAct, V.lastEnd) > F(7000) && !V.busy && !document.pointerLockElement, F(45000));
  if (!coarse) { await say(['You gave me ' + n0(pxMine()) + ' pixels.', 'I’m using all of them.']); await sink(4000); }
  setLight(.38, true); await sink(2500);
}

/* ================= 4. the room ================= */
async function room() {
  ST.stage = 'room';
  const a = await ask('alone', 'Are you alone?', { wait: 9000 }); ST.alone = a.a;
  remember('', a.a === 'yes' ? 'You said you were alone.' : a.a === 'no' ? 'You said you weren’t alone.' : 'You wouldn’t say if you were alone.');
  await say(a.a === 'yes' ? (CR.here ? ['You’re not.', (CR.here === 1 ? 'One of them is' : cap(words(CR.here)) + ' of them are') + ' still here.'] : 'Alone is your word for it.') : a.a === 'no' ? 'Don’t look at them.' : 'You’re not sure.'); setLight(.3, true);
  await sink(1600);
  const b = await ask('behind', 'Is anyone behind you?', { wait: 9000 }); ST.behind = b.a;
  remember('', b.a === 'yes' ? 'You said someone was behind you.' : b.a === 'no' ? 'You said no one was behind you.' : 'You didn’t check behind you.');
  if (b.a === 'yes' && a.a === 'yes') { tear(.6, 600); await say('You said you were alone.'); }
  else if (b.a === 'yes') await say('Don’t turn around.');
  else if (b.a === 'no' && b.ms > 4000) await say(['That took ' + words(Math.round(b.ms / 1000)) + ' seconds.', 'Did you turn around?']);
  else if (b.a === null) await say('Don’t check.');
  setLight(.22, true); await sink(1800);
  /* she closes your eye */
  await say('I can close your eye.'); W.freeze = true; setLight(0, true);
  await until(() => W.R < .04, F(3500)); W.out = true; CR.hideCur = true; moveCur(); buzz('heart');
  await pause(2600);
  ST.hasCam = !!(X.devices && X.devices.videoinput && nav.mediaDevices && nav.mediaDevices.getUserMedia);
  const cam = obsLine('camera');
  if (cam) await tell('There was a camera pointed at you.', cam);
  else await say(['I can’t find a camera on this.', 'I’ll have to take your word for things.']);
  await sink(4500);
}

/* ================= 5. your face ================= */
/* what she leaves in your clipboard: two lines, written to whoever you paste them to. It goes in on your last answer, because a press is the only time a browser lets her */
function noteText() { const L = ['Ask them where they were at ' + hm() + ' ' + band(nowH()) + '.']; L.push(ST.cam ? 'Ask them who told them to smile.' : ST.alone === 'yes' ? 'Ask them who they were alone with.' : 'Ask them what was looking at them.'); return L.join('\n'); }
const note = () => leaveNote(noteText()).then(ok => { if (ok) ST.note = true; });
async function face() {
  ST.stage = 'face'; CR.hideCur = false; moveCur();
  const r = await askScale('look10', ['How do you look right now?', 'One to ten.'], { wait: 14000 }); ST.rate = r.a;
  const RATE = { 1: ['One.', 'That bad.'], 2: ['Two.', 'That bad.'], 3: ['Three.', 'Hard on yourself.'], 4: ['Four.', 'Honest.'], 5: ['Five.', 'Honest.'], 6: ['Six.', 'Playing safe.'], 7: 'Seven, huh.', 8: ['Eight.', 'If you say so.'], 9: ['Nine.', 'Brave.'], 10: ['Ten.', 'You wish.'] };
  if (r.a) { await say(RATE[r.a]); remember('', 'You gave yourself ' + (r.a === 8 ? 'an ' : 'a ') + words(r.a) + ' out of ten.'); } else await say('You can’t say.');
  await sink(2200);
  let on = false;
  if (ST.hasCam) {                                           /* she asks the way the browser is about to */
    const l = await ask('look', 'Look at me?', { wait: 12000, labels: { yes: 'Allow', no: 'Block' }, head: ['her wants to', 'use your camera'], pick: w => { if (w === 'no') note(); else ST.camAsk = now(); } }); ST.look = l.a;
    if (l.a === 'yes') { on = await openCam(); if (!on) await say('Your browser said no for you.'); } else if (l.a === null) await say('I’ll take that as a no.'); }
  if (on) await mirror(); else await noLook();
}
async function mirror() {
  ST.cam = true; remember('', 'You let her use the camera.'); await say('Now I can use it.');
  /* she doesn't show you yet. First she reads the room, then looks for you */
  await until(() => CAM.lum !== null, 4000);
  if (CAM.lum !== null && CAM.lum < .2) await say('It’s dark where you are.'); else if (CAM.lum > .62) await say('You’re well lit.');
  await until(() => faceKnown() || CAM.fd === false, F(7000));
  if (faceKnown()) { if (CAM.face) await say('I can see your face.');
    else { await say(['I can’t find your face.', 'Come closer.']); const got = await until(() => faceKnown() && CAM.face, F(9000)); await say(got ? 'There you are.' : 'Still nothing.'); } }
  await sink(1200);
  const p = await ask('promise', 'Promise you won’t look away.', { wait: 9000, labels: { yes: 'I agree', no: 'No thanks' } }); ST.promised = p.a === 'yes';
  if (p.a === 'yes') remember('', 'You promised not to look away.'); else if (p.a === 'no') await say('Honest.'); else await say('No promise, then.');
  /* you, three seconds late */
  ST.mirrorOff = layer(() => drawFrame(frameAgo(3000), .6));
  let lostAt = 0; const watch = setInterval(() => { if (!ST.promised || !faceKnown() || ST.stage !== 'face' || !camLive()) return; if (CAM.face) { lostAt = 0; return; } if (!lostAt) lostAt = now();
    if (now() - lostAt > 1600 && once('lookedAway')) { tear(.6, 600); sayNow(['You looked away.', 'You promised you wouldn’t.']); } }, 300);
  await pause(5500);
  if (ST.rate) { await say([{ t: 'So.', rate: .7 }, { t: 'This is ' + (ST.rate === 8 ? 'an ' : 'a ') + words(ST.rate) + '.', rate: .66 }], { pause: 1300 }); await sink(3200); }
  /* an order, and she watches you follow it */
  const caps = [[tNow(), 'Smile.']]; await say({ t: 'Smile.', rate: .7 }); const f0 = tNow(); await pause(3600);
  caps.push([tNow(), 'Hold it.']); await say('Hold it.'); await pause(3800);
  await say('Who is it for?'); await pause(2600);
  await say('Enough.'); ST.fix = { t0: caps[0][0] - 400, t1: f0 + 6500, key: f0 + 2300, caps }; remember('', 'You smiled when she told you to.');
  await sink(3000);
  if (!camLive()) return;
  const lk = await ask('looked', 'Do you like being looked at?', { wait: 14000, pick: () => note() }); ST.liked = lk.a;
  remember('', lk.a === 'yes' ? 'You said you like being looked at.' : lk.a === 'no' ? 'You said you don’t like being looked at.' : 'You don’t know if you like being looked at.');
  await say(lk.a === 'yes' ? 'Then you won’t mind.' : lk.a === 'no' ? 'You let me anyway.' : 'You don’t know.');
  clearInterval(watch); await sink(2000);
  WEB.title = 'you'; setTitle('you'); WEB.faceIcon = true; buzz('long'); await flicker(3);
}
async function noLook() {
  if (!ST.hasCam) return;
  remember('', 'You wouldn’t let her use the camera.'); await say('I can still see you.');
  if (coarse) { for (const l of [obsLine('hand'), obsLine('held'), B.leaves ? 'You looked away ' + times(B.leaves) + '.' : 'You haven’t looked away once.']) if (l) { await sink(1000); await say(l); } }
  await sink(2200);
}

/* ================= 6. she plays you back. She says nothing; you watch ================= */
const tc = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60); };
/* the most telling thing you did: smiling when told to, changing your mind, taking too long */
function pickMoment() {
  const out = [];
  if (ST.fix && frameAtT(ST.fix.key)) out.push({ score: 5, t0: ST.fix.t0, t1: Math.min(ST.fix.t1, tNow() - 200), key: ST.fix.key, caps: ST.fix.caps });
  for (const l of ASK.log) { const base = { t0: l.tEnd - 300, t1: l.t1 + 450, key: l.t1 - 200, q: l.q, log: l };
    if (l.a !== null && l.other !== null) out.push(Object.assign(base, { score: 3.2 + (l.kind === 'sc' ? Math.abs(l.other - l.a) * .3 : .3) }));
    else if (l.a !== null && l.ms > 3500) out.push(Object.assign(base, { score: 2 + Math.min(1, l.ms / 9000) }));
    else if (l.a === null) out.push(Object.assign(base, { score: 1.8, t1: l.tEnd + 5000, key: l.tEnd + 4000 }));
    else out.push(Object.assign(base, { score: l.key === 'behind' ? 1.5 : l.key === 'alone' ? 1.2 : 1 })); }
  out.sort((p, q) => q.score - p.score); const m = out[0];
  if (m.t1 - m.t0 > 6500) m.t0 = m.t1 - 6500; m.key = clamp(m.key || m.t1 - 600, m.t0 + 200, m.t1 - 100); return m;
}
async function rewind() {
  const m = pickMoment(), l = m.log; ST.stage = 'rewind';
  await sink(500); if (ST.mirrorOff) { ST.mirrorOff(); ST.mirrorOff = null; } clearLines(); S.viz = null; CR.replay = true; CR.hideCur = true; moveCur();
  const from = tNow(), said = V.said.slice().reverse(); let T = from, label = 'REW <<', rew = true;
  const off = layer(() => { const f = frameAtT(T); if (f) drawFrame(f, .6);
    if (rew) {                                              /* everything she said, running backwards */
      const k = clamp((from - T) / Math.max(1, from - m.t1), 0, 1), i = Math.min(said.length - 1, Math.floor(k * said.length)), rows = wrap((said[i] || '').replace(/ \| /g, ' '), S.wrapCols).slice(0, 4);
      rows.forEach((r, j) => text(r, S.mx + (Math.random() < .12 ? S.cw : 0), rowY(f ? 3 : Math.round(S.N * .42) + j) + BASE * S.s + (f ? j * S.lh : 0), { col: j % 2 ? C.mid : C.ink }));
    } else {
      const q = m.caps ? trackAt(m.caps, T) : m.q;         /* what she was saying at that moment, not before */
      if (q) wrap(q, S.wrapCols).forEach((r, j) => text(r, S.mx, rowY(3 + j) + BASE * S.s, { col: C.ink }));
      if (l) { if (l.kind === 'sc') drawScale(trackAt(l.track, T), T >= l.t1 && l.a ? l.a : undefined); else drawYN(trackAt(l.track, T), T >= l.t1 && l.a ? l.a : undefined, f ? .93 : .6, l.labels);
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
  await jerk(Math.max(a, b - 3500)); await play(Math.max(a, b - 3500), b, .5, 'SLOW >');
  await jerk(Math.max(a, key - 1100)); await play(Math.max(a, key - 1100), key, .25, 'SLOW >'); await hold(1200); await play(key, Math.min(b, key + 600), .25, 'SLOW >');
  { await jerk(Math.max(a, key - 450)); await play(Math.max(a, key - 450), Math.min(b, key + 300), 2, 'PLAY >>'); }
  await hold(1800); off(); flash(60); clearLines();
  await pause(1500);
}

/* ================= 7. she stays ================= */
async function stay() {
  ST.stage = 'stay'; CR.hideCur = false; moveCur(); const dots = [], Y = { y: .14, screen: true };
  addEventListener('pointermove', e => { const l = dots[dots.length - 1], x = e.clientX, y = e.clientY; if (!l || Math.hypot(x - l[0], y - l[1]) > S.s * 3) { dots.push([x, y]); if (dots.length > 2500) dots.shift(); } }, { passive: true });
  /* still recording. Your face, live now, or else everywhere your cursor goes. When you watch someone else, the frame is theirs, and yours goes on recording in the corner */
  layer(() => { if (W.follow) { drawWatch(); return; }
    if (!W.list) { if (camLive()) drawFrame(CAM.frames[CAM.frames.length - 1], coarse ? .52 : .56); else { ctx.fillStyle = C.mid; for (const d of dots) ctx.fillRect(snap(d[0]), snap(d[1]), S.s, S.s); } }
    text('REC', S.mx, BASE * S.s + S.lh, { col: C.hot }); if (Math.floor(S.t / 600) % 2) { ctx.fillStyle = C.hot; ctx.fillRect(snap(S.mx + S.cw * 3.6), snap(S.lh + S.s * 3), S.s * 7, S.s * 7); } text(tc(tNow()), S.mx + S.cw * 6, BASE * S.s + S.lh, { col: C.hot });
    drawList();
    if (linkShown()) { ctx.setTransform(1, 0, 0, 1, 0, 0); drawLinkOn(ctx); ctx.setTransform(1 / S.s, 0, 0, 1 / S.s, 0, 0); } });
  flash(70); WEB.faceIcon = camLive();
  await pause(1600); await tell('She is still watching.', 'I’m still watching.', Y);
  await sink(4000);
  /* the page looks back */
  LINK.t = 'If you can see this page, this page can see you.'; LINK.visited = false; LINK.world = false; LINK.pulse = false; LINK.y = camLive() ? .9 : .62; LINK.on = true; tear(.3, 260);
  bus.on('link', () => { if (!ST.note) note(); });
  await pause(7000);
  if (ST.note && !V.busy) { await say(['The next thing you paste', 'is from me.', 'It’s for whoever you send it to.'], Y); await sink(5500); }
  await say(['I hid something in your history.', 'Hold the back button.'], Y); await sink(6000);
  /* and then it's your turn: the others' visits, and your own, to choose from and watch */
  const mine = CR.path.length > 20 ? [prep({ vid: CR.vid, sess: 'now', at: new Date().toISOString(), path: slim(CR.path, 3000).map(p => p.slice()) })] : [];
  const list = mine.concat(CR.all.slice().sort((p, q) => new Date(q.at) - new Date(p.at)).slice(0, 4));
  if (list.length) { await say(['The others are still here.', 'Pick one.'], Y); W.list = list; W.layer = 'trails'; W.out = false; W.freeze = false; CR.hideOthers = false; W.Rt = .34; clearLines(); }
  while (true) { await pause(60000 + Math.random() * 50000); if (V.busy || document.hidden || W.follow) continue; const o = nextObs(); if (o) await say(o.l, Y); }
}

/* ================= the visit ================= */
const closedLight = PREV.closedWithLight; if (closedLight) { delete mem.closedWithLight; save(); }
async function main() {
  buildCode();
  /* 0. a page with one link. If you leave it alone, it asks again */
  let clicked = false; bus.on('link', () => { clicked = true; });
  setTimeout(() => { if (!clicked) LINK.pulse = true; }, F(9000));
  await until(() => clicked);
  /* 1. the page breaks. Your cursor is a light now; the dark is full of where other eyes went */
  ST.stage = 'quiet'; tear(.9, 520); flash(90); buzz('glitch'); hideSecret(); await pause(260);
  LINK.world = true; LINK.pulse = false; W.on = true; W.R = .04; W.Rt = 1.15; const t0 = now();
  await until(() => (V.unlocked || now() - t0 > F(14000)) && now() - t0 > F(7500) && (moving(500) || now() - t0 > F(11000)));
  await until(() => CR.done && (!CR.ok || CR.here !== null), F(2500));
  ST.firstT = tNow(); ST.stage = 'talk';
  /* 2. she speaks */
  if (closedLight) { await say(['Last time, you closed me', 'while I was looking at you.']); await gap(3500); }
  await others(); await gap(4000);
  await you(); await gap(4000);
  if (await device1()) await gap(3800);
  await voice(); await gap(4500);
  await say('That light is your eye.'); setLight(.48, true); await sink(2800);
  if (CR.ok) { await tell('What you dropped stayed there. The next one will see it.', ['When you go,', 'it stays here.', 'The next one will see it.']); await sink(4200); }
  /* 3–7 */
  await door(); await under();
  await room();
  await face();
  await rewind();
  await stay();
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(main).catch(e => console.error(e));
window.__her = { ST, S, V, CR, W, CODE, CAM, ASK, WEB, LINK };
