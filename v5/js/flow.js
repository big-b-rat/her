/* her 5: only the first two minutes. Silence while you look for your own hand. Then the others, then you, then the voice. Then nothing. */
'use strict';
const until = (f, max) => new Promise(res => { const t0 = now(); const iv = setInterval(() => { if (safe(f, false) || (max && now() - t0 > max)) { clearInterval(iv); res(); } }, 150); });
const ST = { used: new Set(), firstT: null };
[ID, ua, tz, langs, screen.width + 'x' + screen.height, 'dpr ' + devicePixelRatio, nav.hardwareConcurrency && nav.hardwareConcurrency + ' cores', cSig, VISIT + ' visit', new Date().toString().slice(0, 24)].forEach(fileAdd);
S.status = false;
const voiceName = () => V.voice ? V.voice.name.replace(/\s*\(.*\)\s*/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+Online.*$/, '').trim() : '';

async function main() {
  /* silence. She waits until she has a voice, you've been looking a while, and you're in the middle of moving */
  await until(() => V.unlocked && here() > (FAST ? 400 : 10000) && (moving(500) || here() > 45000));
  await until(() => CR.done && (!CR.ok || CR.here !== null), FAST ? 200 : 5000);
  ST.firstT = here();
  /* the others. Only if the numbers are real */
  if (CR.ok && CR.before !== null) {
    const n = CR.before, h = CR.here || 0;
    if (n === 0) await say(['No one has moved through here before you.', h ? (h === 1 ? 'One other is here right now.' : cap(words(h)) + ' others are here right now.') : 'You’re the first.']);
    else await say([cap(words(n)) + (n === 1 ? ' person has' : ' people have') + ' moved through here before you.',
      h === 0 ? 'None of them are here right now.' : h === 1 ? 'One of them is here right now.' : cap(words(h)) + ' of them are here right now.']);
    await until(() => !V.busy && now() - V.lastEnd > (FAST ? 100 : 7000) && moving(800), FAST ? 300 : 20000);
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
  await until(() => !V.busy && now() - V.lastEnd > (FAST ? 100 : 6000), FAST ? 300 : 15000);
  const n = voicesNow().length, nm = voiceName();
  if (n > 1) await say(['Your ' + device + ' has ' + (n < 100 ? words(n) : n0(n)) + ' voices.', 'This is one of them.'].concat(nm ? ['It’s called ' + nm + '.'] : []), { know: 1 });
}
(document.fonts && document.fonts.load ? document.fonts.load('16px VT323').catch(() => {}) : Promise.resolve()).then(main).catch(e => console.error(e));
window.__her = { ST, S, V, CR };
