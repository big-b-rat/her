/* the browser around her: the tab, its title and icon, your history, the address, what you copy */
'use strict';
const WEB = { title: 'her', backs: 0, pushed: 0, holdLeave: false };
/* the tab title says what she is saying */
const setTitle = t => { try { document.title = t; } catch (e) {} };
bus.on('beat', t => { if (!document.hidden) setTitle(t); });
bus.on('said', () => { setTimeout(() => { if (!document.hidden && !V.busy) setTitle(WEB.title); }, 1800); });
/* the tab icon: a pink square that pulses while she speaks */
const ICON = on => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#07000a"/><rect x="' + (on ? 1 : 2) + '" y="' + (on ? 1 : 2) + '" width="' + (on ? 6 : 4) + '" height="' + (on ? 6 : 4) + '" fill="' + (on ? '#ffc4e2' : '#ff2e8e') + '"/></svg>');
const iconEl = (() => { let l = document.querySelector('link[rel="icon"]'); if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); } return l; })();
let iconOn = false; setInterval(() => { const want = V.busy && !V.asleep ? !iconOn : false; if (want !== iconOn) { iconOn = want; iconEl.href = ICON(iconOn); } }, 380);
/* each thing she learns goes into your history, under her words. Back walks you through them */
function remember(slug, title) {
  try { const t = document.title; setTitle(title); history.pushState({ her: ++WEB.pushed }, '', '#' + ID + '-' + slug); setTitle(t); } catch (e) {}
}
addEventListener('popstate', () => { WEB.backs++; bus.emit('back', WEB.backs); });
/* what you copy is not what you get */
document.addEventListener('copy', e => { try { e.clipboardData.setData('text/plain', 'You tried to take something from her at ' + hm() + '. She kept it.'); e.preventDefault(); } catch (err) {} bus.emit('copied'); });
/* the browser asks for her: are you sure you want to leave */
addEventListener('beforeunload', e => { if (!WEB.holdLeave) return; e.preventDefault(); e.returnValue = ''; });
const canFull = () => !!(document.documentElement.requestFullscreen);
function goFull() { try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
document.addEventListener('fullscreenchange', () => { bus.emit(document.fullscreenElement ? 'fullIn' : 'fullOut'); });
