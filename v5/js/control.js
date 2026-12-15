/* what she can do to the page you're on, and to the thing in your hand */
'use strict';
/* ---------- vibration: another kind of sound. Android only; elsewhere this does nothing ---------- */
const canBuzz = !!(navigator.vibrate) && coarse;
const BUZZ = {
  tick: [8],
  knock: [22, 110, 22],                                      /* under "this is one of them": the phone, in your hand */
  behind: [0, 45, 240, 45, 900, 45],                         /* a tap on the shoulder, then one more */
  heart: [60, 150, 60, 720, 60, 150, 60, 720, 60, 150, 60, 720, 60, 150, 60],
  long: [700],
  glitch: [14, 34, 9, 52, 22],
};
function buzz(k) { if (!canBuzz || document.hidden) return; try { navigator.vibrate(BUZZ[k] || k); } catch (e) {} }

/* ---------- she takes your hand for a moment (computer): it goes where she wants, then it's yours again ---------- */
CR.held = null;
const easeIO = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
function takeHand(ms, to) {
  if (coarse || !CR.me) return Promise.resolve(false);
  CR.held = { from: { x: CR.me.x, y: CR.me.y }, to, t0: now(), ms };
  return new Promise(res => setTimeout(() => { CR.held = null; res(true); }, ms));
}
function heldStep() { const h = CR.held; if (!h || !CR.me) return; const k = easeIO(clamp((now() - h.t0) / h.ms, 0, 1)); CR.me.x = lerp(h.from.x, h.to.x, k); CR.me.y = lerp(h.from.y, h.to.y, k); }
addEventListener('pointermove', heldStep, { passive: true });   /* while she has it, your movements go nowhere */
S.layers.unshift(heldStep);

/* ---------- she captures your mouse (computer). The browser itself tells you how to get it back ---------- */
const canLock = () => !coarse && !!cv.requestPointerLock;
function lockHand() { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
let lockT = 0;
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { lockT = now(); bus.emit('locked'); } else bus.emit('unlocked', now() - lockT); });
/* while she has it, she moves it herself: a slow circle */
S.layers.unshift(() => { if (document.pointerLockElement && CR.me) { const k = (now() - lockT) / 1000; CR.me.x = .5 + Math.cos(k * .9) * .07; CR.me.y = .5 + Math.sin(k * .9) * .06; } });

/* ---------- she decides how fast you see ---------- */
function slowYou(fps, ms) { S.fps = fps; return new Promise(res => setTimeout(() => { S.fps = 0; res(); }, ms)); }

/* ---------- every pixel of this window ---------- */
const pxMine = () => Math.round(innerWidth * innerHeight * devicePixelRatio * devicePixelRatio);
