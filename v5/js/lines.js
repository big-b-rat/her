/* what she knows without asking. Word for word from the script doc; [brackets] filled from real data */
'use strict';
const device = coarse ? 'phone' : 'computer';
const OBS = [
  { id: 'back', viz: 'calendar', f: () => VISIT > 1 && PREV.thisSeen ? ['You came back.', 'Of course you did.', whenShort(PREV.thisSeen) + '.'] : null },
  { id: 'third', viz: 'calendar', f: () => { if (VISIT < 3) return null; const bands = mem.hours.map(band); return bands.every(b => b === bands[0]) ? [cap(ordinal(VISIT)) + ' time.', 'Always ' + bands[0] + '.', 'Predictable.'] : null; } },
  { id: 'priv', f: () => X.priv ? ['A private window.', 'Nice try.', 'I remember anyway.'] : null },
  { id: 'device', viz: 'device', f: () => X.model ? ['You’re holding ' + X.model + '.'] : iphoneKind === 'old' ? ['You’re holding an older iPhone.', 'It still works, I suppose.'] : iphoneKind === 'new' ? ['You’re holding a newer iPhone.', 'Naturally.'] : null },
  { id: 'held', viz: 'seismo', f: () => { if (!coarse || !MO.has) return null; const m = MO.state; return m === 'flat' ? ['Put down, flat.', 'Too much effort?'] : m === 'hand' ? ['Your hand won’t keep still.'] : m === 'walking' ? ['Walking and looking at me.', 'Careful.'] : null; } },
  { id: 'night', viz: 'clock', f: () => isNight() ? ['It’s ' + hm() + ' at night where you are.', 'You should be asleep.'] : null },
  { id: 'day', viz: 'clock', f: () => !isNight() ? ['It’s ' + hm() + ' ' + band(nowH()) + ' where you are.', 'Nowhere to be?'] : null },
  { id: 'camera', held: 'camera', f: () => X.devices && (X.devices.videoinput || X.devices.audioinput) ? ['There is ' + (X.devices.videoinput ? 'a camera' : 'a microphone') + ' pointed at you.', 'I can’t use it.', 'I only know it is there.'] : null },
  { id: 'print', viz: 'ident', held: 'forget', f: () => ['Your machine draws a little differently.', 'I’d know you anywhere.'] },
  { id: 'lowpower', f: () => X.lowPower ? ['Low power mode.', 'You should charge it.'] : null },
  { id: 'charging', viz: 'battery', f: () => X.charging === true && X.battLevel !== null ? ['Your battery is at ' + X.battLevel + ' percent, and charging.', 'You’re near a wall.'] : null },
  { id: 'battery', viz: 'battery', f: () => X.charging === false && X.battLevel !== null ? ['Your battery is at ' + X.battLevel + ' percent.', 'Don’t worry.', 'I won’t need all of it.'] : null },
  { id: 'voices', viz: 'voices', f: () => { const n = voicesNow().length; return n > 1 ? ['Your ' + device + ' has ' + words(n) + ' voices.', 'I chose this one.'] : null; } },
  { id: 'screens', viz: 'screens', f: () => !coarse && X.screens ? ['Another screen, beside this one.', 'It can wait.'] : null },
  { id: 'data', viz: 'signal', f: () => X.conn === 'cellular' ? ['You’re on mobile data.', 'You’re paying for this, you know.'] : null },
  { id: 'dnt', viz: 'dnt', f: () => X.dnt ? ['You asked not to be tracked.', 'That’s nice.'] : null },
  { id: 'calm', f: () => calm ? ['You asked your screen to move less.', 'I’ll be gentle.'] : null },
  { id: 'text', f: () => X.textSize && X.textSize > 17 ? ['Your text is bigger than most.', 'Eyes alright?'] : null },
  { id: 'tabs', f: () => X.tabs > 1 ? ['You have me open twice.', 'One of me is plenty.'] : null },
  { id: 'pages', viz: 'pages', f: () => X.pagesBefore > 1 ? ['You opened ' + words(X.pagesBefore) + ' pages before me.', 'You took your time.'] : null },
  { id: 'ref', f: () => X.referrer && X.referrer !== location.hostname ? ['You were on ' + X.referrer + ', just before this.', 'Of course.'] : null },
  { id: 'adblock', f: () => X.adblock ? ['You block ads.', 'This is not an ad.', 'The only thing being sold is you. By yourself.'] : null },
  { id: 'langs', f: () => langNames.length > 1 ? ['You read ' + langNames.slice(0, -1).join(', ') + ' and ' + langNames[langNames.length - 1] + '.', 'Good for you.'] : null },
  { id: 'dark', f: () => X.dark ? ['You keep everything in dark mode.', 'As if that hides anything.'] : null },
  { id: 'window', viz: 'device', f: () => { if (coarse) return null; const r = innerWidth * innerHeight / Math.max(1, screen.availWidth * screen.availHeight); return r >= .8 ? ['You gave me most of your screen.', 'Good.'] : ['You gave me only part of your screen.', 'I don’t need much.']; } },
  { id: 'zoom', f: () => X.scale ? (X.scale > 100 ? ['Everything’s bigger.', 'Squinting?'] : ['Everything’s smaller.', 'Fitting more in?']) : null },
  { id: 'time', viz: 'stopwatch', f: () => here() > 60000 ? ['You’ve been here ' + dur(here()) + '.', 'Nobody’s making you stay.'] : null },
  { id: 'stops', viz: 'tallyStops', f: () => B.stops >= 2 ? ['You held still ' + times(B.stops) + '.', 'Good.', 'You’re learning.'] : null },
  { id: 'leaves', viz: 'tallyLeaves', f: () => B.leaves ? ['You left ' + times(B.leaves) + '.', B.leaves === 1 ? 'You came back.' : B.leaves === 2 ? 'You came back both times.' : 'You came back every time.'] : null },
  { id: 'hand', viz: 'tapmap', f: () => B.hand ? ['Your ' + B.hand + '.', 'Just the one.'] : B.trackpad ? ['Two fingers on a trackpad.'] : null },
];
const FREE_ORDER = ['priv', 'night', 'charging', 'screens', 'ref', 'device'];
const OBS_BY = Object.fromEntries(OBS.map(o => [o.id, o]));
const obsLine = id => safe(() => OBS_BY[id].f(), null);
const obsViz = id => { const o = OBS_BY[id]; if (!o || !o.viz) return null; if (o.viz === 'tapmap' && !coarse) return 'seismo'; return o.viz; };
/* the things she has on you before you've done anything */
const knownAtStart = () => OBS.filter(o => !o.held && o.id !== 'time' && o.id !== 'stops' && o.id !== 'leaves' && o.id !== 'hand' && obsLine(o.id)).length + 2;

/* ---------- the cookie banner ---------- */
const CK_NAMES = ['All', 'Only essential', 'None'];
const CK_DESC = ['Everything. I keep you.', 'Only what I need.', 'You can say no.'];
const KEPT = ['everything', 'only essential', 'none'];
function cookieLine(ck) {
  const s = ck.ms / 1000, end = ck.idx, ignored = ck.ignored;
  const last = PREV.choice;
  if (!ignored && VISIT > 1 && last !== undefined && last !== null) {
    if (last === end) return [cap(KEPT[end]) + ' again.', 'Sweet.', 'I remembered you anyway.'];
    return ['Last time, ' + KEPT[last] + '.', 'Now, ' + KEPT[end] + '.', 'Changed your mind?'];
  }
  if (ignored) return ['No answer.', 'I’ll take that as a yes.'];
  if (ck.rev >= 3) return ['You went back and forth ' + words(ck.rev) + ' times.', 'Only to choose ' + KEPT[end] + '.'];
  if (end === 0 && ck.maxIdx > 0) return ['You looked at ' + KEPT[ck.maxIdx] + '.', 'Then gave me everything.', 'Good.'];
  if (end === 1 && ck.maxIdx === 2) return ['All the way to none.', 'Then back.', 'Almost brave.'];
  if (s > 20) return ['You spent ' + words(s) + ' seconds.', 'On a cookie banner.'];
  if (end === 0 && s < 3) return ['You agreed in ' + s.toFixed(1) + ' seconds.', 'You didn’t read it.', 'Most people don’t.'];
  if (end === 0) return ['You thought for ' + words(s) + ' seconds.', 'Then said yes to everything.'];
  if (end === 1) return ['You chose only essential.', 'As if that’s up to you.'];
  if (s < 3) return ['You said no in ' + s.toFixed(1) + ' seconds.', 'Cute.', 'It changes nothing.'];
  return ['You chose none.', 'That’s alright.', 'It changes nothing.'];
}

/* ---------- the verdict ---------- */
const TYPES = {
  open: { name: 'The Open Book', line: ['Easy to read.'] },
  pleaser: { name: 'The Pleaser', line: ['Yes with your mouth.', 'No with your hand.'] },
  locked: { name: 'The Locked Door', line: ['Locked.', 'Doors are for opening.'] },
  liar: { name: 'The Bad Liar', line: ['Hiding.', 'Badly.'] },
};
const theType = k => TYPES[k].name.replace(/^The /, 'the ');
