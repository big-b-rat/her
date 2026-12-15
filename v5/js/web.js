/* the browser around her: the tab's title and icon, your history, the address, your clipboard, leaving */
'use strict';
const WEB = { title: 'her', backs: 0, pushed: 0, away: null, awayIv: null, faceIcon: false, copies: 0 };
const setTitle = t => { try { document.title = t; } catch (e) {} };
/* the tab says what she is saying, as she says it */
bus.on('beat', t => { if (!document.hidden) setTitle(t); });
bus.on('said', () => { setTimeout(() => { if (!document.hidden && !V.busy) setTitle(WEB.title); }, 1800); });
/* while you're somewhere else, the tab keeps time: the second you left, then every second since */
const hms = () => { const d = new Date(); return hm(d) + ':' + p2(d.getSeconds()); };
bus.on('hide', () => { if (typeof ST === 'undefined' || ST.stage === 'quiet') return; WEB.away = now(); setTitle('you left at ' + hms());
  clearInterval(WEB.awayIv); WEB.awayIv = setInterval(() => { const s = Math.round((now() - WEB.away) / 1000); if (s < 4) return;
    setTitle(typeof camLive === 'function' && camLive() && s % 6 < 3 ? 'I can still see you' : s + ' seconds without you'); }, 1000); });
bus.on('show', () => { clearInterval(WEB.awayIv); WEB.away = null; setTitle(WEB.title); });
/* the tab icon pulses while she speaks. Later, it is you */
const ICON = on => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#07000a"/><rect x="' + (on ? 1 : 2) + '" y="' + (on ? 1 : 2) + '" width="' + (on ? 6 : 4) + '" height="' + (on ? 6 : 4) + '" fill="' + (on ? '#ffc4e2' : '#ff2e8e') + '"/></svg>');
const iconEl = (() => { let l = document.querySelector('link[rel="icon"]'); if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); } return l; })();
let iconOn = false; setInterval(() => { if (WEB.faceIcon) return; const want = V.busy && !V.asleep ? !iconOn : false; if (want !== iconOn) { iconOn = want; iconEl.href = ICON(iconOn); } }, 380);
const icv = document.createElement('canvas'); icv.width = icv.height = 16;
setInterval(() => { if (!WEB.faceIcon || typeof camLive !== 'function' || !camLive()) return; try { const x = icv.getContext('2d', { willReadFrequently: true }); x.drawImage(cbuf, 8, 0, 48, 48, 0, 0, 16, 16);
  const im = x.getImageData(0, 0, 16, 16), d = im.data; for (let i = 0; i < d.length; i += 4) { const on = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 > ([.35, .6, .45, .7][((i >> 2) + (i >> 6)) & 3]); d[i] = on ? 255 : 7; d[i + 1] = on ? 46 : 0; d[i + 2] = on ? 142 : 10; d[i + 3] = 255; }
  x.putImageData(im, 0, 0); iconEl.href = icv.toDataURL(); } catch (e) {} }, 800);
/* each thing she learns becomes a page in your history: the address says it short, the title says it her way */
function remember(slug, title) {
  try { const t = document.title; setTitle(title); history.pushState({ her: ++WEB.pushed }, '', '#' + slug); setTitle(t); } catch (e) {}
}
addEventListener('popstate', () => { WEB.backs++; bus.emit('back', WEB.backs); });
/* she leaves a note in your clipboard. You find it the next time you paste */
function leaveNote() { const m = Math.max(1, Math.round(here() / 60000)), text = 'You were with her at ' + hm() + ' ' + band(nowH()) + ', for ' + plural(m, 'minute') + '. She kept your hand.';
  try { return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } }
/* and what you copy from her is not what you get */
document.addEventListener('copy', e => { WEB.copies++;
  const lines = ['You copied this from her at ' + hm() + '. She noticed.', 'This is not what you copied. ' + hm() + '.', 'You keep trying to take things. ' + hm() + '.'];
  try { e.clipboardData.setData('text/plain', lines[Math.min(WEB.copies - 1, lines.length - 1)]); e.preventDefault(); } catch (err) {} bus.emit('copied', WEB.copies); });
/* the browser asks, for her: leave site? */
addEventListener('beforeunload', e => { if (FAST) return; e.preventDefault(); e.returnValue = ''; });
const canFull = () => !!(document.documentElement.requestFullscreen);
function goFull() { try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
document.addEventListener('fullscreenchange', () => { WEB.fullAt = now(); bus.emit(document.fullscreenElement ? 'fullIn' : 'fullOut'); });
