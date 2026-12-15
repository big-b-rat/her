/* the thing in your hand. Vibration is another kind of sound. Android only; elsewhere this does nothing */
'use strict';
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
/* every pixel of this window */
const pxMine = () => Math.round(innerWidth * innerHeight * devicePixelRatio * devicePixelRatio);
