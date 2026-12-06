/* Local candidate only. Native personal original results; central receipt is the only authority. */
(function(w){'use strict';
 const MODE='FINO99-ONDEMAND-V1',records=new Map(),bound=new WeakMap(),extracts=new Map();let active=null,flight=null;
 const canonical=x=>JSON.stringify((function sort(v){return Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v})(x));
 const fail=x=>{throw Error('F99ONDEMAND_'+x)};
 const entry=()=>finoCentralRestoreEntry()||{},id=e=>JSON.stringify([e.entryToken||'',e.deviceId||finoCentralDeviceId()]);
 const ok=r=>r?.ok===true&&r.data?.ok===true;
 async function call(fn,args){const e=entry(),before=id(e);if(!e.entryToken||!await w.F99SessionSecurity?.readyForReceipt?.(e.entryToken,e.deviceId||finoCentralDeviceId()))fail('SESSION');const r=await w.finoRpc(fn,{p_entry_token:e.entryToken,p_device_id:e.deviceId||finoCentralDeviceId(),...args},20000);if(before!==id(entry()))fail('SESSION_CHANGED');return r}
 function mayIssue(){
  // Fixed OFF in the delivered overlay; requires parent SQL+E2E and separate explicit build enable.
  if(w.F99PersonalOnDemandBuildEnabled!==true)return false;
  const a=w.F99V32MainAccess?.()||{};
  if(!a.central||a.owner||typeof finoPortal==='undefined'||finoPortal.mode!=='buyout')return false;
  // Normal free features remain native. Requested changed rows use stock display_check,
  // never replace original finance and never cause a second admission/meter/archive.
  return true;
 }
 function isPrint(p){return p?.receipt_mode===MODE}
 async function accept(data,activate=true){
  if(data?.state!=='committed'||data.charged!==true||!data.receipt||!data.request_id||!isPrint(data.payload?.print)||!/^[a-f0-9]{64}$/.test(data.render_context_sha256||''))fail('ACK');
  const print=data.payload.print,c=w.F99PersonalRenderModel.context(print.render_context,print),native=data.payload.native?.p_input||{},person=Object.hasOwn(native,'beneficiary_name')?native.beneficiary_name:native.client_name;
  if(c.presentation.person!==person)fail('PERSON_BINDING');
  const r={data,print,scope:id(entry()),receipt:data.receipt,requestId:data.request_id,hash:data.render_context_sha256};records.set(r.receipt,r);if(activate)active=r;return r;
 }
 async function read(receipt,requestId,activate=true){const r=await call('f99calc_commit',{p_receipt:receipt,p_request_id:requestId,p_payload:null});if(!ok(r))fail('RECEIPT_READ');return accept(r.data,activate)}
 async function list(offset=0){if(!Number.isInteger(offset)||offset<0)fail('OFFSET');const r=await call('f99calc_commit',{p_receipt:null,p_request_id:null,p_payload:{receipt_mode:MODE,action:'list',offset}});if(!ok(r))fail('RECEIPT_LIST');return r.data}
 function hasActive(){return !!active&&active.scope===id(entry())}
 async function authorizeRank(index){
  if(!hasActive()||!Number.isInteger(Number(index))||Number(index)<0||!w.F99SessionSecurity?.guard?.()||!finoCentralGuard())fail('PAID_RANK_SESSION');
  const receipt=active.receipt,requestId=active.requestId,session=id(entry());
  const live=()=>hasActive()&&id(entry())===session&&active.receipt===receipt&&active.requestId===requestId;
  const r=await read(receipt,requestId,false);if(!live())fail('SESSION_CHANGED');
  const i=r.print.input||{},p=finoPortal?.data||{};
  if(!latestResults[Number(index)]||!r.print.results.some(b=>String(b.key)===String(latestResults[Number(index)].key)&&b.rate===latestResults[Number(index)].rate)||Number(p.salary)!==Number(i.salary)||Number(p.settlement)!==Number(i.earlySettlement)||String(customerType)!==String(i.customerType)||String(selectedBank)!==String(i.bank))fail('PAID_RANK_ORIGINAL_BINDING');
  if(canonical(latestResults)!==canonical(r.print.results)){
   if(Number(p.external)===Number(i.externalObligations)&&canonical(p.f104||null)===canonical(r.print.obligations||null)&&w.F99PersonalCurrentReview?.()!==true)fail('PAID_RANK_ORIGINAL_BINDING');
   const previous=selectedResultIndex;try{selectedResultIndex=Number(index);const s=w.F99CalcPersonalChoiceState?.();if(!s)fail('PAID_RANK_ORIGINAL_BINDING');await w.F99CalcCommit.displayContext(s,r.data);if(!live()||canonical(w.F99CalcPersonalChoiceState?.())!==canonical(s))fail('SESSION_CHANGED');}finally{if(live()&&selectedResultIndex===Number(index))selectedResultIndex=previous;}
  }
  return true;
 }
 async function blobFrom(r,scope,response,original=null){
  if(!ok(response)||response.data.state!=='saved'||!response.data.choice_id||canonical(response.data.scope)!==canonical(scope))fail('CHOICE_ACK');
  const bundle=await w.F99MaintenancePrint.validatePersonal(response.data.artifact,scope.kind,original);
  if(bundle.artifacts.length!==1||bundle.artifacts[0].kind!==scope.kind)fail('KIND_ACK');
  const blob=w.F99CalcCommit.selectionBlob(bundle,scope.kind);bound.set(blob,{receipt:r.receipt,requestId:r.requestId,choiceId:response.data.choice_id,scope,sha256:bundle.artifacts[0].sha256});return blob;
 }
 async function extract(kind){
  if(!hasActive())fail('RECEIPT_REQUIRED');
  if(!['personal-compact','personal-detailed'].includes(kind))fail('KIND');
  // Bind the click before receipt I/O. Identical requests share one protected save;
  // a different selection waits for that save, never inherits its result or BUSY error.
  const receipt=active.receipt,requestId=active.requestId,session=id(entry()),s=w.F99CalcPersonalChoiceState?.();if(!s)fail('SELECTION');
  const selection=canonical(s),key=canonical([session,receipt,requestId,kind,s]);
  const check=()=>{if(!hasActive()||active.receipt!==receipt||active.requestId!==requestId||session!==id(entry()))fail('SESSION_CHANGED');if(selection!==canonical(w.F99CalcPersonalChoiceState?.()))fail('SELECTION_CHANGED');};
  let f=extracts.get(key);if(f){const blob=await f.promise;check();return blob;}
  const previous=flight;f={promise:null};extracts.set(key,f);flight=f;
  f.promise=(async()=>{
   if(previous)await previous.promise.catch(()=>{});
   check();const r=await read(receipt,requestId,false);check();
   const display=await w.F99CalcCommit.displayContext(s,r.data);check();
   const scope={version:'FINO99-KIND-V1',bank_key:String(s.bank_key),rank:s.rank,scenario:s.scenario,kind,render_context_sha256:r.hash,context_sha256:display.context_sha256};
   const digest=await w.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical([r.receipt,r.requestId,scope])));
   check();const key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join(''),opaqueKey='FINO99_ONDEMAND_OPAQUE_V1';let retry=[];
   try{retry=JSON.parse(sessionStorage.getItem(opaqueKey)||'[]')}catch(_){}
   const saved=(r.data.saved_kinds||[]).find(x=>canonical(x.scope)===canonical(scope));
   let meta=retry.find(x=>x.key===key);
   // Only a just-authenticated, explicit non-full list can prove a fresh scope absent.
   // Saved choices, opaque retries, omitted lists and possible truncation stay read-first.
   const fresh=!meta&&!saved&&Array.isArray(r.data.saved_kinds)&&r.data.saved_kinds.length<20;
   if(!meta){meta={key,choiceId:saved?.choice_id||f99v7CreateRequestId()};retry.push(meta);sessionStorage.setItem(opaqueKey,JSON.stringify(retry.slice(-100)));}
   const args={p_receipt:r.receipt,p_request_id:r.requestId,p_choice_id:meta.choiceId};
   if(!fresh){const existing=await call('f99calc_choice',{...args,p_choice:null});
    if(ok(existing)){const blob=await blobFrom(r,scope,existing);check();return blob;}
    if(!(existing?.httpStatus===400&&existing.error?.code==='P0001'&&existing.error.message==='F99CHOICE_NOT_SAVED'))fail('CHOICE_UNKNOWN');
    check();
   }
   const png=await w.F99PersonalRenderModel.render(r.print,scope,display,s.context);check();
   const artifact=await w.F99MaintenancePrint.packPersonal(kind,png);check();
   const response=await call('f99calc_choice',{...args,p_choice:{scope,artifact,display}});
   const blob=await blobFrom(r,scope,response,artifact);check();return blob;
  })().finally(()=>{if(extracts.get(key)===f)extracts.delete(key);if(flight===f)flight=null;});
  return f.promise;
 }
 async function verifyExport(blob){const b=bound.get(blob);if(!b)return null;const r=await read(b.receipt,b.requestId,false),reply=await call('f99calc_choice',{p_receipt:b.receipt,p_request_id:b.requestId,p_choice_id:b.choiceId,p_choice:null});const result=await blobFrom(r,b.scope,reply);if(bound.get(result).sha256!==b.sha256)fail('EXACT_BYTES');return result}
 async function openSaved(receipt,requestId,choiceId){
  const waitOp=w.F99WaitCards.start('card',document.getElementById('specialistBotPage'),null,JSON.stringify(['saved-card',receipt,requestId,choiceId]));try{
  const r=await read(receipt,requestId),reply=await call('f99calc_choice',{p_receipt:receipt,p_request_id:requestId,p_choice_id:choiceId,p_choice:null});
  const scope=reply?.data?.scope;if(scope?.render_context_sha256!==r.hash||scope.version!=='FINO99-KIND-V1')fail('SAVED_SCOPE');
  const blob=await blobFrom(r,scope,reply);if(!waitOp.current()){waitOp.cancel();return false;}const key=w.F99V47RegisterImage(blob),box=document.createElement('section');box.className='f38-image-wrap';
  const img=document.createElement('img'),url=URL.createObjectURL(blob);img.src=url;img.alt='الصورة الأصلية المحفوظة للحسبة';box.append(img);
  for(const [text,fn] of [['حفظ الصورة الأصلية',()=>w.F99V47SaveImage(key)],['مشاركة الصورة الأصلية',()=>w.F99V47ShareImage(key)]]){const b=document.createElement('button');b.type='button';b.className='portal-option';b.textContent=text;b.onclick=fn;b.addEventListener('click',()=>{if(text==='حفظ الصورة الأصلية'){try{window.F99Usage103?.note?.('download_request',{service:'buyout',bank:scope.bank_key,op_id:'calc:'+r.receipt,step:'saved_personal_card'})}catch(_){}}if(text==='مشاركة الصورة الأصلية'){try{window.F99Usage103?.note?.('share_request',{service:'buyout',bank:scope.bank_key,op_id:'calc:'+r.receipt,step:'saved_personal_card'})}catch(_){}}});box.append(b)}
  document.getElementById('finoBotChat')?.append(box);setTimeout(()=>URL.revokeObjectURL(url),240000);w.F99WaitCards.image(img,waitOp,null,()=>portalAssistant('<div class="portal-alert">تعذر تحميل الصورة الأصلية؛ المحادثة والترشيحات محفوظة.</div>'));return true;
  }catch(e){waitOp.fail();throw e;}
 }
 async function restore(receipt,requestId){
  const r=await read(receipt,requestId),p=r.print,m=w.F99PersonalRenderModel.resolve(p,String(p.results[0].key),1);
  // Only the centrally returned exact original rows/data are restored. No calculate/rates source call.
  latestResults=p.results;selectedResultIndex=0;customerType=m.data.customerType;clientName=m.person;selectedBank=p.input.bank||'';selectedBankName=r.data.payload.native?.p_input?.salary_bank||'';
  finoPortal.mode='buyout';finoPortal.step='buyout_result';finoPortal.data={salary:m.data.salary,settlement:m.data.settlement,external:m.data.external,customerType:m.data.customerType,bankId:selectedBank,bankName:selectedBankName,f104:p.obligations||null};
  finoPortal.clientNote=m.note;finoPortal.includeFees=m.feesOn;finoPortal.feeAmount=m.feeAmount;
  for(const [name,value] of [['salary',m.data.salary],['earlySettlement',m.data.settlement],['externalObligations',m.data.external]]){const el=document.getElementById(name);if(el)el.value=String(value)}
  w.F99V50ActorState?.setScenario?.(m.scenario);showPage('specialistBotPage',true);setPortalInput(false);
  portalAssistant(renderFINOPortalRankings(p.results));
  const saved=r.data.saved_kinds||[];if(saved.length){const box=document.createElement('section');box.className='portal-note';for(const item of saved){const b=document.createElement('button');b.type='button';b.className='portal-option';b.textContent=(item.scope.kind==='personal-detailed'?'الصورة الكاملة المحفوظة':'صورة الملخص المحفوظة')+' — '+item.scope.bank_key+(item.scope.scenario?' — '+item.scope.scenario:'');b.onclick=()=>openSaved(receipt,requestId,item.choice_id).catch(()=>portalAssistant('<div class="portal-alert">تعذر استرداد الصورة الأصلية؛ المحادثة والترشيحات محفوظة.</div>'));box.append(b)}document.getElementById('finoBotChat')?.append(box)}return true;
 }
 function historyEntry(){portalAssistant('<button type="button" id="f99-personal-receipt-history" class="portal-option" onclick="F99PersonalOnDemand.openHistory()">استرداد حسبة أصلية محفوظة — دون حسبة أو استخدام جديد</button>')}
 async function openHistory(){
  const panel=document.createElement('section');panel.className='portal-note';const title=document.createElement('b');title.textContent='الحسبات الأصلية المحفوظة — دون استخدام إضافي';panel.append(title);document.getElementById('finoBotChat')?.append(panel);
  let offset=0;const more=document.createElement('button');more.type='button';more.textContent='عرض الحسبات المحفوظة';panel.append(more);
  more.onclick=async()=>{more.disabled=true;try{const data=await list(offset),items=data.items||data.receipts||[];if(!Array.isArray(items))fail('LIST_SHAPE');for(const row of items){const b=document.createElement('button');b.type='button';b.textContent=String(row.created_at||row.committed_at||row.receipt);b.onclick=()=>restore(row.receipt,row.request_id).catch(()=>portalAssistant('<div class="portal-alert">تعذر استرداد الحسبة الأصلية؛ لم نعد الحساب أو الخصم.</div>'));panel.insertBefore(b,more)}if(data.next_offset==null||items.length<20)more.remove();else{offset=data.next_offset;more.disabled=false;more.textContent='المزيد'}}catch(_){more.disabled=false;more.textContent='تعذر القراءة — إعادة المحاولة'}};await more.onclick();
 }
 w.F99PersonalOnDemand=Object.freeze({mode:MODE,mayIssue,isPrint,accept,hasActive,previewIdentity:()=>hasActive()?canonical([id(entry()),active.receipt,active.requestId]):null,authorizeRank,extract,verifyExport,restore,read,list,historyEntry,openHistory,openSaved,isBound:blob=>bound.has(blob),clear:()=>{active=null}});
})(window);
