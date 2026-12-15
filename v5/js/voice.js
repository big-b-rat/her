/* her voice: the device's own female voice. A line is a few short beats; each beat appears only as she says it, word by word */
'use strict';
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const V = { voice: null, asleep: false, busy: false, q: [], unlocked: false, lastEnd: 0, silent: !synth, said: [] };
const srEl = document.getElementById('sr');
function pickVoice() { if (!synth) return; const vs = safe(() => synth.getVoices(), []); if (vs.length) X.voices = vs;
  const want = ['Samantha', 'Karen', 'Moira', 'Tessa', 'Serena', 'Google UK English Female', 'Microsoft Libby', 'Microsoft Sonia', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Google US English'];
  let v = null; for (const n of want) { v = vs.find(x => x.name.indexOf(n) === 0); if (v) break; } if (!v) v = vs.find(x => /^en/i.test(x.lang)) || vs[0] || null; V.voice = v; }
if (synth) { pickVoice(); try { synth.addEventListener('voiceschanged', pickVoice); } catch (e) {} }
/* iPhones only let a page speak after a tap; call this inside one */
/* iPhones only let a page speak from inside the end of a tap, and only count a real utterance.
   So the tap speaks one, almost silently; she counts as unlocked only once it has actually started. If it never starts, the next tap tries again */
function unlockVoice() { if (!synth || V.unlocked || V.trying) return; pickVoice();
  try { synth.cancel(); const u = new SpeechSynthesisUtterance('mm'); if (V.voice) { u.voice = V.voice; u.lang = V.voice.lang; } u.volume = .01; u.rate = 1.4;
    V.trying = true; u.onstart = () => { V.unlocked = true; }; u.onend = u.onerror = () => { V.trying = false; };
    setTimeout(() => { V.trying = false; }, 1500); synth.speak(u); if (synth.paused) synth.resume(); } catch (e) { V.trying = false; } }

const PAUSE = 1000;
const beatsOf = x => (Array.isArray(x) ? x : [x]).filter(Boolean).map(b => typeof b === 'string' ? { t: b } : b);
function waitAwake() { return new Promise(r => { const f = () => { if (!V.asleep) r(); else setTimeout(f, 200); }; f(); }); }

function speakBeat(L, i, b) {
  return new Promise(res => {
    let started = false, done = false, to = null;
    const finish = () => { if (done) return; done = true; clearTimeout(to); reveal(L, i, 1e9); res(); };
    const silent = () => { bus.emit('beat', b.t); showBeat(L, i); const ws = b.t.split(' '); let k = 0, n = 0;
      const step = () => { if (done) return; n += ws[k].length + 1; reveal(L, i, n); k++; if (k >= ws.length) { to = setTimeout(finish, 250); return; } to = setTimeout(step, FAST ? 20 : 90 + ws[k - 1].length * 45); };
      step(); };
    if (V.silent || !synth || b.silent) { silent(); return; }
    try {
      const u = new SpeechSynthesisUtterance(b.say || b.t);
      if (V.voice) { u.voice = V.voice; u.lang = V.voice.lang; } else u.lang = 'en-GB';
      u.rate = b.rate || .8; u.pitch = .9;
      u.onstart = () => { started = true; bus.emit('beat', b.t); showBeat(L, i); reveal(L, i, b.say ? 1e9 : Math.min(b.t.indexOf(' ') < 0 ? b.t.length : b.t.indexOf(' '), b.t.length)); };
      u.onboundary = e => { if (!started || b.say || typeof e.charIndex !== 'number') return; bus.emit('word'); const nx = b.t.indexOf(' ', e.charIndex + 1); reveal(L, i, nx < 0 ? b.t.length : nx); };
      u.onend = finish; u.onerror = () => { if (!started) { silent(); } else finish(); };
      to = setTimeout(() => { if (!started) silent(); else finish(); }, 3500 + b.t.length * 110);
      synth.speak(u);
    } catch (e) { silent(); }
  });
}
/* the queue: flow lines wait their turn; urgent ones jump ahead of anything not yet started */
async function runQueue() {
  if (V.busy) return; V.busy = true;
  while (V.q.length) {
    if (V.asleep) await waitAwake();                        /* between lines, she waits for you */
    const job = V.q.shift();
    /* when she is about to tell you something she knows, her file fills the screen first */
    if (job.o.know) { clearLines(); const big = job.o.know === 2; flood(big ? 2800 : 1600); await wait(big ? 1300 : 520); if (big) flash(90); }
    const L = newLine(job.beats.map(b => b.t), job.o); S.viz = job.o.viz ? { id: job.o.viz, t0: 0 } : null;
    srEl.textContent = job.beats.map(b => b.t).join(' ');
    V.said.push(job.beats.map(b => b.t).join(' | '));
    for (let i = 0; i < job.beats.length; i++) {
      if (V.asleep) await waitAwake();
      await speakBeat(L, i, job.beats[i]);
      if (V.asleep && V.cut) { await waitAwake(); i--; continue; }        /* cut off (a phone, or the page closing): say it again */
      if (i < job.beats.length - 1) await wait(job.o.pause || PAUSE);
    }
    V.lastEnd = now(); pinLine(L); bus.emit('said', job.beats.map(b => b.t)); job.res(L);
    await wait(job.o.after === undefined ? 900 : job.o.after);
  }
  V.busy = false;
}
function say(x, o) { const beats = beatsOf(x); if (!beats.length) return Promise.resolve(null);
  return new Promise(res => { V.q.push({ beats, o: o || {}, res }); runQueue(); }); }
function sayNow(x, o) { const beats = beatsOf(x); if (!beats.length) return Promise.resolve(null);
  return new Promise(res => { V.q.unshift({ beats, o: o || {}, res }); runQueue(); }); }
function hush() { V.q.length = 0; if (synth) try { synth.cancel(); } catch (e) {} }

/* she stops when she can't be seen */
/* on a computer, leaving the tab doesn't cut her off: she finishes the line. A phone silences her itself */
function sleepV(soft) { if (V.asleep) return; V.asleep = true; V.cut = !(soft === true && !coarse); if (V.cut && synth) { try { synth.cancel(); } catch (e) {} } }
function wakeV() { V.asleep = false; }
document.addEventListener('visibilitychange', () => { document.hidden ? sleepV(true) : wakeV(); });
addEventListener('pagehide', sleepV); addEventListener('beforeunload', sleepV);
setInterval(() => { if (!screenAlive() && !document.hidden) sleepV(); else if (!document.hidden && V.asleep && screenAlive()) wakeV(); }, 400);

/* from a tab you can't see: she goes on talking, slowly, one thing after another, for as long as you're gone. Only on a computer */
const AWAYV = { timer: 0, said: 0, on: false };
function awayStart(lines, gapMs) { if (!synth || !V.unlocked || coarse) return; AWAYV.said = 0; AWAYV.on = true; let i = 0;
  const one = (beats, k, done) => { if (k >= beats.length || !AWAYV.on) return done(); try { const u = new SpeechSynthesisUtterance(beats[k]); if (V.voice) { u.voice = V.voice; u.lang = V.voice.lang; } u.rate = .62; u.pitch = .85; let ended = false; const nx = () => { if (ended) return; ended = true; AWAYV.timer = setTimeout(() => one(beats, k + 1, done), 1200); }; u.onend = nx; u.onerror = nx; setTimeout(nx, 9000); synth.speak(u); } catch (e) { done(); } };
  const next = () => { if (!AWAYV.on || !document.hidden) return; const beats = lines[Math.min(i++, lines.length - 1)]; one(beats, 0, () => { AWAYV.said++; AWAYV.timer = setTimeout(next, i > lines.length ? gapMs * 2.2 : gapMs); }); };
  next(); }
function awayStop() { AWAYV.on = false; clearTimeout(AWAYV.timer); return AWAYV.said; }
