/* the others: everyone who has moved through here (one row each: a random id and where their cursor last stood),
   and who is here right now. Nothing else leaves this device. If any of it fails, she simply never mentions them. */
'use strict';
const SB_URL = 'https://iieuppduarnfqaitzghy.supabase.co', SB_KEY = 'sb_publishable_ZY_SsuIxa5-MNg0tZNTXhQ_U3kbOICe';
const NET = { ok: false, before: null, here: null, arrows: [], live: new Map(), sid: null, db: null, ch: null, stood: false };
NET.sid = (() => { try { let s = localStorage.getItem('her-sid'); if (!s || !/^[0-9a-f]{12}$/.test(s)) { s = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('her-sid', s); } return s; } catch (e) { return null; } })();
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function netStart() {
  if (!NET.sid) return;
  try { await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'); } catch (e) { return; }
  try {
    const db = NET.db = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const r = await db.from('visitors').select('id,x,y', { count: 'exact' }).order('last_seen', { ascending: false }).limit(4000);
    if (r.error) { console.warn(r.error.message); return; }
    NET.arrows = r.data.filter(a => a.id !== NET.sid);
    NET.before = Math.max(0, (r.count || r.data.length) - (r.data.some(a => a.id === NET.sid) ? 1 : 0));
    NET.ok = true;
    const ch = NET.ch = db.channel('her-room', { config: { presence: { key: NET.sid }, broadcast: { self: false } } });
    ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(); NET.here = Object.keys(st).filter(k => k !== NET.sid).length;
      for (const k of NET.live.keys()) if (!st[k]) NET.live.delete(k); });
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => { if (!p || p.i === NET.sid) return; const o = NET.live.get(p.i) || {}; o.x = p.x; o.y = p.y; o.t = now(); NET.live.set(p.i, o); });
    ch.subscribe(async s => { if (s === 'SUBSCRIBED') { try { await ch.track({ at: Date.now() }); } catch (e) {} } });
  } catch (e) { console.warn(e); }
}
/* your hand, as the others see it */
let lastSend = 0, lastStand = 0, lastPos = null;
function myCell() { const p = worldPtr(); return toCell(p.x, p.y); }
addEventListener('pointermove', () => {
  if (!NET.ok || !NET.ch) return; const t = now(); if (t - lastSend < 120) return; lastSend = t;
  const c = myCell(); lastPos = c; try { NET.ch.send({ type: 'broadcast', event: 'm', payload: { i: NET.sid, x: +c.x.toFixed(2), y: +c.y.toFixed(2) } }); } catch (e) {}
}, { passive: true });
/* where your cursor last stood stays here after you go */
function stand() { if (!NET.ok || !lastPos) return; lastStand = now(); NET.stood = true; try { NET.db.rpc('stand', { vid: NET.sid, px: lastPos.x, py: lastPos.y }).then(() => {}, () => {}); } catch (e) {} }
setInterval(() => { if (lastPos && now() - lastStand > 15000 && now() - W.lastMove < 15000) stand(); }, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) stand(); });
addEventListener('pagehide', stand);
netStart().finally(() => { NET.done = true; });
