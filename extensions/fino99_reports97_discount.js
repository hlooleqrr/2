/* FINO99 scope 2 / r97: read-only discount evidence reports. No direct network,
 * payment integration, storage, auth surrogate, or mutations. Load after original owner runtime. */
(function (root, factory) {
  'use strict';
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root && root.document && !root.F99DiscountReports97) core.install(root);
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const RPC = 'f99r97_owner_discount_report', PAGE = 50, EXPORT_PAGE = 200, MAX_EXPORT = 50000;
  const UNKNOWN = 'غير متاح';
  const WARNING = 'عدم اكتمال مزامنة المدفوعات وحالات الإلغاء والاسترداد. تسجيل الكوبون أو السعر المخفّض لا يثبت بيعًا مدفوعًا أو استحقاق عمولة.';
  const STATUS = Object.freeze({completed: 'مكتمل موثّق', cancelled: 'ملغى', refunded: 'مسترد', incomplete: 'غير مكتمل', unverified: 'غير متحقق'});
  const SOURCE = Object.freeze({order_events: 'سجلات طلبات وأحداث', owner_verified_ledger: 'دفتر تحقق المالك', coupon_registry_only: 'تسجيل كوبونات فقط', mixed_confirmation_ledgers: 'دفاتر تأكيد محلية', unknown: 'مصدر غير محدد'});
  const EVIDENCE = Object.freeze({owner_verified_record: 'تحقق يدوي للمالك؛ ليس مزامنة دفع', owner_verified_ledger: 'دفتر تحقق المالك', legacy_confirmation: 'تأكيد قديم؛ تفاصيل الدفع غير متاحة', confirmed_coupon_order: 'سجل تأكيد كوبون؛ ليس حالة دفع متزامنة', order_event: 'حدث طلب موثّق', coupon_registry: 'تسجيل كوبون فقط', unknown: 'الدليل غير متاح'});
  const SUMMARY_KEYS = ['uses', 'completed', 'eligible', 'gross', 'discount', 'paid'];
  const SUMMARY_LABEL = {uses: 'سجلات الاستخدام/التأكيد', completed: 'الطلبات المكتملة الموثّقة', eligible: 'الحالات المؤهلة الموثّقة', gross: 'القيمة قبل الخصم', discount: 'الخصم المسجّل', paid: 'المبلغ المدفوع الموثّق'};
  const OWNER_COLUMNS = [['code', 'كود الخصم (ليس كود دخول)'], ['report_ref', 'مرجع التقرير المنقّح'], ['order_no', 'مرجع الطلب'], ['package_name', 'الباقة'], ['customer_name', 'اسم العميل'], ['package_code', 'كود الباقة'], ['marketer', 'المسوّق'], ['before', 'قبل الخصم'], ['discount', 'الخصم'], ['percent', 'نسبة الخصم'], ['paid', 'المدفوع'], ['at', 'تاريخ التأكيد (ليس وقت الاستخدام)'], ['status', 'الحالة'], ['eligible', 'أهلية موثّقة'], ['evidence', 'الدليل'], ['quoted', 'عرض نظري محفوظ — ليس دفعًا'], ['duplicate', 'تكرار محتمل']];
  // Only these typed fields can reach the marketer DOM or shared document. Not a marketer login.
  const MARKETER_COLUMNS = OWNER_COLUMNS.filter(([k]) => ['code', 'report_ref', 'package_name', 'before', 'discount', 'percent', 'paid', 'at', 'status', 'eligible', 'duplicate'].includes(k));
  const clean = v => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '') : null;
  const escape = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const numeric = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
  const count = v => Number.isSafeInteger(v) && v >= 0 ? v : null;
  const flag = v => typeof v === 'boolean' ? v : null;
  function dateOnly(v) {
    if (v == null || v === '') return null;
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw Error('INVALID_DATE');
    const dt = new Date(v + 'T00:00:00Z');
    if (!Number.isFinite(+dt) || dt.toISOString().slice(0, 10) !== v || v < '1900-01-01' || v > '9999-12-31') throw Error('INVALID_DATE');
    return v;
  }
  function codeOnly(v) {
    const c = String(v == null ? '' : v).trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(c)) throw Error('EXACT_CODE_REQUIRED');
    return c;
  }
  function query(input, general, offset = 0, limit = PAGE) {
    if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > EXPORT_PAGE) throw Error('INVALID_PAGE');
    const from = dateOnly(input?.from), to = dateOnly(input?.to);
    if (from && to && from > to) throw Error('INVALID_RANGE');
    return {p_code: general === true ? null : codeOnly(input?.code), p_from: from, p_to: to, p_offset: offset, p_limit: limit};
  }
  function dayAt(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) || !/(Z|[+-]\d{2}:\d{2})$/.test(v) || !Number.isFinite(Date.parse(v))) return null;
    return new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(v));
  }
  function coverage(v) {
    const c = v && typeof v === 'object' ? v : {};
    const safeDate = x => { try { return dateOnly(x); } catch (_) { return null; } };
    return {orders: c.orders === true, complete: c.complete === true,
      source: Object.hasOwn(SOURCE, c.source) ? c.source : 'unknown',
      from: safeDate(c.from), to: safeDate(c.to), as_of: dayAt(c.as_of) ? c.as_of : null,
      timezone: 'Asia/Riyadh', range_basis: ['order_at', 'ledger_at', 'confirmation_at'].includes(c.range_basis) ? c.range_basis : 'unknown',
      snapshot: typeof c.snapshot === 'string' && /^[A-Za-z0-9_.:-]{1,160}$/.test(c.snapshot) ? c.snapshot : null,
      source_records: count(c.source_records), c10_records: count(c.c10_records), v56_records: count(c.v56_records), potential_duplicate_records: count(c.potential_duplicate_records),
      completion_verified: c.completion_verified === true, eligibility_verified: c.eligibility_verified === true,
      amounts_verified: c.amounts_verified === true, provider_payment_verified: c.provider_payment_verified === true,
      package_names: c.package_names === 'current_catalog_not_historical' ? c.package_names : null};
  }
  function row(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('INVALID_ROW');
    const r = {};
    for (const k of ['code', 'order_no', 'package_name', 'customer_name', 'package_code', 'marketer']) r[k] = clean(v[k]);
    for (const k of ['before', 'discount', 'percent', 'paid']) r[k] = numeric(v[k]);
    if (r.percent > 100) r.percent = null;
    r.at = dayAt(v.at) ? v.at : null;
    r.status = Object.hasOwn(STATUS, v.status) ? v.status : 'unverified';
    r.duplicate = flag(v.duplicate);
    // Never infer eligibility from a coupon, quote, paid amount or an unknown status.
    r.eligible = r.status === 'completed' && r.duplicate !== true ? flag(v.eligible) : (v.eligible === false ? false : null);
    r.evidence = typeof v.evidence === 'string' ? clean(v.evidence) : null;
    r.quoted = typeof v.quoted === 'string' ? clean(v.quoted) : null;
    r._identity = typeof v._identity === 'string' ? v._identity : null;
    if (v.evidence && typeof v.evidence === 'object' && !Array.isArray(v.evidence)) {
      const e = v.evidence;
      r._identity = JSON.stringify([e.source, r.order_no, r.code, clean(e.product_key)]);
      r.evidence = (e.source === 'service_role_coupon_confirmation' ? 'سجل تأكيد كوبون بصلاحية الخدمة (V56)؛ ليس مزامنة دفع' : EVIDENCE[e.source] || EVIDENCE.unknown) +
        (e.payment_owner_attested === true ? '؛ إقرار المالك بمراجعة الدفع' : '') +
        (e.provider_payment_verified === false || e.provider_signature_verified === false ? '؛ لا إثبات مزامنة دفع من المنصة' : '') +
        (e.completion_verified === false ? '؛ اكتمال الطلب غير مثبت' : '') +
        (e.refund_coverage === false ? '؛ الاسترداد غير مغطى' : '') +
        (e.amount_basis === 'unavailable_quote_only' ? '؛ مبالغ السعر النظري ليست مبالغ مدفوعة' : '') +
        (e.package_name_basis === 'current_catalog_not_historical' ? '؛ اسم الباقة من دليل المتجر الحالي وليس وقت الطلب' : '');
      if (e.quoted?.currency === 'SAR' && e.quoted?.is_payment === false) {
        const q = e.quoted;
        r.quoted = 'عرض نظري بالريال — ليس دفعًا: قبل ' + display({before: numeric(q.before)}, 'before') + '؛ خصم ' + display({discount: numeric(q.discount)}, 'discount') + '؛ بعد ' + display({paid: numeric(q.after)}, 'paid');
      }
    }
    r.row_id = typeof v.row_id === 'string' && /^[A-Za-z0-9_.:-]{1,180}$/.test(v.row_id) ? v.row_id : null;
    r.report_ref = typeof (v.report_ref || v.row_id) === 'string' && /^R97-[A-F0-9]{12,64}$/.test(v.report_ref || v.row_id) ? (v.report_ref || v.row_id) : null;
    return r;
  }
  function validate(payload, q) {
    if (!payload || payload.ok !== true || !Array.isArray(payload.rows) || count(payload.total_rows) === null || !payload.summary || typeof payload.summary !== 'object') throw Error('INVALID_RESPONSE');
    if (payload.rows.length > q.p_limit || q.p_offset > payload.total_rows || q.p_offset + payload.rows.length > payload.total_rows || (q.p_offset < payload.total_rows && !payload.rows.length)) throw Error('INCOMPLETE_PAGE');
    const c = coverage(payload.coverage), rows = payload.rows.map(row), summary = {};
    for (const k of SUMMARY_KEYS) summary[k] = (['uses', 'completed', 'eligible'].includes(k) ? count : numeric)(payload.summary[k]);
    if (!c.orders) {
      if (!c.completion_verified) summary.completed = null;
      if (!c.eligibility_verified) summary.eligible = null;
      if (!c.amounts_verified) { summary.gross = null; summary.discount = null; }
      if (!c.provider_payment_verified) summary.paid = null;
    }
    for (const r of rows) {
      if (q.p_code !== null && r.code !== q.p_code) throw Error('EXACT_CODE_MISMATCH');
      if (q.p_from || q.p_to) {
        const day = dayAt(r.at);
        if (!day || (q.p_from && day < q.p_from) || (q.p_to && day > q.p_to)) throw Error('DATE_RANGE_MISMATCH');
      }
    }
    return {rows, total_rows: payload.total_rows, summary, coverage: c, marketer: null};
  }
  function redactedRow(r) {
    const out = {};
    for (const [k] of MARKETER_COLUMNS) out[k] = r[k];
    out.code = typeof r.code === 'string' && /^[A-Z0-9_-]{3,40}$/.test(r.code) ? r.code : null;
    out.report_ref = typeof r.report_ref === 'string' && /^R97-[A-F0-9]{12,64}$/.test(r.report_ref) ? r.report_ref : null;
    return out;
  }
  function view(data, mode) {
    return {rows: data.rows.map(r => mode === 'marketer' ? redactedRow(r) : row(r)), total_rows: data.total_rows,
      summary: Object.fromEntries(SUMMARY_KEYS.map(k => [k, data.summary[k]])), coverage: coverage(data.coverage)};
  }
  function stability(data) {
    const c = data.coverage;
    return JSON.stringify([data.total_rows, data.summary, c]);
  }
  function recordKey(r) { return r.row_id ? 'id:' + r.row_id : r._identity ? 'private:' + r._identity : 'row:' + JSON.stringify(r); }
  // Sequential, cancelable, all-or-nothing. Partial server pages advance by actual length.
  async function collectAll(fetchPage, base, requireCurrent = () => {}, onProgress = () => {}) {
    const keys = new Set(); let all = [], first = null, sig = null, offset = 0;
    do {
      requireCurrent();
      const q = {...base, p_offset: offset, p_limit: EXPORT_PAGE};
      const data = validate(await fetchPage(q), q); requireCurrent();
      if (!first) { first = data; sig = stability(data); if (data.total_rows > MAX_EXPORT) throw Error('EXPORT_TOO_LARGE'); }
      if (stability(data) !== sig) throw Error('REPORT_CHANGED');
      for (const r of data.rows) { const key = recordKey(r); if (keys.has(key)) throw Error('REPEATED_RECORD'); keys.add(key); all.push(r); }
      offset += data.rows.length; onProgress(offset, first.total_rows);
    } while (offset < first.total_rows);
    if (all.length !== first.total_rows) throw Error('INCOMPLETE_EXPORT');
    if (!first.coverage.snapshot) {
      // No immutable backend snapshot: require a second full identical pass, never silently mix pages.
      let verified = 0;
      do {
        requireCurrent(); const q = {...base, p_offset: verified, p_limit: EXPORT_PAGE};
        const data = validate(await fetchPage(q), q); requireCurrent();
        if (stability(data) !== sig || JSON.stringify(data.rows) !== JSON.stringify(all.slice(verified, verified + data.rows.length))) throw Error('REPORT_CHANGED');
        verified += data.rows.length; onProgress(verified, first.total_rows, true);
      } while (verified < first.total_rows);
      if (verified !== all.length) throw Error('INCOMPLETE_EXPORT');
    }
    requireCurrent(); return {...first, rows: all};
  }
  function display(r, key) {
    const v = r[key];
    if (v == null) return UNKNOWN;
    if (key === 'status') return STATUS[v] || STATUS.unverified;
    if (key === 'evidence') return EVIDENCE[v] || String(v);
    if (key === 'duplicate') return v === true ? 'تكرار محتمل — لم يُدمج' : 'لا تصادم في السجلات المحددة';
    if (key === 'eligible') return v === true ? 'نعم' : 'لا';
    if (key === 'at') return new Intl.DateTimeFormat('ar-SA-u-ca-gregory', {timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short'}).format(new Date(v));
    if (typeof v === 'number') return v.toLocaleString('ar-SA', {maximumFractionDigits: 2}) + (key === 'percent' ? '٪' : '');
    return String(v);
  }
  function coverageText(c) {
    const basis = c.range_basis === 'order_at' ? 'تاريخ الطلب الموثّق' : c.range_basis === 'unknown' ? 'أساس التاريخ غير متاح' : 'تاريخ التأكيد/التسجيل، وليس بالضرورة وقت استخدام الخصم';
    const counts = ' • سجلات المصدر: ' + (c.source_records ?? UNKNOWN) + '؛ تحقق المالك: ' + (c.c10_records ?? UNKNOWN) + '؛ تأكيد الخصم للطلبات: ' + (c.v56_records ?? UNKNOWN) + '؛ سجلات يحتمل تكرارها: ' + (c.potential_duplicate_records ?? UNKNOWN) + ' (لا تُدمج بالتخمين).';
    const sourceTitle = c.c10_records > 0 && c.v56_records > 0 ? 'سجلا تأكيد الخصم' : c.v56_records > 0 ? 'سجل تأكيد الخصم للطلبات' : c.c10_records > 0 ? 'سجل تحقق المالك' : c.source_records === 0 ? 'لا توجد تأكيدات مسجلة للفترة المحددة' : SOURCE[c.source];
    return sourceTitle + ' • ' + (c.orders ? 'سجلات طلبات متاحة في المصدر المحدد فقط' : 'تغطية الطلبات الفعلية غير مثبتة') + ' • ' + (c.complete ? 'تغطية المصدر المحدد مكتملة وفق إفادة المصدر' : 'التغطية جزئية أو غير مثبتة') + ' • ' + basis + ' • توقيت الرياض.' + counts + (c.package_names ? ' أسماء الباقات من الدليل الحالي، وليست إثبات الاسم التاريخي وقت الطلب.' : '');
  }
  function safeReport(data, mode, q) {
    const safe = view(data, mode), columns = mode === 'marketer' ? MARKETER_COLUMNS : OWNER_COLUMNS;
    const title = mode === 'marketer' ? 'تقرير المسوّق — نسخة منقّحة يصدرها المالك' : 'تقرير الخصومات — المالك';
    const range = 'الفترة المطلوبة: ' + (q.p_from || 'بداية غير محددة') + ' إلى ' + (q.p_to || 'نهاية غير محددة') + '؛ يوم النهاية شامل بتوقيت الرياض.';
    const scope = mode === 'owner' ? (q.p_code ? 'مطابقة كود كامل: ' + q.p_code : 'تقرير عام بطلب صريح') : 'نسخة منقّحة لنتيجة البحث المعتمدة؛ ' + (q.p_code ? 'كوبون الخصم: ' + codeOnly(q.p_code) + ' (ليس كود دخول)؛ ' : '') + 'جميع الباقات المطابقة، دون بيانات العملاء أو أكواد الدخول والباقات.';
    const notes = [WARNING, coverageText(safe.coverage), range, scope, 'المعروض: جميع السجلات المطابقة (' + safe.rows.length + ' من ' + safe.total_rows + ').', 'العمولات: غير متاحة؛ لا تُستنتج من الخصم أو السداد.', safe.coverage.snapshot ? 'قراءة مرجعية ثابتة من المصدر.' : 'تمت مطابقة قراءتين كاملتين؛ لا يوفر المصدر لقطة ثابتة، وقد تتغير السجلات لاحقًا.'];
    const sum = SUMMARY_KEYS.map(k => '<tr><th>' + escape(SUMMARY_LABEL[k]) + '</th><td><bdi>' + escape(display({[k]: safe.summary[k]}, k)) + '</bdi></td></tr>').join('');
    const head = columns.map(([, label]) => '<th scope="col">' + escape(label) + '</th>').join('');
    const body = safe.rows.map(r => '<tr>' + columns.map(([k]) => '<td><bdi>' + escape(display(r, k)) + '</bdi></td>').join('') + '</tr>').join('');
    return '<section dir="rtl" lang="ar"><h1>' + escape(title) + '</h1>' + notes.map(n => '<p>' + escape(n) + '</p>').join('') + '<table><tbody>' + sum + '</tbody></table><table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></section>';
  }
  function install(w) {
    const d = w.document; let panel = null, tile = null, registered = null, hookObserver = null, scheduled = false;
    function token() {
      try { const rt = w.F99S12Runtime;
        return activeAccess?.record?.owner === true && activeAccess.record.central === true &&
          w.F99V60Test?.owner?.() === true && rt?.owner?.() === true &&
          typeof finoCentralAdminToken === 'string' && !!finoCentralAdminToken && rt.ownerToken() === finoCentralAdminToken ? finoCentralAdminToken : '';
      } catch (_) { return ''; }
    }
    function identity() {
      try { const t = token(); if (!t) return ''; const rt = w.F99S12Runtime, e = rt.snapshot?.()?.entry;
        return JSON.stringify([t, rt.device(), e?.entryToken || '', e?.deviceId || '', e?.generation ?? null]);
      } catch (_) { return ''; }
    }
    const node = (tag, text, cls) => { const n = d.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
    function live(m) { return panel === m && m.root.isConnected && !!token() && m.identity === identity() && m.page === d.querySelector('.page.active'); }
    function requireLive(m) { if (!live(m)) { if (panel === m) close(false); throw Error('SESSION_CHANGED'); } }
    function close(restore = true) {
      const m = panel; panel = null; if (!m) return;
      m.cancel++; w.clearInterval(m.timer); m.observer?.disconnect(); m.data = null; m.query = null; m.history = []; m.root.replaceChildren(); m.root.remove();
      d.removeEventListener('keydown', m.key); if (restore && m.identity === identity() && m.focus?.isConnected) m.focus.focus();
    }
    function message(m, text, bad = false) { if (live(m)) { m.notice.textContent = text; m.notice.dataset.error = String(bad); } }
    const ERRORS = {EXACT_CODE_REQUIRED: 'أدخل كود خصم كاملًا من 3 إلى 40 حرفًا؛ لا بحث جزئي.', INVALID_DATE: 'أدخل تاريخًا ميلاديًا صحيحًا YYYY-MM-DD.', INVALID_RANGE: 'تاريخ البداية يجب ألا يتجاوز النهاية.', EXPORT_TOO_LARGE: 'يتجاوز التقرير 50,000 سجل؛ ضيّق الفترة ثم أعد المحاولة. لم يُصدر تقرير جزئي.', REPORT_CHANGED: 'تغيّرت السجلات أثناء القراءة؛ أعد البحث قبل التصدير. لم يُصدر تقرير جزئي.', REPEATED_RECORD: 'تكرر سجل أثناء تجميع الصفحات؛ يلزم تدقيق المصدر. لم يُصدر تقرير جزئي.', PRINT_UNAVAILABLE: 'أداة الطباعة وPDF المشتركة غير متاحة.', SESSION_CHANGED: 'انتهت صلاحية الجلسة.', EXACT_CODE_MISMATCH: 'رفضت الواجهة بيانات خارج الكود المطلوب.', DATE_RANGE_MISMATCH: 'رفضت الواجهة سجلًا خارج الفترة أو دون تاريخ مثبت.', FILTER_CHANGED: 'تغيّرت عوامل البحث؛ أعد عرض التقرير أولًا.'};
    function pending(m, v) { m.busy = v; m.root.setAttribute('aria-busy', String(v)); m.root.querySelectorAll('button:not([data-close]),input,select').forEach(n => { n.disabled = v; }); }
    function button(m, host, label, fn) {
      const b = node('button', label); b.type = 'button'; b.addEventListener('click', () => {
        if (!live(m)) return close(false); if (m.busy && !b.hasAttribute('data-close')) return;
        Promise.resolve().then(fn).catch(e => message(m, ERRORS[e.message] || 'تعذر إتمام القراءة أو التصدير؛ لم يُعتمد تقرير جزئي.', true));
      }); host.append(b); return b;
    }
    function field(host, label, type) { const l = node('label'), i = node('input'); i.type = type; l.append(node('span', label), i); host.append(l); return i; }
    async function fetchPage(m, q) {
      requireLive(m); if (typeof w.finoCentralAdminCall !== 'function') throw Error('TRANSPORT');
      const result = await w.finoCentralAdminCall(RPC, q); requireLive(m);
      if (result?.ok !== true || result.data?.ok !== true) {
        if (result?.httpStatus === 401 || result?.httpStatus === 403 || /AUTH|TOKEN|SESSION|ROOT|ADMIN/.test(String(result?.data?.reason || result?.reason || ''))) { close(false); throw Error('SESSION_CHANGED'); }
        throw Error('RPC_FAILED');
      }
      return result.data;
    }
    function inputState(m) { return {code: m.code?.value || '', from: m.from?.value || '', to: m.to?.value || ''}; }
    function resetResults(m) { m.data = null; m.query = null; m.history = []; m.results.replaceChildren(); m.exports.hidden = true; }
    function render(m) {
      requireLive(m); m.results.replaceChildren(); m.exports.hidden = !m.data;
      if (!m.data) { m.results.append(node('p', m.mode === 'marketer' ? 'ابحث أولًا من واجهة المالك ثم اختر النسخة المنقّحة. لا صلاحية دخول للمسوّق ولا بيانات عملاء هنا.' : 'لا تُسرد بيانات تلقائيًا. أدخل الكود ثم ابحث، أو اطلب التقرير العام صراحةً.')); return; }
      const safe = view(m.data, m.mode), cols = m.mode === 'marketer' ? MARKETER_COLUMNS : OWNER_COLUMNS;
      m.results.append(node('p', coverageText(safe.coverage), 'f97d-notice'));
      const range = node('p', 'الفترة: ' + (m.query.p_from || 'غير محددة') + ' — ' + (m.query.p_to || 'غير محددة') + '، يوم النهاية شامل بتوقيت الرياض.'); m.results.append(range);
      const stats = node('dl', null, 'f97d-stats');
      for (const k of SUMMARY_KEYS) { const box = node('div'); box.append(node('dt', SUMMARY_LABEL[k]), node('dd', display({[k]: safe.summary[k]}, k))); stats.append(box); }
      m.results.append(stats, node('p', 'العمولات: غير متاحة؛ لا تُستنتج من وجود الخصم.'));
      if (m.query.p_code) m.results.append(node('p', (m.mode === 'marketer' ? 'كوبون الخصم (ليس كود دخول): ' : 'مطابقة كاملة: ') + m.query.p_code));
      const wrap = node('div', null, 'f97d-table-wrap'), table = node('table'), caption = node('caption', 'سجلات عبر جميع الباقات — تاريخ السجل قد يكون تاريخ التأكيد لا وقت الشراء'); table.append(caption);
      const head = node('thead'), tr = node('tr'); for (const [, text] of cols) { const th = node('th', text); th.scope = 'col'; tr.append(th); } head.append(tr); table.append(head);
      const tbody = node('tbody'); for (const r of safe.rows) { const tr = node('tr'); for (const [k] of cols) { const td = node('td'), bdi = node('bdi', display(r, k)); td.append(bdi); tr.append(td); } tbody.append(tr); } table.append(tbody); wrap.append(table); m.results.append(wrap);
      if (!safe.rows.length) m.results.append(node('p', 'لا توجد سجلات مطابقة في المصدر والفترة المحددين؛ هذا ليس إثباتًا لعدم وجود مبيعات خارج التغطية.'));
      const nav = node('div', null, 'f97d-actions'); m.results.append(nav);
      m.results.append(node('p', 'المعروض ' + (safe.rows.length ? m.query.p_offset + 1 : 0) + ' — ' + (m.query.p_offset + safe.rows.length) + ' من ' + safe.total_rows + ' سجل مطابق. الطباعة وPDF يجمعان كل الصفحات بعد التحقق.'));
      const prev = button(m, nav, 'السابق', () => load(m, {...m.query, p_offset: m.history.at(-1)}, 'prev')); prev.disabled = !m.history.length;
      const next = button(m, nav, 'التالي', () => load(m, {...m.query, p_offset: m.query.p_offset + m.data.rows.length}, 'next')); next.disabled = m.query.p_offset + m.data.rows.length >= safe.total_rows;
    }
    async function load(m, q, direction) {
      requireLive(m); const op = ++m.cancel; pending(m, true); m.exports.hidden = true;
      try {
        const data = validate(await fetchPage(m, q), q); requireLive(m); if (op !== m.cancel) return;
        if (direction && stability(data) !== stability(m.data)) throw Error('REPORT_CHANGED');
        if (direction === 'next') m.history.push(m.query.p_offset); else if (direction === 'prev') m.history.pop(); else m.history = [];
        m.query = q; m.data = data; m.dirty = false; render(m); message(m, 'قراءة المصدر فقط؛ لم يتغير دفع أو كوبون أو حق باقة.');
      } catch (e) { if (live(m)) { resetResults(m); render(m); message(m, ERRORS[e.message] || 'تعذر قراءة تقرير موثوق. لا بيانات أو أرقام معتمدة.', true); } }
      finally { if (live(m)) { pending(m, false); render(m); } }
    }
    async function exportReport(m, pdf) {
      requireLive(m); if (!m.data || !m.query) throw Error('NO_REPORT'); if (m.dirty) throw Error('FILTER_CHANGED');
      if (typeof w.F99Reports97?.print !== 'function') throw Error('PRINT_UNAVAILABLE');
      const base = {...m.query, p_offset: 0}, mode = m.mode, op = ++m.cancel; pending(m, true);
      const current = () => { requireLive(m); if (m.cancel !== op || m.mode !== mode || m.dirty) throw Error('FILTER_CHANGED'); };
      try {
        const all = await collectAll(q => fetchPage(m, q), base, current, (n, total, verify) => message(m, (verify ? 'مطابقة القراءة: ' : 'تجميع كل الصفحات: ') + n + ' / ' + total));
        current(); const html = safeReport(all, mode, base);
        await w.F99Reports97.print(mode === 'marketer' ? 'تقرير المسوّق المنقّح' : 'تقرير الخصومات للمالك', html, {pdf: pdf === true});
        current(); message(m, pdf ? 'اكتمل طلب تصدير PDF محلي لجميع السجلات المطابقة.' : 'أُرسل التقرير الكامل إلى أداة الطباعة.');
      } finally { if (live(m)) { pending(m, false); render(m); } }
    }
    function modeForm(m) {
      m.controls.replaceChildren(); m.code = m.from = m.to = null;
      if (m.mode === 'marketer') { m.controls.append(node('p', 'نسخة منقّحة يصدرها المالك فقط؛ كوبون الخصم ومرجع التقرير غير الشخصي مسموحان. لا أكواد دخول أو باقات ولا مراجع طلبات خام ولا بيانات عملاء في العرض أو الملف.')); return; }
      const form = node('form', null, 'f97d-fields');
      m.code = field(form, 'كود الخصم الكامل', 'text'); m.code.maxLength = 40; m.code.autocomplete = 'off'; m.code.dir = 'ltr'; m.code.value = m.query?.p_code || '';
      m.from = field(form, 'من — تاريخ التأكيد بتوقيت الرياض', 'date'); m.from.value = m.query?.p_from || '';
      m.to = field(form, 'إلى — شامل بتوقيت الرياض', 'date'); m.to.value = m.query?.p_to || '';
      form.addEventListener('submit', e => { e.preventDefault(); if (live(m) && !m.busy) { try { const q = query(inputState(m), false); load(m, q); } catch (x) { message(m, ERRORS[x.message], true); } } });
      form.addEventListener('input', () => { m.dirty = true; m.exports.hidden = true; });
      const actions = node('div', null, 'f97d-actions'); form.append(actions);
      button(m, actions, 'بحث بالكود الكامل', () => load(m, query(inputState(m), false)));
      button(m, actions, 'سجل أكواد الخصم', () => load(m, query(inputState(m), true)));
      m.controls.append(form);
    }
    function styles() {
      if (d.getElementById('f97d-style')) return; const s = node('style'); s.id = 'f97d-style';
      s.textContent = '#f97d-root{position:fixed;inset:0;z-index:2147482000;background:#f2f5fa;color:#102c49;overflow:auto;font:14px/1.7 Tahoma,Arial,sans-serif;padding:16px;box-sizing:border-box}#f97d-root *{box-sizing:border-box}#f97d-root .f97d-sheet{max-width:1300px;margin:auto;background:white;padding:20px;border:1px solid #d7e1ec;border-radius:16px}#f97d-root h1{font-size:23px}#f97d-root button,#f97d-root input,#f97d-root select{min-height:44px;border:1px solid #b9cadb;border-radius:10px;background:#fff;color:#102c49;font:inherit;padding:8px 12px}#f97d-root button{cursor:pointer}#f97d-root button:disabled{opacity:.5;cursor:default}#f97d-root :focus-visible{outline:3px solid #c9962d;outline-offset:2px}#f97d-root .f97d-fields{display:flex;gap:12px;flex-wrap:wrap}#f97d-root label{display:grid;gap:4px;flex:1;min-width:150px}#f97d-root .f97d-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#f97d-root .f97d-notice{padding:12px;border:1px solid #c9962d;background:#fff8e9;border-radius:10px}#f97d-root .f97d-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}#f97d-root .f97d-stats>div{background:#f2f5fa;border:1px solid #d7e1ec;border-radius:10px;padding:10px}#f97d-root dd{margin:0;font-weight:bold;font-size:20px}#f97d-root .f97d-table-wrap{overflow:auto}#f97d-root table{border-collapse:collapse;min-width:750px;width:100%;font-size:12px}#f97d-root th,#f97d-root td{border:1px solid #d7e1ec;padding:8px;text-align:right;overflow-wrap:anywhere;max-width:240px}#f97d-root th{background:#102c49;color:#fff}#f97d-root [data-error=true]{color:#9c2020}#f97d-root [hidden]{display:none!important}@media(max-width:600px){#f97d-root{padding:6px}#f97d-root .f97d-sheet{padding:12px}#f97d-root h1{font-size:19px}}'; d.head.append(s);
    }
    function open() {
      if (!token()) return false; close(false); styles();
      const root = node('div'); root.id = 'f97d-root'; root.dir = 'rtl'; root.lang = 'ar'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'f97d-title');
      const m = {root, identity: identity(), page: d.querySelector('.page.active'), focus: d.activeElement, mode: 'owner', data: null, query: null, history: [], busy: false, cancel: 0, dirty: false}; panel = m;
      const sheet = node('section', null, 'f97d-sheet'); root.append(sheet); const h = node('h1', 'تقارير أكواد الخصم'); h.id = 'f97d-title'; sheet.append(h);
      const actions = node('div', null, 'f97d-actions'); sheet.append(actions); button(m, actions, 'إغلاق', () => close()).setAttribute('data-close', '');
      if (w.F99G98Center) button(m, actions, 'أكواد الخصم والعمولات — المبيعات المستوردة', () => { requireLive(m); close(false); w.F99G98Center.open('coupons'); });
      for (const [mode, label] of [['owner', 'عرض المالك'], ['marketer', 'نسخة المسوّق المنقّحة']]) button(m, actions, label, () => {
        requireLive(m); if (m.mode === mode) return; m.mode = mode; if (m.dirty) { resetResults(m); m.dirty = false; } modeForm(m); render(m);
      });
      sheet.append(node('p', WARNING, 'f97d-notice')); m.notice = node('p'); m.notice.setAttribute('role', 'status'); m.notice.setAttribute('aria-live', 'polite'); sheet.append(m.notice);
      m.controls = node('section'); m.results = node('section'); m.exports = node('div', null, 'f97d-actions'); m.exports.hidden = true;
      sheet.append(m.controls, m.results, m.exports); button(m, m.exports, 'طباعة التقرير', () => exportReport(m, false)); button(m, m.exports, 'تصدير PDF', () => exportReport(m, true));
      d.body.append(root); modeForm(m); render(m);
      m.key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab' && live(m)) {
        const list = [...m.root.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')].filter(x => x.getClientRects().length); const first = list[0], last = list.at(-1);
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first?.focus(); }
      } };
      d.addEventListener('keydown', m.key); m.timer = w.setInterval(() => { if (!live(m)) close(false); }, 500);
      m.observer = new w.MutationObserver(() => { if (!live(m)) close(false); }); if (m.page) m.observer.observe(m.page, {attributes: true, attributeFilter: ['class']});
      root.querySelector('button')?.focus(); return true;
    }
    function refreshHook() {
      const owner = !!token(), hub = d.querySelector('#ownerHub.active');
      if (!owner || !hub) { tile?.remove(); tile = null; if (panel && !live(panel)) close(false); return; }
      const desktop = w.F99OwnerDesktop;
      if (desktop?.registerPortal && registered !== desktop) { registered = desktop; desktop.registerPortal({id: 'discount-reports97', cat: 'extra', label: 'تقارير أكواد الخصم', sub: 'بحث صريح وأدلة عبر الباقات؛ نسخة منقّحة للمسوّق', icon: '٪', open, locked: true}); }
      const grid = hub.querySelector('#f99od13-desktop .f38-grid'); if (!grid || grid.querySelector('[data-f97d-tile]')) return;
      tile = node('button', null, 'f38-tile'); tile.type = 'button'; tile.setAttribute('data-f97d-tile', ''); tile.dataset.k = 'discount-reports97';
      tile.append(node('span', '٪', 'f38-ic'), node('b', 'تقارير أكواد الخصم'), node('small', 'بحث بالكود أو تقرير عام؛ أدلة لا افتراضات بيع'));
      tile.addEventListener('click', () => { if (token()) open(); else refreshHook(); }); grid.append(tile);
    }
    function scheduleHook() { if (scheduled) return; scheduled = true; w.setTimeout(() => { scheduled = false; refreshHook(); }, 80); }
    function boot() {
      const hub = d.getElementById('ownerHub'); if (hub) { hookObserver = new w.MutationObserver(scheduleHook); hookObserver.observe(hub, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']}); }
      w.setInterval(() => { if (!d.hidden || panel) refreshHook(); }, 1500); refreshHook();
    }
    w.F99DiscountReports97 = Object.freeze({version: '97.1.0', open, close, refreshHook});
    w.addEventListener('f99owner:mounted', scheduleHook); w.addEventListener('f1402:owner-presentation', scheduleHook); w.addEventListener('f99owner:destroyed', () => { tile?.remove(); tile = null; close(false); });
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, {once: true}); else boot();
    return w.F99DiscountReports97;
  }
  return Object.freeze({install, query, dateOnly, codeOnly, dayAt, coverage, row, validate, view, safeReport, collectAll, escape, display, WARNING, RPC, PAGE, EXPORT_PAGE, MAX_EXPORT});
});
