/* FINO99 R98: native observations only; no network/storage outside parent ctx. */
(function (w) {
  'use strict';
  const D = w.document;
  const ERROR = {
    OWNER_UNAUTHORIZED:'انتهت صلاحية المالك أو لم يتطابق الجهاز.',
    SCAN_REASON_REQUIRED:'سبب التعديل إلزامي.', SCAN_REQUEST_CONFLICT:'تعارض معرف الطلب؛ أعد المحاولة بطلب جديد.',
    SCAN_SELECTION_UNKNOWN_OR_EXCLUDED:'الاختيار غير موجود في الفترة أو مستبعد مسبقاً. أعد الفحص.',
    INSUFFICIENT_UNEXCLUDED_CODES:'لا توجد أكواد غير مستبعدة تكفي العدد المطلوب.',
    SCAN_AMOUNT_REQUIRES_COMPLETE_ESTIMATE:'خصم المبلغ يتطلب تقديراً موثقاً لكل الأكواد المتبقية وألا يتجاوز الإجمالي.',
    CLEAR_SEARCH_BEFORE_ADJUSTMENT:'امسح نص البحث وأعد الفحص قبل الاستبعاد.',
    DOCUMENTED_SCAN_VALUATION_REQUIRED:'يلزم مفتاح الباقة والقيمة ومصدر التقدير الموثق.',
    INVALID_SCAN_ESTIMATE_PARTS:'الخصم والعمولة التقديريان لا يجوز أن يتجاوزا قيمة الكود.',
    ACTIVATION_TEXT_FORBIDDEN:'لا تلصق أكواد تفعيل في السبب أو مصدر التقدير.',
    SCAN_ALREADY_REVERSED:'تم التراجع عن هذا التعديل سابقاً.',
    INVALID_SCAN_PERIOD:'حدد تاريخي البداية والنهاية بالترتيب، أو اتركهما فارغين لكامل الفترة.',
    INVALID_SCAN_COMPARISON:'حدد تاريخي المقارنة بالترتيب.', INVALID_SCAN_AMOUNT:'أدخل مبلغاً غير سالب بمنزلتين عشريتين كحد أقصى.'
  };
  Object.assign(ERROR,{RESCAN_REQUIRED:'أعد الفحص للفترة والمرشحات الحالية أولاً.',SELECT_CODES:'حدد كوداً واحداً على الأقل.',INVALID_SCAN_QUANTITY:'حدد مفتاح الباقة وعدداً صحيحاً من 1 إلى 500.'});
  Object.assign(ERROR,{SCAN_EXPORT_LIMIT_EXCEEDED:'يتجاوز التفصيل 600 كود مرصود. اختر فترة أو باقة أضيق، أو صدّر الملخص فقط؛ لم تُقتطع البيانات.',SCAN_SNAPSHOT_CHANGED:'تغيرت سجلات الرصد أو التعديلات منذ العرض. أعد الفحص ثم اطلب التصدير من جديد؛ لم تُصدّر بيانات مختلفة بصمت.',INVALID_EXACT_CODE_LOOKUP:'أدخل من 1 إلى 50 كوداً كاملاً، كل كود في سطر مستقل.',AMBIGUOUS_ACTIVATION_LOOKUP:'تعذر تحديد كود بشكل فريد؛ لم يتم اختيار أي سجل.'});
  function el(tag, text, cls) { const n=D.createElement(tag); if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n; }
  function fmt(v) { return v==null?'غير معروف':new Intl.NumberFormat('ar-SA',{maximumFractionDigits:2}).format(v); }
  function at(v) { if(!v)return 'غير معروف'; const d=new Date(v);return Number.isNaN(d.getTime())?'غير معروف':new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(d); }
  function period(r) { return r.from?r.from+' — '+r.to:'كامل الفترة'; }
  function opaque(id) { return 'رصد '+String(id||'').slice(0,8); }
  function field(host, label, type, value) { const box=el('label',null,'g98s-field'),t=el('span',label),i=el('input');i.type=type||'text';i.value=value||'';box.append(t,i);host.append(box);return i; }
  function button(host, label, fn) { const b=el('button',label);b.type='button';b.addEventListener('click',fn);host.append(b);return b; }
  function money(i) { const s=i.value.trim();if(!s)return null;if(!/^\d{1,12}(\.\d{1,2})?$/.test(s))throw Error('INVALID_SCAN_AMOUNT');return s; }
  function mount(container,ctx,initial) {
    if(!container||!ctx||typeof ctx.scan!=='function'||typeof ctx.live!=='function')throw Error('SCAN_CONTEXT_REQUIRED');
    let dead=false,busy=false,report=null,history=null,historyOffset=0,lastFilter=null;
    const disabledBefore=new Map();
    const selected=new Set();
    container.replaceChildren();container.dir='rtl';container.classList.add('g98s');
    const style=el('style');style.textContent='.g98s{font-family:inherit;color:#152a36;line-height:1.65}.g98s *{box-sizing:border-box}.g98s h3{margin:8px 0}.g98s .g98s-note{padding:12px;background:#eef5f5;border-right:4px solid #267b78;border-radius:6px;margin:10px 0}.g98s .g98s-grid{display:flex;flex-wrap:wrap;gap:12px;align-items:end}.g98s .g98s-field{display:flex;flex-direction:column;gap:4px;min-width:150px;flex:1}.g98s input,.g98s select,.g98s textarea{font:inherit;padding:9px;border:1px solid #b8c8cb;border-radius:7px;max-width:100%;background:#fff;color:#142c37}.g98s input[type=checkbox]{min-width:20px}.g98s button{font:inherit;border:1px solid #196d67;background:#fff;color:#14544f;border-radius:7px;padding:9px 14px;margin:4px;cursor:pointer}.g98s button:disabled{opacity:.45;cursor:not-allowed}.g98s .g98s-primary{background:#155c57;color:white}.g98s .g98s-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:14px 0}.g98s .g98s-card{border:1px solid #d3e1e1;padding:12px;border-radius:9px;background:#f8fbfb}.g98s .g98s-card strong{display:block;font-size:1.25em}.g98s .g98s-scroll{overflow:auto}.g98s table{border-collapse:collapse;min-width:650px;width:100%;font-size:.9em}.g98s td,.g98s th{text-align:right;padding:9px;border-bottom:1px solid #dce6e6;vertical-align:top}.g98s details{border:1px solid #d3e1e1;border-radius:8px;padding:12px;margin-top:12px}.g98s summary{font-weight:bold;cursor:pointer}.g98s .g98s-status{min-height:1.6em;color:#555}.g98s .g98s-error{color:#9b2424}.g98s .g98s-muted{color:#66777a;font-size:.9em}.g98s textarea{width:100%;min-height:70px}';container.append(style);
    container.append(el('h3','نمو المتجر عن طريق الفحص'));
    container.append(el('p','فحص عند الطلب لسجلات الدخول الأصلية فقط. لا يُعد استخدام الكود بيعاً أو إيراداً مدفوعاً. لا تُعرض أكواد التفعيل هنا أو في التصدير.','g98s-note'));
    const filters=el('div',null,'g98s-grid');container.append(filters);
    const from=field(filters,'من تاريخ الرياض','date'),to=field(filters,'إلى تاريخ الرياض (شامل)','date'),pkg=field(filters,'مفتاح الباقة الأصلي (اختياري)'),search=field(filters,'بحث باسم الباقة أو مرجع الرصد');
    if(initial&&typeof initial==='object'){if(/^\d{4}-\d{2}-\d{2}$/.test(initial.from||''))from.value=initial.from;if(/^\d{4}-\d{2}-\d{2}$/.test(initial.to||''))to.value=initial.to;}
    const comparison=el('details');comparison.append(el('summary','مقارنة فترتين (اختياري)'));const cg=el('div',null,'g98s-grid');comparison.append(cg);container.append(comparison);
    const cf=field(cg,'بداية الفترة المقارنة','date'),ct=field(cg,'نهاية الفترة المقارنة','date');
    const actions=el('div');container.append(actions);
    const scanBtn=button(actions,'ابدأ الفحص',()=>load(0));scanBtn.className='g98s-primary';
    button(actions,'كامل الفترة',()=>{if(!live())return;from.value='';to.value='';cf.value='';ct.value='';load(0);});
    const exportBtn=button(actions,'معاينة / تصدير تفصيلي لكل النتائج',()=>exportReport(true));exportBtn.disabled=true;
    const exportSummaryBtn=button(actions,'معاينة / تصدير ملخص الفترة',()=>exportReport(false));exportSummaryBtn.disabled=true;
    const status=el('div','لم يبدأ الفحص. لا يوجد فحص تلقائي.','g98s-status');status.setAttribute('role','status');container.append(status);
    const result=el('div');container.append(result);
    const lookup=el('details');lookup.append(el('summary','تحديد أكواد موجودة بالمطابقة التامة — بطلب المالك فقط'));container.append(lookup);
    lookup.append(el('p','أعد الفحص أولاً. يمكنك لصق كود موجود أو مجموعة أكواد، كل كود في سطر. المطابقة حساسة لحالة الأحرف ولا تنشّط أو تستهلك أي كود. تُمسح المدخلات فور الطلب ولا تُعرض في النتائج أو التصدير أو السجل.','g98s-muted'));
    const codesArea=el('textarea');codesArea.setAttribute('aria-label','أكواد موجودة للمطابقة التامة فقط');codesArea.autocomplete='off';codesArea.spellcheck=false;lookup.append(codesArea);
    button(lookup,'ابحث بالمطابقة التامة دون استخدام الكود',lookupCodes);const lookupBox=el('div');lookup.append(lookupBox);
    const adjust=el('details');adjust.append(el('summary','تعديلات محاسبية داخل التقرير فقط'));container.append(adjust);
    adjust.append(el('p','تُحفظ التعديلات كتاريخ غير قابل للحذف. اختيار الأكواد يتم بمراجع رصد آمنة؛ الاستبعاد لا يغيّر الكود أو صلاحيته أو سجلاته. يُثبّت أعضاء الاستبعاد لحظة اعتماده.','g98s-muted'));
    const reason=field(adjust,'سبب إلزامي — دون بيانات شخصية أو أكواد تفعيل');reason.maxLength=500;
    const ag=el('div',null,'g98s-grid');adjust.append(ag);
    const quantity=field(ag,'عدد أكواد الباقة للاستبعاد','number');quantity.min='1';quantity.max='500';
    button(ag,'استبعاد العدد من الباقة',()=>mutate('adjust',{kind:'quantity',quantity:Number(quantity.value)},true));
    button(ag,'استبعاد المحدد في الصفحة',()=>mutate('adjust',{kind:'codes',code_ids:Array.from(selected)},true));
    const amount=field(ag,'مبلغ يخصم من التقدير لهذه الفترة','text');amount.inputMode='decimal';
    button(ag,'خصم المبلغ التقديري',()=>{try{return mutate('adjust',{kind:'amount',amount:money(amount)},true);}catch(e){fail(e);}});
    adjust.append(el('p','استبعاد العدد يتطلب تحديد مفتاح الباقة، ويختار أقدم الأكواد غير المستبعدة بشكل ثابت. الاستبعادات تنطبق على الرصد المثبّت فقط عبر الفترات المتداخلة، لا على الاستخدامات المستقبلية خارجها. خصم المبلغ مرتبط بالفترة والباقة نفسيهما ولا يوزع على فترات أخرى.','g98s-muted'));
    const val=el('details');val.append(el('summary','أساس موثّق للتقدير — اختياري وليس سعراً حالياً'));container.append(val);
    val.append(el('p','أدخل أساساً تعرفه وتوثقه بنفسك. القيمة لكل كود مرصود فريد وليست لكل دخول أو عملية شراء. الحقول الفارغة تبقى غير معروفة؛ الصفر لا يُستنتج. تسري فترة التقدير وفق أول دخول للكود داخل الفترة المطلوبة.','g98s-muted'));
    const vg=el('div',null,'g98s-grid');val.append(vg);
    const unit=field(vg,'قيمة الوحدة التقديرية بالريال'),discount=field(vg,'خصم تقديري صريح للوحدة (اختياري)'),commission=field(vg,'عمولة تقديرية صريحة للوحدة (اختياري)');[unit,discount,commission].forEach(x=>x.inputMode='decimal');
    const source=field(val,'مصدر التقدير / وثيقة الأساس (دون أكواد تفعيل)');source.maxLength=500;
    const vr=field(val,'سبب تسجيل / تغيير التقدير');vr.maxLength=500;
    button(val,'حفظ التقدير الموثق للفترة والباقة المحددتين',()=>{
      try{return mutate('valuation',{unit_value:money(unit),unit_discount:money(discount),unit_commission:money(commission),source:source.value.trim(),basis:'owner_documented',reason:vr.value.trim()},false);}catch(e){fail(e);}
    });
    const hd=el('details');hd.append(el('summary','سجل التعديلات والتراجعات — عند الطلب'));container.append(hd);
    const hg=el('div',null,'g98s-grid');hd.append(hg);
    const hs=field(hg,'بحث في السبب أو مصدر التقدير أو الباقة'),hf=field(hg,'من تاريخ تسجيل التعديل','date'),ht=field(hg,'إلى تاريخ التسجيل','date');
    const sort=D.createElement('select');[['desc','الأحدث أولاً'],['asc','الأقدم أولاً']].forEach(([v,t])=>{const o=el('option',t);o.value=v;sort.append(o);});sort.setAttribute('aria-label','ترتيب السجل');hg.append(sort);
    button(hg,'عرض السجل',()=>loadHistory(0));const historyBox=el('div');hd.append(historyBox);

    function live() { const ok=!dead&&ctx.live()&&container.isConnected!==false;if(!ok&&!dead){report=null;history=null;selected.clear();container.replaceChildren();}return ok; }
    function fail(e) { if(!live())return;const code=String(e&&e.message||e);status.textContent=ERROR[code]||'تعذر تنفيذ الطلب. راجع المدخلات أو أعد المحاولة بعد التحقق من جلسة المالك.';status.classList.add('g98s-error');if(ctx.notice)ctx.notice(status.textContent,true); }
    function form() { const f={from:from.value||null,to:to.value||null,package_key:pkg.value.trim()||null,search:search.value.trim()||null};
      if((!!f.from)!=(!!f.to)||(f.from&&f.to<f.from))throw Error('INVALID_SCAN_PERIOD');
      if(cf.value||ct.value){if(!cf.value||!ct.value||ct.value<cf.value)throw Error('INVALID_SCAN_COMPARISON');f.compare_from=cf.value;f.compare_to=ct.value;}return f; }
    function controls(on) {
      busy=on;
      if(on){disabledBefore.clear();container.querySelectorAll('button').forEach(b=>{disabledBefore.set(b,b.disabled);b.disabled=true;});}
      else {disabledBefore.forEach((was,b)=>{b.disabled=was;});disabledBefore.clear();scanBtn.disabled=false;}
      exportBtn.disabled=on||!report;exportSummaryBtn.disabled=on||!report;
    }
    async function call(action,data) { if(!live())return null;const r=await ctx.scan(action,data);if(!live())return null;if(!r||r.ok!==true)throw Error(r&&r.reason||'SCAN_FAILED');return r; }
    async function exportReport(detail) {
      if(!live()||busy||!report)return;
      try {
        const f=form();if(JSON.stringify(f)!==JSON.stringify(lastFilter))throw Error('RESCAN_REQUIRED');
        const before=report;controls(true);
        const r=await call(detail?'export':'summary',Object.assign({},f,{offset:0,limit:25}));if(!r)return;
        if((detail&&(!before.snapshot||before.snapshot!==r.snapshot))||JSON.stringify(before.totals)!==JSON.stringify(r.totals)){
          report=null;selected.clear();result.replaceChildren();throw Error('SCAN_SNAPSHOT_CHANGED');
        }
        if(detail&&(r.rows.length!==Number(r.total_rows)||r.rows.length>600||new Set(r.rows.map(x=>x.code_id)).size!==r.rows.length))throw Error('SCAN_SNAPSHOT_CHANGED');
        const t=r.totals;
        // Strict positive projection: no activation values, refs, IDs, source documents or free owner text.
        const data={trusted:true,reportKind:'scan',title:'تقرير رصد استخدام الأكواد وليس مبيعات فعلية',period:r.from?period(r):'كل الفترات',source:'رصد استخدام الأكواد وليس مبيعات فعلية'+(r.from?'':' — كامل الفترة'),uses:t.unique_codes,commission:null,revenue:null,
          summary:[{label:'scan_unique',value:t.unique_codes,external:true},{label:'scan_entries',value:t.entries,external:true},{label:'scan_excluded',value:t.excluded_codes,external:true},{label:'scan_adjusted',value:t.adjusted_codes,external:true},{label:'scan_unvalued',value:t.unvalued_codes,external:true},{label:'scan_estimate',value:t.estimated_after_adjustments,external:false},{label:'scan_estimate_discount',value:t.estimated_discount,external:false},{label:'scan_estimate_commission',value:t.estimated_commission,external:false}],
          rows:detail?r.rows.map(x=>({package:x.package_label||'باقة غير موثقة الاسم',at:x.first_at,uses:x.entries})):[],
          notes:[detail?'التفاصيل لكامل نتائج الفترة لا للصفحة المعروضة؛ تشمل الرصد الأصلي، والاستبعادات المحاسبية مفصولة في الملخص.':'ملخص كامل الفترة دون صفوف تفصيلية.','جميع الأوقات بتوقيت الرياض. لا تتضمن النسخة أكواد تفعيل أو معرفات العملاء أو المراجع الداخلية.','تقدير الوحدة لكود مرصود فريد وليس لكل دخول؛ لا يضاف إلى المبيعات المستوردة ولا ينشئ استحقاق عمولة.'].concat(r.notes||[])};
        if(live())ctx.export(data);
      }catch(e){fail(e);}finally{if(live())controls(false);}
    }
    async function load(offset) {
      if(!live()||busy)return;let f;try{f=form();}catch(e){fail(e);return;}
      controls(true);status.classList.remove('g98s-error');status.textContent='جارٍ الفحص عند الطلب…';
      try {const r=await call('report',Object.assign({},f,{offset,limit:25}));if(!r)return;report=r;lastFilter=f;selected.clear();lookupBox.replaceChildren();paint();status.textContent='اكتمل الفحص — '+at(r.as_of)+' (الرياض).';}
      catch(e){fail(e);}finally{if(live())controls(false);}
    }
    async function lookupCodes() {
      if(!live()||busy)return;
      try {
        const f=form();if(!report||JSON.stringify(f)!==JSON.stringify(lastFilter))throw Error('RESCAN_REQUIRED');if(f.search)throw Error('CLEAR_SEARCH_BEFORE_ADJUSTMENT');
        const codes=codesArea.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);codesArea.value='';
        if(codes.length<1||codes.length>50||codes.some(x=>x.length>200))throw Error('INVALID_EXACT_CODE_LOOKUP');
        controls(true);const r=await call('lookup',Object.assign({},f,{codes}));if(!r)return;lookupBox.replaceChildren();
        lookupBox.append(el('p','مطابق داخل فترة الرصد: '+fmt(r.matched)+' من '+fmt(r.requested)+' مدخلاً. غير المطابق قد يكون غير موجود أو بلا دخول داخل الفترة؛ لا تُعرض الأكواد نفسها.'));
        r.rows.forEach(x=>{const row=el('div',null,'g98s-card');row.append(el('span','المدخل '+x.input_index+' — '+opaque(x.code_id)+' — '+(x.package_label||'اسم الباقة غير موثوق')+' — '+at(x.first_at)));
          const b=button(row,x.excluded?'مستبعد مسبقاً':'تحديد مرجع الرصد',()=>{if(!live())return;selected.add(x.code_id);b.textContent='تم تحديد مرجع الرصد';b.disabled=true;});b.disabled=!!x.excluded;lookupBox.append(row);});
      }catch(e){codesArea.value='';fail(e);}finally{if(live())controls(false);}
    }
    function paint() {
      if(!live()||!report)return;result.replaceChildren();const r=report,t=r.totals;
      const cards=el('div',null,'g98s-cards');result.append(cards);
      [['أكواد مرصودة فريدة',t.unique_codes],['سجلات دخول',t.entries],['مستبعد محاسبياً',t.excluded_codes],['بعد الاستبعاد',t.adjusted_codes],['قيمة تقديرية موثقة (ر.س)',t.estimated_after_adjustments],['أكواد بلا تقييم',t.unvalued_codes],['خصومات تقديرية (ر.س)',t.estimated_discount],['عمولات تقديرية غير مستحقة (ر.س)',t.estimated_commission]].forEach(([k,v])=>{const c=el('div',k,'g98s-card');c.append(el('strong',fmt(v)));cards.append(c);});
      result.append(el('p','الفترة: '+period(r)+' — الرياض. عدد الدخول لا يساوي عدد الأكواد ولا عدد المبيعات.','g98s-muted'));
      if(t.unvalued_codes>0)result.append(el('p','تقدير جزئي موثق فقط: '+fmt(t.known_estimate)+' ر.س؛ الإجمالي غير معروف لغياب تقييم بعض الأكواد.','g98s-note'));
      if(t.amount_exceeds_current_estimate)result.append(el('p','تنبيه: تغير التقدير أو الاستبعادات وأصبح خصم المبلغ أكبر من التقدير الحالي. لم تُنشأ قيمة سالبة؛ راجع السجل.','g98s-note'));
      if(r.comparison){const c=r.comparison;result.append(el('p','مقارنة '+c.from+' — '+c.to+': '+fmt(c.totals.unique_codes)+' كوداً مرصوداً / '+fmt(c.totals.entries)+' دخول. التغير في الأكواد الفريدة: '+(c.unique_growth_percent==null?'غير قابل للحساب (أساس المقارنة صفر)':fmt(c.unique_growth_percent)+'٪')+'، وليس نمو المبيعات.','g98s-note'));}
      const scroll=el('div',null,'g98s-scroll'),table=el('table'),head=el('tr');['اختيار','مرجع آمن','الباقة','أول رصد (الرياض)','آخر رصد','سجلات الدخول','الحالة','أساس تقديري للوحدة'].forEach(x=>head.append(el('th',x)));table.append(head);
      r.rows.forEach(x=>{const tr=el('tr'),td=el('td'),check=el('input');check.type='checkbox';check.disabled=!!x.excluded;check.setAttribute('aria-label','تحديد '+opaque(x.code_id));check.addEventListener('change',()=>{if(!live())return;if(check.checked)selected.add(x.code_id);else selected.delete(x.code_id);});td.append(check);tr.append(td);
        [opaque(x.code_id),(x.package_label||'اسم غير موثوق')+(x.package_key?' ['+x.package_key+']':''),at(x.first_at),at(x.last_at),fmt(x.entries),x.excluded?'مستبعد محاسبياً':'رصد فقط',x.unit_value==null?'غير معروف':fmt(x.unit_value)+' ر.س — '+(x.valuation_source||'أساس موثق من المالك')].forEach(v=>tr.append(el('td',v)));table.append(tr);});
      scroll.append(table);result.append(scroll);if(!r.rows.length)result.append(el('p','لا توجد سجلات دخول مطابقة. لا يستنتج ذلك بيعاً أو عدم بيع.'));
      const nav=el('div');result.append(nav);button(nav,'السابق',()=>load(Math.max(0,r.offset-r.limit))).disabled=r.offset===0;
      nav.append(el('span','الصفحة '+(Math.floor(r.offset/r.limit)+1)+' — '+fmt(r.total_rows)+' كوداً في نتائج الفحص'));
      button(nav,'التالي',()=>load(r.offset+r.limit)).disabled=r.offset+r.rows.length>=r.total_rows;
      exportBtn.disabled=busy;
    }
    async function mutate(action,extra,needsReport) {
      if(!live()||busy)return;
      let f;try { f=form();if(needsReport&&(!report||JSON.stringify(f)!==JSON.stringify(lastFilter)))throw Error('RESCAN_REQUIRED');
        if(needsReport&&f.search)throw Error('CLEAR_SEARCH_BEFORE_ADJUSTMENT');
        if(action==='valuation'&&!f.package_key)throw Error('DOCUMENTED_SCAN_VALUATION_REQUIRED');
        if(action==='adjust'&&extra.kind==='quantity'&&(!f.package_key||!Number.isInteger(extra.quantity)||extra.quantity<1||extra.quantity>500))throw Error('INVALID_SCAN_QUANTITY');
        if(action==='adjust'&&extra.kind==='codes'&&!extra.code_ids.length)throw Error('SELECT_CODES');
        const why=extra.reason||reason.value.trim();if(!why)throw Error('SCAN_REASON_REQUIRED');
        if(typeof ctx.uid!=='function')throw Error('SCAN_CONTEXT_REQUIRED');
        controls(true);const r=await call(action,Object.assign({},f,extra,{reason:why,request_id:ctx.uid()}));if(!r)return;
        report=null;selected.clear();result.replaceChildren();lookupBox.replaceChildren();exportBtn.disabled=true;status.textContent='حُفظ التعديل في السجل. أعد الفحص لعرض النتيجة المحدثة.';if(ctx.notice)ctx.notice(status.textContent,false);
      }catch(e){fail(e);}finally{if(live())controls(false);}
    }
    async function loadHistory(offset) {
      if(!live()||busy)return;controls(true);
      try {const r=await call('history',{from:hf.value||null,to:ht.value||null,search:hs.value.trim()||null,sort:sort.value,offset,limit:25});if(!r)return;history=r;historyOffset=offset;paintHistory();}
      catch(e){fail(e);}finally{if(live())controls(false);}
    }
    function paintHistory() {
      if(!live()||!history)return;historyBox.replaceChildren();
      const kinds={codes:'استبعاد المحدد',quantity:'استبعاد عدد من الباقة',amount:'خصم من التقدير',valuation:'تقييم موثق',undo:'تراجع محفوظ'};
      history.rows.forEach(x=>{const box=el('div',null,'g98s-card');box.append(el('strong',(kinds[x.kind]||x.kind)+' — '+at(x.at)));box.append(el('p',x.reason));box.append(el('p','الفترة: '+(x.from?x.from+' — '+x.to:'كامل الفترة')+' | الباقة: '+(x.package_key||'الكل')+' | أعضاء مثبتون: '+fmt(x.members)+(x.amount!=null?' | مبلغ: '+fmt(x.amount):'')+(x.unit_value!=null?' | قيمة وحدة تقديرية: '+fmt(x.unit_value):'')+(x.source?' | المصدر: '+x.source:''),'g98s-muted'));
        if(x.reversed)box.append(el('p','تم التراجع عنه مع حفظ الأصل.'));else if(x.kind!=='undo')button(box,'التراجع عن التعديل',async()=>{if(!live()||busy)return;const why=reason.value.trim();if(!why){fail(Error('SCAN_REASON_REQUIRED'));return;}controls(true);try {const r=await call('undo',{id:x.id,reason:why,request_id:ctx.uid()});if(!r)return;report=null;selected.clear();result.replaceChildren();historyBox.replaceChildren();status.textContent='تم تسجيل التراجع. أعد الفحص أو عرض السجل عند الطلب.';}catch(e){fail(e);}finally{if(live())controls(false);}});historyBox.append(box);});
      if(!history.rows.length)historyBox.append(el('p','لا توجد تعديلات مطابقة.'));
      const nav=el('div');historyBox.append(nav);button(nav,'السجل السابق',()=>loadHistory(Math.max(0,historyOffset-25))).disabled=historyOffset===0;nav.append(el('span',fmt(history.total_rows)+' حدثاً'));button(nav,'السجل التالي',()=>loadHistory(historyOffset+25)).disabled=historyOffset+history.rows.length>=history.total_rows;
    }
    return function cleanup(){dead=true;report=null;history=null;selected.clear();container.replaceChildren();};
  }
  w.F99G98Scan=Object.freeze({mount});
})(window);
