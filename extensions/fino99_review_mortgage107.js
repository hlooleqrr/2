/* FINO99 R107 — mortgage-only review adapter. No policy, charging or financial formulas. */
(function (root) {
  'use strict';
  if (root.F99ReviewMortgage107) return;
  const api = () => root.F99Review107;
  const own = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k);
  // SQL-reconstructable escaping, in this exact order. No locale/case/array-position normalization.
  const enc = v => String(v == null ? '' : v).replace(/%/g, '%25').replace(/:/g, '%3A').replace(/\|/g, '%7C');
  const text = v => String(v == null ? '' : v);
  function first(o, names) { for (const k of names) if (own(o, k) && o[k] != null && o[k] !== '') return o[k]; return ''; }
  function dateField(o, names) { for (const k of names) { const s = text(o && o[k]).trim(); if (s) return s; } return ''; }
  function expiry(o) { const s = dateField(o, ['valid_until', 'offer_end', 'expires_at', 'expiry', 'expiry_date', 'end_date', 'validUntil', 'valid_to', 'v', 'offerExpiry']); const C = root.F99ReviewCalendar107; if (C) { const d = C.dateValue(s); return d == null ? s : d; } return /^\d{4}-\d{2}-\d{2}T/.test(s) && Number.isFinite(Date.parse(s)) ? today(Date.parse(s)) : s; }
  function start(o) { return dateField(o, ['effective_date', 'offer_start', 'start_date', 'valid_from', 'effectiveDate', 'starts_at', 'e']); }
  function today(now) { return new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(now == null ? Date.now() : now)); }
  function future(s, now) { const d = start(s); if (!d) return false; if (now == null) { const a=api(), server=a && typeof a.now==='function' ? a.now() : NaN; if (Number.isFinite(server)) now=server; } if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d > today(now); const t = Date.parse(d); return Number.isFinite(t) && t > (now == null ? Date.now() : now); }
  function enabled(o) { return !!o && o.active !== false && o.enabled !== false && o.included !== false && o.approved !== false && o.confirmed !== false; }
  function signature(row, kind) {
    const keys = kind === 'matrix' ? ['bank', 'sector', 'entity', 'property', 'support', 'plan', 'term_min', 'term_max', 'min_salary', 'max_salary', 'product', 'product_key', 'title'] : ['plan', 'support', 'personal', 'property', 'min_term', 'max_term', 'sectors', 'entities', 'product', 'product_key', 'title'];
    return 'predicate:' + keys.map(k => enc(Array.isArray(row[k]) ? row[k].slice().sort().join(',') : row[k])).join('|');
  }
  function packageKey(cfg) {
    const direct = first(cfg, ['packageKey', 'package_key', 'product_key']); if (direct) return text(direct);
    const nested = first((cfg || {}).package, ['key', 'package_key', 'product_key']); if (nested) return text(nested);
    try { return text((root.F99V32MainAccess && root.F99V32MainAccess() || {}).packageKey || (root.fino99ActivePackage && root.fino99ActivePackage() || {}).key || ''); } catch (_) { return ''; }
  }
  function base(bank, cfg, plan, support, rate) {
    const meta = (((bank.rate_meta || bank.rates_meta || {})[plan] || {})[support]) || bank;
    return descriptor('mortgage:re42:bank:' + enc(bank.id) + ':' + enc(plan) + ':' + enc(support), bank, meta, cfg, rate, (bank.product || 'عقاري') + ' — ' + plan + ' / ' + support);
  }
  function descriptor(key, bank, row, cfg, rate, label) {
    return {key, bank: text(bank.name || bank.id || bank.key), bankId: text(bank.id || bank.key), rate: Number(rate), expiry: expiry(row) || expiry(bank), effective: start(row) || start(bank), label: text(label), packageKey: packageKey(cfg), source: text(row.source || bank.source || ''), financeType: 'mortgage'};
  }
  function matrix(bank, row, cfg) { return descriptor('mortgage:re42:matrix:' + enc(bank.id) + ':' + (row.id != null && row.id !== '' ? enc(row.id) : signature(row, 'matrix')), bank, row, cfg, row.rate, row.title || row.product || 'مصفوفة المنتجات العقارية'); }
  function offer(bank, row, cfg) { return descriptor('mortgage:re42:offer:' + enc(bank.id) + ':' + (row.id != null && row.id !== '' ? enc(row.id) : signature(row, 'offer')), bank, row, cfg, row.rate, row.title || 'عرض عقاري خاص'); }
  function transfer(bank, row, cfg) { return descriptor('mortgage:re42:transfer:' + enc(bank.id), bank, row, cfg, row.rate, 'تحويل المديونية العقارية'); }
  function legacy(bank, cfg, opts, rate) {
    const o = opts || {}, mask = [o.hasPersonal, o.advanceSupport, o.increasing, o.decreasing].map(Boolean).map(Number).join('');
    return descriptor('mortgage:f99m:bank:' + enc(bank.key) + ':' + mask, bank, bank, cfg, rate, (bank.product || 'عقاري') + ' — ' + mask);
  }
  function evaluate(d, source, now) {
    if ((source && !enabled(source)) || future({effective_date: d.effective}, now)) return Object.assign({}, d, {state: 'stopped', notice: '', reason: 'SOURCE_DISABLED_OR_FUTURE'});
    const a = api(); if (!a || typeof a.evaluate !== 'function') throw Error('MORTGAGE_REVIEW107_UNAVAILABLE');
    const r = a.evaluate(Object.assign({}, d));
    if (!r || !['active', 'review', 'stopped'].includes(r.state)) throw Error('MORTGAGE_REVIEW107_INVALID');
    return Object.assign({}, d, r, {key: d.key, notice: text(r.notice)});
  }
  async function prepare() { const a = api(); if (!a || typeof a.prepare !== 'function') throw Error('MORTGAGE_REVIEW107_UNAVAILABLE'); await a.prepare(); }
  function register(rows, group) { const a = api(); if (a && typeof a.register === 'function') a.register(rows.map(r => Object.assign({}, r)), group); return rows; }
  function registerRe42(cfg) {
    const out = [];
    for (const b of (cfg || {}).banks || []) {
      if (!enabled(b) || b.approved !== true || b.test) continue;
      for (const p of ['fixed', 'step']) for (const s of ['none', 'upfront', 'monthly', 'etizaz']) { const r = Number(((b.rates || {})[p] || {})[s]); if (r > 0) out.push(base(b, cfg, p, s, r)); }
      for (const o of b.offers || []) if (enabled(o) && Number(o.rate) > 0) out.push(offer(b, o, cfg));
    }
    for (const m of (cfg || {}).product_matrix || []) { if (!m) continue; const b = ((cfg || {}).banks || []).find(b => enabled(b) && b.approved === true && b.id === m.bank && !b.test); if (b && enabled(m) && Number(m.rate) > 0) out.push(matrix(b, m, cfg)); }
    return register(out, 'mortgage:re42');
  }
  function registerLegacy(cfg) {
    const out = [];
    for (const b of (cfg || {}).banks || []) {
      if (!b || !Number.isFinite(Number(b.baseRate))) continue;
      for (let mask = 0; mask < 16; mask++) {
        const o = {hasPersonal: !!(mask & 8), advanceSupport: !!(mask & 4), increasing: !!(mask & 2), decreasing: !!(mask & 1)}, adj = b.adjustments || {};
        const r = Math.round((Number(b.baseRate) + ((o.hasPersonal ? Math.max(0, Number(adj.personalBps) || 0) : 0) + (o.advanceSupport ? Math.max(0, Number(adj.advanceBps) || 0) : 0) + (o.increasing ? Math.max(0, Number(adj.increasingBps) || 0) : 0) + (o.decreasing ? Math.max(0, Number(adj.decreasingBps) || 0) : 0)) / 100) * 100) / 100;
        out.push(legacy(b, cfg, o, r));
      }
    }
    return register(out, 'mortgage:f99m');
  }
  function immutable(value) {
    const v = JSON.parse(JSON.stringify(value));
    const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    return freeze(v);
  }
  function payloadRe42(R, cfg, context) {
    if (!context || context.mode !== 'client' || context.trial || context.paid !== true) throw Error('MORTGAGE_REVIEW107_PAID_REQUIRED');
    if (!R || !Array.isArray(R.results)) throw Error('MORTGAGE_REVIEW107_INVALID_RESULTS');
    const rows=R.results; // No filtered arrays: every displayed eligible rank belongs to this snapshot.
    const seen=new Set();
    for (const b of rows) {
      const r=b && b.review107, ticket=r && r.receipt, body=ticket && ticket.body;
      if (!b || b.eligible !== true || b.test || seen.has(b.id) || !r || !['active','review'].includes(r.state) || !r.key ||
          !ticket || typeof ticket.signature !== 'string' || !ticket.signature || !body || body.key !== r.key || String(body.bank) !== String(b.id) || Number(body.rate) !== b.rate ||
          !Number.isFinite(b.rate) || !(b.rate > 0) || Number(r.rate) !== b.rate || !Number.isFinite(b.amount) || !(b.amount > 0) ||
          !Number.isInteger(b.months) || b.months < 1 ||
          !['firstInstallment','maxInstallment','profit','totalDue','propertyValueR','fee','vat'].every(k=>Number.isFinite(b[k]) && b[k]>=0) ||
          !Array.isArray(b.pays) || b.pays.length !== b.months || !b.pays.every(n=>Number.isFinite(n) && n>=0) ||
          !Array.isArray(b.stages) || !b.stages.length || !b.stages.every(s=>s && Number.isFinite(s.amount) && s.amount>=0)) throw Error('MORTGAGE_REVIEW107_INVALID_RESULTS');
      seen.add(b.id);
    }
    const i=context.input_data || {};
    const numericInput={};
    for (const k of ['net','basic','grade','excl_months','supported','etizaz','tr_payoff','tr_inst','tr_left','months','extend']) if (typeof i[k]==='boolean' || Number.isFinite(i[k])) numericInput[k]=i[k];
    for (const k of ['birth','appoint']) if (i[k] && ['y','m','d'].every(n=>Number.isFinite(i[k][n]))) numericInput[k]={y:i[k].y,m:i[k].m,d:i[k].d};
    if (Array.isArray(i.obligations)) numericInput.obligations=i.obligations.map(o=>Object.fromEntries(['amount','months','payoff'].filter(k=>Number.isFinite(o[k])).map(k=>[k,o[k]])));
    return immutable({packageKey:packageKey(cfg),requestId:context.requestId,service:context.service || 'mortgage_quote',input_data:numericInput,
      results:rows.map(b=>({key:b.review107.key,bankId:b.id,rate:b.rate,review:b.review107,principal:b.amount,net:b.amount,cash:0,installment:b.firstInstallment,
        firstInstallment:b.firstInstallment,maxInstallment:b.maxInstallment,profit:b.profit,months:b.months,totalDue:b.totalDue,gross:b.propertyValueR,adminFee:b.fee,vat:b.vat,
        fees:b.fees,stages:b.stages,preStages:b.preStages,postStages:b.postStages,pays:b.pays,values:b}))});
  }
  function stageRe42(R,cfg,context) {
    const a=api(); if (!a || typeof a.stage !== 'function' || typeof a.payload !== 'function' || typeof a.bind !== 'function') throw Error('MORTGAGE_REVIEW107_UNAVAILABLE');
    return a.stage(payloadRe42(R,cfg,context));
  }
  function commitPayload(handle) { const a=api(); if (!a || typeof a.payload !== 'function') throw Error('MORTGAGE_REVIEW107_UNAVAILABLE'); return a.payload(handle); }
  function bindRe42(handle,data) { const a=api(); if (!a || typeof a.bind !== 'function') throw Error('MORTGAGE_REVIEW107_UNAVAILABLE'); return a.bind(handle,data); }
  function recordRe42(R,cfg,context,original) {
    const a=api(); if (!original || !a || typeof a.record !== 'function') throw Error('MORTGAGE_REVIEW107_COMMIT_ACK_REQUIRED');
    return a.record(payloadRe42(R,cfg,context),{original});
  }
  function recordLegacy(res, cfg, context) {
    if (!context || context.mode !== 'client' || !(res.results || []).some(r => r.review107 && r.review107.state === 'review')) return null;
    const a = api(); if (!a || typeof a.record !== 'function') throw Error('MORTGAGE_REVIEW107_UNAVAILABLE');
    const rows = [...(res.ranked || []), ...(res.results || []).filter(r => !r.error && !(res.ranked || []).includes(r))];
    return a.record(immutable({packageKey: packageKey(cfg), requestId: context.requestId, service: context.service, results: rows.map(r => ({key: r.review107.key, bank: r.bank, bankId: r.key, label: r.review107.label, rate: r.rate, expiry: r.review107.expiry, principal: r.finance, net: r.finance, cash: 0, installment: (r.customerPaymentPhases[0] || {}).value, profit: r.profit, months: r.months, fees: r.adminFees, totalDue: r.bankTotalWithFees, phases: r.customerPaymentPhases, paymentPhases: r.bankPaymentPhases, sourceType: 'f99m', review: r.review107}))}));
  }
  function open(handle, rank) { const a = api(); if (a && typeof a.open === 'function' && handle != null && Number.isInteger(rank) && rank >= 1) return a.open(handle, rank); }
  // Compatibility only: no review advisory belongs in recommendation/detail/comparison HTML.
  function notice() { return null; }
  function outputNotice(b) {
    const r = b && b.review107, bank = b && (b.id || b.key);
    if (!r || b.test || b.rateSource === 'client' || r.financeType !== 'mortgage' ||
        !text(r.key).startsWith('mortgage:') || r.state !== 'review' ||
        text(r.sourceBank || r.bankId) !== text(bank) || !Number.isFinite(b.rate) ||
        Number(r.rate) !== b.rate) return '';
    return '⚠️ تم الاحتساب مبدئيًا وإرشاديًا وفق آخر نسبة معلنة، لحين التحقق من استمرارها أو تحديثها.';
  }
  // Called by the central owner catalog (safe reads only, no codes and no mutation RPC).
  async function loadCatalog() {
    await prepare();
    if (root.F99S12Runtime && root.F99S12Runtime.owner() && typeof root.finoCentralAdminCall === 'function') {
      const r = await root.finoCentralAdminCall('f99re_owner', {p_action: 'get', p_data: {}});
      if (!r || !r.ok || !r.data || !r.data.config) throw Error('MORTGAGE_CATALOG_UNAVAILABLE');
      let cfg = r.data.config;
      // The owner config does not store the sale key. Read the existing public landing contract (no codes/rates/PII).
      if (typeof root.finoRpc === 'function') { const sale = await root.finoRpc('f99r65_public', {}, 12000); if (sale && sale.ok && sale.data && sale.data.key) cfg = Object.assign({}, cfg, {packageKey: text(sale.data.key)}); }
      return registerRe42(cfg);
    }
    if (typeof root.finoRpc !== 'function') return [];
    const r = await root.finoRpc('f99re_public', {}, 12000);
    return r && r.ok && r.data && r.data.config ? registerRe42(r.data.config) : [];
  }
  const API = {version: 'r107', expiry, start, future, enabled, packageKey, base, matrix, offer, transfer, legacy, evaluate, prepare, registerRe42, registerLegacy, immutable, payloadRe42, stageRe42, commitPayload, bindRe42, recordRe42, recordLegacy, open, notice, outputNotice, loadCatalog};
  root.F99ReviewMortgage107 = API;
  if (typeof module === 'object' && module.exports) module.exports = API;
  if (root.document) {
    const ready = () => { if (api() && typeof api().provider === 'function') api().provider('mortgage:re42', loadCatalog); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', ready, {once: true}); else ready();
  }
})(typeof window !== 'undefined' ? window : globalThis);
