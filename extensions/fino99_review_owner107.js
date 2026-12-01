/* FINO99 R107 owner review. Additive owner-only UI; no rate arithmetic, code issuance,
 * session extension, local persistence, snapshot mutation or share-card overrides.
 * Server F99Review107 is the authority for review decisions and durable notifications. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root?.document && !root.F99ReviewOwner107) {
    root.F99ReviewOwner107 = api;
    api.install(root);
  }
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  const TZ = 'Asia/Riyadh', PAGE = 50;
  const REASONS = {
    OWNER_REQUIRED: 'يلزم الدخول بصلاحية المالك الأصلية.', OWNER_SESSION_CHANGED: 'تغيرت جلسة المالك؛ أعد الدخول.',
    CORE_NOT_READY: 'وحدة مراجعة النسب غير محملة؛ لم ينفذ أي تغيير.',
    STALE: 'تغير السجل؛ أعد قراءة النسب قبل الحفظ.',
    INVALID_DAYS: 'أدخل عدد أيام صحيحًا أكبر من الصفر.', INVALID_DATE: 'أدخل تاريخًا ووقتًا صحيحين بتوقيت السعودية.',
    INCOMPLETE_PAGE: 'توقف استخراج السجلات قبل اكتماله؛ لن تطبع قائمة ناقصة.',
    INVALID_PAGE: 'استجابة السجلات غير مكتملة؛ أعد التحقق من المركزية.'
  };
  function digits(v) {
    return String(v ?? '').replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
      .replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
  }
  function normalize(v) {
    return digits(v).toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
  }
  function text(v) {
    if (v == null || v === '') return 'غير مسجل';
    if (typeof v === 'boolean') return v ? 'نعم' : 'لا';
    if (typeof v === 'object') return JSON.stringify(v, null, 2);
    return String(v);
  }
  function escape(v) { return text(v).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c])); }
  function when(v) {
    if (v == null || v === '') return 'غير مسجل';
    // Never interpret an unzoned historical timestamp in the owner's device timezone.
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + ' — حتى نهاية اليوم بتوقيت السعودية';
    if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)) return s + ' (المنطقة الزمنية غير مسجلة)';
    const date = new Date(s);
    if (!Number.isFinite(date.getTime())) return 'غير مسجل';
    return new Intl.DateTimeFormat('ar-SA-u-ca-gregory', {
      timeZone: TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false
    }).format(date) + ' — السعودية';
  }
  function saudiISO(v, endOfDay) {
    let s = digits(v).trim();
    if (!s) return undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += endOfDay ? 'T23:59:59.999' : 'T00:00:00';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(s)) throw Error('INVALID_DATE');
    const date = new Date(s + '+03:00');
    if (!Number.isFinite(date.getTime()) || new Date(date.getTime() + 10800000).toISOString().slice(0, 10) !== s.slice(0, 10)) throw Error('INVALID_DATE');
    return date.toISOString();
  }
  function saudiInput(v) {
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return String(v) + 'T23:59';
    if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(String(v))) return '';
    const n = Date.parse(v); return Number.isFinite(n) ? new Date(n + 10800000).toISOString().slice(0, 16) : '';
  }
  function saudiDay(v) {
    const s = digits(v).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw Error('INVALID_DATE');
    saudiISO(s); return s;
  }
  function ratePayload(key, op, values = {}) {
    if (!key || !['grace','stop','confirm','update'].includes(op)) throw Error('INVALID_ACTION');
    const p = {key, op};
    if (op === 'grace') {
      if (values.mode === 'until') {
        p.until = saudiDay(values.until);
      } else {
        const raw = digits(values.days).trim();
        if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) <= 0) throw Error('INVALID_DAYS');
        p.days = Number(raw);
      }
    } else if ((op === 'confirm' || op === 'update') && values.expiry) p.expiry = saudiDay(values.expiry);
    return p;
  }
  function pageResult(raw, offset, limit) {
    const r = raw?.data && raw.ok === true ? raw.data : raw;
    if (r?.ok === false || raw?.ok === false) throw Error(r?.reason || raw?.reason || 'INVALID_PAGE');
    const items = Array.isArray(r) ? r : r?.rows ?? r?.items;
    if (!Array.isArray(items)) throw Error('INVALID_PAGE');
    if (Array.isArray(r)) return {items, total: offset + items.length, next: null};
    const hasTotal = r.total != null && Number.isSafeInteger(Number(r.total)) && Number(r.total) >= 0;
    const total = hasTotal ? Number(r.total) : null;
    let next;
    if (Object.prototype.hasOwnProperty.call(r, 'next_offset')) next = r.next_offset == null ? null : Number(r.next_offset);
    else if (typeof r.more === 'boolean') next = r.more ? offset + items.length : null;
    else if (total != null) next = offset + items.length < total ? offset + items.length : null;
    else next = items.length === limit ? offset + items.length : null;
    if (next != null && (!Number.isSafeInteger(next) || next <= offset || !items.length)) throw Error('INCOMPLETE_PAGE');
    if (total != null && offset + items.length < total && next == null) throw Error('INCOMPLETE_PAGE');
    return {items, total, next};
  }
  function snapshotId(row) {
    const id = row.id ?? row.snapshot_id ?? row.snapshotId;
    return id == null || id === '' ? '' : String(id) + '|' + String(row.rate_key ?? row.key ?? '') + '|' + String(row.rank ?? '');
  }
  const first = (o, keys) => { for (const k of keys) if (o?.[k] != null) return o[k]; return null; };
  function snapshot(row) {
    const original = row.snapshot || row.immutable_snapshot || row.original_snapshot || {};
    const result = row.result_data ?? original.result_data ?? original.result ?? row.result ?? {};
    const amounts = row.amounts ?? result.amounts ?? result;
    return {
      id: snapshotId(row), code: first(row,['code','code_name']), client: first(row,['client_name','client','name']),
      phone: first(row,['phone','mobile']), bank: first(row,['bank_name','bankName','bank']),
      label: first(row,['rate_label','label']), key: first(row,['rate_key','key']),
      package: first(row,['packageName','packageKey','package_key','product']), segment: row.segment,
      rank: row.rank ?? result.rank, opened: first(row,['opened_at','open_at','openedAt']),
      recorded: row.at ?? row.recorded_at ?? original.recorded_at,
      calculated: row.calculated_at ?? row.consumed_at ?? original.calculated_at, flagged: row.flagged,
      confirmed: row.confirmed ?? row.offer_confirmed ?? original.confirmed,
      confirmedAt: row.confirmedAt ?? row.confirmed_at ?? original.confirmedAt ?? row.policy?.confirmedAt,
      status: first(row,['notice','affected_reasons','reason','affected_reason','status']) ?? row.policy?.notice,
      finance: first(amounts,['finance','financeAmount','finance_amount','principal','amount']),
      installment: first(amounts,['installment','monthlyInstallment','monthly_installment','firstInstallment']),
      cash: first(amounts,['cash','cashAfterDebt','netCash','net_cash','net','netAmount','net_amount','surplus']),
      total: first(amounts,['total','totalDue','totalAmount','total_amount','bankTotalWithFees','bankTotal','total_payment']),
      amounts, inputs: row.input_data ?? original.input_data,
      result, original
    };
  }
  function resultRows(row) {
    const list = row.results ?? row.recommendations ?? (Array.isArray(row.original_snapshot) ? row.original_snapshot : row.original_snapshot?.results);
    if (!Array.isArray(list)) return [row];
    return list.map(r => ({...row, ...r, id:row.id, code:row.code, client:row.client,
      client_name:row.client_name, phone:row.phone, packageKey:row.packageKey, packageName:row.packageName,
      result_data:r.result_data ?? r, amounts:r.amounts ?? r.values ?? r.result_data ?? r, opened_at:r.openedAt ?? r.opened_at ?? (row.rank === r.rank ? row.opened_at : null),
      confirmed:r.confirmed ?? r.policy?.confirmed, confirmedAt:r.confirmedAt ?? r.policy?.confirmedAt,
      recorded_at:row.at ?? row.recorded_at}));
  }
  function money(v) { return v == null || v === '' ? 'غير مسجل' : (typeof v === 'number' ? v.toLocaleString('en-US', {maximumFractionDigits: 8}) : text(v)) + ' ريال'; }
  function rankLabel(v) { const a=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر']; const n=Number(v); return Number.isInteger(n)&&n>=1?(a[n-1]?a[n-1]+' ('+n+')':String(n)):text(v); }
  function snapshotFields(row) {
    const s = snapshot(row);
    return [['معرّف اللقطة', s.id], ['الكود', s.code], ['العميل', s.client], ['الجوال (اختياري)', s.phone],
      ['البنك', s.bank], ['سجل النسبة', s.label ?? s.key], ['الباقة / المنتج', s.package], ['الشريحة', s.segment],
      ['ترتيب الترشيح المحفوظ', rankLabel(s.rank)], ['ظهر تنبيه المراجعة لهذه الجهة', s.flagged], ['وقت الحسبة', when(s.calculated)], ['وقت فتح النتيجة الفعلي', when(s.opened)], ['وقت توثيق اللقطة', when(s.recorded)],
      ['مبلغ التمويل المحفوظ', money(s.finance)], ['القسط المحفوظ', money(s.installment)], ['الصافي المحفوظ', money(s.cash)], ['الإجمالي المحفوظ', money(s.total)],
      ['النسبة المحفوظة', row.rate == null ? null : text(row.rate) + '%'], ['الأرباح المحفوظة', money(row.profit ?? s.amounts?.profit)],
      ['سبب التأثر / الحالة', s.status], ['العرض مؤكد', s.confirmed], ['وقت تأكيد العرض', when(s.confirmedAt)]];
  }
  function printable(rows, filters, at = new Date().toISOString()) {
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>FINO99 — الحسبات خلال فترة مراجعة النسب</title>' +
      '<style>body{font:14px/1.8 Tahoma,Arial,sans-serif;color:#111;margin:12mm}h1{font-size:22px}h2{font-size:17px}article{break-before:page}article:first-of-type{break-before:auto}dl{display:grid;grid-template-columns:190px 1fr;gap:4px 12px}dt{font-weight:bold}dd{margin:0;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.6 monospace;direction:ltr;text-align:left}footer{margin-top:15px;font-size:11px}@page{size:A4;margin:10mm}</style></head><body><h1>FINO99 — الحسبات خلال فترة مراجعة النسب</h1><p>' +
      escape(when(at)) + ' • عدد اللقطات: ' + rows.length + '</p><p>هذه لقطات أصلية محفوظة؛ لم تُعد الحسبة ولم يُصدر أي كود. العروض المؤكدة محفوظة. القيم المفقودة لا تُستنتج.</p><p>عوامل البحث: ' + escape(JSON.stringify(filters || {})) + '</p>' +
      rows.map((r, i) => '<article><h2>لقطة ' + (i + 1) + ' — ' + escape(snapshot(r).client) + '</h2>' + resultRows(r).map(result => {
        const s = snapshot(result); return '<h3>الترشيح المحفوظ: ' + escape(rankLabel(s.rank)) + '</h3><dl>' + snapshotFields(result).map(([k,v]) => '<dt>' + escape(k) + '</dt><dd>' + escape(v) + '</dd>').join('') + '</dl><h3>كل المبالغ كما حُفظت</h3><pre>' + escape(s.amounts) + '</pre><h3>النتيجة الأصلية المحفوظة</h3><pre>' + escape(s.result) + '</pre>';
      }).join('') + '<h3>مدخلات العميل المحفوظة</h3><pre>' + escape(snapshot(r).inputs) + '</pre><h3>دليل اللقطة الأصلي كما أرسله الخادم</h3><pre>' + escape(snapshot(r).original) + '</pre></article>').join('') +
      '<footer>FINO99 • سجل مراجعة للمالك، وليس تأكيدًا مصرفيًا أو إعادة احتساب. جميع الأوقات ذات المنطقة الموثقة معروضة بتوقيت Asia/Riyadh.</footer></body></html>';
  }
  async function collectPages(call, filters, progress) {
    const rows = []; const seenOffsets = new Set(); let offset = 0;
    while (true) {
      if (seenOffsets.has(offset)) throw Error('INCOMPLETE_PAGE');
      seenOffsets.add(offset);
      const page = pageResult(await call('list', {...filters, offset, limit: PAGE}), offset, PAGE);
      rows.push(...page.items); progress?.(rows.length, page.total);
      if (page.next == null) return rows;
      offset = page.next;
    }
  }
  function install(w) {
    const d = w.document;
    let layer = null, panel = null, status = null, view = '', mountedToken = '', generation = 0, oldFocus = null;
    let prepared = null, preparedToken = '', registeredDesktop = null, bellCount = null, bellBusy = false, bellAt = 0, started = false;
    let rows = [], selected = new Map(), filters = {}, nextOffset = null, resultSerial = 0, rateSerial = 0, alertSerial = 0;
    let printFrame = null, busyWrite = false, controls = {}, resultHost, summary, nextButton, selectedCount;
    const entryNodes = new Set();
    function owner() {
      try {
        if (typeof w.F99OwnerDesktop?.isOwner === 'function') return w.F99OwnerDesktop.isOwner() === true;
        return w.F99S12Runtime?.owner?.() === true && !!w.F99S12Runtime.ownerToken() && w.F99V60Test?.owner?.() === true;
      } catch (_) { return false; }
    }
    function token() { try { return owner() ? String(w.F99S12Runtime?.ownerToken?.() || finoCentralAdminToken || '') : ''; } catch (_) { return ''; } }
    function fence() { const t = token(); if (!t) throw Error('OWNER_REQUIRED'); return t; }
    function check(t) { if (!owner() || token() !== t) { resetSession(); throw Error('OWNER_SESSION_CHANGED'); } }
    function core() {
      const c = w.F99Review107;
      if (!c || !['prepare','catalog','evaluate','owner'].every(k => typeof c[k] === 'function')) throw Error('CORE_NOT_READY');
      return c;
    }
    async function ready(t) {
      if (!prepared || preparedToken !== t) {
        preparedToken = t;
        const c = core();
        prepared = Promise.resolve().then(() => c.prepare()).then(r => {
          check(t); if (r?.ok === false) throw Error(r.reason || 'CORE_NOT_READY'); return c;
        });
      }
      try { const c = await prepared; check(t); return c; }
      catch (e) { if (preparedToken === t) { prepared = null; preparedToken = ''; } throw e; }
    }
    async function call(action, payload) {
      const t = fence(), c = await ready(t); check(t);
      const r = await c.owner(action, payload); check(t); return r;
    }
    function node(tag, value, cls) { const n = d.createElement(tag); if (value != null) n.textContent = String(value); if (cls) n.className = cls; return n; }
    function message(value, error = false) { if (status?.isConnected) { status.textContent = value; status.dataset.error = String(error); } }
    function error(e) { if (e?.message === 'OWNER_SESSION_CHANGED' || e?.message === 'OWNER_REQUIRED') return close(); message(REASONS[e?.message] || ('تعذرت العملية: ' + String(e?.message || e)), true); }
    function button(host, label, run, cls = '') {
      const b = node('button', label, 'f99od13-button f81-btn f99ro107-button ' + cls); b.type = 'button';
      b.addEventListener('click', () => {
        if (!owner()) return resetSession();
        try { Promise.resolve(run()).catch(error); } catch (e) { error(e); }
      }); host.append(b); return b;
    }
    function field(host, label, type = 'text', value = '') {
      const wrap = node('label', null, 'f60-field f99ro107-field'); wrap.append(node('span', label));
      const input = node(type === 'select' ? 'select' : 'input'); if (type !== 'select') input.type = type;
      input.value = value; if (type === 'search' || type === 'text') input.maxLength = 180;
      wrap.append(input); host.append(wrap); return input;
    }
    function options(select, values, blank) {
      const old = select.value; select.replaceChildren();
      if (blank != null) { const o = node('option', blank); o.value = ''; select.append(o); }
      for (const [value, label] of values) { const o = node('option', label); o.value = String(value); select.append(o); }
      if (Array.from(select.options).some(o => o.value === old)) select.value = old;
    }
    function kv(host, pairs) {
      const list = node('dl', null, 'f99ro107-kv');
      for (const [label, value] of pairs) list.append(node('dt', label), node('dd', text(value)));
      host.append(list);
    }
    function evidence(host, title, value) { const details = node('details'); details.append(node('summary', title), node('pre', text(value))); host.append(details); }
    function close() {
      generation++; resultSerial++; rateSerial++; alertSerial++;
      layer?.remove(); layer = panel = status = null; view = ''; mountedToken = ''; rows = []; selected.clear(); filters = {}; controls = {};
      printFrame?.remove(); printFrame = null;
      if (owner() && oldFocus?.isConnected) oldFocus.focus?.({preventScroll:true}); oldFocus = null;
    }
    function resetSession() {
      close(); prepared = null; preparedToken = ''; bellCount = null; bellAt = 0;
      for (const entry of entryNodes) entry.remove(); entryNodes.clear();
    }
    function trap(ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
      if (ev.key !== 'Tab') return;
      const focusable = Array.from(layer.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex="0"]')).filter(n => !n.hidden && n.getClientRects().length);
      if (!focusable.length) { ev.preventDefault(); layer.focus(); return; }
      const firstNode = focusable[0], lastNode = focusable[focusable.length - 1];
      if (ev.shiftKey && (d.activeElement === firstNode || !layer.contains(d.activeElement))) { ev.preventDefault(); lastNode.focus(); }
      if (!ev.shiftKey && (d.activeElement === lastNode || !layer.contains(d.activeElement))) { ev.preventDefault(); firstNode.focus(); }
    }
    function shell(which) {
      close(); mountedToken = fence(); oldFocus = d.activeElement; view = which;
      layer = node('div', null, 'f99ro107-layer'); layer.id = 'f99-review-owner107'; layer.dir = 'rtl'; layer.tabIndex = -1;
      layer.setAttribute('role','dialog'); layer.setAttribute('aria-modal','true'); layer.setAttribute('aria-labelledby','f99ro107-title');
      const box = node('section', null, 'f99ro107-sheet'); layer.append(box);
      const head = node('header', null, 'f99ro107-head'); head.append(node('h2','مراجعة النسب والحالات المتأثرة'));
      head.firstChild.id = 'f99ro107-title'; button(head,'إغلاق',close); box.append(head);
      const nav = node('nav', null, 'f99ro107-actions'); nav.setAttribute('aria-label','أقسام مراجعة النسب');
      for (const [id,label] of [['rates','النسب ومهل المراجعة'],['snapshots','الحالات والبرنت'],['alerts','تنبيهات الحالات']]) {
        const b = button(nav,label,() => open(id)); b.setAttribute('aria-current', which === id ? 'page' : 'false');
      }
      box.append(nav, node('p','مخصص للمالك • كل الجهات والمنتجات والشرائح من المصدر الحالي • حفظ المهلة لا يؤكد النسبة • العروض المؤكدة تبقى محفوظة • لا إصدار أكواد.', 'f99ro107-note'));
      status = node('p','جاري القراءة من المركزية…','f99ro107-status'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite'); box.append(status);
      panel = node('main', null, 'f99ro107-body'); box.append(panel); d.body.append(layer);
      layer.addEventListener('keydown',trap); layer.addEventListener('click', ev => { if (ev.target === layer) close(); }); head.querySelector('button').focus();
      return generation;
    }
    async function open(which = 'rates', preset = null) {
      const seq = shell(which), t = mountedToken;
      try {
        prepared = null;
        await ready(t); if (seq !== generation) return;
        if (which !== 'alerts') void refreshBell(true);
        if (which === 'snapshots') { buildSnapshots(preset); await loadSnapshots(true); }
        else if (which === 'alerts') await loadAlerts(true);
        else await buildRates();
      } catch (e) { if (seq === generation) error(e); }
    }
    async function readCatalog() {
      const t = fence(), c = await ready(t);
      if (typeof c.refreshCatalog === 'function') await c.refreshCatalog(); check(t);
      await c.prepare(); check(t);
      const catalog = await c.catalog(); check(t);
      if (!Array.isArray(catalog) || catalog.some(x => !x?.key)) throw Error('INVALID_PAGE');
      return {c, catalog, t};
    }
    async function buildRates() {
      const serial = ++rateSerial, seq = generation;
      const {c, catalog, t} = await readCatalog();
      if (serial !== rateSerial || seq !== generation) return;
      panel.replaceChildren();
      const tools = node('div',null,'f99ro107-filters'); panel.append(tools);
      const query = field(tools,'بحث في السجل / البنك / المنتج / الشريحة','search');
      const bank = field(tools,'البنك / جهة التمويل','select'), pkg = field(tools,'الباقة / المنتج','select');
      options(bank,[...new Set(catalog.map(x => String(x.bank || '')).filter(Boolean))].map(x=>[x,x]),'كل الجهات');
      options(pkg,[...new Set(catalog.map(x => String(x.packageKey || '')).filter(Boolean))].map(x=>[x,x]),'كل المنتجات');
      button(tools,'إعادة قراءة الكتالوج',buildRates);
      const count = node('p',null,'f99ro107-note'), host = node('section',null,'f99ro107-rates'); panel.append(count,host);
      const states = new Map();
      // Bounded concurrent evaluation; every catalog record is retained, not a hard-coded shortlist.
      let cursor = 0;
      await Promise.all(Array.from({length: Math.min(4,catalog.length)},async () => {
        while (cursor < catalog.length) {
          const item = catalog[cursor++]; check(t);
          const value = await c.evaluate(item); check(t); states.set(item.key,value);
        }
      }));
      if (serial !== rateSerial || seq !== generation) return;
      const render = () => {
        if (!owner()) return resetSession(); host.replaceChildren(); const q = normalize(query.value);
        const matching = catalog.filter(x => (!bank.value || String(x.bank) === bank.value) && (!pkg.value || String(x.packageKey) === pkg.value) && (!q || normalize([x.key,x.label,x.bank,x.packageKey].join(' ')).includes(q)));
        count.textContent = matching.length + ' من ' + catalog.length + ' سجل نسبة — جميع السجلات الحالية والمضافة مستقبلًا.';
        for (const item of matching) renderRate(host,item,states.get(item.key));
        if (!matching.length) host.append(node('p','لا توجد سجلات مطابقة.'));
      };
      query.addEventListener('input',render); bank.addEventListener('change',render); pkg.addEventListener('change',render); render();
      message('الكتالوج كامل. التغيير لكل سجل على حدة؛ لا تعديل رقمي للنسب من هذه الشاشة.');
    }
    function renderRate(host, item, raw) {
      const state = raw && typeof raw === 'object' ? raw : {status:raw};
      const deadline = state.until ?? state.grace_until ?? state.deadline ?? state.policy?.until;
      const expiry = state.effectiveExpiry ?? state.expiryOverride ?? state.noticeExpiry ?? state.expiry ?? item.expiry;
      const rawStatus = state.state ?? state.status ?? state.reason;
      const statusLabel = {active:'نشطة وفق السياسة',review:'تحت المراجعة — نتيجة إرشادية',stopped:'متوقفة عن الاحتساب'}[rawStatus] || rawStatus;
      const card = node('article',null,'f99ro107-card'); card.dataset.rateKey = String(item.key); host.append(card);
      card.append(node('h3',item.label || item.key));
      kv(card,[['البنك',item.bank],['المنتج / الباقة',item.packageKey],['مفتاح السجل',item.key],['النسبة الحالية (قراءة فقط)',item.rate == null ? null : text(item.rate) + '%'],
        ['انتهاء المصدر المعلن',when(item.expiry)],['الصلاحية الفعلية وفق السياسة',when(expiry)],['حالة المراجعة',statusLabel],['بداية المراجعة',state.reviewStart ?? when(state.review_start)],['نهاية المهلة — حتى نهاية اليوم',when(deadline)],
        ['عدد أيام المهلة',state.days ?? state.grace_days ?? state.policy?.days],['موقوفة',state.stopped ?? state.policy?.stopped],['النسبة مؤكدة',state.confirmed ?? state.policy?.confirmed],
        ['آخر تأكيد',when(state.confirmedAt ?? state.confirmed_at ?? state.policy?.confirmedAt)],['آخر تحديث',when(state.updatedAt ?? state.updated_at ?? state.policy?.updated_at)]]);
      if(state.notice)card.append(node('p',state.notice,'f99ro107-note'));
      if (state.metadata || state.confirmation || state.policy?.metadata) evidence(card,'بيانات التأكيد / التحديث المسجلة',state.metadata ?? state.confirmation ?? state.policy.metadata);
      const grace = node('div',null,'f99ro107-filters'); card.append(grace);
      const mode = field(grace,'طريقة تحديد مهلة هذا السجل','select'); options(mode,[['days','عدد أيام المهلة حسب بداية المراجعة'],['until','تاريخ نهائي — حتى نهاية اليوم السعودي']]);
      const days = field(grace,'عدد الأيام','number',state.days ?? state.grace_days ?? state.policy?.days ?? ''); days.min = '1'; days.step = '1';
      const until = field(grace,'حتى نهاية يوم — السعودية','date',String(deadline || '').slice(0,10)); until.parentElement.hidden = true;
      mode.addEventListener('change',() => { days.parentElement.hidden = mode.value !== 'days'; until.parentElement.hidden = mode.value !== 'until'; });
      const actions = node('div',null,'f99ro107-actions'); card.append(actions);
      button(actions,'حفظ / تقصير / تمديد المهلة فقط',() => saveRate(card,ratePayload(item.key,'grace',{mode:mode.value,days:days.value,until:until.value})), 'f99ro107-primary');
      button(actions,'إيقاف هذه النسبة فورًا',() => saveRate(card,ratePayload(item.key,'stop')), 'f99ro107-danger');
      const metadata = node('details'); metadata.append(node('summary','تأكيد أو تحديث صريح — بيانات النسبة')); card.append(metadata);
      metadata.append(node('p','هذه إجراءات منفصلة عن المهلة. التأكيد يقر السجل الحالي؛ التحديث يسجل بيانات الصلاحية ويكشف الحالات المتأثرة حسب الخادم. لن تتغير مبالغ أو حقوق العروض المؤكدة.'));
      const expiryInput = field(metadata,'صلاحية جديدة — حتى نهاية اليوم السعودي (اتركها فارغة للتأكيد دون تاريخ جديد)','date','');
      const approval = field(metadata,'راجعت السجل الحالي وبيانات صلاحيته وأريد إجراء التأكيد / التحديث المحدد','checkbox');
      const metaActions = node('div',null,'f99ro107-actions'); metadata.append(metaActions);
      button(metaActions,'تأكيد هذا السجل صراحة',() => {
        if (!approval.checked) return message('راجع السجل وحدد الموافقة على التأكيد الصريح.',true);
        return saveRate(card,ratePayload(item.key,'confirm',{expiry:expiryInput.value}));
      });
      button(metaActions,'تحديث بيانات الصلاحية صراحة',() => {
        if (!approval.checked || !expiryInput.value) return message('حدد صلاحية النسبة ووافق على تحديث بياناتها صراحة.',true);
        return saveRate(card,ratePayload(item.key,'update',{expiry:expiryInput.value}));
      });
      button(actions,'الحالات المتأثرة لهذه الجهة',() => open('snapshots',{bank:String(item.bank || '')}));
      card.append(node('p','تمديد المهلة لا يؤكد النسبة. الإيقاف الفوري يمنع هذه النسبة وحدها من الحسبات الجديدة، ولا يغيّر أي حسبة سابقة أو نسبة جهة أخرى.','f99ro107-note'));
    }
    async function saveRate(card, payload) {
      if (busyWrite) return message('انتظر نتيجة الإجراء الحالي؛ لم يرسل إجراء ثانٍ.',true);
      busyWrite = true; const seq = generation;
      const buttons = Array.from(panel.querySelectorAll('button')); buttons.forEach(b=>{b.disabled=true;});
      message('جاري حفظ الإجراء المحدد لهذا السجل فقط…');
      try {
        const response = await call('set',payload), r = response?.data ?? response;
        if (r?.ok !== true) throw Error(r?.reason || 'لم تؤكد المركزية الحفظ؛ لا تفترض نجاحًا محليًا.');
        if (seq !== generation) return;
        const labels = {grace:'حُفظت المهلة فقط — لم تؤكد النسبة.',stop:'أكد الخادم إيقاف هذه النسبة فورًا.',confirm:'أكد الخادم التأكيد الصريح.',update:'أكد الخادم تحديث بيانات الصلاحية.'};
        const resultText = labels[payload.op];
        prepared = null; await buildRates(); await refreshBell(true);
        if (seq === generation) message(resultText + ' لم تتغير الحسبات السابقة. تظهر الحالات المتأثرة في سجل التنبيهات.');
      } catch(e) {
        if (seq === generation) {
          if (/OWNER/.test(String(e?.message))) error(e);
          else message('تعذر تأكيد نتيجة الإجراء؛ قد يكون حُفظ في المركزية. أعد قراءة النسب والتنبيهات فقط قبل أي حفظ آخر. ' + (REASONS[e?.message] || String(e?.message || e)),true);
        }
      } finally { busyWrite = false; if (seq === generation) buttons.filter(b=>b.isConnected).forEach(b=>{b.disabled=false;}); }
    }
    function buildSnapshots(preset) {
      panel.replaceChildren(); const form = node('form',null,'f99ro107-filters'); panel.append(form); controls = {};
      controls.code = field(form,'الكود','search'); controls.client = field(form,'اسم العميل أو الجوال المسجل (اختياري)','search');
      controls.from = field(form,'من تاريخ الحسبة — السعودية','date'); controls.to = field(form,'إلى تاريخ الحسبة — السعودية','date');
      controls.bank = field(form,'البنك / الجهة (يشمل الجهات المؤرشفة)','search');
      controls.rank = field(form,'ترتيب الترشيح المحفوظ (اختياري)','number'); controls.rank.min='1'; controls.rank.step='1';
      if (preset?.bank) controls.bank.value = preset.bank;
      if (preset?.event_id) {const event=node('input');event.type='hidden';event.value=String(preset.event_id);form.append(event);controls.event_id=event;form.append(node('span','النتائج محصورة في الحسبات المتأثرة بهذا الإشعار.','f99ro107-note'));}
      const submit = node('button','بحث في جميع اللقطات','f99od13-button f81-btn f99ro107-button f99ro107-primary'); submit.type='submit'; form.append(submit);
      form.addEventListener('submit',ev => { ev.preventDefault(); if (!owner()) return resetSession(); loadSnapshots(true).catch(error); });
      button(form,'مسح عوامل البحث',() => { Object.values(controls).forEach(n=>{n.value='';}); return loadSnapshots(true); });
      panel.append(node('p','البحث في اللقطات الأصلية المتأثرة لا في الأسعار الحالية. الجوال إن لم يسجل يظهر «غير مسجل». وقت الفتح ليس وقت إنشاء الكود أو حفظ اللقطة.','f99ro107-note'));
      const toolbar = node('div',null,'f99ro107-actions'); panel.append(toolbar);
      button(toolbar,'تحديد الصفحة المعروضة',() => { rows.forEach(r=>{const id=snapshotId(r); if(id)selected.set(id,r);}); renderSnapshots(); });
      button(toolbar,'إلغاء كل التحديد',() => {selected.clear();renderSnapshots();});
      button(toolbar,'طباعة المحدد (عبر الصفحات)',() => printRows(Array.from(selected.values()),filters));
      button(toolbar,'طباعة كل النتائج — جميع الصفحات',async () => {
        const seq=generation, snapshotFilters={...filters};
        message('جاري جمع جميع صفحات البحث؛ لن تطبع نتيجة جزئية…');
        const all = await collectPages(call,snapshotFilters,(n,total) => {if(seq===generation)message('جُمعت '+n+(total==null?'':' من '+total)+' لقطة…');});
        if(seq===generation)printRows(all,snapshotFilters);
      });
      selectedCount=node('span',null,'f99ro107-note'); toolbar.append(selectedCount);
      summary=node('p',null,'f99ro107-note'); resultHost=node('section',null,'f99ro107-results'); panel.append(summary,resultHost);
      nextButton=button(panel,'الصفحة التالية',() => loadSnapshots(false)); nextButton.hidden=true;
    }
    function readFilters() {
      const f={}; for(const k of ['code','client','bank']) {const v=controls[k].value.trim();if(v)f[k]=digits(v);}
      if(controls.event_id?.value)f.event_id=controls.event_id.value;
      const from=saudiISO(controls.from.value), to=saudiISO(controls.to.value,true);if(from)f.from=from;if(to)f.to=to;
      if(from&&to&&Date.parse(from)>Date.parse(to))throw Error('تاريخ البداية بعد النهاية.');
      const rank=digits(controls.rank.value).trim();if(rank){if(!/^\d+$/.test(rank)||!Number.isSafeInteger(Number(rank))||Number(rank)<1)throw Error('أدخل ترتيبًا صحيحًا أكبر من الصفر.');f.rank=Number(rank);}
      return f;
    }
    async function loadSnapshots(reset) {
      const serial=++resultSerial,seq=generation;
      const f=reset?readFilters():filters,offset=reset?0:nextOffset;if(offset==null)return;
      nextButton.disabled=true;message('جاري قراءة لقطات الحالات المتأثرة…');
      try {
        const page=pageResult(await call('list',{...f,offset,limit:PAGE}),offset,PAGE);
        if(serial!==resultSerial||seq!==generation)return;
        if(reset){selected.clear();filters={...f};}rows=page.items;nextOffset=page.next;
        summary.textContent='المعروض '+(rows.length?offset+1:0)+'–'+(offset+rows.length)+(page.total==null?'':' من '+page.total)+' لقطة مطابقة.';
        renderSnapshots();nextButton.hidden=nextOffset==null;
        message('المبالغ والترتيب ووقت الفتح من اللقطة المحفوظة. لا إعادة احتساب ولا استهلاك استخدام.');
      } finally {if(serial===resultSerial&&seq===generation)nextButton.disabled=false;}
    }
    function renderSnapshots() {
      resultHost.replaceChildren();selectedCount.textContent='المحدد: '+selected.size;
      if(!rows.length){resultHost.append(node('p','لا توجد لقطات متأثرة مطابقة لعوامل البحث.'));return;}
      for(const row of rows){
        const s=snapshot(row),card=node('article',null,'f99ro107-card');resultHost.append(card);
        card.append(node('h3',text(s.client)+' — '+text(s.code)));
        const cb=field(card,'حدد هذه اللقطة للطباعة','checkbox');cb.checked=selected.has(s.id);cb.disabled=!s.id;
        cb.addEventListener('change',()=>{if(!owner())return resetSession();if(cb.checked)selected.set(s.id,row);else selected.delete(s.id);selectedCount.textContent='المحدد: '+selected.size;});
        if(!s.id)card.append(node('p','معرّف اللقطة غير مسجل؛ لا يمكن تحديدها منفردة، لكنها مشمولة في طباعة الكل.','f99ro107-note'));
        for (const result of resultRows(row)) {
          const original = snapshot(result), section = node('section',null,'f99ro107-result'); card.append(section);
          section.append(node('h3','الترشيح '+rankLabel(original.rank)+' — '+text(original.bank)));
          kv(section,snapshotFields(result));evidence(section,'كل المبالغ الأصلية كما حُفظت (بما فيها الحقول الإضافية)',original.amounts);
          evidence(section,'النتيجة الأصلية — قراءة فقط',original.result);
        }
        evidence(card,'مدخلات العميل المحفوظة',s.inputs);
        if(row.original_snapshot||row.immutable_snapshot||row.snapshot)evidence(card,'دليل اللقطة الأصلي من الخادم — دون تعديل',s.original);
      }
    }
    async function loadAlerts(reset) {
      const serial=++alertSerial,seq=generation;
      let host=panel.querySelector('[data-alert-list]');
      if(reset||!host){panel.replaceChildren();panel.append(node('p','تنبيهات الحالات المتأثرة بتحديث أو إيقاف أو انتهاء النسبة من سجل الخادم. لا تنشئ هذه الشاشة تنبيهات افتراضية ولا تلغي عرضًا مؤكدًا.','f99ro107-note'));const actions=node('div',null,'f99ro107-actions');panel.append(actions);button(actions,'تحديث التنبيهات',()=>loadAlerts(true));host=node('section');host.dataset.alertList='1';host.dataset.offset='0';panel.append(host);}
      const offset=reset?0:Number(host.dataset.offset||0);
      const page=pageResult(await call('alerts',{offset,limit:PAGE}),offset,PAGE);
      if(serial!==alertSerial||seq!==generation)return;
      panel.querySelector('[data-alert-next]')?.remove();
      if(reset)host.replaceChildren();
      if(!page.items.length&&reset)host.append(node('p','لا توجد تنبيهات حالات مسجلة.'));
      for(const a of page.items){const card=node('article',null,'f99ro107-card');host.append(card);
        const kind=a.op??a.kind??a.type??a.reason;const label={update:'تحديث النسبة / الصلاحية',stop:'إيقاف النسبة',expiry:'انتهاء النسبة',expired:'انتهاء النسبة'}[kind]||text(kind);
        card.append(node('h3',label+' — '+text(a.label??a.rate_label??a.bank)));
        kv(card,[['معرّف التنبيه',a.id],['وقت الأثر الموثق',when(a.effective_at??a.at??a.created_at)],['وقت تسجيل التنبيه',when(a.created_at??a.at)],['البنك',a.bank],['سجل النسبة',a.key??a.rate_key],['عدد الحالات المتأثرة',a.affected_count??a.count],['الكود',a.code],['العميل',a.client??a.client_name],['الترتيب المحفوظ',a.rank],['النسبة السابقة',a.old_rate??a.before?.rate],['النسبة الجديدة',a.new_rate??a.after?.rate],['الصلاحية السابقة',when(a.old_expiry??a.before?.expiry)],['الصلاحية الجديدة',when(a.new_expiry??a.after?.expiry)],['نهاية المهلة',when(a.until??a.after?.until)]]);
        if(a.cases||a.snapshots||a.snapshot_ids)evidence(card,'مراجع الحالات / اللقطات المتأثرة',a.cases??a.snapshots??a.snapshot_ids);
        if(a.before||a.after)evidence(card,'بيانات السياسة قبل وبعد الأثر', {before:a.before,after:a.after});
        button(card,'عرض الحسبات المتأثرة بهذا الإشعار',()=>open('snapshots',a.id?{event_id:a.id}:{bank:String(a.bank||'')}));
      }
      host.dataset.offset=String(page.next??0);
      if(page.next!=null){const next=button(panel,'تحميل التنبيهات التالية',()=>loadAlerts(false));next.dataset.alertNext='1';}
      if(reset){bellCount=page.total??(String(page.items.length)+(page.next==null?'':'+'));updateBells();}
      message('تنبيهات مسجلة في المركزية؛ التأكيد السابق للعروض محفوظ.');
    }
    function printRows(list, f) {
      if(!list.length)return message('لا توجد لقطات للطباعة؛ حدد نتائج أو نفّذ بحثًا أولًا.',true);
      fence();printFrame?.remove();const frame=node('iframe');printFrame=frame;frame.className='f99ro107-print-frame';frame.title='برنت الحالات المتأثرة للمالك';frame.setAttribute('aria-hidden','true');d.body.append(frame);
      const fd=frame.contentDocument;fd.open();fd.write(printable(list,f));fd.close();
      const seq=generation,t=token();
      w.setTimeout(()=>{if(seq!==generation||!frame.isConnected)return;try{check(t);frame.contentWindow.addEventListener('afterprint',()=>{frame.remove();if(printFrame===frame)printFrame=null;},{once:true});frame.contentWindow.focus();frame.contentWindow.print();message('تم تجهيز '+list.length+' لقطة في برنت مستقل. اختر الطباعة أو الحفظ PDF من المتصفح.');}catch(e){frame.remove();error(e);}},100);
    }
    function updateBells() {for(const b of entryNodes)if(b.dataset.reviewAlert==='1')b.textContent=bellCount==null?'تنبيهات الحالات المتأثرة':'تنبيهات الحالات المتأثرة ('+bellCount+')';}
    async function refreshBell(force=false) {
      if(bellBusy||(!force&&Date.now()-bellAt<45000)||!owner()||!d.getElementById('ownerHub')?.classList.contains('active'))return;
      bellBusy=true;bellAt=Date.now();const t=token();
      try{const page=pageResult(await call('alerts',{offset:0,limit:PAGE}),0,PAGE);check(t);bellCount=page.total??(String(page.items.length)+(page.next==null?'':'+'));updateBells();}
      catch(_){if(owner()&&token()===t)for(const b of entryNodes)if(b.dataset.reviewAlert==='1')b.textContent='تنبيهات الحالات — تعذر التحقق';}
      finally{bellBusy=false;}
    }
    function addEntry(host,id,label,which,cls) {
      if(!host||host.querySelector('[data-review107-entry="'+id+'"]'))return;
      const b=button(host,label,()=>open(which),cls||'');b.dataset.review107Entry=id;entryNodes.add(b);
      if(which==='alerts')b.dataset.reviewAlert='1';
    }
    function register() {
      if(!owner())return;
      const desktop=w.F99OwnerDesktop;
      if(desktop?.registerPortal&&registeredDesktop!==desktop){
        desktop.registerPortal({id:'review-rates107',cat:'banks',label:'مراجعة النسب ومهلها',sub:'لكل سجل: مهلة مستقلة، إيقاف، تأكيد وتحديث صريح',open:()=>open('rates')});
        desktop.registerPortal({id:'review-snapshots107',cat:'docs',label:'الحسبات خلال فترة مراجعة النسب',sub:'لقطات أصلية: الكود والاسم والجوال والتاريخ والجهة والترتيب',open:()=>open('snapshots')});
        registeredDesktop=desktop;
      }
      const groups=w.F99V60Test?.groups;
      if(Array.isArray(groups))for(const [groupId,label,fn]of[['settings','مراجعة النسب ومهل كل سجل','F99OwnerReviewRates107'],['clients','الحسبات خلال فترة مراجعة النسب','F99OwnerReviewSnapshots107']]){
        const g=groups.find(x=>x.id===groupId);if(g&&Array.isArray(g.items)&&!g.items.some(x=>x[1]===fn))g.items.push([label,fn,[]]);
      }
      addEntry(d.querySelector('#f99od13-desktop .f99od13-head')||d.querySelector('#ownerHub .owner-hero'),'alerts107','تنبيهات الحالات المتأثرة','alerts');
      if(!desktop?.registerPortal){const grid=d.querySelector('#ownerHub .owner-grid');addEntry(grid,'rates107','مراجعة النسب ومهلها','rates','owner-tile');addEntry(grid,'snapshots107','الحسبات خلال فترة مراجعة النسب','snapshots','owner-tile');}
      // Narrow mounts only inside original owner rate and print admins; no private handler cloning.
      addEntry(d.querySelector('#adminPanel .admin-header')||d.querySelector('#adminPanel'),'rate-admin107','مراجعة ومهلة هذا الكتالوج','rates');
      addEntry(d.querySelector('#f99m-admin .f99m-head'),'mortgage-admin107','مراجعة النسب والمُهل','rates');
      addEntry(d.querySelector('#f99c-owner .f99c-shell > header'),'compare-admin107','مراجعة النسب والمُهل','rates');
      addEntry(d.querySelector('#f76-modal .f76-header'),'print-admin107','الحالات المتأثرة — بحث وبرنت','snapshots');
      for(const n of entryNodes)if(!n.isConnected)entryNodes.delete(n);
      updateBells();
    }
    function tick(){
      if(!owner()||(mountedToken&&mountedToken!==token())||(preparedToken&&preparedToken!==token())){if(layer||entryNodes.size||prepared)resetSession();return;}
      if(!d.hidden)register();
    }
    function boot(){
      if(started)return;started=true;register();
      const hub=d.getElementById('ownerHub');
      if(hub&&typeof w.MutationObserver==='function')new w.MutationObserver(tick).observe(hub,{attributes:true,attributeFilter:['class','aria-hidden']});
      // Event-driven DOM/auth checks only. No timer and no periodic network/notification polling.
      d.addEventListener('click',()=>w.requestAnimationFrame(tick),true);
    }
    w.F99OwnerReviewRates107=()=>open('rates');w.F99OwnerReviewSnapshots107=()=>open('snapshots');w.F99OwnerReviewAlerts107=()=>open('alerts');
    w.addEventListener('f99owner:mounted',()=>{register();void refreshBell(true);});w.addEventListener('f99owner:destroyed',resetSession);
    w.addEventListener('pagehide',resetSession);d.addEventListener('visibilitychange',tick);
    if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
    Object.assign(api,{open,close,isOwner:owner,refresh:tick});
  }
  const api={version:'107.1.0',install,normalize,saudiISO,saudiDay,saudiInput,when,ratePayload,pageResult,snapshot,resultRows,snapshotFields,printable,collectPages};
  return api;
});
