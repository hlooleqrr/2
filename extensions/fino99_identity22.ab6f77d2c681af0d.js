/* Round22 C: central owner identity, isolated beneficiary and original calculator. */
(function () {
  'use strict';
  const defs = [
    ['morning','الترحيب الصباحي والمسائي','ترحيب صباحي','صباح الخير يا {client}، حياك الله'],
    ['evening','الترحيب الصباحي والمسائي','ترحيب مسائي','مساء الخير يا {client}، حياك الله'],
    ['name','سؤال اسم العميل','طلب الاسم','نتعرف عليك، وش اسمك الكريم؟'],
    ['name_error','سؤال اسم العميل','اسم غير مكتمل','اكتب اسمًا واضحًا من حرفين على الأقل.'],
    ['identity_error','سؤال اسم العميل','تعذر حفظ الهوية','تعذر حفظ الاسم في المركزية. حاول مجددًا.'],
    ['continue','سؤال اسم العميل','متابعة','متابعة'],
    ['cancel','الحسبة لنفسه أو لشخص آخر','رجوع','العودة للحسبة الحالية'],
    ['choose','الحسبة لنفسه أو لشخص آخر','لمن الحسبة','يا {client}، الحسبة لك أو لشخص ثاني؟'],
    ['self','الحسبة لنفسه أو لشخص آخر','لنفسي','لنفسي'],
    ['other','الحسبة لنفسه أو لشخص آخر','لشخص آخر','لشخص آخر'],
    ['beneficiary','الحسبة لنفسه أو لشخص آخر','اسم المستفيد','يا {client}، وش اسم الشخص اللي بنحسب له؟'],
    ['work','جهة العمل والبنك والراتب','جهة العمل','يا {client}، اذكر جهة عمل {beneficiary}.'],
    ['bank','جهة العمل والبنك والراتب','بنك الراتب','يا {client}، اختر البنك اللي ينزل عليه راتب {beneficiary}.'],
    ['salary','جهة العمل والبنك والراتب','راتب المستفيد','حياك الله يا {client}، كم راتب {beneficiary}؟'],
    ['settlement','جهة العمل والبنك والراتب','السداد المبكر','يا {client}، كم مبلغ السداد المبكر لتمويل {beneficiary}؟'],
    ['external','جهة العمل والبنك والراتب','الالتزامات','يا {client}، كم التزامات {beneficiary} الشهرية الأخرى؟'],
    ['saved','الحسبة لنفسه أو لشخص آخر','البيانات المحفوظة','يا {client}، بياناتك المحفوظة جاهزة، وتقدر تعدلها قبل اعتماد الحسبة.'],
    ['saved_use','الحسبة لنفسه أو لشخص آخر','اعتماد جهة العمل والبنك','متابعة بجهة العمل والبنك المحفوظين'],
    ['edit','الحسبة لنفسه أو لشخص آخر','تعديل البيانات','تعديل البيانات'],
    ['end','انتهاء الحسبة','انتهاء الحسبة مع رصيد','يا {client}، انتهت حسبتك. تقدر تراجع النتائج أو تبدأ حسبة جديدة.'],
    ['end_empty','انتهاء الحسبة','انتهاء الحسبة بلا رصيد','يا {client}، انتهت حسبتك. تقدر تراجع النتائج. استهلكت رصيد الحسبات المخصص للباقة.'],
    ['who','الهوية','صاحب الحسبة ومن أجراها (حسبة لشخص آخر)','صاحب الحسبة: {beneficiary_name} • أجرى الحسبة: {code_owner_name}'],
    ['balance','بداية حسبة جديدة','الرصيد والمدة','المتبقي: {remaining_text} من {max}. صلاحية الكود حتى {expiry}.'],
    ['last','بداية حسبة جديدة','استخدام واحد متبقٍ','آخر حسبة'],
    ['new','بداية حسبة جديدة','بدء جديد','أبدأ حسبة جديدة'],
    ['review','انتهاء الحسبة','مراجعة النتائج','أراجع النتائج'],
    ['unknown','بداية حسبة جديدة','تعذر قراءة الرصيد','تعذر التحقق من الرصيد. يمكنك مراجعة النتائج، ولا تبدأ حسبة جديدة قبل التحقق.'],
    ['ask','ما بعد النتيجة','سؤال ما بعد النتيجة','يا {beneficiary}، ودّك تسأل عن شيء في الحسبة؟'],
    ['q_installment','ما بعد النتيجة','سؤال القسط','كم القسط؟'],
    ['q_cash','ما بعد النتيجة','سؤال الكاش','كم يصفّى لي كاش؟'],
    ['q_lower25','ما بعد النتيجة','طلب تقليل القسط','أبي أقلل قسطي.'],
    ['q_amount','ما بعد النتيجة','طلب تقليل مبلغ التمويل','أبي أقلل مبلغ التمويل.'],
    ['q_next_bank','ما بعد النتيجة','الجهة المرشحة التالية','الجهة المرشحة التالية'],
    ['q_back','ما بعد النتيجة','الرجوع للمبلغ الأساسي','الرجوع للمبلغ الأساسي'],
    ['q_back_installment','ما بعد النتيجة','الرجوع للقسط الأساسي','الرجوع للقسط الأساسي'],
    ['q_term','ما بعد النتيجة','طلب تقليل مدة التمويل','أبي أقلل مدة التمويل.'],
    ['q_term_back','ما بعد النتيجة','الرجوع للمدة الأساسية','الرجوع للمدة الأساسية'],
    ['term_ask','ما بعد النتيجة','سؤال مدة التمويل','كم شهر تبي تخلي مدة تمويلك؟'],
    ['more25','ما بعد النتيجة','عنوان الخيارات الإضافية','خيارات إضافية للحسبة'],
    ['q_cash_reduce','ما بعد النتيجة','تقليل مبلغ الكاش','أبي أقلل مبلغ الكاش.'],
    ['q_max','ما بعد النتيجة','الرجوع لأعلى تمويل','الرجوع لأعلى تمويل'],
    ['q_summary','ما بعد النتيجة','تلخيص الحسبة','تلخيص الحسبة'],
    ['q_compare','ما بعد النتيجة','مقارنة الترشيحات','مقارنة الترشيحات'],
    ['new25','ما بعد النتيجة','زر حسبة جديدة','ابدأ حسبة جديدة'],
    ['exit25','ما بعد النتيجة','زر الخروج','الخروج'],
    ['exhausted25','ما بعد النتيجة','انتهاء رصيد الحسبات','انتهى عدد الحسبات المتاحة في باقتك. نتيجتك كاملة أعلاه وتقدر تراجعها قبل الخروج.'],
    ['exit_warn','الخروج من الحسبة','تأكيد الخروج','تبي تطلع من الحسبة؟'],
    ['exit_yes','الخروج من الحسبة','زر تأكيد الخروج','نعم، خروج'],
    ['exit_back','الخروج من الحسبة','زر إلغاء الخروج','إلغاء'],
    ['last36','بداية حسبة جديدة','تنبيه آخر حسبة','تنبيه: هذه آخر حسبة متاحة في باقتك.']
  ];
  window.F99Texts?.register(defs.map(([k,category,label,text]) => ({key:'c22.'+k,category,label,text,vars:['client','beneficiary','code_owner_name','beneficiary_name','remaining','remaining_text','max','expiry']})));
  function T(k,v={}) { const d=defs.find(x=>x[0]===k); const fallback=d[3].replace(/\{(\w+)\}/g,(_,n)=>String(v[n]??''));return window.F99T('c22.'+k,v,fallback); }
  const clean=v=>typeof cleanClientName==='function'?cleanClientName(v):String(v||'').trim().slice(0,40);
  const e=()=>window.finoCentralRestoreEntry?.()||{};
  const ownerName=()=>clean(codeOwner||clientName);
  const vars=()=>({client:ownerName(),beneficiary:beneficiary||ownerName(),code_owner_name:ownerName(),beneficiary_name:beneficiary||ownerName()});
  const countAr=k=>typeof window.F99CalcCountAr==='function'?window.F99CalcCountAr(k):String(k);
  const key=()=>String(e().code_id||e().codeId||'')+'|'+String(e().entryToken||'');
  let identityKey='', beneficiary='', saved={}, self=true, choosing=false, endId='', codeOwner='';
  const originalRpc=window.finoRpc;
  window.finoRpc=function(fn,args,...rest){if(fn==='fino_client_save_case'&&args?.p_input&&identityKey===key())args={...args,p_input:{...args.p_input,client_name:ownerName(),beneficiary_name:beneficiary||ownerName(),calculation_for:self?'self':'other'},p_event:args.p_event?{...args.p_event,code_owner_name:ownerName(),beneficiary_name:beneficiary||ownerName(),calculation_for:self?'self':'other'}:args.p_event};if(fn==='fino_client_save_case'&&typeof rest[1]==='function')return Promise.resolve(rest[1](args));return originalRpc.call(this,fn,args,...rest);};
  // r24: show the beginning of a new message and let the customer scroll down himself.
  function scroll(node) { if(window.F99BuyoutScroll?.request(node))return;requestAnimationFrame(()=>{if(window.F99BuyoutScroll?.request(node))return;const c=document.getElementById('finoBotChat');if(!c||!node?.isConnected)return;c.scrollTo({top:Math.max(0,node.offsetTop-c.offsetTop-8),behavior:'smooth'});}); } // F99-BUYOUT-SCROLL0213: no delayed re-scroll of an existing row
  const transient=r=>!r?.ok||/timeout|canceling statement|57014|lock|connection|fetch|network|50[023]/i.test(String(r?.data?.reason||r?.error||''));
  async function identity(name=null,data=null) { const entry=e(); let r=null;
    // IDENTITY_STALE_SESSION0239: old entry replies cannot accept a new entry's name.
    const identityRecord=activeAccess?.record,identityPackage=identityRecord?.centralData?.config?.f99x;
    const identityScoped=identityRecord?.central===true && !identityRecord.owner && (identityPackage?.effective_package_key||identityPackage?.store_package_key||identityPackage?.package_key)==='pkg-e5ae5ee6-47b0-4ad8-bc25-f6b51408d5e8';
    const identityEpoch=identityScoped && typeof f99QuotaSessionEpoch==='number'?f99QuotaSessionEpoch:null;
    const identityCurrent=()=>{if(!identityScoped)return true;const current=e();return current.entryToken===entry.entryToken && current.deviceId===entry.deviceId && (identityEpoch===null || identityEpoch===f99QuotaSessionEpoch);};
    for(let n=0;n<3;n++){if(!identityCurrent())throw Error('IDENTITY_STALE_SESSION');r=await window.finoRpc('f99r22_client_identity',{p_entry_token:entry.entryToken,p_device_id:entry.deviceId,p_name:name,p_self_data:data},14000);if(!identityCurrent())throw Error('IDENTITY_STALE_SESSION');if(r?.ok&&r.data?.ok===true)return r.data;if(!transient(r))break;if(n<2)await new Promise(x=>setTimeout(x,n?1600:700));}
    throw Error('IDENTITY_UNAVAILABLE'); }
  function panel(title) { let m=document.getElementById('f99v21-name-panel');if(!m){m=document.createElement('div');m.id='f99v21-name-panel';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');document.body.append(m);}m.hidden=false;m.replaceChildren();const box=document.createElement('section');box.className='f21-card';const h=document.createElement('h2');h.textContent=title;box.append(h);m.append(box);return {m,box}; }
  function button(box,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;box.append(b);return b;}
  function setPerson(other,name='') { const owner=ownerName();codeOwner=owner;self=!other;beneficiary=other?clean(name):'';clientName=other?beneficiary:owner;window.F99V50ActorState?.setActor(owner);window.F99V50ActorState?.setScenario(other?'أُدخلت بيانات الحسبة بواسطة '+owner+' لصالح '+beneficiary:'');window.__F99WelcomeBackPending=false;endId=''; }
  function personChooser(next,cancel) {
    if(choosing)return;choosing=true;
    const product=window.F99V32MainAccess?.()?.packageKey||window.fino99ActivePackage?.()?.key;
    const ask=window.F99Settings?.packageOption(product,'ask_beneficiary',true)!==false;
    if(!ask){setPerson(false);choosing=false;return next();}
    const {m,box}=panel(T('choose',vars()));
    button(box,T('self'),()=>{setPerson(false);m.hidden=true;choosing=false;next();});
    button(box,T('other'),()=>{box.replaceChildren();const h=document.createElement('h2');h.textContent=T('beneficiary',vars());box.append(h);const input=document.createElement('input');input.maxLength=40;input.autocomplete='off';input.setAttribute('aria-label',T('beneficiary',vars()));box.append(input);const error=document.createElement('p');error.setAttribute('role','status');box.append(error);const submit=()=>{if(clean(input.value).length<2){error.textContent=T('name_error');return;}setPerson(true,input.value);m.hidden=true;choosing=false;next();};button(box,T('continue'),submit);input.onkeydown=x=>{if(x.key==='Enter')submit();};input.focus();});
    button(box,T('cancel'),()=>{m.hidden=true;choosing=false;window.__F99V85KeepConversation=false;window.__F99V82LastUseConsent=false;cancel?.();});
  }
  window.F99R22PersonChooser=personChooser;
  window.F99V21WelcomeBot=async function(service,launch) {
    if(!activeAccess?.record?.central||activeAccess.record.owner)return launch();
    await window.F99Settings?.ready;
    try {
      const known=await identity();clientName=clean(known.client_name);codeOwner=clientName;saved=known.self_data||{};identityKey=key();window.F99V50ActorState?.setActor(clientName);window.F99V50ActorState?.setScenario('');
      const attempt=f99QuotaUnresolved.get(JSON.stringify([String(e().entryToken),String(e().deviceId)]));
      if(clientName&&attempt?.intent){try{const pending=JSON.parse(attempt.intent),basis=String(pending.basis||'').split('|');if(basis.length===5&&basis[0]===e().entryToken){saved={salary:Number(basis[1]),settlement:Number(basis[2]),bankId:basis[3],customerType:basis[4],external:Number(pending.externalObligations||0)};setPerson(false);window.F99R22RecoveringQuota=true;return launch();}}catch(_){} }
      if(clientName)return personChooser(launch);
      const {m,box}=panel(T('name'));const input=document.createElement('input');input.maxLength=40;input.autocomplete='given-name';input.setAttribute('aria-label',T('name'));box.append(input);const error=document.createElement('p');error.setAttribute('role','status');box.append(error);
      const b=button(box,T('continue'),async()=>{const n=clean(input.value);if(n.length<2){error.textContent=T('name_error');return;}b.disabled=true;try{const r=await identity(n);clientName=clean(r.client_name);codeOwner=clientName;saved=r.self_data||{};setPerson(false);m.hidden=true;launch();}catch(_){error.textContent=T('identity_error');}finally{b.disabled=false;}});input.onkeydown=x=>{if(x.key==='Enter')b.click();};input.focus();
    }catch(_){const {box}=panel(T('identity_error'));button(box,T('continue'),()=>window.F99V21WelcomeBot(service,launch));}
  };
  window.F99SaudiWelcomeLine=function(name){return T(window.F99SaudiGreetingWord()==='صباح الخير'?'morning':'evening',{client:clean(name)});};
  // No repeated greeting on a new calculation. The existing entry guard is authoritative.
  window.portalOpenGreeting=function(){window.__F99WelcomeBackPending=false;if(window.F99GreetOnce())return window.portalAssistant(window.F99SaudiWelcomeLine(clientName));};
  const assistant=window.portalAssistant;
  window.portalAssistant=function(html){
    let text=String(html??'');const step=typeof finoPortal==='undefined'?'':finoPortal.step;
    if(!self&&beneficiary){const plain=text.replace(/<[^>]*>/g,'').trim();let k='';
      if(step==='buyout_type'&&/جهة عمل/.test(plain)&&!text.includes('<button'))k='work';
      if(step==='buyout_bank'&&/البنك.*راتب/.test(plain))k='bank';
      if(step==='buyout_salary'&&/الراتب الشهري/.test(plain))k='salary';
      if(step==='buyout_settlement'&&/السداد المبكر/.test(plain))k='settlement';
      if(step==='buyout_external'&&/التزامات/.test(plain))k='external';
      if(k){const grid=k==='bank'?text.slice(text.indexOf('<')):'';text=portalEsc(T(k,vars()))+(grid&&grid!=='>'?grid:'');}
    }
    return assistant.call(this,text);
  };
  const setInput=window.setPortalInput;
  window.setPortalInput=function(...args){const out=setInput.apply(this,args);if(self&&args[0]){const fields={buyout_salary:'salary',buyout_settlement:'settlement',buyout_external:'external'};const f=fields[finoPortal?.step];const input=document.getElementById('finoBotInput');if(f&&saved[f]!=null&&input)input.value=String(saved[f]);}return out;};
  const start=window.startFINOPortalBuyout;
  window.startFINOPortalBuyout=function(...args){const out=start.apply(this,args);if(finoPortal?.step==='buyout_type'&&window.F99PersonalOnDemand?.mayIssue()===true){f1143PersonalFreshStart();reduced=false;clientTerm=null;termBasis='';}if(self&&saved.customerType&&saved.bankId&&finoPortal?.step==='buyout_type'){
    const chat=document.getElementById('finoBotChat'), row=document.createElement('div');row.className='portal-note';const p=document.createElement('p');p.textContent=T('saved',vars());row.append(p);
    button(row,T('saved_use'),()=>{row.remove();window.chooseFINOPortalType(saved.customerType);window.chooseFINOPortalBank(saved.bankId);});button(row,T('edit'),()=>row.remove());chat?.append(row);scroll(row);
  }return out;};
  const saveCase=window.finoCentralSaveCase;
  window.finoCentralSaveCase=function(event,...args){if(event?.type==='buyout-calculation'&&self&&identityKey===key()){saved=JSON.parse(JSON.stringify(finoPortal.data||{}));void identity(null,saved).catch(()=>{});}return saveCase.call(this,event,...args);};
  async function status(){const entry=e();const r=await window.finoRpc('f99v23_client_status',{p_entry_token:entry.entryToken,p_device_id:entry.deviceId},14000);if(!r?.ok||r.data?.ok!==true)throw Error('STATUS_UNAVAILABLE');return r.data;}
  function review(){const n=document.querySelector('#finoBotChat .portal-result');n?.scrollIntoView({block:'start',behavior:'smooth'});}
  async function end(force=false){
    const chat=document.getElementById('finoBotChat');if(!chat||finoPortal?.step!=='buyout_result')return;
    const s=await status();const id=key()+'|'+s.calculations_used+'|'+(window.__F99V86Usage?.used??'');if(!force&&endId===id)return;endId=id;
    chat.querySelectorAll('[data-c22-end]').forEach(n=>n.remove());const row=document.createElement('div');row.className='f49-message f82-end-actions';row.dataset.c22End='1';const p=document.createElement('p');const max=Number(s.max_calculations),remaining=s.calculations_remaining===null?null:Number(s.calculations_remaining),has=max===0||remaining>0;
    if(!self&&beneficiary){const who=document.createElement('p');who.className='f99c22-who';who.textContent=T('who',vars());row.append(who);}
    p.textContent=T(has?'end':'end_empty',vars());row.append(p);
    if(max>0){const q=document.createElement('p');const expiry=s.code?.expires_at||s.expires_at||e().expires_at;const date=expiry?new Intl.DateTimeFormat('ar-SA',{timeZone:'Asia/Riyadh',dateStyle:'short',timeStyle:'short'}).format(new Date(expiry)):'—';q.textContent=T('balance',{...vars(),max,remaining,remaining_text:countAr(remaining),expiry:date})+(remaining===1?' '+T('last'):'');row.append(q);}
    if(has)button(row,T('new'),()=>window.F99V82RequestNewCalculation());button(row,T('review'),review);chat.append(row);scroll(row);
  }
  // r24: the end panel is no longer appended automatically after the result card.
  const finish=window.F99V82FinishReview;
  window.F99V82FinishReview=function(...args){const r=finish.apply(this,args);/* r24: the offer is reached only via «نعم» */[...document.querySelectorAll('#finoBotChat button')].forEach(b=>{if(/عندك عرض للمتابعة$/.test(b.textContent||''))b.remove();});void status().then(s=>{const row=[...document.querySelectorAll('#finoBotChat .f82-end-actions')].at(-1);if(!row)return;const left=Number(s.calculations_remaining??s.remaining),max=Number(s.max_calculations);const h=row.querySelector('strong');if(h)h.textContent=T(max===0||left>0?'end':'end_empty',vars());row.querySelectorAll('button').forEach(b=>{if(b.textContent==='أبدأ حسبة جديدة'&&max>0&&left<=0)b.remove();});scroll(row);
    /* r24: calculations exhausted -> the approved renewal invitation card, once, inside the conversation */if(max>0&&left<=0&&Number.isFinite(left)&&typeof window.F99Renewal22?.openCurrent==='function'&&!document.querySelector('#finoBotChat .f99r22-renewal'))void window.F99Renewal22.openCurrent();}).catch(()=>{});return r;};
  // r24: saved-history review is paused in the customer UI (records stay on the server).
  const request0=window.F99V82RequestNewCalculation;if(typeof request0==='function')window.F99V82RequestNewCalculation=async function(...a){const r=await request0.apply(this,a);document.querySelectorAll('#finoBotChat .f82-end-actions button').forEach(b=>{if(b.textContent==='أراجع الحسب السابقة')b.remove();});return r;};
  // r24: no MutationObserver auto-scroll to the bottom of the conversation.
  // Post-result questions (owner order 2026-11-17): the ORIGINAL answer functions on the saved result only.
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const allowed=k=>window.F99V38FeatureAllowed?.(k)===true;
  const btnHtml=(label,act,cls='')=>`<button type="button"${cls?` class="${cls}"`:''} onclick="${act}">${esc(label)}</button>`;
  // r24: a question already answered for this result is not offered again (no duplicate buttons).
  const answered=new WeakMap();const bag=i=>{const r=typeof latestResults!=='undefined'&&latestResults?latestResults:null;if(!r)return new Set();let m=answered.get(r);if(!m){m=new Map();answered.set(r,m);}if(!m.has(i))m.set(i,new Set());return m.get(i);};
  const ask0=window.F99V41Ask;if(typeof ask0==='function')window.F99V41Ask=function(key,i){bag(Number(i)).add(String(key));return ask0.apply(this,arguments);};
  // r25 (owner order Pasted_23 §2,§3,§7,§8): reduction state, balance-gated «ابدأ حسبة جديدة», exit sequence.
  let reduced=false,newSeq=0,lastHas=null,exiting=false;
  const apply25=window.F99V37ApplyBotAdjustment;if(typeof apply25==='function')window.F99V37ApplyBotAdjustment=async function(...a){const r=await apply25.apply(this,a);if(r?.ok===true)reduced=r.kind||a[0]||true;return r;};
  const reset25=window.F99V37ResetBotAdjustment;if(typeof reset25==='function')window.F99V37ResetBotAdjustment=async function(...a){const r=await reset25.apply(this,a);if(r)reduced=false;return r;};
  // Merely inspecting/cancelling the original new-start offer must not discard this paid review.
  const request25=window.F99V82RequestNewCalculation;if(typeof request25==='function')window.F99V82RequestNewCalculation=function(...a){if(window.F99PersonalCurrentReview?.()!==true){reduced=false;clientTerm=null;termBasis='';}return request25.apply(this,a);};
  function paintNew(has){const all=[...document.querySelectorAll('#finoBotChat .f25-menu')];all.forEach((menu,n)=>{const last=n===all.length-1;const b=menu.querySelector('[data-r25-new]');if(b)b.hidden=!(has===true&&last);const note=menu.querySelector('.f25-exhausted');if(note){note.hidden=!(has===false&&last);note.textContent=has===false?T('exhausted25'):'';}
    // r26 §3: an exhausted code offers no question, adjustment or comparison — renewal/exit only.
    // A zero balance stops the NEXT calculation, not review of this verified paid result.
    const paidCurrent=has===false && last && menu.querySelector(':scope > .f99-current-grid') && f99BronzeReviewAccess() && window.F99PersonalCurrentReview?.()===true;
    if(has===false && !paidCurrent){const c=menu.querySelector('[data-f99-bronze-complete]');if(c){c.dataset.quotaClosed='1';c.hidden=true;c.disabled=true;}}
    if(has===false && !paidCurrent)menu.querySelectorAll('[data-r25-opt]').forEach(x=>{x.hidden=true;x.disabled=true;});});
    // exhausted: no old/new start buttons stay usable in this conversation (server enforcement is authoritative)
    if(has===false)document.querySelectorAll('#finoBotChat button').forEach(b=>{const a=b.getAttribute('onclick')||'';if(/F99V82RequestNewCalculation|startFINOPortalBuyout/.test(a)||b.textContent.trim()===T('new')){b.disabled=true;b.hidden=true;}});}
  async function refreshNew(tries=0){const id=++newSeq;if(!document.querySelector('#finoBotChat .f25-menu')){if(tries<6)setTimeout(()=>{if(id===newSeq)void refreshNew(tries+1);},tries<2?300:900);return;}
    let s=null;try{s=await status();}catch(_){return;}if(id!==newSeq)return;
    const max=Number(s.max_calculations),left=s.calculations_remaining===null||s.calculations_remaining===undefined?null:Number(s.calculations_remaining);
    lastHas=max===0||(Number.isFinite(left)&&left>0);paintNew(lastHas);}
  function leave(){window.__F99V85KeepConversation=false;window.__F99V82LastUseConsent=false;
    // Close THIS conversation only: no consumption, no code invalidation, server records untouched.
    try{if(typeof finoPortal!=='undefined')finoPortal.step='f24_exit';}catch(_){}
    if(typeof window.F99V41LeaveNow==='function')window.F99V41LeaveNow();else window.FINOPortalBack?.();}
  async function rating(){const open=window.F99O3OpenFeedback;if(typeof open!=='function')return;
    let pkg='';try{const x=activeAccess?.record?.centralData||{};pkg=String(x?.config?.f99x?.effective_package_key||x?.config?.f99x?.store_package_key||x?.store_package_key||'');}catch(_){}
    if(!pkg||!e().entryToken)return;const prev=document.querySelector('.o3-overlay');
    try{await open();}catch(_){return;}
    const box=[...document.querySelectorAll('.o3-overlay')].find(n=>n!==prev&&n.querySelector('.o3-feedback'));if(!box)return;
    await new Promise(res=>{const mo=new MutationObserver(()=>{if(!box.isConnected){mo.disconnect();res();}});mo.observe(document.body,{childList:true});});}
  async function exitFlow(){if(exiting)return;exiting=true;document.querySelectorAll('#finoBotChat .f25-menu button').forEach(b=>{b.disabled=true;});
    // 1) follow-up offer: once, only if enabled by the owner for this package and the customer is eligible.
    const chatEl=document.getElementById('finoBotChat');
    if(allowed('show_completion')&&window.F99Followup22?.invitation)await new Promise(res=>{chatEl?.classList.add('f26-exit');window.__F99R25FollowupDone=()=>{window.__F99R25FollowupDone=null;chatEl?.classList.remove('f26-exit');res();};
      Promise.resolve().then(()=>window.F99Followup22.invitation()).then(ok=>{if(!ok){window.__F99R25FollowupDone=null;chatEl?.classList.remove('f26-exit');res();}},()=>{window.__F99R25FollowupDone=null;chatEl?.classList.remove('f26-exit');res();});});
    // 2) renewal: only when the calculations are exhausted. Choosing to renew stays in the renewal path (no rating).
    let s=null;try{s=await status();}catch(_){}
    const max=Number(s?.max_calculations),left=s?.calculations_remaining==null?NaN:Number(s.calculations_remaining);
    if(s&&max>0&&Number.isFinite(left)&&left<=0&&typeof window.F99Renewal22?.openCurrent==='function'){
      const r=await new Promise(res=>{Promise.resolve().then(()=>window.F99Renewal22.openCurrent({exit:true,onLater:()=>res('later')})).then(opened=>{if(!opened)res('none');},()=>res('none'));});void r;}
    // 3) rating, only if the owner enabled it; 4) home.
    try{await rating();}catch(_){}
    exiting=false;leave();}
  const originalMenu=window.F99V38BotStepsHtml;
  if(typeof originalMenu==='function')window.F99V38BotStepsHtml=function(...args){
    const html=originalMenu.apply(this,args);const m=/F99V41Ask\('installment',(\d+)\)/.exec(String(html||''));if(!m)return html;const i=Number(m[1]);
    // r25 (owner order Pasted_23 §2-§3): exactly the approved questions under the original result card,
    // then «ابدأ حسبة جديدة» (only with remaining balance/validity) and «الخروج». No «الخيارات اللي بعدها».
    // r26 (owner order Pasted_25 §1): every approved option returns, each gated by its OWN package/code switch.
    const used=bag(i),q=[],opt=(label,code)=>q.push(btnHtml(label,code).replace('<button','<button data-r25-opt="1"'));
    // r36: the extra-services list sits directly under «تلخيص الحسبة» (or at the end of the options when no summary).
    const current=f99BronzeReviewAccess()&&window.F99V32MainAccess?.()?.packageKey==='pkg-e5ae5ee6-47b0-4ad8-bc25-f6b51408d5e8';
    const extras=pkgOpt('extra_services'),term=extras&&pkgOpt('reduce_term')?btnHtml(T('q_term'),'F99R34BeginTerm()'):'';
    const extraQuestions=extras?[btnHtml('كم النسبة؟',`F99V41Ask('rate',${i})`),btnHtml('كم إجمالي الأرباح؟',`F99V41Ask('profit',${i})`),btnHtml('كم مدة التمويل؟',`F99V41Ask('term',${i})`),btnHtml('كم رسوم البنك؟',`F99V41Ask('fees',${i})`)]:[];
    const next=window.F99V38HasNextBank?.()===true;
    const nextOption=()=>btnHtml(T('q_next_bank'),'F99V38NextBank()').replace('<button','<button data-r25-opt="1"');
    const more=!extras?'':current?`<div class="f49-more-actions">${extraQuestions[2]}${next?nextOption():extraQuestions[3]}</div>`:`<details class="f49-more" data-r25-more><summary>${esc(T('more25'))}</summary><div class="f49-more-actions">${extraQuestions.join('')}${term}</div></details>`;let morePlaced=false;
    if(current&&!used.has('cash'))opt(T('q_cash'),`F99V41Ask('cash',${i})`);
    if(!used.has('installment'))opt(T('q_installment'),`F99V41Ask('installment',${i})`);
    if(!current&&!used.has('cash'))opt(T('q_cash'),`F99V41Ask('cash',${i})`);
    if(current&&extras)q.push(...extraQuestions.slice(0,2));
    if(allowed('reduce_installment'))opt(T('q_lower25'),"F99V37BeginAdjust('installment')");
    if(!current&&allowed('reduce_amount'))opt(T('q_amount'),"F99V37BeginAdjust('principal')");
    if(allowed('reduce_amount'))opt(T('q_cash_reduce'),"F99V37BeginAdjust('cash')");
    if(current&&term)q.push(term);
    if(current&&allowed('reduce_amount'))opt(T('q_amount'),"F99V37BeginAdjust('principal')");
    if(!current&&next)opt(T('q_next_bank'),'F99V38NextBank()');
    if(allowed('reduce_installment')||allowed('reduce_amount'))opt(T('q_max'),'F99V37Reset()');
    if(current&&extras&&next)q.push(extraQuestions[3]);else if(current&&next)opt(T('q_next_bank'),'F99V38NextBank()');
    if(f99BronzeReviewAccess()){
      const completion=`<button type="button" data-f99-bronze-complete="${i}" hidden disabled onclick="f99OpenBronzeCompletion(this)">${current?'أبيكم تنجزون تمويلي':'أبي أنجز تمويلي'}</button>`;
      if(current)q.unshift(completion);else q.push(completion);
      if(more&&!current){q.push(more);morePlaced=true;}
      f99ScheduleBronzeCompletion(i);
    }else if(window.F99V38MenuReady?.(i,'summary')===true){opt(T('q_summary'),`F99V38ShowSummary(${i})`);if(more){q.push(more);morePlaced=true;}}
    if(window.F99V38MenuReady?.(i,'compare')===true)opt(T('q_compare'),'F99V38ComparePicker()');
    // r34 §6-§7: the return button names the reduction actually applied; both restore the BASE calculation.
    if(reduced==='installment'&&allowed('reduce_installment'))opt(T('q_back_installment'),'F99V47ResetInstallment()');
    else if(reduced&&allowed('reduce_amount'))opt(T('q_back'),'F99V47ResetFinance()');
    if(window.F99R34TermReduced?.()===true)opt(T('q_term_back'),'F99R34ResetTerm()');
    if(more&&!morePlaced)q.push(more);
    setTimeout(()=>{void refreshNew();},0);
    return `<div class="f41-options f47-main-options f49-menu f24-menu f25-menu"><p class="f24-ask">${esc(T('ask',vars()))}</p><div class="f24-questions${current?' f99-current-grid':''}">${q.join('')}</div><p class="f25-exhausted" role="status"${lastHas===false?'':' hidden'}>${lastHas===false?esc(T('exhausted25')):''}</p><div class="f24-yes-no f25-end"><button type="button" class="f41-primary" data-r25-new${lastHas===true?'':' hidden'} onclick="F99V82RequestNewCalculation()">${esc(T('new25'))}</button>${btnHtml(T('exit25'),'F99R24Exit()')}</div></div>`;
  };
  // r34 (owner order Pasted_27 §1): client-chosen shorter term. Reuses the owner calculator's term hook
  // (currentBuyoutBaseTermMonths → buildFinance → actualPayments); no new engine, no rate change.
  // Recalculation keeps the paid basis (step buyout_result + recalculate) so no new calculation is charged.
  function pkgOpt(name){const k=window.F99V32MainAccess?.()?.packageKey||window.fino99ActivePackage?.()?.key;return window.F99Settings?.packageOption?.(k,name,true)!==false;}
  let clientTerm=null,termBasis='',termBusy=false;
  const termSteps=['buyout_result','f37_installment','f37_cash','f37_principal','f99r34_term'];
  const termBasisNow=()=>{try{return JSON.stringify([window.F99S12Runtime?.entry?.()?.entryToken||'',typeof finoPortal!=='undefined'?finoPortal.data||{}:{}]);}catch(_){return '';}};
  const termLive=()=>!!clientTerm&&typeof finoPortal!=='undefined'&&finoPortal?.mode==='buyout'&&termSteps.includes(finoPortal?.step)&&termBasis===termBasisNow();
  const baseTerm=window.currentBuyoutBaseTermMonths;
  if(typeof baseTerm==='function')window.currentBuyoutBaseTermMonths=function(...a){const b=baseTerm.apply(this,a);return termLive()?Math.min(b,clientTerm):b;};
  window.F99R34TermReduced=()=>termLive();
  const chosen34=()=>{const l=typeof latestResults!=='undefined'&&Array.isArray(latestResults)?latestResults:[];return l[Number(selectedResultIndex)||0]||l[0]||null;};
  const say34=h=>{if(typeof window.portalAssistant==='function')window.portalAssistant(h);};
  const note34=t=>say34(`<div class="portal-note">${esc(t)}</div>`),alert34=t=>say34(`<div class="portal-alert">${esc(t)}</div>`);
  const sar34=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});
  async function recalc34(next,keyId){const prev=[clientTerm,termBasis];clientTerm=next||null;termBasis=next?termBasisNow():'';finoPortal.step='buyout_result';
    let ok=false;try{ok=await calculate({recalculate:true,botKeep:true});}catch(e){[clientTerm,termBasis]=prev;throw e;}
    if(ok===false){[clientTerm,termBasis]=prev;throw Error('لم تعتمد المركزية الحسبة الجديدة، وبقيت القيم السابقة.');}
    const l=latestResults||[],ix=keyId?l.findIndex(r=>(r.key||r.name)===keyId):-1;if(ix>=0)selectedResultIndex=ix;return ix>=0?l[ix]:null;}
  window.F99R34BeginTerm=function(){
    if(typeof finoPortal==='undefined'||finoPortal.mode!=='buyout'||!termSteps.includes(finoPortal.step)||termBusy||!pkgOpt('reduce_term'))return;
    const r=chosen34();if(!r)return alert34('لا يوجد ترشيح مؤهل لتقليل مدته حاليًا.');
    const months=Number(r.actualPayments);if(!Number.isFinite(months)||months<=1)return alert34('مدة هذه الحسبة لا تسمح بتقليل إضافي.');
    finoPortal.step='f99r34_term';
    say34(`<div class="portal-note"><b>${esc(T('term_ask'))}</b><br>${esc('مدة تمويلك الحالية '+months+' شهر. اكتب عدد الأشهر اللي تبيه بنفسك: رقم صحيح أقل من '+months+' شهر (الحد الأعلى 60 شهرًا).')}</div>`);
    setPortalInput(true,'عدد الأشهر','number','تُعاد الحسبة بالمعادلات الأصلية ونفس نسبة الجهة، ولا تُخصم حسبة جديدة.');
  };
  async function applyTerm34(raw){if(termBusy)return;
    const txt=String(raw).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
    const r=chosen34();if(!r){finoPortal.step='buyout_result';setPortalInput(false);return;}
    const months=Number(r.actualPayments),keyId=r.key||r.name;
    if(!/^\d{1,4}$/.test(txt))return alert34('اكتب عدد أشهر صحيحًا بالأرقام فقط، بدون كسور.');
    const n=Number(txt);
    if(n<1)return alert34('اكتب عدد أشهر أكبر من صفر.');
    if(n>60)return alert34('الحد الأعلى لمدة التمويل في هذه الخدمة 60 شهرًا، ولازم تكون أقل من مدتك الحالية ('+months+' شهر). اكتب رقمًا آخر.');
    if(n>=months)return alert34('لازم تكون المدة الجديدة أقل من مدتك الحالية ('+months+' شهر). اكتب رقمًا أصغر.');
    // keep the engine's own waiver months for the chosen bank so it pays exactly n instalments.
    const prevTerm=termLive()?clientTerm:null,base=window.currentBuyoutBaseTermMonths(),next=Math.min(60,n+Math.max(0,base-months));
    termBusy=true;
    try{const now=await recalc34(next,keyId);
      if(!now||!(Number(now.actualPayments)<months)){await recalc34(prevTerm,keyId);finoPortal.step='f99r34_term';
        return alert34('بهذه المدة ما تكون '+(r.name||'الجهة المختارة')+' مؤهلة ضمن شروط الحسبة المعتمدة، ورجعنا للمدة السابقة. اكتب مدة أخرى.');}
      finoPortal.step='buyout_result';setPortalInput(false);
      note34('تم تقليل مدة التمويل بناءً على طلبك: '+now.actualPayments+' شهر بدل '+months+' شهر. القسط الشهري '+sar34(now.installment)+' ريال (كان '+sar34(r.installment)+' ريال)، وإجمالي الأرباح '+sar34(now.totalProfit)+' ريال، وصافي الكاش '+sar34(now.cashAfterDebt)+' ريال.');
      say34(window.F99V38FullResultHtml?.(now,'term')||'');window.F99V38AfterAdjustment?.(now,'term');
    }catch(e){finoPortal.step='buyout_result';setPortalInput(false);alert34(e?.message||'تعذر إعادة الحسبة الآن؛ لم يُعتمد تغيير جديد.');}
    finally{termBusy=false;}}
  window.F99R34ResetTerm=async function(){if(termBusy||!termLive())return;const r=chosen34(),keyId=r?.key||r?.name;termBusy=true;
    try{const now=await recalc34(null,keyId);finoPortal.step='buyout_result';setPortalInput(false);
      if(!now)return alert34('البنك المختار لم يعد مؤهلًا بالمدة الأساسية؛ اختر أحد الترشيحات الأخرى.');
      note34('رجعنا للمدة الأساسية: '+now.actualPayments+' شهر. القسط الشهري '+sar34(now.installment)+' ريال، وإجمالي الأرباح '+sar34(now.totalProfit)+' ريال، وصافي الكاش '+sar34(now.cashAfterDebt)+' ريال. تقدر تقلل المدة مرة ثانية.');
      say34(window.F99V38FullResultHtml?.(now,'reset')||'');window.F99V38AfterAdjustment?.(now,'reset');
    }catch(e){alert34(e?.message||'تعذر الرجوع للمدة الأساسية الآن.');}finally{termBusy=false;}};
  const submit34=window.submitFINOPortalInput;
  if(typeof submit34==='function')window.submitFINOPortalInput=function(...a){
    if(typeof finoPortal==='undefined'||finoPortal.step!=='f99r34_term')return submit34.apply(this,a);
    if(typeof finoCentralGuard==='function'&&!finoCentralGuard())return;
    const input=document.getElementById('finoBotInput'),raw=String(input?.value||'').trim();if(!raw)return;
    if(typeof portalUser==='function')portalUser(raw);if(input)input.value='';void applyTerm34(raw);};
  window.F99R24Next=async function(){
    document.getElementById('f24-exit-warning')?.remove();
    let shown=false;
    if(allowed('show_completion')&&window.F99Followup22?.invitation){try{shown=await window.F99Followup22.invitation();}catch(_){shown=false;}}
    if(!shown)window.F99V82FinishReview?.();
  };
  // r36 §2: one front confirmation «تبي تطلع من الحسبة؟» — «نعم، خروج» / «إلغاء». Cancel only closes it:
  // the result, the conversation and the balance stay exactly as they are (no reset, no consumption).
  function confirmExit(onYes){
    document.getElementById('f24-exit-warning')?.remove();
    const ov=document.createElement('div');ov.id='f24-exit-warning';ov.className='f36-exit-overlay';
    const box=document.createElement('div');box.className='f36-exit-box';box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','f36-exit-title');
    const p=document.createElement('p');p.id='f36-exit-title';p.textContent=T('exit_warn');box.append(p);const row=document.createElement('div');row.className='f24-yes-no';box.append(row);
    const close=()=>{ov.remove();document.removeEventListener('keydown',esc36,true);};
    const esc36=ev=>{if(ev.key==='Escape'){ev.preventDefault();close();}};
    button(row,T('exit_yes'),()=>{close();onYes();}).className='f24-danger';
    const no=button(row,T('exit_back'),close);no.className='f36-cancel';
    ov.addEventListener('click',ev=>{if(ev.target===ov)close();});document.addEventListener('keydown',esc36,true);
    ov.append(box);document.body.append(ov);try{no.focus({preventScroll:true});}catch(_){}
  }
  window.F99R24Exit=function(){confirmExit(()=>{void exitFlow();});};
  // The header «رجوع» during a client calculation asks the same question; «نعم، خروج» keeps the original back path.
  const back36=window.FINOPortalBack;
  if(typeof back36==='function')window.FINOPortalBack=function(...a){
    let inCalc=false;try{inCalc=!exiting&&activeAccess?.record?.central===true&&activeAccess.record.owner!==true&&/^buyout_/.test(String(finoPortal?.step||''))&&!!document.querySelector('#finoBotChat .f85-calc-marker');}catch(_){inCalc=false;}
    if(!inCalc)return back36.apply(this,a);
    confirmExit(()=>{void back36.apply(this,a);});
  };
  // r36 §2: the third (last) calculation is announced at its own start; the server balance decides, read-only.
  async function markLast(n){let s=null;try{s=await status();}catch(_){return;}
    const max=Number(s?.max_calculations),left=s?.calculations_remaining==null?NaN:Number(s.calculations_remaining);
    if(max>0&&left===1&&n.isConnected&&!n.querySelector('.f36-last')){const p=document.createElement('p');p.className='f36-last';p.setAttribute('role','alert');p.textContent=T('last36',vars());n.append(p);}}
  const chat36=document.getElementById('finoBotChat');
  if(chat36)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&n.classList?.contains('f85-calc-marker'))void markLast(n);}).observe(chat36,{childList:true});
  window.F99R22Identity=Object.freeze({owner:()=>ownerName(),beneficiary:()=>beneficiary,self:()=>self,saved:()=>JSON.parse(JSON.stringify(saved))});
})();
