/* the visit: shared moments everyone passes through, three splits between them, and no ending */
'use strict';
const ST = { slides: [], backtracks: 0, slow: 0, gave: 0, refused: 0, perms: 0, lies: 0, honest: 0, decoys: 0, tier: null, stay: null, finish: null,
  promise: {}, looked: null, rating: null, drawing: null, secret: null, name: null, moved: null, quietUntil: 0, used: new Set(), between: 0, ck: null, ckEndT: 0, ckShowT: 0, stage: 'banner', said: {} };
const once = k => { if (ST.said[k]) return false; ST.said[k] = true; return true; };
const holds = {};                                   /* the two lines she saves for later */
['camera', 'print'].forEach(id => holds[id] = true);

/* the file the field is made of: you */
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.count = 0;
/* the line she wrote before you got here, off at the edge of the screen */
const NOTE = { t: 'You got here at ' + hm() + '. ' + ID + '.', x: 0, y: 0, q: 1 };
const placeNote = () => { NOTE.x = S.W * 1.5; NOTE.y = rowY(Math.round(S.N * .4)) + BASE * S.s; };
placeNote(); S.notes.push(NOTE); bus.on('resize', placeNote);

/* ---------- how she gives and takes ---------- */
function took(n) { ST.gave += n || 1; S.count += n || 1; }
function refused() { ST.refused++; tear(.7, 800); }
async function good() { if (now() < ST.quietUntil || !chance(1 / 6)) return; clarity(900); await say('Good.'); ST.quietUntil = now() + (FAST ? 500 : 20000); }
function nextObs() { for (const o of OBS) { if (o.held || ST.used.has(o.id)) continue; const l = obsLine(o.id); if (l) { ST.used.add(o.id); l.viz = obsViz(o.id); return l; } } return null; }
async function spend(o) {
  o = o || {};
  if (!o.force && now() < ST.quietUntil) return;
  const l = nextObs(); if (!l) return;
  if (!o.fast && chance(.18)) { await say('I noticed something.'); await wait(4000 + Math.random() * 4000); }
  S.count++; await say(l, o.fast ? { after: 300, know: 1, viz: l.viz } : { know: 1, viz: l.viz });
}
/* between every step: a promise to make, a thing she knows, or the count */
const PROMISES = {
  obey: async () => { await say('Will you do what I say?'); const r = await choose(['Yes', 'No'], { id: 'obey' }); ST.promise.obey = r.i === 0; mem.obey = ST.promise.obey; save(); await say(r.i === 0 ? 'Good.' : 'We’ll see.'); },
  look: async () => { await say('Promise you won’t look away.'); const r = await choose(['Promise', 'Don’t'], { id: 'promiseLook' }); ST.promise.look = r.i === 0; if (r.i === 1) await say('Honest.'); },
  personal: async () => { await say('Can I ask you something personal later?'); const r = await choose(['Yes', 'No'], { id: 'personal' }); ST.promise.personal = r.i === 0; ST.promise.personalT = now(); },
  back: async () => { await say('Will you come back?'); const r = await choose(['Yes', 'No'], { id: 'comeBack' }); mem.comeBack = r.i === 0; save(); await say(r.i === 0 ? 'I know.' : 'We’ll see.'); },
};
const SCHEDULE = { 1: 'obey', 3: 'look', 5: 'personal' };
async function between() {
  ST.between++;
  await checkStay();
  const p = SCHEDULE[ST.between]; if (p && PROMISES[p]) { await PROMISES[p](); return; }
  if (chance(.25) && S.count > 4 && S.count >= (ST.lastCount || 0) + 3 && now() > ST.quietUntil) { ST.lastCount = S.count; await say('I have ' + words(S.count) + ' things on you now.', { viz: 'blocks' }); return; }
  await spend();
}
async function checkStay() {
  const el = here() - (ST.stayT0 || 0);
  if (ST.stay === 0 && el > 60000 && once('stay')) await say('That was your minute.');
  if (ST.stay === 1 && el > 5 * 60000 + 20000 && once('stay')) await say(['You said five.', 'It’s been ' + words(Math.floor(el / 60000)) + '.']);
}
const opener = () => { if (!ST.promise.obey || !chance(.3) || now() - (ST.openerT || 0) < 45000) return Promise.resolve(); ST.openerT = now(); return say('You said you would.'); };

/* ---------- things that happen whenever ---------- */
bus.on('lookup', () => { if (ST.stage === 'banner') return; if (once('lookup')) { tear(.5, 600); sayNow(['Looking me up?', 'Now you know how it feels.']); } });
bus.on('exitIntent', () => { if (ST.stage === 'banner' || !once('exit')) return; tear(.4, 500);
  if (ST.stay !== null && ST.stay < 2) sayNow(['Leaving?', 'You said ' + (ST.stay === 0 ? 'a minute' : 'five minutes') + '.']); else if (ST.finish) sayNow('You said you’d stay till I finish.'); else sayNow('Leaving?'); });
const TITLE = document.title;
bus.on('hide', () => { document.title = 'Still here.'; });
bus.on('show', ms => { document.title = TITLE; if (ST.stage === 'lookaway' || ST.stage === 'banner' || ms < 3000) return; tear(.6, 700);
  if (ST.promise.look && once('promised')) sayNow('You promised.'); else if (B.leaves <= 2) sayNow(['You were gone ' + words(Math.round(ms / 1000)) + ' seconds.', 'Where did you go?']); });
let flatSince = null;
bus.on('motion', m => { if (m.now === 'flat') flatSince = now(); else if (m.was === 'flat' && flatSince && now() - flatSince > 8000 && ST.stage !== 'facedown' && once('pickup')) sayNow(['Put me down, picked me back up.', 'Couldn’t help it?']); });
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

/* ---------- the shared start ---------- */
async function sayYes() {
  await say('Say yes.');
  const r = await choose(['Yes'], { id: 'sayYes', timeout: 40000 });
  if (r.timedOut) { await say('I’ll do it, then.'); return; }
  if (r.misses || r.ms > 6000) { await say(['Looking for the no?', 'I didn’t make one.']); }
  else await say(['See?', 'Easy.']);
  took();
}
async function yourHand() {
  if (!coarse) {
    await opener(); await say(['Give me a hand.', 'I’ll show you something.']);
    const r = await choose(['Allow', 'Don’t'], { id: 'hand' });
    if (r.i === 1) { refused(); await say('Keep it, then.'); return; }
    took(); ST.perms++; await bars(); await showNote(true);
  } else {
    await opener(); await say(['Hold me properly.', 'I’ll show you something.']);
    let ask = null; const r = await choose(['Yes', 'No'], { id: 'hand', sync: x => { if (x.i === 0) ask = askMotion(); } });
    const ok = r.i === 0 && ask ? await ask : false;
    if (!ok) { refused(); await say(['Not telling?', 'I’ll guess.']); return; }
    took(); ST.perms++; await bars(); await say('Gooood.'); await showNote(false);
  }
}
/* she moves your hand, or the view, to the line she wrote before you came */
async function showNote(withCursor) {
  if (withCursor) { cv.classList.add('noc'); const p = B.ptr || { x: S.W / 2, y: S.H * .8 }; S.cursor = { on: true, x: p.x, y: p.y, led: true };
    const t0 = now(), from = { x: p.x, y: p.y }, to = { x: NOTE.x + 10, y: NOTE.y + S.lh * .6 };
    const anim = layer(() => { const k = clamp((now() - t0) / 2600, 0, 1), e = k * k * (3 - 2 * k); S.cursor.x = lerp(from.x, to.x, e); S.cursor.y = lerp(from.y, to.y, e); });
    S.cam.tx = NOTE.x - S.W / 2; await wait(2900); anim();
  } else { S.cam.tx = NOTE.x - S.W / 2; await wait(2400); }
  await say(['There.', 'I wrote that before you got here.']);
  await wait(1200); S.cam.tx = 0; await wait(1400);
  if (withCursor) { S.cursor.led = false; const follow = e => { if (!S.cursor.led) { S.cursor.x = e.clientX + S.cam.x; S.cursor.y = e.clientY + S.cam.y; } }; bus.on('move', follow); }
}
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

/* ---------- split 1: what you said you'd give ---------- */
const LOOSE = async () => { if (once('loose')) await say('Remind me to tell you about your hand.'); };
async function where() {
  if (!coarse) {
    await opener(); await say(['Tell me where you are.', 'I’ll tell you something about it.']);
    const r = await choose(['Allow', 'Don’t'], { id: 'where' });
    let geo = null;
    if (r.i === 0 && nav.geolocation) geo = await new Promise(res => { try { nav.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => res(null), { timeout: 20000, maximumAge: 600000 }); } catch (e) { res(null); } });
    if (!geo) { refused(); await say(['Not telling where you are?', 'Fine.']); return; }
    X.geo = geo; mem.geo = geo; save(); took(); ST.perms++; await bars(); const d = km(geo, { lat: 28.6315, lon: 77.2167 });
    fileAdd(geo.lat.toFixed(4) + ',' + geo.lon.toFixed(4));
    await say([(d < 10 ? d.toFixed(1) : n0(d)) + ' kilometres from Connaught Place.', 'Thank you for telling me.'], { know: 1, viz: 'geo' });   /* neighbourhood line comes with the Delhi data */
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
  await say(r.i === 0 ? ['Good.', 'Then this stays between us.'] : ['Then whoever’s it is', 'will meet me already knowing you.']); took(); }
async function alone() { await say('Are you alone?'); await choose(['Yes', 'No'], { id: 'alone' }); ST.decoys++; await say('Noted.'); }
async function whoSees() { await say('Who can see your screen?'); const r = await choose(['Everyone', 'No one', 'I don’t know'], { id: 'whoSees' });
  await say(['Then smile.', 'Except me.', 'Now you’ll wonder.'][r.i]); took(); }
async function closeMe() { await say('Would you close me if someone walked in?'); const r = await choose(['Yes', 'No'], { id: 'closeMe' });
  await say(r.i === 0 ? 'So I’m a secret.' : ['Brave.', 'Or no one’s coming.']); took(); }
async function lookAway() {
  await opener(); await say(['Go on.', 'Look away.']); ST.stage = 'lookaway';
  const gone = await new Promise(res => { let t = null, left = false; const h = () => { left = true; t = now(); scramble(); S.notes.forEach(n => { n.x = Math.random() * S.W; n.y = Math.random() * S.H; }); };
    const s = ms => { res(ms); }; bus.on('hide', h); bus.on('show', s); setTimeout(() => { if (!left) res(0); }, FAST ? 500 : 25000); });
  ST.stage = 'flow';
  if (gone > 500) { took(); await say(['You were gone ' + words(Math.round(gone / 1000)) + ' seconds.', 'I counted.']); placeNote(); }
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
async function rating() {
  await say('How do you look today?'); const r = await choose(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], { id: 'rating' });
  const n = r.i + 1; ST.rating = n; mem.rating = n; save(); took();
  if (n >= 7) await say('Confident.'); else if (n >= 5) await whichOne(); else { await say(['Modest.', 'Show me.']); await draw(); }
}
async function whichOne() {
  if (once('whichOne') === false) return;
  await say('Which one is you?'); const r = await choose(['Careful', 'Easy', 'Honest', 'Difficult'], { id: 'whichOne' }); const w = r.label;
  if ((w === 'Careful' || w === 'Difficult') && ST.refused === 0) await say([w + ', you said.', 'You said yes to everything.']);
  else if (w === 'Easy' && ST.refused >= 2) await say(['Easy, you said.', 'You’ve said no ' + times(ST.refused) + '.']);
  else if (w === 'Honest' && ST.lies > 0) await say(['Honest, you said.', 'I caught you ' + times(ST.lies) + '.']);
  else await say('Noted.');
  took();
}
async function draw() {
  if (once('draw') === false) return;
  await opener(); await say('Draw yourself.'); const r = await drawPad();
  if (!r.strokes) { refused(); await say('Then I’ll do it.'); return; }
  ST.drawing = r.img; mem.drawing = r.img; save(); took(2); await bars();
  await say('You started ' + (r.firstY < .33 ? 'at the top.' : r.firstY > .66 ? 'at the bottom.' : 'in the middle.'));
  if (r.ms < 15000) await say(['You spent ' + plural(Math.max(1, Math.round(r.ms / 1000)), 'second') + ' on yourself.', 'That’s all you’re worth?']);
  await say('Now let me.');
}
async function moreOfYou() {
  if (coarse) {
    if (!MO.granted) return draw();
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
const POOLS = {
  0: [where, computer, alone, whoSees, closeMe, lookAway],
  1: [testBeen, testSleep, coarse ? testHand : testTerms, lie, trust, where, lookAway, secret],
  2: [rating, whichOne, draw, secret, moreOfYou],
};
const NAMES_OF = f => f.name;
function pickPool(tier) {
  const pool = POOLS[tier].slice(), seen = PREV.seenQ || {};
  pool.sort((a, b) => (seen[NAMES_OF(a)] ? 1 : 0) - (seen[NAMES_OF(b)] ? 1 : 0) || Math.random() - .5);
  const n = tier === 2 ? 5 : 4; let out = pool.slice(0, n);
  if (tier === 1) { const order = [testBeen, testSleep, testHand, testTerms, lie, trust]; out.sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib); }); /* promises before the tests that check them */
    if (out.includes(lie)) { out = out.filter(f => f !== lie); out.unshift(lie); } }
  return out;
}

/* ---------- the middle ---------- */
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

/* ---------- split 3: what you actually did ---------- */
async function deleteOne() {
  const have = []; if (mem.secret) have.push(['Your secret', () => { mem.secret = null; }, ['Gone.', 'You still remember it, though.']]);
  if (mem.geo) have.push(['Where you are', () => { mem.geo = null; X.geo = null; }, ['Location first.', 'Interesting.']]);
  have.push(['Your path', () => { B.path0 = B.path0.filter(p => p[0] < ST.ckEndT + 1); }, ['Gone.', 'I watched it happen.']]);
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
async function straight() {
  /* the comparison needs other visitors: the shared sheet. Until then she keeps it for herself */
  const cmp = await compareWithOthers();
  if (cmp) { await say('Everyone else did something you didn’t.'); const r = await choose(['Tell me', 'Don’t'], { id: 'others' }); await say(r.i === 0 ? cmp : 'Most of them asked.'); await between(); }
  await deleteOne();
}
async function compareWithOthers() { return null; }     /* build step 4 */

/* ---------- look at me ---------- */
async function lookAtMe() {
  const camLine = obsLine('camera'); if (camLine) await say(camLine);
  await opener(); await say('Look at me.');
  let p = null; const r = await choose(['Yes', 'No'], { id: 'camera', sync: x => { if (x.i === 0) { try { p = nav.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); } catch (e) { p = null; } } } });
  const stream = r.i === 0 && p ? await p.catch(() => null) : null;
  if (!stream) {
    refused();
    if (ST.looked === false) await say(['You said no.', 'I listened, this once.']);
    else if (ST.promise.trust) await say('You said you trusted me.');
    else await say(['Shy?', 'I’ve seen enough of you anyway.']);
    return;
  }
  took(3); ST.perms++; const v = document.getElementById('cam'); v.srcObject = stream; try { await v.play(); } catch (e) {}
  clearLines(); await bars(700); flash(80);
  const off = layer(() => asciiImage(v, { y: .56, mirror: true, drawing: ST.drawing }));
  await wait(2200);
  try { const c = document.createElement('canvas'); c.width = 48; c.height = 64; c.getContext('2d').drawImage(v, 0, 0, 48, 64); mem.portrait = c.toDataURL('image/jpeg', .6); save(); } catch (e) {}
  if (ST.looked === false) await say(['You said you don’t like being looked at.', 'You let me anyway.'], { y: .06 });
  else if (ST.drawing) await say(['That’s how you see you.', 'This is how I do.'], { y: .06 });
  else if (ST.rating) await say(cap(words(ST.rating)) + ', you said.', { y: .06 });
  else await say('There you are.', { y: .06 });
  await wait(2500); off(); stream.getTracks().forEach(t => t.stop());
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

/* ---------- the peak: she rewinds you ---------- */
const tc = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60); };
function hesitations(pts) { const out = []; for (let i = 3; i < pts.length - 1; i++) { const a = pts[i - 3], b = pts[i], c = pts[i + 1];
  const dirA = Math.sign(b[1] - a[1]), dirB = Math.sign(c[1] - b[1]); if (dirA && dirB && dirA !== dirB && Math.abs(c[1] - b[1]) > .003) out.push(b);
  else if (c[0] - b[0] > 450 && b[3] !== 3) out.push(b); }
  const keep = []; out.forEach(p => { if (!keep.length || p[0] - keep[keep.length - 1][0] > 700) keep.push(p); }); return keep.slice(0, 6); }
async function rewind(speed, marks) {
  const pts = B.path0.filter(p => p[0] >= ST.ckShowT - 200 && p[0] <= ST.ckEndT + 50); if (pts.length < 2) return false;
  clearLines(); const cur = sinceArrive(), t0 = now(); S.status = false;
  /* REW: back through the whole visit. Everything she said runs past, backwards */
  const said = V.said.slice().reverse(), REWMS = 2800;
  const off1 = layer(() => { const k = clamp((now() - t0) / REWMS, 0, 1); text('REW << ' + tc(lerp(cur, ST.ckShowT, k * k)), S.mx, BASE * S.s + S.lh, { col: C.hot }); text('SP', S.mx, rowY(S.N - 2) + BASE * S.s, { col: C.hot });
    const l = said[Math.min(said.length - 1, Math.floor(k * said.length))]; if (l) wrap(l.replace(/ \| /g, ' '), S.wrapCols).slice(0, 4).forEach((r, j) => text(r, S.mx, rowY(4 + j) + BASE * S.s, { col: C.mid })); });
  S.vhs = 1; await wait(REWMS); S.vhs = 0; off1(); flash(70);
  const span = pts[pts.length - 1][0] - pts[0][0], p0 = pts[0][0], t1 = now(), hs = marks ? hesitations(pts) : []; const markSaid = new Set();
  const off2 = layer(() => {
    const el = (now() - t1) * speed, at = p0 + el;
    text((speed < 1 ? 'SLOW > ' : 'PLAY > ') + tc(at), S.mx, BASE * S.s + S.lh, { col: C.hot }); text('SP', S.mx, rowY(S.N - 2) + BASE * S.s, { col: C.hot });
    /* the banner as it was, faint */
    drawBanner(bannerGeo(), -1, true);
    /* you */
    let last = pts[0], prev = null; ctx.fillStyle = C.mid;
    for (const p of pts) { if (p[0] > at) break; if (prev) { const ax = prev[1] * S.W, ay = prev[2] * S.H, bx = p[1] * S.W, by = p[2] * S.H, d = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (S.s * 2))); for (let k = 0; k <= d; k++) ctx.fillRect(snap(lerp(ax, bx, k / d)), snap(lerp(ay, by, k / d)), S.s, S.s); } prev = p; last = p; }
    ctx.fillStyle = C.hot; ctx.fillRect(snap(last[1] * S.W) - 2 * S.s, snap(last[2] * S.H) - 2 * S.s, 5 * S.s, 5 * S.s);
    hs.forEach((h, j) => { if (h[0] <= at) { text('X', h[1] * S.W, h[2] * S.H - S.lh * .4, { center: true, col: C.hot }); if (!markSaid.has(j)) { markSaid.add(j); tear(.4, 200); if (j < 2) sayNow(j === 0 ? 'Here.' : 'And here.', { after: 0 }); } } });
  });
  await wait(Math.min(span / speed, 30000) + 900); off2(); S.status = true; return true;
}
async function peak() {
  await say('I watched you before you said yes.'); const r = await choose(['Show me', 'Don’t'], { id: 'peak' });
  if (r.i === 1) { await say(['You remember.', 'So do I.']); return; }
  const ok = await rewind(1, false);
  if (!ok) { await say(['You remember.', 'So do I.']); return; }
  await say(['You were easier to read', 'before you knew.']);
  await say(['Again?', 'Slower.']); const r2 = await choose(['Again', 'Enough'], { id: 'again' });
  if (r2.i === 0) { await rewind(.5, true); } else await say('Fine.');
}

/* ---------- the verdict ---------- */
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
  ST.stage = 'verdict'; S.stay = null;
  /* the loose end, paid off if she can */
  if (ST.said.loose) { if (B.hand || B.trackpad) await say(['I said I’d tell you about your hand.'].concat(obsLine('hand') || []), { viz: obsViz('hand') }); else if (ST.moved) await say(['I said I’d tell you about your hand.', 'It moved ' + times(ST.moved) + ' when I told you to keep it still.']); else mem.loose = 'hand'; }
  const v = verdictOf(); clearLines();
  const T = TYPES[v.k];
  if (mem.name) await say([mem.name + '.', T.name + '.'], { pause: 1300, know: 2 }); else await say(T.name + '.', { know: 2 });
  await say(T.line);
  if (v.near) await say('You were almost ' + theType(v.near) + '.');
  if (PREV.type && PREV.type !== v.k) await say([theType(v.k).replace(/^t/, 'T') + ' now.', 'You tried.']);
  else if (PREV.type) await say(['Different answers.', 'Same hand.']);
  mem.type = v.k; mem.near = v.near; mem.seenQ = Object.assign(PREV.seenQ || {}, Object.fromEntries(ST.slides.map(s => [s.q, 1]))); save();
  /* she never explains; stay on it and she says so */
  const m0 = B.moves; await wait(9000); if (B.moves - m0 < 3) await say('You know why.');
  await say(['That’s all you get.', 'I have ' + words(S.count) + ' things.']);
  if (ST.decoys) await say('I didn’t need your answers.');
  document.getElementById('foot').classList.add('on');
  ST.stage = 'after'; after();
}
/* it doesn't end: every few minutes, one more line */
async function after() {
  while (true) {
    await wait(FAST ? 1500 : 150000 + Math.random() * 120000);
    if (V.busy) continue;
    const l = nextObs(); if (l) { S.count++; await say(l, { know: 1, viz: l.viz }); } else await say([cap(words(++S.count)) + '.', 'Still counting.']);
  }
}

/* ---------- forget me, give me my file ---------- */
document.getElementById('fFile').addEventListener('click', () => { tear(.4, 400); sayNow('No.').then(() => wait(900)).then(() => say('It’s mine.')); });
document.getElementById('fForget').addEventListener('click', async () => {
  if (ST.stage === 'forgetting') return; const prev = ST.stage; ST.stage = 'forgetting';
  await sayNow('Are you sure?'); const r = await choose(['Forget me', 'Keep me'], { id: 'forget' });
  if (r.i === 1) { await say('I was going to.'); ST.stage = prev; return; }
  mem.forgot = true; save(); clearLines(); S.notes.length = 0; S.count = 0; await bars(900); flash(90);
  await say('Done.'); await wait(FAST ? 200 : 4500); await say(obsLine('print'), { know: 1, viz: 'ident' }); ST.stage = prev;
});

/* ---------- next visit: what you owe her ---------- */
async function openers() {
  const lines = [];
  if (PREV.forgot) { await say('Have we met?'); await wait(1600); await say('We have.'); mem.forgot = false; save(); }
  if (PREV.comeBack === true) lines.push('You said you’d come back.'); else if (PREV.comeBack === false) lines.push(['You said you wouldn’t.', 'Yet.']);
  if (PREV.stayPromise === 1 && PREV.stayedMs > 6 * 60000) lines.push(['Five minutes, last time.', 'You stayed ' + dur(PREV.stayedMs) + '.']);
  if (streak >= 2) lines.push(['Day ' + words(streak) + '.', 'I didn’t ask you to come.']); else if (missedDay) lines.push(['You missed one.', 'I noticed.']);
  if (PREV.type && PREV.near) lines.push(['You were almost ' + theType(PREV.near) + '.', 'Try again?']); else if (PREV.type) lines.push(TYPES[PREV.type].name + ', last time.');
  if (PREV.loose === 'hand' && (B.hand || B.trackpad)) { lines.push(['I said I’d tell you about your hand.'].concat(obsLine('hand') || [])); mem.loose = null; }
  for (const l of lines.slice(0, 3)) await say(l);
}

/* ---------- the visit ---------- */
async function main() {
  flood(1300); await wait(650);
  const ck = await banner(); ST.ck = ck; ST.stage = 'flow'; S.status = true;
  await say(cookieLine(ck), { know: 1 });
  await say({ t: 'I’ll call you ' + ID + '.', say: 'I’ll call you ' + ID_SPOKEN + '.' }, { viz: 'ident' });
  if (VISIT > 1) await openers();
  const free = FREE_ORDER.map(id => [id, obsLine(id)]).find(x => x[1]);
  if (free) { ST.used.add(free[0]); await say('One for free.'); await say(free[1], { know: 1, viz: obsViz(free[0]) }); }
  await spend({ force: true, fast: true });
  await say('Your turn.');
  /* the deal */
  await say('How much will you give me?'); const tier = await choose(['Little', 'Some', 'Everything'], { id: 'tier', deco: (i, r, on, gone) => { const u = S.s, c = 5 * u, w = 3 * c + 2 * 2 * u, x0 = r.x + r.w - w - 4 * u, y = r.y + r.h / 2 - c / 2;
    for (let k = 0; k < 3; k++) { const col = on ? C.bg : gone ? C.faint : C.ink; if (k <= i) vr(x0 + k * (c + 2 * u), y, c, c, col); else vframe(x0 + k * (c + 2 * u), y, c, c, col); } } }); ST.tier = tier.i; mem.tier = tier.i; save();
  await say([['Little.', 'Sure.'], ['Some.', 'Okay.'], ['Everything.', 'Remember you said that.']][tier.i]);
  S.count = knownAtStart(); await say('I have ' + words(S.count) + ' things on you already.', { viz: 'blocks' });
  await say('How long will you stay?'); const stay = await choose(['One minute', 'Five', 'As long as you want'], { id: 'stay' }); ST.stay = stay.i; ST.stayT0 = here(); mem.stayPromise = stay.i; save(); if (stay.i < 2) S.stay = { limit: stay.i === 0 ? 60000 : 300000, t0: here() };
  /* shared start */
  await sayYes(); await between();
  await yourHand(); await between();
  await LOOSE();
  await holdStill(); await between();
  /* split 1 */
  for (const step of pickPool(ST.tier)) { await step(); await between(); }
  if (ST.tier === 2) await say(['Everything, you said.', 'That includes your face.']);
  else if (ST.tier === 0 && ST.gave > 6) await say(['Little, you said.', 'You’ve given me ' + words(ST.gave) + ' things.']);
  /* everyone */
  await lookedAt(); await between();
  /* split 3 */
  if (ST.refused >= 2) await shutOut(); else if (ST.backtracks >= 3) await hesitant(); else await straight();
  await PROMISES.back();
  await say('Two more.');
  await lookAtMe();
  if (ST.tier === 2) { await say('Your name.'); const n = await typeIn({ id: 'name' }); if (n.text) { mem.name = n.text.slice(0, 40); save(); took(); await bars(); } }
  await peak();
  await verdict();
}
/* the slides remember their labels for later lines */
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(() => main()).catch(e => { console.error(e); });
window.__her = { ST, S, B, MO, mem, V, UI, verdictOf };
