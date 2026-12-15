/* everything she can know: memory on this device, what the browser gives away, and what you do */
'use strict';
const bus = { h: {}, on(k, f) { (this.h[k] = this.h[k] || []).push(f); }, emit(k, v) { (this.h[k] || []).forEach(f => { try { f(v); } catch (e) { console.error(e); } }); } };
const coarse = mq('(pointer: coarse)');
const calm = mq('(prefers-reduced-motion: reduce)');
const DEV = coarse ? 'phone' : 'laptop';

/* ================= memory: this device, forever ================= */
const KEY = 'her-v2';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
const mem = load() || {};
const PREV = JSON.parse(JSON.stringify(mem));            /* who you were when you arrived */
mem.visits = (mem.visits || 0) + 1;
if (!mem.first) mem.first = Date.now();
mem.lastSeen = mem.thisSeen || null; mem.thisSeen = Date.now();
mem.hours = (mem.hours || []).concat([nowH()]).slice(-12);
{ const today = new Date().toDateString(); mem.days = (mem.days || []).filter(d => d !== today).concat([today]).slice(-30); }
mem.seen = mem.seen || {};
save();
const VISIT = mem.visits;
const streak = (() => { let n = 0; const d = new Date(); for (let i = 0; i < 60; i++) { const s = new Date(d.getTime() - i * 864e5).toDateString(); if (mem.days.includes(s)) n++; else break; } return n; })();
const missedDay = (() => { if (!PREV.thisSeen) return false; const gap = Math.round((new Date(new Date().toDateString()) - new Date(new Date(PREV.thisSeen).toDateString())) / 864e5); return gap === 2; })();

/* ================= what the browser gives away ================= */
const glInfo = (() => { try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info');
  return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) + '|' + g.getParameter(e.UNMASKED_VENDOR_WEBGL) : g.getParameter(g.RENDERER); } catch (e) { return 'withheld'; } })();
function canvasSig() { try { const c = document.createElement('canvas'); c.width = 240; c.height = 60; const x = c.getContext('2d');
  x.textBaseline = 'top'; x.font = '16px Arial'; x.fillStyle = '#f60'; x.fillRect(100, 1, 62, 20); x.fillStyle = '#069'; x.fillText('her ☺ नज़र', 2, 15);
  x.fillStyle = 'rgba(102,204,0,.7)'; x.fillText('her ☺ नज़र', 4, 17); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#f0f';
  x.beginPath(); x.arc(50, 30, 25, 0, 7); x.fill(); return cyrb(c.toDataURL()).slice(0, 12); } catch (e) { return 'blocked'; } }
const tz = safe(() => Intl.DateTimeFormat().resolvedOptions().timeZone, '');
const langs = safe(() => (nav.languages && nav.languages.length ? nav.languages.join(',') : nav.language), '');
const langNames = safe(() => { const dn = new Intl.DisplayNames(['en'], { type: 'language' }), seen = [];
  (nav.languages || [nav.language]).forEach(c => { const n = dn.of(c.split('-')[0]); if (n && seen.indexOf(n) < 0) seen.push(n); }); return seen; }, []);
const cSig = canvasSig();
const ID = cyrb([ua, langs, tz, screen.width, screen.height, screen.colorDepth, devicePixelRatio, nav.hardwareConcurrency, nav.deviceMemory, nav.maxTouchPoints, glInfo, cSig].join('|')).slice(0, 6);
const ID_SPOKEN = ID.match(/../g).map(p => p.split('').join(' ')).join(', ');
const KNOWN = !!(PREV.id && PREV.id === ID);              /* this device has been here */
mem.id = ID; save();

const IPH_OLD = ['320x568@2', '375x667@2', '414x736@3'], IPH_MID = ['375x812@3', '414x896@2', '414x896@3', '390x844@3', '428x926@3'],
      IPH_NEW = ['393x852@3', '430x932@3', '402x874@3', '440x956@3', '420x912@3'];
const iphoneKind = (() => { if (!/iPhone/.test(ua)) return '';
  const k = Math.min(screen.width, screen.height) + 'x' + Math.max(screen.width, screen.height) + '@' + Math.round(devicePixelRatio || 1);
  return IPH_NEW.includes(k) ? 'new' : IPH_OLD.includes(k) || IPH_MID.includes(k) ? 'old' : ''; })();

const X = { priv: null, voices: [], screens: null, adblock: null, devices: null, model: '', textSize: null, tabs: 1, scale: null, lowPower: false,
  conn: safe(() => nav.connection && nav.connection.type ? nav.connection.type : null, null), battLevel: null, charging: null, geo: null,
  dnt: safe(() => nav.doNotTrack === '1' || nav.globalPrivacyControl === true, false), dark: mq('(prefers-color-scheme: dark)'),
  referrer: safe(() => document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '', ''), pagesBefore: safe(() => history.length - 1, 0) };
{ const r = devicePixelRatio || 1; if (Math.abs(r - Math.round(r)) > .04) X.scale = Math.round(r * 100); }
if ('isExtended' in screen) X.screens = safe(() => screen.isExtended, null);
if (/iPhone/.test(ua)) { try { const sp = document.createElement('span'); sp.style.font = '-apple-system-body'; document.body.appendChild(sp); X.textSize = parseFloat(getComputedStyle(sp).fontSize) || null; sp.remove(); } catch (e) {} }
try { if (nav.userAgentData && nav.userAgentData.getHighEntropyValues) nav.userAgentData.getHighEntropyValues(['model']).then(v => { const m = (v.model || '').trim();
  if (m && m !== 'K') X.model = /^SM-/.test(m) ? 'a Samsung ' + m : /Pixel/.test(m) ? 'a Google ' + m : 'a ' + m; }).catch(() => {}); } catch (e) {}
try { if (nav.mediaDevices && nav.mediaDevices.enumerateDevices) nav.mediaDevices.enumerateDevices().then(l => { const c = { videoinput: 0, audioinput: 0 }; l.forEach(d => { if (d.kind in c) c[d.kind]++; }); X.devices = c; }).catch(() => {}); } catch (e) {}
try { if (nav.getBattery) nav.getBattery().then(b => { const up = () => { const was = X.battLevel; X.battLevel = Math.round(b.level * 100); X.charging = b.charging; if (was !== null && X.battLevel < was) bus.emit('battDrop', was - X.battLevel); };
  up(); b.addEventListener('levelchange', up); b.addEventListener('chargingchange', up); }).catch(() => {}); } catch (e) {}
try { if (nav.storage && nav.storage.estimate) nav.storage.estimate().then(s => { X.priv = s.quota > 0 && s.quota < 4e8; }).catch(() => {}); } catch (e) {}
setTimeout(() => { try { const b = document.createElement('div'); b.className = 'adsbox ad-banner textads banner-ads pub_300x250 ad-placement';
  b.style.cssText = 'position:absolute;left:-999px;top:-999px;width:10px;height:10px;'; b.innerHTML = '&nbsp;'; document.body.appendChild(b);
  setTimeout(() => { X.adblock = b.offsetHeight === 0 || getComputedStyle(b).display === 'none'; b.remove(); }, 300); } catch (e) {} }, 800);
/* other tabs of her, on this device */
try { const bc = new BroadcastChannel('her-tabs'); bc.onmessage = e => { if (e.data === 'hi') bc.postMessage('here'); else if (e.data === 'here') X.tabs = Math.max(X.tabs, 2); }; bc.postMessage('hi'); } catch (e) {}
const voicesNow = () => safe(() => speechSynthesis.getVoices(), []);

/* ================= what you do ================= */
const B = { t0: now(), away: 0, awayAt: null, leaves: 0, lastAway: 0, stops: 0, taps: [], hand: '', trackpad: false, path0: [], moves: 0, lastMoveT: now(), ptr: null, devtools: false };
const here = () => now() - B.t0 - B.away - (B.awayAt !== null ? now() - B.awayAt : 0);
const sinceArrive = () => now() - B.t0;
/* your first minute, every point, kept for the replay */
/* [time, where your hand was in the world, what you did, where your view was] */
function rec(x, y, kind) { const t = sinceArrive(); if (t < 180000 && typeof S !== 'undefined') B.path0.push([Math.round(t), Math.round(x + S.cam.x), Math.round(y + S.cam.y), kind || 0, Math.round(S.cam.x), Math.round(S.cam.y)]); }
addEventListener('pointermove', e => { const t = now(); if (B.ptr) { const d = Math.hypot(e.clientX - B.ptr.x, e.clientY - B.ptr.y); if (d > 2) { if (t - B.lastMoveT > 3000 && !coarse) B.stops++; B.lastMoveT = t; B.moves++; } }
  B.ptr = { x: e.clientX, y: e.clientY }; rec(e.clientX, e.clientY, e.buttons ? 1 : 0); bus.emit('move', e); }, { passive: true });
addEventListener('pointerdown', e => { rec(e.clientX, e.clientY, 2); if (e.pointerType === 'touch') { (B.tapPts = B.tapPts || []).push([e.clientX / innerWidth, e.clientY / innerHeight]); if (B.tapPts.length > 80) B.tapPts.shift(); B.taps.push(e.clientX / innerWidth); if (B.taps.length >= 6) { const m = B.taps.slice(-12).reduce((a, b) => a + b, 0) / Math.min(12, B.taps.length);
    B.hand = m > .58 ? 'right hand' : m < .42 ? 'left hand' : ''; } } }, { passive: true });
addEventListener('pointerup', e => rec(e.clientX, e.clientY, 3), { passive: true });
addEventListener('wheel', e => { if (Math.abs(e.deltaX) > 0 && !Number.isInteger(e.deltaY)) B.trackpad = true; bus.emit('scroll'); }, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { B.awayAt = now(); B.leaves++; bus.emit('hide'); }
  else if (B.awayAt !== null) { B.lastAway = now() - B.awayAt; B.away += B.lastAway; B.awayAt = null; bus.emit('show', B.lastAway); }
});
/* trying to look her up */
addEventListener('contextmenu', e => { e.preventDefault(); bus.emit('lookup'); });
setInterval(() => { if (coarse) return; const open = outerWidth - innerWidth > 170 || outerHeight - innerHeight > 220; if (open && !B.devtools) bus.emit('lookup'); B.devtools = open; }, 1500);
/* heading for the tab bar */
document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 4) bus.emit('exitIntent'); });

/* ================= the phone in your hand ================= */
const MO = { s: [], has: false, state: null, faceDown: false, granted: false };
function onMotion(e) { const g = e.accelerationIncludingGravity; if (!g || g.x === null || g.x === undefined) return; MO.has = true;
  const t = now(); MO.s.push({ t, m: Math.hypot(g.x, g.y, g.z), z: g.z, y: g.y }); while (MO.s.length && MO.s[0].t < t - 3000) MO.s.shift();
  const st = motionState(); if (st && st !== MO.state) { const was = MO.state; MO.state = st; bus.emit('motion', { was, now: st }); }
  const fd = g.z < -8.4; if (fd !== MO.faceDown) { MO.faceDown = fd; bus.emit(fd ? 'faceDown' : 'faceUp'); } }
function motionState() { if (MO.s.length < 30) return null; const ms = MO.s.map(s => s.m), mean = ms.reduce((a, b) => a + b, 0) / ms.length;
  const sd = Math.sqrt(ms.reduce((a, b) => a + (b - mean) * (b - mean), 0) / ms.length), mz = MO.s.reduce((a, s) => a + s.z, 0) / MO.s.length;
  return sd < .06 && Math.abs(mz) > 9.2 ? 'flat' : sd > 1.6 ? 'walking' : 'hand'; }
/* how much the phone moved in the last ms milliseconds: peaks above a small threshold */
function shakes(ms) { const t = now(), s = MO.s.filter(p => p.t > t - ms); let n = 0, up = false; for (let i = 1; i < s.length; i++) { const d = Math.abs(s[i].m - s[i - 1].m); if (d > .35 && !up) { n++; up = true; } else if (d < .15) up = false; } return n; }
const upright = () => { if (MO.s.length < 10) return null; const y = MO.s.slice(-20).reduce((a, s) => a + s.y, 0) / Math.min(20, MO.s.length); return Math.abs(y) > 6; };
const needsMotionPermission = !!(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function');
if (coarse && !needsMotionPermission) { addEventListener('devicemotion', onMotion); MO.granted = true; }
/* must run inside the gesture that asked */
function askMotion() {
  if (!coarse) return Promise.resolve(false);
  if (!needsMotionPermission) return Promise.resolve(true);
  try { return DeviceMotionEvent.requestPermission().then(r => { const ok = r === 'granted'; if (ok && !MO.granted) { addEventListener('devicemotion', onMotion); MO.granted = true; } return ok; }).catch(() => false); }
  catch (e) { return Promise.resolve(false); }
}
