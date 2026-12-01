/* FINO99 R106 maintenance-only. No public/local flag is an authorization source.
 * The DB fence/receipt contract is authoritative. Never cancel or rewrite business fetches.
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
  const START_RPC = new Set(['f99v23_client_open_atomic', 'f99v6_client_open_atomic', 'fino_client_open_code',
    'f99v23_client_resume_code', 'f99v3_client_resume_code', 'f99s12_receipt_login',
    'f99v22_client_restart', 'f99v7_consume_calculation', 'f99v21_consume_calculation', 'f99r54_client_meter', 'f99r65_client_meter', 'f99calc_admit']);
  const METERS = new Set(['f99v7_consume_calculation', 'f99v21_consume_calculation']);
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
    const FRESH = 60000;
    let state = null, checked = 0, pending = null, etag = '', timer = null, circuit = false, error = '';
    let lastActivity = Date.now(), verifiedToken = '', verifying = null, panel = null, panelToken = '', ownerBusy = false;
    let flight = 0, continuation = false, calcOutputVisible = false, ownerLogin = null, channel = null, started = false;
    let ownerBlockers = [];
    let invalidateTimer = null, refreshFor = null;
    const operations = new Map();
    const START_NODES = '#f99l-start,#f99l-enter,#f99l-code-link,#packageRenewBtn,#f99s-modal a,#f99s-modal button,[data-f99-maint-start]';
    const OWNER_ENTRY = '.admin-secret-trigger';
    const DENIED = () => ({ok: false, data: {ok: false, reason: state?.enabled ? 'MAINTENANCE_ACTIVE' : 'MAINTENANCE_STATE_UNAVAILABLE'}});
    // These lexical variables belong to the original native runtime, not window flags.
    // Pending calc is a visibility hint ONLY, never admission or receipt authorization.
    function calcPending() { try { return calcOutputVisible || w.F99CalcCommit?.hasPending?.() === true; } catch (_) { return calcOutputVisible; } }
    function nativeToken() { try { return typeof finoCentralAdminToken === 'string' ? finoCentralAdminToken : ''; } catch (_) { return ''; } }
    function nativeOwner() { try { return activeAccess?.record?.owner === true && activeAccess.record.central === true && !!nativeToken(); } catch (_) { return false; } }
    function owner() { return nativeOwner() && !!verifiedToken && verifiedToken === nativeToken(); }
    function fresh() { return !!state && Date.now() - checked < FRESH; }
    function blocked() { return !owner() && (!started || !state || state.enabled || !fresh()); }
    // A stale public OFF affects admission, not the current S12-authorized conversation.
    // Never derive authorization from DOM, an outstanding receipt or the cached OFF.
    const chatPages = new Set(['specialistBotPage', 'page3', 'smartResultPage']);
    const customerDialogs = '.re42-ov.re42-bot,.r67-ov.r67-cl', boundDialogs = new WeakMap();
    function currentCustomer() {
      if (html.hasAttribute('data-f99s12-pending')) return null;
      try {
        const rt=w.F99S12Runtime, sec=w.F99SessionSecurity, e=sec?.entryContext?.();
        if (!e?.entryToken || !e.deviceId || rt?.owner?.() !== false || rt.entry()?.entryToken !== e.entryToken || rt.device() !== e.deviceId) return null;
        return {e, sec};
      } catch (_) { return null; }
    }
    function dialogService(node) { return node.classList.contains('r67-cl') ? 'dbr_check' : node.classList.contains('re54-tr') ? 'mortgage_buyout' : 'mortgage_quote'; }
    function bindDialogs(records) {
      for (const rec of records) for (const node of rec.addedNodes) {
        if (!node.matches?.(customerDialogs) || boundDialogs.has(node)) continue;
        const c=currentCustomer();
        if (c && c.sec.context().state?.allowed_services?.includes(dialogService(node))) boundDialogs.set(node,c.e);
      }
    }
    function retainChat() {
      if (state?.mode !== 'off' || fresh()) return false;
      const c=currentCustomer(); if (!c) return false;
      const page=d.querySelector('.page.active');
      if (page && chatPages.has(page.id) && c.sec.allowPage(page.id)===true) return true;
      for (const node of d.querySelectorAll(customerDialogs)) {
        const origin=boundDialogs.get(node);
        if(origin?.entryToken===c.e.entryToken && origin.deviceId===c.e.deviceId && c.sec.context().state?.allowed_services?.includes(dialogService(node)))return true;
      }
      return false;
    }
    function recheckStaleOff() {
      if (!started || state?.mode !== 'off' || fresh() || pending || error || circuit || d.hidden || refreshFor === checked) return;
      refreshFor = checked; void publicStatus(false); // one flight per stale observation; no timer or failure loop
    }
    function node(tag, text, cls) { const n = d.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
    function button(host, text, run, cls) { const b = node('button', text, cls || 'f99maint-button'); b.type = 'button'; b.addEventListener('click', () => { Promise.resolve(run()).catch(() => {}); }); host.append(b); return b; }
    function response(r) {
      if (!r?.ok) { const e = Error(r?.httpStatus === 402 ? 'HTTP_402' : r?.configMissing ? 'CONFIG_MISSING' : 'CONNECTION'); e.code = r?.data?.reason; throw e; }
      if (r.data?.ok === false) { const e = Error('SERVER_DENIED'); e.code = r.data.reason; throw e; }
      return r.data;
    }
    function config() {
      try {
        if (typeof fino99NewCentralConfigured !== 'function' || !fino99NewCentralConfigured()) return null;
        return {url: FINO_SUPABASE_URL.replace(/\/$/, ''), key: FINO_SUPABASE_PUBLISHABLE_KEY};
      } catch (_) { return null; }
    }
    function publicStatus(force) {
      if (pending) return pending;
      if (!force && fresh()) return Promise.resolve(state);
      if (circuit && !force) return Promise.resolve(null);
      pending = (async () => {
        const c = config();
        if (!c) throw Error('CONFIG_MISSING');
        // Only this read has a timeout; no existing business request is touched.
        const ctrl = new AbortController(), timeout = w.setTimeout(() => ctrl.abort(), 8000);
        try {
          const headers = {apikey: c.key, Accept: 'application/json'};
          if (etag) headers['If-None-Match'] = etag;
          const r = await w.fetch(c.url + '/rest/v1/rpc/f99maint_status', {method: 'GET', headers, cache: 'no-cache', signal: ctrl.signal});
          if (r.status === 402) { circuit = true; throw Error('HTTP_402'); }
          if (r.status === 304 && state) { checked = Date.now(); error = ''; circuit = false; return state; }
          if (!r.ok) throw Error('CONNECTION');
          const v = stateOf(await r.json());
          // A stale cache response must not roll a newer owner commit backwards.
          if (!state || v.revision >= state.revision) state = v;
          etag = r.headers.get('etag') || ''; checked = Date.now(); error = ''; circuit = false;
          return state;
        } finally { w.clearTimeout(timeout); }
      })().catch(e => {
        error = e.message === 'HTTP_402' ? 'تعذر الاتصال بالخدمة مؤقتًا. لن تُجرى محاولات تلقائية؛ حاول التحقق لاحقًا.' :
          e.message === 'CONFIG_MISSING' ? 'خدمة الحالة غير مهيأة. الدخول والشراء متوقفان حتى يؤكد الخادم إتاحة المنصة.' :
          'تعذر تأكيد حالة المنصة. لم نفتح الدخول أو الشراء؛ حاول التحقق لاحقًا.';
        // Preserve confirmed enabled state; never convert an outage into off.
        checked = 0; return null;
      }).finally(() => { pending = null; reconcile(); schedule(); });
      return pending;
    }
    async function ownerCall(token, action, message = null, expected = null) {
      if (!token || typeof w.finoRpc !== 'function') throw Error('OWNER_REQUIRED');
      return maintenanceRequest('f99maint_owner', {p_token: token, p_action: action, p_message: message, p_expected_return: expected}, token);
    }
    async function maintenanceRequest(fn, args, token = '', nonce = '') {
      const c = config(); if (!c) throw Error('CONFIG_MISSING');
      const headers = {apikey: c.key, Accept: 'application/json', 'Content-Type': 'application/json'};
      if (token) { headers['x-f99maint-admin-token'] = token; headers['x-f99maint-device-id'] = finoCentralDeviceId(); }
      if (nonce) headers['x-client-info'] = 'fino99-login-v12/' + nonce;
      // Owner mutations are never automatically retried or aborted on maintenance changes.
      const r = await w.fetch(c.url + '/rest/v1/rpc/' + fn, {method: 'POST', headers, body: JSON.stringify(args)});
      let data; try { data = await r.json(); } catch (_) { throw Error('CONNECTION'); }
      return response({ok: r.ok, httpStatus: r.status, data});
    }
    function ownerHeaders() {
      if (!owner()) return {};
      return {'x-f99maint-device-id': finoCentralDeviceId(), 'x-f99maint-admin-token': nativeToken()};
    }
    function acceptOwnerState(v) {
      const next = stateOf(v);
      if (!state || next.revision >= state.revision) state = next;
      if (Array.isArray(v?.blockers)) ownerBlockers = v.blockers.filter(x => typeof x === 'string').slice(0, 12);
      checked = Date.now(); error = ''; etag = ''; reconcile(); schedule();
    }
    function verifyOwner() {
      const token = nativeToken();
      if (!nativeOwner()) { verifiedToken = ''; reconcile(); return Promise.resolve(false); }
      if (verifiedToken === token) return Promise.resolve(true);
      if (verifying) return verifying;
      verifying = ownerCall(token, 'status').then(v => {
        if (!nativeOwner() || nativeToken() !== token) return false;
        acceptOwnerState(v); verifiedToken = token; reconcile(); mountOwner(); return true;
      }).catch(() => { verifiedToken = ''; reconcile(); return false; }).finally(() => { verifying = null; });
      return verifying;
    }
    function surface() { return d.getElementById('f99maint-surface'); }
    function paintSurface(hold) {
      const s = surface();
      if (s) {
        s.hidden = !(hold && state?.enabled);
        const text = s.querySelector('[data-maint-message]'); if (text && state?.enabled) text.textContent = state.message;
        const date = s.querySelector('[data-maint-expected]');
        if (date) date.textContent = state?.expected_return ? new Intl.DateTimeFormat('ar-SA', {timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short', calendar: 'gregory'}).format(new Date(state.expected_return)) + ' (توقيت السعودية)' : 'سنعود قريبًا';
        const info = s.querySelector('[data-maint-error]'); if (info) { info.textContent = error; info.hidden = !error; }
      }
      const bootError = d.getElementById('f99maint-boot-error');
      if (bootError) bootError.hidden = !(hold && !state?.enabled && error);
    }
    let retryWired = false;
    function publicSurfaceReady() {
      const retry = d.getElementById('f99maint-boot-retry');
      if (retry && !retryWired) {
        retryWired = true; retry.addEventListener('click', () => { circuit = false; void publicStatus(true); });
      }
      reconcile();
    }
    function reconcile() {
      if (!started) {
        // The approved public landing can paint after OFF, even if unrelated scripts
        // delay DOMContentLoaded. Only that subtree is visible and remains inert.
        const display = state?.enabled ? state.mode : state?.mode === 'off' && fresh() ? 'public-shell' : 'checking';
        html.setAttribute('data-f99maint', display); paintSurface(display !== 'public-shell');
        return;
      }
      if (!d.body) return;
      if (verifiedToken && verifiedToken !== nativeToken()) verifiedToken = '';
      const hold = blocked() && !retainChat() && !((continuation || flight > 0 || operations.size > 0 || calcPending()) && state?.enabled);
      html.setAttribute('data-f99maint', hold ? (state?.enabled ? state.mode : 'checking') : 'off');
      // Do not render or disclose any administrative panel to customers.
      if (!owner() && panel) { panel.remove(); panel = null; panelToken = ''; }
      paintSurface(hold);
      let drain = d.getElementById('f99maint-drain');
      if (!hold && state?.enabled && !owner()) {
        if (!drain) { drain = node('aside', null, 'f99maint-drain'); drain.id = 'f99maint-drain'; drain.setAttribute('role', 'status');
          drain.append(node('p', 'الصيانة مفعّلة. أكمل العملية التي بدأت فقط؛ لا يمكن بدء عملية جديدة.'));
          button(drain, 'انتهيت — عرض حالة الصيانة', () => { if (flight > 0 || w.F99CalcCommit?.hasPending?.()) return; continuation = false; calcOutputVisible = false; operations.clear(); reconcile(); }); d.body.append(drain); }
      } else drain?.remove();
      if (owner()) mountOwner(); else recheckStaleOff();
    }
    function schedule() {
      w.clearTimeout(timer); timer = null;
      if (!started || circuit || d.hidden) return;
      // OFF has no periodic background polling. Freshness revalidates on trusted use/visibility.
      if (!state?.enabled) return;
      timer = w.setTimeout(() => { if (!d.hidden && !circuit) void publicStatus(false); }, FRESH + 100);
    }
    function invalidate() {
      if (d.hidden || circuit) return;
      // Coalesce event bursts. A fresh OFF cache must not swallow an owner save notification.
      w.clearTimeout(invalidateTimer);
      invalidateTimer = w.setTimeout(async () => {
        if (pending) await pending;
        if (d.hidden || circuit) return;
        checked = 0; void publicStatus(false);
      }, 250);
    }
    function notify() { try { channel?.postMessage({kind: 'invalidate'}); } catch (_) {} w.dispatchEvent(new CustomEvent('f99maint:changed')); }
    function mountOwner() {
      if (!owner()) return;
      const host = d.querySelector('#f99od13-desktop .f38-home') || d.querySelector('#f99od13-desktop .f99od13-main') || d.getElementById('f99od13-desktop') || d.querySelector('#ownerHub .owner-shell') || d.getElementById('ownerHub');
      if (!host) return;
      if (panel?.isConnected && panelToken === verifiedToken) {
        if (panel.parentNode !== host) host.append(panel); // Keep drafts/listeners out of the collapsed legacy shell.
        return;
      }
      panel?.remove(); panelToken = verifiedToken;
      panel = node('section', null, 'f99maint-owner'); panel.id = 'f99maint-owner-settings'; panel.dir = 'rtl';
      panel.append(node('h2', 'وضع الصيانة — FINO99'), node('p', 'تغيير مركزي للمالك فقط. الحفظ يبقي جلستك وأدواتك الحالية، ولا يسجّل خروجك.'));
      const status = node('p', '', 'f99maint-owner-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
      const message = node('textarea'); message.rows = 4; message.maxLength = 4000; message.value = state?.message || DEFAULT;
      const expected = node('input'); expected.type = 'datetime-local'; expected.step = '60'; expected.value = utcToSaudi(state?.expected_return);
      const utc = node('p', '', 'f99maint-utc');
      function field(label, n) { const l = node('label', null, 'f99maint-field'); l.append(node('span', label), n); panel.append(l); }
      field('النص الذي يظهر للعميل', message); field('العودة المتوقعة بتوقيت السعودية (UTC+03:00) — اختياري', expected);
      const explain = () => { try { utc.textContent = expected.value ? 'يُرسل للخادم UTC: ' + saudiToUTC(expected.value) : 'عند ترك الوقت فارغًا يظهر: سنعود قريبًا'; } catch (_) { utc.textContent = 'الوقت غير صالح؛ لم يُحفظ.'; } };
      expected.addEventListener('input', explain); explain(); panel.append(utc);
      const actions = node('div', null, 'f99maint-actions'); panel.append(actions, status);
      function show() {
        status.textContent = state?.enabled ? (state.mode === 'draining' ? 'الحالة المركزية: انتظار اكتمال العمليات الجارية.' : 'الحالة المركزية: الصيانة مفعّلة.') : 'الحالة المركزية: الصيانة غير مفعّلة.';
        if (ownerBlockers.length) status.textContent += ' موانع التفعيل في الخادم: ' + ownerBlockers.map(x => ({
          F99MAINT_DRAIN_CORRELATION_UNPROVEN: 'إكمال العمليات الجارية غير موثق',
          F99MAINT_NATIVE_HOOK_COVERAGE_UNVERIFIED: 'حماية بدء العمليات في الخادم غير موثقة',
          F99MAINT_LEGACY_PENDING_UNADAPTED: 'توجد عمليات قديمة معلقة لا يمكن إكمالها بأمان؛ بقيت الصيانة متوقفة',
          F99MAINT_PENDING_FINALIZER_UNADAPTED: 'إكمال العمليات المعلقة غير مربوط بإيصالات موثوقة',
          F99MAINT_RECEIPT_FINALIZER_OR_CANCELLATION_UNPROVEN: 'إكمال الإيصال أو حفظ الحقوق عند الإلغاء غير موثق',
          F99MAINT_EFFECTIVE_ENTITLEMENT_CLOCK_UNVERIFIED: 'حفظ مدد وحقوق العملاء غير موثق',
          F99MAINT_RIGHTS_ADAPTER_REQUIRED: 'حفظ مدد وحقوق العملاء غير موثق'
        })[x] || x).join('؛ ') + '.';
      }
      async function save(action) {
        if (ownerBusy || !owner() || panelToken !== nativeToken()) return;
        const t = nativeToken(); let payload;
        try { payload = {message: message.value.trim() || DEFAULT, expected: saudiToUTC(expected.value)}; } catch (_) { status.textContent = 'أدخل وقتًا سعوديًا صالحًا، أو اتركه فارغًا.'; return; }
        ownerBusy = true; for (const b of actions.querySelectorAll('button')) b.disabled = true; status.textContent = 'جارٍ التحقق والحفظ في الخادم…';
        try {
          const result = await ownerCall(t, action, payload.message, payload.expected);
          if (!owner() || nativeToken() !== t) throw Error('SESSION_CHANGED');
          acceptOwnerState(result); show(); status.textContent += ' حُفظ الإعداد؛ أدوات المالك وجلسة الدخول باقية.'; toggle.textContent = state.enabled ? 'تعطيل الصيانة' : 'تفعيل الصيانة'; notify();
        } catch (e) {
          status.textContent = ['DRAIN_BINDING_REQUIRED','DRAIN_UNPROVEN','F99MAINT_DRAIN_CORRELATION_UNPROVEN'].includes(e.code) ? 'لم تُفعّل الصيانة: يلزم توثيق إكمال العمليات الجارية في الخادم.' : 'لم يؤكد الخادم الحفظ. قد يكون الرد فُقد؛ تحقق من الحالة قبل إعادة التغيير. لم نغيّر الجلسة أو نحفظ محليًا.';
          if (typeof e.code === 'string' && e.code.startsWith('F99MAINT_')) status.textContent += ' سبب الخادم: ' + e.code;
        } finally { ownerBusy = false; for (const b of actions.querySelectorAll('button')) b.disabled = false; }
      }
      const toggle = button(actions, state?.enabled ? 'تعطيل الصيانة' : 'تفعيل الصيانة', () => save(state?.enabled ? 'disable' : 'enable'), 'f99maint-button f99maint-warning');
      button(actions, 'حفظ النص والوقت', () => save('update'));
      button(actions, 'تحقق من اكتمال العمليات', async () => {
        if (ownerBusy || !owner() || panelToken !== nativeToken()) return;
        const t = nativeToken(); ownerBusy = true;
        for (const b of actions.querySelectorAll('button')) b.disabled = true;
        try {
          const result = await ownerCall(t, 'status');
          if (!owner() || nativeToken() !== t) throw Error('SESSION_CHANGED');
          acceptOwnerState(result); ownerBlockers = Array.isArray(result?.drain_progress?.blockers) ? result.drain_progress.blockers : [];
          show(); toggle.textContent = state.enabled ? 'تعطيل الصيانة' : 'تفعيل الصيانة';
          if (state.mode === 'draining') status.textContent += ' بدء عمليات جديدة مغلق؛ تُستكمل الإيصالات الموثوقة فقط. يمكنك تعطيل الصيانة دون حذف الحقوق المعلقة.';
        } catch (_) { status.textContent = 'تعذر تأكيد اكتمال العمليات؛ لم نغيّر الحالة أو جلسة المالك.'; }
        finally { ownerBusy = false; for (const b of actions.querySelectorAll('button')) b.disabled = false; }
      });
      button(actions, 'تحديث الحالة من الخادم', async () => {
        if (ownerBusy || !owner()) return; const t = nativeToken();
        try { const result = await ownerCall(t, 'status'); if (!owner() || t !== nativeToken()) return; acceptOwnerState(result); message.value = state.message; expected.value = utcToSaudi(state.expected_return); explain(); toggle.textContent = state.enabled ? 'تعطيل الصيانة' : 'تفعيل الصيانة'; show(); }
        catch (_) { status.textContent = 'تعذر تأكيد الحالة من الخادم. لم تتغير جلستك.'; }
      });
      show(); host.append(panel);
    }
    function closeLogin() { if (ownerLogin) { ownerLogin.querySelector('input').value = ''; ownerLogin.remove(); ownerLogin = null; } }
    function openOwnerLogin(fromMaintenanceDot = false) {
      const restrictedCopy = fromMaintenanceDot === true && state?.enabled === true;
      if (owner()) { w.openOwnerHub?.(); return; }
      if (ownerLogin) return;
      ownerLogin = node('div', null, 'f99maint-login'); ownerLogin.id = 'f99maint-owner-login'; ownerLogin.setAttribute('role', 'dialog'); ownerLogin.setAttribute('aria-modal', 'true'); ownerLogin.setAttribute('aria-label', restrictedCopy ? 'رمز الدخول' : 'دخول المالك');
      const box = node('form', null, 'f99maint-login-card'), input = node('input'); input.type = 'password'; input.autocomplete = 'current-password'; input.spellcheck = false; input.setAttribute('aria-label', restrictedCopy ? 'رمز الدخول' : 'كود المالك الأصلي');
      const msg = node('p'); msg.setAttribute('role', 'status');
      if (restrictedCopy) {
        const warning = node('h2', '⚠️ تحذير أمني — دخول مقيّد'); warning.style.color = '#b42318';
        box.append(warning, node('p', 'يُمنع الدخول لغير المصرح لهم، وقد تعرّض محاولات الدخول غير المشروعة مرتكبها للمساءلة القانونية.'), input, msg);
      } else box.append(node('h2', 'دخول المالك'), node('p', 'أدخل كود المالك الأصلي. الخادم وحده يتحقق من الهوية؛ لا تُفتح لوحة الإدارة للعملاء.'), input, msg);
      const enter = button(box, 'دخول', submit), cancel = button(box, 'إلغاء', closeLogin);
      let busy = false;
      async function submit() {
        if (busy || !input.value.trim()) return; busy = true; enter.disabled = cancel.disabled = true;
        let code = input.value.trim(), nativeAccepted = false; const dialog = ownerLogin;
        if (restrictedCopy) msg.style.removeProperty('color');
        input.value = ''; msg.textContent = restrictedCopy ? 'جارٍ التحقق…' : 'جارٍ التحقق من المالك في الخادم…';
        try {
          // S12 obtains both server proofs and selects/verifies its private native controller.
          // No generic response-admission API or ordinary client/admin-login fallback.
          const admission = await w.F99SessionSecurity.maintenanceOwnerLogin(code); code = ''; nativeAccepted = true;
          const r = admission.data, verified = admission.ownerState; stateOf(verified);
          const entry = w.F99SessionSecurity.entryContext();
          if (ownerLogin !== dialog || !entry || entry.entryToken !== r.entry_token || entry.deviceId !== finoCentralDeviceId()) throw Error('OWNER_DENIED');
          finoCentralAdminToken = r.admin_token; finoCentralDashboardCache = null;
          finoSafeSessionSet(FINO_CENTRAL_ADMIN_TOKEN_KEY, finoCentralAdminToken);
          activeAccess = {record: {central: true, owner: true, free: true, dynamic: true, label: r.code_name || 'المالك', centralData: r},
            state: {central: true, entryToken: r.entry_token, expiresAt: r.entry_expires_at ? Date.parse(r.entry_expires_at) : r.expires_at ? Date.parse(r.expires_at) : 0,
              entriesLeft: r.entries_left, maxRestarts: Number(r.max_restarts_per_entry || 0)}};
          finoPortal.adminUnlocked = true; finoAdminUnlocked = true; clientName = ''; pendingAccessAfterLogin = null;
          verifiedToken = r.admin_token; acceptOwnerState(verified); closeLogin(); w.openOwnerHub?.(); w.F99OwnerDesktop?.refresh?.(); mountOwner();
        } catch (error) {
          if (nativeAccepted) { verifiedToken = ''; w.finoCentralClearEntry?.(); reconcile(); }
          if (restrictedCopy) {
            msg.style.color = '#b42318';
            msg.textContent = !nativeAccepted && error?.message === 'OWNER_DENIED' ? 'رمز غير صحيح. يُحذّر من تكرار محاولات الدخول دون تصريح.' : 'تعذّر إتمام التحقق. حاول مرة أخرى.';
          } else msg.textContent = 'لم يكتمل التحقق من المالك. قد تكون الخدمة غير مهيأة أو الكود غير صحيح؛ لم نفتح الإدارة ولم نستخدم دخول العملاء.';
        }
        finally { code = ''; busy = false; enter.disabled = cancel.disabled = false; }
      }
      box.addEventListener('submit', e => { e.preventDefault(); void submit(); }); ownerLogin.append(box); d.body.append(ownerLogin); input.focus();
    }
    let ownerPagePending = null;
    function allowPage(id) {
      if (owner()) return true;
      // Resume only an explicitly requested native owner page, after the existing
      // central maintenance-owner proof succeeds for this exact session token.
      if (id === 'ownerHub' && nativeOwner()) {
        const token = nativeToken();
        if (ownerPagePending !== token) {
          ownerPagePending = token;
          void verifyOwner().then(ok => {
            if (ownerPagePending !== token) return;
            ownerPagePending = null;
            if (ok && owner() && nativeToken() === token) w.openOwnerHub?.();
          });
        }
        return false;
      }
      if (id === 'ownerHub' || /owner|admin/i.test(id)) return false;
      // Logout, expiry and revocation must be able to LEAVE a private page even
      // when a stale public read is blocked. Never use this to enter another page.
      if (id === 'page1' && started && state?.mode === 'off' && !fresh()) { reconcile(); return true; }
      if (retainChat() && d.getElementById(id)?.classList.contains('active')) return true;
      if (!blocked()) return true;
      return !!(state?.enabled && (continuation || flight > 0 || operations.size > 0 || calcPending()) && !['page1','freeHub'].includes(id));
    }
    async function beforeRpc(fn, args) {
      // The exact server receipt wrapper also performs NULL-payload recovery.
      // Never await status, cancel its fetch or trust local receipt flags here.
      if (fn === 'f99calc_commit') return null;
      if (!START_RPC.has(fn) || owner()) return null;
      if (!fresh() && !circuit) await publicStatus(false);
      if (blocked()) return DENIED();
      return null;
    }
    function rpcBegin(fn, args) {
      if (fn.startsWith('f99maint_') || owner()) return null;
      const business = !!(args?.p_entry_token || args?.p_receipt_token) && fn !== 'f99s12_client_session';
      if (!business) return null;
      flight++; if (state?.enabled) continuation = true;
      const key = ['f99calc_admit','f99calc_commit'].includes(fn) ? 'calc:' + String(args.p_request_id || '') : METERS.has(fn) ? String(args.p_request_id || '') : '';
      if (key) operations.set(key, {pending: true});
      reconcile(); return {fn, key};
    }
    function rpcEnd(ticket, result) {
      if (!ticket) return; flight = Math.max(0, flight - 1);
      if (ticket.key && result?.ok && result.data?.ok === false) operations.delete(ticket.key);
      // Local visibility only, never a permission or server drain receipt.
      if (ticket.fn === 'fino_client_save_case' && result?.ok && result.data?.ok !== false) operations.clear();
      const calcFinished = ticket.fn === 'f99calc_commit' && result?.ok && result.data?.ok === true && result.data?.state === 'committed';
      if (calcFinished) { operations.delete(ticket.key); continuation = true; calcOutputVisible = true; }
      // Keep the admitted approved print visible until the user explicitly exits.
      if (!calcFinished && state?.enabled && operations.size === 0 && flight === 0) continuation = false;
      reconcile();
    }
    function capture(e) {
      if (e.isTrusted && !d.hidden) { lastActivity = Date.now(); if (!fresh() && !circuit) void publicStatus(false); schedule(); }
      const t = e.target?.closest?.('button,a,input,textarea');
      if (!started) {
        if (t?.id === 'f99maint-boot-retry' && t.closest('#f99maint-boot-error:not([hidden])')) return;
        e.preventDefault(); e.stopImmediatePropagation(); return;
      }
      if (t?.matches(OWNER_ENTRY)) { e.preventDefault(); e.stopImmediatePropagation(); openOwnerLogin(t.matches('#f99maint-surface .f99maint-secret')); return; }
      if (!blocked() || owner()) return;
      if (retainChat() && e.target?.closest?.('.page.active,'+customerDialogs+',.re42-ov.re42-img,.re42-ov.re42-pick,#portalImageOverlay,#phoneModal') && !t?.matches(START_NODES)) return;
      // Business admissions never inherit this presentation exception (beforeRpc + DB fence).
      // The neutral error control may only repeat the existing public status read.
      if (t?.id === 'f99maint-boot-retry' && t.closest('#f99maint-boot-error:not([hidden])')) return;
      if (t?.closest('#f99maint-owner-login,#f99maint-surface,#f99maint-drain')) return;
      const continuing = state?.enabled && (continuation || flight > 0 || operations.size > 0 || calcPending());
      if (!continuing || t?.matches(START_NODES)) { e.preventDefault(); e.stopImmediatePropagation(); reconcile(); }
    }
    function wrapStore() {
      const prior = w.FINO99OpenStorefront;
      if (typeof prior === 'function' && !prior.__f99maint) {
        const wrapped = function () { if (blocked()) { reconcile(); return; } return prior.apply(this, arguments); };
        wrapped.__f99maint = true; w.FINO99OpenStorefront = wrapped;
      }
    }
    function boot() {
      if (started) return; started = true;
      const shell = d.querySelector('#f99l-root[data-f99maint-shell]');
      if (shell) { shell.inert = false; shell.removeAttribute('data-f99maint-shell'); }
      publicSurfaceReady();
      // Same discrete original admin entry at first/last surfaces only; never an admin panel.
      for (const position of ['first', 'last']) { const b = button(surface(), '', () => openOwnerLogin(true), 'admin-secret-trigger f99maint-secret'); b.setAttribute('aria-label', 'دخول المالك'); b.dataset.position = position; }
      wrapStore(); reconcile(); if (!firstCheck || (state && !fresh())) void publicStatus(false); void verifyOwner();
      const observer = new MutationObserver(records => { bindDialogs(records); wrapStore(); reconcile(); });
      // Observe structural changes only; own text updates do not recursively invalidate.
      observer.observe(d.body, {childList: true});
      const hub = d.getElementById('ownerHub'); if (hub) new MutationObserver(() => { if (nativeOwner() && !owner()) void verifyOwner(); reconcile(); }).observe(hub, {attributes: true, attributeFilter: ['class', 'hidden']});
      if (hub) new MutationObserver(() => { if (owner()) mountOwner(); }).observe(hub, {childList: true, subtree: true});
      try { channel = new w.BroadcastChannel('f99maint-r106-state'); channel.onmessage = e => { if (e.data?.kind === 'invalidate') invalidate(); }; } catch (_) {}
      d.addEventListener('visibilitychange', () => { if (d.hidden) { w.clearTimeout(timer); closeLogin(); } else { lastActivity = Date.now(); if (!circuit) void publicStatus(false); void verifyOwner(); schedule(); } });
      w.addEventListener('pageshow', () => { if (!circuit) void publicStatus(false); });
      w.addEventListener('pagehide', () => { w.clearTimeout(timer); closeLogin(); });
      w.addEventListener('f99owner:mounted', () => { void verifyOwner().then(() => mountOwner()); });
      w.addEventListener('f99owner:destroyed', () => { panel?.remove(); panel = null; panelToken = ''; verifiedToken = ''; reconcile(); });
      w.addEventListener('f99maint:invalidate', invalidate);
      schedule();
    }
    for (const event of ['click', 'keydown', 'submit', 'touchend']) w.addEventListener(event, capture, {capture: true, passive: false});
    // Overlap the one public read with page loading; only boot may reveal the UI.
    const firstCheck = d.readyState === 'loading' && config() ? publicStatus(false) : null;
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, {once: true}); else boot();
    return Object.freeze({version: 'R106-maintenance-only', allowPage, beforeRpc, rpcBegin, rpcEnd, publicSurfaceReady,
      ownerHeaders, openOwnerLogin, refresh: () => publicStatus(true)});
  }
  return Object.freeze({DEFAULT, stateOf, saudiToUTC, utcToSaudi, install});
});
