/* R107 optional owner-visible private Broadcast hint. No finance data, storage or owner WS auth. */
(function (root, factory) {
 'use strict';
 if (typeof module === 'object' && module.exports) module.exports = factory();
 else if (!root.F99OwnerPush107) root.F99OwnerPush107 = factory();
})(typeof window === 'object' ? window : globalThis, function () {
 'use strict';
 const instances = new WeakMap();
 const MARKER = 'f99r107-invalidation-v1', TAG = 'f99r107-invalidate';
 const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
 const TOPIC = /^f99r107:o:[0-9a-f]{64}$/;
 function install(options, w = window) {
  if (instances.has(w)) return instances.get(w);
  const d = w.document;
  // Explicit public-only injection; do not discover/read project keys from files, storage or DOM.
  let base;
  try { base = new w.URL(options?.supabaseUrl); } catch (_) { throw Error('PUSH_PUBLIC_CONFIG_REQUIRED'); }
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash ||
      !/^[a-z0-9-]+\.supabase\.co$/i.test(base.hostname) || (base.pathname !== '/' && base.pathname !== ''))
   throw Error('PUSH_OFFICIAL_HTTPS_URL_REQUIRED');
  const publicKey = options?.publishableKey;
  if (typeof publicKey !== 'string' || !/^sb_publishable_[A-Za-z0-9_-]{8,256}$/.test(publicKey))
   throw Error('PUSH_PUBLIC_PUBLISHABLE_KEY_REQUIRED');
  if (!d || typeof w.WebSocket !== 'function' || typeof w.performance?.now !== 'function')
   throw Error('PUSH_PLATFORM_UNAVAILABLE');
  const wsUrl = new w.URL('/realtime/v1/websocket', base);
  wsUrl.protocol = 'wss:'; wsUrl.searchParams.set('apikey', publicKey); wsUrl.searchParams.set('vsn', '1.0.0');
  const now = () => w.performance.now();
  let timer = null, socket = null, lease = null, session = null, busy = false, generation = 0;
  let disposed = false, suspended = false, retry = 0, nextAttempt = Infinity, state = 'stopped';
  let ref = 0, joinRef = null, joined = false, joinDeadline = Infinity;
  let heartbeatAt = Infinity, heartbeatDeadline = Infinity, heartbeatRef = null, lastPulse = -Infinity;
  let observer = null, observedHub = null;
  const listeners = [];
  function actor() {
   try {
    const rt = w.F99S12Runtime;
    if (rt?.owner?.() !== true) return null;
    if (typeof w.F99OwnerDesktop?.isOwner === 'function' && w.F99OwnerDesktop.isOwner() !== true) return null;
    if (typeof w.F99V60Test?.owner === 'function' && w.F99V60Test.owner() !== true) return null;
    const token = rt.ownerToken?.(), device = rt.device?.();
    if (!UUID.test(token || '') || typeof device !== 'string' || !device) return null;
    return { token, device, entry: rt.entry?.()?.entryToken ?? rt.entry?.()?.entry_token ?? null };
   } catch (_) { return null; }
  }
  const equal = (a, b) => !!a && !!b && a.token === b.token && a.device === b.device && a.entry === b.entry;
  function visible() {
   return !disposed && !suspended && !d.hidden && w.navigator?.onLine !== false &&
    !!d.getElementById('ownerHub')?.classList.contains('active') && !!actor();
  }
  function current(s = session) { return visible() && equal(s, actor()); }
  function clearTimer() { if (timer !== null) w.clearTimeout(timer); timer = null; }
  function dropSocket() {
   const old = socket; socket = null; joined = false; joinDeadline = Infinity;
   heartbeatAt = Infinity; heartbeatDeadline = Infinity; heartbeatRef = null; joinRef = null;
   if (old) {
    old.onopen = old.onmessage = old.onerror = old.onclose = null;
    try { old.close(1000, 'owner-hint-stop'); } catch (_) { /* no raw exception/log */ }
   }
  }
  function stop() {
   ++generation; clearTimer(); dropSocket(); lease = null; session = null;
   nextAttempt = Infinity; retry = 0; state = 'stopped'; lastPulse = -Infinity;
   // Do not clear busy: the original HTTP request may still be in flight, but its result is fenced.
  }
  function arm() {
   clearTimer(); if (!visible()) { stop(); return; }
   const deadline = Math.min(busy ? Infinity : nextAttempt, lease?.deadline ?? Infinity, joinDeadline, heartbeatAt, heartbeatDeadline);
   if (Number.isFinite(deadline)) timer = w.setTimeout(pump, Math.max(0, deadline - now()));
  }
  function backoff(minimum = 0) {
   dropSocket(); lease = null;
   if (!current()) { stop(); return; }
   const delay = Math.min(60000, 5000 * Math.pow(2, Math.min(retry++, 4)));
   nextAttempt = now() + Math.max(minimum, delay + delay * 0.1 * w.Math.random());
   state = 'backoff'; arm();
  }
  function send(event, topic, payload, reference, channelRef = null) {
   if (!socket || socket.readyState !== 1 || !current()) return false;
   try { socket.send(JSON.stringify({topic, event, payload, ref: reference, join_ref: channelRef})); return true; }
   catch (_) { return false; }
  }
  function pulse() {
   // Events carry neither the channel capability nor any payload/credentials from the server.
   if (!joined || !current() || !lease || now() >= lease.deadline || now() - lastPulse < 250) return;
   lastPulse = now();
   w.dispatchEvent(new w.CustomEvent('f99r107:online-pulse', {detail: Object.freeze({source: 'private-broadcast'})}));
  }
  function connect(ch, s, epoch) {
   if (!current(s) || generation !== epoch) return;
   lease = ch; nextAttempt = Infinity; state = 'connecting';
   let ws;
   try { ws = new w.WebSocket(wsUrl.href); } catch (_) { backoff(); return; }
   socket = ws;
   // Bounds TCP/WS connect as well as phx_join; otherwise unopened sockets would linger to rollover.
   joinDeadline = now() + 12000;
   const valid = () => socket === ws && generation === epoch && current(s) && lease === ch && now() < ch.deadline;
   ws.onopen = () => {
    if (!valid()) { reconcile(); return; }
    joinRef = String(++ref);
    if (!send('phx_join', 'realtime:' + ch.topic, {
     config: {private: true, broadcast: {ack: false, self: false}, presence: {enabled: false}, postgres_changes: []}
     // No access_token: official API public key is used by the provider, NOT original owner credentials.
    }, joinRef, joinRef)) { backoff(); return; }
    arm();
   };
   ws.onmessage = ev => {
    if (!valid()) { reconcile(); return; }
    if (typeof ev.data !== 'string' || ev.data.length > 16384) return;
    let msg; try { msg = JSON.parse(ev.data); } catch (_) { return; }
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
    const channel = 'realtime:' + ch.topic;
    if (msg.event === 'phx_reply' && msg.topic === channel && msg.ref === joinRef && !joined) {
     if (msg.payload?.status !== 'ok') { backoff(); return; }
     joined = true; state = 'joined'; retry = 0; joinDeadline = Infinity; heartbeatAt = now() + 25000;
     // One constant catch-up hint closes a join/reconnect gap using the EXISTING authoritative poller.
     pulse(); arm(); return;
    }
    if (msg.event === 'phx_reply' && msg.topic === 'phoenix' && msg.ref === heartbeatRef && heartbeatRef !== null) {
     if (msg.payload?.status !== 'ok') { backoff(); return; }
     heartbeatRef = null; heartbeatDeadline = Infinity; arm(); return;
    }
    if (msg.topic !== channel) return;
    if (msg.join_ref != null && msg.join_ref !== joinRef) return;
    if (msg.event === 'phx_error' || msg.event === 'phx_close' ||
        (msg.event === 'system' && msg.payload?.status === 'error')) { backoff(); return; }
    if (msg.event !== 'broadcast' || !joined || msg.payload?.type !== 'broadcast' || msg.payload.event !== TAG) return;
    const p = msg.payload.payload;
    if (!p || typeof p !== 'object' || Array.isArray(p) || Object.keys(p).length !== 1 || p.id !== MARKER) return;
    pulse();
   };
   ws.onclose = ws.onerror = () => { if (socket === ws && generation === epoch) backoff(); };
   arm();
  }
  async function acquire() {
   if (busy || !current()) return;
   busy = true; state = 'connecting'; nextAttempt = Infinity;
   const s = session, epoch = generation, started = now();
   try {
    const wrapper = w.finoRpc;
    if (typeof wrapper !== 'function') throw Error('PUSH_RPC_UNAVAILABLE');
    // Dynamic current wrapper supplies the ORIGINAL root/maintenance headers. No custom fetch.
    const out = await wrapper.call(w, 'f99r107_owner_push', {p_admin_token: s.token}, 15000);
    if (generation !== epoch || !current(s)) return;
    const data = out?.ok === true && out.data?.ok === true ? out.data : null;
    if (!data || data.protocol !== 'f99r107-push-v1' || !TOPIC.test(data.topic || '') || data.event !== TAG ||
        !Number.isFinite(Date.parse(data.server_time)) || !Number.isFinite(Date.parse(data.expires_at)) ||
        !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(data.server_time) || !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(data.expires_at))
     throw Error('PUSH_LEASE_INVALID');
    const ttl = Number(data.expires_in_ms), interval = Date.parse(data.expires_at) - Date.parse(data.server_time);
    if (!Number.isFinite(ttl) || ttl <= 0 || ttl > 300000 || Math.abs(interval - ttl) > 1000)
     throw Error('PUSH_LEASE_INVALID');
    // Conservative: subtract the full HTTP elapsed time plus safety margin; never trust local wall clock.
    const deadline = started + ttl - 250;
    if (deadline - now() < 1000) { backoff(Math.max(1000, ttl + 500)); return; }
    connect({topic: data.topic, deadline}, s, epoch);
   } catch (_) {
    // Do not log provider errors, RPC results, owner tokens or the topic capability.
    if (generation === epoch && current(s)) backoff();
   } finally {
    busy = false;
    if (generation !== epoch || !current(s)) reconcile();
    else arm();
   }
  }
  function pump() {
   timer = null;
   if (!current()) { reconcile(); return; }
   const t = now();
   if (lease && t >= lease.deadline) { dropSocket(); lease = null; state = 'connecting'; nextAttempt = t + 500; }
   if (t >= joinDeadline || t >= heartbeatDeadline) { backoff(); return; }
   if (joined && t >= heartbeatAt) {
    if (heartbeatRef !== null) { backoff(); return; }
    heartbeatRef = String(++ref); heartbeatAt = t + 25000; heartbeatDeadline = t + 10000;
    if (!send('heartbeat', 'phoenix', {}, heartbeatRef)) { backoff(); return; }
   }
   if (t >= nextAttempt && !busy) { void acquire(); return; }
   arm();
  }
  function observeHub() {
   const hub = d.getElementById('ownerHub');
   if (hub === observedHub) return;
   observer?.disconnect(); observer = null; observedHub = hub;
   if (hub && typeof w.MutationObserver === 'function') {
    observer = new w.MutationObserver(reconcile);
    observer.observe(hub, {attributes: true, attributeFilter: ['class', 'aria-hidden']});
   }
  }
  function reconcile() {
   if (disposed) return;
   observeHub();
   if (!visible()) { stop(); return; }
   const s = actor();
   if (!equal(session, s)) { stop(); session = s; nextAttempt = now(); }
   if (!socket && !busy && nextAttempt === Infinity) nextAttempt = now();
   // Focus/click must not create retries or bypass the existing backoff.
   arm();
  }
  function on(target, name, handler, opts) {
   target.addEventListener(name, handler, opts); listeners.push(() => target.removeEventListener(name, handler, opts));
  }
  on(w, 'f99owner:destroyed', () => { suspended = true; stop(); });
  on(w, 'focus', reconcile); on(w, 'online', reconcile); on(w, 'offline', reconcile);
  on(w, 'pagehide', () => { suspended = true; stop(); });
  on(w, 'pageshow', () => { suspended = false; reconcile(); });
  // Mount means a new authenticated owner session, and may re-enable a destroyed prior session.
  on(w, 'f99owner:mounted', () => { suspended = false; reconcile(); });
  on(d, 'visibilitychange', reconcile);
  on(d, 'click', reconcile, true);
  if (d.readyState === 'loading') on(d, 'DOMContentLoaded', reconcile, {once: true});
  const api = Object.freeze({
   version: '107-push-1', refresh: reconcile,
   status: () => state,
   destroy: () => { disposed = true; stop(); observer?.disconnect(); for (const off of listeners) off(); instances.delete(w); }
  });
  instances.set(w, api); reconcile(); return api;
 }
 return Object.freeze({version: '107-push-1', install});
});
