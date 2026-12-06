/* FINO99 Usage103 — optional client evidence. No functional-path wrappers; only explicit consent decisions are stored. */
(function (w) {
  'use strict';
  if (!w || !w.document || w.F99Usage103) return;
  const d = w.document, VERSION = 'usage-location-v1';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const LABEL = 'توثيق الموقع في برنت المالك اختياري';
  const KINDS = new Set(['service_open', 'contract_shown', 'form_option_select', 'form_started', 'results_shown', 'bank_open', 'bank_select', 'share_request', 'download_request', 'saved', 'restart', 'exit_request', 'open', 'display', 'select']);
  // Native service grants stay authoritative. These are wire names, not new entitlements.
  const SERVICE = Object.freeze({personal: 'personal', smart: 'personal', bot_smart: 'personal', compare: 'personal', bot_compare: 'personal',
    buyout: 'buyout', bot_buyout: 'buyout', mortgage: 'mortgage', mortgage_quote: 'mortgage', mortgage_compare: 'mortgage', bot_mortgage_quote: 'mortgage', bot_mortgage_compare: 'mortgage',
    dbr_check: 'deduct', transfer: 'transfer', mortgage_transfer: 'transfer', mortgage_buyout: 'transfer', bot_mortgage_buyout: 'transfer',
    contracts: 'contracts', contract: 'contracts', bot_contract: 'contracts'});
  const CANONICAL = new Set(['personal', 'buyout', 'mortgage', 'deduct', 'transfer', 'contracts']);
  const PLACE_KEYS = ['country', 'region', 'city', 'district'], PLACE_LABELS = ['الدولة', 'المنطقة', 'المدينة', 'الحي'];
  const MAX_PLACE = 40; // Four multilingual fields must fit the original RPC's 1024-byte evidence bound.
  let scope = null, hint = null, scheduled = false, queue = [], running = false;
  const MAX_QUEUE = 64;

  function safeRead() {
    try {
      // Actual original published lexical globals and S12 adapter, not a secondary store/device.
      const a = typeof activeAccess !== 'undefined' ? activeAccess : null;
      const e = typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null;
      const epoch = typeof f99QuotaSessionEpoch !== 'undefined' ? f99QuotaSessionEpoch : null;
      const sec = w.F99SessionSecurity, verified = sec?.entryContext?.(), c = sec?.context?.();
      if (!a?.record?.central || a.record.owner !== false || a.record.admin === true || !e || e.owner === true || e.admin === true ||
          !Number.isSafeInteger(epoch) || !UUID.test(e.entryToken || '') ||
          typeof e.deviceId !== 'string' || !e.deviceId || e.deviceId.length > 256 ||
          sec?.loginInProgress?.() === true || c?.scope !== 'entry' || c.verified !== true || c.state?.ok !== true || c.state.state !== 'active' ||
          verified?.entryToken !== e.entryToken || verified.deviceId !== e.deviceId || typeof w.finoRpc !== 'function') return null;
      const grants = a.record.centralData?.allowed_services, verifiedGrants = c.state.allowed_services;
      if (!Array.isArray(grants) || !Array.isArray(verifiedGrants)) return null;
      const privileged = k => typeof k === 'string' && /^(?:owner|admin|central|staff|root)(?:_|$)/.test(k);
      if (grants.some(privileged) || verifiedGrants.some(privileged)) return null;
      return {token: e.entryToken, device: e.deviceId, epoch,
        entryGeneration: ['string', 'number'].includes(typeof e.generation) ? e.generation : null,
        securityGeneration: ['string', 'number'].includes(typeof c.state.generation) ? c.state.generation : null,
        native: grants.filter(k => typeof k === 'string' && verifiedGrants.includes(k)),
        entryId: usageEntryId(e, c.state), usageEligible: usagePolicy(a.record.centralData),
        privacy: a.record.centralData?.config?.f99x || {}};
    } catch (_) { return null; }
  }
  function same(a, b) { return !!a && !!b && a.token === b.token && a.device === b.device && a.epoch === b.epoch && a.entryGeneration === b.entryGeneration && a.securityGeneration === b.securityGeneration; }
  function allowed(s, service, geo) {
    return !!s && CANONICAL.has(service) && s.native.some(k => SERVICE[k] === service) && (!geo || s.privacy.capture_location === true);
  }
  // CONSENT103: explicit usage opt-in, separate from permissions and location consent.
  const USAGE_VERSION = 'usage-events-v1', CHOICE_PREFIX = 'f99u103-choice-v1:';
  const usageChoices = new Map(), usageScopes = new Map();
  let usageScope = null;
  function usagePolicy(data) {
    const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const cfg = data?.config;
    if (cfg !== undefined && (!cfg || typeof cfg !== 'object' || Array.isArray(cfg))) return false;
    if (!cfg || !own(cfg, 'f99x')) return true;
    const p = cfg.f99x;
    if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
    return !own(p, 'event_log') || p.event_log === true;
  }
  function usageEntryId(entry, state) {
    // A public entry UUID is not its bearer token. Never substitute entryToken/code_id.
    const id = state?.entry_id ?? entry?.entry_id ?? entry?.entryId;
    return UUID.test(id || '') && id !== entry.entryToken ? id.toLowerCase() : null;
  }
  // RUNTIME103: one bounded, nonblocking auth-only probe per native session/service.
  // These snapshots (including bearer/device) live ONLY in this closure, never storage.
  function usageResolved(s, service) {
    const r = usageScopes.get(service);
    return r?.ready === true && same(r.session, s) ? r : null;
  }
  function usageGeneration(s, service) {
    return usageResolved(s, service)?.generation || null;
  }
  function usageStorageKey(s, service) {
    const r = usageResolved(s, service);
    return r && CANONICAL.has(service) ? CHOICE_PREFIX + r.entryId + ':' + r.generation + ':' + service : null;
  }
  function usageProbe(s, service) {
    if (!s?.usageEligible || !allowed(s, service, false) || w.F99SessionSecurity?.loginInProgress?.() === true) return;
    const old = usageScopes.get(service);
    if (old && same(old.session, s)) return; // Includes failures: no automatic retry loop.
    const r = {session: s, ready: false}; usageScopes.set(service, r);
    void Promise.resolve().then(async () => {
      const now = safeRead();
      if (usageScopes.get(service) !== r || !same(s, now) || !now?.usageEligible || !allowed(now, service, false)) return;
      const answer = await w.finoRpc('f99u_note', {p_entry_token: s.token, p_device_id: s.device,
        p_event_id: newId(), p_kind: 'usage_scope', p_data: {service}}, 5000);
      const data = answer?.data, current = safeRead();
      if (usageScopes.get(service) !== r || !same(s, current) || !current?.usageEligible || !allowed(current, service, false) ||
          answer?.ok !== true || data?.ok !== true || !UUID.test(data.entry_id || '') || data.entry_id === s.token ||
          !(typeof data.generation === 'number' && Number.isSafeInteger(data.generation) && data.generation > 0 ||
            typeof data.generation === 'string' && /^[1-9][0-9]{0,18}$/.test(data.generation)) ||
          typeof data.prior_rejected !== 'boolean' ||
          s.entryId && s.entryId !== data.entry_id.toLowerCase() ||
          s.securityGeneration != null && String(s.securityGeneration) !== String(data.generation) ||
          s.entryGeneration != null && String(s.entryGeneration) !== String(data.generation)) return;
      r.entryId = data.entry_id.toLowerCase(); r.generation = String(data.generation);
      r.rejected = data.prior_rejected; r.ready = true;
      deferRefresh(); // Never await or block native mount/render/service actions.
    }).catch(() => {}); // Unknown/error stays closed for this session/service.
  }
  function legacyChoice(s) {
    try { return w.sessionStorage.getItem('f99x-consent-' + s.token); } catch (_) { return null; }
  }
  function usageChoice(s, service) {
    if (!s || !CANONICAL.has(service)) return null;
    // Memory is tied to the full native session snapshot, not merely a UUID/key.
    let c = usageChoices.get(service);
    if (!c || !same(c.session, s) || c.key !== usageStorageKey(s, service)) {
      const key = usageStorageKey(s, service);
      let saved = null;
      try { if (key) saved = w.sessionStorage.getItem(key); } catch (_) {}
      c = {session: s, service, key, decision: usageResolved(s, service)?.rejected === true || saved === 'no' ? false : saved === 'yes' ? true : null,
        revision: 0, acknowledged: false, pending: false};
      usageChoices.set(service, c);
    }
    // Never read a legacy yes as a grant. Legacy no is always an immediate veto.
    if (legacyChoice(s) === 'no' && c.decision !== false) {
      c.decision = false; c.acknowledged = false; c.pending = false; c.revision++;
      cancelUsage(c);
    }
    return c;
  }
  function generalConsent(s, service) {
    if (!s?.usageEligible || !usageGeneration(s, service)) return false;
    const c = usageChoice(s, service);
    return !!c && c.decision === true && c.acknowledged === true && legacyChoice(s) !== 'no';
  }
  function cancelUsage(c) {
    queue = queue.filter(job => {
      if (!job.options.geo && job.event.p_kind !== 'usage_consent' &&
          same(job.session, c.session) && job.event.p_data.service === c.service) {
        job.resolve(false); return false;
      }
      return true;
    });
  }
  function usageConsentLive(session, service, options) {
    const now = safeRead(), c = options.choice;
    return same(session, now) && allowed(now, service, false) &&
      usageChoices.get(service) === c && c.revision === options.choiceRevision &&
      c.key === usageStorageKey(now, service) &&
      c.decision === options.accepted && (!options.accepted ||
        now.usageEligible && !!usageGeneration(now, service) && legacyChoice(now) !== 'no');
  }
  function usageClearScope() {
    usageScope?.root?.remove(); usageScope = null;
  }
  function usageLive(u) {
    const now = safeRead();
    return usageScope === u && visible(u.host) && same(u.session, now) &&
      allowed(now, u.service, false) && usageChoice(now, u.service) === u.choice;
  }
  function usageRender(u) {
    const c = u.choice, now = safeRead(), enabled = !!now?.usageEligible && !!usageGeneration(now, u.service);
    u.explanation.hidden = c.decision === false && !u.managing;
    u.accept.hidden = c.decision === false && !u.managing || c.acknowledged || !enabled;
    u.accept.disabled = c.pending;
    u.decline.hidden = c.decision === false && !u.managing || c.acknowledged || !enabled;
    u.withdraw.hidden = c.decision !== true;
    u.manage.hidden = c.decision !== false || u.managing || !enabled;
    if (!enabled) u.status.textContent = 'تسجيل الاستخدام الإضافي متوقف لهذا الدخول. الخدمة مستمرة دون تغيير.';
    else if (c.pending) u.status.textContent = c.decision ? 'جاري تأكيد الموافقة الاختيارية؛ التسجيل ما زال متوقفًا حتى تأكيد الخادم. تابع الخدمة مباشرة.' : 'تم إيقاف التسجيل فورًا، وجاري إرسال قرار الرفض فقط. الخدمة مستمرة.';
    else if (c.decision === false) u.status.textContent = 'لم توافق على تسجيل الاستخدام الإضافي. لن نعيد الطلب أو نلتقط تفاعلات تلقائيًا. الخدمة مستمرة.';
    else if (c.acknowledged) u.status.textContent = 'تم تأكيد موافقتك لهذه الخدمة في هذا الدخول فقط. يمكنك سحبها فورًا دون تغيير الدخول أو الصلاحيات.';
    else if (c.decision === true) u.status.textContent = 'اختيارك المحلي محفوظ لهذه الخدمة والدخول؛ التسجيل متوقف. يلزم ضغط الموافقة وتأكيد الخادم لهذه الجلسة، ولا توجد إعادة محاولة تلقائية.';
    else u.status.textContent = 'اختياري بالكامل: يمكنك تجاهل هذا الخيار ومتابعة الخدمة دون تسجيل إضافي.';
  }
  function usageMount(u) {
    style();
    const root = el('section'); root.className = 'f99u103'; root.dataset.u103 = 'usage'; root.dir = 'rtl';
    root.setAttribute('aria-label', 'خصوصيتك وبيانات الاستخدام');
    root.append(el('h3', 'خصوصيتك وبيانات الاستخدام')); u.explanation = el('div');
    u.explanation.append(el('p', 'هل تسمح بتوثيق تفاعلات هذه الخدمة في سجل الاستخدام وبرنت المالك داخل FINO99؟ قد يتضمن نوع التفاعل ووقته والجهة المختارة والاسم الذي تصرّح به عند استخدام الخدمة. لا يبدأ التسجيل إلا بعد موافقتك هنا وتأكيد الخادم.'));
    u.explanation.append(el('p', 'هذا الخيار لهذه الخدمة والدخول الحالي فقط. لا يغيّر الوصول أو الصلاحيات أو الحسبة أو النتائج أو الحفظ أو المشاركة، ولا يشارك موقعك. الموقع خيار مستقل بإذنه الخاص.')); root.append(u.explanation);
    const actions = el('div');
    u.accept = button(actions, 'أوافق على سجل الاستخدام لهذه الخدمة', () => usageDecide(u, true), 'usage-accept');
    u.decline = button(actions, 'لا أوافق — متابعة الخدمة', () => usageDecide(u, false), 'usage-decline');
    u.withdraw = button(actions, 'سحب موافقتي وإيقاف التسجيل', () => usageDecide(u, false), 'usage-withdraw');
    u.manage = button(actions, 'تغيير اختياري صراحةً', () => { if (usageLive(u)) { u.managing = true; usageRender(u); } }, 'usage-manage');
    u.status = el('p'); u.status.setAttribute('role', 'status'); u.status.setAttribute('aria-live', 'polite');
    root.append(actions, u.status); u.root = root; u.host.append(root); usageRender(u);
  }
  function usageDecide(u, accepted) {
    if (!usageLive(u) || typeof accepted !== 'boolean') return false;
    const s = safeRead(), c = u.choice;
    if (accepted && (!s.usageEligible || !usageGeneration(s, u.service) || c.pending || c.acknowledged)) return false;
    c.decision = accepted; c.acknowledged = false; c.pending = true; c.revision++;
    u.managing = false; cancelUsage(c);
    // Only explicit choices write storage. No token/coordinates in the NEW key or values.
    try { if (c.key) w.sessionStorage.setItem(c.key, accepted ? 'yes' : 'no'); } catch (_) {}
    // Never persist a bearer token in a new choice key. Existing legacy no remains a veto.
    // Legacy capture still passes through this same deliberate-click/server-ack gate.
    // An entry-wide native refusal vetoes every local service grant immediately.
    if (!accepted) for (const other of usageChoices.values()) {
      if (other !== c && same(other.session, s)) {
        other.decision = false; other.acknowledged = false; other.pending = false; other.revision++;
        cancelUsage(other);
        try { if (other.key) w.sessionStorage.setItem(other.key, 'no'); } catch (_) {}
      }
    }
    usageRender(u);
    const revision = c.revision;
    void schedule('usage_consent', {service: u.service, consent_version: USAGE_VERSION, accepted}, s,
      {usageConsent: true, choice: c, choiceRevision: revision, accepted}).then(ok => {
      if (usageChoices.get(u.service) !== c || c.revision !== revision || !same(s, safeRead())) return;
      c.pending = false;
      c.acknowledged = accepted && ok && safeRead()?.usageEligible === true && legacyChoice(s) !== 'no';
      if (usageScope?.choice === c) usageRender(usageScope);
    }).catch(() => {});
    return true;
  }
  function usageRefresh(s) {
    const next = s && detect(s);
    if (!next || !allowed(s, next.service, false)) { usageClearScope(); return; }
    if (!s.usageEligible) { usageClearScope(); return; }
    usageProbe(s, next.service);
    const c = usageChoice(s, next.service);
    // A prior refusal never opens another automatic offer. An existing panel remains
    // a quiet status/explicit change control; a reload/new generation gets no retry UI.
    if (!s.usageEligible || !usageGeneration(s, next.service) || c.decision === false && usageScope?.choice !== c) {
      usageClearScope(); return;
    }
    if (!usageScope || usageScope.choice !== c || usageScope.native !== next.native) {
      usageClearScope(); usageScope = {session: s, choice: c, service: next.service, native: next.native, host: next.host, managing: false};
      usageMount(usageScope);
    } else {
      if (usageScope.host !== next.host || !usageScope.root.isConnected) {
        usageScope.host = next.host; usageScope.host.append(usageScope.root);
      }
      usageRender(usageScope);
    }
  }
  function legacyAllowed() {
    try {
      const s = safeRead(), next = s && detect(s);
      return s?.privacy.event_log === true && !!next && generalConsent(s, next.service);
    } catch (_) { return false; }
  }
  function legacyDecision(accepted, event) {
    try {
      if (event?.isTrusted !== true || event.target?.id !== (accepted ? 'f99x-yes' : 'f99x-no')) return false;
      refresh();
      if (!usageScope) {
        const s = safeRead(), next = s && detect(s);
        if (!next || !allowed(s, next.service, false) || accepted && (!s.usageEligible || !usageGeneration(s, next.service))) return false;
        usageScope = {session: s, choice: usageChoice(s, next.service), service: next.service,
          native: next.native, host: next.host, managing: true};
        usageMount(usageScope);
      }
      // Legacy yes/no, when actually clicked THIS session, must take the same
      // generation/service acknowledgement path as the inline control.
      return !!usageScope && usageDecide(usageScope, accepted);
    } catch (_) { return false; }
  }
  function usageReset() {
    usageClearScope(); usageChoices.clear(); usageScopes.clear();
  }
  function fresh(s, service, geo = false) {
    const now = safeRead();
    return same(s, now) && allowed(now, service, geo) && (geo || generalConsent(now, service));
  }
  function newId() {
    if (typeof w.crypto?.randomUUID === 'function') return w.crypto.randomUUID();
    if (typeof w.crypto?.getRandomValues !== 'function') throw Error('SECURE_UUID_REQUIRED');
    const b = new Uint8Array(16); w.crypto.getRandomValues(b); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function geoLive(s) {
    const now = safeRead();
    return scope === s && !s.cancelled && visible(s.host) && same(s.session, now) && allowed(now, s.service, true) && now.native.includes(s.native);
  }
  function schedule(kind, data, session, options = {}) {
    if (queue.length >= MAX_QUEUE) return Promise.resolve(false);
    let event;
    try { event = Object.freeze({p_entry_token: session.token, p_device_id: session.device,
      p_event_id: options.eventId || newId(), p_kind: kind, p_data: Object.freeze({...data})}); }
    catch (_) { return Promise.resolve(false); }
    return new Promise(resolve => {
      queue.push({event, session, options, resolve});
      Promise.resolve().then(drain).catch(() => {}); // No synchronous transport in caller path.
    });
  }
  async function drain() {
    if (running) return;
    running = true;
    try {
      while (queue.length) {
        const job = queue.shift(), {event, session, options} = job;
        let ok = false;
        const current = () => (!options.identityAllowed || options.identityAllowed()) && (options.usageConsent ? usageConsentLive(session, event.p_data.service, options) : fresh(session, event.p_data.service, !!options.geo)) &&
          (!options.scope || geoLive(options.scope) && (!options.outcome || !options.scope.abandoned));
        const attempts = options.usageConsent && options.accepted === false ? 1 : 3;
        for (let n = 0; n < attempts && current(); n++) {
          let r;
          try { r = await w.finoRpc('f99u_note', event, 5000); } catch (_) { r = {ok: false, network: true}; }
          if (!current()) break;
          if (r?.ok === true && r.data?.ok === true) { ok = true; break; }
          if (r?.data?.ok === false || r?.httpStatus && r.httpStatus < 500 || w.F99SessionSecurity?.isLocalPreSendRefusal?.(r)) break;
          // Unknown transport/5xx retries reuse the exact event UUID and immutable payload.
          if (n < attempts - 1) await new Promise(resolve => w.setTimeout(resolve, 200 * (n + 1)));
        }
        job.resolve(ok);
      }
    } finally { running = false; }
  }
  function note(kind, input) {
    try {
      if (!KINDS.has(kind) || !input || typeof input !== 'object') return false;
      if (w.F99SessionSecurity?.loginInProgress?.() === true) return false;
      const s = safeRead(), service = input.service;
      if (!allowed(s, service, false) || !generalConsent(s, service) || queue.length >= MAX_QUEUE) return false;
      const data = {service};
      // Optional malformed fields are omitted, never converted into customer text.
      if (typeof input.bank === 'string' && input.bank.trim() && input.bank.length <= 120 && !/[\u0000-\u001f\u007f<>]/.test(input.bank)) data.bank = input.bank;
      if (typeof input.step === 'string' && /^[a-z][a-z0-9_-]{0,63}$/.test(input.step) && !/[0-9]{7,}/.test(input.step) && !UUID.test(input.step)) data.step = input.step;
      const op = typeof input.op_id === 'string' ? input.op_id.replace(/^calc:/, '') : '';
      if (service !== 'contracts' && UUID.test(op)) data.op_id = op;
      if (service === 'contracts' && ['display', 'results_shown'].includes(kind)) kind = 'contract_shown';
      else if (kind === 'display') kind = 'results_shown';
      else if (kind === 'open') kind = data.bank ? 'bank_open' : 'service_open';
      else if (kind === 'select') kind = ['salary_bank', 'financier'].includes(data.step) || !data.bank ? 'form_option_select' : 'bank_select';
      if (['bank_open', 'bank_select'].includes(kind) && !data.bank) kind = kind === 'bank_open' ? 'service_open' : 'form_option_select';
      const eventId = newId();
      void schedule(kind, data, s, {eventId});
      return true;
    } catch (_) { return false; }
  }
  // IDENTITY103: explicit accepted declarations only; no DOM discovery, storage or RPC.
  // This runs inside the existing F99Usage103 closure and shares its bounded serial queue.
  function identity(input) {
    try {
      if (!input || typeof input !== 'object') return false;
      const {service, name, role, source, archiveAllowed} = input;
      const validPair = (service === 'mortgage' || service === 'transfer') && (
        source === 're42_initial' && role === 'entered_name' ||
        source === 're42_other' && role === 'beneficiary' ||
        source === 're42_self' && role === 'self' ||
        source === 're42_name_edit' && role === 'entered_name') ||
        service === 'deduct' && source === 'r67_name_accepted' && role === 'entered_name';
      // Do not clean/trim/normalize a supplied literal name or expand the native limits.
      if (!validPair || typeof name !== 'string' || name.trim().length < 2 ||
          Array.from(name).length > 80 || new TextEncoder().encode(name).length > 320 ||
          /[\u0000-\u001f\u007f-\u009f<>]/.test(name) ||
          /https?:\/\/|www\.|data:|blob:|base64|javascript:/i.test(name)) return false;
      const s = safeRead();
      if (!allowed(s, service, false) || !generalConsent(s, service) || queue.length >= MAX_QUEUE) return false;
      // Mortgage's own archive switch applies to mortgage AND transfer, not R67.
      const permitted = () => {
        try { return service === 'deduct' || typeof archiveAllowed === 'function' && archiveAllowed() === true; }
        catch (_) { return false; }
      };
      if (!permitted()) return false;
      // Only these four scalars cross the wire: never phone, forms, selfData or op guesses.
      void schedule('identity_declared', {service, name, role, source}, s, {identityAllowed: permitted});
      return true; // Queued, NOT a durability claim; the native action never awaits us.
    } catch (_) { return false; }
  }
  function visible(el) {
    if (!el?.isConnected) return false;
    for (let n = el; n && n !== d; n = n.parentElement) {
      if (n.hidden || n.inert || n.getAttribute?.('aria-hidden') === 'true' || n.style?.display === 'none' || n.style?.visibility === 'hidden') return false;
      if (n.classList?.contains('page') && !n.classList.contains('active')) return false;
      try { if (w.getComputedStyle && (w.getComputedStyle(n).display === 'none' || w.getComputedStyle(n).visibility === 'hidden')) return false; }
      catch (_) { return false; }
    }
    return true;
  }
  function namedRoot(id, selector) {
    const root = d.getElementById(id);
    if (!visible(root)) return null;
    return {host: root.querySelector(selector) || root};
  }
  function detect(s) {
    if (hint && same(hint.session, s) && visible(hint.host) && s.native.includes(hint.native) && allowed(s, hint.service, false)) return hint;
    if (hint && (!same(hint.session, s) || !visible(hint.host))) hint = null;
    let x = namedRoot('f99c-modal', '.f99c-client-shell');
    if (x && s.native.includes('compare')) return {...x, native: 'compare', service: 'personal'};
    x = namedRoot('f99m-work', '.f99m-body');
    if (x) {
      const grants = ['mortgage_quote', 'mortgage_compare'].filter(k => s.native.includes(k));
      return grants.length === 1 ? {...x, native: grants[0], service: 'mortgage'} : null;
    }
    for (const [id, raw, alt] of [['page2', 'buyout', 'bot_buyout'], ['page3', 'buyout', 'bot_buyout'],
      ['smartPage', 'smart', 'bot_smart'], ['smartResultPage', 'smart', 'bot_smart'], ['contractClientPage', 'contract', 'bot_contract']]) {
      x = namedRoot(id, '.viewport');
      if (x) { const native = s.native.includes(raw) ? raw : alt; if (s.native.includes(native)) return {...x, native, service: SERVICE[native]}; }
    }
    x = namedRoot('specialistBotPage', '.portal-shell');
    if (x) {
      let mode = '';
      try { if (typeof finoPortal !== 'undefined') mode = String(finoPortal.mode || finoPortal.strictServiceScope || ''); } catch (_) {}
      if (['buyout', 'smart'].includes(mode)) {
        const native = s.native.includes('bot_' + mode) ? 'bot_' + mode : mode;
        if (s.native.includes(native)) return {...x, native, service: SERVICE[native]};
      }
    }
    return null; // Unknown/public/human/party-link context must not borrow a code or consent.
  }
  function enter(native, host) {
    try {
      const s = safeRead(), service = SERVICE[native];
      if (s && CANONICAL.has(native) && !s.native.includes(native)) {
        const equivalents = s.native.filter(k => SERVICE[k] === service);
        if (equivalents.length === 1) native = equivalents[0];
      }
      if (!allowed(s, service, false) || !s.native.includes(native) || !visible(host) ||
          !host.closest?.('#f99m-work,#f99c-modal,#specialistBotPage,#page2,#page3,#smartPage,#smartResultPage,#contractClientPage,.re42-ov.re42-bot,.r67-ov.r67-cl,#f73-shade')) return false;
      hint = {service, native, host, session: s}; refresh(); return true;
    } catch (_) { return false; }
  }
  function el(tag, text) { const n = d.createElement(tag); if (text != null) n.textContent = text; return n; }
  function button(parent, label, action, name) {
    const b = el('button', label); b.type = 'button'; b.dataset.u103Action = name;
    b.addEventListener('click', ev => { if (ev.isTrusted === true) { try { action(); } catch (_) {} } });
    parent.append(b); return b;
  }
  function clearScope() {
    if (!scope) return;
    scope.cancelled = true; scope.root?.remove(); scope.inputs = {}; scope.place = {}; scope.position = null; scope = null;
  }
  function style() {
    if (d.getElementById('f99u103-style')) return;
    const st = el('style'); st.id = 'f99u103-style';
    st.textContent = '.f99u103{position:static!important;display:block;direction:rtl;clear:both;margin:14px 0;padding:14px;border:1px solid #aac3d1;border-radius:12px;background:#f5fafc;color:#173d51;font:14px/1.9 system-ui,sans-serif;overflow-wrap:anywhere}.f99u103 h3{font-size:17px;margin:0 0 6px}.f99u103 p{margin:6px 0}.f99u103 button{min-height:44px;margin:5px;padding:9px 13px;border:1px solid #7c9eae;border-radius:8px;background:white;color:#173d51;font:inherit;cursor:pointer}.f99u103 button:focus-visible,.f99u103 input:focus-visible{outline:3px solid #175d83;outline-offset:2px}.f99u103 button:disabled{opacity:.6;cursor:default}.f99u103-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}.f99u103 label{display:block}.f99u103 input{display:block;width:100%;max-width:100%;box-sizing:border-box;padding:8px;border:1px solid #a6bfcd;border-radius:7px;font:inherit;background:white;color:#173d51}.f99u103 [hidden]{display:none!important}@media print{.f99u103{display:none!important}}';
    (d.head || d.documentElement).append(st);
  }
  function mount(s) {
    style();
    const root = el('section'); root.className = 'f99u103'; root.dataset.u103 = 'location'; root.dir = 'rtl'; root.setAttribute('aria-label', LABEL);
    root.append(el('h3', LABEL), el('p', 'الغرض: توثيق موقع هذه الخدمة في سجل الاستخدام وبرنت المالك داخل FINO99 فقط، مع الدقة والوقت. القبول والرفض والتخطي لا تؤثر على الدخول أو الحسبة أو النتائج أو الحفظ أو المشاركة.'));
    root.append(el('p', 'لن نطلب الموقع إلا بعد موافقتك هنا وتأكيد توثيق الموافقة، مرة واحدة بلا تتبع مستمر. لا نستخدم IP أو خرائط أو تحديدًا عكسيًا أو طرفًا ثالثًا. موافقات العقود والأذونات السابقة ليست موافقة على هذا التوثيق.'));
    const fields = el('div'); fields.className = 'f99u103-fields'; s.inputs = {};
    for (let i = 0; i < PLACE_KEYS.length; i++) {
      const label = el('label', PLACE_LABELS[i] + ' — اختياري'), input = el('input');
      input.type = 'text'; input.maxLength = MAX_PLACE; input.value = ''; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocomplete', 'off'); input.dataset.u103Place = PLACE_KEYS[i];
      label.append(input); fields.append(label); s.inputs[PLACE_KEYS[i]] = input;
    }
    root.append(el('p', 'المكان المكتوب اختياري بالكامل: إفادة العميل — غير متحقق منها بواسطة GPS، ولا يُرسل إلا إذا وافقت ونجح التقاط الموقع. اتركه فارغًا إن رغبت.'), fields);
    const actions = el('div');
    s.accept = button(actions, 'أوافق على توثيق موقعي لهذه الخدمة', () => accept(s), 'accept');
    s.decline = button(actions, 'لا أوافق — متابعة الخدمة', () => decline(s, 'declined'), 'decline');
    s.skip = button(actions, 'تخطي دون مشاركة الموقع', () => decline(s, 'skipped'), 'skip');
    s.status = el('p', 'يمكنك تجاهل هذا الخيار ومتابعة الخدمة مباشرة دون أي إجراء.'); s.status.setAttribute('role', 'status'); s.status.setAttribute('aria-live', 'polite');
    s.result = el('div'); root.append(actions, s.status, s.result); s.root = root; s.host.append(root);
  }
  function lock(s) { s.accept.disabled = true; s.decline.disabled = true; for (const input of Object.values(s.inputs)) input.disabled = true; }
  function base(s) { return {service: s.service, consent_version: VERSION}; }
  function consentRef(s) { return s.consentConfirmed ? {consent_event_id: s.consentId} : {}; }
  function resultEvent(s, kind, data) {
    void schedule(kind, {...base(s), ...consentRef(s), ...data}, s.session, {geo: true, scope: s, outcome: true}).then(ok => {
      if (!geoLive(s) || s.abandoned) return;
      s.status.textContent += ok ? ' تم تأكيد تسجيل التوثيق داخل FINO99.' : ' لم نتأكد من حفظ التوثيق؛ يمكنك متابعة الخدمة، ولن نعيد طلب الموقع تلقائيًا.';
    }).catch(() => {});
  }
  function decline(s, reason) {
    if (!geoLive(s) || s.done) return;
    s.abandoned = true; s.done = true; s.position = null; s.place = {}; lock(s); s.skip.disabled = true; s.result.replaceChildren();
    for (const input of Object.values(s.inputs)) input.value = '';
    s.status.textContent = 'لم تتم مشاركة الموقع. يمكنك متابعة الخدمة دون أي تغيير.';
    // Explicit refusal is not an affirmative consent event, and carries no location/place.
    void schedule('geo_denied', {...base(s), ...consentRef(s), reason}, s.session, {geo: true, scope: s});
  }
  function readPlace(s) {
    const place = {};
    for (const key of PLACE_KEYS) {
      const value = s.inputs[key].value.trim().replace(/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, MAX_PLACE);
      if (value) place[key] = value;
    }
    return Object.keys(place).length ? {...place, place_source: 'customer_declared'} : {};
  }
  function validPosition(p, started) {
    const c = p?.coords, t = p?.timestamp;
    if (!c || !Number.isFinite(c.latitude) || Math.abs(c.latitude) > 90 || !Number.isFinite(c.longitude) || Math.abs(c.longitude) > 180 ||
        !Number.isFinite(c.accuracy) || c.accuracy < 0 || c.accuracy > 100000 || !Number.isFinite(t) || t < started || t > Date.now() + 30000) return null;
    try { return {latitude: c.latitude, longitude: c.longitude, accuracy: c.accuracy, captured_at: new Date(t).toISOString(), source: 'browser_geolocation'}; }
    catch (_) { return null; }
  }
  function unavailable(s, reason) {
    if (!geoLive(s) || s.done || s.abandoned) return;
    s.done = true; s.place = {}; s.skip.disabled = true;
    s.status.textContent = reason === 'permission_denied' ? 'رفض المتصفح مشاركة الموقع. الخدمة مستمرة دون عائق.' : 'تعذر تحديد الموقع. الخدمة مستمرة، ولا حاجة لإعادة المحاولة.';
    resultEvent(s, reason === 'permission_denied' ? 'geo_denied' : 'geo_unavailable', {reason});
  }
  function locate(s) {
    if (!geoLive(s) || s.done || s.abandoned || !s.consentConfirmed || s.geoRequested) return;
    s.geoRequested = true;
    if (w.isSecureContext === false) { unavailable(s, 'insecure_context'); return; }
    if (typeof w.navigator?.geolocation?.getCurrentPosition !== 'function') { unavailable(s, 'unsupported'); return; }
    const started = Date.now();
    s.status.textContent = 'طلب موقع اختياري واحد قيد الانتظار؛ يمكنك متابعة الخدمة الآن أو إلغاء التوثيق.';
    try {
      w.navigator.geolocation.getCurrentPosition(p => {
        if (!geoLive(s) || s.done || s.abandoned) return;
        const position = validPosition(p, started);
        if (!position) { unavailable(s, 'invalid_position'); return; }
        s.done = true; s.skip.disabled = true; s.position = position;
        s.result.replaceChildren(el('p', 'المصدر: تحديد الموقع في المتصفح (browser_geolocation)، وليس تحققًا من الهوية أو مصدرًا موثّقًا للمدينة/الحي.'),
          el('p', 'خط العرض: ' + position.latitude + ' | خط الطول: ' + position.longitude + ' | الدقة المعلنة: ±' + position.accuracy + ' متر'), el('p', 'وقت الالتقاط: ' + position.captured_at + ' (UTC)'));
        if (s.place.place_source) s.result.append(el('p', 'إفادة العميل — غير متحقق منها بواسطة GPS: ' + PLACE_KEYS.filter(k => s.place[k]).map(k => PLACE_LABELS[PLACE_KEYS.indexOf(k)] + ': ' + s.place[k]).join('، ')));
        else s.result.append(el('p', 'الدولة/المنطقة/المدينة/الحي: غير متاحة؛ لا يوجد مصدر محلي موثّق ولا إفادة اختيارية من العميل.'));
        s.status.textContent = 'تم التقاط الموقع لهذه الخدمة فقط. لا تتبع مستمر، ولم نتأكد بعد من حفظه.';
        resultEvent(s, 'geo_granted', {...position, ...s.place});
      }, error => unavailable(s, error?.code === 1 ? 'permission_denied' : error?.code === 3 ? 'timeout' : error?.code === 2 ? 'position_unavailable' : 'browser_error'),
      {enableHighAccuracy: false, timeout: 8000, maximumAge: 0});
    } catch (_) { unavailable(s, 'browser_error'); }
  }
  function accept(s) {
    if (!geoLive(s) || s.requested || s.done) return;
    s.requested = true; s.place = readPlace(s); lock(s); s.skip.textContent = 'إلغاء التوثيق والمتابعة دون مشاركة';
    s.status.textContent = 'جاري توثيق موافقتك الاختيارية فقط؛ يمكنك متابعة الخدمة الآن أو التخطي.';
    try { s.consentId = newId(); } catch (_) { s.done = true; s.skip.disabled = true; s.place = {}; s.status.textContent = 'تعذر توثيق الموافقة. لم نطلب الموقع؛ الخدمة مستمرة.'; return; }
    void schedule('geo_consent', {...base(s), accepted: true}, s.session, {geo: true, scope: s, eventId: s.consentId}).then(ok => {
      if (!geoLive(s) || s.done || s.abandoned) return;
      if (!ok) { s.done = true; s.skip.disabled = true; s.place = {}; s.status.textContent = 'تعذر تأكيد توثيق الموافقة. لم نطلب الموقع؛ يمكنك متابعة الخدمة دون تغيير.'; return; }
      s.consentConfirmed = true; locate(s);
    }).catch(() => {});
  }
  function refresh() {
    try {
      const s = safeRead(); usageRefresh(s);
      const next = s?.privacy.capture_location === true && detect(s);
      if (!next || !allowed(s, next.service, true)) { clearScope(); return; }
      if (!scope || !same(scope.session, s) || scope.native !== next.native) {
        clearScope(); scope = {session: s, service: next.service, native: next.native, host: next.host, cancelled: false, requested: false, done: false, abandoned: false, place: {}}; mount(scope);
      } else if (scope.host !== next.host || !scope.root.isConnected) { scope.host = next.host; scope.host.append(scope.root); }
    } catch (_) { clearScope(); usageClearScope(); }
  }
  function deferRefresh() {
    if (scheduled) return; scheduled = true;
    w.setTimeout(() => { scheduled = false; refresh(); }, 0);
  }
  function reset() { hint = null; clearScope(); usageReset(); for (const job of queue.splice(0)) job.resolve(false); }
  function boot() {
    d.addEventListener('click', event => {
      if (event.target?.id === 'f99x-yes') legacyDecision(true, event);
      else if (event.target?.id === 'f99x-no') legacyDecision(false, event);
    }, true);
    refresh(); // Optional auth-only scope probe; no telemetry, storage write, or geolocation.
    if (typeof w.MutationObserver === 'function') {
      const observer = new w.MutationObserver(records => {
        // S12 conceal/suspend may change generation while reusing a token. Revoke, never reuse consent.
        if (records.some(r => r.target === d.documentElement && r.attributeName === 'data-f99s12-pending')) reset();
        if (records.every(r => r.target?.closest?.('.f99u103') || r.target?.id === 'f99u103-style')) return;
        deferRefresh();
      });
      observer.observe(d.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'inert', 'style', 'data-f99s12-pending']});
    }
  }
  w.F99Usage103 = Object.freeze({version: '103.2', note, identity, enter, refresh, legacyAllowed, legacyDecision});
  w.addEventListener('pagehide', reset); w.addEventListener('popstate', reset);
  w.addEventListener('pageshow', event => { if (event.persisted) reset(); deferRefresh(); });
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, {once: true}); else boot();
})(typeof window === 'undefined' ? null : window);
