/* her 5. Silence while you look for your own hand. The others, then you, then the voice.
   Then she asks, and there are no buttons: whatever you do next is the answer.
   Then the dark closes in, she asks you to hold still, and she tells you about the camera. Then she stays. */
'use strict';
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { if (safe(f, false) || (max && now() - t0 > max)) { clearInterval(iv); res(); } }, 120); });
const ST = { firstT: null, hidAt: 0, stage: 'quiet' };
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.status = false;
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';
const F = ms => FAST ? Math.min(ms, 400) : ms;
/* she keeps her own time. She never waits for you; she only likes to start while you're moving */
async function gap(ms) { await until(() => !V.busy && now() - V.lastEnd > F(ms), F(ms) + 20000); await until(() => moving(400), F(2500)); }
function ago(ts) { const m = Math.round((Date.now() - new Date(ts).getTime()) / 60000);
  if (m < 2) return 'a minute ago'; if (m < 60) return words(m) + ' minutes ago'; const h = Math.round(m / 60); if (h < 24) return (h === 1 ? 'an hour' : words(h) + ' hours') + ' ago';
  const d = Math.round(h / 24); return d === 1 ? 'yesterday' : words(d) + ' days ago'; }
bus.on('hide', () => { ST.hidAt = now(); });
bus.on('resist', () => { if (ST.stage === 'box' && !ST.saidResist) { ST.saidResist = true; sayNow('There’s nowhere to go.'); } });

/* ---------- she asks; no buttons ---------- */
async function alone() {
  await say('Are you alone?');
  const m0 = CR.moved, t0 = now(); await wait(F(7000));
  const moved = CR.moved - m0, left = ST.hidAt > t0;
  await say([left ? 'You left.' : moved < 4 ? 'Your hand went still.' : 'Your hand kept moving.', 'That’s an answer.']);
}
async function stopMe() {
  await say(['If you want me to stop,', 'stay still.']);
  const m0 = CR.moved; await wait(F(9000));
  if (CR.moved - m0 > 3) await say(['Your hand moved.', 'So I won’t.']);
  else { await say('Good.'); await wait(F(2500)); await say('I didn’t say I would.'); }
}
async function whichOne() {
  CR.pick = null; CR.asking = true;
  await say('Which one is you?');
  await until(() => CR.pick, F(14000)); CR.asking = false; const p = CR.pick;
  if (!p) return say(['You didn’t pick one.', 'The one following you is you.', 'Five seconds ago.']);
  if (p.kind === 'me') return say(['That one.', 'And the one following it.', 'That’s you five seconds ago.']);
  if (p.kind === 'delayed') return say(['That’s you,', 'five seconds ago.']);
  if (p.kind === 'live') return say(['That’s someone else.', 'They’re here now.']);
  if (p.kind === 'ghost' && p.mine) return say(['That’s you,', ago(p.at) + '.']);
  if (p.kind === 'ghost') return say(['That’s someone else.', 'They were here ' + ago(p.at) + '.']);
}

/* on a phone there's no pointer to find. Someone else's finger touches your screen instead */
async function notYou() {
  const t0 = now(); await until(() => CR.otherTouchAt > t0 && !V.busy, F(30000));
  if (CR.otherTouchAt > t0) { await say('That wasn’t you.'); await gap(3000); }
  const e0 = now(); await until(() => CR.echoAt > e0 && !V.busy, F(25000));
  if (CR.echoAt > e0) await say(['That was.', 'Five seconds ago.']);
}

/* ---------- the visit ---------- */
async function main() {
  /* silence. She waits until she has a voice, you've been looking a while, and you're in the middle of moving */
  await until(() => V.unlocked && here() > F(10000) && (moving(500) || here() > 40000));
  await until(() => CR.done && (!CR.ok || CR.here !== null), F(4000));
  ST.firstT = here(); ST.stage = 'talk';
  /* the others, only if the numbers are real */
  if (CR.ok && CR.before !== null) {
    const n = CR.before, h = CR.here || 0;
    if (n === 0) await say(['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
    else await say([cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.',
      h === 0 ? 'None of them are here right now.' : h === 1 ? 'One of them is here right now.' : cap(words(h)) + ' of them are here right now.']);
    await gap(5000);
  }
  /* then you */
  const hNow = nowH(); let l;
  if (hNow >= 22 || hNow < 5) l = 'It’s ' + hm() + ' at night where you are.';
  else if (X.charging === true) l = 'You’re near a wall.';
  else if (obsLine('back')) l = obsLine('back');
  else if (obsLine('ref')) l = obsLine('ref');
  else l = obsLine('day');
  await say(l, { know: 1 });
  /* then the voice */
  await gap(5000);
  const n = voicesNow().length, nm = voiceName();
  if (n > 1) await say(['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : []), { know: 1 });
  /* then she asks */
  await gap(6000); await alone();
  await gap(5000); if (CR.touch) await notYou(); else await whichOne();
  await gap(6000); await stopMe();
  /* what happens to your hand */
  if (CR.ok) { await gap(5000); await say(['When you go,', 'your hand stays here.', 'The next one will see it.']); }
  /* the dark closes in */
  ST.stage = 'box'; closeIn(F(45000));
  await wait(F(30000));
  /* hold still */
  await until(() => !V.busy, F(15000)); await say(['Hold still.', 'Ten seconds.']);
  const m0 = CR.moved; await wait(F(10000)); const moved = CR.moved - m0;
  await say(moved > 3 ? ['You moved ' + words(moved) + ' times.', 'You couldn’t help it.'] : 'Good.');
  await gap(4000);
  const cam = obsLine('camera'); if (cam) await say(cam, { know: 2 });
  ST.stage = 'stay';
  /* then she stays. Now and then she counts */
  let k = 0;
  while (true) { await wait(F(120000 + Math.random() * 90000)); if (!V.busy) await say([cap(words(++k)) + '.', 'Still counting.']); }
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(main).catch(e => console.error(e));
window.__her = { ST, S, V, CR };
