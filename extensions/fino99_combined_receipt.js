/* R106 closing local candidate. NO finance logic, PNG renderer or activation.
 * Loaded inside the old comparison section before later original identity RPC decorators.
 * Only opaque request/receipt IDs and identity/intent digests survive browser reload. */
(function(w){'use strict';
 const KEY='FINO99_R106_COMBINED_V1', pending=new Map(), history=[];
 const copy=x=>JSON.parse(JSON.stringify(x)), kinds=['compare','mortgage_quote','mortgage_compare','advanced-transfer'];
 const enabled=()=>w.F99CalcCommit?.enabled===true||w.F99CalcCommitBuildEnabled===true;
 const current=()=>w.finoCentralRestoreEntry?.()||{};
 const identity=e=>JSON.stringify([String(e.entryToken||''),String(e.deviceId||w.finoCentralDeviceId())]);
 const canonical=x=>JSON.stringify(sort(x));
 function sort(x){if(Array.isArray(x))return x.map(sort);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])]));return x;}
 const hash=async s=>Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
 const fail=code=>{throw Error('F99COMBINED_'+code)};
 let restored=[],capture=null,lock=false;
 try{const v=JSON.parse(w.sessionStorage.getItem(KEY)||'{}');restored=(v.pending||[]).filter(x=>x.scopeHash&&x.requestId&&x.intentHash);history.push(...(v.history||[]).filter(x=>x.scopeHash&&x.requestId&&x.receipt&&kinds.includes(x.kind)));}catch(_){}
 function meta(j){return {scopeHash:j.scopeHash,intentHash:j.intentHash,payloadHash:j.payloadHash,requestId:j.requestId,receipt:j.receipt||null,kind:j.kind,service:j.service,state:j.state||'unknown'};}
 function persist(){const text=JSON.stringify({pending:[...restored,...[...pending.values()].map(meta)],history:history.slice(-24)});w.sessionStorage.setItem(KEY,text);if(w.sessionStorage.getItem(KEY)!==text)fail('OPAQUE_RETRY_STORAGE_REQUIRED');}
 const raw=w.finoRpc;
 w.finoRpc=function(fn,args,...rest){
  if(fn==='fino_client_save_case'&&capture&&args?.p_event?.type==='finance_comparison'){
   if(identity({entryToken:args.p_entry_token,deviceId:args.p_device_id})!==capture.identity)fail('CASE_IDENTITY_CHANGED');
   if(capture.value)fail('DUPLICATE_CASE_CAPTURE');
   capture.value=copy({p_input:args.p_input,p_result:args.p_result,p_event:args.p_event,p_compact_card:args.p_compact_card??null,p_detailed_card:args.p_detailed_card??null});
   // Internal capture acknowledgement ONLY; this is never shown as durable success.
   return Promise.resolve({ok:true,data:{ok:true,captured:true}});
  }
  if(fn==='f99v21_client_use_and_meter'&&enabled())return Promise.resolve({ok:false,data:{ok:false,reason:'F99COMBINED_DEDICATED_WRAPPER_REQUIRED'}});
  return raw.call(this,fn,args,...rest);
 };
 async function captureCase(event,e){
  if(!enabled()||capture)fail('CASE_CAPTURE_UNAVAILABLE');
  const task={identity:identity(e),value:null};capture=task;
  try{await w.finoCentralSaveCase(event);if(!task.value)fail('ORIGINAL_CASE_BOUNDARY_NOT_REACHED');if(identity(current())!==task.identity)fail('SESSION_CHANGED');return task.value;}
  finally{capture=null;}
 }
 function artifact(root){const a={format:'dom-text-v1',html:root.innerHTML,text:root.textContent};if(!a.html||!a.text)fail('ORIGINAL_DOM_REQUIRED');return a;}
 function validate(payload){
  const p=payload?.print,n=payload?.native;
  if(!n||Object.keys(n).sort().join('|')!=='p_mode|p_request|p_service'||!['compare','mortgage_quote','mortgage_compare'].includes(n.p_service))fail('NATIVE_ABI');
  if(!p||!kinds.includes(p.kind)||!p.result||!p.selection||p.artifact?.format!=='dom-text-v1')fail('PRINT_ABI');
  if(Object.keys(p.artifact).sort().join('|')!=='format|html|text'||typeof p.artifact.html!=='string'||typeof p.artifact.text!=='string'||!p.artifact.html||!p.artifact.text)fail('ORIGINAL_DOM_REQUIRED');
  const bytes=x=>new TextEncoder().encode(x).length;
  if(bytes(p.artifact.html)>131072||bytes(p.artifact.text)>65536||bytes(JSON.stringify(payload))>262144)fail('TRANSPORT_BOUND');
 }
 async function activate(e){const id=identity(e),scopeHash=await hash(id);let j=pending.get(id);
  if(!j){const old=restored.find(x=>x.scopeHash===scopeHash);if(old){j={...old,identity:id,entry:copy(e)};pending.set(id,j);restored=restored.filter(x=>x!==old);}}
  return {id,scopeHash,j};
 }
 async function rpc(fn,j,payload){if(identity(current())!==j.identity)fail('SESSION_CHANGED');const r=await w.finoRpc(fn,{p_entry_token:j.entry.entryToken,p_device_id:j.entry.deviceId||w.finoCentralDeviceId(),p_request_id:j.requestId,...payload},20000);if(identity(current())!==j.identity)fail('SESSION_CHANGED');return r;}
 const ok=r=>r?.ok===true&&r.data?.ok===true;
 async function acknowledge(r,j,expected=null){
  if(!ok(r)||r.data.state!=='committed'||r.data.charged!==true||r.data.receipt!==j.receipt||r.data.request_id!==j.requestId||!r.data.payload)fail('DURABLE_ACK_REQUIRED');
  validate(r.data.payload);if(await hash(canonical(r.data.payload))!==j.payloadHash)fail('ACK_PAYLOAD_DIGEST_MISMATCH');if(r.data.meter?.ok!==true||r.data.meter.meter?.ok!==true||r.data.meter.meter.counted!==true)fail('NATIVE_METER_ACK_REQUIRED');if(r.data.payload.print.kind!==j.kind||'combined:'+r.data.payload.native.p_service!==j.service)fail('ACK_SERVICE_MISMATCH');
  if(expected&&canonical(r.data.payload)!==canonical(expected))fail('ACK_PAYLOAD_MISMATCH');if(identity(current())!==j.identity)fail('SESSION_CHANGED');return copy(r.data);
 }
 function remember(j,data){pending.delete(j.identity);const m=meta({...j,state:'committed'});const i=history.findIndex(x=>x.scopeHash===j.scopeHash&&x.kind===j.kind);if(i>=0)history.splice(i,1);history.push(m);persist();
  const v=data.meter?.meter;if(v?.ok===true){if(Number.isInteger(v.used))w.__F99V86Usage={used:v.used,remaining:v.remaining,max:v.max_calculations};w.F99V49NewPaidCalculationUsed?.(v.used,v.counted===true);w.F99V22RefreshStatus?.();}}
 async function lookup(j){
  // Parent-owned existing commit sentinel: authenticated lookup ONLY, never start/debit.
  const r=await rpc('f99calc_commit',j,{p_receipt:j.requestId,p_payload:null});
  if(!ok(r)||r.data.request_id!==j.requestId)fail('LOOKUP_UNKNOWN');const v=r.data;
  if(['not_admitted','expired','cancelled'].includes(v.state)){
   if(v.service&&v.service!==j.service)fail('LOOKUP_SERVICE_MISMATCH');
   if(j.receipt&&v.receipt&&v.receipt!==j.receipt)fail('LOOKUP_RECEIPT_MISMATCH');
   pending.delete(j.identity);persist();fail('NEW_EXPLICIT_CLICK_REQUIRED_'+v.state.toUpperCase());
  }
  if(!['pending','committed'].includes(v.state)||v.service!==j.service||!v.receipt||(j.receipt&&v.receipt!==j.receipt)||v.intent_sha256!==j.intentHash)fail('LOOKUP_BINDING_MISMATCH');
  validate(v.payload);if(await hash(canonical(v.payload))!==j.payloadHash)fail('LOOKUP_PAYLOAD_DIGEST_MISMATCH');
  if(v.payload.print.kind!==j.kind||'combined:'+v.payload.native.p_service!==j.service)fail('LOOKUP_PAYLOAD_SERVICE_MISMATCH');
  j.receipt=v.receipt;j.payload=copy(v.payload);j.state=v.state;persist();
  if(v.state==='committed'){const data=await acknowledge(r,j,j.payload);remember(j,data);return data;}
  if(v.charged!==false)fail('LOOKUP_PENDING_CHARGE_MISMATCH');return null;
 }
 async function finish(j){
  if(!j.payload||(!j.receipt&&j.admitAttempted)){const data=await lookup(j);if(data)return data;}
  if(!j.receipt){j.admitAttempted=true;const r=await rpc('f99calc_admit',j,{p_service:j.service,p_intent:j.intent});if(!ok(r)||!r.data.receipt)fail('ADMISSION_UNKNOWN');j.receipt=r.data.receipt;j.state=r.data.state;persist();}
  // NULL replay first for any prior commit attempt. Never submit a rebuilt envelope.
  if(j.attempted){const r=await rpc('f99calc_commit',j,{p_receipt:j.receipt,p_payload:null});if(ok(r)&&r.data.state==='committed'){const data=await acknowledge(r,j,j.payload);remember(j,data);return data;}if(!ok(r)||r.data.state!=='pending')fail('COMMIT_UNKNOWN');}
  j.attempted=true;j.state='unknown';persist();
  const r=await rpc('f99calc_commit',j,{p_receipt:j.receipt,p_payload:j.payload});const data=await acknowledge(r,j,j.payload);remember(j,data);return data;
 }
 async function run(e,payload,originalId){
  if(!enabled())fail('BUILD_DISABLED');if(lock)fail('BUSY');lock=true;
  try{if(!e?.entryToken||identity(e)!==identity(current()))fail('SESSION');const a=await activate(e);if(a.j)return await finish(a.j);
   if(w.F99CalcCommit?.hasPending?.(e))fail('OTHER_CALCULATION_PENDING');validate(payload);const immutable=copy(payload),intent=JSON.stringify(immutable);
   const j={identity:a.id,scopeHash:a.scopeHash,entry:copy(e),payload:immutable,intent,intentHash:await hash(intent),payloadHash:await hash(canonical(immutable)),requestId:originalId||w.f99v7CreateRequestId(),kind:payload.print.kind,service:'combined:'+payload.native.p_service,state:'unknown'};
   pending.set(a.id,j);try{persist();}catch(err){pending.delete(a.id);throw err;}return await finish(j);
  }finally{lock=false;}
 }
 async function resume(kind){if(lock)fail('BUSY');const a=await activate(current());if(!a.j)return null;if(a.j.kind!==kind)fail('OTHER_COMBINED_OPERATION_PENDING');lock=true;try{return await finish(a.j);}finally{lock=false;}}
 async function reopen(kind){if(lock)fail('BUSY');const e=current(),a=await activate(e);if(a.j?.kind===kind)return await resume(kind);const m=[...history].reverse().find(x=>x.scopeHash===a.scopeHash&&x.kind===kind);if(!m)return null;
  lock=true;try{const j={...m,identity:a.id,entry:copy(e)};const r=await rpc('f99calc_commit',j,{p_receipt:j.receipt,p_payload:null});return await acknowledge(r,j);}finally{lock=false;}
 }
 async function originalSafe(e=current()){const a=await activate(e);return !a.j;}
 w.F99CombinedReceipt=Object.freeze({get enabled(){return enabled();},run,resume,reopen,originalSafe,captureCase,artifact});
})(window);
