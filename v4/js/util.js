/* small helpers shared by everything */
'use strict';
const nav = navigator, ua = nav.userAgent || '';
const FAST = /[?&#]fast/.test(location.href);          /* ?fast: shorter waits, for testing */
const safe = (f, d) => { try { const v = f(); return v === undefined || v === null || v === '' ? d : v; } catch (e) { return d; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mq = q => safe(() => matchMedia(q).matches, false);
const now = () => performance.now();
const wait = ms => new Promise(r => setTimeout(r, FAST ? Math.min(ms, 120) : ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const p2 = n => (n < 10 ? '0' : '') + n;
const n0 = n => Math.round(n).toLocaleString('en-US');
const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
function cyrb(str) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); }

/* numbers, the way she says them */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const words = n => { n = Math.round(n); return n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n0(n); };
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const ordinal = n => ORD[n] || n + 'th';
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : words(n) + ' times';
const plural = (n, w) => words(n) + ' ' + w + (n === 1 ? '' : 's');
function dur(ms) { const s = Math.max(1, Math.round(ms / 1000)); if (s < 60) return plural(s, 'second'); const m = Math.floor(s / 60), r = s % 60; return plural(m, 'minute') + (r && m < 3 ? ' and ' + plural(r, 'second') : ''); }
const nowH = () => new Date().getHours();
const isNight = () => { const h = nowH(); return h >= 23 || h < 5; };
const band = h => h >= 22 || h < 5 ? 'at night' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : 'in the evening';
const hm = (d = new Date()) => ((d.getHours() % 12) || 12) + ':' + p2(d.getMinutes());
function whenShort(ts) { const d = new Date(ts), n = new Date(), days = Math.round((new Date(n.toDateString()) - new Date(d.toDateString())) / 864e5);
  const part = band(d.getHours()).replace('at ', '').replace('in the ', '');
  return days === 0 ? 'Earlier today' : days === 1 ? (part === 'night' ? 'Last night' : 'Yesterday ' + part) : d.toLocaleDateString('en-GB', { weekday: 'long' }) + ' ' + part; }
const km = (a, b) => { const R0 = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r;
  const s = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R0 * Math.asin(Math.sqrt(s)); };
