/* Original-root smart ONLY. Browser metadata preserves retries, never permissions.
 * No shared buyout slot/stage/meter. Native save and original smart renderers are retained. */
(function(w){'use strict';
 const KEY='FINO99_OWNER_SMART_RECEIPT_V1', jobs=new Map();let rows=[],flight=null,capturing=0,accepted=null;
 const renderPermits=new WeakMap();
 const copy=x=>JSON.parse(JSON.stringify(x));
 const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const hash=async s=>Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
 const current=()=>w.F99S12Runtime?.entry?.()||{};
 const required=()=>w.f99OwnerSmartReceiptRequired?.()===true;
 const fail=()=>{throw Error('F99_OWNER_SMART_NOT_CONFIRMED');};
 const ok=r=>r?.ok===true&&r.data?.ok===true;
 try{const a=JSON.parse(w.sessionStorage.getItem(KEY)||'[]');if(Array.isArray(a))rows=a.filter(x=>/^[a-f0-9]{64}$/.test(x?.scopeHash||'')&&/^[a-f0-9]{64}$/.test(x?.intentHash||'')&&typeof x.requestId==='string'&&x.requestId&&(!x.receipt||typeof x.receipt==='string')).map(x=>({scopeHash:x.scopeHash,intentHash:x.intentHash,requestId:x.requestId,receipt:x.receipt||null,state:x.state==='committed'?'committed':'pending'}));}catch(_){}
 function persist(){try{const out=new Map(rows.map(x=>[x.scopeHash,x]));for(const j of jobs.values())out.set(j.scopeHash,{scopeHash:j.scopeHash,intentHash:j.intentHash,requestId:j.requestId,receipt:j.receipt||null,state:j.state||'pending'});const text=JSON.stringify([...out.values()]);w.sessionStorage.setItem(KEY,text);return w.sessionStorage.getItem(KEY)===text;}catch(_){return false;}}
 const sameBundle=(a,b)=>a===b||(a?.format===b?.format&&a?.artifacts?.length===b?.artifacts?.length&&a.artifacts.every((x,i)=>['kind','mime','source','width','height','byteLength','sha256','base64'].every(k=>x[k]===b.artifacts[i][k])));
 function begin(){
  if(flight)return null;
  const e=current(),token=String(e.entryToken||''),device=String(e.deviceId||w.F99S12Runtime?.device?.()||'');
  const lease=w.F99SessionSecurity?.ownerSmartLease?.(token,device),scope=JSON.stringify([token,device]);
  const run={};flight=run;let j=null;
  const live=()=>flight===run&&required()&&!!lease&&lease.live()&&current().entryToken===token&&(current().deviceId||w.F99S12Runtime?.device?.())===device;
  const check=()=>{if(!live()||(j&&jobs.get(j.scopeHash)!==j))fail();};
  const ready=async()=>{check();if(!await lease.ready())fail();check();};
  async function accept(r){
   check();if(!j||!ok(r))fail();const d=r.data,p=d.payload;
   if(d.state!=='committed'||d.charged!==false||d.owner_smart!==true||d.receipt!==j.receipt||d.request_id!==j.requestId||d.meter?.ok!==true||d.meter.counted!==false||p?.print?.kind!=='smart'||!p.print.result||p.native?.p_event?.type!=='smart-calculation'||JSON.stringify(p.native.p_result)!==JSON.stringify(p.print.result))fail();
   if(!w.F99MaintenancePrint||!p.print.artifact)fail();
   const artifact=await w.F99MaintenancePrint.validate(p.print.artifact,j.artifact);check();
   if(artifact.artifacts.map(x=>x.kind).join('|')!=='smart-compact|smart-detailed'||(j.artifact&&!sameBundle(artifact,j.artifact)))fail();
   await ready();check();
   const data=copy({...d,payload:{...p,print:{...p.print,artifact:null}}});data.payload.print.artifact=artifact;
   j.artifact=artifact;j.response=freeze(data);j.state='committed';j.uncertain=false;
   if(!persist())fail();accepted={j,lease,token,device,scope};return {ok:true,data:j.response};
  }
  async function read(){
   await ready();check();const r=await lease.commit({p_entry_token:token,p_device_id:device,p_receipt:j.receipt,p_request_id:j.requestId,p_payload:null},20000);check();
   if(ok(r)&&r.data.state==='committed')return accept(r);
   if(!ok(r)||r.data.state!=='pending'||r.data.charged!==false||r.data.receipt!==j.receipt||r.data.request_id!==j.requestId)fail();
   j.response=null;j.state='pending';return null;
  }
  async function admit(intent,printContext=''){
   check();const scopeHash=await hash(scope);check();const intentHash=await hash(JSON.stringify([intent,printContext]));check();
   j=jobs.get(scopeHash)||null;
   if(!j){const old=rows.find(x=>x.scopeHash===scopeHash);if(old){j={...old};jobs.set(scopeHash,j);}}
   if(j&&j.intentHash!==intentHash){if(!j.receipt)fail();const old=await read();check();if(!old)fail();j=null;}
   if(!j){j={scopeHash,intentHash,requestId:w.f99v7CreateRequestId(),receipt:null,state:'pending'};jobs.set(scopeHash,j);accepted=null;if(!persist())fail();}
   check();
   if(j.receipt){await read();check();return true;}
   await ready();check();
   const r=await w.finoRpc('f99calc_admit',{p_entry_token:token,p_device_id:device,p_request_id:j.requestId,p_service:'smart:v21',p_intent:intent},16000);check();
   if(!ok(r)||typeof r.data.receipt!=='string'||!r.data.receipt||!['pending','committed'].includes(r.data.state)||(r.data.request_id!=null&&r.data.request_id!==j.requestId))fail();
   j.receipt=r.data.receipt;j.state='pending';if(!persist())fail();
   // Admission's charged flag is NOT the smart final contract, including repeated admission.
   if(r.data.state==='committed'){await read();check();}
   return true;
  }
  async function finishCase(event,result,print,override){
   check();if(!j?.receipt)fail();if(j.response)return {ok:true,data:j.response};
   if(!j.payload){
    if(print?.kind!=='smart'||event?.type!=='smart-calculation'||!print.artifact||!w.F99MaintenancePrint)fail();
    const artifact=await w.F99MaintenancePrint.validate(print.artifact);check();
    if(artifact.artifacts.map(x=>x.kind).join('|')!=='smart-compact|smart-detailed')fail();
    let collected=false;
    await w.finoCentralSaveCase(event,result,override,args=>{
     check();if(collected||args?.p_entry_token!==token||args.p_device_id!==device||args.p_event?.type!=='smart-calculation')fail();collected=true;
     const native={p_input:args.p_input,p_result:args.p_result,p_event:args.p_event??null,p_compact_card:args.p_compact_card??null,p_detailed_card:args.p_detailed_card??null};
     j.artifact=artifact;j.payload=copy({native,print:{...print,artifact:null}});j.payload.print.artifact=artifact;freeze(j.payload);return {ok:true,data:{ok:true}};
    });check();if(!collected||!j.payload)fail();
    w.F99MaintenancePrint.assertTransportBound(j.payload);
   }
   await ready();check();j.uncertain=true;if(!persist())fail();
   const r=await lease.commit({p_entry_token:token,p_device_id:device,p_receipt:j.receipt,p_request_id:j.requestId,p_payload:j.payload},20000);check();
   if((r?.ok===false&&r.network===true&&r.httpStatus==null)&&w.F99SessionSecurity?.isDiscardedCommitReply?.(r)!==true){const recovered=await read();check();if(recovered)return recovered;fail();}
   return accept(r);
  }
  return Object.freeze({live,admit,finishCase,needsArtifact:()=>{check();return !!j&&!j.payload&&!j.response;},
   withOriginalRenderer:async fn=>{check();const permit=Object.freeze({});renderPermits.set(permit,live);capturing++;try{const value=await fn(permit);check();return value;}finally{renderPermits.delete(permit);capturing--;}},
   release:()=>{if(flight===run)flight=null;}});
 }
 const mayCapture=permit=>!!permit&&renderPermits.get(permit)?.()===true;
 async function artifactBlob(kind,result,permit=null){
  if(mayCapture(permit))return null;
  if(permit)fail();
  const a=accepted;if(!required()||!a||!a.lease.live()||jobs.get(a.j.scopeHash)!==a.j)fail();
  const live=()=>accepted===a&&a.lease.live()&&required()&&jobs.get(a.j.scopeHash)===a.j;
  if(!await a.lease.ready()||!live())fail();
  const r=await a.lease.commit({p_entry_token:a.token,p_device_id:a.device,p_receipt:a.j.receipt,p_request_id:a.j.requestId,p_payload:null},20000);
  if(!live()||!ok(r)||r.data.state!=='committed'||r.data.charged!==false||r.data.owner_smart!==true||r.data.meter?.ok!==true||r.data.meter.counted!==false||r.data.receipt!==a.j.receipt||r.data.request_id!==a.j.requestId||r.data.payload?.print?.kind!=='smart'||!w.F99NativeSpecialPrint?.matchesStored(kind,r.data.payload.print.result,result))fail();
  const bundle=await w.F99MaintenancePrint.validate(r.data.payload.print.artifact,a.j.artifact);if(!live()||!sameBundle(bundle,a.j.artifact))fail();
  const image=bundle.artifacts.find(x=>x.kind===kind);if(!image)fail();const binary=w.atob(image.base64),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  if(!live())fail();return new Blob([bytes],{type:'image/png'});
 }
 w.F99OwnerSmartReceipt=Object.freeze({begin,requiresReceipt:required,artifactBlob,mayCapture,capturing:()=>capturing>0});
})(window);
