/* FINO99 R107 — source-backed PERSONAL / buyout review integration.
 * No second calculator, meter call or network polling. Output-only review advisory.
 * Original snapshot/audit scope remains «اختصر مشاويرك» only.
 * Current source-policy/output advisory additionally supports the exact immediate buyout package.
 */
(function (root, factory) {
  'use strict';
  const library = factory();
  if (typeof module === 'object' && module.exports) module.exports = library;
  if (root && root.document && !root.F99BuyoutReview107) {
    root.F99BuyoutReview107 = library.create(root, {
      access: () => root.F99V32MainAccess?.() || {},
      config: () => typeof getFINOAdminConfig === 'function' ? getFINOAdminConfig() : null,
      legacy: () => typeof RATES !== 'undefined' ? RATES : {},
      terms: id => typeof bankTerm === 'function' ? bankTerm(id) : {},
      results: () => typeof latestResults !== 'undefined' ? latestResults : [],
      selected: () => typeof selectedResultIndex !== 'undefined' ? selectedResultIndex : 0,
      isCurrent: ctx => typeof f99QuotaIsCurrent === 'function' && f99QuotaIsCurrent(ctx),
      context: () => typeof f99QuotaCapture === 'function' ? f99QuotaCapture() : null
    });
    root.F99BuyoutReview107.install();
  }
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  const PACKAGE = 'fino99-bronze-buyout-20261107';
  const SOURCE_PACKAGE = 'pkg-e5ae5ee6-47b0-4ad8-bc25-f6b51408d5e8';
  const SEGMENTS = ['general', 'military', 'private', 'retired', 'semiGovernment'];
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const enc = x => String(x == null ? '' : x).replace(/%/g, '%25').replace(/:/g, '%3A').replace(/\|/g, '%7C');
  const clone = x => JSON.parse(JSON.stringify(x));
  function freeze(x) { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; }
  const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  function bounds(row) {
    const min = Math.max(0, Number(row?.min || 0));
    const v = row?.max;
    const max = v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
    return {min, max};
  }
  function key(bank, segment, row) {
    const b = bounds(row);
    return ['personal', enc(bank), enc(segment), String(b.min), b.max == null ? '' : String(b.max)].join('|');
  }
  function iso(value) {
    const s = String(value == null ? '' : value).trim();
    if (!s) return '';
    const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const d = m ? m[3] + '-' + m[2] + '-' + m[1] : s;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
    const t = Date.parse(d + 'T00:00:00Z');
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === d ? d : null;
  }
  function first(row, names) { for (const name of names) if (own(row, name) && row[name] != null && row[name] !== '') return row[name]; return ''; }
  function disabled(row) {
    return !!row && (row.enabled === false || row.active === false || row.disabled === true || row.paused === true ||
      row.stopped === true || row.archived === true || row.deleted === true || /^(stopped|disabled|paused|deleted|archived)$/i.test(String(row.status || '')));
  }
  function future(row, now) {
    const s = first(row, ['effective_date', 'offer_start', 'start_date', 'valid_from', 'effectiveDate', 'starts_at', 'e', 'offerStart', 'offerStartDate', 'startDate']);
    if (!s) return false;
    const d = iso(s), t = d ? Date.parse(d + 'T00:00:00+03:00') : Date.parse(s);
    // A populated but malformed start cannot establish that a source has started.
    return !Number.isFinite(t) || t > now;
  }
  function effectiveSegment(entry, type) {
    if (type === 'military' && entry?.useMilitaryTable && entry.tables?.military?.length) return 'military';
    if (['private', 'retired', 'semiGovernment'].includes(type) && entry?.tables?.[type]?.length) return type;
    return 'general';
  }
  function selectedRow(entry, salary, type) {
    const segment = effectiveSegment(entry, type);
    const rows = (entry?.tables?.[segment] || []).map((row, index) => ({row, index, ...bounds(row), rate: Number(row?.rate || 0)}))
      .filter(x => Number.isFinite(x.rate) && x.rate >= 0).sort((a, b) => b.min - a.min);
    const chosen = rows.find(x => Number(salary) >= x.min && Number(salary) <= (x.max == null ? Infinity : x.max));
    return chosen ? {...chosen, segment} : null;
  }
  function descriptor(entry, segment, row, index, term) {
    const rowExpiry = first(row, ['valid_until', 'offer_end', 'expires_at', 'expiry', 'expiry_date', 'end_date', 'validUntil', 'valid_to', 'v', 'offerExpiry']);
    const bankExpiry = entry?.offerLimited ? entry.offerExpiry || '' : '';
    const expiry = iso(rowExpiry || bankExpiry || (!entry ? term?.offerExpiry : '') || '');
    const b = bounds(row);
    return {key: key(entry?.id, segment, row), bank: String(entry?.name || entry?.id || ''), bankId: String(entry?.id || ''),
      rate: Number(row?.rate || 0), expiry, label: String(entry?.name || entry?.id || '') + ' — ' + segment + ' / ' + String(b.min) + '–' + (b.max == null ? '∞' : String(b.max)),
      packageKey: PACKAGE, financeType: 'personal', settingKey: 'fino99_finance_config', segment,
      locator: {finance_type: 'personal', bank_id: entry?.id, segment, row_index: index}, salaryMin: b.min, salaryMax: b.max};
  }
  function sameContext(a, b) { return !!a && !!b && a.token === b.token && a.device === b.device && a.epoch === b.epoch && a.accessIdentity === b.accessIdentity; }
  function create(w, io) {
    const core = () => w.F99Review107;
    let authoritative = null, benefitSourceContext = null, intent = null, sequence = 0, initialized = false;
    const origins = new Map(), groups = new Map(), rowGroups = new WeakMap();
    function scoped() {
      const a = io.access();
      return a.central === true && a.owner === false && a.packageKey === PACKAGE &&
        Array.isArray(a.allowedServices) && a.allowedServices.some(s => s === 'buyout' || s === 'bot_buyout');
    }
    // Source eligibility/display is separate from original snapshot/audit enrollment.
    function sourceScoped() {
      const a = io.access();
      return scoped() || (a.central === true && a.owner === false && a.packageKey === SOURCE_PACKAGE &&
        Array.isArray(a.allowedServices) && a.allowedServices.some(s => s === 'buyout' || s === 'bot_buyout'));
    }
    function now() { return typeof core()?.now === 'function' ? core().now() : Date.now(); }
    function rememberSource(cfg) { if (cfg?.banks && typeof cfg.banks === 'object') { authoritative = clone(cfg); try { benefitSourceContext = io.context?.() || null; } catch (_) { benefitSourceContext = null; } } }
    function catalog(cfg = io.config()) {
      const items = [];
      for (const [id, bank] of Object.entries(cfg?.banks || {})) {
        for (const segment of SEGMENTS) {
          const rows = bank?.tables?.[segment] || [];
          rows.forEach((row, index) => {
            const item = descriptor({...bank, id}, segment, row, index, io.terms(id));
            if (!Number.isFinite(item.rate) || item.rate < 0) return;
            const duplicates = rows.filter(r => key(id, segment, r) === item.key).length > 1;
            const raw = authoritative?.banks?.[id];
            items.push({...item, enabled: bank.buyoutEnabled === true && raw?.buyoutEnabled !== false && !disabled(bank) && !disabled(raw) && !disabled(row),
              future: future(row, now()) || future(raw || bank, now()), ambiguous: duplicates});
          });
        }
      }
      // Do not let register(Map) silently collapse a duplicate source into a seemingly valid row.
      const seen = new Set();
      return items.filter(x => { if (seen.has(x.key)) return false; seen.add(x.key); return true; });
    }
    function registerConfig(cfg = io.config()) { if (core()?.register) core().register(catalog(cfg), 'personal-buyout107'); }
    function source(bank, salary, type) {
      const cfg = io.config(), entry = cfg?.banks?.[bank.key];
      if (entry) {
        const selected = selectedRow(entry, salary, type);
        if (!selected) return null;
        const d = descriptor({...entry, id: bank.key}, selected.segment, selected.row, selected.index, io.terms(bank.key));
        const rows = entry.tables?.[selected.segment] || [];
        const raw = authoritative?.banks?.[bank.key];
        const rawRows = raw?.tables?.[selected.segment];
        const rawMatch = Array.isArray(rawRows) ? rawRows.find(r => key(bank.key, selected.segment, r) === d.key) : null;
        const sourceMissing = authoritative && (!raw || (Array.isArray(rawRows) && !rawMatch));
        const conflict = rows.filter(r => key(bank.key, selected.segment, r) === d.key).length > 1 ||
          (Array.isArray(rawRows) && rawRows.filter(r => key(bank.key, selected.segment, r) === d.key).length > 1);
        return {...d, hardStopped: !!sourceMissing || conflict || entry.buyoutEnabled !== true || raw?.buyoutEnabled === false || disabled(entry) || disabled(raw) ||
          disabled(selected.row) || disabled(rawMatch) || future(entry, now()) || future(raw, now()) || future(selected.row, now()) || future(rawMatch, now()) ||
          (entry.offerLimited === true && !iso(entry.offerExpiry)) || d.expiry === null,
          reason: conflict ? 'AMBIGUOUS_SOURCE_BOUNDS' : sourceMissing ? 'SOURCE_ROW_MISSING' : 'SOURCE_DISABLED_FUTURE_OR_INVALID',
          rateMatches: Number(bank.rate) === d.rate};
      }
      // Future/legacy source adapter: same economic band key, never amount/rank identity.
      const table = bank.key === 'SNB' ? (type === 'military' ? 'SNB_MIL' : 'SNB_CIV') : bank.key;
      const segment = table === 'SNB_MIL' ? 'military' : 'general';
      const rows = io.legacy()[table] || [];
      const index = rows.findIndex(r => Number(salary) >= r.min && Number(salary) <= r.max);
      if (index < 0) return null;
      const row = rows[index], term = io.terms(bank.key);
      const d = descriptor({id:bank.key, name:bank.name, offerLimited:!!term.offerExpiry, offerExpiry:term.offerExpiry}, segment, row, index, term);
      return {...d, settingKey:'legacy:RATES.' + table, hardStopped: disabled(row) || future(row, now()) || d.expiry === null ||
        rows.filter(r => key(bank.key, segment, r) === d.key).length > 1, rateMatches:Number(bank.rate) === d.rate};
    }
    // Display only. Native financing, eligibility, review notices and receipts stay unchanged.
    function benefitText(r, context) {
      try {
        const a = io.access(), api = core(), stamp = api?.now?.();
        if (!sourceScoped() || a.packageKey !== SOURCE_PACKAGE || !Number.isFinite(stamp) ||
            !sameContext(benefitSourceContext, io.context?.()) || r?.featureEnabled !== true || r.policyEligible !== true) return '';
        const id = String(r.key || ''), raw = authoritative?.banks?.[id], current = io.config()?.banks?.[id];
        const salary = Number(context?.salary), type = String(context?.customerType || '');
        if (!raw || !current || raw.buyoutEnabled !== true || raw.featureEnabled !== true ||
            current.buyoutEnabled !== true || current.featureEnabled !== true || disabled(raw) || disabled(current) ||
            !Number.isFinite(salary) || salary <= 0 || !Array.isArray(raw.eligibleTypes) || !raw.eligibleTypes.includes(type) ||
            salary < Number(raw.minSalary || 0) || future(raw, stamp) || future(current, stamp)) return '';
        const selected = selectedRow(raw, salary, type), local = selectedRow(current, salary, type);
        if (!selected || !local || disabled(selected.row) || disabled(local.row) ||
            future(selected.row, stamp) || future(local.row, stamp)) return '';
        const d = descriptor({...raw, id}, selected.segment, selected.row, selected.index, io.terms(id));
        const ld = descriptor({...current, id}, local.segment, local.row, local.index, io.terms(id));
        const original = r._f99Review107?.descriptor, before = r._f99Review107?.review;
        if (d.expiry === null || ld.expiry === null || !original || original.financeType !== 'personal' || original.settingKey !== 'fino99_finance_config' ||
            original.hardStopped === true || original.rateMatches === false || original.bankId !== id ||
            original.key !== d.key || ld.key !== d.key || original.segment !== d.segment ||
            original.locator?.bank_id !== id || original.locator?.segment !== d.segment ||
            original.locator?.row_index !== d.locator.row_index ||
            original.expiry !== d.expiry || ld.expiry !== d.expiry || !Number.isFinite(r.rate) ||
            r.rate !== d.rate || ld.rate !== d.rate || Number(original.rate) !== d.rate ||
            (raw.tables?.[selected.segment] || []).filter(row => key(id, selected.segment, row) === d.key).length !== 1 ||
            (current.tables?.[local.segment] || []).filter(row => key(id, local.segment, row) === d.key).length !== 1) return '';
        const live = api.evaluate(original);
        // Review/grace is a RATE lifecycle, never payment deferral or proof an expired benefit continues.
        if (!['active', 'review'].includes(live?.state) || disabled(live) || disabled(before) ||
            live.key !== d.key || before?.key !== d.key || !['active', 'review'].includes(before?.state) ||
            String(live.sourceBank) !== id || String(before.sourceBank) !== id ||
            Number(live.rate) !== d.rate || Number(before.rate) !== d.rate) return '';
        const unexpired = value => {
          if (value == null || value === '') return true;
          const day = iso(value);
          if (day) return stamp < Date.parse(day + 'T00:00:00+03:00') + 86400000;
          return typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) &&
            /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value)) && stamp < Date.parse(value);
        };
        if ((raw.offerLimited === true && (!raw.offerExpiry || !unexpired(raw.offerExpiry))) ||
            (current.offerLimited === true && (!current.offerExpiry || !unexpired(current.offerExpiry))) ||
            !unexpired(d.expiry) || !unexpired(live.effectiveExpiry) ||
            iso(raw.offerLimited ? raw.offerExpiry : '') !== iso(r.offerExpiry || '')) return '';
        for (const name of ['featureTitle', 'featureCopy']) {
          if (String(r[name] || '') !== String(raw[name] || '') || String(current[name] || '') !== String(raw[name] || '')) return '';
        }
        const note = raw.adminNoteEnabled === true ? String(raw.adminNote || '') : '';
        if (String(r.adminNote || '') !== note ||
            (current.adminNoteEnabled === true ? String(current.adminNote || '') : '') !== note) return '';
        const waiver = Number(r.waiverMonths), deferred = Number(r.deferMonths);
        if (waiver !== Number(raw.waiverMonths || 0) || deferred !== Number(raw.deferMonths || 0) ||
            waiver !== Number(current.waiverMonths || 0) || deferred !== Number(current.deferMonths || 0) ||
            !Number.isInteger(waiver) || !Number.isInteger(deferred) || waiver < 0 || deferred < 0) return '';
        const base = Number(r.baseTermMonths), paid = Number(r.actualPayments);
        if (!Number.isInteger(base) || base <= 0 || !Number.isInteger(paid) || paid <= 0 ||
            (waiver > 0 && (waiver >= base || deferred !== 0 || paid !== base - waiver)) ||
            (deferred > 0 && (deferred > base || waiver !== 0 || paid !== base))) return '';
        const parts = [raw.featureTitle, raw.featureCopy, note].map(x => String(x || '').trim()).filter(Boolean);
        if (parts.length) {
          const text = parts.join(' — ');
          // Never revive historical/withdrawn copy merely because its rate was reconfirmed.
          if (/(?:منته[يىٍ]|انته[ىت]|العرض السابق|عرض سابق|ملغ[يى]|غير سار|expired|withdrawn|cancelled)/i.test(text)) return '';
          const normalized = text.replace(/[٠-٩]/g, n => String('٠١٢٣٤٥٦٧٨٩'.indexOf(n))).replace(/[۰-۹]/g, n => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(n)));
          const ends = normalized.matchAll(/(?:حتى|ينتهي|تنتهي|صالح لغاية|valid until|expires?\s*(?:on)?)\s*(?:تاريخ\s*)?[:：]?\s*(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/gi);
          for (const end of ends) if (!unexpired(end[1])) return '';
          // Keep alternatives and conditions VERBATIM. Never derive a count or economics from prose.
          return 'ميزة البنك (وفق الشروط): ' + text;
        }
        const appliedWaiver = waiver > 0 && waiver < base && deferred === 0 && paid === base - waiver;
        const appliedDeferral = deferred > 0 && deferred <= base && waiver === 0 && paid === base;
        const count = appliedWaiver ? waiver : appliedDeferral ? deferred : 0;
        return count ? `${appliedWaiver ? 'إعفاء' : 'تأجيل'} ${count === 1 ? 'قسط واحد' : count === 2 ? 'قسطين' : `${count} ${count <= 10 ? 'أقساط' : 'قسطًا'}`}` : '';
      } catch (_) { return ''; } // An uncertain source is not an approved customer promise.
    }
    function allowBank(entry) {
      return !sourceScoped() || (!!entry && entry.buyoutEnabled === true && authoritative?.banks?.[entry.id]?.buyoutEnabled !== false && !disabled(entry) && !disabled(authoritative?.banks?.[entry.id]) && !future(entry, now()) && !future(authoritative?.banks?.[entry.id], now()));
    }
    // Explicit calculation-only scope. One source scan, never a public/storefront read.
    function policyBankIds() {
      if (!sourceScoped()) return null;
      const a = core(); if (!a?.evaluate || !Number.isFinite(a.now?.())) return [];
      const ids = new Set();
      for (const d of catalog()) if (d.enabled && !d.future && !d.ambiguous &&
        ['active', 'review'].includes(a.evaluate(d)?.state)) ids.add(d.bankId);
      return Array.from(ids);
    }
    function candidates(list, salary, type) {
      if (!sourceScoped()) return list;
      if (!core()?.evaluate) throw Error('REVIEW_POLICY_REQUIRED');
      return (list || []).flatMap(bank => {
        const d = source(bank, salary, type);
        if (!d || d.hardStopped || !d.rateMatches) return [];
        const review = core().evaluate(d);
        if (!review || !['active', 'review', 'stopped'].includes(review.state)) throw Error('REVIEW_POLICY_INVALID');
        return review.state === 'stopped' ? [] : [{...bank, _f99Review107: freeze({descriptor:clone(d), review:clone(review)})}];
      });
    }
    async function prepare() {
      if (!sourceScoped()) return true;
      if (!core()?.prepare) throw Error('REVIEW_POLICY_REQUIRED');
      await core().prepare();
      return true;
    }
    // Admission/legacy meter IDs are never review acknowledgement anchors.
    function meterAccepted() {}
    function values(r) {
      const d = r._f99Review107?.descriptor || {}, review = r._f99Review107?.review;
      const numbers = {};
      for (const [k, v] of Object.entries(r)) if (typeof v === 'number' && Number.isFinite(v)) numbers[k] = v;
      return {...numbers, key:d.key, bank:String(r.name || r.key), bankId:String(r.key), label:d.label, rate:r.rate, expiry:d.expiry,
        principal:r.principalBeforeFees, net:r.netBeforeDebt, cash:r.cashAfterDebt, installment:r.installment, profit:r.totalProfit,
        gross:r.grossWithProfit, months:r.actualPayments, review:clone(review)};
    }
    async function settle(group, retry) {
      try {
        const answer = retry ? await group.handle.retry() : await group.handle.ready;
        if (answer?.ok === false) throw Error('REVIEW_AUDIT_FAILED');
        if (!io.isCurrent(group.ctx)) throw Error('REVIEW_SESSION_CHANGED');
        group.failed = false;
        return true;
      } catch (_) { group.failed = true; return false; }
    }
    function stage(results, context, ctx, basis, adjustment, calculationIntent) {
      if (!scoped() || !results.length) return null;
      if (!io.isCurrent(ctx)) throw Error('REVIEW_SESSION_CHANGED');
      intent = null;
      const payload = freeze({packageKey:PACKAGE, service:'buyout',
        input_data:{salary:context.salary, earlySettlement:context.earlySettlement, externalObligations:context.externalObligations},
        results:results.map(values)});
      const group = {id:++sequence, ctx, basis, adjustment, calculationIntent, payload, handle:null, failed:false, committed:false, results:[...results], openingFailed:false};
      if (adjustment) {
        const original = origins.get(basis);
        if (!original?.committed || !sameContext(original.ctx,ctx)) throw Error('REVIEW_ORIGINAL_REQUIRED');
        group.handle = core().record(payload,{original:original.handle});
        group.committed = true;
      } else {
        if (!core()?.stage || !core()?.payload || !core()?.bind) throw Error('REVIEW_COMMIT_CORE_REQUIRED');
        group.handle = core().stage(payload);
      }
      if (!group.handle && !adjustment) throw Error('REVIEW_AUDIT_HANDLE_REQUIRED');
      groups.set(group.id,group);results.forEach(r=>rowGroups.set(r,group));
      return group;
    }
    function commitPayload(group) { return group && !group.adjustment ? core().payload(group.handle) : null; }
    async function committed(group,data,results=group?.results) {
      if (!group) return true;
      if (!scoped() || !io.isCurrent(group.ctx)) throw Error('REVIEW_SESSION_CHANGED');
      if (!data?.payload?.review107 || data.state!=='committed' || !data.request_id || !data.receipt) throw Error('REVIEW_COMMIT_ACK_REQUIRED');
      let ok=true;
      try { await core().bind(group.handle,data); }
      catch (e) {
        if (['REVIEW_PAYLOAD_REQUIRED','REVIEW_POLICY_RECEIPT_REQUIRED','COMMIT_ACK_REQUIRED','CLIENT_SESSION_CHANGED','REVIEW_COMMIT_CHANGED'].includes(e?.code)) throw e;
        group.failed=true;ok=false;
      }
      if (!io.isCurrent(group.ctx)) throw Error('REVIEW_SESSION_CHANGED');
      group.committed=true;group.results=[...(results||[])];group.results.forEach(r=>rowGroups.set(r,group));
      origins.clear();origins.set(group.basis,group);return ok;
    }
    async function capture(results,context,ctx,basis,adjustment,calculationIntent) {
      const group=stage(results,context,ctx,basis,adjustment,calculationIntent);
      if(group?.adjustment && group.handle)await settle(group,true);
      return group;
    }
    function groupFor(results) { const row = Array.isArray(results) ? results[0] : results; return row && rowGroups.get(row); }
    // Legacy HTML callers stay inert; source metadata, receipts and audit hooks are unchanged.
    function notice() { return ''; }
    function outputNotice(r) {
      const d = r?._f99Review107?.descriptor, review = r?._f99Review107?.review;
      if (!sourceScoped() || d?.financeType !== 'personal' || !d.key?.startsWith('personal|') ||
          review?.state !== 'review' || review.key !== d.key || String(d.bankId) !== String(r.key) ||
          String(review.sourceBank) !== String(r.key) || !Number.isFinite(r.rate) ||
          Number(d.rate) !== r.rate || Number(review.rate) !== r.rate) return '';
      return '⚠️ تم الاحتساب مبدئيًا وإرشاديًا وفق آخر نسبة معلنة، لحين التحقق من استمرارها أو تحديثها.';
    }
    function status(results) {
      if (!scoped()) return '';
      const group = groupFor(results);
      if (!group || (!group.failed && !group.openingFailed)) return '';
      return '<div data-f99r107-audit="' + group.id + '" role="alert" style="color:#a12626;background:#fff5ef;border:1px solid #e9a06a;border-radius:10px;padding:10px;margin:8px 0">' +
        'اعتمدت الحسبة وحُفظ برنتها الأصلي، لكن تعذر تأكيد ' + (group.failed ? 'معرّف سجل مراجعة النسبة' : 'فتح تفاصيل العرض') + ' في المركزية. ' +
        '<button type="button" onclick="F99BuyoutReview107.retry(' + group.id + ')">إعادة التحقق من السجل فقط — دون حسبة أو استخدام إضافي</button></div>';
    }
    async function retry(groupId) {
      const group = groups.get(Number(groupId));
      if (!group || !scoped() || !io.isCurrent(group.ctx)) return false;
      if (!group.committed) return false;
      if (!group.handle?.retry) return false;
      const ok = await settle(group, true);
      if (ok && group.openingFailed && group.openRank) {
        try { await core().open(group.handle, group.openRank); group.openingFailed = false; } catch (_) { group.openingFailed = true; }
      }
      for (const el of w.document?.querySelectorAll?.('[data-f99r107-audit="' + group.id + '"]') || []) {
        if (ok && !group.openingFailed) el.remove();
      }
      return ok && !group.openingFailed;
    }
    function armDetails(event, index) {
      if (!scoped() || event?.isTrusted !== true) return;
      const results = io.results(), group = groupFor(results);
      if (!group?.committed || !Number.isInteger(Number(index)) || !results[Number(index)]) return;
      intent = {group, rank:Number(index) + 1, row:results[Number(index)], at:Date.now()};
    }
    async function detailShown(index, row) {
      const action = intent; intent = null;
      if (!scoped() || !action || action.rank !== Number(index) + 1 || action.row !== row || Date.now() - action.at > 30000 ||
        !io.isCurrent(action.group.ctx) || !action.group.handle) return false;
      try {
        await core().open(action.group.handle, action.rank);
        action.group.failed = false; action.group.openingFailed = false;
        for (const el of w.document?.querySelectorAll?.('[data-f99r107-audit="' + action.group.id + '"]') || []) el.remove();
        return true;
      }
      catch (_) {
        const group = action.group; group.openingFailed = true; group.openRank = action.rank;
        const host = w.document?.getElementById?.('finoBotChat')?.lastElementChild || w.document?.getElementById?.('results');
        if (host && !host.querySelector?.('[data-f99r107-audit="' + group.id + '"]')) host.insertAdjacentHTML('beforeend', status(row));
        return false;
      }
    }
    function install() {
      if (initialized) return; initialized = true;
      core()?.provider?.('personal-buyout107', async () => {
        if (typeof w.finoRpc !== 'function') return catalog();
        const r = typeof w.F99Performance?.freshRpc === 'function'
          ? await w.F99Performance.freshRpc('fino_public_settings', {}, 12000)
          : await w.finoRpc('fino_public_settings', {}, 12000);
        const cfg = r?.ok && r.data?.ok !== false && r.data?.settings?.fino99_finance_config;
        if (!cfg?.banks) throw Error('REVIEW_RATE_CATALOG_UNAVAILABLE');
        rememberSource(cfg);
        return catalog(cfg);
      });
      registerConfig();
      // Capture only known customer HTML detail controls. Calling a renderer, image or share action is never an open.
      w.document?.addEventListener?.('click', ev => {
        if (!scoped() || ev.isTrusted !== true) return;
        const button = ev.target?.closest?.('#finoBotChat button[onclick]');
        const action = button?.getAttribute?.('onclick') || '';
        const summary = action.match(/^\s*F99V38ShowSummary\((\d+)\)\s*;?\s*$/);
        if (summary) armDetails(ev, Number(summary[1]));
        else if (/^\s*F99V38NextBank\(\)\s*;?\s*$/.test(action)) {
          // Next-bank's existing implementation resolves its true rank; the base render hook arms it then.
          intent = {next:true, event:ev, at:Date.now()};
        }
      }, true);
    }
    function nextDetail(index) {
      if (intent?.next && Date.now() - intent.at <= 30000) { const event = intent.event; intent = null; armDetails(event, index); }
    }
    return Object.freeze({version:'R107', packageKey:PACKAGE, scoped, sourceScoped, key, iso, rememberSource, catalog, registerConfig, source,
      benefitText, allowBank, policyBankIds, candidates, prepare, meterAccepted, stage, commitPayload, committed, capture, notice, outputNotice, status, retry, armDetails, nextDetail, detailShown, install});
  }
  return Object.freeze({PACKAGE, key, bounds, iso, disabled, future, effectiveSegment, selectedRow, descriptor, create});
});
