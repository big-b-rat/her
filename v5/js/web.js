/* the browser around her: the tab, your history, your clipboard, the print dialog, the whole screen, leaving */
'use strict';
const WEB = { title: 'her', backs: 0, away: null, awayIv: null, faceIcon: false, copies: 0, log: [], fullAt: -1e9, stays: 0 };
const setTitle = t => { try { document.title = t; } catch (e) {} };
/* what she has on you so far, in her words. She prints it if you ask */
function remember(slug, line) { WEB.log.push(line); }

/* a message, hidden where browsers keep where you've been. Hold the back button and it reads from the top:
   each line is a page in your history, made before she says a word */
const SECRET = [['you-came-to-look', 'You came to look at a page.'], ['it-looked-back', 'The page looked back.'], ['every-page-does', 'Every page does.'], ['this-one-told-you', 'This one told you.']];
async function hideSecret() {
  for (let i = SECRET.length - 1; i >= 0; i--) { setTitle(SECRET[i][1]); try { history.replaceState({ k: i }, '', '#' + SECRET[i][0]); } catch (e) {} await new Promise(r => setTimeout(r, 340)); try { history.pushState({ k: -1 }, '', location.pathname + location.search); } catch (e) {} }
  setTitle(WEB.title);
}
addEventListener('popstate', e => { const k = e.state && typeof e.state.k === 'number' ? e.state.k : -1; setTitle(k >= 0 ? SECRET[k][1] : WEB.title); WEB.backs++; bus.emit('back', WEB.backs); });

/* while you're somewhere else, the tab keeps time: the second you left, then every second since */
const hms = () => { const d = new Date(); return hm(d) + ':' + p2(d.getSeconds()); };
bus.on('hide', () => { if (typeof ST === 'undefined' || ST.stage === 'page') return; WEB.away = now(); setTitle('You left at ' + hms());
  clearInterval(WEB.awayIv); WEB.awayIv = setInterval(() => { const s = Math.round((now() - WEB.away) / 1000); if (s < 4) return;
    setTitle(typeof camLive === 'function' && camLive() && s % 6 < 3 ? 'I can still see you' : s + ' seconds without you'); }, 1000); });
bus.on('show', () => { clearInterval(WEB.awayIv); WEB.away = null; setTitle(WEB.title); });
/* the tab icon pulses while she speaks. Later, it is you */
const ICON = on => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#07000a"/><rect x="' + (on ? 1 : 2) + '" y="' + (on ? 1 : 2) + '" width="' + (on ? 6 : 4) + '" height="' + (on ? 6 : 4) + '" fill="' + (on ? '#ffc4e2' : '#ff2e8e') + '"/></svg>');
const iconEl = (() => { let l = document.querySelector('link[rel="icon"]'); if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); } return l; })();
let iconOn = false; setInterval(() => { if (WEB.faceIcon) return; const want = V.busy && !V.asleep ? !iconOn : false; if (want !== iconOn) { iconOn = want; iconEl.href = ICON(iconOn); } }, 380);
const icv = document.createElement('canvas'); icv.width = icv.height = 16;
setInterval(() => { if (!WEB.faceIcon || typeof camLive !== 'function' || !camLive()) return; try { const x = icv.getContext('2d', { willReadFrequently: true }), m = Math.min(cbuf.width, cbuf.height); x.drawImage(cbuf, (cbuf.width - m) / 2, (cbuf.height - m) / 2, m, m, 0, 0, 16, 16);
  const im = x.getImageData(0, 0, 16, 16), d = im.data; for (let i = 0; i < d.length; i += 4) { const on = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 > ([.35, .6, .45, .7][((i >> 2) + (i >> 6)) & 3]); d[i] = on ? 255 : 7; d[i + 1] = on ? 46 : 0; d[i + 2] = on ? 142 : 10; d[i + 3] = 255; }
  x.putImageData(im, 0, 0); iconEl.href = icv.toDataURL(); } catch (e) {} }, 800);

/* your clipboard: the next thing you paste, anywhere, is from her */
function leaveNote(text) { try { return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } }
/* and what you copy from her is not what you get */
document.addEventListener('copy', e => { WEB.copies++;
  const lines = ['She let you take this at ' + hm() + '. She kept everything else.', 'This is not what you copied. She knows what you wanted.', 'You keep trying to take things from her. ' + hm() + '.'];
  try { e.clipboardData.setData('text/plain', lines[Math.min(WEB.copies - 1, lines.length - 1)]); e.preventDefault(); } catch (err) {} bus.emit('copied', WEB.copies); });

/* the print dialog: its preview is not this page. It is what she has on you, in the small print pages come with */
function printYou() { const el = document.getElementById('print'), d = new Date(), esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  el.innerHTML = '<h1>her</h1><p>What she has on you. ' + esc(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + ', ' + esc(hms()) + '.</p><ol>' + WEB.log.map(l => '<li>' + esc(l) + '</li>').join('') + '</ol>' +
    '<p class="small">TERMS OF YOUR VISIT. By staying, you agreed. By moving, you were recorded. Your hand is kept, and shown to the next one. You may leave at any time. Leaving does not undo it. ' + esc(ID) + '</p>';
  try { window.print(); } catch (e) {} }
addEventListener('afterprint', () => bus.emit('printed'));

/* the whole screen */
const canFull = () => !!(document.documentElement.requestFullscreen);
function goFull() { try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
document.addEventListener('fullscreenchange', () => { WEB.fullAt = now(); bus.emit(document.fullscreenElement ? 'fullIn' : 'fullOut'); });

/* the browser asks, for her: leave site? If you stay, she has something to say about it */
addEventListener('beforeunload', e => { if (FAST) return; e.preventDefault(); e.returnValue = ''; setTimeout(() => { if (!document.hidden) { WEB.stays++; bus.emit('stayed', WEB.stays); } }, 900); });
