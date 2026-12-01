/* FINO99 R106 maintenance presentation only.
 * Server admission, S12 verification and financial receipts remain authoritative.
 * No customer-journey surveillance, business-RPC hooks or route interception.
 */
(function (root, factory) {
  'use strict';
  const helpers = factory();
  if (typeof module === 'object' && module.exports) module.exports = helpers;
  if (root?.document && !root.F99Maintenance) root.F99Maintenance = helpers.install(root);
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  const DEFAULT = 'نعمل حاليًا على الصيانة وتطوير بعض الأنظمة، وسنعاود العمل فور اكتمالها.';
  const MODES = new Set(['off', 'draining', 'maintenance']);
  function stateOf(value) {
    let v = value;
    if (v?.ok === true && v.state) v = v.state;
    if (!v || !MODES.has(v.mode) || typeof v.enabled !== 'boolean' || !Number.isSafeInteger(Number(v.revision)) || Number(v.revision) < 0 || (v.mode === 'off') === v.enabled) throw Error('INVALID_STATE');
    if (v.expected_return != null && (typeof v.expected_return !== 'string' || !Number.isFinite(Date.parse(v.expected_return)))) throw Error('INVALID_DATE');
    return Object.freeze({mode: v.mode, enabled: v.enabled,
      message: typeof v.message === 'string' && v.message.trim() ? v.message.slice(0, 4000) : DEFAULT,
      expected_return: v.expected_return || null, revision: Number(v.revision)});
  }
  function saudiToUTC(value) {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw Error('INVALID_DATE');
    const n = Date.parse(value + ':00+03:00');
    if (!Number.isFinite(n) || utcToSaudi(new Date(n).toISOString()) !== value) throw Error('INVALID_DATE');
    return new Date(n).toISOString();
  }
  function utcToSaudi(value) {
    if (!value) return '';
    const n = Date.parse(value); if (!Number.isFinite(n)) throw Error('INVALID_DATE');
    return new Date(n + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
  }
  function install(w) {
    const d = w.document, html = d.documentElement;
    let booted = false, landing = false, epoch = 0, issued = false, publicState = null, publicError = '', publicFlight = null;
    let departing = false;
    let ownerState = null, ownerBlockers = [], verifiedToken = '', ownerFlight = null, ownerBusy = false, ownerConfirmed = false;
    let checkedOwnerToken = '';
    let panel = null, panelToken = '', panelView = null, ownerLogin = null, ownerLoginBusy = false;
    function nativeToken() { try { return typeof finoCentralAdminToken === 'string' ? finoCentralAdminToken : ''; } catch (_) { return ''; } }
    function nativeOwner() { try { return activeAccess?.record?.owner === true && activeAccess.record.central === true && !!nativeToken(); } catch (_) { return false; } }
    function owner() { return nativeOwner() && !!verifiedToken && verifiedToken === nativeToken(); }
    // A saved/pending entry only leaves presentation to S12. It never grants access.
    function hasEntry() {
      try { return !!w.F99S12Runtime?.entry?.()?.entryToken || ['entry', 'receipt'].includes(w.F99SessionSecurity?.context?.()?.scope); }
      catch (_) { return false; }
    }
    function node(tag, text, cls) { const n = d.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
    function button(host, text, run, cls) { const b = node('button', text, cls || 'f99maint-button'); b.type = 'button'; b.addEventListener('click', () => { Promise.resolve(run()).catch(() => {}); }); host.append(b); return b; }
    function config() {
      try {
        if (typeof fino99NewCentralConfigured !== 'function' || !fino99NewCentralConfigured()) return null;
        return {url: FINO_SUPABASE_URL.replace(/\/$/, ''), key: FINO_SUPABASE_PUBLISHABLE_KEY};
      } catch (_) { return null; }
    }
    function renderLanding() {
      if (!booted) return;
      const closed = landing && publicState?.enabled === true;
      html.setAttribute('data-f99maint', !landing ? 'off' : closed ? publicState.mode : publicState?.mode === 'off' && !publicError ? 'off' : 'checking');
      const surface = d.getElementById('f99maint-surface');
      if (surface) {
        surface.hidden = !closed;
        const text = surface.querySelector('[data-maint-message]'); if (text && closed) text.textContent = publicState.message;
        const date = surface.querySelector('[data-maint-expected]');
        if (date && closed) date.textContent = publicState.expected_return ? new Intl.DateTimeFormat('ar-SA', {timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short', calendar: 'gregory'}).format(new Date(publicState.expected_return)) + ' (توقيت السعودية)' : 'سنعود قريبًا';
        const error = surface.querySelector('[data-maint-error]'); if (error) { error.textContent = publicError; error.hidden = !publicError; }
      }
      const error = d.getElementById('f99maint-boot-error');
      if (error) { error.hidden = !(landing && !closed && publicError); const text = error.querySelector('p'); if (text && publicError) text.textContent = publicError; }
    }
    function cancelPublicRead() {
      if (publicFlight) { w.clearTimeout(publicFlight.timer); publicFlight.controller.abort(); publicFlight = null; }
    }
    function sessionStarted() {
      // Direct native session lifecycle only; never called from business requests.
      landing = false; epoch++; issued = false; publicState = null; publicError = ''; cancelPublicRead(); renderLanding();
    }
    function prepareReload() { departing = true; epoch++; cancelPublicRead(); }
    function landingShown() {
      if (departing) return;
      if (nativeOwner() || hasEntry()) { sessionStarted(); return; }
      if (w.F99SessionSecurity?.loginInProgress?.() || ownerLoginBusy || landing) return;
      landing = true; epoch++; issued = false; publicState = null; publicError = ''; renderLanding();
      void readLanding(false);
    }
    function readLanding(explicit) {
      if (!landing || nativeOwner() || hasEntry() || ownerLoginBusy) return Promise.resolve(null);
      if (publicFlight) return publicFlight.promise;
      if (issued && !explicit) return Promise.resolve(publicState);
      issued = true;
      const request = {epoch, controller: new w.AbortController(), timer: null, promise: null};
      publicFlight = request;
      request.promise = (async () => {
        try {
          const c = config(); if (!c) throw Error('CONFIG_MISSING');
          // Bound only the single landing read. No timer survives session admission.
          request.timer = w.setTimeout(() => request.controller.abort(), 8000);
          const r = await w.fetch(c.url + '/rest/v1/rpc/f99maint_status', {method: 'GET', headers: {apikey: c.key, Accept: 'application/json'}, cache: 'no-store', signal: request.controller.signal});
          if (!r.ok) throw Error(r.status === 402 ? 'HTTP_402' : 'CONNECTION');
          const next = stateOf(await r.json());
          if (landing && epoch === request.epoch) { publicState = next; publicError = ''; }
          return next;
        } catch (e) {
          if (landing && epoch === request.epoch) publicError = e.message === 'HTTP_402' ? 'تعذر الاتصال بالخدمة مؤقتًا. لن تُجرى محاولات تلقائية؛ أعد المحاولة عند رغبتك.' : 'تعذر تأكيد حالة المنصة. أعد المحاولة عند رغبتك؛ لم نعتمد إتاحة محلية.';
          return null;
        } finally {
          w.clearTimeout(request.timer);
          if (publicFlight === request) publicFlight = null;
          if (landing && epoch === request.epoch) renderLanding();
        }
      })();
      return request.promise;
    }
    function publicSurfaceReady() {
      for (const id of ['f99maint-boot-retry', 'f99maint-status-retry']) {
        const b = d.getElementById(id);
        if (b && !b.dataset.maintBound) { b.dataset.maintBound = '1'; b.addEventListener('click', () => { void readLanding(true); }); }
      }
      // Reuse the native discreet entry class on the first/last public surfaces.
      for (const host of [d.getElementById('f99maint-boot'), d.getElementById('f99maint-surface'), d.getElementById('f99l-root')]) {
        if (!host || host.querySelector('[data-maint-owner-entry]')) continue;
        for (const position of ['first', 'last']) {
          const b = button(host, '', () => openOwnerLogin(host.id === 'f99maint-surface'), 'admin-secret-trigger f99maint-secret');
          b.setAttribute('aria-label', 'دخول المالك'); b.dataset.position = position; b.dataset.maintOwnerEntry = '1';
        }
      }
      renderLanding();
    }
    async function ownerCall(token, action, message = null, expected = null) {
      const c = config(); if (!c || !token) throw Error('OWNER_REQUIRED');
      const r = await w.fetch(c.url + '/rest/v1/rpc/f99maint_owner', {method: 'POST',
        headers: {apikey: c.key, Accept: 'application/json', 'Content-Type': 'application/json', 'x-f99maint-admin-token': token, 'x-f99maint-device-id': finoCentralDeviceId()},
        body: JSON.stringify({p_token: token, p_action: action, p_message: message, p_expected_return: expected})});
      let value; try { value = await r.json(); } catch (_) { throw Error('CONNECTION'); }
      if (!r.ok || value?.ok !== true) { const e = Error('SERVER_DENIED'); e.code = value?.reason; throw e; }
      return value;
    }
    function ownerHeaders() {
      if (!owner()) return {};
      return {'x-f99maint-device-id': finoCentralDeviceId(), 'x-f99maint-admin-token': nativeToken()};
    }
    function removePanel() { panel?.remove(); panel = null; panelToken = ''; panelView = null; }
    function acceptOwnerState(value, token) {
      if (!nativeOwner() || nativeToken() !== token) throw Error('SESSION_CHANGED');
      ownerState = stateOf(value); verifiedToken = token; ownerConfirmed = true;
      const blockers = value?.blockers || value?.drain_progress?.blockers;
      ownerBlockers = Array.isArray(blockers) ? blockers.filter(x => typeof x === 'string').slice(0, 12) : [];
      mountOwner(); panelView?.show(true);
    }
    function ownerAuthenticated(explicit = false) {
      if (!nativeOwner()) { verifiedToken = ''; ownerState = null; ownerConfirmed = false; removePanel(); return Promise.resolve(false); }
      sessionStarted();
      const token = nativeToken();
      if (panelToken && panelToken !== token) { removePanel(); ownerState = null; ownerConfirmed = false; verifiedToken = ''; }
      mountOwner();
      if (ownerFlight?.token === token) return ownerFlight.promise;
      if (!panelView) return Promise.resolve(false);
      if (!explicit && checkedOwnerToken === token) return Promise.resolve(owner());
      if (!explicit && owner() && ownerConfirmed) { panelView?.show(true); return Promise.resolve(true); }
      checkedOwnerToken = token;
      panelView.status.textContent = 'جارٍ قراءة الحالة المركزية للمالك…';
      const request = {token, promise: null}; ownerFlight = request;
      request.promise = ownerCall(token, 'status').then(value => {
        if (!nativeOwner() || nativeToken() !== token) return false;
        acceptOwnerState(value, token); return true;
      }).catch(() => {
        if (nativeOwner() && nativeToken() === token && panelToken === token) {
          ownerConfirmed = false; panelView?.show();
          if (panelView) panelView.status.textContent = 'تعذر تأكيد الحالة المركزية. أعد قراءة الحالة عند رغبتك؛ لم نغيّر جلسة المالك.';
        }
        return false;
      }).finally(() => {
        if (ownerFlight === request) ownerFlight = null;
        if (panelToken === token && panelView) panelView.refresh.disabled = ownerBusy;
      });
      panelView.refresh.disabled = true;
      return request.promise;
    }
    function mountOwner() {
      if (!nativeOwner()) return;
      const host = d.querySelector('#f99od13-desktop .f38-home') || d.querySelector('#f99od13-desktop .f99od13-main') || d.getElementById('f99od13-desktop') || d.querySelector('#ownerHub .owner-shell') || d.getElementById('ownerHub');
      if (!host) return;
      const token = nativeToken();
      if (panel?.isConnected && panelToken === token) { if (panel.parentNode !== host) host.append(panel); return; }
      removePanel(); panelToken = token;
      panel = node('section', null, 'f99maint-owner'); panel.id = 'f99maint-owner-settings'; panel.dir = 'rtl';
      panel.append(node('h2', 'وضع الصيانة — FINO99'), node('p', 'تغيير مركزي للمالك فقط. الحفظ يبقي جلستك وأدواتك الحالية، ولا يسجّل خروجك.'));
      const status = node('p', '', 'f99maint-owner-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
      const message = node('textarea'); message.rows = 4; message.maxLength = 4000;
      const expected = node('input'); expected.type = 'datetime-local'; expected.step = '60';
      function field(label, n) { const l = node('label', null, 'f99maint-field'); l.append(node('span', label), n); panel.append(l); }
      field('النص الذي يظهر للعميل', message); field('العودة المتوقعة بتوقيت السعودية (UTC+03:00) — اختياري', expected);
      const actions = node('div', null, 'f99maint-actions'); panel.append(actions, status);
      const toggle = button(actions, 'تفعيل الصيانة', () => save(ownerState?.enabled ? 'disable' : 'enable'), 'f99maint-button f99maint-warning');
      const update = button(actions, 'حفظ النص والوقت', () => save('update'));
      const refresh = button(actions, 'تحديث الحالة من الخادم', () => ownerAuthenticated(true));
      function show(resetDraft = false) {
        const confirmed = owner() && ownerConfirmed;
        toggle.disabled = update.disabled = ownerBusy || !confirmed; refresh.disabled = ownerBusy || !!ownerFlight;
        toggle.textContent = confirmed && ownerState.enabled ? 'تعطيل الصيانة' : 'تفعيل الصيانة';
        if (!confirmed) { status.textContent = 'لم تُؤكد الحالة المركزية بعد.'; return; }
        status.textContent = ownerState.enabled ? (ownerState.mode === 'draining' ? 'الحالة المركزية: انتظار اكتمال العمليات الجارية.' : 'الحالة المركزية: الصيانة مفعّلة.') : 'الحالة المركزية: الصيانة غير مفعّلة.';
        if (ownerBlockers.length) status.textContent += ' موانع الخادم: ' + ownerBlockers.join('؛ ') + '.';
        if (resetDraft) { message.value = ownerState.message; expected.value = utcToSaudi(ownerState.expected_return); }
      }
      async function save(action) {
        if (ownerBusy || ownerFlight || !owner() || !ownerConfirmed || panelToken !== nativeToken()) return;
        const t = nativeToken(), view = panelView; let date;
        try { date = saudiToUTC(expected.value); } catch (_) { status.textContent = 'أدخل وقتًا سعوديًا صالحًا، أو اتركه فارغًا.'; return; }
        ownerBusy = true; show(); status.textContent = 'جارٍ الحفظ في الخادم…';
        try {
          const value = await ownerCall(t, action, message.value.trim() || DEFAULT, date);
          if (!owner() || nativeToken() !== t || panelView !== view) return;
          acceptOwnerState(value, t); status.textContent += ' حُفظ الإعداد؛ جلسة المالك وأدواته باقية.';
        } catch (e) {
          if (nativeOwner() && nativeToken() === t && panelView === view) {
            ownerConfirmed = false;
            status.textContent = 'لم يؤكد الخادم الحفظ. أعد قراءة الحالة قبل تغيير آخر؛ لم نعتمد حالة محلية أو نغيّر الجلسة.';
            if (typeof e.code === 'string' && /^F99MAINT_[A-Z_]{1,100}$/.test(e.code)) status.textContent += ' سبب الخادم: ' + e.code;
          }
        } finally {
          ownerBusy = false;
          if (panelView === view) { toggle.disabled = update.disabled = !ownerConfirmed; refresh.disabled = false; }
        }
      }
      panelView = {status, show, refresh}; show(); host.append(panel);
    }
    function closeLogin() { if (ownerLogin) { ownerLogin.querySelector('input').value = ''; ownerLogin.remove(); ownerLogin = null; } }
    function openOwnerLogin(fromMaintenanceDot = false) {
      const restrictedCopy = fromMaintenanceDot === true && publicState?.enabled === true;
      if (nativeOwner()) { w.openOwnerHub?.(); return; }
      if (ownerLogin) return;
      ownerLogin = node('div', null, 'f99maint-login'); ownerLogin.id = 'f99maint-owner-login'; ownerLogin.setAttribute('role', 'dialog'); ownerLogin.setAttribute('aria-modal', 'true'); ownerLogin.setAttribute('aria-label', restrictedCopy ? 'رمز الدخول' : 'دخول المالك');
      const box = node('form', null, 'f99maint-login-card'), input = node('input'); input.type = 'password'; input.autocomplete = 'current-password'; input.spellcheck = false; input.setAttribute('aria-label', restrictedCopy ? 'رمز الدخول' : 'كود المالك الأصلي');
      const msg = node('p'); msg.setAttribute('role', 'status');
      if (restrictedCopy) {
        const warning = node('h2', 'تحذير أمني — دخول مقيّد'); warning.style.color = '#b42318';
        box.append(warning, node('p', 'يُمنع الدخول لغير المصرح لهم، وقد تعرّض محاولات الدخول غير المشروعة مرتكبها للمساءلة القانونية.'), input, msg);
      } else box.append(node('h2', 'دخول المالك'), node('p', 'أدخل كود المالك الأصلي. الخادم وحده يتحقق من الهوية؛ لا تُفتح لوحة الإدارة للعملاء.'), input, msg);
      const enter = button(box, 'دخول', submit), cancel = button(box, 'إلغاء', closeLogin);
      async function submit() {
        if (ownerLoginBusy || !input.value.trim()) return;
        ownerLoginBusy = true; enter.disabled = cancel.disabled = true;
        let code = input.value.trim(), nativeAccepted = false; const dialog = ownerLogin;
        input.value = ''; msg.textContent = 'جارٍ التحقق من المالك في الخادم…';
        try {
          // Existing S12 code-only endpoint obtains both central owner proofs and native verification.
          const admission = await w.F99SessionSecurity.maintenanceOwnerLogin(code); code = ''; nativeAccepted = true;
          const r = admission.data; stateOf(admission.ownerState);
          const entry = w.F99SessionSecurity.entryContext();
          if (ownerLogin !== dialog || !entry || entry.entryToken !== r.entry_token || entry.deviceId !== finoCentralDeviceId()) throw Error('OWNER_DENIED');
          finoCentralAdminToken = r.admin_token; finoCentralDashboardCache = null;
          finoSafeSessionSet(FINO_CENTRAL_ADMIN_TOKEN_KEY, finoCentralAdminToken);
          activeAccess = {record: {central: true, owner: true, free: true, dynamic: true, label: r.code_name || 'المالك', centralData: r},
            state: {central: true, entryToken: r.entry_token, expiresAt: r.entry_expires_at ? Date.parse(r.entry_expires_at) : r.expires_at ? Date.parse(r.expires_at) : 0,
              entriesLeft: r.entries_left, maxRestarts: Number(r.max_restarts_per_entry || 0)}};
          finoPortal.adminUnlocked = true; finoAdminUnlocked = true; clientName = ''; pendingAccessAfterLogin = null;
          sessionStarted(); acceptOwnerState(admission.ownerState, r.admin_token); closeLogin(); w.openOwnerHub?.(); w.F99OwnerDesktop?.refresh?.(); mountOwner();
        } catch (e) {
          if (nativeAccepted) { verifiedToken = ''; ownerConfirmed = false; removePanel(); w.finoCentralClearEntry?.(); }
          msg.style.color = '#b42318'; msg.textContent = restrictedCopy && !nativeAccepted && e?.message === 'OWNER_DENIED' ? 'رمز غير صحيح. يُحذّر من تكرار محاولات الدخول دون تصريح.' : 'لم يكتمل التحقق من المالك. لم نفتح الإدارة أو نستخدم دخول العملاء.';
        } finally { code = ''; ownerLoginBusy = false; enter.disabled = cancel.disabled = false; }
      }
      box.addEventListener('submit', e => { e.preventDefault(); void submit(); }); ownerLogin.append(box); d.body.append(ownerLogin); input.focus();
    }
    function boot() { booted = true; publicSurfaceReady(); landingShown(); if (nativeOwner()) void ownerAuthenticated(); }
    // Owner DOM lifecycle moves/removes the existing panel only; it performs no status read.
    w.addEventListener('f99owner:mounted', mountOwner);
    w.addEventListener('f99owner:destroyed', removePanel);
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, {once: true}); else boot();
    return Object.freeze({version: 'R106-landing-owner-only', publicSurfaceReady, landingShown, sessionStarted, prepareReload,
      ownerAuthenticated, ownerHeaders, openOwnerLogin, refresh: () => readLanding(true)});
  }
  return Object.freeze({DEFAULT, stateOf, saudiToUTC, utcToSaudi, install});
});
