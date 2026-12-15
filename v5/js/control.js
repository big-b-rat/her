/* the thing in your hand, and your hand */
'use strict';
/* vibration is another kind of sound. Android only; elsewhere this does nothing */
const canBuzz = !!(navigator.vibrate) && coarse;
const BUZZ = {
  tick: [8],
  knock: [22, 110, 22],                                      /* under "this is one of them": the phone, in your hand */
  behind: [0, 45, 240, 45, 900, 45],                         /* a tap on the shoulder, then one more */
  heart: [60, 150, 60, 720, 60, 150, 60, 720, 60, 150, 60],
  long: [700],
  glitch: [14, 34, 9, 52, 22],
};
function buzz(k) { if (!canBuzz || document.hidden) return; try { navigator.vibrate(BUZZ[k] || k); } catch (e) {} }
/* she takes your mouse. The browser itself tells you how to get it back. While she has it, she moves it: a slow circle */
const canLock = () => !coarse && !!cv.requestPointerLock;
let lockT = 0;
function lockHand() { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { lockT = now(); CR.held = true; curEl.classList.add('held'); const c = { x: CR.me ? CR.me.x : .5, y: CR.me ? CR.me.y : .5 };
    const step = () => { if (!document.pointerLockElement) return; const k = (now() - lockT) / 1000, r = Math.min(1, k / 1.5); CR.me = { x: c.x + Math.sin(k * 1.1) * .08 * r, y: c.y + (1 - Math.cos(k * 1.1)) * .07 * r }; moveCur(); requestAnimationFrame(step); }; step(); bus.emit('locked'); }
  else { giveEye(); bus.emit('unlocked', now() - lockT); } });
/* she takes the whole screen */
const canFull = () => !!(document.documentElement.requestFullscreen);
function goFull() { try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
let fullAt = -1e9;
document.addEventListener('fullscreenchange', () => { fullAt = now(); bus.emit(document.fullscreenElement ? 'fullIn' : 'fullOut'); });
/* every pixel of this window */
const pxMine = () => Math.round(innerWidth * innerHeight * devicePixelRatio * devicePixelRatio);
