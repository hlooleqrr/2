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
    INVALID_PAGE: 'استجابة السجلات غير مكتملة؛ أعد التحقق من المركزية.',
    REVIEW_OWNER_CATALOG_INVALID:'رد كتالوج المالك لا يطابق عقد SQL؛ لم تُستخدم بيانات بديلة.',
    REVIEW_OWNER_CATALOG_INCOMPLETE:'كتالوج SQL غير مكتمل؛ لا تعرض قائمة ناقصة.',
    REVIEW_OWNER_POLICY_INVALID:'بيانات سياسة المراجعة أو ساعة الخادم غير مكتملة؛ تعذر التحقق.',
    SOURCE_CONFLICT:'تغير المصدر في المركزية؛ بقيت مسودتك ولم يُحفظ أي تعديل.',
    REVIEW_SOURCE_IDENTITY_REQUIRED:'هوية المصدر المركزية غير مكتملة؛ منع الحفظ.',
    REVISION_CONFLICT:'تغير المصدر الأصلي؛ لم يُحفظ هذا الإجراء. احتُفظ بالمسودة.',
    USE_NATIVE_WRITE_AND_EXPLICIT_CONFIRM:'يجب حفظ بيانات المصدر ثم تأكيدها صراحة في إجراء مستقل.',
    REVIEW_DRAFT_STALE:'تغير هذا السجل أثناء تحريره؛ راجع القيم الحالية وأعد التحقق الصريح قبل الحفظ.',
    REVIEW_DIRECTORY_INVALID:'تعذر التحقق من دليل الجهات المركزي؛ لم تُستخدم قائمة بديلة.',
    REVIEW_GROUP_PREVIEW_INVALID:'لم تؤكد المركزية عدد الشرائح ورمز المعاينة؛ لم ينفذ الإجراء.',
    REVIEW_GROUP_APPLY_INVALID:'لم تؤكد المركزية تنفيذ الإجراء الجماعي؛ أعد القراءة قبل المحاولة.'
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
    if (!key || !['grace','stop','resume','reverify','confirm','update'].includes(op)) throw Error('INVALID_ACTION');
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
  const DAY = 86400000, NEAR = 3 * DAY;
  function zoned(v) { return typeof v==='string' && /(?:Z|[+-]\d{2}:?\d{2})$/i.test(v) ? Date.parse(v) : NaN; }
  function dayKey(n) { return Number.isFinite(n) ? new Date(n+10800000).toISOString().slice(0,10) : ''; }
  function rateFacts(item, now) {
    const start=zoned(item.review_start), end=zoned(item.grace_until);
    const override=item.reviewOverride===true;
    const period=typeof item.periodEnabled==='boolean' ? item.periodEnabled : null;
    const valid=Number.isFinite(now)&&Number.isFinite(start)&&Number.isFinite(end)&&end>=start&&period!==null&&typeof item.confirmed==='boolean'&&typeof item.enabled==='boolean'&&typeof item.stopped==='boolean'&&['active','future','review','stopped'].includes(item.status)&&(!item.confirmed||Number.isFinite(zoned(item.confirmedAt)));
    const expiry=item.effectiveExpiry ?? item.expiry;
    const expiryEnd=expiry==null ? NaN : /^\d{4}-\d{2}-\d{2}$/.test(String(expiry)) ? Date.parse(expiry+'T00:00:00+03:00')+DAY : NaN;
    const pending=valid && (!item.confirmed || (now>=start && zoned(item.confirmedAt)<start));
    let state=valid?item.status:'unverified';
    if(valid&&item.enabled&&!item.stopped&&state!=='stopped'){
      const future=state==='future'&&(!item.starts_on||now<Date.parse(item.starts_on+'T00:00:00+03:00'));
      if(!future)state=item.verificationRequired&&now<start?'stopped':now<start?'active':(!period||(!override&&Date.parse(item.periodClosedCycle)===start)||now>=end)?'stopped':'review';
    }
    // An override is review metadata only; it never defeats a stopped/disabled source.
    if(valid&&(!item.enabled||item.stopped))state='stopped';
    const review=valid&&period&&pending&&state==='review';
    const expired=valid&&period&&pending&&Number.isFinite(end)&&now>=end&&item.enabled&&!item.stopped;
    const offerNear=valid&&Number.isFinite(expiryEnd)&&expiryEnd>now&&expiryEnd-now<=NEAR;
    const graceNear=review&&Number.isFinite(end)&&end>now&&end-now<=NEAR;
    const local=dayKey(now), last=Number.isFinite(end)?dayKey(end-1):'';
    const tomorrow=review&&local.slice(8)==='09'&&last===dayKey(Date.parse(local+'T00:00:00+03:00')+DAY)&&last.slice(8)==='10';
    const special=valid&&Number.isFinite(expiryEnd)&&expiryEnd>now&&dayKey(expiryEnd-1).slice(0,7)===local.slice(0,7)&&new Date(expiryEnd+10800000).getUTCDate()!==1;
    return {valid,state,pending,review,expired,offerNear,graceNear,tomorrow,special,undated:expiry==null,updated:valid&&item.confirmed&&!pending,start,end,expiryEnd};
  }
  const financeName = product => product==='personal'?'التمويل الشخصي':'التمويل العقاري';
  function groupKey(bankId,product){return JSON.stringify([bankId,product]);}
  function unlinkedReference(item) {
    return item?.bankId==='' && item.product==='mortgage' && item.source_kind==='re42-reference' &&
      item.owner_only_reference===true && item.client_visible===false && item.enabled===false;
  }
  function directoryGroups(raw,catalog) {
    const r=raw?.ok===true&&raw.data?raw.data:raw;
    if(raw?.ok===false||r?.ok!==true||!Array.isArray(r?.items)||!Array.isArray(catalog))throw Error('REVIEW_DIRECTORY_INVALID');
    const map=new Map();
    for(const item of r.items){
      if(typeof item?.bankId!=='string'||!item.bankId.trim()||typeof item.bank!=='string'||!item.bank.trim()||!['personal','mortgage'].includes(item.product))throw Error('REVIEW_DIRECTORY_INVALID');
      const key=groupKey(item.bankId,item.product);
      if(map.has(key)){if(map.get(key).bank!==item.bank)throw Error('REVIEW_DIRECTORY_INVALID');continue;}
      map.set(key,{bankId:item.bankId,bank:item.bank,product:item.product,rows:[]});
    }
    for(const item of catalog){
      if(typeof item?.key!=='string'||!item.key)throw Error('REVIEW_DIRECTORY_INVALID');
      // SQL owner catalog explicitly retains native owner-only references without a bank.
      // They are individual records, never a synthetic directory/bulk-action scope.
      if(unlinkedReference(item))continue;
      const group=map.get(groupKey(item?.bankId,item?.product));
      if(!group||typeof item?.key!=='string'||!item.key)throw Error('REVIEW_DIRECTORY_INVALID');
      group.rows.push(item);
    }
    return Array.from(map.values());
  }
  function groupPayload(bankId,product,op,values={}) {
    if(typeof bankId!=='string'||!bankId.trim()||!['personal','mortgage'].includes(product)||!['confirm','reopen'].includes(op))throw Error('INVALID_ACTION');
    const p={bankId,product,op};
    if(op==='reopen'){
      if(!['days','date'].includes(values.mode))throw Error('INVALID_ACTION');p.mode=values.mode;
      if(p.mode==='days'){const raw=digits(values.days).trim();if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw))||Number(raw)<=0)throw Error('INVALID_DAYS');p.days=Number(raw);}
      else if(p.mode==='date')p.until=saudiDay(values.until);
    }
    return p;
  }
  function groupResult(raw,preview=false){
    const r=raw?.ok===true&&raw.data?raw.data:raw;
    const signed=r?.token;
    const tokenValid=signed&&typeof signed==='object'&&!Array.isArray(signed)&&Object.keys(signed).length===2&&signed.body&&typeof signed.body==='object'&&!Array.isArray(signed.body)&&Object.keys(signed.body).length>0&&typeof signed.signature==='string'&&signed.signature.trim();
    if(raw?.ok===false||r?.ok===false||!Number.isSafeInteger(r?.count)||r.count<0||(preview&&!tokenValid))throw Error(r?.reason||raw?.reason||(preview?'REVIEW_GROUP_PREVIEW_INVALID':'REVIEW_GROUP_APPLY_INVALID'));
    return r;
  }
  const buyoutLabel = 'شراء مديونية التمويل الشخصي';
  function reviewProductName(value) { return value === 'personal' || value === 'fino99-bronze-buyout-20261107' || value === 'التمويل الشخصي' ? buyoutLabel : value; }
  function rateMatches(item, facts, filters={}) {
    const q=normalize(filters.query||'');
    if(filters.keys?.length&&!filters.keys.includes(item.key))return false;
    if(filters.bank&&String(item.bankId)!==filters.bank)return false;
    if(filters.pkg&&String(item.packageKey)!==filters.pkg)return false;
    if(filters.product&&item.product!==filters.product)return false;
    if(q&&!normalize([item.key,item.label,item.bank,item.packageKey,reviewProductName(item.packageKey),item.segment,item.product].join(' ')).includes(q))return false;
    return !filters.state || ({updated:facts.updated,review:facts.review,near:facts.offerNear,offerNear:facts.offerNear,undated:facts.undated,pending:facts.review&&facts.pending,graceNear:facts.graceNear,expired:facts.expired,special:facts.special,tomorrow:facts.tomorrow})[filters.state]===true;
  }
  function rateAlerts(catalog, now) {
    const facts=[];
    if(!Number.isFinite(now)||catalog.some((x,i)=>{
      const fact=rateFacts(x,now);facts[i]=fact;return !fact.valid;
    }))throw Error('REVIEW_OWNER_POLICY_INVALID');
    const out=[];
    const types=[['offerNear','عروض نسب اقترب انتهاء صلاحيتها'],['review','نسب دخلت فترة المراجعة ولم تؤكد بعد'],['graceNear','نسب اقترب انتهاء فترة مراجعتها'],['expired','نسب انتهت فترة مراجعتها دون اعتماد — متوقفة للحسبات الجديدة'],['special','نسب ذات تواريخ انتهاء خاصة خلال هذا الشهر'],['tomorrow','تنبيه للمالك: نسب غير مؤكدة تنتهي فترة مراجعتها غداً (اليوم العاشر)']];
    for(const [kind,label] of types){const rows=catalog.filter((x,i)=>facts[i][kind]);if(rows.length)out.push({kind,label,keys:rows.map(x=>x.key),banks:new Set(rows.map(x=>x.bankId||x.bank)).size});}
    return out;
  }

  function install(w) {
    const d = w.document;
    let layer = null, panel = null, status = null, view = '', mountedToken = '', generation = 0, oldFocus = null;
    let prepared = null, preparedToken = '', preparedPending=false, preparedAt=0, registeredDesktop = null, bellCount = null, bellBusy = false, bellAt = 0, started = false;
    let rows = [], selected = new Map(), filters = {}, nextOffset = null, resultSerial = 0, rateSerial = 0, alertSerial = 0;
    let printFrame = null, busyWrite = false, controls = {}, resultHost, summary, nextButton, selectedCount;
    const entryNodes = new Set(), rateDrafts = new Map();
    let rateFilters={}, rateRender=null, groupUncertain=false, onlineTimer=null, onlineBusy=false, onlineToken='', pulsePending=false, syncTimer=null, syncBusy=false, syncAgain=false;
    let statusTimer=null, directoryAt=0, directoryRevision=null;
    let lastCatalog=[], lastDirectory=null, directorySerial=0, groupDrafts=new Map(), noticesHost=null, failedRead=false, ownerChannel=null, channelToken='', seenNonces=new Set();
    function closeChannel(){ownerChannel?.close();ownerChannel=null;channelToken='';seenNonces.clear();}
    function channel(){
      if(!owner()){closeChannel();return;}const t=token();if(ownerChannel&&channelToken===t)return;closeChannel();
      if(typeof w.BroadcastChannel!=='function'||typeof w.crypto?.randomUUID!=='function')return;
      channelToken=t;ownerChannel=new w.BroadcastChannel('f99r107-owner-invalidate');
      ownerChannel.onmessage=ev=>{if(!owner()||token()!==t){closeChannel();return;}const v=ev.data;
       if(!v||v.type!=='invalidate'||typeof v.nonce!=='string'||!/^[0-9a-f-]{36}$/i.test(v.nonce)||Object.keys(v).length!==2||seenNonces.has(v.nonce))return;
       if(seenNonces.size>200)seenNonces.clear();seenNonces.add(v.nonce);core().invalidate();w.dispatchEvent(new w.CustomEvent('f99r107:rates-changed',{detail:{origin:'broadcast'}}));
      };
    }
    function broadcast(ev){channel();if(!ownerChannel||ev?.detail?.origin==='broadcast')return;const nonce=w.crypto.randomUUID();seenNonces.add(nonce);ownerChannel.postMessage({type:'invalidate',nonce});}

    function fingerprint(item){return JSON.stringify([item.source?.revision,item.source?.hash,item.source?.config_hash,item.scope,item.periodEnabled,item.periodClosedCycle,item.confirmed,item.confirmedAt,item.review_start,item.grace_until,item.reviewOverride,item.enabled,item.stopped,item.status,item.effectiveExpiry]);}
    function captureDrafts(){
      if(view!=='rates'||!panel)return;
      for(const card of panel.querySelectorAll('[data-rate-key]')){
        const key=card.dataset.rateKey;
        if(card.dataset.dirty==='1')rateDrafts.set(key,{fingerprint:card.dataset.fingerprint,fields:Array.from(card.querySelectorAll('input,select'),n=>({value:n.value,checked:n.checked})),details:Array.from(card.querySelectorAll('details'),n=>n.open)});
      }
    }
    function restoreDraft(card,item){
      card.dataset.fingerprint=fingerprint(item);
      const draft=rateDrafts.get(item.key);
      if(draft){Array.from(card.querySelectorAll('input,select')).forEach((n,i)=>{if(draft.fields[i]){n.value=draft.fields[i].value;n.checked=draft.fields[i].checked;}});Array.from(card.querySelectorAll('details')).forEach((n,i)=>{n.open=!!draft.details[i];});card.querySelector('select')?.dispatchEvent(new w.Event('change'));card.dataset.dirty='1';
       if(draft.fingerprint!==fingerprint(item)){
        card.dataset.stale='1';card.dataset.fingerprint=draft.fingerprint;card.append(node('p','تغير السجل مركزيًا. احتُفظ بمدخلاتك غير المحفوظة؛ لا تحفظ قبل مراجعة القيم الحالية.','f99ro107-note'));
        button(card,'راجعت القيم الحالية — إعادة تحقق مع الاحتفاظ بالمدخلات',()=>{card.dataset.stale='0';card.dataset.fingerprint=fingerprint(item);draft.fingerprint=fingerprint(item);message('أعد التحقق من مدخلات المسودة والإجراء المطلوب قبل الحفظ.');});
       }
      }
      const dirty=()=>{card.dataset.dirty='1';captureDrafts();};card.addEventListener('input',dirty);card.addEventListener('change',dirty);
    }
    function isDashboard(){return owner()&&!d.hidden&&d.getElementById('ownerHub')?.classList.contains('active');}
    function stopOnline(){if(onlineTimer!=null)w.clearTimeout(onlineTimer);onlineTimer=null;onlineToken='';if(syncTimer!=null)w.clearTimeout(syncTimer);syncTimer=null;}
    async function pollOnline(freshDirectory=false){
      onlineTimer=null;if(!isDashboard()){stopOnline();return;}const t=token();if(onlineBusy)return;
      onlineBusy=true;onlineToken=t;
      try{
        const c=core();if(!Number.isFinite(c.now()))await ready(t);check(t);
        const previous=c.revision(),version=await c.owner('version',{});check(t);
        if(version.revision!==previous){c.invalidate();w.dispatchEvent(new w.CustomEvent('f99r107:rates-changed',{detail:{origin:'realtime',revision:version.revision}}));}
        else {
          // The catalog revision need not change when native registration adds an empty lender.
          // Reuse this one visibility-scoped loop; never refetch the catalog on an unchanged revision.
          const nativeRevision=version.directoryRevision;
          if(nativeRevision!=null&&(typeof nativeRevision!=='string'||!nativeRevision.trim()))throw Error('REVIEW_DIRECTORY_INVALID');
          const directoryChanged=nativeRevision!=null?nativeRevision!==directoryRevision:freshDirectory||Date.now()-directoryAt>=4500;
          if(!busyWrite&&!syncBusy&&directoryChanged)await readDirectory(c,t);
          lastCatalog=c.catalog();paintNotices();if(view==='rates'&&!busyWrite&&!syncBusy&&lastDirectory)rateRender?.(lastCatalog);
        }
        if(version.revision===previous&&(!noticesHost||failedRead)){lastCatalog=c.catalog();paintNotices();}
      }catch(e){if(owner()&&token()===t){failedRead=true;paintNoticeError(e);}}
      finally{onlineBusy=false;if(isDashboard()&&token()===t){const fresh=pulsePending,delay=fresh?0:5000;pulsePending=false;onlineTimer=w.setTimeout(()=>pollOnline(fresh),delay);}}
    }
    function startOnline(){if(!isDashboard()||onlineBusy||onlineTimer!=null)return;void pollOnline();}
    function noticeMount(){
      // Move the original live notice node, including its own actions, into the rates view.
      const reviewSlot=layer?.querySelector('[data-owner101-review-slot]');
      const anchor=d.getElementById('f78-owner-alert-bell');
      const host=reviewSlot||d.querySelector('#f99od13-desktop .f99od13-head')||anchor?.parentElement||d.querySelector('#ownerHub .owner-hero');
      if(!host)return null;
      let n=noticesHost||host.querySelector('[data-review107-notices]');if(!n){n=node('div',null,'f99ro107-dashboard-notices');n.dataset.review107Notices='1';n.setAttribute('aria-label','تنبيهات النسب للمالك');}
      if(n.parentNode!==host)host.append(n);noticesHost=n;return n;
    }
    function paintNoticeError(e){const host=noticeMount();if(!host)return;host.replaceChildren();const b=button(host,'تنبيهات النسب — تعذر التحقق: '+String(e?.message||e),()=>open('rates'));b.dataset.error='true';}
    function paintNotices(){
      if(!owner())return;const host=noticeMount();if(!host)return;
      try{const alerts=rateAlerts(lastCatalog,core().now());failedRead=false;host.replaceChildren();
       for(const a of alerts){const b=button(host,a.label+' — '+a.keys.length+' نسبة لدى '+a.banks+' جهة',()=>open('rates',{keys:a.keys,state:a.kind==='review'?'pending':a.kind}));b.dataset.rateAlert=a.kind;b.dataset.rateKeys=JSON.stringify(a.keys);}
       if(!alerts.length)host.append(node('span','لا توجد تنبيهات نسب معلقة وفق ساعة المركزية.','f99ro107-note'));
      }catch(e){failedRead=true;paintNoticeError(e);}
    }
    async function syncRates(){
      syncTimer=null;if(!owner())return;if(syncBusy||busyWrite){syncAgain=true;return;}
      syncBusy=true;const t=token();
      try{prepared=null;await ready(t);check(t);lastCatalog=core().catalog();paintNotices();
       if(view==='rates')await buildRates(false);
       if(view==='alerts')await loadAlerts(true);
       void refreshBell(true);
      }catch(e){if(owner()&&token()===t){failedRead=true;paintNoticeError(e);if(view==='rates'){for(const b of panel?.querySelectorAll('[data-rate-key] button')||[])b.disabled=true;}error(e);}}
      finally{syncBusy=false;if(syncAgain&&!busyWrite){syncAgain=false;queueSync();}}
    }
    function queueSync(){if(!owner())return;captureDrafts();prepared=null;lastDirectory=null;directorySerial++;if(syncTimer==null)syncTimer=w.setTimeout(syncRates,60);}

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
      if (!c || !['now','revision','invalidate','refreshCatalog','prepare','catalog','evaluate','owner'].every(k => typeof c[k] === 'function')) throw Error('CORE_NOT_READY');
      return c;
    }
    async function readDirectory(c,t) {
      if(typeof c.group!=='function')throw Error('CORE_NOT_READY');
      const serial=++directorySerial;const raw=await c.group('directory',{});check(t);
      if(serial!==directorySerial)throw Error('REVIEW_POLICY_CHANGED');
      directoryGroups(raw,c.catalog());const r=raw?.ok===true&&raw.data?raw.data:raw;
      if(r.directoryRevision!=null&&(typeof r.directoryRevision!=='string'||!r.directoryRevision.trim()))throw Error('REVIEW_DIRECTORY_INVALID');
      lastDirectory=raw;directoryRevision=r.directoryRevision??null;directoryAt=Date.now();return raw;
    }
    async function ready(t) {
      if (!prepared || preparedToken !== t) {
        preparedToken = t;preparedPending=true;
        const c = core();
        prepared = Promise.resolve().then(() => c.prepare()).then(async r => {
          check(t); if (r?.ok === false) throw Error(r.reason || 'CORE_NOT_READY'); await readDirectory(c,t);preparedAt=Date.now();return c;
        });
      }
      try { const c = await prepared; check(t);preparedPending=false;return c; }
      catch (e) { if (preparedToken === t) { prepared = null; preparedToken = '';preparedPending=false;preparedAt=0; } throw e; }
    }
    async function call(action, payload) {
      const t = fence(), c = await ready(t); check(t);
      const r = await c.owner(action, payload); check(t); return r;
    }
    function node(tag, value, cls) { const n = d.createElement(tag); if (value != null) n.textContent = String(value); if (cls) n.className = cls; return n; }
    function message(value, error = false, transient = false) {
      if(statusTimer!=null)w.clearTimeout(statusTimer);statusTimer=null;
      if (!status?.isConnected)return;
      status.textContent=value;status.dataset.error=String(error);status.hidden=!value;
      if(transient){const target=status,seq=generation;statusTimer=w.setTimeout(()=>{statusTimer=null;if(seq===generation&&status===target&&target.isConnected){target.textContent='';target.hidden=true;}},8000);}
    }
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
      captureDrafts();if(statusTimer!=null)w.clearTimeout(statusTimer);statusTimer=null;rateRender=null;generation++; resultSerial++; rateSerial++; alertSerial++;
      layer?.remove(); layer = panel = status = null; view = ''; mountedToken = ''; rows = []; selected.clear(); filters = {}; controls = {};
      if(noticesHost&&!noticesHost.isConnected&&owner())noticeMount();
      printFrame?.remove(); printFrame = null;
      if (owner() && oldFocus?.isConnected) oldFocus.focus?.({preventScroll:true}); oldFocus = null;
    }
    function resetSession() {
      stopOnline();closeChannel();rateDrafts.clear();groupDrafts.clear();groupUncertain=false;lastDirectory=null;directorySerial++;lastCatalog=[];noticesHost?.remove();noticesHost=null;close();rateDrafts.clear(); prepared = null; preparedToken = ''; bellCount = null; bellAt = 0;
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
        if(id==='alerts'){b.dataset.reviewAlert='1';entryNodes.add(b);updateBells();}
      }
      box.append(nav, node('p','مخصص للمالك • كل الجهات والمنتجات والشرائح من المصدر الحالي • حفظ المهلة لا يؤكد النسبة • العروض المؤكدة تبقى محفوظة • لا إصدار أكواد.', 'f99ro107-note'));
      if(which==='rates'){const slot=node('div');slot.dataset.owner101ReviewSlot='';box.append(slot);noticeMount();}
      status = node('p','جاري القراءة من المركزية…','f99ro107-status'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite'); box.append(status);
      panel = node('main', null, 'f99ro107-body'); box.append(panel); d.body.append(layer);
      layer.addEventListener('keydown',trap); layer.addEventListener('click', ev => { if (ev.target === layer) close(); }); head.querySelector('button').focus();
      return generation;
    }
    async function open(which = 'rates', preset = null) {
      const seq = shell(which), t = mountedToken;
      try {
        // A dashboard startup and immediate panel open share the same central read.
        // Older reads or invalidated authority still require a fresh catalog/directory.
        if(preparedToken!==t||!preparedPending&&(Date.now()-preparedAt>=4500||!Number.isFinite(core().now())))prepared=null;
        await ready(t); if (seq !== generation) return;
        if (which !== 'alerts') void refreshBell(true);
        if (which === 'snapshots') { buildSnapshots(preset); await loadSnapshots(true); }
        else if (which === 'alerts') await loadAlerts(true);
        else {rateFilters={...(preset||{})};await buildRates(false);}
      } catch (e) { if (seq === generation) error(e); }
    }
    async function readCatalog(force=false) {
      const t=fence(),c=core();
      if(force){prepared=null;await c.refreshCatalog();check(t);await readDirectory(c,t);prepared=Promise.resolve(c);preparedToken=t;}
      else await ready(t);check(t);
      const catalog=c.catalog();check(t);
      if(!Array.isArray(catalog)||catalog.some(x=>!x?.key))throw Error('INVALID_PAGE');
      const groups=directoryGroups(lastDirectory,catalog);if(force)groupUncertain=false;lastCatalog=catalog;paintNotices();return {c,catalog,t,groups};
    }
    async function buildRates(force=true) {
      captureDrafts();const serial=++rateSerial,seq=generation;
      let {c,catalog,t,groups}=await readCatalog(force);
      if(serial!==rateSerial||seq!==generation)return;
      if(rateRender){rateRender(catalog);return;}
      panel.replaceChildren();const tools=node('div',null,'f99ro107-filters');panel.append(tools);
      const query=field(tools,'بحث في السجل / البنك / المنتج / الشريحة','search',rateFilters.query||'');
      const bank=field(tools,'البنك / جهة التمويل','select'),pkg=field(tools,'المنتج','select'),product=field(tools,'نوع التمويل','select'),state=field(tools,'حالة النسبة','select');
      const bankOptions=()=>Array.from(new Map(groups.map(x=>[x.bankId,x.bank])),([id,name])=>[id,name+' — '+id]);
      options(bank,bankOptions(),'كل الجهات');
      options(pkg,[...new Set(catalog.map(x=>String(x.packageKey||'')).filter(Boolean))].map(x=>[x,reviewProductName(x)]),'كل المنتجات');
      options(product,[['personal',financeName('personal')],['mortgage',financeName('mortgage')]],'كل أنواع التمويل');
      options(state,[['updated','المحدثة والمؤكدة'],['review','تحت المراجعة'],['near','اقترب انتهاء العرض'],['undated','غير مرتبطة بتاريخ انتهاء'],['pending','تحت المراجعة وغير مؤكدة'],['graceNear','اقترب انتهاء فترة المراجعة'],['expired','انتهت فترة المراجعة دون اعتماد'],['special','انتهاء خاص خلال الشهر'],['tomorrow','تنتهي فترة المراجعة غداً — اليوم العاشر']],'كل الحالات');
      bank.value=rateFilters.bank||'';pkg.value=rateFilters.pkg||'';product.value=rateFilters.product||'';state.value=rateFilters.state||'';
      button(tools,'إعادة قراءة الكتالوج',async()=>{message('جاري إعادة القراءة من المركزية…');await buildRates(true);message('تم تحديث الكتالوج ودليل الجهات من المركزية.',false,true);});
      if(rateFilters.keys?.length)button(tools,'إلغاء حصر مفاتيح التنبيه',()=>{delete rateFilters.keys;state.value='';return render();});
      const count=node('p',null,'f99ro107-note'),host=node('section',null,'f99ro107-rates');host.dataset.groupDirectory='1';panel.append(count,host);
      const render=(incoming=null)=>{
       if(Array.isArray(incoming)){catalog=incoming;groups=directoryGroups(lastDirectory,catalog);options(bank,bankOptions(),'كل الجهات');options(pkg,[...new Set(catalog.map(x=>String(x.packageKey||'')).filter(Boolean))].map(x=>[x,reviewProductName(x)]),'كل المنتجات');}
       if(!owner())return resetSession();check(t);captureDrafts();
       rateFilters={...rateFilters,query:query.value,bank:bank.value,pkg:pkg.value,product:product.value,state:state.value};
       const now=c.now();if(!Number.isFinite(now))throw Error('REVIEW_OWNER_POLICY_INVALID');
       const focus=d.activeElement, focusCard=focus?.closest?.('[data-rate-key]'),focusIndex=focusCard?Array.from(focusCard.querySelectorAll('input,select,button')).indexOf(focus):-1;
       const selection=focus?.selectionStart,selectionEnd=focus?.selectionEnd,scroll=layer.scrollTop;
       const oldGroups=new Map(Array.from(host.children,n=>[n.dataset.groupKey,n]));
       const visible=groups.filter(g=>{
        if(rateFilters.bank&&g.bankId!==rateFilters.bank||rateFilters.product&&g.product!==rateFilters.product)return false;
        const matches=g.rows.some(x=>rateMatches(x,rateFacts(x,now),rateFilters));
        if(rateFilters.keys?.length||rateFilters.state||rateFilters.pkg)return matches;
        return !rateFilters.query||normalize(g.bank+' '+g.bankId+' '+financeName(g.product)).includes(normalize(rateFilters.query))||matches;
       });
       const references=catalog.filter(x=>unlinkedReference(x)&&rateMatches(x,rateFacts(x,now),rateFilters));
       const wanted=new Set(visible.map(g=>groupKey(g.bankId,g.product)));for(const n of Array.from(host.children))if(!wanted.has(n.dataset.groupKey))n.remove();
       count.textContent=visible.length+' نطاق جهة ونوع تمويل من الدليل المركزي — '+catalog.length+' سجل نسبة؛ وقت الخادم: '+when(new Date(now).toISOString());
       for(const group of visible){
        const key=groupKey(group.bankId,group.product),old=oldGroups.get(key);
        const matching=group.rows.filter(x=>rateMatches(x,rateFacts(x,now),rateFilters));
        const stamp=JSON.stringify([group.bank,group.rows.length,matching.map(x=>[x.key,fingerprint(x),rateFacts(x,now).state]),busyWrite,groupUncertain,rateFilters]);
        if(old&&old.dataset.groupFingerprint===stamp&&old.dataset.uncertain!=='1')continue;
        const card=node('article',null,'f99ro107-card');card.dataset.groupKey=key;card.dataset.bankId=group.bankId;card.dataset.product=group.product;card.dataset.groupFingerprint=stamp;host.append(card);
        card.append(node('h3',group.bank+' — '+financeName(group.product)));
        kv(card,[['هوية الجهة المركزية',group.bankId],['نوع التمويل',financeName(group.product)],['إجمالي الشرائح في هذا النطاق',group.rows.length]]);
        card.append(node('p','الإجراء الجماعي يخص الجهة وهويتها ونوع التمويل فقط، لا نتائج البحث. العدد المؤهل يؤكده الخادم قبل التنفيذ. يمكن إنهاء المراجعة مبكرًا بزر اعتماد النسب نفسه.','f99ro107-note'));
        const grace=node('details');grace.append(node('summary','إعداد فترة المراجعة — أيام / تاريخ'));card.append(grace);
        const settings=node('div',null,'f99ro107-filters');grace.append(settings);
        const draft=groupDrafts.get(key)||{mode:'days',days:'',until:'',open:false};grace.open=old?.querySelector('[data-group-settings]')?.open??draft.open;grace.dataset.groupSettings='1';
        const mode=field(settings,'طريقة تحديد فترة المراجعة','select');mode.dataset.groupMode='1';options(mode,[['days','عدد أيام'],['date','تاريخ انتهاء — نهاية اليوم السعودي']]);mode.value=draft.mode;
        const days=field(settings,'عدد الأيام','number',draft.days);days.min='1';days.step='1';days.dataset.groupDays='1';
        const until=field(settings,'تاريخ الانتهاء — السعودية','date',draft.until);until.dataset.groupUntil='1';
        const remember=()=>{days.parentElement.hidden=mode.value!=='days';until.parentElement.hidden=mode.value!=='date';groupDrafts.set(key,{mode:mode.value,days:days.value,until:until.value,open:grace.open});};
        for(const n of [mode,days,until]){n.addEventListener('input',remember);n.addEventListener('change',remember);}grace.addEventListener('toggle',remember);remember();
        const actions=node('div',null,'f99ro107-actions');actions.dataset.groupActions='1';card.append(actions);
        const confirm=button(actions,'اعتماد النسب وإنهاء المراجعة',()=>saveGroup(card,group,groupPayload(group.bankId,group.product,'confirm')),'f99ro107-primary');confirm.dataset.groupOp='confirm';
        const reopen=button(actions,'تفعيل فترة المراجعة',()=>saveGroup(card,group,groupPayload(group.bankId,group.product,'reopen',{mode:mode.value,days:days.value,until:until.value})));reopen.dataset.groupOp='reopen';
        if(!group.rows.length){card.append(node('p','لا توجد شرائح لهذه الجهة ضمن نوع التمويل المحدد؛ الجهة موجودة في الدليل المركزي.','f99ro107-note'));confirm.disabled=reopen.disabled=true;}
        if(matching.length){const individual=node('details');individual.dataset.individualTools='1';individual.open=old?.querySelector('[data-individual-tools]')?.open||false;individual.append(node('summary','أدوات المالك الفردية — '+matching.length+' شريحة مطابقة'));card.append(individual);
         for(const item of matching){renderRate(individual,item,{...item,state:rateFacts(item,now).state});restoreDraft(individual.lastElementChild,item);}
        }
        if(busyWrite||groupUncertain)for(const b of card.querySelectorAll('button'))b.disabled=true;
        if(old){old.before(card);old.remove();}
        if(focusCard&&focusIndex>=0){const next=Array.from(card.querySelectorAll('[data-rate-key]')).find(n=>n.dataset.rateKey===focusCard.dataset.rateKey);const target=next&&Array.from(next.querySelectorAll('input,select,button'))[focusIndex];target?.focus({preventScroll:true});try{target?.setSelectionRange(selection,selectionEnd);}catch(_){} }
       }
       const oldReferences=panel.querySelector('[data-unlinked-references]');
       const referenceStamp=JSON.stringify([references.map(x=>[x.key,fingerprint(x),rateFacts(x,now).state]),busyWrite,groupUncertain,rateFilters]);
       if(!references.length)oldReferences?.remove();
       else if(!oldReferences||oldReferences.dataset.referenceFingerprint!==referenceStamp||oldReferences.querySelector('[data-uncertain="1"]')){
        const section=node('section',null,'f99ro107-rates');section.dataset.unlinkedReferences='1';section.dataset.referenceFingerprint=referenceStamp;
        section.append(node('h3','سجلات مرجعية غير مرتبطة بجهة'));
        const individual=node('details');individual.dataset.individualTools='1';individual.open=oldReferences?.querySelector('[data-individual-tools]')?.open||false;
        individual.append(node('summary','أدوات المالك الفردية — '+references.length+' سجل مرجعي'));section.append(individual);
        for(const item of references){renderRate(individual,item,{...item,state:rateFacts(item,now).state});restoreDraft(individual.lastElementChild,item);}
        if(busyWrite||groupUncertain)for(const b of section.querySelectorAll('button'))b.disabled=true;
        if(oldReferences){oldReferences.before(section);oldReferences.remove();}else panel.append(section);
        if(focusCard&&focusIndex>=0){const next=Array.from(section.querySelectorAll('[data-rate-key]')).find(n=>n.dataset.rateKey===focusCard.dataset.rateKey);const target=next&&Array.from(next.querySelectorAll('input,select,button'))[focusIndex];target?.focus({preventScroll:true});try{target?.setSelectionRange(selection,selectionEnd);}catch(_){} }
       }
       layer.scrollTop=scroll;
       if(!visible.length&&!references.length)host.append(node('p',groups.length?'لا توجد جهات مطابقة لعوامل البحث.':'الدليل المركزي لا يحتوي جهات تمويل حاليًا.'));
       // Rendering is not an operation result: do not overwrite success, changed or error messages.
      };
      query.addEventListener('input',()=>render());for(const n of [bank,pkg,product,state])n.addEventListener('change',()=>render());rateRender=render;render();message('');
    }
    function repaintAfterWrite(){rateRender?.();}
    async function saveGroup(card,group,payload) {
      if(busyWrite)return message('انتظر نتيجة الإجراء الحالي؛ لم يرسل إجراء ثانٍ.',true);
      if(groupUncertain||card.dataset.uncertain==='1')throw Error('راجع النسب المركزية أولاً قبل إعادة أي إجراء ملتبس.');
      const t=fence(),seq=generation,c=await ready(t);check(t);
      if(seq!==generation||busyWrite)return;
      busyWrite=true;let applying=false;
      const buttons=Array.from(panel.querySelectorAll('button'),b=>[b,b.disabled]);buttons.forEach(([b])=>{b.disabled=true;});
      try {
        message('جاري معاينة الشرائح المؤهلة في المركزية…');
        const preview=groupResult(await c.group('preview',{...payload}),true);check(t);if(seq!==generation)return;
        if(!preview.count)return message('لا توجد شرائح مؤهلة لهذا الإجراء؛ لم يرسل أي تنفيذ.');
        const period=payload.op!=='reopen'?'':payload.mode==='days'?'\nالمهلة: '+payload.days+' يومًا.':'\nالمهلة: حتى نهاية '+payload.until+' بتوقيت السعودية.';
        const label=payload.op==='confirm'?'اعتماد النسب وإنهاء المراجعة':'تفعيل فترة المراجعة';
        if(!w.confirm(label+'\nالجهة: '+group.bank+'\nالهوية المركزية: '+group.bankId+'\nنوع التمويل: '+financeName(group.product)+'\nعدد الشرائح المؤهلة المتأثرة: '+preview.count+period+'\nلا تتغير النسب أو الصلاحيات، ولا تُعاد الشرائح الموقوفة يدويًا.\nهل تؤكد التنفيذ؟'))return message('أُلغي الإجراء بعد المعاينة؛ لم يرسل أي تنفيذ.');
        check(t);if(seq!==generation)return;applying=true;
        message('جاري تنفيذ الإجراء المؤكد في المركزية…');
        const result=groupResult(await c.group('apply',{...payload,token:preview.token}));check(t);if(seq!==generation)return;
        prepared=null;await buildRates(true);await refreshBell(true);
        if(seq===generation)message('أكدت المركزية '+label+' لدى '+group.bank+' — '+financeName(group.product)+'؛ عدد الشرائح: '+result.count+'. بقيت لوحة المالك مفتوحة ولم تتغير النسب أو الحسبات السابقة.',false,true);
      }catch(e){
        if(seq===generation){if(/OWNER/.test(String(e?.message)))error(e);else if(applying){groupUncertain=true;card.dataset.uncertain='1';prepared=null;message('تعذر تأكيد نتيجة التنفيذ؛ أعد قراءة المركزية قبل أي إجراء جديد. '+(REASONS[e?.message]||String(e?.message||e)),true);}else error(e);}
      }finally{busyWrite=false;if(seq===generation){buttons.forEach(([b,disabled])=>{if(b.isConnected)b.disabled=disabled;});repaintAfterWrite();}if(syncAgain){syncAgain=false;queueSync();}}
    }
    function renderRate(host, item, raw) {
      const state = raw && typeof raw === 'object' ? raw : {status:raw};
      const deadline = state.grace_until ? dayKey(zoned(state.grace_until)-1) : state.until ?? state.deadline ?? state.policy?.until;
      const expiry = state.effectiveExpiry ?? state.expiryOverride ?? state.noticeExpiry ?? state.expiry ?? item.expiry;
      const rawStatus = state.state ?? state.status ?? state.reason;
      const statusLabel = {active:'نشطة وفق السياسة',review:'تحت المراجعة — نتيجة إرشادية',stopped:'متوقفة عن الاحتساب'}[rawStatus] || rawStatus;
      const card = node('article',null,'f99ro107-card'); card.dataset.rateKey = String(item.key);card.dataset.rateState=rawStatus;host.append(card);
      card.append(node('h3',item.label || item.key));
      kv(card,[['البنك',item.bank],['المنتج / الباقة',reviewProductName(item.packageKey)],['الشريحة',item.segment],['فترة مراجعة النسبة',item.periodEnabled===true?'مفعلة':item.periodEnabled===false?'معطلة':'غير موثقة'],['مفتاح السجل',item.key],['النسبة الحالية (قراءة فقط)',item.rate == null ? null : text(item.rate) + '%'],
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
      if(typeof item.periodEnabled==='boolean')button(actions,item.periodEnabled?'تعطيل فترة مراجعة هذه النسبة':'تفعيل فترة مراجعة هذه النسبة',()=>saveRate(card,{key:item.key,op:'period',periodEnabled:!item.periodEnabled}));
      button(actions,'حفظ / تقصير / تمديد المهلة فقط',() => saveRate(card,ratePayload(item.key,'grace',{mode:mode.value,days:days.value,until:until.value})), 'f99ro107-primary');
      button(actions,'إيقاف هذه النسبة فورًا',() => saveRate(card,ratePayload(item.key,'stop')), 'f99ro107-danger');
      if(item.stopped===true){
        button(actions,'رفع الإيقاف دون تأكيد النسبة',() => saveRate(card,ratePayload(item.key,'resume')));
        card.append(node('p','رفع الإيقاف لا يؤكد النسبة ولا يعدلها أو يعدل صلاحيتها. تفعيل المهلة إجراء منفصل؛ السماح بالاحتساب تحدده السياسة الحالية.','f99ro107-note'));
      }
      if(['active','review'].includes(rawStatus)&&item.confirmed===true)button(actions,'إعادة النسبة للتحقق دون تغييرها',() => saveRate(card,ratePayload(item.key,'reverify')));
      const metadata = node('details'); metadata.append(node('summary','تأكيد أو تحديث صريح — بيانات النسبة')); card.append(metadata);
      metadata.append(node('p','حفظ النسبة أو صلاحيتها يكتب المصدر الأصلي مباشرة ولا يؤكدها تلقائيًا. التأكيد إجراء مستقل للسجل الحالي فقط؛ التاريخ الجديد لا يُحفظ ضمن التأكيد. لن تتغير مبالغ أو حقوق العروض المؤكدة السابقة.'));
      const rateInput=field(metadata,'تعديل النسبة في المصدر الأصلي — حفظ مستقل لا يؤكد النسبة','number',item.rate==null?'':String(item.rate));rateInput.step='any';rateInput.min='0';rateInput.max='30';
      const writable=Array.isArray(item.scope?.writable_fields)?item.scope.writable_fields:[];
      rateInput.disabled=!writable.includes('rate');
      const expiryInput = field(metadata,'صلاحية المصدر الجديدة — حتى نهاية اليوم السعودي، حفظ منفصل','date','');
      let scopeAck=null;
      if(item.scope?.expiry_scope==='bank'){scopeAck=field(metadata,'أوافق صراحة أن تاريخ العرض الأصلي مشترك وسيطبق على جميع مفاتيح النسب '+(item.expiry_keys?.length??'غير موثقة')+' في هذا النطاق فقط','checkbox');evidence(metadata,'المفاتيح الدقيقة المشتركة في تاريخ المصدر',item.expiry_keys);}
      const approval = field(metadata,'راجعت السجل الحالي وبيانات صلاحيته وأريد إجراء التأكيد / التحديث المحدد','checkbox');
      const metaActions = node('div',null,'f99ro107-actions'); metadata.append(metaActions);
      button(metaActions,'تأكيد هذا السجل صراحة',() => {
        if (!approval.checked) return message('راجع السجل وحدد الموافقة على التأكيد الصريح.',true);
        if(expiryInput.value&&expiryInput.value!==String(item.expiry||''))return message('احفظ الصلاحية الجديدة في المصدر أولاً ثم أعد مراجعة السجل وتأكيده في إجراء منفصل.',true);
        return saveRate(card,ratePayload(item.key,'confirm'));
      });
      button(metaActions,'حفظ صلاحية المصدر الأصلي دون تأكيد',() => {
        if (!approval.checked || !expiryInput.value) return message('حدد صلاحية النسبة ووافق على تحديث بياناتها صراحة.',true);
        if(!writable.includes('expiry'))throw Error('NATIVE_FIELD_NOT_WRITABLE');
        const payload={key:item.key,op:'write',fields:{expiry:saudiDay(expiryInput.value)}};
        if(item.scope?.expiry_scope==='bank'){if(!scopeAck?.checked||!Array.isArray(item.expiry_keys)||!item.expiry_keys.length)throw Error('SHARED_DATE_EXACT_SCOPE_ACK_REQUIRED');payload.scope_keys=item.expiry_keys;}
        return saveRate(card,payload);
      });
      const writeButton=button(metaActions,'حفظ النسبة المحددة في المصدر الأصلي دون تأكيد',()=>{
        if(!approval.checked)return message('راجع النسبة الجديدة ووافق صراحة قبل كتابة المصدر الأصلي.',true);
        const raw=digits(rateInput.value).trim();if(!/^\d+(?:\.\d+)?$/.test(raw)||!Number.isFinite(Number(raw))||Number(raw)<0||Number(raw)>30)throw Error('INVALID_NATIVE_RATE');
        if(!writable.includes('rate'))throw Error('NATIVE_FIELD_NOT_WRITABLE');
        return saveRate(card,{key:item.key,op:'write',fields:{rate:Number(raw)}});
      });writeButton.disabled=!writable.includes('rate');
      button(actions,'الحالات المتأثرة لهذه النسبة',() => open('snapshots',{key:item.key}));
      button(actions,'سجل إجراءات هذه النسبة',()=>loadHistory(card,item.key));
      if(!rateFacts(item,core().now()).valid){card.append(node('p','سياسة هذا السجل غير مكتملة؛ جميع إجراءات الحفظ ممنوعة.','f99ro107-note'));for(const b of card.querySelectorAll('button'))b.disabled=true;}
      card.append(node('p','تمديد المهلة لا يؤكد النسبة. الإيقاف الفوري يمنع هذه النسبة وحدها من الحسبات الجديدة، ولا يغيّر أي حسبة سابقة أو نسبة جهة أخرى.','f99ro107-note'));
    }
    async function loadHistory(card,key){
      const t=fence();let offset=0;const events=[];
      for(;;){const page=pageResult(await call('history',{key,offset,limit:PAGE}),offset,PAGE);check(t);events.push(...page.items);if(page.next==null)break;offset=page.next;}
      if(card.isConnected){card.querySelector('[data-rate-history]')?.remove();const h=node('details');h.dataset.rateHistory='1';h.open=true;h.append(node('summary','سجل إجراءات النسبة — '+events.length));evidence(h,'الإجراءات الأصلية الموثقة من SQL',events);card.append(h);}
    }
    async function saveRate(card, payload) {
      if(card.dataset.stale==='1')throw Error('REVIEW_DRAFT_STALE');
      if(groupUncertain||card.dataset.uncertain==='1')throw Error('راجع النسب المركزية أولاً قبل إعادة أي إجراء ملتبس.');
      const item=lastCatalog.find(x=>x.key===payload.key);if(!item?.source)throw Error('REVIEW_SOURCE_IDENTITY_REQUIRED');
      if(!rateFacts(item,core().now()).valid)throw Error('REVIEW_OWNER_POLICY_INVALID');
      if(payload.op==='resume'&&item.stopped!==true)throw Error('STALE');
      if(payload.op==='reverify'&&(item.confirmed!==true||!['active','review'].includes(rateFacts(item,core().now()).state)))throw Error('STALE');
      payload={...payload,expected_revision:item.source.revision,expected_hash:item.source.hash};
      if(payload.op==='write'){if(typeof item.source.config_hash!=='string'||!item.source.config_hash)throw Error('EXACT_NATIVE_CONFIG_HASH_REQUIRED');payload.expected_config_hash=item.source.config_hash;}
      if (busyWrite) return message('انتظر نتيجة الإجراء الحالي؛ لم يرسل إجراء ثانٍ.',true);
      busyWrite = true; const seq = generation;
      const buttons = Array.from(panel.querySelectorAll('button'),b=>[b,b.disabled]); buttons.forEach(([b])=>{b.disabled=true;});
      message('جاري حفظ الإجراء المحدد لهذا السجل فقط…');
      try {
        const response = await call('set',payload), r = response?.data ?? response;
        if (r?.ok !== true) throw Error(r?.reason || 'لم تؤكد المركزية الحفظ؛ لا تفترض نجاحًا محليًا.');
        if (seq !== generation) return;
        const labels = {write:'أكد الخادم حفظ المصدر الأصلي. لم تؤكد النسبة تلقائياً؛ يلزم تأكيد مستقل بعد التحقق.',period:'أكد الخادم تغيير فترة المراجعة فقط — لم تتغير النسبة التمويلية.',grace:'حُفظت المهلة فقط — لم تؤكد النسبة.',stop:'أكد الخادم إيقاف هذه النسبة فورًا.',resume:'أكد الخادم رفع الإيقاف فقط؛ لم تؤكد النسبة ولم تتغير النسبة أو صلاحيتها. تفعيل المهلة إجراء منفصل، وأهلية الاحتساب تحددها السياسة الحالية.',reverify:'أكد الخادم إعادة طلب التحقق فقط؛ لم تتغير النسبة أو صلاحيتها. سجل التأكيد السابق محفوظ للتدقيق؛ تفعيل فترة المراجعة إجراء منفصل، والحالة وأهلية الاحتساب تحددهما السياسة الحالية.',confirm:'أكد الخادم التأكيد الصريح.',update:'أكد الخادم تحديث بيانات الصلاحية.'};
        const resultText = labels[payload.op];
        card.dataset.dirty='0';rateDrafts.delete(payload.key);prepared = null; await buildRates(true); await refreshBell(true);
        if (seq === generation) message(resultText + ' لم تتغير الحسبات السابقة. تظهر الحالات المتأثرة في سجل التنبيهات.',false,true);
      } catch(e) {
        if (seq === generation) {
          if (/OWNER/.test(String(e?.message))) error(e);
          else {card.dataset.uncertain='1';message('تعذر تأكيد نتيجة الإجراء؛ قد يكون حُفظ في المركزية. أعد قراءة النسب والتنبيهات فقط قبل أي حفظ آخر. ' + (REASONS[e?.message] || String(e?.message || e)),true);}
        }
      } finally { busyWrite = false; if (seq === generation) {buttons.forEach(([b,disabled])=>{if(b.isConnected)b.disabled=disabled;});repaintAfterWrite();}if(syncAgain){syncAgain=false;queueSync();} }
    }
    function buildSnapshots(preset) {
      panel.replaceChildren(); const form = node('form',null,'f99ro107-filters'); panel.append(form); controls = {};
      controls.code = field(form,'الكود','search'); controls.client = field(form,'اسم العميل أو الجوال المسجل (اختياري)','search');
      controls.from = field(form,'من تاريخ الحسبة — السعودية','date'); controls.to = field(form,'إلى تاريخ الحسبة — السعودية','date');
      controls.bank = field(form,'البنك / الجهة (يشمل الجهات المؤرشفة)','search');
      controls.rank = field(form,'ترتيب الترشيح المحفوظ (اختياري)','number'); controls.rank.min='1'; controls.rank.step='1';
      if (preset?.bank) controls.bank.value = preset.bank;
      if(preset?.key){const exact=node('input');exact.type='hidden';exact.value=preset.key;form.append(exact);controls.key=exact;form.append(node('span','محصور في مفتاح النسبة المحدد فقط.','f99ro107-note'));}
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
      if(controls.event_id?.value)f.event_id=controls.event_id.value;if(controls.key?.value)f.key=controls.key.value;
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
        const kind=a.op??a.kind??a.type??a.reason;
        const unchanged=(a.old_rate??a.before?.rate)===(a.new_rate??a.after?.rate)&&(a.old_expiry??a.before?.expiry)===(a.new_expiry??a.after?.expiry);
        const auditKind=kind==='update'&&unchanged?(a.before?.confirmed===true&&a.after?.confirmed===false&&a.after?.verificationRequired===true?'reverify':a.before?.stopped===true&&a.after?.stopped===false?'resume':kind):kind;
        const label={update:'تحديث النسبة / الصلاحية',stop:'إيقاف النسبة',resume:'رفع الإيقاف دون تأكيد النسبة',reverify:'إعادة النسبة للتحقق دون تغييرها',expiry:'انتهاء النسبة',expired:'انتهاء النسبة'}[auditKind]||text(kind);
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
      addEntry(d.querySelector('#f76-modal .f76-header'),'print-admin107','الحالات المتأثرة — بحث وبرنت','snapshots');
      for(const n of entryNodes)if(!n.isConnected)entryNodes.delete(n);
      updateBells();
    }
    function tick(){
      if(!owner()||(mountedToken&&mountedToken!==token())||(preparedToken&&preparedToken!==token())){if(layer||entryNodes.size||prepared)resetSession();return;}
      if(!d.hidden){register();channel();startOnline();}else stopOnline();
    }
    function boot(){
      if(started)return;started=true;register();channel();startOnline();
      const hub=d.getElementById('ownerHub');
      if(hub&&typeof w.MutationObserver==='function')new w.MutationObserver(tick).observe(hub,{attributes:true,attributeFilter:['class','aria-hidden']});
      // Auth/DOM are event-driven; authoritative owner version checks are private and visibility-scoped.
      d.addEventListener('click',()=>w.requestAnimationFrame(tick),true);
    }
    w.F99OwnerReviewRates107=(preset=null)=>open('rates',preset);w.F99OwnerReviewSnapshots107=()=>open('snapshots');w.F99OwnerReviewAlerts107=()=>open('alerts');
    w.addEventListener('f99owner:mounted',()=>{register();channel();startOnline();void refreshBell(true);});w.addEventListener('f99owner:destroyed',resetSession);
    w.addEventListener('f99r107:rates-changed',ev=>{if(!owner())return;broadcast(ev);queueSync();});w.addEventListener('focus',startOnline);
    w.addEventListener('f99r107:online-pulse',()=>{
      if(!isDashboard())return;if(onlineBusy){pulsePending=true;return;}
      if(onlineTimer!=null)w.clearTimeout(onlineTimer);onlineTimer=null;void pollOnline(true);
    });
    w.addEventListener('pagehide',resetSession);d.addEventListener('visibilitychange',tick);
    if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
    Object.assign(api,{open,close,isOwner:owner,refresh:tick});
  }
  const api={version:'107.4.0-owner-ui',directoryGroups,groupPayload,groupResult,rateFacts,rateMatches,rateAlerts,install,normalize,saudiISO,saudiDay,saudiInput,when,ratePayload,pageResult,snapshot,resultRows,snapshotFields,printable,collectPages};
  return api;
});
