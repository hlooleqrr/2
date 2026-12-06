/* FINO99 Reports97 — scope 1: owner code usage report only.
 * Integration: see integration.patch / INTEGRATION.md in this delivery folder.
 * Reads f99v76_owner_code_print / f99v76_owner_used_codes plus the reviewed
 * f99r97_owner_usage_evidence supplemental source (required before deployment)
 * through the ORIGINAL lexical admin wrapper supplied by the report hook.
 * No finance math, writes, client storage, external images, or raw JSON exports.
 */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (!root.F99Usage97) root.F99Usage97 = api;
})(typeof window !== 'undefined' ? window : globalThis, function (w) {
  'use strict';
  const ABSENT = 'غير مسجل';
  const RP = 'f99v76_owner_code_print', RC = 'f99u_list';
  const OWN = (x,k) => x != null && Object.prototype.hasOwnProperty.call(x,k);
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const arr = x => Array.isArray(x) ? x : [];
  const present = x => x !== null && x !== undefined && x !== '';
  const escape = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pick = (x, names) => {for (const k of names) if (OWN(x,k) && present(x[k])) return x[k]; return null;};
  const stamp = x => pick(obj(x), ['at','occurred_at','completed_at','recorded_at','created_at','timestamp','time','sent_at','updated_at']);
  // Explicit timezone only. A date/time without an offset must NOT be silently
  // interpreted as the browser timezone and relabelled as Riyadh.
  function epoch(x) {
    if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(x)) return null;
    const n = Date.parse(x.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
    return Number.isFinite(n) ? n : null;
  }
  function redactor(data) {
    const secrets = new Set(), seen = new WeakSet();
    function walk(x, depth=0) {
      if (!x || typeof x !== 'object' || depth > 30 || seen.has(x)) return;
      seen.add(x);
      for (const [k,v] of Object.entries(x)) {
        if (/(?:token|password|secret|authorization|api[_-]?key|device[_-]?(?:id|hash)|request[_-]?id|receipt|session[_-]?hash|sha256|base64)/i.test(k) && typeof v === 'string' && v.length >= 4) secrets.add(v);
        else if (v && typeof v === 'object') walk(v, depth+1);
      }
    }
    walk(data);
    return value => {
      let s = String(value);
      for (const secret of secrets) s = s.split(secret).join('[محجوب للخصوصية]');
      // Reject technical envelopes rather than printing their raw keys/content.
      if (/^\s*[\[{]/.test(s) || /(?:data:|blob:|base64|javascript:)/i.test(s) || /^[A-Za-z0-9+/=_-]{128,}$/.test(s) || /\b(?:p_entry_token|p_token|access_token|refresh_token|token|password|secret|device_hash|request_id|api_key|authorization)\s*[=:]/i.test(s)) return 'نص تقني محجوب للخصوصية';
      s = s.replace(/\bBearer\s+\S+/gi, '[بيانات مصادقة محجوبة]')
        .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,'[بيانات مصادقة محجوبة]')
        .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,'[معرّف تقني محجوب]')
        .replace(/https?:\/\/\S+/gi,'[رابط غير معروض في التقرير]')
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
      return s;
    };
  }
  function context(data) {
    const clean=redactor(data);
    const text = value => {
      if (!present(value)) return ABSENT;
      if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
      if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ABSENT;
      if (typeof value === 'string') return clean(value);
      return 'بيانات مركبة؛ تُعرض الحقول المعروفة فقط';
    };
    const when = value => {
      if (!present(value)) return ABSENT;
      const n=epoch(value);
      if(n === null) return ABSENT;
      return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(n) + ' — توقيت الرياض';
    };
    const kv = pairs => '<dl class="f99u97-kv">' + pairs.map(([k,v])=>'<dt>'+escape(k)+'</dt><dd>'+escape(text(v))+'</dd>').join('')+'</dl>';
    const message = value => '<p>'+escape(value)+'</p>';
    const section = (title,html,id='') => '<section class="f99u97-section"'+(id?' id="'+id+'"':'')+'><h2>'+escape(title)+'</h2>'+html+'</section>';
    return {clean,text,when,kv,message,section};
  }
  const ENUMS = {
    customer_type:{government:'حكومي',private:'قطاع خاص',retired:'متقاعد',military:'عسكري',civilian:'مدني',governmentCivilian:'حكومي مدني',governmentMilitary:'حكومي عسكري'},
    calculation_for:{self:'لنفس صاحب الكود',other:'لشخص آخر'},
    status:{active:'نشطة',expired:'منتهية',closed:'مغلقة',revoked:'ملغاة',ended:'منتهية',blocked:'موقوفة',idle_expired:'انتهت بالخمول'},
    service:{buyout:'تحويل المديونية / الشخصي',smart:'الحاسبة الذكية',compare:'مقارنة التمويل',mortgage:'تمويل عقاري',quote:'تمويل شخصي',transfer:'تحويل المديونية',contract:'العقد'}
  };
  function enumText(kind,v) {if(kind==='service'&&typeof v==='string')v=v.split(':')[0];return !present(v) ? null : ENUMS[kind]?.[String(v)] || (/^[\x20-\x7e]+$/.test(String(v)) ? 'قيمة محفوظة غير مصنّفة' : v);}
  const FIELDS = [
    ['اسم صاحب الكود كما سُجل',['code_owner_name','client_name','clientName']],
    ['اسم صاحب الحسبة / المستفيد',['beneficiary_name','beneficiaryName','subject_name']],
    ['رقم التواصل',['phone','mobile']],
    ['اسم العميل في هذا المستند',['fullName','name','person']],
    ['صافي الراتب — القيمة الأصلية',['salary','netSalary','net_salary','monthlySalary']],
    ['قطاع العمل',['customer_type','customerType','workType','employer_type','employerType'],'customer_type'],
    ['جهة العمل',['employer','employerName']],
    ['بنك الراتب',['salary_bank','salaryBank','payrollBank','bankName']],
    ['السداد المبكر — القيمة الأصلية',['settlement','earlySettlement','early_settlement','earlyPayment','settlementAmount']],
    ['الالتزامات الأخرى — القيمة الأصلية',['external','externalObligations','otherObligations','otherCommitments','other_installments']],
    ['الالتزامات المحفوظة',['obligations']],
    ['صاحب الحسبة بحسب اختيار الهوية',['calculation_for'],'calculation_for'],
    ['مبلغ التمويل المطلوب',['requestedAmount','amountRequired','amountRequired','amount','requested_amount']],
    ['القسط المطلوب',['desiredInstallment','desired_installment','requestedInstallment']],
    ['المدة المطلوبة بالأشهر',['desiredMonths','termMonths','requestedMonths']],
    ['هامش الربح المُدخل',['rate','profitRate','annualProfitRate']],
    ['مصدر النسبة',['rateSource','rate_source']],
    ['العمر',['age']],['ملاحظات العميل',['note','notes']]
  ];
  const RESULT_FIELDS = [
    ['اسم الجهة / البنك',['name','bank','bankName','bank_name','financier_name']],
    ['الترتيب المحفوظ',['rank','ranking']],
    ['هامش الربح السنوي — كما سُجل',['rate','profitRate','annualProfitRate']],
    ['معدل النسبة السنوي APR — كما سُجل',['apr','APR','annualPercentageRate']],
    ['القسط الشهري',['installment','monthlyInstallment','monthly','payment']],
    ['عدد الأقساط / المدة بالأشهر',['actualPayments','months','termMonths','periodMonths']],
    ['أصل التمويل قبل الرسوم',['principalBeforeFees','principal','financeAmount','finance']],
    ['إجمالي الأرباح',['totalProfit','profit']],
    ['إجمالي السداد شامل الأرباح',['grossWithProfit','gross','totalRepayment']],
    ['الصافي قبل سداد المديونية',['netBeforeDebt','net']],
    ['صافي الكاش بعد السداد',['cashAfterDebt','cash','netCash','surplus']],
    ['الرسوم الإدارية',['adminFee']],['ضريبة الرسوم الإدارية',['adminVat']],
    ['رسوم السلع',['commodityFee']],['الأتعاب / الرسوم المسجلة',['fees','feeAmount','fee']],
    ['التقييم المسجل',['score']],['سبب الترشيح',['reason']],['ملاحظات النتيجة',['note','notes']],
    ['وقت الحسبة الأصلي',['calculated_at','calculatedAt'],'time']
  ];
  function fields(c,x,spec,required=0) {
    x=obj(x);const pairs=[],complex=[];
    spec.forEach(([label,keys,type],i)=>{const value=pick(x,keys);if(value&&typeof value==='object'){complex.push('<h3>'+escape(label)+'</h3>'+business(c,value));return;}if(i<required || present(value)) pairs.push([label,type==='time'?c.when(value):type?enumText(type,value):(typeof value==='string'?businessScalar(c,keys[0],value):value)]);});
    return (pairs.length?c.kv(pairs):'')+complex.join('')||c.message('لا توجد حقول معروفة محفوظة في هذا القسم.');
  }
  const LIST_KEYS=['rankings','recommendations','topThree','top3','bestThree','candidates','offers','results','bestOffers','suggestions','banks'];
  function offers(x,depth=0) {
    if(Array.isArray(x)) return {items:x.filter(v=>v&&typeof v==='object'),ranked:false};
    if(!x || typeof x!=='object' || depth>5) return {items:[],ranked:false};
    for(const k of LIST_KEYS) if(arr(x[k]).length) return {items:arr(x[k]).filter(v=>v&&typeof v==='object'),ranked:['rankings','topThree','top3','bestThree'].includes(k)};
    // Traverse documented content wrappers only, never arbitrary technical objects.
    for(const k of ['result','result_data','print','payload','data']) {const o=offers(x[k],depth+1);if(o.items.length)return o;}
    return {items:[],ranked:false};
  }
  const ACTIONS={
    'buyout-calculation':'حفظ نتيجة تحويل المديونية', 'smart-calculation':'حفظ نتيجة الحاسبة الذكية',
    'open-result':'فتح / مشاهدة نتيجة (ليس اختيارًا نهائيًا)', 'proceed':'طلب المتابعة مع الجهة',
    'inquiry':'طلب استفسار', 'share':'طلب مشاركة', 'identity':'تسجيل الهوية',
    'finance_comparison':'تسجيل مقارنة تمويل', 'restart':'إعادة البدء',
    'selected-offer':'اختيار عرض', 'select-offer':'اختيار عرض', 'selection':'اختيار مسجل',
    'download':'طلب تنزيل', 'print':'طلب طباعة', 'adjustment':'تعديل حسبة',
    'answer':'إجابة', 'question':'سؤال', 'message':'رسالة'
  };
  function actionName(x) {
    const type=pick(obj(x),['type','action','event']);
    return ACTIONS[type] || (present(type)?'حدث محفوظ غير مصنّف':'رسالة / حدث محفوظ');
  }
  function chat(c,log) {
    if(!arr(log).length)return c.message('الأسئلة والإجابات والإجراءات: غير مسجلة لهذا الحفظ.');
    return '<ol class="f99u97-chat">'+log.map(x=>{
      if(typeof x==='string')return '<li>'+c.message(c.text(x))+c.message('وقت الرسالة: غير مسجل')+'</li>';
      x=obj(x);const role=pick(x,['role','sender','actor']);
      const who=['user','client','customer'].includes(role)?'العميل':['assistant','bot','system'].includes(role)?'المنصة':null;
      const pairs=[['الإجراء / نوع الرسالة',actionName(x)],['المرسل',who],['وقت تسجيل الحدث / الرسالة',c.when(stamp(x))]];
      for(const [label,keys] of [
        ['السؤال',['question']],['الإجابة',['answer','reply']],['النص',['content','message','text','body']],
        ['الجهة المعنية',['bank','bankName']],['ترتيب النتيجة المشاهَدة / المشار إليها',['rank']],
        ['عدد الترشيحات المحفوظ',['ranking_count','offer_count']],['طريقة المشاركة',['mode']],
        ['صاحب الكود كما سُجل وقت الحدث',['code_owner_name','client_name']],['صاحب الحسبة وقت الحدث',['beneficiary_name']],
        ['رقم التواصل في الحدث',['phone']],['القيمة المسجلة',['value']],['ملاحظة',['note','notes']]
      ]) {const v=pick(x,keys);if(present(v))pairs.push([label,label==='طريقة المشاركة'?({whatsapp:'واتساب',text:'نص',image:'صورة',compact:'مختصرة',detailed:'تفصيلية'}[String(v)]||'طريقة محفوظة غير مصنفة'):v]);}
      return '<li>'+c.kv(pairs)+'</li>';
    }).join('')+'</ol>';
  }
  function selection(c,result,input) {
    const rows=[];
    for(const [label,keys] of [
      ['الجهة المختارة صراحة',['selectedBank','chosenBank']],
      ['الترتيب المختار صراحة',['selectedRank']],
      ['الاختيار المحفوظ صراحة',['selectedRecommendation','selectedOffer','chosenOffer','selection','selectedOption','userChoice','user_choice']]
    ]) {
      const v=pick(result,keys)??pick(input,keys);
      if(present(v)) rows.push(c.kv([[label,typeof v==='object'?'اختيار محفوظ؛ تفاصيله بالأسفل':v]])+(typeof v==='object'?fields(c,v,RESULT_FIELDS,1):''));
    }
    return rows.length?rows.join(''):c.message('اختيار العميل النهائي لترشيح: غير مسجل. وجود نتيجة البنك أو مشاهدة ترتيب لا يثبت اختيارًا نهائيًا.');
  }
  function device(ua) {
    if(!present(ua))return null;
    if(typeof ua!=='string')return 'نوع الجهاز غير قابل للتحديد';
    const kind=/iPhone/i.test(ua)?'آيفون':/iPad/i.test(ua)?'آيباد':/Android/i.test(ua)?'أندرويد':/Windows/i.test(ua)?'كمبيوتر ويندوز':/Macintosh/i.test(ua)?'ماك':/Linux/i.test(ua)?'لينكس':'غير معروف';
    const browser=/Edg\//.test(ua)?'إيدج':/Firefox\//.test(ua)?'فايرفوكس':/Chrome\//.test(ua)||/CriOS\//.test(ua)?'كروم':/Safari\//.test(ua)?'سفاري':'المتصفح غير معروف';
    return kind+' — '+browser+' (تصنيف من معلومات المتصفح؛ ليس إثبات هوية جهاز)';
  }
  function location(c,x) {
    if(!x)return c.message('الموقع المسجل: غير مسجل.');
    if(typeof x==='string')return c.kv([['الموقع كما حفظ',x]]);
    const pairs=[];
    for(const [label,keys] of [['المدينة',['city']],['المنطقة',['region']],['الدولة',['country']],['خط العرض',['latitude','lat']],['خط الطول',['longitude','lng','lon']],['دقة الإحداثيات بالمتر',['accuracy']],['موافقة تسجيل الموقع',['consent']]]) {const v=pick(x,keys);if(present(v))pairs.push([label,v]);}
    return pairs.length?c.kv(pairs)+c.message('الإحداثيات محفوظة كما وردت؛ لم تُستنتج مدينة ولم يُستدعَ مزوّد خرائط.'):c.message('الموقع: توجد بيانات مركبة بلا حقول مكان معروفة قابلة للعرض.');
  }
  function records(data) {
    // Keep ALL archives, even for entries with snapshots: an archive may contain
    // later information. A reference archive is NOT another charged calculation.
    return [...arr(data.snapshots).map((x,i)=>({row:obj(x),kind:'snapshot',index:i})),...arr(data.archives).map((x,i)=>({row:obj(x),kind:'archive',index:i}))]
      .sort((a,b)=>{const x=epoch(stamp(a.row)),y=epoch(stamp(b.row));return x===null?(y===null?0:1):y===null?-1:x-y;});
  }
  function buildTimeline(data) {
    const events=[];let serial=0;
    const add=(time,label,ref)=>events.push({time:present(time)?time:null,label,ref:ref||null,serial:serial++});
    if(present(data.code?.created_at))add(data.code.created_at,'إنشاء الكود');
    if(present(data.code?.activated_at))add(data.code.activated_at,'تفعيل الكود');
    arr(data.entries).forEach((e,i)=>{add(e.started_at,'بداية دخول محفوظ','f99u97-entry-'+i);if(present(e.last_seen_at))add(e.last_seen_at,'آخر نشاط موثّق للدخول (ليس سجلًا لكل ضغطة)','f99u97-entry-'+i);});
    arr(data.calculation_events).forEach((e,i)=>add(e.completed_at,'عملية احتساب مسجلة بالخادم','f99u97-calc-'+i));
    arr(data.restarts_events).forEach((e,i)=>add(e.occurred_at,'عملية إعادة بدء مسجلة','f99u97-restart-'+i));
    records(data).forEach(r=>{const ref='f99u97-'+r.kind+'-'+r.index;add(stamp(r.row),r.kind==='snapshot'?'حفظ لقطة (ليس بالضرورة حسبة جديدة)':'الأرشيف المرجعي — آخر تحديث / حفظ',ref);});
    // Chat is cumulative in SQL. Put messages into the timeline ONCE per entry,
    // choosing its longest/latest saved log; do not duplicate it for each snapshot.
    const groups=new Map();
    records(data).forEach(r=>{const e=r.row.entry_id;const k=present(e)?String(e):r.kind+'-'+r.index;const old=groups.get(k);const len=arr(r.row.chat_log).length;
      if(!old || len>arr(old.row.chat_log).length || (len===arr(old.row.chat_log).length && (epoch(stamp(r.row))??-Infinity)>(epoch(stamp(old.row))??-Infinity)))groups.set(k,r);});
    for(const r of groups.values())arr(r.row.chat_log).forEach(e=>add(stamp(e),actionName(e)+' — وقت تسجيل الحدث','f99u97-'+r.kind+'-'+r.index));
    uniqueExtras(data).forEach((e,i)=>add(e.at,EXTRA_LABELS[e.kind]||'دليل إضافي محفوظ','f99u97-extra-'+i));
    return events.sort((a,b)=>{const x=epoch(a.time),y=epoch(b.time);return x===null?(y===null?a.serial-b.serial:1):y===null?-1:x-y||a.serial-b.serial;});
  }
  /* Supplemental source contract: /tmp/fino97_usage_extra/CONTRACT.md + report.sql.
   * No production deployment/call is performed by this delivery. Supplement is
   * mandatory at runtime: failure never silently produces a supposedly full report.
   */
  const RE='f99r97_owner_usage_evidence';
  const BUSINESS_LABELS={
    pilot:'طيار حسب البيانات المسجلة',salary:'صافي الراتب',salary_bank:'بنك الراتب',bank:'البنك',customer_type:'قطاع العمل',customerType:'قطاع العمل',sector:'القطاع',
    settlement:'السداد المبكر',earlySettlement:'السداد المبكر',external:'الالتزامات الأخرى',externalObligations:'الالتزامات الأخرى',
    birth:'تاريخ الميلاد',appoint:'تاريخ التعيين',excl_months:'أشهر الخدمة المستبعدة',excludedMonths:'أشهر الخدمة المستبعدة',
    basic:'الراتب الأساسي',grade:'الرتبة / الدرجة',net:'الصافي',supported:'الدعم مفعّل',supportType:'نوع الدعم',property:'نوع العقار',
    mil_entity:'الجهة العسكرية',entity:'الجهة',employer:'جهة العمل',etizaz:'بيانات اعتزاز',civilPension:'معاش التقاعد المدني',
    today:'التاريخ المرجعي',y:'السنة',m:'الشهر / رقم شهر الجدول',d:'اليوم',obligations:'الالتزامات',
    close:'الإغلاق المسجل',close_confirm:'تأكيد الإغلاق',close_done:'اكتمال الإغلاق',obl_done:'اكتمال إدخال الالتزامات',
    type:'النوع',label:'وصف البند',amount:'المبلغ',months:'عدد الأشهر',payoff:'مبلغ السداد',final:'الدفعة الأخيرة',final_months:'أشهر الدفعة الأخيرة',
    limit:'الحد المسجل',pct:'النسبة المئوية',dec:'قرار العميل المسجل',ack:'الإقرار المسجل',
    tr_bank:'البنك الحالي للتحويل',tr_payoff:'سداد التمويل المطلوب تحويله',tr_inst:'قسط التمويل الحالي',tr_left:'الأشهر المتبقية للتمويل الحالي',
    tr_sup:'الدعم في التحويل',tr_sup_done:'اكتمال بيانات الدعم',tr_sup_keep:'الاحتفاظ بالدعم',tr_sup_monthly:'الدعم الشهري في التحويل',
    transfer:'بيانات التحويل',inst:'القسط المسجل',left:'الأشهر المتبقية',keep:'الاحتفاظ بالدعم',monthly:'المبلغ الشهري',total:'الإجمالي',paid:'المدفوع',remaining:'المتبقي',
    rate:'هامش الربح السنوي المسجل',plan:'خطة السداد',scn:'سيناريو الحسبة',extend:'تمديد المدة',custom:'التخصيص',term:'المدة',termMonths:'المدة بالأشهر',kind:'النوع',mode:'الوضع',terms:'المدد / الشروط المسجلة',scenario:'سيناريو الحسبة',
    netSalary:'صافي الراتب',grossSalary:'إجمالي الراتب',preRetirementNet:'الصافي قبل التقاعد',postRetirementNet:'الصافي بعد التقاعد',birthDate:'تاريخ الميلاد',appointmentDate:'تاريخ التعيين',
    retirementAge:'سن التقاعد',retirementMonths:'الأشهر حتى التقاعد',currentPersonalInstallment:'قسط الشخصي الحالي',personalRemainingMonths:'الأشهر المتبقية للشخصي',
    otherMonthlyObligations:'الالتزامات الشهرية الأخرى',currentMortgageInstallment:'القسط العقاري الحالي',maxMonthlyInstallment:'أقصى قسط شهري',
    propertyPrice:'سعر العقار',downPayment:'الدفعة المقدمة',upfrontSupport:'الدعم المقدم',requestedFinance:'التمويل المطلوب',paymentMode:'طريقة السداد',
    subsidyMonthly:'الدعم الشهري',subsidyMonths:'أشهر الدعم',supportedMortgage:'عقاري مدعوم',otherConsumer:'التمويل الاستهلاكي الآخر',replacingExistingPersonal:'استبدال الشخصي القائم',
    principal:'أصل التمويل',monthlyQuoted:'القسط في العرض المسجل',adminFee:'الرسوم الإدارية',mandatoryFee:'الرسوم الإلزامية',offerStatus:'حالة العرض',benefitMonths:'أشهر الاستفادة',rateKind:'نوع النسبة',
    commodityEnabled:'رسوم السلع مفعلة',commodityFeePercent:'نسبة رسوم السلع',serviceFee:'أتعاب الخدمة',fixedFees:'الرسوم الثابتة',requested:'المبلغ المطلوب',requestedNetMode:'طريقة الصافي المطلوب',
    financeKind:'نوع التمويل',hasMortgage:'يوجد تمويل عقاري',deductionPercent:'نسبة الاستقطاع',personalInstallment:'القسط الشخصي',mortgageCurrent:'القسط العقاري الحالي',mortgageMax:'الحد العقاري الأعلى',calculation_for:'صاحب الحسبة حسب اختيار الهوية',
    results:'النتائج المسجلة',result:'النتيجة المسجلة',recommendations:'الترشيحات المسجلة',rankings:'الترتيب المحفوظ',candidates:'الجهات المرشحة',topThree:'الترشيحات الثلاثة المحفوظة',top3:'الترشيحات الثلاثة المحفوظة',bestThree:'أفضل ثلاثة كما حُفظت',
    offers:'العروض المسجلة',bestOffers:'أفضل العروض كما حُفظت',suggestions:'المقترحات المسجلة',banks:'الجهات المسجلة',ranked:'قائمة الترتيب المسجلة',rankBy:'أساس الترتيب المسجل',excluded:'الجهات المستبعدة وأسبابها',
    bank_name:'اسم البنك',name:'الاسم',rank:'الترتيب المسجل',eligible:'مؤهل حسب النتيجة الأصلية',policyEligible:'مؤهل حسب السياسة الأصلية',policyWarning:'تحذير السياسة',policyReason:'سبب السياسة',reason:'السبب المسجل',error:'سبب التعذر المسجل',warnings:'التحذيرات',flags:'الإشارات المسجلة',notes:'الملاحظات',test:'نتيجة الفحص',recommended:'موصى به في الأصل',
    installment:'القسط الشهري',personalCap:'سقف الشخصي',totalCap:'سقف الاستقطاع الإجمالي',totalObligationCap:'حد إجمالي الالتزامات',availableAfterOther:'المتاح بعد الالتزامات الأخرى',
    installmentAffected:'القسط متأثر بالالتزامات',eligibleMaximumInstallment:'أقصى قسط مؤهل',baseTermMonths:'المدة الأساسية بالأشهر',actualPayments:'عدد الأقساط',
    grossWithProfit:'إجمالي السداد شامل الأرباح',financingYears:'سنوات التمويل',profitFactor:'معامل الأرباح المسجل',principalBeforeFees:'أصل التمويل قبل الرسوم',adminVat:'ضريبة الرسوم الإدارية',
    commodityFee:'رسوم السلع',additionalFee:'الرسوم الإضافية',netBeforeDebt:'الصافي قبل سداد المديونية',cashAfterDebt:'صافي الكاش بعد السداد',totalProfit:'إجمالي الأرباح',
    maximumPrincipalBeforeFees:'أقصى أصل تمويل قبل الرسوم',maximumNetBeforeDebt:'أقصى صافي قبل السداد',maximumInstallment:'أقصى قسط',maximumCashAfterDebt:'أقصى صافي كاش',manualAmount:'المبلغ المخصص',waiverMonths:'أشهر الإعفاء',deferMonths:'أشهر التأجيل',
    featureEnabled:'الميزة مفعلة',featureTitle:'عنوان الميزة',featureCopy:'وصف الميزة',offerExpiry:'نهاية العرض',obligationImpact:'أثر الالتزامات',affected:'متأثر',allowedExternalWithoutImpact:'حد الالتزامات دون تأثير',excess:'التجاوز',actualInstallment:'القسط الفعلي',installmentReduction:'تخفيض القسط',
    principalWithoutImpact:'أصل التمويل دون تأثير',principalActual:'أصل التمويل الفعلي',principalReduction:'تخفيض أصل التمويل',netWithoutImpact:'الصافي دون تأثير',netActual:'الصافي الفعلي',netReduction:'تخفيض الصافي',
    financeKindName:'اسم نوع التمويل',mortgageObligation:'الالتزام العقاري',existingObligations:'الالتزامات القائمة',consumerEligibility:'أهلية التمويل الاستهلاكي',displayTitle:'عنوان العرض',titleMode:'نوع العنوان',years:'السنوات',
    maxGross:'أقصى إجمالي',maxPrincipal:'أقصى أصل تمويل',maxNetBeforeDebt:'أقصى صافي قبل السداد',gross:'إجمالي السداد',profit:'الأرباح',cash:'صافي الكاش',fees:'الرسوم',monthlyCap:'سقف القسط الشهري',maxMonthly:'أقصى مبلغ شهري',maxCashAfterDebt:'أقصى كاش بعد السداد',factor:'المعامل المسجل',policyTargetUnavailable:'الهدف غير متاح حسب السياسة',
    customerProvided:'بيانات قدمها العميل',minimumCheck:'فحص الحد الأدنى',shortfall:'العجز المسجل',method:'طريقة الاحتساب',product:'الخدمة',amountR:'المبلغ المعروض في الأصل',amountCapped:'المبلغ مقيد بالحد الأعلى',termCut:'تخفيض المدة',rateSource:'مصدر النسبة',consumerOver:'تجاوز الاستهلاكي',avgAdjusted:'عُدّل المتوسط',reduced:'نوع التخفيض المسجل',
    offer:'العرض',title:'العنوان',entities:'الجهات',eligibleNow:'مؤهل وقت الحسبة',pays:'جدول الأقساط الأصلي',clientPays:'جدول ما يدفعه العميل',monthlySupport:'الدعم الشهري',
    stages:'مراحل السداد',preStages:'مراحل ما قبل التقاعد',postStages:'مراحل ما بعد التقاعد',firstInstallment:'القسط الأول',maxInstallment:'أقصى قسط',first:'البداية المسجلة',extra:'بيانات إضافية محفوظة',
    profitR:'الأرباح المعروضة في الأصل',fee:'الرسوم',vat:'الضريبة',feeR:'الرسوم المعروضة في الأصل',totalDue:'إجمالي المستحق',totalDueR:'إجمالي المستحق المعروض في الأصل',propertyValueR:'قيمة العقار المعروضة في الأصل',sup:'بيانات الدعم',table:'الجدول الشهري',etz:'بيانات اعتزاز',
    profile:'الملف المالي الأصلي',capacity:'قدرة التمويل الأصلية',support:'الدعم',zeroFrom:'بداية الأشهر ذات القسط الصفري',zeroTo:'نهاية الأشهر ذات القسط الصفري',zeroPost:'المرحلة الصفرية بعد التقاعد',maxAmount:'أقصى مبلغ',need:'المبلغ اللازم',
    from:'من الشهر',to:'إلى الشهر',raw:'القسط الأصلي قبل تقريب العرض',post:'بعد التقاعد',pre:'قبل التقاعد',income:'الدخل',tier:'شريحة الاستقطاع',basis:'أساس الاستقطاع',ob:'إجمالي الالتزام في الشهر',ob0:'الالتزامات قبل اعتزاز',ez:'قسط اعتزاز',cap:'القسط المتاح بعد الالتزامات',
    fixedMax:'الحد الأعلى الثابت',avg:'المتوسط',avgRule:'قاعدة المتوسط',preMonths:'أشهر ما قبل التقاعد',postMonths:'أشهر ما بعد التقاعد',ageMonths:'العمر بالأشهر',
    R:'النتيجة الأصلية',retireDate:'تاريخ التقاعد',retireAge:'عمر التقاعد',pension:'المعاش التقاعدي',pensionSkipped:'لم يحتسب المعاش',extendAllowed:'التمديد مسموح',serviceCalendar:'تقويم الخدمة',
    excl:'الخدمة المستبعدة',serviceNow:'مدة الخدمة الحالية',serviceAtRet:'مدة الخدمة عند التقاعد',basicCurrent:'الأساسي الحالي',basicMethod:'طريقة تقدير الأساسي',gradeAtRet:'الدرجة عند التقاعد',increments:'العلاوات',gradesMax:'أقصى الدرجات',scaleEffective:'تاريخ سريان السلم',scaleStatus:'حالة السلم',monthsToMaxAge:'الأشهر حتى أقصى عمر',
    ceiling:'السقف',admin:'الرسوم الإدارية المسجلة',valuation:'التقييم',vatPct:'نسبة الضريبة',upfront:'الدعم المقدم',upfrontSrc:'مصدر الدعم المقدم',upfrontCounted:'احتُسب الدعم المقدم',monthlyMonths:'أشهر الدعم الشهري',monthlySrc:'مصدر الدعم الشهري',combineBlocked:'الجمع ممنوع',
    grace:'فترة السماح',offset:'الإزاحة المسجلة',last:'النهاية المسجلة',start:'البداية',end:'النهاية',beyond:'بعد النطاق',firstPay:'القسط الأول',lastPay:'القسط الأخير',oldBank:'البنك السابق',oldInst:'القسط السابق',oldLeft:'الأشهر المتبقية للتمويل السابق',saving:'الفرق / الوفر المسجل',shortest:'أقصر مدة مسجلة',
    personalBuy:'شراء الشخصي',personalNew:'الشخصي الجديد',supportInternal:'تفاصيل الدعم الأصلي',closed:'مغلق',source:'المصدر المسجل',personalPct:'نسبة استقطاع الشخصي',extraBps:'الزيادة بالنقاط الأساسية',retirement:'بيانات التقاعد',finance:'التمويل',bankPaymentPhases:'مراحل ما يُسدّد للبنك',customerPaymentPhases:'مراحل ما يدفعه العميل',
    value:'القيمة',bankTotal:'إجمالي البنك',customerTotal:'إجمالي العميل',estimatedSupport:'الدعم المقدر',adminFees:'الرسوم الإدارية',bankTotalWithFees:'إجمالي البنك مع الرسوم',loanToPropertyPrice:'نسبة التمويل إلى سعر العقار',totalPaid:'إجمالي المدفوع',totalCost:'إجمالي التكلفة',bestCost:'أقل تكلفة حسب الأصل'
  };
  const BUSINESS_ENUM={self:'لنفس صاحب الكود',other:'لشخص آخر',government:'حكومي',private:'قطاع خاص',military:'عسكري',retired:'متقاعد',fixed:'ثابت',step:'متدرج',graduated:'متدرج',flat:'هامش ربح ثابت',reducing:'رصيد متناقص',client:'من العميل',matrix:'جدول النسب',none:'لا يوجد',monthly:'شهري',upfront:'مقدم',only:'العقاري فقط',buyout:'تحويل المديونية',smart:'الحاسبة الذكية',mortgage:'عقاري',quote:'عرض تمويل',transfer:'تحويل تمويل',accepted:'مقبول',rejected:'مرفوض',approve:'موافقة',reject:'رفض',active:'نشط',expired:'منتهي',pending:'معلق',SAR:'ريال سعودي',governmentCivilian:'حكومي مدني',governmentMilitary:'حكومي عسكري',cash:'صافي الكاش',installment:'القسط',principal:'أصل التمويل',NO_CAPACITY:'لا توجد قدرة سداد',ZERO_STAGE:'مرحلة سداد بقسط صفري',NO_RATE:'النسبة غير متاحة',NOT_ELIGIBLE:'غير مؤهل',UNSUPPORTED:'غير مدعوم',before:'قبل',after:'بعد'};
  const FREE_TEXT=new Set(['name','bank','bank_name','salary_bank','label','employer','title','displayTitle','featureTitle','featureCopy','notes','warnings','reason','error','policyWarning','policyReason','oldBank']);
  const DATE_FIELDS=new Set(['birth','birthDate','appoint','appointmentDate','today','retireDate','scaleEffective','offerExpiry','start','end']);
  function businessScalar(c,key,v) {
    if(!present(v))return ABSENT;
    if(typeof v!=='string')return c.text(v);
    if(epoch(v)!==null)return c.when(v);
    if(DATE_FIELDS.has(key)&&/^\d{4}-\d{2}-\d{2}$/.test(v))return v.split('-').reverse().join('/');
    if(BUSINESS_ENUM[v])return BUSINESS_ENUM[v];
    if(/^[A-Z][A-Z0-9_:-]+$/.test(v))return 'قيمة محفوظة غير مصنّفة';
    if(!FREE_TEXT.has(key)&&/^[a-z][a-z0-9_.:-]*$/.test(v))return 'قيمة محفوظة غير مصنّفة';
    return c.text(v);
  }
  function business(c,x,depth=0) {
    if(depth>30)return c.message('بيانات متداخلة تجاوزت عمق العرض الآمن؛ لم تُعرض كنص تقني.');
    if(Array.isArray(x))return x.length?'<ol>'+x.map(v=>'<li>'+(v&&typeof v==='object'?business(c,v,depth+1):c.message(businessScalar(c,'value',v)))+'</li>').join('')+'</ol>':c.message('قائمة مسجلة فارغة.');
    if(!x||typeof x!=='object')return c.message(c.text(x));
    let out='';
    for(const [key,v] of Object.entries(x)) {
      if(!OWN(BUSINESS_LABELS,key))continue;
      const label=BUSINESS_LABELS[key];
      if(v&&typeof v==='object')out+='<h3>'+escape(label)+'</h3>'+business(c,v,depth+1);
      else out+=c.kv([[label,businessScalar(c,key,v)]]);
    }
    return out||c.message('لا توجد حقول أعمال معروفة قابلة للعرض؛ المعرفات التقنية لا تُعرض.');
  }
  const EXTRA_LABELS={calculation:'إيصال اعتماد حسبة أصلية',mortgage_archive:'أرشيف عقاري أصلي — ليس إثبات خصم',bank_choice:'اختيار بنك محفوظ — ليس إثبات إرسال أو تواصل',session_close:'إغلاق جلسة مسجل',activity:'نشاط مسجل — ليس إثبات حركة فعلية'};
  const CLOSE_REASON={client_end:'خروج صريح اختاره العميل',owner_logout:'انتهاء الجلسة بخروج المالك',feedback:'انتهاء بعد مسار التقييم',owner_renewal:'إغلاق عند تجديد المالك',idle_expired:'انتهاء بسبب الخمول',explicit_relogin:'إغلاق عند إعادة دخول صريحة',entry_logout:'إغلاق مرتبط بخروج الدخول',new_explicit_login:'إغلاق عند دخول صريح جديد',code_expired:'انتهاء صلاحية الكود',expired:'انتهاء الصلاحية'};
  const EVENT_LABELS={open:'حدث فتح مسجل',calculate:'حدث احتساب مسجل (ليس عداد اعتماد)',contract_view:'حدث عرض عقد',contract_decision:'قرار عقد مسجل',chat_step:'خطوة محادثة مسجلة',location:'حدث تسجيل موقع (لا يثبت حركة)',last_activity_recorded:'آخر نشاط موثق للجلسة'};
  function uniqueExtras(data) {
    const seen=new Set(),native=new Set(arr(data.extras).filter(x=>x.kind==='calculation'&&present(x.native_archive_id)).map(x=>String(x.native_archive_id)));
    return arr(data.extras).filter(x=>{if(!x||!present(x.row_id)||seen.has(String(x.row_id)))return false;seen.add(String(x.row_id));return !(x.kind==='mortgage_archive'&&native.has(String(x.native_archive_id)));});
  }
  function supplemental(c,data,entryMap) {
    if(!Array.isArray(data.extras))return c.section('الأدلة الحديثة',c.message('الأدلة الحديثة غير مسترجعة في هذه النسخة؛ لا يوجد ادعاء باكتمال تقرير الحسبات الحديثة.'));
    const code=obj(data.code_context);let html=c.kv([
      ['اسم الباقة من السياق الحالي',code.package_name],['الكود موقوف / غير مفعل',typeof code.enabled==='boolean'?!code.enabled:null],
      ['وقت التحقق الإضافي',c.when(code.as_of)],['تاريخ حذف الكود المسجل',c.when(code.deleted_at)],
      ['ربط الكود بأول جهاز مفعّل',code.lock_to_first_device],['يوجد ربط جهاز محفوظ',code.device_bound],['ربط الأجهزة المسجلة مفعّل',code.binding_enabled],['يوجد جهاز مسجل نشط',code.registered_device_bound]
    ])+c.message('حالة الربط من سجل الكود فقط؛ لا تُعرض بصمات الأجهزة ولا تُستنتج هويتها. إيصال الاعتماد وأحداث العدّ واللقطات قد تكون مراجع مختلفة للعملية نفسها؛ لا تُجمع كمرات استخدام إضافية.');
    const extras=uniqueExtras(data);
    if(!extras.length)html+=c.message('لا توجد أدلة إضافية محفوظة لهذا الكود في الاستعلام.');
    extras.forEach((e,i)=>{
      const entry=entryMap.get(String(e.entry_id||''));let body=c.kv([['وقت تسجيل الدليل',c.when(e.at)],['الخدمة',enumText('service',e.service)],['الإجراء الأصلي المسجل',present(e.action)?actionName(e):null],['الدخول المرتبط صراحة',entry?.row.entry_no],['اسم صاحب الدخول المرتبط — لا يثبت المستفيد',entry?.row.client_name]]);
      if(e.kind==='calculation'||e.kind==='mortgage_archive') {
        body+=c.message(e.kind==='calculation'?'هذا اعتماد أصلي مسجل، لا نتيجة أعيد احتسابها. البيانات الأصلية وترشيحاتها كاملة كما استُرجعت.':'هذا أرشيف مالي أصلي مستقل؛ لا يُفسر على أنه حسبة مستهلكة أخرى.');
        body+='<h3>المدخلات الأصلية</h3>'+business(c,e.input)+'<h3>المعاملات / السيناريو الأصلي</h3>'+business(c,e.parameters)+'<h3>جميع النتائج والجهات والمراحل الأصلية</h3>'+business(c,e.results);
        body+=c.message('اسم المستفيد والخيارات النهائية لا يُستنتجان من الترتيب أو النتيجة الأولى. إذا لم توجد هوية المستفيد في اللقطة الأصلية فهي غير مسجلة في هذا الدليل.');
      } else if(e.kind==='bank_choice') {
        body+=c.message('هذا اختيار بنك محفوظ في السجل الأصلي. لا يثبت ضغط إرسال أو مشاركة ناجحة أو تواصل مع البنك. لا تُستخدم قائمة الترتيب لاختراع جهة اختارها العميل.');
        body+=c.kv([['اسم البنك في الاختيار الأصلي',pick(obj(e.selection?.selected),['name','bank','bank_name','bankName'])],['ترتيب الاختيار المحفوظ',e.selection?.rank],['السيناريو المحفوظ',businessScalar(c,'scenario',e.selection?.scenario)]]);
        body+='<h3>بيانات البنك / العرض المختار المحفوظة صراحة</h3>'+(e.selection?.selected?business(c,e.selection.selected):c.message('اسم البنك والأرقام في تفاصيل الاختيار: غير مسجلة ضمن الحقول المتاحة. معرف البنك التقني لا يُعرض أو يتحول إلى اسم مفترض.'));
      } else if(e.kind==='session_close') {
        body+=c.kv([['سبب الإغلاق المسجل',CLOSE_REASON[e.reason]||(present(e.reason)?'سبب إغلاق محفوظ غير مصنّف':null)],['خروج طوعي موثق للعميل',e.reason==='client_end'&&e.voluntary_logout===true?'نعم — خروج صريح مسجل':'غير مثبت كخروج طوعي للعميل']]);
        body+=c.message('موعد انتهاء الكود وحده ليس خروجًا؛ لا يُستنتج الخروج من انقطاع النشاط.');
      } else if(e.kind==='activity') {
        body+=c.kv([['نوع النشاط',EVENT_LABELS[e.event_type]||EVENT_LABELS[e.action]||(present(e.event_type)||present(e.action)?'حدث محفوظ غير مصنّف':null)],['القرار / الحالة المسجلة',businessScalar(c,'status',e.status)],['حالة الدخول',enumText('status',e.entry_status)],['بداية الدخول',c.when(e.entry_started_at)],['آخر نشاط للدخول',c.when(e.last_seen_at)],['انتهاء الدخول المحدد',c.when(e.entry_expires_at)]]);
        body+=c.message('وجود هذا الحدث وتوقيته لا يثبت إرسال رسالة أو نقرًا بعينه أو حركة فعلية أو تواصلًا.');
      }
      html+=c.section(EXTRA_LABELS[e.kind]||'دليل محفوظ غير مصنّف',body,'f99u97-extra-'+i);
    });
    return c.section('الأدلة الحديثة الأصلية: الاعتماد والعقاري والاختيارات والإغلاق',html);
  }
  function extraContextSignature(x) {
    const c={...obj(x.code_context)};for(const k of ['as_of','offset','limit','snapshot'])delete c[k];
    return stable({ok:x.ok,extras_total:x.extras_total,code_context:c});
  }
  async function loadExtras(deps,code,live,progress=()=>{}) {
    live();const first=await deps.admin(RE,{p_code:code,p_offset:0,p_limit:50});live();
    if(first?.ok!==true||first.code_context?.code!==code||!Array.isArray(first.extras))throw Error('EXTRA_UNAVAILABLE');
    const total=count(first.extras_total),all=[],ids=new Set(),sig=extraContextSignature(first);
    const add=rows=>{for(const e of rows){if(!e||!present(e.row_id)||ids.has(String(e.row_id))||!OWN(EXTRA_LABELS,e.kind))throw Error('INCOMPLETE_REPORT');ids.add(String(e.row_id));all.push(e);}if(all.length>total)throw Error('INCOMPLETE_REPORT');};
    add(first.extras);if(total&&!all.length)throw Error('INCOMPLETE_REPORT');
    while(all.length<total){live();const offset=all.length;progress(offset,total);const page=await deps.admin(RE,{p_code:code,p_offset:offset,p_limit:50});live();
      if(page?.ok!==true||extraContextSignature(page)!==sig||!Array.isArray(page.extras)||!page.extras.length)throw Error('REPORT_CHANGED');add(page.extras);}
    live();return {extras:all,extras_total:total,code_context:first.code_context};
  }
  async function checkExtras(deps,report,live) {
    if(!Array.isArray(report.extras))throw Error('EXTRA_UNAVAILABLE');
    // Re-read every supplemental page before print: context+count alone cannot
    // prove unchanged evidence when an existing record changes without a new row.
    const fresh=await loadExtras(deps,validCode(report.code?.code),live);live();
    if(extraContextSignature({ok:true,...fresh})!==extraContextSignature({ok:true,...report})||stable(fresh.extras)!==stable(report.extras))throw Error('REPORT_CHANGED');
  }

  /* Usage103: owner-only, read-only forward scope. IDs are joins, never UI text. */
  const RU='f99u_owner', CU='f99u_catalog';
  const SERVICES={personal:'التمويل الشخصي',smart:'التمويل الشخصي — الحاسبة الذكية',quote:'عرض تمويل شخصي',buyout:'شراء المديونية الشخصية',mortgage:'التمويل العقاري',mortgage_quote:'عرض تمويل عقاري',mortgage_compare:'مقارنة التمويل العقاري',deduct:'فحص الاستقطاع العقاري',transfer:'شراء المديونية العقارية',contracts:'العقود الإلكترونية',contract:'العقد الإلكتروني',compare:'مقارنة التمويل',guidance_personal:'الإرشاد للتمويل الشخصي',guidance_mortgage:'الإرشاد للتمويل العقاري',custom_service:'خدمة مخصصة'};
  const STAGES={entered:'تم الدخول',identity:'مرحلة الهوية',started:'بدأت الخدمة',form_started:'بدأ إدخال البيانات',input:'إدخال البيانات',inputs:'إدخال البيانات',results:'ظهرت النتائج',results_shown:'ظهرت النتائج',completed:'مكتملة حسب المصدر',complete:'مكتملة حسب المصدر',calculated:'اعتمدت الحسبة',saved:'تم الحفظ حسب المصدر',draft:'مسودة',pending:'قيد الإجراء',signed:'موقّع حسب المصدر',accepted:'مقبول حسب المصدر',rejected:'مرفوض حسب المصدر',active:'نشط',expired:'منتهي',closed:'مغلق',cancelled:'ملغى',not_started:'لم تبدأ الخدمة حسب المصدر'};
  const UEVENTS={entry:'دخول مسجل',entry_started:'دخول مسجل',login:'دخول مسجل',activated:'تفعيل الكود',activation:'تفعيل الكود',renewal:'تجديد مسجل',renewed:'تجديد مسجل',calculation:'اعتماد حسبة أصلية',operation:'عملية مسجلة',form_started:'بدأ إدخال البيانات',results_shown:'عرض النتائج حسب الحدث المسجل',bank_open:'طلب استعراض تفاصيل جهة',bank_select:'اختيار جهة مسجل',share_request:'طلب مشاركة — ليس إثبات إرسال',download_request:'طلب تنزيل — ليس إثبات اكتمال التنزيل',saved:'حفظ مسجل',restart:'إعادة بدء مسجلة',exit_request:'طلب خروج مسجل',geo_consent:'قرار موافقة الموقع',geo_granted:'تسجيل موقع بعد الموافقة',geo_denied:'رفض / تخطي الموقع',geo_unavailable:'الموقع غير متاح'};
  const ULABELS={...BUSINESS_LABELS,
    entry_no:'رقم الدخول التجاري الأصلي',started_at:'وقت بداية الدخول الأصلي',last_seen_at:'آخر نشاط للدخول الأصلي',restarts_used:'عدد إعادات البدء الأصلي',client_end:'خروج صريح مسجل',renewal_at:'وقت التجديد الأصلي',cycle:'دورة التجديد الأصلية',new_duration_minutes:'المدة الجديدة بالدقائق',previous_duration_minutes:'المدة السابقة بالدقائق',
    holder:'صاحب الكود كما أُدخل',beneficiary:'المستفيد كما أُدخل',phone:'رقم الجوال كما أُدخل',mobile:'رقم الجوال كما أُدخل',client_name:'اسم العميل كما أُدخل',clientName:'اسم العميل كما أُدخل',code_owner_name:'اسم صاحب الكود كما أُدخل',beneficiary_name:'اسم المستفيد كما أُدخل',beneficiaryName:'اسم المستفيد كما أُدخل',fullName:'الاسم كما أُدخل',person:'الاسم كما أُدخل',subject_name:'اسم المستفيد كما أُدخل',
    net_salary:'صافي الراتب',monthlySalary:'الراتب الشهري',salaryBank:'بنك الراتب',employerName:'جهة العمل',requestedAmount:'مبلغ التمويل المطلوب',desiredInstallment:'القسط المطلوب',desiredMonths:'المدة المطلوبة بالأشهر',early_settlement:'السداد المبكر',earlyPayment:'السداد المبكر',settlementAmount:'مبلغ السداد المبكر',otherObligations:'الالتزامات الأخرى',otherCommitments:'الالتزامات الأخرى',
    bankName:'اسم البنك',financier_name:'اسم الجهة التمويلية',ranking:'الترتيب المحفوظ',profitRate:'هامش الربح كما سُجل',annualProfitRate:'هامش الربح السنوي كما سُجل',apr:'معدل النسبة السنوي APR كما سُجل',APR:'معدل النسبة السنوي APR كما سُجل',annualPercentageRate:'معدل النسبة السنوي كما سُجل',monthlyInstallment:'القسط الشهري',payment:'القسط المسجل',periodMonths:'المدة بالأشهر',financeAmount:'مبلغ التمويل',totalRepayment:'إجمالي السداد',netCash:'صافي الكاش',surplus:'الفائض',feeAmount:'الأتعاب المسجلة',selectedBank:'البنك المختار صراحة',chosenBank:'البنك المختار صراحة',selectedRank:'الترتيب المختار صراحة',selectedOffer:'العرض المختار صراحة',selection:'الاختيار المسجل',
    stage:'المرحلة المسجلة',status:'الحالة المسجلة',decision:'القرار المسجل',contract_title:'عنوان العقد',contract_name:'اسم العقد',contract_type:'نوع العقد',party_name:'اسم الطرف كما أُدخل',party_phone:'جوال الطرف كما أُدخل',parties:'الأطراف المسجلة',accepted_at:'وقت القبول المسجل',signed_at:'وقت التوقيع المسجل',created_at:'وقت الإنشاء المسجل',updated_at:'وقت التحديث المسجل',activated_at:'وقت التفعيل المسجل',expires_at:'وقت الانتهاء المحدد',duration_minutes:'المدة بالدقائق',renewal_cycle:'دورة التجديد الأصلية',renewed_at:'وقت التجديد المسجل',previous_expiry:'الانتهاء السابق',new_expiry:'الانتهاء بعد التجديد',additional_minutes:'الدقائق المضافة',calculations_added:'الحسبات المضافة',max_entries:'حد الدخولات الأصلي',max_calculations:'حد الحسبات الأصلي',calculated_at:'وقت الحسبة الأصلي',calculatedAt:'وقت الحسبة الأصلي',inputs:'المدخلات الأصلية',parameters:'المعاملات الأصلية',amountRequired:'المبلغ المطلوب',requested_amount:'المبلغ المطلوب',desired_installment:'القسط المطلوب',requestedInstallment:'القسط المطلوب',requestedMonths:'المدة المطلوبة بالأشهر',age:'العمر كما سُجل',score:'التقييم الأصلي',note:'ملاحظة محفوظة',currency:'العملة كما سُجلت',unit:'الوحدة كما سُجلت'};
  const LITERAL=new Set([...FREE_TEXT,'holder','beneficiary','phone','mobile','client_name','clientName','code_owner_name','beneficiary_name','beneficiaryName','fullName','person','subject_name','party_name','party_phone','contract_title','contract_name','employerName','bankName','financier_name']);
  const uService=v=>!present(v)?null:SERVICES[String(v)]||SERVICES[String(v).split(':')[0]]||'خدمة محفوظة غير مصنفة';
  const uStage=v=>!present(v)?null:STAGES[String(v)]||(!/^[\x20-\x7e]+$/.test(String(v))?v:'مرحلة محفوظة غير مصنفة');
  function uScalar(c,k,v){if(!present(v))return ABSENT;if(k==='calculation_for'&&v==='self')return 'لنفس مُجري الحسبة — ليس إثبات ملكية الكود';if(LITERAL.has(k))return c.text(v);if(k==='stage'||k==='status')return uStage(v);if(typeof v==='string'&&UENUM[v])return UENUM[v];return businessScalar(c,k,v);}
  function uBusiness(c,x,depth=0){
    if(depth>30)return c.message('تجاوزت البيانات عمق العرض الآمن؛ لم تُطبع بيانات تقنية.');
    if(x===null||x===undefined)return c.message('غير متاح من المصدر؛ لا تعني هذه العبارة صفرًا.');
    if(Array.isArray(x))return x.length?'<ol>'+x.map(v=>'<li>'+(v&&typeof v==='object'?uBusiness(c,v,depth+1):c.message(uScalar(c,'value',v)))+'</li>').join('')+'</ol>':c.message('قائمة محفوظة فارغة.');
    if(typeof x!=='object')return c.message('لا توجد حقول أعمال معروفة قابلة للعرض.');
    const pairs=[],nested=[];
    for(const [k,v] of Object.entries(x)){if(!OWN(ULABELS,k)){if(TECHNICAL_KEY.test(k))continue;if((typeof v==='number'&&Number.isFinite(v))||(typeof v==='string'&&/^[+-]?\d+(?:\.\d+)?$/.test(v)))pairs.push(['قيمة رقمية إضافية غير مصنفة — بوحدة المصدر دون تحويل',v]);else nested.push(c.message('يوجد حقل أعمال غير مصنف لم يُعرض حفاظًا على الخصوصية؛ لا يُدعى اكتمال تفسير تفاصيله.'));continue;}if(v&&typeof v==='object')nested.push('<h3>'+escape(ULABELS[k])+'</h3>'+uBusiness(c,v,depth+1));else pairs.push([ULABELS[k],uScalar(c,k,v)]);}
    return (pairs.length?c.kv(pairs):'')+nested.join('')||c.message('لا توجد حقول أعمال معروفة قابلة للعرض؛ المعرفات والحقول التقنية لا تُعرض.');
  }
  function uResults(c,x){
    const list=offers(x);
    if(!list.items.length)return uBusiness(c,x);
    const rest=!Array.isArray(x)&&LIST_KEYS.some(k=>Array.isArray(x?.[k]))?Object.fromEntries(Object.entries(x).filter(([k])=>!LIST_KEYS.includes(k))):{};
    const independent=Object.keys(rest).length&&!list.items.some(v=>stable(v)===stable(rest));
    return c.message('ترتيب النتائج وقيمها ووحداتها كما حُفظت، دون إعادة تقييم أو تحويل الكسور إلى نسب مئوية. وجود ترشيح لا يثبت اختياره.')+(independent?'<h3>النتيجة الرئيسية / القيم المستقلة المحفوظة</h3>'+uBusiness(c,rest):'')+'<table><thead><tr><th>عنصر قائمة الترشيحات حسب المصدر</th><th>تفاصيل الترشيح الأصلية</th></tr></thead><tbody>'+list.items.map((v,i)=>'<tr><th scope="row">'+(i+1)+'</th><td>'+uBusiness(c,v)+'</td></tr>').join('')+'</tbody></table>';
  }
  function uGeo(c,g){
    const x={...obj(g.status),...obj(g.location),...obj(g.data),...obj(g)},kind=x.kind||(typeof x.status==='string'?x.status:null);
    const unavailable=['geo_denied','denied','geo_unavailable','unavailable','declined','skipped'].includes(kind)||['declined','skipped','permission_denied'].includes(x.reason);
    const reasons={declined:'رفض العميل التوثيق الاختياري',skipped:'تخطّى العميل طلب الموقع',permission_denied:'رفض إذن المتصفح',timeout:'انتهت مهلة طلب الموقع',unsupported:'المتصفح لا يدعم تحديد الموقع',insecure_context:'السياق لا يتيح تحديد الموقع',position_unavailable:'تعذر تحديد الموقع',invalid_position:'الموقع المبلغ عنه غير صالح',browser_error:'تعذر طلب الموقع'};
    const pairs=[['وقت تسجيل دليل الموقع',c.when(g.at)],['وقت قياس الموقع المبلغ عنه',c.when(x.captured_at)],['الخدمة',uService(x.service)],['حالة توثيق الموقع',unavailable?'الموقع غير متاح':kind==='geo_consent'?(x.accepted===true?'موافقة صريحة مسجلة':x.accepted===false?'لم يوافق العميل':'قرار الموافقة غير مسجل'):'بيانات موقع مسجلة'],['سبب عدم التوفر',present(x.reason)?reasons[x.reason]||'سبب محفوظ غير مصنف':null]];
    const a=pick(x,['accuracy','accuracy_m','uncertainty_m']),lat=pick(x,['latitude','lat']),lon=pick(x,['longitude','lng','lon']);
    const finite=v=>typeof v==='number'&&Number.isFinite(v);
    // Do not equate an OS precision permission with the uncertainty from the fix.
    // Approximate rounding is a presentation guard, not a replacement measurement.
    if(!unavailable&&kind!=='geo_consent'){
      pairs.push(['وصف المكان بإفادة العميل — لم يتحقق منه الجهاز',x.place_source==='customer_declared'?'إفادة العميل المسجلة، وليست نتيجة قياس الجهاز':'غير متاح']);
      for(const [label,key]of [['الدولة بإفادة العميل','country'],['المنطقة بإفادة العميل','region'],['المدينة بإفادة العميل','city'],['الحي بإفادة العميل','district']])pairs.push([label,x.place_source==='customer_declared'&&present(x[key])?x[key]:'غير متاح']);
      pairs.push(['المصدر المبلّغ عنه',({browser_geolocation:'واجهة تحديد الموقع بالمتصفح',gps:'مصدر GPS كما ورد',network:'مصدر الشبكة كما ورد',ip:'عنوان الشبكة — موقع تقريبي'}[x.source]||(!present(x.source)?null:'مصدر محفوظ غير مصنف'))]);
      if(finite(a)&&a>=0&&finite(lat)&&Math.abs(lat)<=90&&finite(lon)&&Math.abs(lon)<=180){
        const digits=a===0?6:Math.max(0,Math.min(6,Math.floor(-Math.log10(a/111320))));
        const fix=v=>Number(v.toFixed(digits)).toString();
        pairs.push(['هامش عدم اليقين المبلغ عنه بالمتر',a],['خط العرض — عرض مقرب وفق عدم اليقين',fix(lat)],['خط الطول — عرض مقرب وفق عدم اليقين',fix(lon)],['وصف الدقة المبلغ عنها',a<=100?'هامش عدم يقين لا يتجاوز 100 متر حسب القياس، وليس إثبات دقة نظام التشغيل':'موقع تقريبي حسب هامش عدم اليقين المبلغ عنه']);
      }else pairs.push(['الإحداثيات','غير متاحة للعرض الآمن؛ لا يوجد زوج صالح مع هامش دقة مبلّغ عنه']);
    }
    return c.kv(pairs)+c.message('لا يُستنتج مكان أو حركة أو وضع «الموقع الدقيق» في نظام التشغيل. دقة الأرقام المعروضة لا تتجاوز هامش القياس؛ لا خرائط خارجية ولا بحث عن العنوان.');
  }
  function validateUnified(x,code){
    if(x?.ok!==true||typeof x.applies!=='boolean'||(present(x.code)&&x.code!==code))throw Error('UNIFIED_UNAVAILABLE');
    if(x.applies===false)return x;
    if(epoch(x.from)===null||!x.context||typeof x.context!=='object'||Array.isArray(x.context)||['operations','meters','events','geo'].some(k=>!Array.isArray(x[k])))throw Error('INVALID_UNIFIED');
    const from=epoch(x.from),ids=new Set(),refs=new Set();
    for(const k of ['operations','events','geo']){
      ids.clear();
      for(const row of x[k]){
        if(!row||typeof row!=='object'||Array.isArray(row))throw Error('INVALID_UNIFIED');
        if(k!=='geo'&&(!present(row.id)||!['string','number'].includes(typeof row.id)||ids.has(String(row.id))))throw Error('INVALID_UNIFIED');
        if(present(row.id)){if(ids.has(String(row.id)))throw Error('INVALID_UNIFIED');ids.add(String(row.id));}
        if(epoch(row.at)===null||epoch(row.at)<from)throw Error('UNIFIED_SCOPE');
        if(k==='operations'&&present(row.r97_id)){if(!['string','number'].includes(typeof row.r97_id)||refs.has(String(row.r97_id)))throw Error('INVALID_UNIFIED');refs.add(String(row.r97_id));}
        if(k==='operations'&&!present(row.service))throw Error('INVALID_UNIFIED');
      }
    }
    for(const m of x.meters){if(!m||typeof m!=='object'||!present(m.label))throw Error('INVALID_UNIFIED');for(const k of ['entitled','used','remaining'])if(OWN(m,k)&&m[k]!==null&&!(typeof m[k]==='number'&&Number.isFinite(m[k])&&m[k]>=0)&&!(typeof m[k]==='string'&&/^\d+(?:\.\d+)?$/.test(m[k])))throw Error('INVALID_UNIFIED');}
    return x;
  }
  function unifiedSignature(x){const y={...obj(x)},ctx={...obj(y.context)};delete y.as_of;delete ctx.as_of;y.context=ctx;return stable(y);}
  function joinR97(data){
    const u=data.unified;if(u?.applies!==true)return new Map();
    const all=new Map(arr(data.extras).map(e=>[String(e.row_id),e])),out=new Map();
    for(const op of u.operations){if(!present(op.r97_id))continue;const e=all.get(String(op.r97_id));if(!e||!['calculation','mortgage_archive'].includes(e.kind)||epoch(e.at)===null||epoch(e.at)<epoch(u.from)||(present(op.entry_id)&&present(e.entry_id)&&String(op.entry_id)!==String(e.entry_id)))throw Error('R97_LINK');out.set(String(op.id),e);}
    return out;
  }
  async function loadUnified(deps,code,live){
    live();let x;try{x=await deps.admin(RU,{p_code:code});}catch(e){live();throw Error('UNIFIED_UNAVAILABLE');}live();return validateUnified(x,code);
  }
  async function enrichCatalog(deps,items,live){
    if(!items.length)return new Map();
    if(items.length>50)throw Error('INVALID_UNIFIED');
    const codes=items.map(e=>{if(typeof e.code!=='string'||!e.code.length||e.code.length>200)throw Error('INVALID_UNIFIED');return e.code;});if(new Set(codes).size!==codes.length)throw Error('INVALID_UNIFIED');
    live();let x;try{x=await deps.admin(CU,{p_codes:codes});}catch(e){live();throw Error('UNIFIED_UNAVAILABLE');}live();
    if(x?.ok!==true||!Array.isArray(x.items)||x.items.length>codes.length)throw Error('UNIFIED_UNAVAILABLE');
    const result=new Map();for(const e of x.items){if(!e||!codes.includes(e.code)||result.has(e.code))throw Error('INVALID_UNIFIED');if(e.eligible===true)result.set(e.code,e);}return result;
  }
  function renderNativeRenewal(c,ctx,from){
    const r=obj(ctx.renewal),start=epoch(from);
    const rows=arr(r.completed_redemptions).filter(x=>epoch(x?.redeemed_at)!==null&&start!==null&&epoch(x.redeemed_at)>=start);
    return c.section('دورة التجديد ودليل الاسترداد الأصلي',c.kv([['دورة التجديد الأصلية — معرّف دورة وليس عدد التجديدات',ctx.renewal_cycle]])+c.message('الدورة الأصلية ليست عدد مرات التجديد. يعرض هذا القسم فقط دليل استرداد مكتمل في النطاق الجديد، دون قسيمة أو عرض أو دفعة، ولا يعاد بناء التاريخ السابق. لا يُجمع مع العمليات أو الاستهلاك.')+(rows.length?rows.map(x=>c.kv([['وقت الاسترداد المكتمل الأصلي',c.when(x.redeemed_at)]])).join(''):c.message('لا يوجد دليل استرداد مكتمل مسترجع في النطاق؛ هذا ليس إثباتًا لعدم التجديد.'))+(r.truncated===true?c.message('سجل الاسترداد مقطوع عند حد القراءة؛ لا يُدعى اكتماله.'):''));
  }
  function renderUnified(data){
    const u=validateUnified(data.unified,validCode(data.code?.code)),c=uContext(data),ctx=u.context,linked=joinR97(data),legacyCode=obj(data.code);
    let html=STYLE+'<article class="f99u97-report" dir="rtl" lang="ar"><h1>برنت الاستخدام الموحّد — FINO99</h1>';
    html+='<p class="f99u97-note">توثيق الاستخدامات الجديدة فقط من تاريخ النطاق أدناه، ويشمل الاستخدام الجديد لكود قديم. لا إعادة بناء للتاريخ ولا إعادة احتساب. الأحداث والعمليات والعدادات أدلة مختلفة ولا تُجمع كمرات استخدام إضافية.</p>';
    html+=completenessHtml(c,u);
    if(u.namespace==='f99k')html+=c.message('هذا كود خزنة عقد مستقل، وليس كود باقة. ارتباط الأحداث أمامي لحظة الإدراج فقط. التاريخ السابق وأسماء الأطراف ومحتوى العقود والتوقيعات والموقع الاختياري غير مسترجعة؛ إعادة الإصدار لا تمنح تاريخ الكود السابق.');
    html+=c.section('ملخص الكود والهوية وحدود التوثيق',c.kv([[u.namespace==='f99k'?'كود خزنة العقد المستقل':'الكود التجاري',legacyCode.code],['اسم الباقة الأصلي المثبت',ctx.package_name],['اسم الكود في المصدر',ctx.code_name??legacyCode.name],['صاحب الكود — المصدر الأصلي المثبت',ctx.holder],['اسم مسجل في المصدر — الصفة غير مثبتة',ctx.name],['من أفاد أن الحسبة لنفسه — ليس إثبات ملكية الكود',ctx.self_declarant],['المستفيد المسجل صراحة في السياق — لا يُنسب لعملية',ctx.beneficiary],['جوال مسجل في المصدر — لا يثبت أنه جوال صاحب الكود',ctx.phone],['حالة الكود حسب المصدر',uCodeStatus(ctx,legacyCode)],['الخدمات المسجلة في المصدر — لا تثبت التفويض',arr(ctx.service_labels).length?arr(ctx.service_labels).filter(x=>typeof x==='string').join('، '):uService(ctx.service)],['الحالة الزمنية للكود — مستقلة عن التفعيل',({scheduled:'لم يبدأ الوقت المحدد',expired:'انتهت الصلاحية المحددة',no_recorded_time_block:'لا يوجد مانع زمني مسجل؛ ليس إثبات حق أو تفويض'}[ctx.code_time_status]||null)],['بداية نطاق توثيق الاستخدام — لا يشمل إعادة بناء التاريخ',c.when(u.from)],['وقت استخراج المعاينة',c.when(data.exported_at)],['وقت التفعيل الأصلي',c.when(ctx.activated_at)],['أول دخول أصلي مسجل',c.when(ctx.first_entry)],['آخر نشاط موثق',c.when(ctx.last_activity)],['عدد الدخولات — من العداد الأصلي',ctx.entries],['انتهاء الصلاحية المحدد — ليس إثبات خروج',c.when(ctx.expiry)],['مدة الصلاحية الأصلية بالدقائق',ctx.duration],['مرحلة الخدمة / النشاط الموثق — مستقلة عن حالة الكود',uStage(ctx.stage)]]));
    html+=c.section('الاستحقاق والاستخدام والمتبقي — من العدادات الأصلية',u.meters.length?'<table><thead><tr><th>نوع الاستحقاق</th><th>المستحق</th><th>المستخدم</th><th>المتبقي</th></tr></thead><tbody>'+u.meters.map(m=>'<tr>'+[uLabel(c,m.label),m.entitled,m.used,m.remaining].map(v=>'<td>'+escape(present(v)?c.text(v):'غير متاح')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+c.message('صفر قيمة مسجلة، أما «غير متاح» فغياب حقل من المصدر. لا نحسب المتبقي بالطرح ولا ندمج وحدات الحسبات والعقود والدخولات.'):c.message('العدادات الأصلية غير متاحة؛ لا يعني ذلك استحقاقًا أو استخدامًا يساوي صفرًا.'));
    html+=c.section('كل عملية مستقلة ضمن النطاق الجديد',u.operations.length?u.operations.map((op,i)=>{
      const r=linked.get(String(op.id));let body=c.kv([['وقت العملية الأصلي',c.when(op.at)],['الخدمة',uService(op.service)],['صاحب الكود وفق الدور الأصلي الموثق للعملية',op.holder],['المستفيد كما سُجل لهذه العملية',op.beneficiary],['اسم العميل في العملية كما أُدخل',op.name],['الجوال كما أُدخل لهذه العملية',op.phone],['المرحلة الأصلية',uStage(op.stage)]]);
      body+=c.message('الهوية لا تُستنتج من اسم صاحب الدخول أو من أول ترشيح. القيم المالية ووحداتها كما وردت دون تحويل أو تقريب.');
      if(r){body+=c.message('التفاصيل المالية أدناه مرتبطة صراحة بدليل الاعتماد الأصلي؛ ليست حسبة إضافية ولا نتيجة معاد إنشاؤها.')+'<h3>المدخلات الأصلية المرتبطة</h3>'+uBusiness(c,r.input)+'<h3>المعاملات الأصلية المرتبطة</h3>'+uBusiness(c,r.parameters)+'<h3>النتائج والترشيحات الأصلية المرتبطة</h3>'+uResults(c,r.results);
        if(present(op.inputs))body+='<h3>حقول العملية كما وثقها مصدرها</h3>'+uBusiness(c,op.inputs);
        if(present(op.results))body+='<h3>تفاصيل إضافية محفوظة في العملية</h3>'+uResults(c,op.results);
      }else body+='<h3>المدخلات الأصلية</h3>'+uBusiness(c,op.inputs)+'<h3>النتائج والترشيحات الأصلية</h3>'+uResults(c,op.results);
      body+='<h3>الجهات المستبعدة والأسباب الأصلية</h3>'+uBusiness(c,op.excluded);
      return c.section('العملية '+(i+1)+' — '+c.text(uService(op.service)),body,'f99u103-op-'+i);
    }).join(''):c.message('لا توجد عمليات موثقة في النطاق الجديد؛ قد يوجد دخول أو بدء غير مكتمل في الأحداث والمرحلة، ولا يُستنتج عدم استخدام الخدمة قبل هذا النطاق.'));
    html+=c.section('التسلسل الزمني للإجراءات — مجموعات الدخول الموثقة',renderUTimeline(c,u,data));
    html+=c.section('الموقع الاختياري بحسب الدليل المسجل',u.geo.length?u.geo.map(g=>uGeo(c,g)).join(''):c.message('الموقع غير متاح في السجل؛ لا نفترض موافقة العميل أو رفضه ولا نطلب موقعًا من جهاز المالك.'));
    html+=renderNativeRenewal(c,ctx,u.from);
    if(present(ctx.renewals))html+=c.section('التجديدات الأصلية من مصدر الخدمة',uBusiness(c,ctx.renewals));
    if(present(ctx.entry_records))html+=c.section('دليل الدخول الأصلي من مصدر الخدمة',uBusiness(c,ctx.entry_records));
    // Historical reports remain byte-identical under applies:false. Do not dump
    // their old snapshots into the forward report or repeat R97-linked finance.
    if(data.legacy_evidence===true){
      const ids=new Set(u.operations.filter(x=>present(x.entry_id)).map(x=>String(x.entry_id))),from=epoch(u.from);
      const snapshots=arr(data.snapshots).filter(s=>(epoch(s.recorded_at)??-Infinity)>=from);
      if(snapshots.length)html+=c.section('أدلة حفظ أصلية مستقلة ضمن النطاق — ليست عمليات إضافية',c.message('هذه لقطات أصلية حديثة مستقلة؛ لم تُربط بأي عملية لقرب التوقيت ولم تُجمع في عداد الاستهلاك. لا تتضمن لقطات تاريخية سابقة لبداية النطاق.')+snapshots.map((s,i)=>c.section('دليل حفظ مستقل '+(i+1),c.kv([['وقت الحفظ الأصلي',c.when(s.recorded_at)]])+'<h3>المدخلات المحفوظة في هذا الدليل وحده</h3>'+uBusiness(c,s.input_data)+'<h3>النتيجة الرئيسية والترشيحات المحفوظة في هذا الدليل وحده</h3>'+uResults(c,s.result_data))).join(''));
      const entries=arr(data.entries).filter(e=>ids.has(String(e.id))||(epoch(e.started_at)??-Infinity)>=from||(epoch(e.last_seen_at)??-Infinity)>=from);
      if(!present(ctx.entry_records)&&entries.length)html+=c.section('دليل الدخول الأصلي المرتبط — ليس عمليات إضافية',entries.map(e=>c.kv([['رقم الدخول التجاري الأصلي',e.entry_no],['اسم صاحب الدخول كما سُجل — لا يثبت المستفيد',e.client_name],['الجوال الأصلي كما سُجل',e.phone],['بداية الدخول الأصلية',c.when(e.started_at)],['آخر نشاط أصلي مسجل للدخول',c.when(e.last_seen_at)],['انتهاء الدخول المحدد — ليس إثبات خروج',c.when(e.expires_at)],['حالة الدخول الأصلية',enumText('status',e.status)],['إعادات البدء الأصلية في الدخول',e.restarts_used],['نوع الجهاز من معلومات المتصفح — ليس هوية الجهاز',device(e.user_agent)]])).join(''));
      const restarts=arr(data.restarts_events).filter(e=>(epoch(e.occurred_at)??-Infinity)>=from);
      if(restarts.length)html+=c.section('إعادات البدء الأصلية ضمن النطاق',restarts.map(e=>c.kv([['وقت التسجيل الأصلي',c.when(e.occurred_at)],['دورة التجديد الأصلية',e.renewal_cycle]])).join(''));
      html+=c.message('السجل التاريخي الأصلي محفوظ دون إعادة بناء. لم تُنسخ لقطاته السابقة إلى العمليات الجديدة، والتفاصيل المالية المرتبطة عُرضت مرة واحدة أعلاه.');
    }
    html+=c.section('حدود العرض والخصوصية',c.message('الحقول المعروفة فقط تُعرض. الأسرار ومعرفات الأجهزة والجلسات والطلبات والروابط والحقول التقنية لا تُطبع. الأسماء والجوالات نصوص حرفية آمنة وليست HTML ولا رموز حالات. لا تُستنتج هوية المستفيد ولا توقيع أو إرسال أو اختيار نهائي غير مسجل. بيانات التاريخ السابق لا تُعاد صناعتها. جميع الأوقات الصالحة بتوقيت الرياض حتى الثانية.'));
    return html+'</article>';
    }
  function render(data){if(data?.unified?.applies===true)return renderUnified(data);const html=renderLegacy(data);return data?.unified?.completeness&&completenessState(data.unified).partial?html.replace('</article>',completenessHtml(context(data),data.unified)+'</article>'):html;}
  Object.assign(STAGES,{committed:'حسبة معتمدة أصليًا',archived:'نتيجة مؤرشفة أصليًا',input_conflict:'تعارض في المدخلات — ليس حسبة ناجحة',disabled:'موقوف',scheduled:'مجدول للبدء',activity_recorded:'يوجد نشاط موثق',no_forward_activity:'لا نشاط موثق في النطاق الجديد',offer_visible:'عرض العقد ظاهر حسب المصدر',interest_received:'تم تسجيل الاهتمام',awaiting_acceptance:'بانتظار القبول',acceptance_pending_identity:'قبول بانتظار الهوية',agency_requested:'طلب وكالة مسجل',agency_declined:'رفض الوكالة مسجل',bank_info_pending:'بانتظار بيانات البنك',declined:'عدم رغبة مسجل',OK:'اكتمل الفحص حسب المصدر'});
  Object.assign(SERVICES,{dbr_check:'فحص الاستقطاع العقاري',mortgage_buyout:'شراء المديونية العقارية',bot_mortgage_buyout:'شراء المديونية العقارية',bot_mortgage_quote:'عرض التمويل العقاري','quote:ref':'العقاري المرجعي','quote:custom':'العقاري المخصص'});
  Object.assign(UEVENTS,{service_open:'فتح واجهة الخدمة',contract_shown:'عرض العقد',form_option_select:'اختيار ضمن مدخلات النموذج'});
  Object.assign(UEVENTS,{open:'فتح خدمة مسجل',calculate:'إشارة احتساب مسجلة — ليست إثبات اعتماد',chat_step:'خطوة محادثة أصلية',select:'اختيار محفوظ — ليس إثبات إرسال',selection_saved:'حفظ اختيار أصلي',saved_selection:'اختيار جهة محفوظ',meter_recorded:'تسجيل عداد أصلي',contract_view:'عرض عقد مسجل',contract_decision:'قرار عقد مسجل',offer_prepared:'إعداد عرض عقد',quote_published:'نشر عرض عقد',interest:'طلب مراجعة العقد',acknowledge:'إقرار داخلي — ليس توقيعًا موثقًا',decline:'عدم رغبة مسجلة',request_agency:'طلب وكالة داخلي',skip_agency:'تجاوز طلب الوكالة',s4_decline:'رفض عقد مسجل',s4_question:'طلب توضيح محفوظ',s4_reply:'رد مالك محفوظ'});
  Object.assign(ULABELS,{
    instalments:'الأقساط الأصلية',income_entered:'الدخل كما أُدخل',has_support:'يوجد دعم حسب المصدر',later:'الدعم لاحق حسب المصدر',counted:'حالة احتساب الدعم الأصلية',included:'حالة إدراج الدعم الأصلية',max_overage:'أقصى تجاوز مسجل',rows:'صفوف نتيجة الاستقطاع الأصلية',ratio:'نسبة الاستقطاع بوحدة المصدر',overage:'التجاوز المسجل',available:'متاح حسب الفحص الأصلي',support_included:'تم إدراج الدعم حسب الأصل',
    verifiedPension:'المعاش المتحقق منه كما سُجل',basicSalary:'الراتب الأساسي',personalMonths:'أشهر التمويل الشخصي',otherInstallment:'القسط الآخر',supportMonthly:'الدعم الشهري',supportMonths:'أشهر الدعم',hasPersonal:'يوجد تمويل شخصي',advanceSupport:'دعم مقدم حسب الأصل',increasing:'متزايد حسب الأصل',decreasing:'متناقص حسب الأصل',pensionScheme:'نظام المعاش المسجل',birthHijri:'تاريخ الميلاد الهجري الأصلي',employmentHijri:'تاريخ بداية الخدمة الهجري الأصلي',todayISO:'التاريخ المرجعي الأصلي',serviceMonths:'مدة الخدمة بالأشهر',retirementDate:'تاريخ التقاعد الأصلي',notice:'التنبيه الأصلي',
    seller_name:'اسم البائع كما أُدخل',item:'وصف المبيع كما حُفظ',price:'الثمن الأصلي — لا يُعاد احتسابه',accepted:'القبول المسجل صراحة',fee_amount:'الأتعاب الأصلية',recorded_at:'وقت التسجيل الأصلي',base_fee:'الأتعاب الأساسية',discount_pct:'نسبة الخصم بوحدة المصدر',discount_amount:'مبلغ الخصم الأصلي',final_fee:'الأتعاب النهائية الأصلية',coupon_used:'استخدام قسيمة حسب المصدر'
  });
  for(const k of ['seller_name','item','notice'])LITERAL.add(k);
  const UENUM={yes:'نعم',no:'لا',unknown:'غير معلوم من المصدر',true:'نعم',false:'لا',plain:'الحالة الأساسية',with:'مع الدعم حسب الأصل',without:'دون الدعم حسب الأصل',t1_general:'القاعدة العامة للفئة الأولى',t1_supported:'قاعدة الفئة الأولى المدعومة',t1_beneficiary:'قاعدة المستفيد في الفئة الأولى',t2:'قاعدة الفئة الثانية',sale_offer:'عرض بيع',purchase_agreement:'اتفاق شراء',service_followup:'متابعة خدمة',custom:'مخصص',SUPPORT_GE_INCOME:'الدعم أكبر من الدخل أو يساويه حسب المصدر',INSTALMENTS_GT_INCOME:'الأقساط تتجاوز الدخل حسب المصدر'};
  const TECHNICAL_KEY=/(?:^|_)(?:id|key|token|hash|secret|password|nonce|receipt|request|session|device|version|revision|schema|signature|authorization|source|rules_rev)(?:$|_)/i;
  function completenessState(u){
    const m=obj(u?.completeness),sources=Array.isArray(m.sources)?m.sources:Object.entries(obj(m.sources)).map(([service,v])=>({...obj(v),service:obj(v).service||service})),notes=[];let blocked=false;
    const anyTrue=x=>x===true||(x&&typeof x==='object'&&Object.values(x).some(anyTrue));
    if(m.client_events_complete===false){blocked=true;notes.push('الأحداث المرصودة من العميل مقطوعة بحد القراءة؛ لا يمكن إصدار برنت كامل.');}
    if(m.context_complete===false)notes.push('لم يؤكد المصدر اكتمال سياق الكود؛ قد تكون بعض المصادر الأصلية غير متاحة أو القراءة محدودة.');
    for(const s of sources){
      const clipped=anyTrue(s.reported_truncated)||anyTrue(s.truncated)||s.rows_clipped===true;
      if(clipped){blocked=true;notes.push(catalogService(s.service)+' — يوجد اقتطاع صريح في صفوف المصدر؛ الطباعة محظورة.');}
      else if(s.complete===false||s.complete===null)notes.push(catalogService(s.service)+' — لا يوجد تأكيد اكتمال لهذا المصدر؛ لا يُفسّر الغياب بأنه صفر أو عدم تصرف.');
    }
    if(u?.context?.truncated===true||u?.context?.renewal?.truncated===true||m.context_truncated===true||m.context_rows_clipped===true||anyTrue(obj(u?.context).coverage?.truncated)){blocked=true;notes.push('سياق الدخول / النشاط مقطوع صراحة؛ الطباعة محظورة.');}
    if(m.complete===false&&!notes.length)notes.push('المصدر يعلن أن الأدلة المتاحة جزئية؛ لا يُدعى اكتمالها.');
    if(!OWN(m,'complete'))notes.push('لم يقدّم المصدر مؤشر اكتمال صريحًا؛ هذا عرض للأدلة المسترجعة فقط.');
    return {blocked,partial:m.complete!==true||blocked,notes};
  }
  function catalogService(s){return SERVICES[String(s)]||'مصدر خدمة محفوظ';}
  function completenessHtml(c,u){
    const state=completenessState(u),m=obj(u?.completeness);
    return c.section('حدود اكتمال الأدلة المسترجعة',c.message(state.blocked?'معاينة جزئية فقط — الطباعة وPDF محظوران لوجود صفوف مقطوعة.':state.partial?'تقرير بالأدلة المتاحة فقط — الاكتمال غير مؤكد؛ عدم توفر دليل ليس قيمة صفر.':'المصادر تؤكد اكتمال الاسترجاع ضمن حدود النطاق المعلن، وليس اكتمال كل تصرف واقعي.')+state.notes.map(c.message).join('')+(present(m.client_events_limit)?c.kv([['الحد المعلن لأحداث العميل في القراءة',m.client_events_limit]]):'')+c.message('المصدر غير المتاح بطبيعته يختلف عن الصفوف المقطوعة؛ لا تُنشأ بيانات بديلة لأي منهما.'));
  }
  function catalogUsage(c,e){
    const usage=obj(e.usage),parts=[];
    if(present(e.entries))parts.push('الدخولات الأصلية للكود: '+c.text(e.entries));
    for(const [key,label]of [['shared','الحسبات المشتركة — الدورة الحالية'],['deduct','فحوص الاستقطاع — كامل السجل'],['mortgage_reference','العداد العقاري المرجعي — قد يتداخل مع المشترك']]){
      const m=obj(usage[key]);if(m.complete===true&&present(m.used))parts.push(label+': '+c.text(m.used));
    }
    if(!parts.some(x=>x.includes('الحسبات')||x.includes('فحوص')||x.includes('العداد')))parts.push('تظهر تفاصيل العمليات في البرنت؛ لا يُعمم عداد خدمة واحدة على جميع الخدمات.');
    if(e.complete===false)parts.push('تغطية المصادر جزئية أو غير متاحة؛ لا يُستنتج اكتمال السجل.');
    return parts.join(' • ');
  }
  /* Renderer103 identity + explicit usage consent presentation only. */
  Object.assign(UEVENTS,{identity_declared:'إفادة هوية مسجلة — ليست إثبات ملكية الكود',usage_consent:'قرار الموافقة الاختيارية على توثيق الاستخدام'});
  Object.assign(ULABELS,{
    holder:'اسم في حقل صاحب الكود — الصفة لا تثبت بهذا الحقل وحده',
    code_owner_name:'اسم في حقل صاحب الكود — الصفة لا تثبت بهذا الحقل وحده',
    client_name:'اسم العميل كما أُدخل — الصفة غير مثبتة',clientName:'اسم العميل كما أُدخل — الصفة غير مثبتة',
    self_declarant:'من أفاد أن الحسبة لنفسه — ليس إثبات ملكية الكود',
    calculation_for:'لمن أُجريت الحسبة حسب الاختيار الأصلي — لا يثبت ملكية الكود'
  });
  LITERAL.add('self_declarant');
  const IDENTITY_ROLES={entered_name:'اسم مُدخل — الصفة غير مثبتة',self:'إفادة: الحسبة لنفسي — ليست إثبات ملكية الكود',beneficiary:'مستفيد مُسمّى بإفادة العميل'};
  function uCodeStatus(ctx,code={}){
    const states={assigned:'مخصّص لطرف عقد حسب سجل الخزنة',revoked:'مُلغى حسب سجل الخزنة',expired:'انتهت صلاحيته حسب سجل الخزنة',enabled:'مفعّل في سجل الكود فقط — لا يثبت حقًا أو تفويضًا',disabled:'غير مفعّل في سجل الكود',deleted:'محذوف حسب المصدر',unknown:'حالة التفعيل غير متاحة'};
    if(OWN(states,ctx.code_status))return states[ctx.code_status];
    if(code.enabled===false)return states.disabled;
    if(code.enabled===true)return states.enabled;
    return 'غير متاحة كحالة مستقلة من المصدر؛ النشاط وحده لا يثبت سريان الكود';
  }
  function uIdentityEvent(c,e){
    if(e.kind!=='identity_declared')return '';
    const x=obj(e.identity),sources={re42_initial:'بطاقة الاسم الأولى في المسار الأصلي',re42_other:'الاسم المقبول بعد اختيار الحسبة لشخص آخر',re42_self:'اختيار الحسبة لنفسي بعد استعادة الاسم الأصلي',re42_name_edit:'تعديل اسم مقبول — الصفة غير مثبتة',r67_name_accepted:'الاسم المقبول في فحص الاستقطاع'};
    return c.kv([
      ['الاسم كما أُدخل حرفيًا',typeof x.name==='string'?x.name:null],
      ['صفة الإفادة',IDENTITY_ROLES[x.role]||'صفة غير مثبتة من المصدر'],
      ['مصدر الإفادة',sources[x.source]||'مصدر إفادة غير مصنف'],
      ['حدود الربط',x.binding==='timeline_only_no_operation_receipt'?'إقرار في الخط الزمني — غير منسوب لعملية مالية':'الربط بعملية مالية غير مثبت'],
      ['حدود التحقق','إفادة عميل؛ ليست تحققًا مستقلاً من الهوية أو ملكية الكود']
    ]);
  }
  function uUsageConsent(c,e){
    if(e.kind!=='usage_consent')return '';
    // Generated owner.sql projects data minus service into status. No fallback
    // to e.accepted, e.data, location consent, event presence or truthy strings.
    const status=obj(e.status),decision=status.accepted===true?'موافقة صريحة مسجلة':status.accepted===false?'رفض / سحب موافقة مسجل':'قرار الموافقة غير مسجل بصيغة صالحة';
    return c.kv([['قرار توثيق الاستخدام الاختياري',decision]])+c.message('هذا قرار موافقة للخدمة والدخول والجيل الأصلي فقط؛ لا يثبت استعمال الخدمة أو تنفيذ إجراء مالي، ولا يمنح موافقة الموقع. عدم وجود قرار لا يعني موافقة أو رفضًا.');
  }
  function renderUTimeline(c,u,data){
    const byOp=new Map(u.operations.map((op,i)=>[String(op.id),{op,number:i+1}])),groups=new Map(),entryRows=arr(data.entries);
    for(const e of u.events){const op=e.kind==='identity_declared'?null:byOp.get(String(e.op_id||'')),id=present(e.entry_id)?String(e.entry_id):present(op?.op.entry_id)?String(op.op.entry_id):null,key=id||'unlinked';if(!groups.has(key))groups.set(key,{id,items:[]});groups.get(key).items.push(e);}
    if(!groups.size)return c.message('أحداث منفصلة غير مسجلة ضمن النطاق الجديد.');
    let n=0,out='';for(const group of groups.values()){
      const entry=group.id?entryRows.find(x=>String(x.id)===group.id):null;
      const title=group.id?'أحداث دخول موثق '+(present(entry?.entry_no)?c.text(entry.entry_no):++n):'أحداث بلا ربط دخول صريح';
      out+='<h3>'+escape(title)+'</h3><ol class="f99u97-timeline">'+group.items.map((e,i)=>({e,i})).sort((a,b)=>epoch(a.e.at)-epoch(b.e.at)||a.i-b.i).map(({e})=>{const o=e.kind==='identity_declared'?null:byOp.get(String(e.op_id||''));return '<li>'+c.kv([['وقت الحدث المسجل',c.when(e.at)],['الإجراء',UEVENTS[e.kind]||'حدث محفوظ غير مصنف'],['الوصف المسجل',e.label],['الخدمة',uService(e.service??o?.op.service)],['الجهة كما سُجلت',e.bank],['العملية المرتبطة صراحة',e.kind!=='identity_declared'&&present(e.op_id)?o?.number??'غير متاحة في النطاق الحالي':null],['المرحلة / الخطوة المسجلة',typeof e.step==='number'?e.step:uStage(e.step)]])+uIdentityEvent(c,e)+uUsageConsent(c,e)+'</li>';}).join('')+'</ol>';
    }
    return out+c.message('جُمّعت الأحداث بحسب رابط الدخول الصريح فقط، ورُتبت أوقات كل مجموعة. آخر نشاط موثق ليس سجلًا لكل ضغطة، وطلب المشاركة أو التنزيل لا يثبت نجاحه.');
  }

  function uLabel(c,v){return typeof v==='string'?c.text(v).replace(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)/g,x=>c.when(x)):v;}
  function uContext(data){const c=context(data);c.kv=pairs=>'<dl class="f99u97-kv">'+pairs.map(([k,v])=>'<dt>'+escape(k)+'</dt><dd><bdi dir="'+(/جوال|رقم التواصل/.test(k)?'ltr':'auto')+'">'+escape(c.text(v))+'</bdi></dd>').join('')+'</dl>';return c;}

  const STYLE='<style>.f99u97-report{direction:rtl;text-align:right;color:#142f42;font:14px/1.8 Tahoma,Arial,sans-serif;overflow-wrap:anywhere}.f99u97-report h1{font-size:25px}.f99u97-report h2{font-size:19px;color:#154e66}.f99u97-report h3{font-size:16px}.f99u97-section{border:1px solid #cbd8df;border-radius:10px;padding:14px;margin:14px 0;background:#fff}.f99u97-kv{display:grid;grid-template-columns:minmax(140px,35%) 1fr;margin:10px 0}.f99u97-kv dt,.f99u97-kv dd{padding:5px 8px;border-bottom:1px solid #e1e8ed;margin:0;white-space:pre-wrap}.f99u97-kv dt{font-weight:bold;background:#f2f6f8}.f99u97-chat li,.f99u97-timeline li{margin:9px 0}.f99u97-note{padding:12px;border-right:4px solid #bd8b29;background:#fff9ea}.f99u97-report a{color:#175575}.f99u97-record{break-before:auto}.f99u97-report table{border-collapse:collapse;width:100%}@media(max-width:540px){.f99u97-kv{grid-template-columns:1fr}.f99u97-kv dd{padding-bottom:10px}}@media print{.f99u97-section{border-radius:0;padding:10px}.f99u97-report h2,.f99u97-report h3{break-after:avoid}.f99u97-kv dt,.f99u97-kv dd{break-inside:avoid}.f99u97-report a{color:inherit;text-decoration:none}}</style>';
  function renderLegacy(data) {
    data=obj(data);const c=context(data),code=obj(data.code),entries=arr(data.entries);const entryMap=new Map(entries.filter(e=>present(e.id)).map((e,i)=>[String(e.id),{row:e,index:i}]));
    let html=STYLE+'<article class="f99u97-report" dir="rtl" lang="ar"><h1>سجل استخدام الكود — FINO99</h1>';
    html+='<p class="f99u97-note">هذا تقرير من الحقول المحفوظة في استعلام المالك الحالي، لا إعادة احتساب ولا استعادة بأثر رجعي. عدد اللقطات ليس عدد الحسبات المستهلكة؛ لا تُربط اللقطة بعملية احتساب بمجرد قرب التوقيت. الأرقام كما حُفظت، دون تقريب أو تغيير نسبة أو توليد نتيجة.</p>';
    html+=c.section('ملخص الكود وحدود الباقة',c.kv([
      ['رمز الاستخدام التجاري',code.code],['اسم الباقة / الكود',code.name],['الكود مفعّل',code.enabled],
      ['وقت استخراج هذه النسخة من المتصفح',c.when(data.exported_at)],['تاريخ إنشاء الكود',c.when(code.created_at)],
      ['بداية الصلاحية المحددة',c.when(code.starts_at)],['تفعيل الكود',c.when(code.activated_at)],['انتهاء الصلاحية المحدد (ليس إثبات خروج)',c.when(code.expires_at)],
      ['مدة الباقة المسجلة بالدقائق',code.duration_minutes],['حد الدخولات المسجل',code.max_entries],
      ['الدخولات حسب الاستعلام',data.entry_count],['مرات الاستخدام في سجل الكود',code.use_count],
      ['إجمالي عمليات الاحتساب المسجلة',data.calculations_total],['عمليات الاحتساب في دورة التجديد الحالية',data.calculations_current_cycle],
      ['حد الحسبات في الدورة الحالية — كما سُجل',data.calculations_limit_current_cycle],
      ['إعادة البدء حسب سجل الأحداث',data.restarts_total],['إعادة البدء حسب العدّ القديم للدخولات',data.restarts_legacy_entry_total],
      ['عدد لقطات الحفظ في الاستعلام',data.snapshots_total],['عدد الأرشيفات المرجعية المعروضة',arr(data.archives).length]
    ])+c.message('القيمة صفر تُعرض كما هي، ولا تُفسّر تلقائيًا على أنها غياب أو عدد غير محدود. لا يُستنتج رصيد متبقٍ من عدادات مختلفة.'));
    html+=c.section('التسلسل الزمني الموثّق',buildTimeline(data).length?'<ol class="f99u97-timeline">'+buildTimeline(data).map(e=>'<li>'+(e.ref?'<a href="#'+e.ref+'">'+escape(e.label)+'</a>':escape(e.label))+' — '+escape(c.when(e.time))+'</li>').join('')+'</ol>'+c.message('توقيت الحدث قد يكون وقت حفظه بالخادم؛ لا يوجد ما يثبت توقيت كل ضغط أو إجابة. الأحداث بلا منطقة زمنية موثقة أو بلا وقت تُدرج آخر القائمة دون افتراض ترتيبها الزمني.'):c.message('لا توجد أحداث زمنية محفوظة.'));
    html+=c.section('الدخولات والهويات والأجهزة',entries.length?entries.map((e,i)=>c.section('دخول '+c.text(e.entry_no)+' — '+c.text(e.client_name),c.kv([
      ['رقم الدخول المسجل',e.entry_no],['اسم صاحب الدخول / الكود كما سُجل',e.client_name],['رقم التواصل المسجل',e.phone],
      ['بداية الدخول',c.when(e.started_at)],['آخر نشاط موثّق',c.when(e.last_seen_at)],['انتهاء الدخول المحدد',c.when(e.expires_at)],
      ['حالة الدخول',enumText('status',e.status)],['مرات إعادة البدء في هذا الدخول',e.restarts_used],['نوع الجهاز والمتصفح',device(e.user_agent)]
    ])+location(c,e.location)+c.message('لا تُعرض بصمة الجهاز أو سلسلة المتصفح التقنية، ولا يُستنتج أن دخولين من النوع نفسه جهاز واحد.'),'f99u97-entry-'+i)).join(''):c.message('لا توجد دخولات محفوظة.'));
    html+=c.section('عمليات الاحتساب التي سجلها الخادم',arr(data.calculation_events).length?data.calculation_events.map((e,i)=>{
      const link=entryMap.get(String(e.entry_id||''));return c.section('عملية احتساب مسجلة '+(i+1),c.kv([
        ['وقت اعتماد / تسجيل الاحتساب',c.when(e.completed_at)],['الخدمة المسجلة',enumText('service',e.service)],['دورة التجديد',e.renewal_cycle],
        ['الدخول المرتبط صراحة بالسجل',link?.row.entry_no],['صاحب الدخول المرتبط (لا يثبت المستفيد)',link?.row.client_name]
      ])+c.message('استعلام الاستخدام لا يقدّم معرف ربط تجاري بين هذه العملية ولقطة بعينها؛ المدخلات والمستفيد والترشيحات لكل حفظ بالأسفل دون نسبة مصطنعة لهذه العملية.'),'f99u97-calc-'+i);}).join(''):c.message('عمليات احتساب منفصلة: غير مسجلة في الاستعلام الحالي.'));
    html+=c.section('المدخلات والنتائج والخيارات والإجراءات لكل حفظ',records(data).length?records(data).map(r=>{
      const s=r.row,input=obj(s.input_data),result=obj(s.result_data),link=entryMap.get(String(s.entry_id||''));const list=offers(s.result_data);
      let body=c.kv([['نوع السجل',r.kind==='snapshot'?'لقطة زمنية محفوظة':'أرشيف مرجعي (ليس حسبة إضافية)'],['وقت حفظ اللقطة / آخر تحديث الأرشيف',c.when(r.kind==='snapshot'?s.recorded_at:(s.updated_at??s.created_at))],['وقت إنشاء الأرشيف المرجعي',r.kind==='archive'?c.when(s.created_at):null],['الدخول المرتبط بالسجل',link?.row.entry_no],['اسم صاحب الدخول المرتبط',link?.row.client_name],['اسم العميل في الأرشيف (مرجع مستقل)',s.client_name],['رقم التواصل في الأرشيف',s.phone]]);
      body+='<h3>الهوية والأرقام الأصلية في هذا الحفظ</h3>'+fields(c,input,FIELDS,12);
      body+='<h3>النتائج والترشيحات الأصلية</h3>';
      if(list.items.length)body+=c.message(list.ranked?'القائمة مرتبة كما حُفظت في سجل الترشيحات؛ لا نعيد ترتيبها أو تقييمها.':'هذه قائمة نتائج محفوظة؛ ترتيب العناصر لا يثبت أنها أفضل الترشيحات إلا إذا سُجل ترتيب صريح.')+list.items.map((o,i)=>'<h3>عنصر القائمة '+(i+1)+'</h3>'+fields(c,o,RESULT_FIELDS,11)).join('');
      else body+=c.message('قائمة ترشيحات منفصلة: غير مسجلة. النتيجة المفردة المحفوظة لا تُحوّل إلى ثلاثة ترشيحات ولا تثبت اختيار العميل.')+fields(c,result,RESULT_FIELDS,11);
      if(list.items.length){const primary=Object.fromEntries(Object.entries(result).filter(([k])=>!LIST_KEYS.includes(k)));if(RESULT_FIELDS.some(([,keys])=>keys.some(k=>present(primary[k])))&&!list.items.some(v=>stable(v)===stable(primary)))body+='<h3>النتيجة الرئيسية الأصلية — مستقلة عن قائمة الترشيحات</h3>'+fields(c,primary,RESULT_FIELDS); }
      body+='<h3>ما اختاره العميل صراحة</h3>'+selection(c,result,input);
      body+='<h3>الأسئلة والإجابات والإجراءات بالترتيب المحفوظ</h3>'+chat(c,s.chat_log);
      body+='<h3>البطاقات المرجعية المحفوظة</h3>'+c.message('تعرض الحقول المالية المعروفة فقط، لا صورة بديلة ولا HTML أو بيانات صور أو روابط قد تحمل صلاحية وصول. الصور الأصلية لا تُحمّلها هذه الإضافة.');
      for(const [name,key] of [['البطاقة المختصرة','compact_card_snapshot'],['البطاقة التفصيلية','detailed_card_snapshot']])body+='<h3>'+name+'</h3>'+(Object.keys(obj(s[key])).length?fields(c,s[key],RESULT_FIELDS):c.message('غير مؤرشفة كحقول مالية قابلة للعرض.'));
      return c.section((r.kind==='snapshot'?'لقطة حفظ ':'الأرشيف المرجعي ')+(r.index+1),body,'f99u97-'+r.kind+'-'+r.index);
    }).join(''):c.message('لا توجد مدخلات أو نتائج أو محادثات مؤرشفة.'));
    html+=supplemental(c,data,entryMap);
    html+=c.section('سجل عمليات إعادة البدء',arr(data.restarts_events).length?data.restarts_events.map((e,i)=>{const link=entryMap.get(String(e.entry_id||''));return c.section('إعادة البدء '+(i+1),c.kv([['وقت التسجيل',c.when(e.occurred_at)],['دورة التجديد',e.renewal_cycle],['الدخول المرتبط صراحة',link?.row.entry_no],['اسم صاحب الدخول',link?.row.client_name]]),'f99u97-restart-'+i);}).join(''):c.message('إعادة البدء: لا توجد أحداث منفصلة محفوظة.'));
    html+=c.section('حدود الاسترجاع والخصوصية',c.message('تاريخ تثبيت حفظ اللقطات غير متاح في هذا الاستعلام؛ لا تُفترض تغطية التاريخ كله. الأرشيف قد يكون آخر حالة مدمجة، والمحادثات قد تتكرر داخل اللقطات؛ لذلك لا يُعدّ تكرار الرسالة إجراءً جديدًا.')+c.message('الحقول غير المعروفة، الإعدادات التقنية، الرموز السرية ومعرفات الطلبات والجلسات لا تُعرض. وجود قسم غير مسجل يعني غياب بيانات هذا القسم من الاستعلام، وليس إثبات أن العميل لم يتصرف.')+c.message('العقود المنفصلة وطلبات التنفيذ ومحتوى الرسائل المرسلة ليست ضمن مصدر الاستخدام هذا. الأدلة الحديثة المعروضة تستند إلى الاستعلام الإضافي المعتمد فقط، ولا يُستنتج منها ما لم يُسجل. لم تُنشأ بيانات بديلة ولم تُجرَ إعادة احتساب.'));
    return html+'</article>';
  }
  function access(deps) {
    if(!deps || typeof deps.isOwner!=='function' || typeof deps.admin!=='function' || typeof deps.session!=='function')throw Error('ACCESS_REQUIRED');
    const session=deps.session();
    if(deps.isOwner()!==true || !present(session))throw Error('OWNER_REQUIRED');
    return ()=>{if(deps.isOwner()!==true || deps.session()!==session)throw Error('SESSION_CHANGED');return true;};
  }
  function count(n) {if(typeof n==='string' && /^\d+$/.test(n))n=Number(n);if(!Number.isSafeInteger(n)||n<0)throw Error('INVALID_REPORT');return n;}
  function stable(x) {
    if(x === null || typeof x!=='object')return JSON.stringify(x);
    if(Array.isArray(x))return '['+x.map(stable).join(',')+']';
    return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
  }
  function signature(x) {
    const y={...obj(x)};for(const k of ['snapshots','snapshots_offset','exported_at','timezone','extras','extras_total','code_context','unified'])delete y[k];
    return stable(y);
  }
  function validCode(value) {const x=String(value||'').trim().toUpperCase();if(!/^[A-Z0-9-]{8,32}$/.test(x))throw Error('INVALID_CODE');return x;}
  async function loadLegacyReport(deps,value,progress=()=>{}) {
    const code=validCode(value),live=access(deps);live();
    const first=await deps.admin(RP,{p_code:code,p_offset:0,p_limit:100});live();
    if(first?.ok!==true || String(first.code?.code||'').toUpperCase()!==code || !Array.isArray(first.snapshots))throw Error('INVALID_REPORT');
    const total=count(first.snapshots_total),all=[],seen=new Set(),sig=signature(first);
    function append(batch) {
      for(const row of batch){if(!row || !present(row.id) || seen.has(String(row.id)))throw Error('INCOMPLETE_REPORT');seen.add(String(row.id));all.push(row);}
      if(all.length>total)throw Error('INCOMPLETE_REPORT');
    }
    append(first.snapshots);if(total && !all.length)throw Error('INCOMPLETE_REPORT');
    while(all.length<total) {
      live();const offset=all.length;progress(offset,total);
      const page=await deps.admin(RP,{p_code:code,p_offset:offset,p_limit:100});live();
      if(page?.ok!==true || count(page.snapshots_total)!==total || count(page.snapshots_offset)!==offset || signature(page)!==sig || !Array.isArray(page.snapshots) || !page.snapshots.length)throw Error('REPORT_CHANGED');
      append(page.snapshots);
    }
    live();progress(all.length,total);
    const extra=await loadExtras(deps,code,live,progress);live();
    return {...first,snapshots:all,snapshots_offset:0,...extra,exported_at:new Date().toISOString(),timezone:'Asia/Riyadh'};
  }
  async function loadReport(deps,value,progress=()=>{}) {
    const code=validCode(value),live=access(deps);
    // A failed new read is NOT the same as applies:false. Never hide it behind
    // an apparently complete legacy fallback, including for an old code.
    const unified=await loadUnified(deps,code,live);live();
    const needsLegacy=unified.namespace!=='f99k'&&(unified.applies===false||unified.operations.some(op=>present(op.r97_id)));
    const legacy=needsLegacy?await loadLegacyReport(deps,code,progress):{code:{code,name:pick(unified.context,['package_name','code_name'])},exported_at:new Date().toISOString(),timezone:'Asia/Riyadh'};live();
    const report={...legacy,legacy_evidence:needsLegacy,unified};joinR97(report);return report;
  }
  async function verifyPrint(deps,report) {
    const live=access(deps),code=validCode(report.code?.code);live();if(completenessState(report.unified).blocked)throw Error('REPORT_TRUNCATED');
    // Re-authorize via ORIGINAL owner calls and re-read every legacy + modern
    // page. Count/context alone cannot detect an in-place modification. No RPC
    // in this unit consumes, admits, resumes or recomputes a calculation.
    const fresh=await loadReport(deps,code);live();if(completenessState(fresh.unified).blocked)throw Error('REPORT_TRUNCATED');
    if(signature(fresh)!==signature(report)||stable(fresh.snapshots)!==stable(report.snapshots)||
       extraContextSignature({ok:true,...fresh})!==extraContextSignature({ok:true,...report})||
       stable(fresh.extras)!==stable(report.extras)||
       unifiedSignature(fresh.unified)!==unifiedSignature(report.unified))throw Error('REPORT_CHANGED');
    return live;
  }
  async function printReport(deps,report,pdf=false) {
    const check=await verifyPrint(deps,report);check();
    if(typeof w.F99Reports97?.print!=='function')throw Error('PRINT_UNAVAILABLE');
    const html=render(report);check();
    // Shared API receives an escaped, RTL BODY FRAGMENT; never a whole document.
    const issued=await w.F99Reports97.print('سجل استخدام الكود — FINO99',html,{pdf:pdf===true,guard:check,compact:report.unified?.applies===true});check();if(issued!==true)throw Error('PRINT_FAILED');return true;
  }
  const ERROR={ACCESS_REQUIRED:'لم تُربط إضافة التقرير بأدوات المالك الأصلية.',OWNER_REQUIRED:'يلزم دخول المالك المعتمد لقراءة التقرير أو طباعته.',SESSION_CHANGED:'تغيرت جلسة المالك؛ أُغلقت المعاينة ولم يُصدر تقرير.',INVALID_CODE:'أدخل رمز الاستخدام التجاري الصحيح وحده.',INVALID_REPORT:'تعذر التحقق من عقد البيانات؛ لم يُعرض تقرير غير موثوق.',INCOMPLETE_REPORT:'السجل غير مكتمل أو يحتوي تكرارًا؛ لم يُصدر تقرير ناقص.',REPORT_CHANGED:'تغير السجل أثناء القراءة أو قبل الطباعة؛ أعد استعراضه أولًا.',PRINT_UNAVAILABLE:'خدمة الطباعة المشتركة غير محملة؛ لا توجد طباعة بديلة غير مصرح بها.',PRINT_FAILED:'تعذرت الطباعة أو إصدار PDF. لم يُؤكَّد إنشاء الملف؛ أعد المحاولة.',EXTRA_UNAVAILABLE:'لم تتوفر قراءة الأدلة الحديثة المصرح بها؛ لا يمكن إصدار تقرير كامل حتى إتمام اعتماد مصدرها وربطه.'};
  Object.assign(ERROR,{UNIFIED_UNAVAILABLE:'تعذرت القراءة الموحّدة المصرح بها؛ لم تكتمل المعاينة أو يصدر برنت بديل.',INVALID_UNIFIED:'صيغة التوثيق الموحّد غير مكتملة أو مكررة؛ لم يُصدر تقرير.',UNIFIED_SCOPE:'ورد دليل خارج نطاق التوثيق الجديد أو بوقت غير موثق؛ لم يُصدر التقرير.',REPORT_TRUNCATED:'المعاينة جزئية لوجود صفوف مقطوعة بحد القراءة؛ لم يُصدر PDF أو برنت يوحي بالاكتمال.',R97_LINK:'تعذر التحقق من الربط الصريح بالدليل المالي الأصلي؛ لم يُصدر تقرير ناقص.'});
  function safeError(e) {return ERROR[e?.message]||'تعذر التحقق من المركزية أو رفضت الصلاحية. لم يُعرض رد تقني أو بيانات سرية؛ أعد المحاولة بعد التحقق من دخول المالك.';}
  let activeClose=null;
  function open(deps) {
    access(deps);
    if(!w.document)throw Error('ACCESS_REQUIRED');
    activeClose?.();const d=w.document,previous=d.activeElement;let disposed=false,report=null,reportCheck=null,serial=0,catalogSerial=0,catalogOffset=0,catalogTotal=0,catalogFilter='',catalogPending=false;
    // Presentation opt-in only: older entrances must retain their original UI.
    const ownerHome=deps.ownerPrintHome===true,bodyOverflow=d.body.style.overflow;
    let reportView=false,listScroll=0,listFocus=null;
    const shell=d.createElement('div');shell.id='f99u97-modal';shell.dir='rtl';shell.setAttribute('role','dialog');shell.setAttribute('aria-modal','true');shell.setAttribute('aria-label','سجل استخدام الكود — المالك');
    shell.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#081c30b8;overflow:auto;padding:12px;direction:rtl;color:#142f42;font:14px/1.8 Tahoma,Arial,sans-serif';
    const panel=d.createElement('article');panel.style.cssText='max-width:1050px;margin:auto;background:white;padding:18px;border-radius:14px';shell.append(panel);
    if(ownerHome){shell.className='f99op101';shell.lang='ar';shell.setAttribute('aria-label','البرنتات — المالك');panel.className='f99op101-panel';}
    const node=(tag,text,host=panel)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;host.append(n);return n;};
    const bar=node('div');bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center';
    const h=node('h1',ownerHome?'البرنتات':'سجل استخدام الكود — المالك',bar);h.style.fontSize='23px';
    const focusQuiet=n=>{if(!n?.isConnected)return;try{n.focus({preventScroll:true});}catch(_){n.focus();}};
    const close=()=>{if(disposed)return;disposed=true;serial++;catalogSerial++;report=null;reportCheck=null;preview.replaceChildren();catalogue.replaceChildren();shell.remove();w.clearInterval(watcher);d.removeEventListener('keydown',keys);if(ownerHome){d.body.style.overflow=bodyOverflow;focusQuiet(previous);}else if(previous?.isConnected)previous.focus();if(activeClose===close)activeClose=null;};
    const button=(host,label,fn)=>{const b=node('button',label,host);b.type='button';b.style.cssText='font:inherit;min-height:42px;padding:8px 14px;border:1px solid #b7cbd6;border-radius:8px;background:#eef5f8;color:#143f58;cursor:pointer';b.addEventListener('click',()=>{try{access(deps);Promise.resolve(fn()).catch(error);}catch(e){error(e);}});return b;};
    const error=e=>{if(disposed)return;if(e?.message==='SESSION_CHANGED'||e?.message==='OWNER_REQUIRED'){close();return;}notice.textContent=safeError(e);};
    const homeBtn=button(bar,ownerHome?'الرئيسية':'إغلاق',close);
    if(ownerHome){
      bar.className='f99op101-header';h.tabIndex=-1;homeBtn.dataset.action='home';
      const studio=button(bar,'المطبوعات السابقة',()=>{
        if(typeof w.openFINOPrintStudio!=='function'){notice.textContent='خدمة المطبوعات الأصلية غير محملة؛ أعد تحميل الصفحة.';return;}
        // Remove this dialog, its focus trap and scroll lock BEFORE native routing.
        close();w.openFINOPrintStudio();
        const studio=d.querySelector('#printStudio.active');
        if(studio){
          studio.dataset.owner101Visit='';
          const endVisit=()=>{delete studio.dataset.owner101Visit;observer.disconnect();w.removeEventListener('pagehide',endVisit);w.removeEventListener('f99owner:destroyed',endVisit);};
          const observer=new w.MutationObserver(()=>{if(!studio.classList.contains('active'))endVisit();});
          observer.observe(studio,{attributes:true,attributeFilter:['class']});w.addEventListener('pagehide',endVisit);w.addEventListener('f99owner:destroyed',endVisit);
        }
      });studio.dataset.action='previous-prints';
    }
    const intro=node('p',ownerHome?'برنت الكود الكامل من السجل الأصلي — قراءة فقط.':'قراءة فقط من أدوات المالك القائمة. اللقطات ليست حسبات جديدة. لا تصدير JSON ولا تحميل صور أو روابط خارجية.');
    const searchBox=ownerHome?node('section'):panel;
    const label=node('label',ownerHome?'البحث بكود العميل':'رمز الكود المطلوب: ',searchBox),code=node('input',undefined,label);code.type='text';code.dir='ltr';code.autocomplete='off';code.maxLength=32;code.setAttribute('aria-label','رمز الكود المطلوب');code.style.cssText='font:inherit;padding:10px;margin:8px;border:1px solid #a7bfce;border-radius:8px';
    const actions=node('div',undefined,searchBox);actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
    const notice=node('p');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
    const output=ownerHome?node('div'):actions;
    const preview=node('section');preview.setAttribute('aria-label','معاينة التقرير');
    const catalogBox=node('details');node('summary','الأكواد المستخدمة — البحث والتحميل على دفعات',catalogBox);
    let query=null;
    if(!ownerHome){const searchLabel=node('label','بحث بالاسم أو الكود: ',catalogBox);query=node('input',undefined,searchLabel);query.type='search';query.maxLength=180;}
    let catalogNotice=notice;
    if(ownerHome){
      intro.className='f99op101-intro';searchBox.className='f99op101-search';notice.className='f99op101-notice';notice.tabIndex=-1;
      code.autocapitalize='characters';code.spellcheck=false;code.setAttribute('enterkeyhint','search');code.setAttribute('autocorrect','off');
      output.className='f99op101-output';output.hidden=true;preview.className='f99op101-preview';preview.tabIndex=-1;preview.hidden=true;
      catalogBox.className='f99op101-catalog';catalogBox.open=true;catalogBox.firstElementChild.textContent='سجل الأكواد المستخدمة';
      node('p','الأحدث أولًا بحسب آخر دخول مسجّل، وليس وقت آخر حسبة أو نشاط.',catalogBox).className='f99op101-order';
      catalogNotice=node('p',undefined,catalogBox);catalogNotice.className='f99op101-catalog-status';catalogNotice.setAttribute('role','status');catalogNotice.setAttribute('aria-live','polite');
    }
    const catBar=node('div',undefined,catalogBox),catalogue=node('section',undefined,catalogBox);
    if(ownerHome){catBar.className='f99op101-catalog-actions';catalogue.className='f99op101-rows';catalogue.setAttribute('aria-label','الأكواد المستخدمة');}
    const canDisplay=()=>{if(disposed || !shell.isConnected)throw Error('SESSION_CHANGED');};
    const clearReport=()=>{report=null;reportCheck=null;preview.replaceChildren();printBtn.disabled=true;pdfBtn.disabled=true;};
    const showReport=()=>{
      if(!ownerHome)return;
      if(!reportView){listScroll=shell.scrollTop;listFocus=d.activeElement;}
      reportView=true;code.blur();searchBox.hidden=true;catalogBox.hidden=true;output.hidden=false;preview.hidden=false;
      shell.scrollTop=0;focusQuiet(notice);
    };
    const backToCatalog=()=>{
      if(!ownerHome||!reportView)return;
      serial++;clearReport();run.disabled=false;reportView=false;output.hidden=true;preview.hidden=true;searchBox.hidden=false;catalogBox.hidden=false;notice.textContent='';
      // Keep the actual catalogue DOM, loaded pages and the selected row intact.
      const target=listFocus?.isConnected&&listFocus!==code?listFocus:run;
      focusQuiet(target);shell.scrollTop=listScroll;
    };
    const run=button(actions,ownerHome?'بحث واستعراض البرنت':'استعراض سجل الاستخدام',async()=>{
      canDisplay();const task=++serial;clearReport();notice.textContent='التحقق وقراءة سجل الكود من المركزية…';
      showReport();run.disabled=true;if(ownerHome)preview.setAttribute('aria-busy','true');
      const waiting=w.F99ServiceWait?.scope?.(()=>shell,'generic');
      try {
        const fence=access(deps);waiting?.touch?.();
        const value=await loadReport(deps,code.value,(n,total)=>{if(task===serial&&!disposed)notice.textContent='قراءة اللقطات '+n+' / '+total;});
        canDisplay();fence();if(task!==serial)return;
        report=value;reportCheck=fence;preview.innerHTML=render(value);const coverage=completenessState(value.unified);printBtn.disabled=coverage.blocked;pdfBtn.disabled=coverage.blocked;notice.textContent=coverage.blocked?'معاينة جزئية — الطباعة وPDF محظوران بسبب صفوف مقطوعة.':coverage.partial?'المعاينة تعرض الأدلة المتاحة فقط؛ راجع حدود الاكتمال. الطباعة تعيد التحقق من السجل.':'اكتملت المعاينة ضمن النطاق المعلن؛ الطباعة تعيد التحقق من الصلاحية وثبات السجل.';
        if(ownerHome){preview.removeAttribute('aria-busy');focusQuiet(preview);shell.scrollTop=0;}
      }catch(e){if(task===serial&&!disposed){clearReport();error(e);}}
      finally{waiting?.end?.();if(!disposed&&task===serial){run.disabled=false;if(ownerHome)preview.removeAttribute('aria-busy');}}
    });
    if(ownerHome){run.dataset.action='search-code';button(output,'رجوع لسجل الأكواد',backToCatalog).dataset.action='back-to-codes';}
    const doPrint=async(pdf)=>{
      canDisplay();if(!report)return;reportCheck();printBtn.disabled=true;pdfBtn.disabled=true;
      notice.textContent='التحقق من صلاحية المالك وثبات السجل قبل الإصدار…';const value=report,task=serial;
      try {const live=await verifyPrint(deps,value);canDisplay();reportCheck();live();if(task!==serial||value!==report)throw Error('REPORT_CHANGED');if(typeof w.F99Reports97?.print!=='function')throw Error('PRINT_UNAVAILABLE');
        const html=render(value);reportCheck();const issued=await w.F99Reports97.print('سجل استخدام الكود — FINO99',html,{pdf:pdf===true,compact:value.unified?.applies===true,guard:()=>{canDisplay();reportCheck();live();if(task!==serial||value!==report)throw Error('REPORT_CHANGED');}});if(issued!==true)throw Error('PRINT_FAILED');canDisplay();if(task!==serial||value!==report)return;reportCheck();notice.textContent=pdf?'اكتمل طلب إصدار PDF عبر خدمة الطباعة المشتركة.':'اكتمل طلب الطباعة عبر خدمة الطباعة المشتركة.';
      }catch(e){if(ownerHome&&(disposed||task!==serial||value!==report))return;clearReport();error(ERROR[e?.message]?e:Error('PRINT_FAILED'));}
      finally{if(!disposed){printBtn.disabled=!report;pdfBtn.disabled=!report;}}
    };
    const printBtn=button(output,'طباعة التقرير',()=>doPrint(false)),pdfBtn=button(output,'تصدير PDF',()=>doPrint(true));printBtn.disabled=true;pdfBtn.disabled=true;
    button(output,'نسخ الكود وحده',async()=>{canDisplay();reportCheck?.();const value=validCode(code.value);if(!w.navigator?.clipboard?.writeText)throw Error('COPY_UNAVAILABLE');await w.navigator.clipboard.writeText(value);canDisplay();access(deps);notice.textContent='نُسخ رمز الاستخدام وحده.';});
    code.addEventListener('input',()=>{serial++;clearReport();run.disabled=false;});code.addEventListener('keydown',e=>{if(e.key==='Enter')run.click();});
    async function loadCatalog(reset) {
      canDisplay();if(catalogPending)return;catalogPending=true;if(searchBtn)searchBtn.disabled=true;nextBtn.disabled=true;
      const task=++catalogSerial,live=access(deps);const waiting=w.F99ServiceWait?.scope?.(()=>shell,'generic');
      try {
        if(reset){catalogOffset=0;catalogFilter=ownerHome?'':query.value.trim();catalogue.replaceChildren();}
        if(ownerHome){catalogue.setAttribute('aria-busy','true');retryBtn.hidden=true;catalogNotice.textContent='جارٍ تحميل سجل الأكواد…';}
        waiting?.touch?.();const response=await deps.admin(RC,{p_offset:catalogOffset,p_limit:50,p_filter:catalogFilter});live();canDisplay();if(task!==catalogSerial)return;
        if(response?.ok!==true||!Array.isArray(response.items))throw Error('INVALID_REPORT');
        const total=count(response.total);if(!reset&&total!==catalogTotal)throw Error('REPORT_CHANGED');catalogTotal=total;
        if(!response.items.length&&catalogOffset<total)throw Error('INCOMPLETE_REPORT');
        const enrichment=await enrichCatalog(deps,response.items,live);live();canDisplay();if(task!==catalogSerial)return;
        const c=context({response,enrichment:[...enrichment.values()]});
        if(ownerHome&&catalogOffset+response.items.length>catalogTotal)throw Error('REPORT_CHANGED');
        for(const raw of response.items){
          if(!enrichment.has(raw.code))continue; // Authoritative customer eligibility; excluded owner/admin rows never render.
          const e={...raw,unified_catalog:enrichment.get(raw.code)};
          if(ownerHome){
            const row=button(catalogue,'',()=>{code.value=validCode(e.code);focusQuiet(row);run.click();});row.className='f99op101-row';row.dataset.code=String(e.code||'');
            const uc=e.unified_catalog;
            const role={holder:'اسم مسجل بصفة صاحب الكود في المصدر',beneficiary:'المستفيد',entered_name:'اسم مُدخل — الصفة غير مثبتة',self:'من أفاد أن الحسبة لنفسه — ليس إثبات ملكية الكود',explicit_self_declaration:'من أفاد أن الحسبة لنفسه — ليس إثبات ملكية الكود',unspecified:'اسم مسجل غير محدد الصفة'}[uc.name_role]||({calculation_holder:'صاحب الكود — الدور الأصلي المثبت',entry_declared_name:'اسم دخول مسجل — لا يثبت المستفيد',native_name_unclassified:'اسم أصلي غير محدد الصفة',contract_client_declared_name:'اسم عميل العقد — صفة المستفيد غير مثبتة',deduct_name_unclassified:'اسم فحص الاستقطاع — صفة المستفيد غير مثبتة'}[uc.name_role]||'اسم مسجل غير محدد الصفة');
            node('span',present(uc.holder)?'صاحب الكود — المصدر الأصلي المثبت: '+c.text(uc.holder):present(uc.name)?role+' كما أُدخل: '+c.text(uc.name):arr(e.client_names).length?'أسماء دخولات أصلية — لا تثبت المستفيد: '+e.client_names.map(c.text).join('، '):'الاسم: '+ABSENT,row).className='f99op101-client';
            if(present(uc.holder)&&present(uc.name)&&uc.name!==uc.holder)node('span',role+' كما أُدخل: '+c.text(uc.name),row);
            if(present(uc.self_declarant))node('span','من أفاد أن الحسبة لنفسه — ليس إثبات ملكية الكود: '+c.text(uc.self_declarant),row);
            if(present(uc.beneficiary))node('span','المستفيد كما أُدخل: '+c.text(uc.beneficiary),row);
            node('span','حالة الكود حسب المصدر: '+uCodeStatus(uc,e),row);
            node('span','آخر نشاط موثق: '+c.when(uc.last_activity),row).className='f99op103-last-activity';
            const codeLine=node('span',e.namespace==='f99k'?'كود خزنة عقد: ':'الكود: ',row);node('bdi',c.text(e.code),codeLine).dir='ltr';
            if(present(e.code_name))node('span','اسم الكود: '+c.text(e.code_name),row);
            node('span','آخر دخول مسجّل: '+c.when(e.last_use),row).className='f99op101-last-entry';
            node('span',catalogUsage(c,uc),row).className='f99op101-counts';
            node('span','مشاهدة البرنت الكامل',row).className='f99op101-open';
            continue;
          }
          const card=node('section',undefined,catalogue);card.style.cssText='padding:10px;border:1px solid #d4dfe6;margin:10px 0;border-radius:8px';
          node('h3',c.text(e.code_name||e.code),card);
          node('p','الكود: '+c.text(e.code)+' • آخر نشاط موثق: '+c.when(e.unified_catalog.last_activity)+' • تظهر تفاصيل العمليات في البرنت',card);
          node('p','أسماء دخولات أصلية — لا تثبت المستفيد: '+(arr(e.client_names).length?e.client_names.map(c.text).join('، '):ABSENT),card);
          button(card,'استعراض سجل هذا الكود',()=>{code.value=validCode(e.code);run.click();});
        }
        catalogOffset+=response.items.length;if(catalogOffset>catalogTotal)throw Error('REPORT_CHANGED');nextBtn.hidden=catalogOffset>=catalogTotal;catalogNotice.textContent=ownerHome&&catalogTotal===0?'لا توجد أكواد مستخدمة مسجلة.':'أكواد العملاء المعروضة: '+catalogue.children.length+' • فُحص '+catalogOffset+' من '+catalogTotal+' سجل مصدر؛ قد توجد سجلات إدارية مستبعدة.';
      }catch(e){if(!disposed){if(!ownerHome||['INVALID_REPORT','INCOMPLETE_REPORT','REPORT_CHANGED','UNIFIED_UNAVAILABLE','INVALID_UNIFIED'].includes(e?.message)){catalogue.replaceChildren();if(ownerHome)catalogOffset=0;}nextBtn.hidden=true;
        if(ownerHome&&e?.message!=='SESSION_CHANGED'&&e?.message!=='OWNER_REQUIRED'){catalogNotice.textContent=safeError(e);retryBtn.hidden=false;}
        else error(e);
      }}
      finally{waiting?.end?.();catalogPending=false;if(!disposed){if(searchBtn)searchBtn.disabled=false;nextBtn.disabled=false;if(ownerHome)catalogue.removeAttribute('aria-busy');}}
    }
    const searchBtn=ownerHome?null:button(catBar,'بحث / عرض الأكواد المستخدمة',()=>loadCatalog(true)),nextBtn=button(catBar,'تحميل المزيد',()=>loadCatalog(false));nextBtn.hidden=true;
    const retryBtn=ownerHome?button(catBar,'إعادة تحميل السجل',()=>loadCatalog(catalogOffset===0)):null;if(retryBtn)retryBtn.hidden=true;
    if(ownerHome){catalogBox.append(catBar);nextBtn.dataset.action='more-codes';retryBtn.dataset.action='retry-codes';}
    const keys=e=>{if(e.key==='Escape'){e.preventDefault();if(ownerHome&&reportView)backToCatalog();else close();return;}if(e.key==='Tab'){const focus=[...shell.querySelectorAll('button,input,a[href],summary')].filter(n=>!n.disabled&&!n.hidden&&n.getClientRects().length);if(!focus.length)return;const first=focus[0],last=focus[focus.length-1];if(ownerHome&&!focus.includes(d.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();}else if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus();}}};
    d.addEventListener('keydown',keys);d.body.append(shell);if(ownerHome){d.body.style.overflow='hidden';focusQuiet(h);}else code.focus();
    // Never keep confidential previews after owner logout/token change. No RPC polling.
    const sessionLive=access(deps),watcher=w.setInterval(()=>{try{sessionLive();}catch(_){close();}},350);
    activeClose=close;
    // Same catalogue reader and owner authorization; ONE first page, never prefetch.
    if(ownerHome)loadCatalog(true).catch(error);
    return {close,element:shell};
  }
  return Object.freeze({version:'103.2.0-local',open,render,buildTimeline,loadReport,printReport,verifyPrint,safeError});
});
