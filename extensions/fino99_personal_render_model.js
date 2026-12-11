/* Personal native display adapter. Financial authority stays in original receipt/stock display_check. */
(function(w){'use strict';
 const VERSION='FINO99-RENDER-CONTEXT-V1',REV='d345c0cb13bde28bac281ce9b843a7f397e982af',MAX=262144;
 const TOP=['person','scenario','notes','service_fee','calculated_at','dates','plans','full','studio','decoration'],models=new WeakSet();
 const logos=new Map((typeof BANKS==='undefined'?[]:BANKS).map(b=>[String(b.id),String(b.logo||'')]));
 const assets={platformQR:String(w.F99V49PlatformQR||''),oldQR:String(w.F99V45PlatformQR||''),compactServicesQR:typeof SERVICES_QR_DATA==='undefined'?'':String(SERVICES_QR_DATA),contactText:typeof FINO99_RESULT_CONTACT_TEXT==='undefined'?'':String(FINO99_RESULT_CONTACT_TEXT)};
 const sourceServices=String(w.F99V50PersonalServicesQR||assets.compactServicesQR);
 const fail=x=>{throw Error('F99PERSONALMODEL_'+x)},copy=x=>JSON.parse(JSON.stringify(x));
 const canonical=x=>JSON.stringify((function sort(v){return Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v})(x));
 const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===k.slice().sort().join('|');
 function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
 function asset(s){if(typeof s!=='string'||(s&&!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)&&!/^\.?\/?assets\/[A-Za-z0-9_.\/-]+$/.test(s)))fail('IMMUTABLE_ASSET');return s}
 function inspect(x,d=0){if(d>20)fail('DEPTH');if(typeof x==='number'&&!Number.isFinite(x))fail('NUMBER');if(Array.isArray(x)){if(x.length>512)fail('ARRAY');x.forEach(v=>inspect(v,d+1));}else if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){if(/^(?:__proto__|prototype|constructor|entryToken|entry_token|device_id|code_id|token|auth|session|storage|customer_phone|address)$/i.test(k))fail('PRIVATE_KEY');inspect(v,d+1)}}
 function context(input,print=null){
  let text;try{text=JSON.stringify(input)}catch(_){fail('JSON')};if(new TextEncoder().encode(text).length>MAX)fail('SIZE');const c=JSON.parse(text),p=c.presentation;
  if(!exact(c,['version','renderer_revision','presentation'])||c.version!==VERSION||c.renderer_revision!==REV||!exact(p,TOP))fail('CONTEXT');inspect(c);
  if(typeof p.person!=='string'||typeof p.scenario!=='string'||!Number.isFinite(Date.parse(p.calculated_at))||!exact(p.notes,['customer','low_debt','legal'])||!exact(p.service_fee,['enabled','amount'])||typeof p.service_fee.enabled!=='boolean'||!Number.isFinite(p.service_fee.amount)||p.service_fee.amount<0)fail('DISPLAY');
  if(!exact(p.dates,['full','compact','studio'])||Object.values(p.dates).some(v=>typeof v!=='string')||!(exact(p.plans,['summary','obligations_label','banks'])||exact(p.plans,['summary','obligations_label','banks','source']))||!Array.isArray(p.plans.banks))fail('PLANS');
  if(p.plans.source!==undefined&&(!exact(p.plans.source,['version','texts'])||p.plans.source.version!=='FINO99-R104-SOURCE-V1'||!exact(p.plans.source.texts,["bd.title", "bd.card", "bd.card_note", "bd.cards_sum", "bd.cards_sum_note", "bd.car", "bd.car_note", "bd.car_note_balloon", "bd.other", "bd.fallback", "bd.total", "type.cards", "type.cars", "type.cars_extra", "type.other", "notice.cards", "notice.cars", "notice.verify"])||Object.values(p.plans.source.texts).some(t=>typeof t!=='string'||t.length>16384)))fail('PLAN_SOURCE');
  if(!exact(p.full,['packageKey','design','resultOpts','displayPhone','rights'])||Object.keys(p.full.design).some(k=>!['title','custom_title','legal','contact','legal_override','contact_override','positions','extra'].includes(k))||Object.keys(p.full.resultOpts).some(k=>!['result_show_brand','result_show_legal','result_show_contact','result_show_phone','result_show_left_qr','result_show_right_qr','result_qr_left','result_qr_right'].includes(k)))fail('FULL');
  for(const k of ['result_qr_left','result_qr_right'])if(p.full.resultOpts[k])asset(p.full.resultOpts[k]);
  if(!exact(p.decoration,['adjustment']))fail('DECORATION');
  if(p.studio!==null){const s=p.studio;if(!exact(s,['version','config'])||!Number.isInteger(s.version)||s.version<0||!exact(s.config,['title','accent','background','offers','hero','hero_font','fields','note','apply_compact'])||!Number.isInteger(s.config.offers)||s.config.offers<1||s.config.offers>3||!Array.isArray(s.config.fields)||s.config.fields.length>8||s.config.apply_compact!==true)fail('STUDIO');}
  if(print){if(print.kind!=='buyout'||!Array.isArray(print.results)||p.plans.banks.length!==print.results.length||p.plans.banks.some((b,n)=>!exact(b,['bank_key','compact','full'])||String(b.bank_key)!==String(print.results[n]?.key)))fail('ORIGINAL_BINDING');}
  return freeze(c);
 }
 async function prepare(rows,input){
  if(!Array.isArray(rows)||!rows.length||rows.length>100||!w.F99V50PersonalInputs||!w.F99V24PersonalInputs||!w.F99R104)fail('NATIVE_DEPENDENCY');
  const before=canonical([rows,input]),person=typeof clientName==='undefined'?'':cleanClientName(clientName),scenario=w.F99V50ActorState?.getScenario?.()||'';
  const target=typeof activeAccess!=='undefined' && activeAccess?.record?.central && !activeAccess.record.owner && activeAccess.record.centralData?.config?.f99x?.store_package_key==='pkg-e5ae5ee6-47b0-4ad8-bc25-f6b51408d5e8';
  const [full,studio]=target?await Promise.all([w.F99V50PersonalInputs(),w.F99V24PersonalInputs(rows)]):[await w.F99V50PersonalInputs(),await w.F99V24PersonalInputs(rows)];delete full.platformQR;delete full.servicesQR;
  const designKeys=['title','custom_title','legal','contact','legal_override','contact_override','positions','extra'];full.design=Object.fromEntries(designKeys.filter(k=>Object.hasOwn(full.design,k)).map(k=>[k,full.design[k]]));
  if(before!==canonical([rows,input])||person!==(typeof clientName==='undefined'?'':cleanClientName(clientName))||scenario!==(w.F99V50ActorState?.getScenario?.()||''))fail('STATE_CHANGED');
  const date=new Date(),p={person,scenario,notes:{customer:getClientCustomNote(),low_debt:fino99LowDebtNoticeText(Number(input.earlySettlement||0)),legal:smartLegalNoticeText()},service_fee:{enabled:includeServiceFees(),amount:serviceFeesAmount()},calculated_at:date.toISOString(),
   dates:{full:new Intl.DateTimeFormat('ar-SA',{timeZone:'Asia/Riyadh',dateStyle:'full',timeStyle:'short'}).format(date),compact:saudiGregorianDate()+' | '+saudiHijriDate(),studio:date.toLocaleDateString('ar-SA',{timeZone:'Asia/Riyadh'})},
   plans:{source:w.F99R104.personalSource(),summary:w.F99R104.summaryPlan('v50'),obligations_label:w.F99R104.obligationsLabel(),banks:rows.map(r=>({bank_key:String(r.key),compact:w.F99R104.imagePlan('compact',r),full:w.F99R104.imagePlan('v50',r)}))},full,studio:studio?{version:studio.version,config:studio.config}:null,decoration:{adjustment:w.F99V38PersonalAdjustment?.()||null}};
  return context({version:VERSION,renderer_revision:REV,presentation:p},{kind:'buyout',input,results:rows});
 }
 function resolve(print,bankKey,rank,observation=null,liveContext=null){
  const c=context(print.render_context,print),p=c.presentation,row=print.results?.[rank-1];
  if(!Number.isInteger(rank)||rank<1||!row||String(row.key)!==bankKey)fail('SCOPE');const q=p.plans.banks[rank-1],i=print.input;
  let live=null;let data={salary:Number(i.salary),settlement:Number(i.earlySettlement),external:Number(i.externalObligations),customerType:String(i.customerType||'')},result=row,scenario=p.scenario;
  // Existing display observations are not source-approved financing. They are only used
  // on the initial requested extraction and saved exact PNG replay thereafter.
  if(observation){if(observation.product!=='buyout'||String(observation.selected?.key)!==bankKey)fail('OBSERVATION');result=observation.selected;
   if(liveContext){let x;try{x=JSON.parse(liveContext)}catch(_){fail('OBSERVATION_CONTEXT')};if(!Array.isArray(x)||canonical(x[0])!==canonical(result))fail('OBSERVATION_CONTEXT');scenario=String(x[2]||'');live=x[1]||{};data.external=Number(live.external??data.external);}
  }
  if(![data.salary,data.settlement,data.external].every(Number.isFinite))fail('INPUT');
  let plans={summary:p.plans.summary,obligationsLabel:p.plans.obligations_label,compact:q.compact,full:q.full};
  const marker=live?(live.f104||null):(print.obligations||null);
  if(live&&(canonical(marker)!==canonical(print.obligations||null)||data.external!==Number(i.externalObligations))){
   if(!w.F99R104?.personalPlans)fail('NATIVE_DEPENDENCY');
   plans=w.F99R104.personalPlans(p.plans.source||null,marker,data,plans);
  }
  const m=copy({version:VERSION,result,data,person:p.person,scenario,...p.full,note:p.notes.customer,lowDebtNotice:p.notes.low_debt,legalText:p.notes.legal,feesOn:p.service_fee.enabled,feeAmount:p.service_fee.amount,fullDate:p.dates.full,compactDate:p.dates.compact,summaryPlan:plans.summary,obligationsLabel:plans.obligationsLabel,compactPlan:plans.compact,fullPlan:plans.full,logo:logos.get(bankKey)||'',platformQR:assets.platformQR,servicesQR:sourceServices,contactText:assets.contactText,customerLink:'www.fino99.com',decoration:{...p.decoration,oldQR:assets.oldQR,compactServicesQR:assets.compactServicesQR},studio:p.studio?{...p.studio,rows:print.results.slice(0,p.studio.config.offers),settlement:data.settlement,notice:p.notes.low_debt,date:p.dates.studio}:null});
  ['platformQR','servicesQR','logo'].forEach(k=>asset(m[k]));asset(m.decoration.oldQR);asset(m.decoration.compactServicesQR);freeze(m);models.add(m);return m;
}
 function assert(m){if(!models.has(m))fail('UNRESOLVED_MODEL');return m}
 async function render(print,s,observation=null,liveContext=null){
  if(!['personal-compact','personal-detailed'].includes(s?.kind))fail('KIND');const m=resolve(print,String(s.bank_key),s.rank,observation,liveContext);if(s.scenario!==m.scenario)fail('SCENARIO');
  if(s.kind==='personal-detailed')return w.F99V50BuildCard(m.result,{personalModel:m});return w.F99V38DecorateBlob(await w.createFINOPortalCompactPngBlob(m),m);
 }
 w.F99PersonalRenderModel=Object.freeze({version:VERSION,rendererRevision:REV,prepare,context,resolve,assert,render});
})(window);
