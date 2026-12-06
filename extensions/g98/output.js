/* F99 G98 output v1. Local only. No analytics, persistence, external APIs or sending. */
(() => {
  'use strict';
  if (window.F99G98Output) return;
  const D = document, W = window;
  const SCRIPT = D.currentScript && D.currentScript.src;
  const FONT_URL = SCRIPT ? new URL('vendor/NotoNaskhArabic-Regular.ttf', SCRIPT).href : null;
  const VERSION = 'f99g98-output/1', FONT = 'F99G98NaskhV1';
  const WIDTH = 1240, HEIGHT = 1754, M = 76, CW = WIDTH - 2 * M, BOTTOM = 1610;
  const MAX_ROWS = 600, MAX_PAGES = 40;
  const DEFAULT_NOTE = 'سيتم تحويل عمولتك خلال 10 أيام عمل من تاريخ إرسال هذا التقرير، وفي حال رغبتك في تحويلها في وقت أقرب، نأمل التواصل معنا، وسيتم ذلك حسب الإمكانية.\n\nشاكرين ومقدّرين تعاونكم معنا.';
  const ERROR_SESSION = 'انتهت جلسة المالك. أعد فتح التقرير من لوحة المالك.';
  const themes = { neutral: 'بطاقة كلاسيكية محايدة', official: 'مطبوعات FINO99 الرسمية', detailed: 'التقرير التفصيلي' };
  const enc = s => new TextEncoder().encode(s);
  const clone = x => JSON.parse(JSON.stringify(x));
  const stable = x => JSON.stringify(x && typeof x === 'object' ? Array.isArray(x) ? x.map(v => JSON.parse(stable(v))) : Object.fromEntries(Object.keys(x).sort().map(k => [k, JSON.parse(stable(x[k]))])) : x);
  const freeze = x => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function text(v, max = 12000) {
    if (v == null) return '';
    if (typeof v !== 'string') throw Error('النص غير صالح.');
    if (v.length > max) throw Error('النص طويل جداً؛ قسّمه إلى تقريرين.');
    return v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
  }
  function amount(v) {
    if (v === '' || v == null) return null;
    if (typeof v !== 'number' && typeof v !== 'string') return null;
    if (!/^-?\d{1,12}(?:\.\d{1,2})?$/.test(String(v))) return null;
    const n = Number(v); return Number.isSafeInteger(Math.round(n * 100)) ? n.toFixed(2) : null;
  }
  function count(v) {
    if (v === '' || v == null || typeof v !== 'number' && typeof v !== 'string' || !/^\d{1,9}$/.test(String(v))) return null;
    return Number(v);
  }
  function time(v, precision) {
    if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(v)) return null;
    const n = new Date(v); if (!day(v.slice(0, 10)) || !Number.isFinite(n.getTime())) return null;
    return precision === 'minute' || /T\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(v) ? n.toISOString().slice(0, 16) + 'Z' : n.toISOString();
  }
  function period(v) {
    // Deliberately no arbitrary source text (a title/period may carry a customer name).
    if (typeof v !== 'string' || v.length > 100) return '';
    if (['كل الفترات', 'جميع الفترات', 'الفترة المحددة', 'الفترة الحالية', 'الفترة السابقة', 'دون فترة'].includes(v)) return v;
    const rest = v.replace(/من البداية|حتى اليوم|إلى|حتى|من/g, '').replace(/[0-9\s\-–—→/:.T+Z]/g, '');
    if (rest || !/\d{4}/.test(v)) return '';
    return v;
  }
  const range = (value, from, to) => period(value) || (day(from) || day(to) ? (day(from) || 'من البداية') + ' — ' + (day(to) || 'حتى اليوم') : '');
  function businessLabel(v, max = 180) {
    if (typeof v !== 'string') return '';
    const s = text(v, max).trim();
    // trusted:true is an explicit caller contract, never a substitute for the boundary checks.
    if (!s || /[<>@\n\r]|https?:|www\.|(?:[A-Z0-9]{4}-){2}[A-Z0-9]{4}|[A-Z0-9]{16,}|\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/i.test(s) || /(?:\+?\d[\s().-]*){7,}/.test(s)) return '';
    if (!/^[\p{L}\p{M}\p{N}\s_.,،:؛؟!?%#&+()\[\]\/\-–—]+$/u.test(s)) return '';
    return s;
  }
  function day(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return null;
    const d = new Date(v + 'T00:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
  }
  const SAR = v => v == null ? 'غير معلوم' : new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v)) + ' ر.س';
  const NUM = v => v == null ? 'غير معلوم' : new Intl.NumberFormat('en-US').format(v);
  const DATE = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const DATE_MIN = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const summaryLabels = new Map([
    ['uses', 'عدد الاستخدامات'], ['عدد الاستخدامات', 'عدد الاستخدامات'],
    ['commission', 'إجمالي العمولة'], ['العمولة', 'إجمالي العمولة'], ['إجمالي العمولة', 'إجمالي العمولة'],
    ['revenue', 'الإيرادات'], ['الإيرادات', 'الإيرادات'], ['إجمالي الإيرادات', 'الإيرادات'],
    ['completed', 'العمليات المكتملة'], ['العمليات المكتملة', 'العمليات المكتملة'],
    ['cancelled', 'العمليات الملغاة'], ['العمليات الملغاة', 'العمليات الملغاة'],
    ['refunded', 'العمليات المستردة'], ['العمليات المستردة', 'العمليات المستردة'],
    ...Object.entries({ orders:'إجمالي الطلبات', units:'إجمالي الوحدات', discount:'إجمالي الخصومات', avg_order:'متوسط قيمة الطلب', movements:'عدد الحركات', eligible:'العمليات المؤهلة', due:'العمولات المستحقة', transferred:'العمولات المحولة', unverified:'العمليات غير المتحققة', paid_orders:'الطلبات المدفوعة المثبتة', unknown_paid_orders:'طلبات غير معلومة الدفع', refund_alerts:'تنبيهات الاسترداد', growth_percent:'نسبة التغير', comparison_revenue:'إيرادات الفترة المقارنة', comparison_orders:'طلبات الفترة المقارنة', comparison_units:'وحدات الفترة المقارنة', comparison_discount:'خصومات الفترة المقارنة', comparison_avg_order:'متوسط طلب الفترة المقارنة', comparison_commission:'عمولات الفترة المقارنة', scan_unique:'أكواد مرصودة فريدة', scan_entries:'سجلات دخول مرصودة', scan_excluded:'أكواد مستبعدة محاسبياً', scan_adjusted:'أكواد بعد الاستبعاد', scan_unvalued:'أكواد دون تقييم موثق', scan_estimate:'قيمة تقديرية وليست مبيعات', scan_estimate_discount:'خصومات تقديرية فقط', scan_estimate_commission:'عمولات تقديرية غير مستحقة' }).flatMap(([key, label]) => [[key, label], [label, label]])
  ]);
  function project(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('بيانات التقرير غير صالحة.');
    if (raw.rows != null && !Array.isArray(raw.rows)) throw Error('صفوف التقرير غير صالحة.');
    if ((raw.rows || []).length > MAX_ROWS) throw Error('الحد الأقصى 600 عملية. اختر فترة أقصر؛ لم يتم اقتطاع البيانات.');
    const packages = new Map(), coupons = new Map(), trusted = raw.trusted === true;
    const registerPackage = value => { const key = typeof value === 'string' ? value : ''; if (!packages.has(key)) packages.set(key, packages.size); return packages.get(key); };
    const rows = (raw.rows || []).map(r => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) throw Error('عملية غير صالحة.');
      // Raw package/coupon/customer/reference/activation fields NEVER enter the projection.
      // Only an index into owner-entered package labels is retained.
      const key = typeof r.package === 'string' ? r.package : '';
      registerPackage(key);
      const couponKey = typeof r.coupon === 'string' ? r.coupon : '';
      if (!coupons.has(couponKey)) coupons.set(couponKey, coupons.size);
      return { packageIndex: packages.get(key), couponIndex: coupons.get(couponKey), at: time(r.at, r.time_precision), date: day(r.date) || day(r.at), uses: count(r.uses), commission: amount(r.commission), revenue: amount(r.revenue) };
    });
    if (raw.summary != null && !Array.isArray(raw.summary)) throw Error('الملخص غير صالح.');
    if ((raw.summary || []).length > 100) throw Error('الملخص كبير جداً.');
    const summary = (raw.summary || []).filter(s => s && (s.external === true || trusted) && (summaryLabels.has(s.key) || summaryLabels.has(s.label))).map(s => ({
      label: summaryLabels.get(s.key) || summaryLabels.get(s.label), value: amount(s.value), external: s.external === true && !/تقدير/.test(summaryLabels.get(s.key) || summaryLabels.get(s.label))
    })).filter(s => s.value !== null);
    const topInput = raw.topPackages == null ? [] : raw.topPackages;
    if (!Array.isArray(topInput) || topInput.length > 200) throw Error('ملخص الباقات غير صالح أو يتجاوز 200 باقة.');
    const topPackages = topInput.filter(p => p && (p.external === true || trusted)).map(p => ({ packageIndex: registerPackage(p.package), orders: count(p.orders), units: count(p.units), commission: amount(p.commission), revenue: amount(p.revenue), discount: amount(p.discount), external: p.external === true }));
    if (packages.size > MAX_ROWS) throw Error('عدد تسميات الباقات يتجاوز 600.');
    return {
      projection: freeze({ kind: ['sales', 'coupons', 'scan'].includes(raw.reportKind) ? raw.reportKind : 'general', period: range(raw.period, raw.from, raw.to), comparisonPeriod: range(raw.comparisonPeriod, raw.compare_from, raw.compare_to), uses: count(raw.uses), commission: amount(raw.commission), revenue: amount(raw.revenue), summary, rows, topPackages, packageCount: packages.size, couponCount: coupons.size }),
      warnings: trusted && [raw.title, raw.beneficiary, raw.coupon, raw.source, ...packages.keys(), ...coupons.keys()].some(v => typeof v === 'string' && v && !businessLabel(v)),
      labels: { title: trusted ? businessLabel(raw.title) : '', beneficiary: trusted ? businessLabel(raw.beneficiary) : '', coupon: trusted ? businessLabel(raw.coupon, 80) : '', source: trusted ? businessLabel(raw.source) : '',
        packages: Array.from(packages.keys(), (k, i) => trusted && businessLabel(k) || 'باقة ' + (i + 1)), coupons: Array.from(coupons.keys(), k => trusted ? businessLabel(k, 80) : '') }
    };
  }
  let fontReady;
  function loadFont() {
    if (!fontReady) fontReady = (async () => {
      if (!FONT_URL || new URL(FONT_URL).origin !== location.origin) throw Error('يجب تحميل الوحدة والخط محلياً من النطاق نفسه.');
      const f = new FontFace(FONT, 'url("' + FONT_URL + '")', { weight: '400' });
      await f.load(); D.fonts.add(f); await D.fonts.ready;
    })().catch(e => { fontReady = null; throw e; });
    return fontReady;
  }
  const make = (tag, t, parent) => { const n = D.createElement(tag); if (t != null) n.textContent = t; if (parent) parent.append(n); return n; };
  const boolKeys = ['ownerOnly', 'branded', 'showBeneficiary', 'showCoupon', 'showUses', 'showCommission', 'showRevenue', 'showDetails', 'showPeriod', 'showSummary', 'showPackages', 'showNotes', 'showFooter', 'showWebsite', 'bold'];
  const ownerKeys = ['title', 'beneficiary', 'coupon', 'source', 'body', 'notes', 'footer', 'website'];
  const optionsKeys = ['theme', 'size', 'align', 'audience', ...boolKeys];
  const exactKeys = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === keys.length && keys.every(k => own(o, k));
  function validProjection(p) {
    if (!exactKeys(p, ['kind', 'period', 'comparisonPeriod', 'uses', 'commission', 'revenue', 'summary', 'rows', 'topPackages', 'packageCount', 'couponCount'])) return false;
    const a = x => x === null || typeof x === 'string' && amount(x) === x;
    const c = x => x === null || typeof x === 'number' && count(x) === x;
    return ['sales', 'coupons', 'scan', 'general'].includes(p.kind) && p.period === period(p.period) && p.comparisonPeriod === period(p.comparisonPeriod) && c(p.uses) && a(p.commission) && a(p.revenue) && Number.isInteger(p.packageCount) && p.packageCount >= 0 && p.packageCount <= MAX_ROWS && Number.isInteger(p.couponCount) && p.couponCount >= 0 && p.couponCount <= MAX_ROWS &&
      Array.isArray(p.summary) && p.summary.length <= 100 && p.summary.every(s => exactKeys(s, ['label', 'value', 'external']) && typeof s.external === 'boolean' && [...summaryLabels.values()].includes(s.label) && a(s.value) && s.value !== null) &&
      Array.isArray(p.topPackages) && p.topPackages.length <= 200 && p.topPackages.every(r => exactKeys(r, ['packageIndex', 'orders', 'units', 'commission', 'revenue', 'discount', 'external']) && Number.isInteger(r.packageIndex) && r.packageIndex >= 0 && r.packageIndex < p.packageCount && c(r.orders) && c(r.units) && a(r.commission) && a(r.revenue) && a(r.discount) && typeof r.external === 'boolean') &&
      Array.isArray(p.rows) && p.rows.length <= MAX_ROWS && p.rows.every(r => exactKeys(r, ['packageIndex', 'couponIndex', 'at', 'date', 'uses', 'commission', 'revenue']) && Number.isInteger(r.packageIndex) && r.packageIndex >= 0 && r.packageIndex < p.packageCount && Number.isInteger(r.couponIndex) && r.couponIndex >= 0 && r.couponIndex < p.couponCount && (r.at === null || time(r.at) === r.at) && (r.date === null || day(r.date) === r.date) && c(r.uses) && a(r.commission) && a(r.revenue));
  }
  function validateContent(s) {
    if (!exactKeys(s, ['version', 'font', 'createdAt', 'projection', 'owner', 'options', 'layout']) || s.version !== VERSION || s.font !== 'NotoNaskhArabic-Regular/v1' || time(s.createdAt) !== s.createdAt) throw Error('نسخة الأرشيف غير متوافقة.');
    if (!validProjection(s.projection) || !exactKeys(s.owner, [...ownerKeys, 'packages', 'coupons']) || !exactKeys(s.options, optionsKeys)) throw Error('نسخة الأرشيف لا تستوفي سياسة الخصوصية.');
    for (const k of ownerKeys) if (text(s.owner[k], k === 'body' || k === 'notes' ? 12000 : 600) !== s.owner[k]) throw Error('نص مؤرشف غير صالح.');
    if (!Array.isArray(s.owner.packages) || s.owner.packages.length !== s.projection.packageCount || s.owner.packages.some(x => typeof x !== 'string' || text(x, 300) !== x)) throw Error('أسماء الباقات غير صالحة.');
    if (!Array.isArray(s.owner.coupons) || s.owner.coupons.length !== s.projection.couponCount || s.owner.coupons.some(x => typeof x !== 'string' || text(x, 300) !== x)) throw Error('أكواد الخصم غير صالحة.');
    if (!own(themes, s.options.theme) || ![22, 26, 30].includes(s.options.size) || !['right', 'center', 'left'].includes(s.options.align) || !['external', 'owner'].includes(s.options.audience) || boolKeys.some(k => typeof s.options[k] !== 'boolean')) throw Error('خيارات الأرشيف غير صالحة.');
    if (s.options.theme === 'neutral' && (s.options.branded || s.options.showWebsite)) throw Error('التصميم المحايد لا يقبل هوية أو رابطاً آلياً.');
  }
  // Single deterministic immutable display list, persisted verbatim and used by ALL formats.
  function layout(projection, owner, options) {
    const measure = D.createElement('canvas').getContext('2d');
    if (!measure) throw Error('الرسم غير متاح.');
    const f = options.size, lh = Math.ceil(f * 1.72), branded = options.theme !== 'neutral' && options.branded && !options.ownerOnly;
    const accent = branded ? '#12695e' : '#333333', ink = '#17262d';
    let pages = [], page, y;
    const font = (size, bold) => (bold ? 'bold ' : '') + size + 'px ' + FONT;
    const cmd = c => page.push(c);
    const rect = (x, yy, w, h, color, stroke = false) => cmd({ op: 'rect', x, y: yy, w, h, color, stroke });
    function line(t, x, yy, w, size = f, bold = false, align = options.align, color = ink, dir = 'rtl') {
      cmd({ op: 'text', text: t, x, y: yy, w, size, bold, align, color, dir });
    }
    function wrap(value, width, size = f, bold = false) {
      measure.font = font(size, bold);
      const out = [];
      for (const paragraph of String(value).split('\n')) {
        if (!paragraph) { out.push(''); continue; }
        let current = '';
        const words = paragraph.split(/\s+/u);
        for (const word of words) {
          if (measure.measureText(current ? current + ' ' + word : word).width <= width) { current = current ? current + ' ' + word : word; continue; }
          if (current) { out.push(current); current = ''; }
          if (measure.measureText(word).width <= width) { current = word; continue; }
          const gs = typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter('ar', { granularity: 'grapheme' }).segment(word), s => s.segment) : Array.from(word);
          for (const g of gs) {
            if (current && measure.measureText(current + g).width > width) { out.push(current); current = ''; }
            if (measure.measureText(g).width > width) throw Error('حرف لا يتسع للعمود؛ اختر خطاً أصغر.');
            current += g;
          }
        }
        if (current) out.push(current);
      }
      return out;
    }
    function newPage() {
      if (pages.length >= MAX_PAGES) throw Error('تجاوز التقرير 40 صفحة؛ اختر فترة أقصر أو نصاً أقل. لم يصدر ملف جزئي.');
      page = []; pages.push(page); y = 96;
      rect(38, 38, WIDTH - 76, HEIGHT - 76, options.theme === 'neutral' ? '#777777' : '#bfd0cb', true);
      if (branded) { line('FINO99', M, y, CW, 38, true, 'right', accent, 'ltr'); y += 64; rect(M, y, CW, 3, accent); y += 30; }
    }
    function room(height) { if (y + height > BOTTOM) newPage(); }
    function paragraph(value, size = f, bold = false, align = options.align, color = ink) {
      if (!value) return;
      const step = Math.ceil(size * 1.72);
      for (const t of wrap(value, CW, size, bold)) { room(step); line(t, M, y, CW, size, bold, align, color); y += step; }
      y += Math.round(lh * 0.25);
    }
    function field(label, value, money = false) {
      paragraph(label + ': ' + (money ? SAR(value) : value == null ? 'غير معلوم' : String(value)), f, false, options.align);
    }
    newPage();
    if (!options.ownerOnly) {
      paragraph(owner.title, f + 14, true, options.align, accent);
      if (projection.kind === 'scan') paragraph('رصد استخدام الأكواد وليس مبيعات فعلية. القيم التقديرية ليست مبيعات أو عمولات مستحقة.', f, true, options.align, accent);
      if (owner.source) field('المصدر', owner.source);
      if (options.showPeriod && projection.period) field('الفترة', projection.period);
      if (options.showPeriod && projection.comparisonPeriod) field('الفترة المقارنة', projection.comparisonPeriod);
      if (options.showBeneficiary && owner.beneficiary) paragraph(owner.beneficiary, f + 8, true, options.align, accent);
      if (options.showCoupon && owner.coupon) field('كود الخصم', owner.coupon);
      if (options.showUses) field(projection.kind === 'scan' ? 'أكواد مرصودة فريدة' : 'عدد الاستخدامات', NUM(projection.uses));
      if (options.showCommission) field('إجمالي العمولة', projection.commission, true);
      if (options.showRevenue) field('الإيرادات', projection.revenue, true);
      if (options.showSummary) for (const s of projection.summary) {
        if (options.audience === 'external' && !s.external || /إيراد/.test(s.label) && !options.showRevenue || /عمول/.test(s.label) && !options.showCommission || s.label === 'عدد الاستخدامات' && !options.showUses) continue;
        const monetary = /إيراد|عمول|خصوم|متوسط|قيمة تقديرية/.test(s.label);
        field(s.label, monetary ? s.value : s.label === 'نسبة التغير' ? NUM(Number(s.value)) + '%' : NUM(Number(s.value)), monetary);
      }
    }
    paragraph(owner.body, f, options.bold);
    if (!options.ownerOnly && options.showPackages) {
      const visiblePackages = projection.topPackages.filter(p => options.audience === 'owner' || p.external);
      if (visiblePackages.length) paragraph('ملخص الباقات', f + 4, true, options.align, accent);
      for (const p of visiblePackages) {
        paragraph(owner.packages[p.packageIndex], f, true);
        if (p.orders !== null) field('عدد الطلبات', NUM(p.orders));
        if (p.units !== null) field('عدد الوحدات', NUM(p.units));
        if (p.discount !== null) field('الخصومات', p.discount, true);
        if (options.showCommission && p.commission !== null) field('العمولة', p.commission, true);
        if (options.showRevenue && p.revenue !== null) field('الإيرادات', p.revenue, true);
      }
    }
    if (!options.ownerOnly && options.showDetails && projection.rows.length) {
      let cols = [{ key: 'package', label: 'الباقة', width: 0 }, { key: 'at', label: 'التاريخ والوقت', width: 230 }];
      if (options.showCoupon) cols.push({ key: 'coupon', label: 'كود الخصم', width: 160 });
      if (options.showUses) cols.push({ key: 'uses', label: 'الاستخدامات', width: 110 });
      if (options.showCommission) cols.push({ key: 'commission', label: 'العمولة', width: 158 });
      if (options.showRevenue) cols.push({ key: 'revenue', label: 'الإيرادات', width: 158 });
      cols[0].width = CW - cols.slice(1).reduce((n, c) => n + c.width, 0);
      const tf = Math.max(20, f - 2), step = Math.ceil(tf * 1.72), pad = 12;
      let headerNeeded = true;
      function cells(lines, indexes, linesCount, background, bold) {
        const h = linesCount * step + pad * 2; let x = WIDTH - M;
        for (let c = 0; c < cols.length; c++) {
          x -= cols[c].width; rect(x, y, cols[c].width, h, background);
          rect(x, y, cols[c].width, h, '#c7cece', true);
          for (let i = 0; i < linesCount; i++) {
            const val = lines[c][indexes + i];
            if (val) line(val, x + pad, y + pad + i * step, cols[c].width - 2 * pad, tf, bold, 'right', ink);
          }
        }
        y += h;
      }
      function header() {
        const lines = cols.map(c => wrap(c.label, c.width - 2 * pad, tf, true));
        const n = Math.max(...lines.map(x => x.length));
        if (y + n * step + 2 * pad + step + 2 * pad > BOTTOM) newPage();
        cells(lines, 0, n, '#edf1ef', true); headerNeeded = false;
      }
      y += 16;
      for (let ri = 0; ri < projection.rows.length; ri++) {
        const r = projection.rows[ri];
        const vals = { package: owner.packages[r.packageIndex] || 'باقة ' + (r.packageIndex + 1), coupon: owner.coupons[r.couponIndex] || owner.coupon || '—', at: r.at ? (r.at.length === 17 ? DATE_MIN : DATE).format(new Date(r.at)).replace(/[\u200e\u200f]/g, '') : r.date ? r.date + ' (دون وقت)' : 'غير معلوم', uses: NUM(r.uses), commission: SAR(r.commission), revenue: SAR(r.revenue) };
        const lines = cols.map(c => wrap(vals[c.key], c.width - 2 * pad, tf));
        const n = Math.max(...lines.map(x => x.length)); let done = 0;
        while (done < n) {
          if (headerNeeded) header();
          const available = Math.floor((BOTTOM - y - 2 * pad) / step);
          if (available < 1) { newPage(); headerNeeded = true; continue; }
          const take = Math.min(available, n - done);
          cells(lines, done, take, ri % 2 ? '#f7f8f7' : '#ffffff', false); done += take;
          if (done < n) { newPage(); headerNeeded = true; }
        }
      }
      y += 20;
    }
    if (!options.ownerOnly && options.showNotes) paragraph(owner.notes, f, false);
    // Footer is owner opt-in. Neutral never gets an automatic brand/URL.
    if (options.showFooter && owner.footer) paragraph(owner.footer, Math.max(20, f - 2), false);
    if (branded && options.showWebsite && owner.website) paragraph(owner.website, 22, false, 'center');
    if (!options.ownerOnly) pages.forEach((p, i) => { page = p; line('صفحة ' + (i + 1) + ' / ' + pages.length, M, HEIGHT - 100, CW, 20, false, 'center', '#555555'); });
    return freeze({ width: WIDTH, height: HEIGHT, pages });
  }
  function paint(canvas, list, pageIndex) {
    canvas.width = list.width; canvas.height = list.height;
    const g = canvas.getContext('2d', { alpha: false }); if (!g) throw Error('الرسم غير متاح.');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.textBaseline = 'top';
    for (const c of list.pages[pageIndex]) {
      if (c.op === 'rect') { g[c.stroke ? 'strokeStyle' : 'fillStyle'] = c.color; g.lineWidth = 1; g[c.stroke ? 'strokeRect' : 'fillRect'](c.x, c.y, c.w, c.h); }
      else {
        g.fillStyle = c.color; g.font = (c.bold ? 'bold ' : '') + c.size + 'px ' + FONT;
        g.direction = c.dir; g.textAlign = c.align;
        g.fillText(c.text, c.align === 'right' ? c.x + c.w : c.align === 'center' ? c.x + c.w / 2 : c.x, c.y);
      }
    }
    return g;
  }
  function blobCanvas(canvas) { return new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(Error('تعذر إنشاء الصورة.')), 'image/png')); }
  async function deflate(bytes) {
    if (typeof CompressionStream === 'undefined') return { bytes, filter: '' };
    const result = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer();
    return { bytes: new Uint8Array(result), filter: '/Filter /FlateDecode ' };
  }
  function makePDF(images) {
    const chunks = [], loc = [0]; let pos = 0;
    const write = v => { const b = typeof v === 'string' ? enc(v) : v; chunks.push(b); pos += b.byteLength; };
    const obj = (i, s) => { loc[i] = pos; write(i + ' 0 obj\n' + s + '\nendobj\n'); };
    write('%PDF-1.4\n%local-report\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + images.length + ' /Kids [' + images.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>');
    images.forEach((image, i) => {
      const p = 3 + i * 3, im = p + 1, co = p + 2;
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im ' + im + ' 0 R >> >> /Contents ' + co + ' 0 R >>');
      loc[im] = pos; write(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + WIDTH + ' /Height ' + HEIGHT + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 ' + image.filter + '/Length ' + image.bytes.length + ' >>\nstream\n');
      write(image.bytes); write('\nendstream\nendobj\n');
      const draw = 'q 595.28 0 0 841.89 0 0 cm /Im Do Q\n'; obj(co, '<< /Length ' + draw.length + ' >>\nstream\n' + draw + 'endstream');
    });
    const start = pos; write('xref\n0 ' + loc.length + '\n0000000000 65535 f \n');
    for (let i = 1; i < loc.length; i++) write(String(loc[i]).padStart(10, '0') + ' 00000 n \n');
    write('trailer\n<< /Size ' + loc.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }
  let crcTable;
  function crc32(a) {
    if (!crcTable) crcTable = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; return c >>> 0; });
    let c = 0xffffffff; for (const b of a) c = crcTable[(c ^ b) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0;
  }
  function zip(entries) {
    const chunks = [], central = []; let pos = 0, size = 0;
    const head = (length, pairs) => { const b = new Uint8Array(length), d = new DataView(b.buffer); for (const [offset, value, bits] of pairs) d[bits === 16 ? 'setUint16' : 'setUint32'](offset, value, true); return b; };
    entries.forEach((e, i) => {
      const name = enc('page-' + String(i + 1).padStart(3, '0') + '.png'), crc = crc32(e), n = e.length;
      const local = head(30, [[0, 0x04034b50], [4, 20, 16], [10, 0, 16], [12, 33, 16], [14, crc], [18, n], [22, n], [26, name.length, 16]]);
      chunks.push(local, name, e);
      const ch = head(46, [[0, 0x02014b50], [4, 20, 16], [6, 20, 16], [12, 0, 16], [14, 33, 16], [16, crc], [20, n], [24, n], [28, name.length, 16], [42, pos]]);
      central.push(ch, name); pos += local.length + name.length + n; size += ch.length + name.length;
    });
    return new Blob([...chunks, ...central, head(22, [[0, 0x06054b50], [8, entries.length, 16], [10, entries.length, 16], [12, size], [16, pos]])], { type: 'application/zip' });
  }
  async function artifacts(snapshot, guard) {
    const canvas = D.createElement('canvas'), pngs = [], images = []; let bytes = 0;
    try {
      for (let i = 0; i < snapshot.layout.pages.length; i++) {
        guard(); const g = paint(canvas, snapshot.layout, i);
        const png = await blobCanvas(canvas); guard();
        pngs.push(png); const rgba = g.getImageData(0, 0, WIDTH, HEIGHT).data, rgb = new Uint8Array(WIDTH * HEIGHT * 3);
        for (let k = 0, j = 0; k < rgba.length; k += 4) { rgb[j++] = rgba[k]; rgb[j++] = rgba[k + 1]; rgb[j++] = rgba[k + 2]; }
        const compressed = await deflate(rgb); guard(); images.push(compressed); bytes += png.size + compressed.bytes.length;
        if (bytes > 160 * 1024 * 1024) throw Error('التقرير كبير على ذاكرة الجهاز؛ اختر فترة أقصر. لم يصدر ملف جزئي.');
      }
      const entries = []; for (const p of pngs) { entries.push(new Uint8Array(await p.arrayBuffer())); guard(); }
      return { pdf: makePDF(images), image: pngs.length === 1 ? pngs[0] : zip(entries), imageName: pngs.length === 1 ? 'report-page.png' : 'report-pages.zip', pngs };
    } finally { canvas.width = canvas.height = 1; }
  }
  function plain(snapshot) {
    return snapshot.layout.pages.map(p => p.filter(c => c.op === 'text').map(c => c.text).join('\n')).join('\n\n---\n\n');
  }
  function mount(container, ctx, data) {
    let dead = false, generation = 0, issued = !!(data && data.archivedSnapshot), pending = false, building = false;
    let snapshot = null, files = null, retry = null, requestId = null, timer, guardTimer, currentPromise = Promise.resolve();
    const urls = new Set(), frames = new Set(), listeners = [];
    let root, preview, status, fallback, controls, actionButtons = {}, approve, cancel, opts, owner, projection, archived, labelWarning = false;
    function live() { try { return !dead && container.isConnected && ctx && typeof ctx.live === 'function' && ctx.live() === true && (typeof ctx.pageLive !== 'function' || ctx.pageLive() === true); } catch { return false; } }
    function guard() { if (!live()) { destroy(); throw Error(ERROR_SESSION); } }
    function notify(t, err = false) { if (live() && typeof ctx.notice === 'function') ctx.notice(t, err); }
    function listen(el, type, fn) { el.addEventListener(type, fn); listeners.push(() => el.removeEventListener(type, fn)); }
    function destroy() {
      if (dead) return; dead = true; generation++; clearTimeout(timer); clearInterval(guardTimer);
      listeners.forEach(fn => fn()); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); frames.forEach(f => f.remove()); frames.clear();
      files = snapshot = retry = owner = projection = archived = null; data = null; if (root) root.remove();
    }
    try {
      guard();
      if (data && data.archivedSnapshot) { archived = clone(data.archivedSnapshot); validateContent(archived); projection = freeze(archived.projection); owner = clone(archived.owner); opts = clone(archived.options); }
      else {
        const prepared = project(data || {}); projection = prepared.projection; labelWarning = prepared.warnings;
        owner = { title: prepared.labels.title || 'تقرير العمولة', beneficiary: prepared.labels.beneficiary, coupon: prepared.labels.coupon, source: prepared.labels.source, body: '', notes: DEFAULT_NOTE, footer: '', website: '', packages: prepared.labels.packages, coupons: prepared.labels.coupons };
        opts = { theme: 'neutral', size: 26, align: 'right', audience: 'external', ownerOnly: false, branded: false, showBeneficiary: true, showCoupon: false, showUses: true, showCommission: true, showRevenue: false, showDetails: false, showPeriod: true, showSummary: true, showPackages: true, showNotes: true, showFooter: false, showWebsite: false, bold: false };
        if (projection.kind === 'scan') { owner.title = prepared.labels.title || 'رصد استخدام الأكواد وليس مبيعات فعلية'; owner.notes = ''; opts.showCommission = false; }
      }
      root = make('section', null, container); root.className = 'f99g98-output'; root.dir = 'rtl'; root.lang = 'ar';
      const style = make('style', null, root); style.textContent = '.f99g98-output{font:16px/1.7 Tahoma,Arial,sans-serif;color:#163630;max-width:1200px;margin:auto;background:#f7f8f7;padding:16px;border:1px solid #c7d4cf;border-radius:12px}.f99g98-output *{box-sizing:border-box}.f99g98-output label{display:block;margin:8px 0}.f99g98-output input:not([type=checkbox]),.f99g98-output select,.f99g98-output textarea{display:block;width:100%;font:inherit;border:1px solid #9eafa9;border-radius:6px;padding:8px;background:#fff;color:#17262d}.f99g98-output textarea{min-height:100px;resize:vertical}.f99g98-output button{font:inherit;min-height:44px;margin:4px;padding:8px 14px;border:1px solid #667d73;border-radius:6px;background:white;color:#183a30;cursor:pointer}.f99g98-output button:disabled{opacity:.5;cursor:default}.f99g98-output fieldset{border:1px solid #c0cec8;border-radius:8px;min-width:0;margin:12px 0;padding:12px}.f99g98-output .g98-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:12px}.f99g98-output .g98-checks{display:flex;flex-wrap:wrap;gap:4px 20px}.f99g98-output .g98-checks label{margin:4px}.f99g98-output .g98-preview{max-height:80vh;overflow:auto;display:flex;flex-direction:column;gap:14px;align-items:center;padding:12px;background:#dfe5e2}.f99g98-output canvas{display:block;width:100%;max-width:744px;height:auto;background:white;box-shadow:0 2px 8px #0003}.f99g98-output .g98-hint{font-size:14px;color:#435e52}.f99g98-output [hidden]{display:none!important}';
      make('h2', 'مصمم التقرير', root);
      make('p', 'المشاركة الخارجية تستخدم نسخة المسوق فقط. لا تُنسخ النصوص الخام أو بيانات العملاء أو أكواد التفعيل. التسميات التجارية الموثوقة تُعرض بعد التحقق ويمكن تعديلها؛ وما عداها يُكتب يدوياً. تجنّب البيانات الشخصية الحساسة وأكواد التفعيل. لا يُرسل شيء تلقائياً.', root).className = 'g98-hint';
      if (labelWarning) { const warning = make('p', 'تنبيه: استُبعدت تسميات غير آمنة من المصدر الموثوق (قد تتضمن هاتفاً أو بريداً أو كود تفعيل). راجع الاسم والعنوان وأسماء الباقات وأكواد الخصم وأدخل التسميات التجارية الصحيحة قبل الإصدار.', root); warning.setAttribute('role', 'alert'); }
      controls = make('fieldset', null, root); make('legend', issued ? 'نسخة مؤرشفة ثابتة — إعادة التنزيل دون إصدار جديد' : 'اختيارات المالك', controls);
      const grid = make('div', null, controls); grid.className = 'g98-grid';
      function edit(label, key, textarea = false) {
        const l = make('label', label, grid), n = make(textarea ? 'textarea' : 'input', null, l); n.dataset.field = key; n.value = owner[key]; n.maxLength = key === 'body' || key === 'notes' ? 12000 : 600;
        listen(n, 'input', () => { if (!live() || issued || pending || retry) return; owner[key] = text(n.value, n.maxLength); schedule(); }); return n;
      }
      function select(label, key, values) {
        const l = make('label', label, grid), s = make('select', null, l); s.dataset.option = key;
        for (const [v, t] of values) { const o = make('option', t, s); o.value = v; } s.value = opts[key];
        listen(s, 'change', () => {
          if (!live() || issued || pending || retry) return;
          opts[key] = key === 'size' ? Number(s.value) : s.value;
          if (key === 'theme') { opts.branded = s.value === 'official'; opts.showDetails = s.value === 'detailed'; if (s.value === 'neutral') opts.showWebsite = false; sync(); }
          schedule();
        });
      }
      select('القالب', 'theme', Object.entries(themes));
      select('نطاق البيانات', 'audience', [['external', 'نسخة المسوق — مشاركة خارجية منقّحة'], ['owner', 'نسخة المالك — ملخصات داخلية (المشاركة معطلة)']]);
      select('حجم الخط', 'size', [[22, 'صغير واضح'], [26, 'متوسط'], [30, 'كبير']]);
      select('المحاذاة', 'align', [['right', 'يمين'], ['center', 'وسط'], ['left', 'يسار']]);
      edit('عنوان التقرير', 'title'); edit('اسم المستفيد / المسوق', 'beneficiary'); edit('كود الخصم (ليس كود تفعيل)', 'coupon');
      edit('اسم مصدر البيانات', 'source');
      edit('نص المالك الحر', 'body', true); edit('الملاحظات — قابلة للتعديل أو الحذف بالكامل', 'notes', true);
      edit('تذييل يكتبه المالك — اختياري', 'footer'); edit('الموقع الرسمي كنص فقط — اختياري مع الهوية', 'website');
      owner.packages.forEach((value, i) => {
        const l = make('label', 'اسم الباقة ' + (i + 1) + ' (إدخال المالك)', grid), n = make('input', null, l); n.value = value; n.maxLength = 300; n.dataset.package = i;
        listen(n, 'input', () => { if (!live() || issued || pending || retry) return; owner.packages[i] = text(n.value, 300); schedule(); });
      });
      owner.coupons.forEach((value, i) => {
        const l = make('label', 'كود الخصم للصفوف المرتبطة ' + (i + 1), grid), n = make('input', null, l); n.value = value; n.maxLength = 300; n.dataset.coupon = i;
        listen(n, 'input', () => { if (!live() || issued || pending || retry) return; owner.coupons[i] = text(n.value, 300); schedule(); });
      });
      const checks = make('div', null, controls); checks.className = 'g98-checks';
      for (const [key, label] of Object.entries({ ownerOnly: 'نص المالك فقط (بلا بيانات أو ترقيم أو ملاحظات افتراضية)', branded: 'هوية FINO99 (رسمي/تفصيلي فقط)', showBeneficiary: 'اسم المستفيد', showCoupon: 'كود الخصم', showUses: 'عدد الاستخدامات', showCommission: 'العمولة', showRevenue: 'الإيرادات (مخفية افتراضياً)', showDetails: 'تفاصيل العمليات — إلغاء الاختيار لتقرير موجز', showPeriod: 'الفترة', showSummary: 'الملخص الرقمي (بحسب نطاق البيانات)', showPackages: 'ملخص الباقات (بحسب نطاق البيانات)', showNotes: 'الملاحظات', showFooter: 'إضافة تذييل المالك', showWebsite: 'الموقع الرسمي في التذييل (مع الهوية فقط)', bold: 'نص المالك بخط عريض' })) {
        const l = make('label', null, checks), n = make('input', null, l); n.type = 'checkbox'; n.dataset.option = key; l.append(D.createTextNode(' ' + label)); n.checked = opts[key];
        listen(n, 'change', () => { if (!live() || issued || pending || retry) return; opts[key] = n.checked; sync(); schedule(); });
      }
      make('p', 'تظهر أسماء الباقات وأكواد الخصم التجارية من المصادر الموثوقة بعد التحقق، ويمكن تعديلها. التواريخ بتوقيت السعودية: يوم فقط عندما لا يتوفر الوقت، ودقيقة أو ثوانٍ حسب دقة المصدر. القيم غير المعروفة ليست صفراً. الصور A4 بدقة 150 نقطة/بوصة تقريباً (1240×1754)، وكل الصفحات ضمن ZIP عند تعددها. PDF صور نقطية بلا نص قابل للبحث. مشاركة الجهاز متاحة لنسخة المسوق فقط.', root).className = 'g98-hint';
      status = make('p', 'جارٍ تجهيز المعاينة والملفات…', root); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
      const actions = make('div', null, root);
      function button(key, label, fn) { const b = make('button', label, actions); b.type = 'button'; b.dataset.action = key; listen(b, 'click', fn); return b; }
      approve = button('approve', 'اعتماد وحفظ نسخة الأرشيف', approveReport);
      actionButtons.pdf = button('pdf', 'تنزيل PDF', () => run(() => download(files.pdf, 'report.pdf')));
      actionButtons.image = button('image', 'تنزيل الصور عالية الجودة / ZIP', () => run(() => download(files.image, files.imageName)));
      actionButtons.print = button('print', 'طباعة مباشرة', () => run(print));
      actionButtons.copy = button('copy', 'نسخ كنص', () => run(copy));
      actionButtons.share = button('share', 'مشاركة الجهاز / واتساب', () => run(share));
      cancel = button('cancel', 'إغلاق وإلغاء', destroy);
      fallback = make('section', null, root); fallback.hidden = true; fallback.dataset.fallback = 'share';
      make('p', 'لم تتوفر مشاركة الملف. يمكنك تنزيله ثم إرفاقه يدوياً في واتساب، أو نسخ النص. لن يُفتح موقع خارجي ولن يُرسل شيء.', fallback);
      const fc = make('button', 'نسخ النص يدوياً', fallback); fc.type = 'button'; listen(fc, 'click', () => run(copy));
      const fd = make('button', 'تنزيل PDF للمشاركة اليدوية', fallback); fd.type = 'button'; listen(fd, 'click', () => run(() => download(files.pdf, 'report.pdf')));
      preview = make('div', null, root); preview.className = 'g98-preview'; preview.dataset.preview = ''; preview.setAttribute('aria-label', 'معاينة الصفحات المطابقة للملفات');
      function sync() {
        if (opts.theme === 'neutral') { opts.branded = false; opts.showWebsite = false; }
        for (const n of controls.querySelectorAll('[data-option]')) {
          const k = n.dataset.option; if (n.type === 'checkbox') n.checked = opts[k];
          n.disabled = issued || pending || !!retry || k === 'branded' && opts.theme === 'neutral' || k === 'showWebsite' && (!opts.branded || opts.ownerOnly);
        }
        controls.disabled = issued || pending || !!retry;
      }
      function enabled() {
        const ready = !!snapshot && !!files && !building && !pending;
        Object.values(actionButtons).forEach(b => { b.disabled = !ready; });
        actionButtons.share.disabled = !ready || opts.audience !== 'external';
        approve.disabled = !ready || issued;
        approve.textContent = issued ? 'نسخة محفوظة — لا إعادة إصدار' : retry ? 'إعادة محاولة الحفظ بنفس رقم الطلب' : 'اعتماد وحفظ نسخة الأرشيف';
      }
      function run(fn) {
        try { guard(); if (!snapshot || !files || building || pending) return; const p = fn(); if (p && typeof p.catch === 'function') p.catch(e => { if (live()) notify(e.message || 'تعذرت العملية.', true); }); }
        catch (e) { if (live()) notify(e.message, true); }
      }
      function schedule() {
        if (!live() || issued || pending || retry) return;
        fallback.hidden = true; const manual = fallback.querySelector('textarea'); if (manual) manual.remove();
        generation++; clearTimeout(timer); files = null; snapshot = null; preview.replaceChildren(); building = true; status.textContent = 'جارٍ تحديث المعاينة والملفات…'; enabled();
        timer = setTimeout(() => { currentPromise = build(); }, 180);
      }
      async function build() {
        const gen = ++generation; building = true; files = snapshot = null; enabled();
        const check = () => { guard(); if (gen !== generation) throw Error('draft-changed'); };
        try {
          await loadFont(); check();
          let s;
          if (archived) {
            const expected = layout(projection, owner, opts);
            if (stable(expected) !== stable(archived.layout)) throw Error('قائمة رسم الأرشيف غير صالحة أو غير مطابقة لإصدار المحرك.');
            s = freeze(archived);
          } else s = freeze({ version: VERSION, font: 'NotoNaskhArabic-Regular/v1', createdAt: new Date().toISOString(), projection: clone(projection), owner: clone(owner), options: clone(opts), layout: layout(projection, owner, opts) });
          if (enc(JSON.stringify(s)).length > 1024 * 1024) throw Error('نسخة الأرشيف تتجاوز 1 ميغابايت؛ اختر فترة أقصر أو نصاً أقل.');
          check();
          const a = await artifacts(s, check); check();
          const fragment = D.createDocumentFragment();
          for (let i = 0; i < s.layout.pages.length; i++) { const c = make('canvas', null, fragment); paint(c, s.layout, i); c.setAttribute('aria-label', 'صفحة ' + (i + 1)); c.setAttribute('role', 'img'); }
          check(); snapshot = s; files = a; preview.replaceChildren(fragment); building = false;
          status.textContent = (issued ? 'نسخة الأرشيف الأصلية. ' : 'معاينة خارجية جاهزة. ') + 'عدد الصفحات: ' + s.layout.pages.length + ' — التنزيل والمشاركة لا يحفظان في الأرشيف؛ الحفظ فقط عند الاعتماد.';
          enabled(); return true;
        } catch (e) {
          if (live() && gen === generation) { building = false; snapshot = files = null; preview.replaceChildren(); status.textContent = e.message === 'draft-changed' ? 'تغيّرت المسودة.' : 'تعذر التجهيز: ' + e.message; enabled(); notify(status.textContent, true); }
          return false;
        }
      }
      async function approveReport() {
        try {
          guard(); if (issued || pending || building || !snapshot || !files) return;
          if (typeof ctx.rpc !== 'function' || typeof ctx.uid !== 'function') throw Error('خدمة حفظ الأرشيف غير متاحة.');
          if (!retry) { requestId = ctx.uid(); if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) throw Error('معرّف طلب غير صالح.'); retry = { request_id: requestId, snapshot }; }
          pending = true; sync(); enabled(); status.textContent = 'جارٍ حفظ النسخة المعتمدة…';
          // One explicit approval; failures retry the SAME immutable snapshot/request_id.
          guard(); const result = await ctx.rpc('issue', clone(retry)); guard();
          if (!result || result.ok !== true || !result.id) throw Error('لم يؤكد الخادم الحفظ. أعد المحاولة بنفس رقم الطلب.');
          issued = true; pending = false; retry = null; sync(); enabled(); status.textContent = 'تم حفظ نسخة ثابتة في الأرشيف. التنزيل اللاحق لا يعيد الإصدار.'; notify('تم اعتماد التقرير وحفظه.');
        } catch (e) { if (live()) { pending = false; sync(); enabled(); status.textContent = 'تعذر تأكيد الحفظ. المسودة مقفلة لمنع ازدواج الإصدار؛ أعد المحاولة أو أغلقها. ' + e.message; notify(status.textContent, true); } }
      }
      function download(blob, name) {
        guard(); const u = URL.createObjectURL(blob); urls.add(u);
        const a = make('a', null, root); a.href = u; a.download = name; a.rel = 'noopener'; a.click(); a.remove();
        setTimeout(() => { URL.revokeObjectURL(u); urls.delete(u); }, 120000);
      }
      function copy() {
        guard(); const value = plain(snapshot);
        function localCopy() {
          guard(); const t = make('textarea', null, root); t.value = value; t.readOnly = true; t.setAttribute('aria-label', 'نص التقرير للنسخ'); t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:.01'; t.focus(); t.select(); t.setSelectionRange(0, t.value.length);
          let ok = false; try { ok = D.execCommand('copy'); } catch (_) {} t.remove();
          guard(); if (ok) notify('تم نسخ نص التقرير.'); else { fallback.hidden = false; let manual = fallback.querySelector('textarea'); if (!manual) { manual = make('textarea', null, fallback); manual.readOnly = true; manual.setAttribute('aria-label', 'حدد نص التقرير وانسخه'); } manual.value = value; manual.focus(); manual.select(); notify('حدد النص وانسخه يدوياً؛ لم تُرسل أي بيانات.'); }
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          // Invoked synchronously from the click; no await that consumes iOS activation.
          return navigator.clipboard.writeText(value).then(() => { guard(); notify('تم نسخ نص التقرير.'); }, () => { if (live()) localCopy(); });
        }
        localCopy();
      }
      function showFallback() { guard(); fallback.hidden = false; notify('استخدم النسخ أو التنزيل، ثم أرفق الملف يدوياً في واتساب.'); }
      function share() {
        guard();
        if (snapshot.options.audience !== 'external') throw Error('اختر نسخة المسوق المنقّحة قبل المشاركة.');
        const file = new File([files.pdf], 'report.pdf', { type: 'application/pdf' });
        const payload = { files: [file], title: 'تقرير', text: 'التقرير المرفق' };
        if (typeof navigator.share !== 'function') { showFallback(); return; }
        try { if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) { showFallback(); return; } }
        catch (_) { showFallback(); return; }
        // Crucial: call in this exact click stack, with a prebuilt file and NO await/RPC first.
        let result; try { result = navigator.share(payload); } catch (e) { if (e.name !== 'AbortError') showFallback(); return; }
        return Promise.resolve(result).then(() => { guard(); notify('أُغلقت نافذة مشاركة الجهاز؛ لا نؤكد إرسال التقرير.'); }, e => { if (live() && e.name !== 'AbortError') showFallback(); });
      }
      function print() {
        guard(); const pin = snapshot, pages = Array.from(preview.querySelectorAll('canvas')), frame = D.createElement('iframe'); frames.add(frame); frame.title = 'طباعة تقرير'; frame.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
        function remove() { frame.remove(); frames.delete(frame); }
        // WebKit can replace an iframe's initial document on its first about:blank load.
        // Build only AFTER that load, never paint into the transient initial document.
        frame.addEventListener('load', () => {
          try {
            guard(); const doc = frame.contentDocument, win = frame.contentWindow;
            doc.title = 'report'; doc.documentElement.lang = 'ar'; doc.documentElement.dir = 'rtl';
            const css = doc.createElement('style'); css.textContent = '@page{size:A4;margin:0}html,body{margin:0;padding:0}canvas{display:block;width:210mm;height:297mm;break-after:page;page-break-after:always}canvas:last-child{break-after:auto;page-break-after:auto}'; doc.head.append(css);
            for (const source of pages) { const c = doc.createElement('canvas'); c.width = WIDTH; c.height = HEIGHT; const g = c.getContext('2d', { alpha: false }); if (!g) throw Error('الرسم غير متاح للطباعة.'); g.drawImage(source, 0, 0); doc.body.append(c); }
            win.addEventListener('afterprint', remove, { once: true });
            win.requestAnimationFrame(() => { try { guard(); if (!frame.isConnected || pin !== snapshot) { remove(); return; } win.focus(); win.print(); } catch (e) { remove(); if (live()) notify('تعذرت الطباعة: ' + e.message, true); } });
          } catch (e) { remove(); if (live()) notify('تعذرت الطباعة: ' + e.message, true); }
        }, { once: true });
        frame.src = 'about:blank'; root.append(frame);
        setTimeout(remove, 300000);
      }
      sync(); guardTimer = setInterval(() => { if (!live()) destroy(); }, 250);
      currentPromise = build();
      return Object.freeze({ destroy, getSnapshot() { guard(); return snapshot; }, whenReady() { guard(); return new Promise((resolve, reject) => { const poll = () => { try { guard(); if (!building) resolve(!!snapshot); else setTimeout(poll, 30); } catch (e) { reject(e); } }; poll(); }); } });
    } catch (e) { destroy(); throw e; }
  }
  W.F99G98Output = Object.freeze({ mount });
})();
