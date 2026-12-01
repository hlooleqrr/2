/* FINO99 R107 native icon-only boundary. Authoritative owner catalog only.
 * No rate math, credentials/storage, background polling, bank aliases or bulk actions. */
(function (w) {
  'use strict';
  if (w.F99ReviewNative107) return;
  const d = w.document, mounts = new Set(), nativeDates = new Set(), personal = new WeakMap(), configBases = new WeakMap();
  const EVENT = 'f99r107:rates-changed';
  let rows = [], readToken = '', generation = 0, reading = null, scheduled = false, writing = false;
  const error = code => Object.assign(new Error(code), {code});
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
  function ownerFence() {
    try { const r = w.F99S12Runtime; return r?.owner?.() === true ? String(r.ownerToken?.() || '') : ''; }
    catch (_) { return ''; }
  }
  function check(t) { if (!t || ownerFence() !== t) throw error('OWNER_SESSION_CHANGED'); }
  function canonical(v) {
    if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
    return JSON.stringify(v);
  }
  function core() { if (typeof w.F99Review107?.owner !== 'function') throw error('CORE_NOT_READY'); return w.F99Review107; }
  function unbox(raw) { const v = raw?.data ?? raw; if (v?.ok !== true) throw error(String(v?.reason || 'CATALOG_ACK_REQUIRED')); return v; }
  function match(binding) {
    const found = rows.filter(x => x.source?.setting_key === binding.setting_key && (
      binding.key != null ? x.key === binding.key : binding.native_path ? canonical(x.scope?.rate_path) === canonical(binding.native_path) :
      binding.bank_field ? x.source?.locator?.bank === binding.bank_field.bank && x.scope?.rate_path?.at(-1) === binding.bank_field.field :
      canonical(x.source?.locator) === canonical(binding.locator)));
    return found.length === 1 ? found[0] : null; // ambiguity/missing source never broadens to a bank.
  }
  function connected(m) { return m.button.isConnected; }
  function prune() { for (const m of mounts) if (!connected(m)) mounts.delete(m); }
  function label(m, reason) {
    const row = m.binding && match(m.binding), value = row?.periodEnabled;
    const valid = !!ownerFence() && readToken === ownerFence() && typeof value === 'boolean' &&
      row.source?.revision != null && typeof row.source?.hash === 'string' && !!row.source.hash;
    m.row = valid ? row : null;
    const title = reason || m.error || (!m.binding ? 'اختر حقل شريحة النسبة الأصلية أولًا؛ لا يوجد تبديل جماعي للجهة.' : !valid ? 'السجل غير ممثل أو غير متحقق في كتالوج المالك؛ لم يتغير شيء.' :
      (value ? 'تعطيل' : 'تفعيل') + ' فترة مراجعة النسبة — ' + (row.label || row.key) + ' — ' + row.key + '. لا يفعّل أو يعطّل النسبة التمويلية.');
    m.button.disabled = !valid || writing;
    m.button.setAttribute('aria-label', 'فترة مراجعة النسبة — ' + title);
    m.button.setAttribute('aria-pressed', String(valid && value));
    m.button.title = title; m.button.dataset.periodEnabled = String(valid && value);
    if (valid) m.button.dataset.rateKey = row.key; else delete m.button.dataset.rateKey;
  }
  function paint(reason) {
    prune();
    // Reflect authenticated stored rate only into a clean native draft; no financial computation.
    for (const m of mounts) {
      if (m.binding && m.input && !m.dirty?.()) {
        const row = match(m.binding);
        if (row && Number.isFinite(Number(row.rate)) && readToken === ownerFence()) {
          m.input.value = String(row.rate); m.apply?.(row.rate); m.capture?.();
        }
      }
      label(m, reason);
    }
    for (const m of mounts) m.sync?.();
    for (const f of nativeDates) {
      if (!f.input.isConnected) { nativeDates.delete(f); continue; }
      if (readToken !== ownerFence() || f.dirty()) continue;
      const found = rows.filter(r => r.source?.setting_key === 'f99re_config' && r.source.locator?.bank === f.bank &&
        r.scope?.expiry_path?.at(-1) === f.key && r.scope.expiry_path.length === (r.scope.bank_path?.length || 0) + 1);
      if (found.length && found.every(r => r.expiry === found[0].expiry)) { f.obj[f.key] = found[0].expiry || ''; f.input.value = found[0].expiry || ''; }
    }
  }
  function clear() { generation++; reading = null; rows = []; readToken = ''; paint('يلزم الدخول بصلاحية المالك الأصلية.'); }
  async function refresh(force = false) {
    const token = ownerFence();
    if (!token) { clear(); return []; }
    if (reading && !force) return reading;
    const seq = ++generation;
    const job = (async () => {
      const items = [], seen = new Set(); let offset = 0, revision;
      for (let page = 0; page < 1000; page++) {
        check(token);
        const result = unbox(await core().owner('catalog', {offset, limit: 100})); check(token);
        if (!Array.isArray(result.items) || result.revision == null || !Number.isSafeInteger(result.total) || result.total < 0 ||
          !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(result.server_time) || !Number.isFinite(Date.parse(result.server_time))) throw error('CATALOG_INVALID');
        if (offset === 0) revision = result.revision;
        if (revision !== result.revision) throw error('CATALOG_REVISION_CHANGED');
        for (const row of result.items) {
          if (!row || typeof row.key !== 'string' || !row.key || seen.has(row.key) || !row.source?.setting_key || !row.source?.locator) throw error('CATALOG_INVALID');
          seen.add(row.key); items.push(row);
        }
        if (result.next_offset == null) {
          if (seq !== generation) return [];
          if (items.length !== result.total) throw error('CATALOG_INCOMPLETE');
          rows = items; readToken = token; paint(); return items;
        }
        if (!Number.isSafeInteger(result.next_offset) || result.next_offset <= offset || !result.items.length) throw error('CATALOG_PAGE_INVALID');
        offset = result.next_offset;
      }
      throw error('CATALOG_TOO_LARGE');
    })();
    reading = job;
    try { return await job; }
    catch (e) { if (seq === generation) { rows = []; readToken = ''; paint('تعذر التحقق من الكتالوج: ' + String(e.code || e.message)); } throw e; }
    finally { if (reading === job) reading = null; }
  }
  function schedule() {
    if (scheduled) return; scheduled = true;
    Promise.resolve().then(() => { scheduled = false; if (ownerFence()) refresh().catch(() => {}); else clear(); });
  }
  async function toggle(m) {
    const t = ownerFence(); check(t);
    if (writing || !m.row) return;
    const target = m.row, binding = m.binding;
    // Exact stored key/hash/revision captured before request; one operation only.
    m.error = ''; writing = true; paint();
    try {
      // Shared owner.set validates against its authenticated prepared catalog, not our icon cache.
      if (typeof core().prepare === 'function') await core().prepare(); check(t);
      const response = unbox(await core().owner('set', {key: target.key, op: 'period', periodEnabled: !target.periodEnabled,
        expected_revision: target.source.revision, expected_hash: target.source.hash}));
      check(t);
      if (m.binding !== binding) throw error('SOURCE_SELECTION_CHANGED');
      await refresh(true); check(t);
      const stored = match(binding);
      if (!stored || stored.periodEnabled !== !target.periodEnabled) throw error('PERIOD_READBACK_REQUIRED');
      // Shared owner.set emits rates-changed after its authenticated acknowledgment.
      // Do not emit a second event or turn a readback into another financial action.
    } catch (e) {
      if (ownerFence() !== t) clear();
      else { await refresh(true).catch(() => {}); m.error = 'لم يتأكد الإجراء: ' + String(e.code || e.message) + '؛ لا تفترض نجاحًا محليًا.'; }
    } finally { writing = false; paint(); }
  }
  function icon(anchor, binding, options = {}) {
    if (!anchor || !ownerFence()) return null;
    const button = d.createElement('button'); button.type = 'button'; button.className = 'f99rn107-icon';
    button.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false"><path d="M7 3v4M15 3v4M4 9h14M17 14a5 5 0 1 1-4 8M13 17v3h3M6 5h10a2 2 0 0 1 2 2v4M10 20H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2"/><circle class="f99rn107-dot" cx="18" cy="5" r="2"/></svg>';
    const m = {button, binding, ...options}; mounts.add(m);
    if (anchor.matches('input')) {
      const pair = d.createElement('span'); pair.className = 'f99rn107-pair';
      anchor.before(pair); pair.append(anchor, button); // Move the exact original field; retain handlers/value/identity.
    } else anchor.after(button); // Existing native extension tool is untouched.
    button.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); toggle(m).catch(() => clear()); });
    label(m); schedule(); return m;
  }
  function formState(host) {
    return canonical(Array.from(host.querySelectorAll('input,select,textarea')).map(n => [n.id, n.dataset.rateTable, n.dataset.rateIndex, n.type, n.value, n.checked]));
  }
  function mountPersonal(host, bankId, cfg) {
    if (!host || !ownerFence() || !cfg?.banks?.[bankId]) return;
    const old = personal.get(host); old?.button.remove(); if (old) mounts.delete(old);
    const anchor = host.querySelector('button[onclick="extendFINOAdminOffer()"]'); if (!anchor) return;
    let baseline = formState(host), original = canonical(cfg.banks[bankId]);
    const clean = () => baseline === formState(host) && original === canonical(cfg.banks[bankId]);
    const capture = () => { baseline = formState(host); original = canonical(cfg.banks[bankId]); };
    const sources = Array.from(host.querySelectorAll('[data-rate-field="rate"]')).map(input => {
      const table = input.dataset.rateTable, row = cfg.banks[bankId].tables?.[table]?.[Number(input.dataset.rateIndex)];
      return {input, row, table, locator: row && {bank: bankId, table, min: row.min, max: row.max ?? null}};
    });
    if (!configBases.has(cfg)) bindPersonalBase(cfg);
    const m = icon(anchor, null); if (!m) return; personal.set(host, m);
    m.sync = () => {
      // Full-document baseline comes from one authenticated native source read, never a later catalog rebase.
      if (!clean() || readToken !== ownerFence()) return;
      for (const s of sources) {
        if (!s.locator || !s.input.isConnected) continue;
        const row = match({setting_key: 'fino99_finance_config', locator: s.locator});
        if (row && Number.isFinite(Number(row.rate))) { s.row.rate = row.rate; s.input.value = String(row.rate); }
      }
      const bankDates = rows.filter(r => r.source?.setting_key === 'fino99_finance_config' && r.source.locator?.bank === bankId &&
        r.scope?.expiry_scope === 'bank' && canonical(r.scope.expiry_path) === canonical(['banks',bankId,'offerExpiry']));
      if (bankDates.length && bankDates.every(r => r.expiry === bankDates[0].expiry)) {
        const expiry = bankDates[0].expiry, day = expiry == null ? '' : String(expiry);
        if (!day || /^\d{4}-\d{2}-\d{2}$/.test(day)) {
          const limited = host.querySelector('#adminOfferLimited'), input = host.querySelector('#adminOfferExpiry');
          if (limited) limited.value = day ? '1' : '0'; if (input) input.value = day;
          cfg.banks[bankId].offerLimited = !!day;
          cfg.banks[bankId].offerExpiry = day ? day.slice(8,10)+'/'+day.slice(5,7)+'/'+day.slice(0,4) : '';
        }
      }
      capture();
    };
    // No added selector: focus any existing field in the desired original salary row.
    const focus = ev => {
      const target = ev.target?.closest?.('[data-rate-table]'); if (!target || !host.contains(target)) return;
      const s = sources.find(x => x.table === target.dataset.rateTable && x.input.dataset.rateIndex === target.dataset.rateIndex);
      m.error = ''; m.binding = s?.locator ? {setting_key: 'fino99_finance_config', locator: s.locator} : null; label(m);
    };
    old?.unbind?.(); host.addEventListener('focusin', focus); m.unbind = () => host.removeEventListener('focusin', focus);
    // User can focus a row by keyboard and then reach the one adjacent extension icon.
    host.addEventListener('input', () => label(m), {once: true});
  }
  function re42Field(input, cfg, obj, key, dirty) {
    if (!input || !cfg) return;
    let binding = null;
    for (const b of cfg.banks || []) {
      if (b === obj && ['valid_until','offer_end','expires_at','expiry','expiry_date','end_date','validUntil','valid_to','v','offerExpiry'].includes(key))
        nativeDates.add({input, obj, key, bank: b.id, dirty: dirty || (() => true)});
      for (const [plan, table] of Object.entries(b.rates || {})) if (table === obj && own(table, key))
        binding = {setting_key: 'f99re_config', locator: {bank: b.id, plan, support: key}};
      if (key === 'rate' && (b.offers || []).includes(obj) && w.F99ReviewMortgage107?.offer)
        binding = {setting_key: 'f99re_config', key: w.F99ReviewMortgage107.offer(b, obj, cfg).key};
      if (['fixed','step'].includes(key) && (b.rate_table || []).includes(obj))
        binding = {setting_key: 'f99re_config', locator: {bank: b.id, reference_months: obj.months, reference_plan: key}};
      if (['rate','personal_rate','personal_new_rate'].includes(key) && cfg.transfer?.banks?.[b.id] === obj)
        binding = {setting_key: 'f99re_config', native_path: ['transfer','banks',b.id,key]};
    }
    if (key === 'rate' && (cfg.product_matrix || []).includes(obj)) {
      const b = (cfg.banks || []).find(b => b.id === obj.bank);
      if (b && w.F99ReviewMortgage107?.matrix) binding = {setting_key: 'f99re_config', key: w.F99ReviewMortgage107.matrix(b, obj, cfg).key};
    }
    if (key === 'rate' && cfg.salary_other === obj) binding = {setting_key: 'f99re_config', locator: {root: 'salary_other', field: 'rate'}};
    if (!binding || typeof obj[key] !== 'number') return; // No icon for empty/uncreated numeric sources or BPS/simulation fields.
    return icon(input, binding, {input, dirty, apply: value => { obj[key] = value; }});
  }
  function mountLegacy(host, banks) {
    if (!host || !ownerFence()) return;
    let baseline = formState(host);
    const dirty = () => baseline !== formState(host);
    for (const [i,b] of (banks || []).entries()) {
      const input = host.querySelector('#f99m-b-rate-' + i); if (!input || !b?.key || typeof b.baseRate !== 'number') continue;
      icon(input, {setting_key: 'f99m_mortgage', bank_field: {bank: b.key, field: 'baseRate'}},
        {input, dirty, apply: value => { b.baseRate = value; }, capture: () => { baseline = formState(host); }});
    }
  }
  function bindPersonalBase(cfg) {
    const base = {token: ownerFence(), hash: null}, snapshot = canonical(cfg);
    configBases.set(cfg, base);
    base.pending = (async () => {
      check(base.token);
      const r = await w.finoCentralAdminCall('f99r107_native_personal_cas', {p_expected_config_hash: null, p_value: null});
      check(base.token);
      if (r?.ok !== true || r.data?.ok !== true || !/^[0-9a-f]{64}$/.test(r.data.config_hash || '') ||
          typeof w.normalizeFINOAdminConfig !== 'function' || canonical(w.normalizeFINOAdminConfig(r.data.config)) !== snapshot)
        throw error('NATIVE_CONFIG_BASELINE_REQUIRED');
      base.hash = r.data.config_hash;
    })().catch(e => { base.failure = e; });
  }
  async function personalWrite(cfg, payload) {
    const base = configBases.get(cfg); if (!base) return null; // Unrelated original editors stay original.
    try {
      await base.pending; check(base.token);
      if (base.failure || !base.hash) throw error('NATIVE_CONFIG_BASELINE_REQUIRED');
      const r = await w.finoCentralAdminCall('f99r107_native_personal_cas', {p_expected_config_hash: base.hash, p_value: payload});
      check(base.token);
      if (r?.ok !== true || r.data?.ok !== true || !/^[0-9a-f]{64}$/.test(r.data.config_hash || ''))
        throw error(r?.data?.reason || 'NATIVE_CONFIG_ACK_REQUIRED');
      base.hash = r.data.config_hash; // Only original native ACK + transactional readback renews this lineage.
      return r;
    } catch (e) {
      w.showFINOAdminToast?.('لم يُعتمد الحفظ؛ المسودة باقية. تغير المصدر أو تعذر التحقق. احفظ مسودتك ثم أعد فتح الأصل.');
      return {ok: false, data: {ok: false, reason: String(e.code || e.message)}}; // Never retry/fallback unguarded.
    }
  }
  async function beforePersonalSave(cfg) {
    const base = configBases.get(cfg); if (!base) return true; // Preserve unrelated existing native tools.
    try {
      await base.pending; check(base.token);
      if (base.failure) throw base.failure;
      await refresh(true); check(base.token);
      const hashes = new Set(rows.filter(r => r.source?.setting_key === 'fino99_finance_config').map(r => r.source.config_hash).filter(Boolean));
      if (!base.hash || hashes.size !== 1 || !hashes.has(base.hash)) throw error('NATIVE_CONFIG_CONFLICT');
      return true;
    } catch (e) { w.showFINOAdminToast?.('تغير المصدر المالي أو تعذر التحقق؛ المسودة محفوظة على الشاشة ولم تُكتب. أعد فتح الأصل بعد حفظ مسودتك.'); return false; }
  }
  function confirmedSave(fence, revision) {
    if (!fence || ownerFence() !== fence) return false;
    w.dispatchEvent(new w.CustomEvent(EVENT, {detail: {source: 'native', ...(revision == null ? {} : {revision})}})); return true;
  }
  w.addEventListener(EVENT, () => { if (ownerFence()) refresh(true).catch(() => {}); else clear(); });
  w.addEventListener('focus', schedule);
  d.addEventListener('visibilitychange', () => { if (d.visibilityState === 'visible') schedule(); });
  // Native S12 runtime.clear invokes this explicit sessionChanged hook after clearing owner.
  w.F99ReviewNative107 = Object.freeze({version: 'R107-native-icon', mountPersonal, re42Field, mountLegacy, beforePersonalSave, personalWrite, refresh, ownerFence, confirmedSave, sessionChanged: clear});
})(window);
