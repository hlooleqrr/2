/* R106 local calc candidate: no financial math. Load BEFORE identity22 so its ORIGINAL
 * save-case rewrite runs before this exact native-envelope interceptor. Server receipts
 * authorize; browser storage only preserves retry arguments and is never entitlement proof. */
(function(w){'use strict';
 const ENABLED=w.F99CalcCommitBuildEnabled===true; // Fixed at load; routing only, NEVER server authority.
 const KEY='FINO99_CALC_ATOMIC_CANDIDATE_V1', jobs=new Map();let staged=null,capturing=0;
 const presentedRows=new WeakMap();
 const immutableBlobs=new WeakSet();const specialAccepted=new Map(); // At most smart + client-rate, memory only.
 const immutableChoices=new WeakMap();
 const artifactBlobs=new WeakMap(); // One immutable binary view per live frozen artifact; never authority.
 const bundleChoices=new WeakMap(); // Existing mortgage callers omit the explicit blob binding.
 const canonical=x=>JSON.stringify((function ordered(v){return Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v})(x));
 const copy=x=>JSON.parse(JSON.stringify(x));
 const CHOICE_KEY='FINO99_CALC_CHOICES_V1', anchors=new Map(),choices=new Map();let choiceRows=[],choiceLock=null;
 const identity=e=>JSON.stringify([String(e.entryToken||''),String(e.deviceId||finoCentralDeviceId())]);
 const current=()=>{try{return finoCentralRestoreEntry()||{}}catch(_){return {}}};
 let restored=[];
 const hash=async s=>Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
 // Only opaque IDs and one-way digests survive reload. NO inputs/results/print/name/phone/tokens/devices.
 function persist(){try{const rows=[...jobs.values()].map(j=>({scopeHash:j.scopeHash,intentHash:j.intentHash,service:j.service,requestId:j.requestId,receipt:j.receipt,archiveId:j.archiveId,state:j.state}));finoSafeSessionSet(KEY,JSON.stringify(rows));return true}catch(_){return false}}
 try{restored=JSON.parse(finoSafeSessionGet(KEY)||'[]').filter(j=>j?.requestId&&j?.scopeHash&&j?.intentHash)}catch(_){}
 async function activate(e){const k=identity(e),scopeHash=await hash(k);let j=jobs.get(k);
  if(!j){const meta=restored.find(x=>x.scopeHash===scopeHash);if(meta){j={...meta,token:String(e.entryToken),device:String(e.deviceId||finoCentralDeviceId()),restored:true,busy:false};jobs.set(k,j);restored=restored.filter(x=>x!==meta);}}
  return {k,scopeHash,j};
 }
 const raw=w.finoRpc;
 function resultOK(r){return r?.ok===true&&r.data?.ok===true}
 function updateUsage(v){if(!v||v.ok!==true)return;
  if(Number.isInteger(v.used))w.__F99V86Usage={used:v.used,remaining:v.remaining,max:v.max_calculations};
  if(v.max_calculations>0&&v.remaining===0){w.__F99V43QuotaExhausted=true;w.__F99V43LastPending=true;}
  w.F99V49NewPaidCalculationUsed?.(v.used,v.counted===true);w.F99V22RefreshStatus?.();
 }
 // No new print design or JSON fallback. Original approved renderers remain the ONLY display path.
 function showPending(){}
 async function admit(fn,e,service,intent,timeout=16000,originalId=null){
  if(!ENABLED)return {ok:false,data:{ok:false,reason:'F99CALC_BUILD_DISABLED'}};
  const k=identity(e),mapped=fn==='f99v7_consume_calculation'?'buyout:v7':fn==='f99v21_consume_calculation'?service+':v21':fn==='f99r54_client_meter'?'transfer':fn==='f99r65_client_meter'?'quote:'+service:null;
  if(!mapped)return {ok:false,data:{ok:false,reason:'F99CALC_FLOW_UNMAPPED'}};
  if(mapped==='smart:v21'&&!w.F99NativeSpecialPrint)return {ok:false,data:{ok:false,reason:'F99CALC_NATIVE_SPECIAL_HELPER_REQUIRED'}};
  if(mapped==='buyout:v21'){try{const x=JSON.parse(intent);if(x?.scenario&&x?.result&&!w.F99NativeSpecialPrint)return {ok:false,data:{ok:false,reason:'F99CALC_NATIVE_SPECIAL_HELPER_REQUIRED'}};}catch(_){} }
  const activated=await activate(e),intentHash=await hash(intent);let j=jobs.get(k)||activated.j;
  if(j&&(j.service!==mapped||j.intentHash!==intentHash))return {ok:false,quotaUnknown:true,data:{ok:false,reason:'F99CALC_PENDING_INTENT_CHANGED'}};
  if(j?.busy)return {ok:false,data:{ok:false,reason:'CALCULATION_PENDING'}};
  if(!j){w.F99PersonalOnDemand?.clear();j={token:String(e.entryToken),device:String(e.deviceId||finoCentralDeviceId()),service:mapped,intentHash,scopeHash:activated.scopeHash,requestId:originalId||f99v7CreateRequestId()};jobs.set(k,j);persist();}
  j.busy=true;try{
   if(ownerReceiptSession(j) && j.receipt && (j.restored || j.uncertain || j.state==='committed')){
    // A restored local marker grants nothing: read the same server receipt first.
    // A committed recovery must NEVER issue another admission or financial write.
    const lease=receiptLease(j);
    if(!lease || !jobLive(j) || !await lease.ready() || !lease.live() || !jobLive(j))return unidentified();
    const saved=await raw.call(w,'f99calc_commit',{p_entry_token:j.token,p_device_id:j.device,p_receipt:j.receipt,p_request_id:j.requestId,p_payload:null},20000);
    if(!lease.live() || !jobLive(j) || !resultOK(saved))return unidentified();
    if(saved.data.state==='committed'){
     if(!exactAck(saved,j) || saved.data.payload?.print?.kind!=='buyout' || w.F99PersonalOnDemand?.isPrint(saved.data.payload.print)===true || !await lease.ready() || !lease.live() || !jobLive(j))return unidentified();
     j.state='committed';persist();
     return {ok:true,calcAdmission:true,data:{ok:true,admitted:true,charged:true,state:'committed',receipt:j.receipt}};
    }
    if(saved.data.state!=='pending' || saved.data.charged!==false || saved.data.receipt!==j.receipt || saved.data.request_id!==j.requestId || !await lease.ready() || !lease.live() || !jobLive(j))return unidentified();
   }
   const r=await raw.call(w,'f99calc_admit',{p_entry_token:j.token,p_device_id:j.device,p_request_id:j.requestId,p_service:j.service,p_intent:intent},timeout);
   if(!resultOK(r)||!r.data.receipt){return {...r,quotaUnknown:!r?.ok};}
   if(j.receipt&&j.receipt!==r.data.receipt)return {ok:false,quotaUnknown:true};
   j.receipt=r.data.receipt;j.state=r.data.state;persist();showPending();
   if(r.data.state==='cancelled')return {ok:false,data:{ok:false,reason:'F99CALC_CANCELLED'}};
   return {ok:true,calcAdmission:true,data:{ok:true,admitted:true,charged:r.data.charged,state:r.data.state,receipt:j.receipt}};
  }catch(_){return {ok:false,quotaUnknown:true}}finally{j.busy=false;persist();}
 }
 function jobLive(j){const e=current();return !!e.entryToken && e.entryToken===j.token && (e.deviceId||finoCentralDeviceId())===j.device && jobs.get(identity(e))===j;}
 const exactAck=(r,j)=>resultOK(r)&&r.data.state==='committed'&&r.data.charged===true&&r.data.receipt===j.receipt&&r.data.request_id===j.requestId&&!!r.data.payload;
 const unidentified=()=>({ok:false,quotaUnknown:true});
 // Separate original-root native acceptance; the consumer implementation below is verbatim.
 const ownerReceiptSession=j=>j.service==='buyout:v7' && w.F99SessionSecurity?.ownerReceiptSession?.(j.token,j.device)===true;
 function receiptLease(j){
  const {token,device,service,receipt,requestId}=j,proof=w.F99SessionSecurity?.ownerReceiptLease?.(token,device,service,receipt,requestId);
  if(!proof)return null;
  const live=()=>proof.live() && jobLive(j) && j.token===token && j.device===device && j.service===service && j.receipt===receipt && j.requestId===requestId;
  return Object.freeze({live,ready:async()=>live() && await proof.ready() && live()});
 }
 async function acceptOwnerResponse(data,j,lease){
  if(!lease || !lease.live() || !jobLive(j) || data.state!=='committed' || data.charged!==true || data.receipt!==j.receipt || data.request_id!==j.requestId || data.payload?.print?.kind!=='buyout' || w.F99PersonalOnDemand?.isPrint(data.payload.print)===true)return false;
  if(!await lease.ready() || !lease.live() || !jobLive(j))return false;
  if(!w.F99MaintenancePrint || !data.payload.print.artifact)throw Error('F99CALC_ACK_ARTIFACT_REQUIRED');
  const artifact=await w.F99MaintenancePrint.validate(data.payload.print.artifact,j.artifact);
  if(!lease.live() || !jobLive(j) || artifact.artifacts.map(a=>a.kind).join('|')!=='personal-compact|personal-detailed' || (j.artifact && !sameBundle(artifact,j.artifact)))return false;
  const sessionHash=await hash(identity(current()));
  if(!lease.live() || !jobLive(j) || !await lease.ready() || !lease.live() || !jobLive(j))return false;
  if(typeof w.F99CalcArtifactAccepted==='function'){
   await w.F99CalcArtifactAccepted(copy(data));
   if(!lease.live() || !jobLive(j) || !await lease.ready() || !lease.live() || !jobLive(j))return false;
  }
  w.F99PersonalOnDemand?.clear();
  anchors.set(sessionHash,{sessionHash,receipt:data.receipt,requestId:data.request_id});persistChoices();
  return lease.live() && jobLive(j);
 }
 async function commit(j,payload){
  if(!j?.receipt)return {ok:false,data:{ok:false,reason:'F99CALC_RECEIPT_REQUIRED'}};
  if(!jobLive(j))return unidentified();
  const owner=ownerReceiptSession(j) && w.F99PersonalOnDemand?.isPrint(payload?.print)!==true,lease=owner?receiptLease(j):null;
  if(owner && (!lease || !await lease.ready() || !lease.live() || !jobLive(j)))return unidentified();
  if(j.restored||j.uncertain||j.state==='committed'){
   const recovered=await raw.call(w,'f99calc_commit',{p_entry_token:j.token,p_device_id:j.device,p_receipt:j.receipt,p_request_id:j.requestId,p_payload:null},20000);
   if(!resultOK(recovered))return recovered;
   if(!jobLive(j))return unidentified();
   if(recovered.data.state==='committed'){if(!exactAck(recovered,j)||!await acceptResponse(recovered.data,j,lease))return unidentified();updateUsage(recovered.data.meter);return recovered;}
   if(recovered.data.state!=='pending'||recovered.data.charged!==false)return unidentified();
   j.restored=false;j.uncertain=false;
  }
  // Lost commit response must replay the EXACT durable envelope, not rebuild from changed rates/UI.
  if(!j.payload){
   if(!w.F99PersonalOnDemand?.isPrint(payload.print)&&!payload.print.artifact&&typeof w.F99CalcArtifactPrepare==='function'){
    const prepared=await w.F99CalcArtifactPrepare({service:j.service,native:copy(payload.native),originalPrint:copy(payload.print)});
    if(prepared)payload={...payload,print:{...payload.print,artifact:prepared}};
   }
   if(w.F99PersonalOnDemand?.isPrint(payload.print)){
    if(!w.F99PersonalOnDemand.mayIssue())throw Error('F99CALC_ONDEMAND_ISSUANCE_DISABLED');
    payload.print.render_context=w.F99PersonalRenderModel.context(payload.print.render_context,payload.print);
    if(payload.print.artifact!=null)throw Error('F99CALC_ONDEMAND_IMAGE_FORBIDDEN');
   }else{
    if(!w.F99MaintenancePrint||!payload.print.artifact)throw Error('F99CALC_APPROVED_ARTIFACT_REQUIRED');
    payload.print.artifact=await w.F99MaintenancePrint.validate(payload.print.artifact);
   }
   w.F99MaintenancePrint.assertTransportBound(payload);
   // Snapshot every mutable financial/native field exactly as before. The helper's
   // fully validated frozen artifact can be shared, avoiding a second PNG JSON copy.
   j.artifact=payload.print.artifact;j.payload=copy({...payload,print:{...payload.print,artifact:null}});
   j.payload.print.artifact=j.artifact;persist();
  }
  if(!jobLive(j))return unidentified();
  if(owner && (!lease.live() || !await lease.ready() || !lease.live() || !jobLive(j)))return unidentified();
  const args={p_entry_token:j.token,p_device_id:j.device,p_receipt:j.receipt,p_request_id:j.requestId};
  let r=await raw.call(w,'f99calc_commit',{...args,p_payload:j.payload},20000);
  if((r?.ok===false && r.network===true && r.httpStatus==null)||w.F99SessionSecurity?.isDiscardedCommitReply?.(r)===true){
   j.uncertain=true;
   // This read cannot admit/charge. The guard is still mandatory; never use a different entry.
   if(owner){
    // S12 discarded replies are identity-change evidence, never owner recovery permission.
    if(w.F99SessionSecurity?.isDiscardedCommitReply?.(r)===true || !lease.live() || !jobLive(j) || !await lease.ready() || !lease.live() || !jobLive(j))return unidentified();
   }else{
   if(!jobLive(j)||!await w.F99SessionSecurity?.readyForReceipt?.(j.token,j.device)||!jobLive(j))return unidentified();
   }
   r=await raw.call(w,'f99calc_commit',{...args,p_payload:null},20000);
  }
  if(!jobLive(j)||!exactAck(r,j))return {...r,ok:false,quotaUnknown:!r?.ok};
  if(!await acceptResponse(r.data,j,lease))return unidentified();
  j.uncertain=false;j.state='committed';persist();updateUsage(r.data.meter);
  return r;
 }
 async function acceptResponse(data,j,lease=null){
  if(lease || (ownerReceiptSession(j) && w.F99PersonalOnDemand?.isPrint(data?.payload?.print)!==true))return acceptOwnerResponse(data,j,lease||receiptLease(j));
  if(!jobLive(j)||data.receipt!==j.receipt||data.request_id!==j.requestId)return false;
  if(w.F99PersonalOnDemand?.isPrint(data?.payload?.print)){
   if(!await w.F99SessionSecurity?.readyForReceipt?.(j.token,j.device)||!jobLive(j))return false;
   await w.F99PersonalOnDemand.accept(data);return jobLive(j);
  }
  w.F99PersonalOnDemand?.clear();
  if(!w.F99MaintenancePrint||!data?.payload?.print?.artifact)throw Error('F99CALC_ACK_ARTIFACT_REQUIRED');
  const artifact=await w.F99MaintenancePrint.validate(data.payload.print.artifact,j.artifact);
  const sessionHash=await hash(identity(current()));
  if(!jobLive(j) || !await w.F99SessionSecurity?.readyForReceipt?.(j.token,j.device) || !jobLive(j))return false;
  if(!['smart-compact','client-rate-report'].includes(artifact.artifacts[0]?.kind)){anchors.set(sessionHash,{sessionHash,receipt:data.receipt,requestId:data.request_id});persistChoices();}
  if(['smart-compact','client-rate-report'].includes(artifact.artifacts[0]?.kind))specialAccepted.set(artifact.artifacts[0].kind,{scope:identity(current()),response:{payload:{print:{result:copy(data.payload.print.result)}}},artifact});
  if(typeof w.F99CalcArtifactAccepted==='function')await w.F99CalcArtifactAccepted(copy(data));
  return jobLive(j);
 }
 async function withOriginalRenderer(fn){capturing++;try{return await fn()}finally{capturing--;}}
 function needsArtifact(){const j=jobs.get(identity(current()));return !!j&&!j.payload&&j.state!=='committed';}
 // Durable metadata is NOT authority: every reload/choice must re-authenticate with the original receipt.
 try{const meta=JSON.parse(w.sessionStorage.getItem(CHOICE_KEY)||'{}');
  for(const a of meta.anchors||[])if(a.sessionHash&&a.receipt&&a.requestId)anchors.set(a.sessionHash,a);
  choiceRows=(meta.choices||[]).filter(x=>x.sessionHash&&x.choiceId&&x.receipt&&x.requestId&&x.scopeHash&&x.contextHash);
 }catch(_){}
 function persistChoices(){try{const text=JSON.stringify({anchors:[...anchors.values()],choices:choiceRows.map(x=>({sessionHash:x.sessionHash,receipt:x.receipt,requestId:x.requestId,choiceId:x.choiceId,scopeHash:x.scopeHash,contextHash:x.contextHash,displayHash:x.displayHash}))});w.sessionStorage.setItem(CHOICE_KEY,text);return w.sessionStorage.getItem(CHOICE_KEY)===text}catch(_){return false}}
 const choiceFail=code=>{throw Error('F99CALC_CHOICE_'+code)};
 const scopeIdentity=s=>JSON.stringify({bank_key:s.bank_key,rank:s.rank,scenario:s.scenario});
 const sameBundle=(a,b)=>a===b||(a.format===b.format&&a.artifacts.length===b.artifacts.length&&a.artifacts.every((x,i)=>{
  const y=b.artifacts[i];return ['kind','mime','source','width','height','byteLength','sha256','base64'].every(k=>x[k]===y[k]);}));
 const choiceCacheKey=m=>JSON.stringify([m.sessionHash,m.receipt,m.requestId,m.scopeHash,m.contextHash]);
 function cachedChoice(m){const c=choices.get(choiceCacheKey(m));return c?.choiceId===m.choiceId?c:null;}
 function selectionBlob(bundle,kind,binding=null){const a=bundle.artifacts.find(x=>x.kind===kind);if(!a)choiceFail('KIND_NOT_SAVED');
  binding=binding||bundleChoices.get(bundle);
  const cacheable=w.F99MaintenancePrint?.isVerifiedBundle?.(bundle)===true;
  const choiceId=binding?.choiceId||null,cache=cacheable?artifactBlobs.get(a):null;let blob;
  if(cache&&cache.choiceId===choiceId)blob=cache.blob;
  else{
   if(cache)blob=new Blob([cache.blob],{type:'image/png'}); // Do not rebind an already exported object to a different choice.
   else{const text=w.atob(a.base64),bytes=new Uint8Array(text.length);for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);blob=new Blob([bytes],{type:'image/png'});}
   if(cacheable)artifactBlobs.set(a,{blob,choiceId});
  }
  immutableBlobs.add(blob);
  if(binding?.choiceId)immutableChoices.set(blob,{choiceId:binding.choiceId,kind,sha256:a.sha256});return blob;
 }
 async function choiceAck(r,meta,scope=null,original=null){
  if(!resultOK(r)||r.data.state!=='saved'||r.data.choice_id!==meta.choiceId)choiceFail('NOT_ACKNOWLEDGED');
  const s=r.data.scope;
  if(!s||Object.keys(s).sort().join('|')!=='bank_key|rank|scenario'||typeof s.bank_key!=='string'||!s.bank_key||!Number.isInteger(s.rank)||s.rank<1||typeof s.scenario!=='string')choiceFail('SCOPE');
  if(await hash(scopeIdentity(s))!==meta.scopeHash||(scope&&scopeIdentity(s)!==scopeIdentity(scope)))choiceFail('SCOPE_MISMATCH');
  if(!w.F99MaintenancePrint)choiceFail('HELPER_REQUIRED');
  const bundle=await w.F99MaintenancePrint.validate(r.data.artifact,original);
  if(original&&!sameBundle(bundle,original))choiceFail('BYTES_MISMATCH');
  if(meta.displayHash&&(!r.data.display||r.data.display.context_sha256!==meta.contextHash||await hash(canonical(r.data.display))!==meta.displayHash))choiceFail('DISPLAY_MISMATCH');
  bundleChoices.set(bundle,{choiceId:meta.choiceId});
  return {scope:copy(s),artifact:bundle,choiceId:meta.choiceId,...(r.data.display?{display:copy(r.data.display)}:{})};
 }
 // Transport failure proves neither presence nor absence. Keep the immutable original
 // wire only in the existing per-choice page memory. A manual preview must first
 // authenticate a NULL read; only a specific server-confirmed absence authorizes an
 // exact same-ID retry. Success, generic errors, reload and other sessions grant none.
 const pgCancel=r=>r?.ok===false&&!r.network&&r.httpStatus===500&&r.error?.code==='57014'&&r.error.message==='canceling statement due to statement timeout';
 async function replayChoice(meta,onConfirmedAbsent=null){const e=current(),sessionHash=await hash(identity(e));
  if(!ENABLED||sessionHash!==meta.sessionHash||!e.entryToken)choiceFail('SESSION');
  const before=identity(e),r=await raw.call(w,'f99calc_choice',{p_entry_token:e.entryToken,p_device_id:e.deviceId||finoCentralDeviceId(),p_receipt:meta.receipt,p_request_id:meta.requestId,p_choice_id:meta.choiceId,p_choice:null},20000);
  if(before!==identity(current()))choiceFail('SESSION_CHANGED');
  if(onConfirmedAbsent&&r?.ok===false&&!r.network&&r.httpStatus===400&&r.error?.code==='P0001'&&r.error.message==='F99CHOICE_NOT_SAVED')return onConfirmedAbsent();
  // This is only a validation hint AFTER the required server/session-guarded read.
  // Helper compares every field and original byte; IDs/digests alone never suffice.
  return choiceAck(r,meta,null,cachedChoice(meta)?.artifact||null);
 }
 const mortgageBasisKeys=['sector','rank','pilot','birth','appoint','excl_months','basic','grade','net','supported','supportType','property','mil_entity','employer','salary_bank','etizaz','tr_bank','tr_payoff','tr_inst','tr_left','obligations'];
 function basisFor(product,input,bankKey=null){
  if(product==='buyout')return {salary:input.salary,settlement:input.settlement,salary_bank:input.salary_bank,customer_sector:input.customer_type,...(bankKey!==null?{salary_bank_key:bankKey}:{})};
  return Object.fromEntries(mortgageBasisKeys.filter(k=>Object.hasOwn(input,k)).map(k=>[k,input[k]]));
 }
 async function displayContext(selection,data){
  const p=data.payload,grant=p?.print?.choice_context;
  if(data.charged!==true||data.meter?.counted!==true||grant?.version!=='FINO99-R106-CHOICE-CONTEXT-V1'||grant.continuation!==true)choiceFail('ORIGINAL_GRANT_REQUIRED');
  let x;try{x=JSON.parse(selection.context)}catch(_){choiceFail('DISPLAY_CONTEXT')}
  let product,basis,expected,selected,ranked_keys;
  if(Array.isArray(x)){
   product='buyout';if(p.print.kind!=='buyout'||!p.native?.p_input||!x[0]||x[2]!==selection.scenario)choiceFail('DISPLAY_PRODUCT');
   const live=w.F99CalcPersonalChoiceState?.(),result=w.getSelectedResult?.();
   if(live?.context!==selection.context||canonical(result)!==canonical(x[0])||typeof latestResults==='undefined')choiceFail('DISPLAY_SELECTION');
   ranked_keys=latestResults.map(r=>String(r.key||''));selected=x[0];
   if(canonical(latestResults[selection.rank-1])!==canonical(selected))choiceFail('DISPLAY_SELECTION');
   const bankKey=typeof p.print.input?.bank==='string'?p.print.input.bank:null;
   const liveBankKey=bankKey===null?null:(typeof selectedBank==='string'?selectedBank:null);
   basis=basisFor(product,{salary:x[1]?.salary,settlement:x[1]?.settlement,customer_type:x[1]?.customerType,salary_bank:x[1]?.bankName||(typeof selectedBankName==='string'?selectedBankName:'')},liveBankKey);
   expected=basisFor(product,p.native.p_input,bankKey);
  }else{
   product=x?.product;if(!['quote','transfer'].includes(product)||p.native?.p_product!==product||!x.R||!Array.isArray(x.R.results)||x.trial===true||(product==='transfer'?x.trScn:x.scn)!==selection.scenario)choiceFail('DISPLAY_PRODUCT');
   ranked_keys=x.R.results.map(r=>String(r.id||''));selected=selection.bank_key==='__comparison__'?null:x.only?.[0];
   if(selected&&(x.rank!==selection.rank-1||canonical(x.R.results[selection.rank-1])!==canonical(selected)))choiceFail('DISPLAY_SELECTION');
   if(selection.bank_key==='__comparison__'&&(selection.rank!==1||x.only))choiceFail('DISPLAY_SELECTION');
   basis=basisFor(product,x.data||{});expected=basisFor(product,p.native.p_data?.input||{});
  }
  if(!ranked_keys.length||ranked_keys.length>4096||new Set(ranked_keys).size!==ranked_keys.length||canonical(basis)!==canonical(expected))choiceFail('FREE_BASIS_BINDING');
  if(selection.bank_key!=='__comparison__'&&(!selected||ranked_keys[selection.rank-1]!==selection.bank_key||String(selected[product==='buyout'?'key':'id'])!==selection.bank_key))choiceFail('DISPLAY_SELECTION');
  return copy({version:'FINO99-R106-DISPLAY-V1',product,basis,selected,ranked_keys,context_sha256:await hash(selection.context)});
 }
 async function saveChoice(selection,originalCapture,stillSelected=null){
  if(!ENABLED)choiceFail('BUILD_DISABLED');
  if(choiceLock)choiceFail('BUSY');choiceLock={};
  try{
   const e=current(),id=identity(e),sessionHash=await hash(id),anchor=anchors.get(sessionHash);
   if(!e.entryToken||!anchor||jobs.has(id))choiceFail('ACCEPTED_RECEIPT_REQUIRED');
   if(!selection?.bank_key||!Number.isInteger(selection.rank)||selection.rank<1||typeof selection.scenario!=='string'||typeof selection.context!=='string')choiceFail('SELECTION');
   const contextHash=await hash(selection.context),scope={bank_key:String(selection.bank_key),rank:selection.rank,scenario:selection.scenario};
   const scopeHash=await hash(scopeIdentity(scope)),key=JSON.stringify([sessionHash,anchor.receipt,anchor.requestId,scopeHash,contextHash]);
   let meta=choiceRows.find(x=>x.sessionHash===sessionHash&&x.receipt===anchor.receipt&&x.requestId===anchor.requestId&&x.scopeHash===scopeHash&&x.contextHash===contextHash);
   const checkLive=()=>{const a=anchors.get(sessionHash);
    if(id!==identity(current())||jobs.has(id)||a?.receipt!==anchor.receipt||a?.requestId!==anchor.requestId)choiceFail('SESSION_CHANGED');
    if(stillSelected&&stillSelected()!==true)choiceFail('SELECTION_CHANGED');};
   const put=async wire=>{checkLive();
    const r=await raw.call(w,'f99calc_choice',{p_entry_token:e.entryToken,p_device_id:e.deviceId||finoCentralDeviceId(),p_receipt:anchor.receipt,p_request_id:anchor.requestId,p_choice_id:meta.choiceId,p_choice:JSON.parse(wire)},20000);
    checkLive();const cache=choices.get(key);
    if(cache&&(pgCancel(r)||(r?.ok===false&&r.network===true&&r.httpStatus==null)||w.F99SessionSecurity?.isLocalPreSendRefusal?.(r)===true))cache.pendingWire={choiceId:meta.choiceId,wire};return r;};
   if(meta){const cache=cachedChoice(meta),original=cache?.artifact,failed=cache?.pendingWire;
    const retry=stillSelected&&original&&failed?.choiceId===meta.choiceId?async()=>{
     checkLive();if(cache!==choices.get(key)||cache.pendingWire!==failed||!choiceRows.includes(meta))choiceFail('STALE_RETRY');
     delete cache.pendingWire; // One manual write per authoritative absence, no timers or blind retries.
     return choiceAck(await put(failed.wire),meta,scope,original);
    }:null;
    const value=await replayChoice(meta,retry);
    if(original&&!sameBundle(value.artifact,original))choiceFail('BYTES_MISMATCH');
    if(cache)delete cache.pendingWire;
    choiceRows=choiceRows.filter(x=>x!==meta);choiceRows.push(meta);persistChoices();return value;
   }
   const auth=await raw.call(w,'f99calc_commit',{p_entry_token:e.entryToken,p_device_id:e.deviceId||finoCentralDeviceId(),p_receipt:anchor.receipt,p_request_id:anchor.requestId,p_payload:null},20000);
   if(!resultOK(auth)||auth.data.state!=='committed'||auth.data.receipt!==anchor.receipt||auth.data.request_id!==anchor.requestId)choiceFail('RECEIPT_NOT_ACCEPTED');
   if(id!==identity(current()))choiceFail('SESSION_CHANGED');
   const display=await displayContext(selection,auth.data),displayHash=await hash(canonical(display));
   const artifact=await withOriginalRenderer(originalCapture);
   if(id!==identity(current()))choiceFail('SESSION_CHANGED');
   if(canonical(await displayContext(selection,auth.data))!==canonical(display))choiceFail('SELECTION_CHANGED');
   const checked=await w.F99MaintenancePrint.validate(artifact);
   meta={sessionHash,receipt:anchor.receipt,requestId:anchor.requestId,choiceId:f99v7CreateRequestId(),scopeHash,contextHash,displayHash};
   choiceRows.push(meta);if(!persistChoices()){choiceRows.pop();choiceFail('OPAQUE_RETRY_STORAGE_REQUIRED');}
   choices.set(key,{choiceId:meta.choiceId,artifact:checked});
   const r=await put(JSON.stringify({scope,artifact:checked,display}));
   if(id!==identity(current()))choiceFail('SESSION_CHANGED');return await choiceAck(r,meta,scope,checked);
  }finally{choiceLock=null}
 }
 async function recoverChoice(choiceId=null){const sessionHash=await hash(identity(current())),meta=choiceId?choiceRows.find(x=>x.sessionHash===sessionHash&&x.choiceId===choiceId):[...choiceRows].reverse().find(x=>x.sessionHash===sessionHash);
  if(!meta)choiceFail('OPAQUE_ID_REQUIRED');return replayChoice(meta);
 }
 async function verifyExport(blob){if(w.F99PersonalOnDemand?.isBound(blob))return w.F99PersonalOnDemand.verifyExport(blob);if(!ENABLED)return blob;const binding=immutableChoices.get(blob);if(!binding)choiceFail('UNBOUND_BROWSER_IMAGE');
  const saved=await recoverChoice(binding.choiceId),a=saved.artifact.artifacts.find(x=>x.kind===binding.kind);
  if(!a||a.sha256!==binding.sha256)choiceFail('BYTES_MISMATCH');return selectionBlob(saved.artifact,binding.kind,saved);
 }
 // The automatic verified result picture and an explicit customer preview can overlap.
 // Share only the in-flight authenticated save for the identical original receipt and display.
 let personalFlight=null;
 async function artifactBlob(kind,expectedResult=null,customerOutput=false,manualPreview=false){
  if(!ENABLED||(capturing&&!customerOutput))return null;
  if(['personal-compact','personal-detailed'].includes(kind)&&w.F99PersonalOnDemand?.hasActive())return w.F99PersonalOnDemand.extract(kind);
  if(['smart-compact','smart-detailed','client-rate-report'].includes(kind)){
   const record=specialAccepted.get(kind==='smart-detailed'?'smart-compact':kind);
   if(!record||record.scope!==identity(current())||!record.artifact.artifacts.some(a=>a.kind===kind))return null;
   if(!w.F99NativeSpecialPrint?.matchesStored(kind,record.response.payload.print.result,expectedResult))return null;
   return selectionBlob(record.artifact,kind);
  }
  const selected=typeof w.F99CalcPersonalChoiceState==='function'?w.F99CalcPersonalChoiceState():null;
  // A reload with no live result uses only authenticated opaque choice replay, never the first preview.
  let saved;
  if(selected){
   const id=identity(current()),sh=await hash(id),anchor=anchors.get(sh);
   if(!anchor||jobs.has(id)||id!==identity(current()))choiceFail('ACCEPTED_RECEIPT_REQUIRED');
   const key=JSON.stringify([sh,anchor.receipt,anchor.requestId,selected.bank_key,selected.rank,selected.scenario,selected.context]);
   const liveSelected=()=>{const l=w.F99CalcPersonalChoiceState?.();return !!l&&l.context===selected.context&&l.bank_key===selected.bank_key&&l.rank===selected.rank&&l.scenario===selected.scenario;};
   const checkContext=()=>{const a=anchors.get(sh);
    if(id!==identity(current())||jobs.has(id)||a?.receipt!==anchor.receipt||a?.requestId!==anchor.requestId)choiceFail('SESSION_CHANGED');
    if(!liveSelected())choiceFail('SELECTION_CHANGED');};
   const capture=async()=>{checkContext();const b=await w.F99MaintenancePrint.capturePersonal(w.getSelectedResult());checkContext();return b;};
   let f=personalFlight;const joining=!!f;
   if(f && f.key!==key)choiceFail('BUSY');
   if(!f){
    f={key,promise:null,manualPreview:manualPreview===true,manualRecovery:null};personalFlight=f;
    f.promise=saveChoice(selected,capture,manualPreview===true?liveSelected:null).finally(()=>{if(personalFlight===f)personalFlight=null;});
   }
   try{saved=await f.promise;}catch(error){
    // A joining explicit preview does not upgrade an automatic flight into a retry loop.
    // After its failure, share at most one separate manual, authenticated read-first recovery.
    if(!joining||manualPreview!==true||f.manualPreview||error?.message!=='F99CALC_CHOICE_NOT_ACKNOWLEDGED')throw error;
    if(!f.manualRecovery){
     if(personalFlight&&personalFlight!==f)throw error;
     personalFlight=f;
     f.manualRecovery=(async()=>{
      checkContext();
      const contextHash=await hash(selected.context),scopeHash=await hash(scopeIdentity(selected));checkContext();
      const meta=choiceRows.find(x=>x.sessionHash===sh&&x.receipt===anchor.receipt&&x.requestId===anchor.requestId&&x.scopeHash===scopeHash&&x.contextHash===contextHash);
      const cache=choices.get(JSON.stringify([sh,anchor.receipt,anchor.requestId,scopeHash,contextHash]));
      if(!meta||!cache?.artifact||cache.pendingWire?.choiceId!==meta.choiceId)throw error;
      return saveChoice(selected,capture,liveSelected);
     })().finally(()=>{if(personalFlight===f)personalFlight=null;});
    }
    saved=await f.manualRecovery;
   }
   const live=w.F99CalcPersonalChoiceState?.(),latest=anchors.get(sh);
   if(id!==identity(current())||jobs.has(id)||latest?.receipt!==anchor.receipt||latest?.requestId!==anchor.requestId)choiceFail('SESSION_CHANGED');
   if(!live||live.context!==selected.context||live.bank_key!==selected.bank_key||live.rank!==selected.rank||live.scenario!==selected.scenario)choiceFail('SELECTION_CHANGED');
  }else saved=await recoverChoice();
  return selectionBlob(saved.artifact,kind,saved);
 }
 // This hook sits BELOW the original identity rewrite; it receives exactly its final native save args.
 w.finoRpc=function(fn,args,...rest){
  if(fn==='fino_client_save_case'&&staged){const stage=staged;staged=null;
   const j=jobs.get(identity({entryToken:args.p_entry_token,deviceId:args.p_device_id}));
   if(!j)return Promise.resolve({ok:false,data:{ok:false,reason:'F99CALC_RECEIPT_REQUIRED'}});
   const demand=w.F99PersonalOnDemand?.isPrint(stage.print)===true;
   const native={p_input:args.p_input,p_result:args.p_result,p_event:args.p_event??null,p_compact_card:demand?null:args.p_compact_card??null,p_detailed_card:demand?null:args.p_detailed_card??null};
   return commit(j,{native,print:stage.print,...(stage.review107!=null?{review107:stage.review107}:{})});
  }
  return raw.call(this,fn,args,...rest);
 };
 async function finishCase(event,result,print,override=null,review107=null,awaitRows=false){
  const k=identity(current()),j=jobs.get(k);if(!j)return {ok:false,data:{ok:false,reason:'F99CALC_ADMISSION_REQUIRED'}};
  staged={print:{...copy({...print,artifact:null}),artifact:print.artifact},review107:review107==null?null:copy(review107)};let r;try{r=await w.finoCentralSaveCase(event,result,override);}finally{staged=null;}
  if(resultOK(r)&&r.data.state==='committed'){
   const rows=r.data.payload?.print?.results;
   if(awaitRows===true && event?.type==='buyout-calculation' && Array.isArray(rows) && rows[0] && jobLive(j))presentedRows.set(rows[0],{k,j,receipt:r.data.receipt,request:r.data.request_id});
   else jobs.delete(k);
   persist();showPending();return r;}
  showPending();return r||{ok:false,quotaUnknown:true};
 }
 function didPresent(rows){const first=rows?.[0],p=presentedRows.get(first);if(!p||!jobLive(p.j)||p.j.receipt!==p.receipt||p.j.requestId!==p.request||!w.F99SessionSecurity.guard())return;
  presentedRows.delete(first);jobs.delete(p.k);persist();}
 async function finishArchive(args,print,review107=null){
  const k=identity({entryToken:args.p_entry_token,deviceId:args.p_device_id}),j=jobs.get(k);
  if(!j)return {ok:false,data:{ok:false,reason:'F99CALC_ADMISSION_REQUIRED'}};
  const r=await commit(j,{native:{p_request_id:args.p_request_id,p_product:args.p_product,p_data:args.p_data},print,...(review107!=null?{review107}:{})});
  if(resultOK(r)&&r.data.state==='committed'){jobs.delete(k);persist();showPending();}else showPending();return r;
 }
 async function recover(){const activated=await activate(current()),j=activated.j||jobs.get(activated.k);if(!j?.receipt)return {ok:false};
  const owner=ownerReceiptSession(j),lease=owner?receiptLease(j):null;
  if(owner && (!lease || !await lease.ready() || !lease.live() || !jobLive(j)))return unidentified();
  const r=await raw.call(w,'f99calc_commit',{p_entry_token:j.token,p_device_id:j.device,p_receipt:j.receipt,p_request_id:j.requestId,p_payload:null},16000);
  if(!exactAck(r,j)||!await acceptResponse(r.data,j,lease))return owner||r?.data?.state==='committed'?unidentified():r;updateUsage(r.data.meter);return r;
 }
 async function recoverExact(e,receipt,requestId){return raw.call(w,'f99calc_commit',{p_entry_token:e.entryToken,p_device_id:e.deviceId||finoCentralDeviceId(),p_receipt:receipt,p_request_id:requestId,p_payload:null},16000);}
 async function originalSafe(e){const a=await activate(e);return !a.j&&!jobs.has(a.k);}
 function archiveId(e){const j=jobs.get(identity(e));if(!j)return f99v7CreateRequestId();if(!j.archiveId){j.archiveId=f99v7CreateRequestId();persist();}return j.archiveId;}
 function hasPending(e=current()){return ENABLED&&jobs.has(identity(e));}
 w.F99CalcCommit=Object.freeze({enabled:ENABLED,admit,finishCase,didPresent,finishArchive,recover,recoverExact,originalSafe,archiveId,hasPending,needsArtifact,withOriginalRenderer,artifactBlob,saveChoice,recoverChoice,selectionBlob,verifyExport,displayContext,isImmutableArtifact:blob=>immutableBlobs.has(blob),showPending});
 const init=()=>{void activate(current()).then(showPending).catch(()=>{});};
 if(w.document.readyState==='loading')w.document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
