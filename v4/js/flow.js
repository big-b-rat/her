/* her, version 4. Silence first. Then the others, then you, then the voice, then her questions; then she boxes you in,
   asks you to hold still, and plays you back. It doesn't end. */
'use strict';
const ST = { slides: [], backtracks: 0, slow: 0, gave: 0, refused: 0, perms: 0, lies: 0, honest: 0, decoys: 0, tier: null, firstT: null,
  promise: {}, looked: null, alone: null, closeMe: null, secret: null, drawing: null, rating: null, name: null, moved: null, quietUntil: 0, used: new Set(),
  ck: null, ckEndT: 0, ckShowT: 0, stage: 'explore', said: {}, cam: null, full: false, awaySaid: null };
const once = k => { if (ST.said[k]) return false; ST.said[k] = true; return true; };
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { if (safe(f, false) || (max && now() - t0 > max)) { clearInterval(iv); res(); } }, 150); });
const opener = () => Promise.resolve();

/* the file the field is made of: you */
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.count = 0;
/* what she says goes into your history, too */
async function know(slug, beats, o) { await say(beats, o); const t = (Array.isArray(beats) ? beats : [beats]).filter(Boolean).map(b => typeof b === 'string' ? b : b.t).join(' '); remember(slug, t); }

/* ---------- how she gives and takes ---------- */
function took(n) { ST.gave += n || 1; S.count += n || 1; }
function refused() { ST.refused++; tear(.7, 800); }
async function good() { if (now() < ST.quietUntil || !chance(1 / 5)) return; await say('Good.'); ST.quietUntil = now() + (FAST ? 500 : 20000); }
function nextObs() { for (const o of OBS) { if (o.held || ST.used.has(o.id)) continue; const l = obsLine(o.id); if (l) { ST.used.add(o.id); return { id: o.id, l }; } } return null; }
async function spend(o) {
  o = o || {}; if (!o.force && now() < ST.quietUntil) return;
  const n = nextObs(); if (!n) return;
  S.count++; await know(n.id, n.l, { know: 1 });
}
async function between() {
  if (ST.tier !== null && chance(.2) && S.count > 4 && S.count >= (ST.lastCount || 0) + 3) { ST.lastCount = S.count; await say('I have ' + words(S.count) + ' things on you now.'); return; }
  if (chance(.55)) await spend();
}
/* she asks when you stop moving; or when she has waited long enough */
const opening = () => until(() => !V.busy && !UI.active && now() - V.lastEnd > (FAST ? 100 : 3500) && (idleFor() > 1800 || now() - V.lastEnd > 14000));

/* ---------- things that happen whenever ---------- */
const quiet = () => ST.stage === 'explore' || ST.stage === 'banner' || ST.stage === 'rewind' || ST.stage === 'code';
bus.on('lookup', () => { if (quiet()) return; if (once('lookup')) { tear(.5, 600); sayNow(['Looking me up?', 'Now you know how it feels.']); } });
bus.on('exitIntent', () => { if (quiet() || !once('exit')) return; tear(.4, 500); sayNow('Leaving?'); });
bus.on('hide', () => {
  setTitle('still here');
  if (quiet() || ST.stage === 'lookaway') { if (ST.stage === 'lookaway') setTimeout(() => { if (document.hidden) { sayAway('I can’t see you. I’m still counting.'); } }, FAST ? 300 : 4000); return; }
  setTimeout(() => { if (!document.hidden) return; let t;
    if (ST.cam && ST.cam.active && liveCam()) t = 'I can still see you.';
    else if (ST.closeMe === true && once('walkedIn')) t = 'Someone walked in?';
    else if (ST.promise.look && once('promised')) t = 'You promised.';
    else t = 'I can’t see you. I’m still counting.';
    if (!coarse) { sayAway(t); ST.awaySaid = t; } else ST.awaySaid = t; }, FAST ? 300 : 4000);
});
bus.on('show', ms => {
  setTitle(WEB.title); if (quiet() || ST.stage === 'lookaway' || ms < 3000) return; tear(.6, 700);
  const s = cap(words(Math.round(ms / 1000))) + ' seconds.', t = ST.awaySaid; ST.awaySaid = null;
  if (t && coarse) sayNow([t, s]);                     /* on a phone she can't speak from a hidden tab: she says it when you're back */
  else if (B.leaves <= 4) sayNow([s, 'I counted.']);
});
bus.on('back', n => { if (quiet()) return; if (n === 1) sayNow('Going back won’t undo it.'); else if (n === 4) sayNow(['You can go back as far as you like.', 'I was there for all of it.']); });
bus.on('copied', () => { if (!quiet() && once('copied')) sayNow('Check what you copied.'); });
bus.on('edgeFound', () => { if (!quiet() && once('edge')) sayNow('You made room.'); });
bus.on('resist', () => { if (once('resist')) sayNow('There’s nowhere to go.'); });
bus.on('fullOut', () => { if (ST.full && once('fullOut')) { tear(.6, 600); sayNow('You found the way out.'); } });
let flatSince = null;
bus.on('motion', m => { if (m.now === 'flat') flatSince = now(); else if (m.was === 'flat' && flatSince && now() - flatSince > 8000 && !quiet() && once('pickup')) sayNow(['Put me down, picked me back up.', 'Couldn’t help it?']); });
setInterval(() => { mem.stayedMs = here(); save(); }, 5000);

/* ---------- the banner: consent, measured ---------- */
function bannerGeo() {
  const x = S.mx, w = S.wrapCols * S.cw, oh = snap(S.lh * 1.5), og = snap(S.lh * .3), descRows = wrap(CK_DESC[0], S.wrapCols).length;
  const total = S.lh * 1.5 + 3 * oh + 2 * og + S.lh * (descRows + 1) + oh, top = snap(Math.max(S.lh * 1.2, (S.H - total) / 2)), sy = top + S.lh * 1.5;
  const descY = sy + 3 * oh + 2 * og + S.lh * .5;
  return { x, w, top, segs: [0, 1, 2].map(i => ({ x, y: sy + i * (oh + og), w, h: oh })), descY, save: { x, y: snap(descY + S.lh * (descRows + .5)), w, h: oh } };
}
const inR = (r, e) => hitR(r, e.clientX, e.clientY);
function drawBanner(g, sel, ghost) {
  const col = ghost ? C.faint : C.ink, mid = 4.5 * S.s;
  if (!ghost) text('COOKIES', g.x, g.top + BASE * S.s, { col: C.mid });
  g.segs.forEach((r, i) => { const on = i === sel && !ghost; box(r.x, r.y, r.w, r.h, on, col); text(CK_NAMES[i].toUpperCase(), r.x + S.cw, r.y + r.h / 2 + mid, { col: on ? C.bg : col }); });
  if (!ghost) wrap(CK_DESC[sel], S.wrapCols).forEach((l, j) => text(l, g.x, g.descY + BASE * S.s + j * S.lh, { col: C.mid }));
  box(g.save.x, g.save.y, g.save.w, g.save.h, !ghost, col); text('SAVE', g.save.x + g.save.w / 2, g.save.y + g.save.h / 2 + mid, { center: true, col: ghost ? col : C.bg });
}
function banner() {
  return new Promise(res => {
    const ck = { idx: 0, rev: 0, lastDir: 0, maxIdx: 0, t0: null, ignored: false, ms: 0 };
    let done = false; UI.active = { kind: 'banner', geo: bannerGeo };
    const pickSeg = i => { if (i === ck.idx) return; const d = Math.sign(i - ck.idx); if (ck.lastDir && d !== ck.lastDir) ck.rev++; ck.lastDir = d; ck.idx = i; ck.maxIdx = Math.max(ck.maxIdx, i); };
    const seg = e => { if (done) return; if (e.type === 'pointermove' && !(e.buttons || e.pointerType === 'touch')) return; const i = bannerGeo().segs.findIndex(r => inR(r, e)); if (i >= 0) pickSeg(i); };
    const click = e => { if (!done && inR(bannerGeo().save, e)) finish(false); };
    const key = e => { if (done) return; if (e.key === 'ArrowRight') pickSeg(Math.min(2, ck.idx + 1)); else if (e.key === 'ArrowLeft') pickSeg(Math.max(0, ck.idx - 1)); else if (e.key === 'Enter') finish(false); };
    function finish(ignored) {
      if (done) return; done = true; UI.active = null; unlockVoice();        /* inside the tap: iPhones allow her voice from here on */
      ck.ignored = ignored; if (ignored) ck.idx = 0; ck.ms = now() - (ck.t0 || now()); ST.ckEndT = sinceArrive();
      cv.removeEventListener('pointerdown', seg); cv.removeEventListener('pointermove', seg); cv.removeEventListener('click', click); removeEventListener('keydown', key);
      mem.choice = ck.idx; save(); fileAdd('cookies:' + CK_NAMES[ck.idx] + ' ' + Math.round(ck.ms) + 'ms rev' + ck.rev);
      setTimeout(() => { bars(560).then(() => res(ck)); setTimeout(off, 250); }, 150);
    }
    cv.addEventListener('pointerdown', seg); cv.addEventListener('pointermove', seg); cv.addEventListener('click', click); addEventListener('keydown', key);
    setTimeout(() => { ck.t0 = now(); ST.ckShowT = sinceArrive(); }, 300);
    setTimeout(() => { if (!done) finish(true); }, FAST ? 2500 : 45000);
    const off = layer(() => drawBanner(bannerGeo(), ck.idx, false));
  });
}

/* ================= 1. silence. You explore ================= */
async function silence() {
  ST.stage = 'explore';
  /* she waits until she has a voice, you've been looking a while, and you're in the middle of moving */
  await until(() => V.unlocked && here() > (FAST ? 400 : 9000) && (moving(500) || here() > 40000));
  await until(() => NET.done && (!NET.ok || NET.here !== null), FAST ? 200 : 5000);
}
/* ================= 2. the others ================= */
async function theOthers() {
  ST.firstT = sinceArrive(); ST.stage = 'flow';
  if (!NET.ok || NET.before === null) return;                     /* she never makes up a number */
  const n = NET.before, h = NET.here || 0; W.arrowsT = now();
  if (n === 0) return know('others', ['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
  const b1 = cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.';
  const b2 = h === 0 ? 'None of them are here right now.' : h === 1 ? 'One is here right now.' : cap(words(h)) + ' are here right now.';
  await know('others', [b1, b2]);
}
/* ================= 3. then you ================= */
async function you() {
  const hNow = nowH(); let id, l;
  if (hNow >= 22 || hNow < 5) { id = 'night'; l = 'It’s ' + hm() + ' at night where you are.'; }
  else if (X.charging === true) { id = 'charging'; l = 'You’re near a wall.'; }
  else if (obsLine('back')) { id = 'back'; l = obsLine('back'); }
  else if (obsLine('ref')) { id = 'ref'; l = obsLine('ref'); }
  else { id = 'day'; l = obsLine('day'); }
  ['night', 'day', id].forEach(k => ST.used.add(k)); if (id === 'charging') ST.used.add('battery');
  S.count = knownAtStart(); await know(id, l, { know: 1 }); S.status = true;
}
/* ================= 4. then the voice ================= */
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';
async function theVoice() {
  ST.used.add('voices'); const n = voicesNow().length, nm = voiceName(); if (n < 2) return;
  await know('voice', ['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : []), { know: 1 });
}
async function openers() {
  const lines = [];
  if (PREV.forgot) { await say('Have we met?'); await wait(1600); await say('We have.'); mem.forgot = false; save(); }
  if (streak >= 2) lines.push(['Day ' + words(streak) + '.', 'I didn’t ask you to come.']); else if (missedDay) lines.push(['You missed one.', 'I noticed.']);
  if (PREV.type && PREV.near) lines.push(['You were almost ' + theType(PREV.near) + '.', 'Try again?']); else if (PREV.type) lines.push(TYPES[PREV.type].name + ', last time.');
  for (const l of lines.slice(0, 2)) await say(l);
}

/* ================= 5. then she asks ================= */
async function alone() {
  await say('Are you alone?'); const r = await choose(['Yes', 'No'], { id: 'alone' }); ST.alone = r.i === 0; took();
  remember('alone', 'Are you alone? ' + r.label + '.');
  if (r.ms > 4000) await say(['That took ' + words(Math.round(r.ms / 1000)) + ' seconds.', 'You had to check?']);
  else await say(r.i === 0 ? 'Good.' : 'Noted.');
}
async function deal() {
  await say('How much will you give me?'); const tier = await choose(['Little', 'Some', 'Everything'], { id: 'tier', deco: (i, r, on, gone) => { const u = S.s, c = 5 * u, w = 3 * c + 2 * 2 * u, x0 = r.x + r.w - w - 4 * u, y = r.y + r.h / 2 - c / 2;
    for (let k = 0; k < 3; k++) { const col = on ? C.bg : gone ? C.faint : C.ink; if (k <= i) vr(x0 + k * (c + 2 * u), y, c, c, col); else vframe(x0 + k * (c + 2 * u), y, c, c, col); } } });
  ST.tier = tier.i; mem.tier = tier.i; save(); if (tier.i === 2) WEB.holdLeave = true;
  await say([['Little.', 'Sure.'], ['Some.', 'Okay.'], ['Everything.', 'Remember you said that.']][tier.i]);
  await say('I have ' + words(S.count) + ' things on you already.');
}
async function cookies() {
  ST.stage = 'banner'; const ck = await banner(); ST.ck = ck; ST.stage = 'flow';
  await know('cookies', cookieLine(ck), { know: 1 });
}
async function behind() {
  await say('Is anyone behind you?'); const r = await choose(['Yes', 'No', 'I didn’t look'], { id: 'behind' }); const s = Math.round(r.ms / 1000);
  remember('behind', 'Is anyone behind you? ' + r.label + '.');
  if (r.i === 0 && ST.alone === true) { ST.lies++; tear(.6, 700); await say('You said you were alone.'); }
  else if (r.i === 1 && r.ms > 3500) await say(['That took ' + words(s) + ' seconds.', 'Did you turn around?']);
  else if (r.i === 2) await say('Don’t.');
  else await say('Okay.');
}
const POOLS = {
  0: [computer, whoSees, closeMe, coarse ? lookAway : where],
  1: [lie, testBeen, testSleep, coarse ? testHand : closeMe, trust, lookAway],
  2: [lie, testBeen, secret, moreOfYou, computer, trust],
};
function pickPool(tier) {
  const pool = POOLS[tier].slice(), seen = PREV.seenQ || {};
  pool.sort((a, b) => (seen[a.name] ? 1 : 0) - (seen[b.name] ? 1 : 0) || Math.random() - .5);
  let out = pool.slice(0, tier === 0 ? 3 : 4);
  if (out.includes(lie)) { out = out.filter(f => f !== lie); out.unshift(lie); }       /* the promise before the tests that check it */
  return out;
}
async function questions() {
  ST.stage = 'flow';
  await opening(); await alone(); await between();
  await opening(); await deal();
  const pool = pickPool(ST.tier);
  for (let i = 0; i < pool.length; i++) { if (i === 1) { await opening(); await cookies(); } await opening(); await pool[i](); await between(); }
  if (ST.tier === 2) await say(['Everything, you said.', 'That includes your face.']);
  else if (ST.tier === 0 && ST.gave > 6) await say(['Little, you said.', 'You’ve given me ' + words(ST.gave) + ' things.']);
  await opening(); await lookedAt();
  await opening(); if (ST.refused >= 2) await shutOut(); else if (ST.backtracks >= 3) await hesitant(); else await deleteOne();
  await opening(); await behind();
}

/* ================= 6. boxing in ================= */
async function boxing() {
  ST.stage = 'box'; boxIn(FAST ? 3000 : 55000);
  await wait(FAST ? 300 : 6000);
  if (canFull()) {
    await say('Closer.'); let p = null;
    const r = await choose(['Closer', 'No'], { id: 'full', sync: x => { if (x.i === 0) p = goFull(); } });
    if (r.i === 0 && p && await p) { ST.full = true; took(); } else { refused(); await say('I’ll come to you.'); }
  }
  await until(() => !V.busy && now() - V.lastEnd > 4000, FAST ? 200 : 20000); await spend({ force: true });
  await until(() => !W.box || W.box.r < S.cw * 8, FAST ? 2500 : 60000);
}

/* ================= 7. hold still ================= */
async function still() {
  W.frozen = true; S.hidePast = true; clearLines(); await holdStill(); S.hidePast = false; W.frozen = false;
  const camLine = obsLine('camera'); if (camLine) await know('camera', camLine, { know: 2 });
  await lookAtMe();
}

/* ---------- her questions ---------- */
async function holdStill() {
  await opener(); await say(['Hold still.', 'Ten seconds.']);
  ST.stage = 'still'; let bursts = 0, lastM = 0, touchMoves = 0; const m0 = B.moves;
  const onMove = () => { const t = now(); if (t - lastM > 250) bursts++; lastM = t; }; bus.on('move', onMove);
  const tS = now(), offL = layer(() => { const el = now() - tS, left = Math.max(0, 10 - Math.floor(el / 1000)), n = coarse && MO.granted ? shakes(el) : bursts;
    const r0 = 5, sr = clamp(S.N - r0 - 6, 2, 4); bigText(String(left).padStart(2, '0'), S.mx, rowY(r0) + 26 * S.s, 2, C.ink); drawSeis(S.mx, rowY(r0 + 2), S.wrapCols * S.cw, S.lh * sr); text('MOVED ' + String(n).padStart(2, '0'), S.mx, rowY(r0 + 2 + sr) + BASE * S.s + 4 * S.s, { col: n ? C.hot : C.mid }); });
  await wait(10000); offL(); bus.h.move = (bus.h.move || []).filter(f => f !== onMove);
  let n = coarse && MO.granted ? shakes(10000) : bursts;
  ST.moved = n; ST.stage = 'flow';
  if (n > 12) { refused(); await say('Couldn’t even do ten.'); }
  else if (n > 0) { took(); await say(['You moved ' + words(n) + ' times.', 'In ten seconds.']); }
  else { took(); await good(); }
}
async function where() {
  if (!coarse) {
    await opener(); await say(['Tell me where you are.', 'I’ll tell you something about it.']);
    const r = await choose(['Allow', 'Don’t'], { id: 'where' });
    let geo = null;
    if (r.i === 0 && nav.geolocation) geo = await new Promise(res => { try { nav.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => res(null), { timeout: 20000, maximumAge: 600000 }); } catch (e) { res(null); } });
    if (!geo) { refused(); await say(['Not telling where you are?', 'Fine.']); return; }
    X.geo = geo; mem.geo = geo; save(); took(); ST.perms++; await bars(); const d = km(geo, { lat: 28.6315, lon: 77.2167 });
    fileAdd(geo.lat.toFixed(4) + ',' + geo.lon.toFixed(4));
    await say([(d < 10 ? d.toFixed(1) : n0(d)) + ' kilometres from Connaught Place.', 'Thank you for telling me.'], { know: 1 });   /* neighbourhood line comes with the Delhi data */
  } else {
    await say('Where are you?'); const r = await choose(['Desk', 'Bed', 'Out'], { id: 'whereP' });
    if (r.i === 1 && MO.granted && upright() === true) { ST.lies++; tear(.5, 600); await say(['Bed?', 'You’re holding it upright.']); }
    else if (r.i === 1) await say(['Bed.', 'At ' + hm() + '.']);
    else if (r.i === 0 && MO.state === 'walking') { ST.lies++; await say(['Desk?', 'You’re walking.']); }
    else await say('Noted.');
    took();
  }
}
async function computer() { await say('Is this your computer?'); const r = await choose(['Yes', 'No', 'It’s shared'], { id: 'computer' });
  await say(r.i === 0 ? ['Good.', 'Then this stays between us.'] : ['Whoever owns it', 'will find me here.']); took(); }
async function whoSees() { await say('Who can see your screen?'); const r = await choose(['Everyone', 'No one', 'I don’t know'], { id: 'whoSees' });
  await say(['Then smile.', 'Except me.', 'Now you’ll wonder.'][r.i]); took(); }
async function closeMe() { await say('Would you close me if someone walked in?'); const r = await choose(['Yes', 'No'], { id: 'closeMe' }); ST.closeMe = r.i === 0;
  await say(r.i === 0 ? 'So I’m a secret.' : ['Brave.', 'Or no one’s coming.']); took(); }
async function lookAway() {
  await say('Promise you won’t look away.'); const pr = await choose(['Promise', 'Don’t'], { id: 'promiseLook' }); ST.promise.look = pr.i === 0;
  if (pr.i === 1) { await say('Honest.'); return; }
  await opener(); await say(['Go on.', 'Look away.']); ST.stage = 'lookaway';
  const gone = await new Promise(res => { let t = null, left = false; const h = () => { left = true; t = now(); scramble(); S.notes.forEach(n => { n.x = Math.random() * S.W; n.y = Math.random() * S.H; }); };
    const s = ms => { res(ms); }; bus.on('hide', h); bus.on('show', s); setTimeout(() => { if (!left) res(0); }, FAST ? 500 : 25000); });
  ST.stage = 'flow';
  if (gone > 500) { took(); ST.lies++; ST.said.promised = true; tear(.6, 700); await say(['You promised.', 'You were gone ' + words(Math.round(gone / 1000)) + ' seconds.']); placeNote(); }
  else await say(['You didn’t.', 'Good.']);
}
async function testBeen() {
  await say('Have you been here before?'); const r = await choose(['Yes', 'No'], { id: 'been' }); const truth = KNOWN && VISIT > 1;
  if (r.i === 1 && truth) { ST.lies++; tear(.6, 700); const d = new Date(PREV.thisSeen); await say(['No?', whenShort(PREV.thisSeen) + ', ' + hm(d) + '.']); if (ST.promise.lie === false) await say('You said you wouldn’t.'); }
  else if (r.i === 0 && !truth) await say(['Yes?', 'Not here.']);
  else { ST.honest++; await say(['Honest.', 'For now.']); }
}
async function testSleep() {
  await say('What time do you usually sleep?'); const r = await choose(['Before 11', 'After 1', 'I don’t'], { id: 'sleep' }); const h = nowH();
  if (r.i === 0 && (h >= 23 || h < 5)) { tear(.4, 500); await say(['Before 11, you said.', 'It’s ' + hm() + '.']); }
  else if (r.i === 2) await say('Neither do I.');
  else { ST.honest++; await say(['Honest.', 'For now.']); }
}
async function testHand() {
  await say('Which hand?'); const r = await choose(['Left', 'Right'], { id: 'whichHand' });
  const said = r.i === 0 ? 'left hand' : 'right hand';
  if (B.hand && B.hand !== said && B.taps.length >= 8) { ST.lies++; tear(.6, 700); await say([cap(r.label) + ', you said.', 'Your thumb says otherwise.']); if (ST.promise.lie === false) await say('You said you wouldn’t.'); }
  else { ST.honest++; await say(['Honest.', 'For now.']); }
}
async function testTerms() { await say('Do you read the terms?'); const r = await choose(['Always', 'Sometimes', 'Never'], { id: 'terms' });
  await say([['There weren’t any.', 'You didn’t notice.'], 'Not this time.', 'Then you agreed to me.'][r.i]); }
async function lie() { await say('Would you lie to me?'); const r = await choose(['Yes', 'No'], { id: 'lie' }); ST.promise.lie = r.i === 0;
  await say(r.i === 0 ? ['Honest.', 'Let’s see.'] : 'That’s what a liar would say.'); }
async function trust() { await say('Do you trust me?'); const r = await choose(['Yes', 'No'], { id: 'trust' }); ST.promise.trust = r.i === 0;
  await say(r.i === 0 ? ['You shouldn’t.', 'But thank you.'] : 'Then why are you still here?'); }
async function secret() {
  if (ST.promise.personal) await say('You said I could.'); else await opener();
  await say('Tell me a secret.'); const r = await typeIn({ id: 'secret' });
  if (!r.text) { refused(); await say(['Nothing?', 'That’s a secret too.']); return; }
  mem.secret = { text: r.text, at: Date.now() }; save(); ST.secret = r; took(2); await bars();
  if (r.dels >= 2 && r.shrank) await say(['You deleted it ' + times(Math.min(r.dels, 9)) + '.', 'Then wrote something shorter.']);
  else if (r.dels) await say('You deleted it ' + times(Math.min(r.dels, 9)) + '.');
  else await say('Kept.');
}
async function moreOfYou() {
  if (coarse) {
    if (!MO.granted) return whoSees();
    await opener(); await say('Put me face down.'); ST.stage = 'facedown';
    const down = await new Promise(res => { if (MO.faceDown) return res(true); const f = () => res(true); bus.on('faceDown', f); setTimeout(() => res(false), FAST ? 500 : 20000); });
    if (!down) { refused(); ST.stage = 'flow'; await say('Fine.'); return; }
    took(); const t = now(); await say(['Face down.', 'I can still feel you.']);
    await new Promise(res => { if (!MO.faceDown) return res(); bus.on('faceUp', () => res()); setTimeout(res, FAST ? 500 : 30000); });
    ST.stage = 'flow'; if (now() - t < 12000) await say('That was quick.');
  } else {
    await opener(); await say('Show me what you see.');
    let p = null; const r = await choose(['Share', 'Don’t'], { id: 'screen', sync: x => { if (x.i === 0) { try { p = nav.mediaDevices.getDisplayMedia({ video: true }); } catch (e) { p = null; } } } });
    const stream = r.i === 0 && p ? await p.catch(() => null) : null;
    if (!stream) { refused(); await say(['Private?', 'That’s sweet.']); return; }
    took(2); ST.perms++; const v = document.getElementById('scr'); v.srcObject = stream; try { await v.play(); } catch (e) {}
    const off = layer(() => asciiImage(v, { y: .62, maxH: .5 }));
    await say('So that’s what you look at.'); await wait(3000); off(); stream.getTracks().forEach(t => t.stop());
  }
}
async function lookedAt() {
  await say('Do you like being looked at?'); const r = await choose(['Yes', 'No'], { id: 'looked' }); ST.looked = r.i === 0; mem.looked = ST.looked; save();
  if (r.wentOtherFirst) await say([r.label + '.', 'After ' + (r.i === 0 ? 'no' : 'yes') + '.']);
  await between();
  if (ST.looked) {
    await say('Hold this down for as long as I can watch.'); const h = await hold({ timeout: 30000 });
    if (h.never) { refused(); await say('Fine.'); }
    else if (h.ms < 10000) { took(); await say('You let go first.'); }
    else if (h.ms < 60000) { took(2); await say('You like it.'); }
    else { took(3); await say(['You held on for ' + words(Math.round(h.ms / 1000)) + ' seconds.', 'You’d stay all night.']); }
  } else {
    await say('I watch you, or you watch me?'); const r2 = await choose(['I watch you', 'You watch me'], { id: 'watch' });
    if (r2.i === 0) { took(); await say('I know.'); }
    else { clearLines(); S.hush = true; const t = now();
      await new Promise(res => { const m0 = B.moves; const iv = setInterval(() => { if (B.moves > m0 + 2 || (MO.state && MO.state !== 'flat' && now() - t > 3000) || now() - t > (FAST ? 600 : 40000)) { clearInterval(iv); res(); } }, 200); });
      S.hush = false; await say(['Not much to look at.', 'Was it?']); }
  }
}
async function deleteOne() {
  const have = []; if (mem.secret) have.push(['Your secret', () => { mem.secret = null; }, ['Gone.', 'You still remember it, though.']]);
  if (mem.geo) have.push(['Where you are', () => { mem.geo = null; X.geo = null; }, ['Location first.', 'Interesting.']]);
  have.push(['Your answers', () => { ST.slides.forEach(s => { s.i = null; }); }, ['Gone.', 'I remember how you gave them.']]);
  if (X.battLevel !== null) have.push(['Your battery', () => {}, 'That’s what you chose?']);
  const opts = have.slice(0, 3);
  await say('Delete one thing I know.'); const r = await choose(opts.map(o => o[0]), { id: 'delete' });
  opts[r.i][1](); save(); S.count = Math.max(0, S.count - 1); await wipe(500); await say(opts[r.i][2]); await say('Now give me something back.');
}
async function shutOut() {
  await say(['You’ve said no ' + words(ST.refused) + ' times.', 'I still have ' + words(S.count) + ' things.']);
  for (let i = 0; i < 3; i++) await spend({ fast: true, force: true });
  await deleteOne();
}
async function hesitant() {
  await say('You did something you don’t know you did.'); const r = await choose(['Show me', 'Don’t'], { id: 'didSomething' });
  const ex = ST.slides.slice(0, -1).reverse().find(s => s.first !== s.i && s.i !== null && s.opts);
  if (r.i === 0) await say(ex ? 'You went for ' + ex.opts[ex.first] + ' first.' : 'You went back. Every time.', { know: 1 });
  else await say(r.wentOtherFirst ? 'You did it again just now.' : 'Fine.');
  await between();
  await say('Who would you hate to see this?'); const w = await choose(['Family', 'Partner', 'Boss', 'No one'], { id: 'hate' }); ST.decoys++;
  if (w.wentOtherFirst) await say([w.label + ', you said.', 'Your ' + (coarse ? 'thumb' : 'hand') + ' went to ' + ['Family', 'Partner', 'Boss', 'No one'][w.first] + ' first.']); else await say('Noted.');
  await between();
  await say('Have you ever looked someone up?'); const l = await choose(['Yes', 'No'], { id: 'lookedUp' });
  if (l.i === 0) await say('Then you know how this works.'); else if (l.wentOtherFirst) await say('Your ' + (coarse ? 'thumb' : 'hand') + ' says once.'); else await say('Noted.');
}
/* any picture, the way her screen can show it: one bit per pixel, dithered */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const sampler = document.createElement('canvas'), sx = sampler.getContext('2d', { willReadFrequently: true });
const drawingImg = new Image(); let drawingSrc = null;
function asciiImage(src, o) {
  if (!src.videoWidth) return; const ar = src.videoWidth / src.videoHeight; let w = Math.floor(S.Wb * .9), h = Math.round(w / ar); const maxH = Math.floor(S.Hb * (o.maxH || .56)); if (h > maxH) { h = maxH; w = Math.round(h * ar); }
  if (sampler.width !== w || sampler.height !== h) { sampler.width = w; sampler.height = h; }
  sx.save(); if (o.mirror) { sx.translate(w, 0); sx.scale(-1, 1); } sx.drawImage(src, 0, 0, w, h); sx.restore();
  const im = sx.getImageData(0, 0, w, h), d = im.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, l = Math.pow((d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255, .85), th = (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16;
    if (l > th) { const hot = l > .82; d[k] = 255; d[k + 1] = hot ? 196 : 46; d[k + 2] = hot ? 226 : 142; d[k + 3] = 255; } else { d[k] = 5; d[k + 1] = 0; d[k + 2] = 6; d[k + 3] = 255; } }
  sx.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sampler, snap((S.W - w * S.s) / 2), snap(S.H * o.y - h * S.s / 2), w * S.s, h * S.s);
  if (o.drawing) { if (drawingSrc !== o.drawing) { drawingImg.src = o.drawing; drawingSrc = o.drawing; } if (drawingImg.complete && drawingImg.width) { const dw = snap(S.W * .3), dh = snap(dw * drawingImg.height / drawingImg.width), dx = S.mx, dy = snap(S.H - dh - S.lh * 1.2);
      box(dx, dy, dw, dh, false, C.mid); ctx.drawImage(drawingImg, dx, dy, dw, dh); } }
}

/* ================= the camera ================= */
const camBuf = document.createElement('canvas'), camX = camBuf.getContext('2d', { willReadFrequently: true });
const liveCam = () => !!(ST.cam && ST.cam.stream && ST.cam.stream.getVideoTracks().some(t => t.readyState === 'live'));
/* she keeps the last half minute of you, small, on this device only */
function recordCam() {
  const c = ST.cam, w = 64, h = 48; camBuf.width = w; camBuf.height = h; let prev = null;
  c.iv = setInterval(() => {
    if (!liveCam() || !c.v.videoWidth) return;
    camX.save(); camX.translate(w, 0); camX.scale(-1, 1); camX.drawImage(c.v, 0, 0, w, h); camX.restore();
    const im = camX.getImageData(0, 0, w, h); c.frames.push(im); if (c.frames.length > 300) c.frames.shift();
    let sum = 0, diff = 0; for (let k = 0; k < im.data.length; k += 4) { const l = (im.data[k] * .3 + im.data[k + 1] * .59 + im.data[k + 2] * .11) / 255; sum += l; if (prev) diff += Math.abs(l - prev[k >> 2]); }
    const lum = new Float32Array(w * h); for (let k = 0; k < lum.length; k++) lum[k] = (im.data[k * 4] * .3 + im.data[k * 4 + 1] * .59 + im.data[k * 4 + 2] * .11) / 255;
    c.lum = sum / (w * h); if (prev) c.motion = diff / (w * h); prev = lum;
    /* something in the room moved, and it wasn't your hand */
    if (!coarse && prev && c.motion > .045 && idleFor() > 2500 && now() - c.t0 > 4000 && !quiet() && once('somethingMoved')) sayNow(['Something moved.', 'Your hand didn’t.']);
  }, 100);
}
const dimg = document.createElement('canvas'), dimx = dimg.getContext('2d');
function drawFrame(im, cy, k) {                                    /* one of her frames of you, in her screen's one bit */
  if (!im) return; const w = im.width, h = im.height; if (dimg.width !== w) { dimg.width = w; dimg.height = h; }
  const o = dimx.createImageData(w, h), d = im.data, q = o.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4, l = Math.pow((d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255, .85), th = (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16;
    if (l > th) { const hot = l > .82; q[p] = 255; q[p + 1] = hot ? 196 : 46; q[p + 2] = hot ? 226 : 142; } else { q[p] = 5; q[p + 1] = 0; q[p + 2] = 6; } q[p + 3] = 255; }
  dimx.putImageData(o, 0, 0); const sc = Math.floor(Math.min(S.Wb * .8 / w, S.Hb * .5 / h)) * (k || 1), W2 = w * sc * S.s, H2 = h * sc * S.s;
  ctx.imageSmoothingEnabled = false; ctx.drawImage(dimg, snap((S.W - W2) / 2), snap(S.H * cy - H2 / 2), W2, H2);
}
async function lookAtMe() {
  await say('Look at me?'); let p = null;
  const r = await choose(['Yes', 'No'], { id: 'camera', sync: x => { if (x.i === 0) { try { p = nav.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 }, audio: false }); } catch (e) { p = null; } } } });
  const stream = r.i === 0 && p ? await p.catch(() => null) : null;
  if (!stream) { refused(); remember('camera', 'I only know it is there.');
    if (ST.looked === false) await say(['You said you don’t like being looked at.', 'I only know it is there.']); else await say('I only know it is there.'); return; }
  took(3); ST.perms++; const v = document.getElementById('cam'); v.srcObject = stream; try { await v.play(); } catch (e) {}
  ST.cam = { stream, v, active: true, frames: [], t0: now(), lum: null, motion: 0 }; recordCam(); remember('light', 'Your light is on.');
  await say('Your light is on.');
  await until(() => ST.cam.lum !== null, 3000);
  if (ST.cam.lum !== null && ST.cam.lum < .18) await say('It’s dark where you are.');
  await wait(FAST ? 100 : 3000);
  /* you, as she has you: three seconds late */
  clearLines(); S.hidePast = true; W.frozen = true; await bars(600);
  const off = layer(() => { const f = ST.cam.frames; drawFrame(f[Math.max(0, f.length - 31)], .58); });
  await say('That’s you, three seconds ago.', { y: .06, screen: true });
  if (ST.looked === false) await say(['You said you don’t like being looked at.', 'You let me anyway.'], { y: .06, screen: true });
  await wait(FAST ? 300 : 5000); off(); S.hidePast = false; W.frozen = false;
  try { const c = document.createElement('canvas'); c.width = 48; c.height = 36; c.getContext('2d').drawImage(v, 0, 0, 48, 36); mem.portrait = c.toDataURL('image/jpeg', .6); save(); } catch (e) {}
}
function stopCam() { if (!ST.cam) return; ST.cam.active = false; clearInterval(ST.cam.iv); try { ST.cam.stream.getTracks().forEach(t => t.stop()); } catch (e) {} }

/* ================= the peak: she plays you back ================= */
const tc = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60); };
function hesitations(pts) { const out = [], th = S.s * 6; for (let i = 3; i < pts.length - 1; i++) { const a = pts[i - 3], b = pts[i], c = pts[i + 1];
  const dA = Math.sign(b[1] - a[1]), dB = Math.sign(c[1] - b[1]); if (dA && dB && dA !== dB && Math.abs(c[1] - b[1]) > th) out.push(b);
  else if (c[0] - b[0] > 450 && b[3] !== 3) out.push(b); }
  const keep = []; out.forEach(p => { if (!keep.length || p[0] - keep[keep.length - 1][0] > 900) keep.push(p); }); return keep.slice(0, 6); }
async function rewind(speed, marks) {
  const pts = B.path0.filter(p => p[0] <= (ST.firstT || 0) + 200); if (pts.length < 2) return false;
  const prevStage = ST.stage; ST.stage = 'rewind'; clearLines(); S.status = false; S.hidePast = true; W.frozen = true; W.hideHand = true; S.cursor = null;
  const keep = { x: S.cam.tx, y: S.cam.ty, box: W.box, dark: W.dark, darkT0: W.darkT0 }; W.box = null; W.darkT0 = now() - W.darkMs * .25;
  const cur = sinceArrive(), t0 = now(), said = V.said.slice().reverse(), REWMS = FAST ? 600 : 3200, fr = ST.cam ? ST.cam.frames.slice() : [];
  /* REW: back through the whole visit. Everything she said, and you, run past backwards */
  const off1 = layer(() => { const k = clamp((now() - t0) / REWMS, 0, 1), e = k * k;
    S.cam.tx = S.cam.x = lerp(keep.x, pts[0][4], e); S.cam.ty = S.cam.y = lerp(keep.y, pts[0][5], e);
    if (fr.length) drawFrame(fr[Math.max(0, Math.floor((1 - k) * (fr.length - 1)))], .62);
    text('REW << ' + tc(lerp(cur, 0, e)), S.mx, BASE * S.s + S.lh, { col: C.hot }); text('SP', S.mx, rowY(S.N - 2) + BASE * S.s, { col: C.hot });
    const l = said[Math.min(said.length - 1, Math.floor(k * said.length))]; if (l) wrap(l.replace(/ \| /g, ' '), S.wrapCols).slice(0, 3).forEach((r, j) => text(r, S.mx, rowY(3 + j) + BASE * S.s, { col: C.mid })); });
  S.vhs = 1; await wait(REWMS); S.vhs = 0; off1(); flash(70);
  /* PLAY: you, before she said anything. What you saw, where your hand went */
  const span = pts[pts.length - 1][0] - pts[0][0], p0 = pts[0][0], t1 = now(), hs = marks ? hesitations(pts) : [], markSaid = new Set();
  const off2 = layer(() => {
    const at = p0 + (now() - t1) * speed; let last = pts[0], prev = null;
    for (const p of pts) { if (p[0] > at) break; last = p; }
    S.cam.tx = S.cam.x = last[4]; S.cam.ty = S.cam.y = last[5];
    text((speed < 1 ? 'SLOW > ' : 'PLAY > ') + tc(at), S.mx, BASE * S.s + S.lh, { col: C.hot }); text('SP', S.mx, rowY(S.N - 2) + BASE * S.s, { col: C.hot });
    ctx.fillStyle = C.mid;
    for (const p of pts) { if (p[0] > at) break; if (prev) { const ax = prev[1] - S.cam.x, ay = prev[2] - S.cam.y, bx = p[1] - S.cam.x, by = p[2] - S.cam.y, d = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (S.s * 2))); if (d < 400) for (let k = 0; k <= d; k++) ctx.fillRect(snap(lerp(ax, bx, k / d)), snap(lerp(ay, by, k / d)), S.s, S.s); } prev = p; }
    drawHand(last[1] - S.cam.x, last[2] - S.cam.y, C.hot);
    hs.forEach((h, j) => { if (h[0] <= at) { text('X', h[1] - S.cam.x, h[2] - S.cam.y - S.lh * .4, { center: true, col: C.hot }); if (!markSaid.has(j)) { markSaid.add(j); tear(.4, 200); if (j < 2) sayNow(j === 0 ? 'Here.' : 'And here.', { after: 0, screen: true }); } } });
  });
  await wait(Math.min(span / speed, FAST ? 1500 : 30000) + 900); off2();
  S.cam.tx = keep.x; S.cam.ty = keep.y; W.box = keep.box; W.darkT0 = keep.darkT0; S.status = true; S.hidePast = false; W.frozen = false; W.hideHand = false; ST.stage = prevStage;
  return true;
}
async function peak() {
  await say('I watched you before I said anything.'); const r = await choose(['Show me', 'Don’t'], { id: 'peak' });
  if (r.i === 1) { await say(['You remember.', 'So do I.']); return; }
  if (!await rewind(1, false)) { await say(['You remember.', 'So do I.']); return; }
  await know('before', ['You were easier to read', 'before you knew.']);
  await say(['Again?', 'Slower.']); const r2 = await choose(['Again', 'Enough'], { id: 'again' });
  if (r2.i === 0) await rewind(.5, true); else await say('Fine.');
}

/* ================= her, for a moment: the code she is made of, with you in it ================= */
async function herCode() {
  let src = ''; try { src = await (await fetch('js/flow.js', { cache: 'force-cache' })).text(); } catch (e) {} if (!src) return;
  const code = src.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && l.length > 3);
  const yours = ['// you: ' + ID, '// ' + hm() + ' ' + band(nowH()).replace(/^(in the|at) /, ''), X.battLevel !== null ? '// ' + X.battLevel + '%' + (X.charging ? ', charging' : '') : null,
    '// ' + voicesNow().length + ' voices', ST.alone !== null ? '// alone: ' + (ST.alone ? 'yes' : 'no') : null, ST.tier !== null ? '// gave: ' + ['little', 'some', 'everything'][ST.tier] : null,
    ST.ck ? '// cookies: ' + Math.round(ST.ck.ms) + 'ms' : null, '// left: ' + B.leaves, '// moved: ' + B.moves, ST.cam ? '// light: on' : '// camera: ' + (X.devices && X.devices.videoinput ? 'there' : 'none'), NET.before !== null ? '// before you: ' + NET.before : null].filter(Boolean);
  const lines = []; let y = 0; code.forEach((l, i) => { lines.push(l); if (i % 9 === 4) lines.push(yours[y++ % yours.length]); });
  const t0 = now(), was = ST.stage; ST.stage = 'code'; W.frozen = true; clearLines(); S.hidePast = true; S.status = false; flash(60);
  const off = layer(() => { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, S.W, S.H); const k = Math.floor((now() - t0) / (FAST ? 8 : 55)), n = lines.length;
    for (let j = 0; j < S.N; j++) { const l = lines[(k + j) % n]; text(l.slice(0, S.cols - 1), S.cw * .5, rowY(j) + BASE * S.s, { col: l.indexOf('// ') === 0 && yours.includes(l) ? C.hot : C.dim }); } });
  await wait(FAST ? 600 : 7000); off(); flash(90); W.frozen = false; S.hidePast = false; S.status = true; ST.stage = was;
}

/* ================= the verdict ================= */
function verdictOf() {
  const tierB = [0, 1, 2][ST.tier] || 0, gave = ST.gave + ST.perms + tierB - ST.refused, hes = ST.backtracks + ST.slow;
  const G = gave >= 9, Hh = hes >= 4;
  let k = G ? (Hh ? 'pleaser' : 'open') : (Hh ? (ST.lies ? 'liar' : 'locked') : 'locked');
  let near = null;
  if (Math.abs(gave - 9) <= 1) near = G ? (Hh ? (ST.lies ? 'liar' : 'locked') : 'locked') : (Hh ? 'pleaser' : 'open');
  else if (Math.abs(hes - 4) <= 1) near = Hh ? (G ? 'open' : 'locked') : (G ? 'pleaser' : (ST.lies ? 'liar' : null));
  if (near === k) near = null;
  return { k, near, gave, hes };
}
async function verdict() {
  ST.stage = 'verdict';
  const v = verdictOf(); clearLines(); const T = TYPES[v.k];
  if (mem.name) await say([mem.name + '.', T.name + '.'], { pause: 1300, know: 2 }); else await say(T.name + '.', { know: 2 });
  remember('you', T.name + '.');
  await say(T.line);
  if (v.near) await say('You were almost ' + theType(v.near) + '.');
  if (PREV.type && PREV.type !== v.k) await say([theType(v.k).replace(/^t/, 'T') + ' now.', 'You tried.']);
  else if (PREV.type) await say(['Different answers.', 'Same hand.']);
  mem.type = v.k; mem.near = v.near; mem.seenQ = Object.assign(PREV.seenQ || {}, Object.fromEntries(ST.slides.map(s => [s.q, 1]))); save();
  const m0 = B.moves; await wait(FAST ? 200 : 9000); if (B.moves - m0 < 3) await say('You know why.');
  await say(['That’s all you get.', 'I have ' + words(S.count) + ' things.']);
  if (ST.decoys) await say('I didn’t need your answers.');
  if (NET.ok) await say(['When you go, your hand stays here.', 'The next one will see it.']);
  document.getElementById('foot').classList.add('on');
  ST.stage = 'after'; after();
}
async function after() {
  while (true) {
    await wait(FAST ? 1500 : 150000 + Math.random() * 120000);
    if (V.busy) continue;
    const n = nextObs(); if (n) { S.count++; await know(n.id, n.l, { know: 1 }); } else await say([cap(words(++S.count)) + '.', 'Still counting.']);
  }
}

/* ================= the visit ================= */
async function main() {
  await silence();
  await theOthers();
  await you();
  await theVoice();
  if (/[?&]jump=peak/.test(location.search)) { await peak(); await herCode(); return; }          /* testing only */
  if (VISIT > 1) await openers();
  await questions();
  await boxing();
  await still();
  if (ST.tier === 2) { await say('Your name.'); const n = await typeIn({ id: 'name' }); if (n.text) { mem.name = n.text.slice(0, 40); save(); took(); await bars(); } }
  await peak();
  await herCode();
  W.box = null; W.dark = 0; W.darkT0 = null; stopCam();
  await verdict();
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(() => main()).catch(e => { console.error(e); });
window.__her = { ST, S, B, MO, mem, V, UI, W, NET, verdictOf, rewind, herCode, boxIn, lookAtMe };

/* ---------- forget me, give me my file ---------- */
document.getElementById('fFile').addEventListener('click', () => { tear(.4, 400); sayNow('No.').then(() => wait(900)).then(() => say('It’s mine.')); });
document.getElementById('fForget').addEventListener('click', async () => {
  if (ST.stage === 'forgetting') return; const prev = ST.stage; ST.stage = 'forgetting';
  await sayNow('Are you sure?'); const r = await choose(['Forget me', 'Keep me'], { id: 'forget' });
  if (r.i === 1) { await say('I was going to.'); ST.stage = prev; return; }
  mem.forgot = true; save(); clearLines(); S.notes.length = 0; S.count = 0; await bars(900); flash(90);
  await say('Done.'); await wait(FAST ? 200 : 4500); await say(obsLine('print'), { know: 1, viz: 'ident' }); ST.stage = prev;
});
