/* the camera, if you let her. Everything stays on this device: small frames in memory, gone when you close her */
'use strict';
const CAM = { stream: null, v: null, frames: [], times: [], lum: null, face: null, faceAt: 0, fd: null, iv: null, flickering: false, motion: 0, hot: 0, hotT: 0, prev: null };
const camLive = () => !!(CAM.stream && CAM.stream.getVideoTracks().some(t => t.readyState === 'live' && t.enabled));
const cbuf = document.createElement('canvas'), cx2 = cbuf.getContext('2d', { willReadFrequently: true }), dimg = document.createElement('canvas'), dimx = dimg.getContext('2d');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/* she frames you the way you're holding her: upright on a phone, wide on a computer. Cropped from the middle, never squashed */
const FW = coarse ? 48 : 64, FH = coarse ? 64 : 48;
async function openCam() {
  try { CAM.stream = await nav.mediaDevices.getUserMedia({ video: coarse ? { facingMode: 'user' } : { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false }); } catch (e) { return false; }
  const v = CAM.v = document.getElementById('cam'); v.srcObject = CAM.stream; try { await v.play(); } catch (e) {}
  const w = FW, h = FH; cbuf.width = w; cbuf.height = h;
  CAM.iv = setInterval(() => { if (!camLive() || !v.videoWidth) return;
    const vw = v.videoWidth, vh = v.videoHeight, ar = w / h; let sw = vw, sh = vw / ar; if (sh > vh) { sh = vh; sw = vh * ar; }
    cx2.save(); cx2.translate(w, 0); cx2.scale(-1, 1); cx2.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, w, h); cx2.restore();
    const im = cx2.getImageData(0, 0, w, h); CAM.frames.push(im); CAM.times.push(Math.round(now() - B.t0)); if (CAM.frames.length > 900) { CAM.frames.shift(); CAM.times.shift(); }
    /* how bright the room is, and how much of the picture just changed */
    const lum = new Float32Array(w * h); let s = 0, df = 0; for (let k = 0; k < lum.length; k++) { const l = (im.data[k * 4] * .3 + im.data[k * 4 + 1] * .59 + im.data[k * 4 + 2] * .11) / 255; lum[k] = l; s += l; if (CAM.prev) df += Math.abs(l - CAM.prev[k]); }
    CAM.lum = s / lum.length; CAM.motion = CAM.prev ? df / lum.length : 0; CAM.prev = lum;
    if (CAM.motion > .03 && !CAM.flickering) { CAM.hot++; CAM.hotT = Math.round(now() - B.t0); } }, 100);
  faceStart();
  try { mem.camOn = true; save(); } catch (e) {}
  return true;
}
function closeCam() { clearInterval(CAM.iv); try { CAM.stream.getTracks().forEach(t => t.stop()); } catch (e) {} CAM.stream = null; try { mem.camOn = false; save(); } catch (e) {} }
/* she remembers whether you closed her while the light was on */
addEventListener('pagehide', () => { if (camLive()) { mem.closedWithLight = Date.now(); save(); } });
/* the light: she can make it blink. On most cameras the light goes with the picture */
async function flicker(n) { if (!camLive()) return; CAM.flickering = true;
  const chromium = !!window.chrome || /Chrome\//.test(ua);    /* other browsers put the light out when the picture is paused; Chrome only when the camera really stops */
  if (coarse || !chromium) { const tr = CAM.stream.getVideoTracks()[0]; for (let i = 0; i < n; i++) { tr.enabled = false; await wait(140 + Math.random() * 160); tr.enabled = true; await wait(120 + Math.random() * 220); } }
  else for (let i = 0; i < n; i++) {
    try { CAM.stream.getTracks().forEach(t => t.stop()); } catch (e) {} await wait(260 + Math.random() * 200);
    try { CAM.stream = await nav.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false }); CAM.v.srcObject = CAM.stream; try { await CAM.v.play(); } catch (e) {} } catch (e) { break; }
    await wait(200 + Math.random() * 300); }
  CAM.flickering = false; }
/* a face: real face detection, loaded only if you said yes. If it can't load, she never claims to see one */
async function faceStart() {
  try {
    const V0 = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3';
    const m = await import(V0 + '/vision_bundle.mjs');
    const fs = await m.FilesetResolver.forVisionTasks(V0 + '/wasm');
    CAM.fd = await m.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' }, runningMode: 'VIDEO' });
    setInterval(() => { if (!camLive() || !CAM.v.videoWidth || CAM.flickering) return; try { const r = CAM.fd.detectForVideo(CAM.v, performance.now()); const d = r && r.detections && r.detections[0];
      CAM.face = d ? { x: 1 - (d.boundingBox.originX + d.boundingBox.width / 2) / CAM.v.videoWidth, w: d.boundingBox.width / CAM.v.videoWidth } : null; CAM.faceAt = now(); } catch (e) {} }, 400);
  } catch (e) { CAM.fd = false; }
}
const faceKnown = () => !!CAM.fd && now() - CAM.faceAt < 1500;
/* a frame of you, in her screen's one bit */
function drawFrame(im, cy, k) {
  if (!im) return; const w = im.width, h = im.height; if (dimg.width !== w) { dimg.width = w; dimg.height = h; }
  const o = dimx.createImageData(w, h), d = im.data, q = o.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4, l = Math.pow((d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255, .85), th = (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16;
    if (l > th) { const hot = l > .82; q[p] = 255; q[p + 1] = hot ? 196 : 46; q[p + 2] = hot ? 226 : 142; } else { q[p] = 5; q[p + 1] = 0; q[p + 2] = 6; } q[p + 3] = 255; }
  dimx.putImageData(o, 0, 0); const sc = Math.max(1, Math.floor(Math.min(S.Wb * .95 / w, S.Hb * .5 / h) * (k || 1))), W2 = w * sc * S.s, H2 = h * sc * S.s;
  ctx.imageSmoothingEnabled = false; ctx.fillStyle = C.bg; ctx.fillRect(snap((S.W - W2) / 2 - S.s * 2), snap(S.H * cy - H2 / 2 - S.s * 2), W2 + S.s * 4, H2 + S.s * 4);
  ctx.drawImage(dimg, snap((S.W - W2) / 2), snap(S.H * cy - H2 / 2), W2, H2);
}
const frameAgo = ms => { const tt = now() - B.t0 - ms; let i = CAM.times.length - 1; while (i > 0 && CAM.times[i] > tt) i--; return CAM.frames[i]; };
/* the frame she had of you at a moment of the visit, if she was looking then */
function frameAtT(T) { const tm = CAM.times; if (!tm.length || T < tm[0] - 300 || T > tm[tm.length - 1] + 300) return null; let i = tm.length - 1; while (i > 0 && tm[i] > T) i--; return CAM.frames[i]; }
