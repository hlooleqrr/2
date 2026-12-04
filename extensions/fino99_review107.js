/* FINO99 R107: shared rate lifecycle boundary. No credentials persisted; owner-only authoritative catalog/version, no meter calls. */
(function(w){'use strict';
 const CAL=w.F99ReviewCalendar107;if(!CAL||w.F99Review107)return;
 const groups=new Map(),providers=new Map(),handles=new WeakMap(), monotonic=()=>w.performance.now();
 let activeAudience=null,pendingAudience=null,rules=new Map(), reading=null,clock=NaN,startTick=0,epoch=0,ownerRevision=null;
 const fail=code=>Object.assign(new Error(code),{code});
 const id=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
 const clone=o=>JSON.parse(JSON.stringify(o));
 async function remote(fn,args){
  let r;try{r=await w.finoRpc(fn,args,15000);}catch(e){throw fail(String(e?.code||e?.message||'REVIEW_UPSTREAM_NETWORK'));}
  if(!r||r.ok!==true||r.data?.ok!==true)throw fail(String(r?.data?.reason||r?.data?.message||r?.reason||r?.error?.code||'REVIEW_UPSTREAM_NETWORK'));return r.data;
 }
 function invalidate(){let a;try{a=audience();}catch(_){return;}if(a.kind!=='owner')return;epoch++;clock=NaN;reading=null;ownerRevision=null;}
 function changed(keys,origin='owner'){if(typeof w.dispatchEvent!=='function'||typeof w.CustomEvent!=='function')return;
  w.dispatchEvent(new w.CustomEvent('f99r107:rates-changed',{detail:{origin,keys:Array.isArray(keys)?keys.filter(x=>typeof x==='string'&&x.length<2048):[]}}));}
 function revision(){try{return audience().kind==='owner'&&activeAudience===audience().key?ownerRevision:null;}catch(_){return null;}}

 function audience(){const rt=w.F99S12Runtime, owner=rt?.owner?.()===true;
  if(owner){const token=rt.ownerToken();if(!id(token))throw fail('OWNER_REQUIRED');return {key:'o:'+token,kind:'owner',token};}
  const a=client();if(a)return {key:'c:'+a.token+':'+a.device,kind:'client',...a};
  if(rt?.entry?.()?.entryToken)throw fail('CLIENT_SESSION_UNVERIFIED');return {key:'public',kind:'public'};}
 function prepare(){
  let scope;try{scope=audience();}catch(e){clock=NaN;return Promise.reject(e);}
  if(reading&&pendingAudience===scope.key)return reading;
  if(scope.key!==activeAudience){rules=new Map();clock=NaN;activeAudience=null;}
  pendingAudience=scope.key;const currentEpoch=++epoch;
  const work=async()=>{const map=new Map();let offset=0,time,tick,version;
   for(;;){const page={p_offset:offset,p_limit:100};const data=scope.kind==='client'?await remote('f99r107_policy',{p_entry_token:scope.token,p_device_id:scope.device,...page}):scope.kind==='owner'?await remote('f99r107_owner_online',{p_admin_token:scope.token,p_action:'catalog',p_data:{offset,limit:100}}):await remote('f99r107_public',page);
    if(!Array.isArray(data.items)||!Number.isFinite(Date.parse(data.server_time)))throw fail('REVIEW_POLICY_UNAVAILABLE');
    if(scope.kind==='owner'&&(data.revision==null||!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(data.server_time)||!Number.isSafeInteger(data.total)||data.total<0))throw fail('REVIEW_OWNER_CATALOG_INVALID');
    if(offset===0){time=Date.parse(data.server_time);tick=monotonic();version=data.revision;}
    if(version!=null&&version!==data.revision)throw fail('REVIEW_POLICY_CHANGED');
    for(const row of data.items){if(!row||typeof row.key!=='string'||map.has(row.key))throw fail('REVIEW_POLICY_CHANGED');map.set(row.key,Object.freeze({...row}));}
    if(data.next_offset==null){if(scope.kind==='owner'&&map.size!==data.total)throw fail('REVIEW_OWNER_CATALOG_INCOMPLETE');break;}const n=Number(data.next_offset);if(!Number.isSafeInteger(n)||n<=offset)throw fail('REVIEW_PAGE_INVALID');offset=n;
   }
   if(currentEpoch!==epoch||audience().key!==scope.key)throw fail('REVIEW_POLICY_CHANGED');rules=map;activeAudience=scope.key;clock=time;startTick=tick;if(scope.kind==='owner')ownerRevision=version;return true;
  };
  const job=work().catch(e=>{if(currentEpoch===epoch)clock=NaN;throw e;});reading=job;
  job.then(()=>{if(reading===job)reading=null;},()=>{if(reading===job)reading=null;});return job;
 }
 function evaluate(item){
  const r=rules.get(item?.key),now=clock+(monotonic()-startTick),closed=why=>Object.freeze({key:item?.key,state:'stopped',notice:'',why});
  // Only apply a server decision to its own confirmed source revision. A missing row is not an undated bank.
  let sameAudience=false;try{sameAudience=activeAudience===audience().key;}catch(_){}if(!sameAudience||!r||!Number.isFinite(now)||item.rate==null||r.rate==null||Number(item.rate)!==Number(r.rate)||CAL.dateValue(item.expiry)!==CAL.dateValue(r.expiry))return closed('source_unverified');
  const begin=Date.parse(r.review_start),end=Date.parse(r.grace_until);
  if(!Number.isFinite(begin)||!Number.isFinite(end)||!['active','review','stopped'].includes(r.status))return closed('policy_invalid');
  const state=r.stopped||r.status==='stopped'||(now>=begin&&(r.periodEnabled===false||Date.parse(r.periodClosedCycle)===begin))?'stopped':now<begin?'active':now<end?'review':'stopped';
  let ticket=r.receipt;
  if(state==='review'&&r.status==='active'){
   const next=r.review_receipt,b=next?.body;
   if(!next?.signature||b?.status!=='review'||b.key!==r.key||b.bank!==r.bank||b.revision!==r.revision||Number(b.rate)!==Number(r.rate)||CAL.dateValue(b.expiry)!==CAL.dateValue(r.expiry)||Date.parse(b.prepared_at)!==begin||Date.parse(b.grace_until)!==end)return closed('policy_boundary_refresh');
   ticket=next;
  }
  const expiry=r.effectiveExpiry||r.expiry||null;
  const oldDated=expiry&&CAL.validDay(expiry)&&CAL.start(expiry)+86400000<=begin&&(!r.confirmed||r.expiryOverride||Date.parse(r.confirmedAt)<CAL.start(expiry)+86400000);
  const dated='noticeExpiry' in r?!!r.noticeExpiry:oldDated;const notice=state!=='review'?'':dated?'⚠️ تم الاحتساب مبدئيًا وإرشاديًا وفق النسبة المنتهية بتاريخ '+(r.noticeExpiry||expiry)+'، لحين التحقق من استمرارها أو تحديثها.':'⚠️ تم الاحتساب مبدئيًا وإرشاديًا وفق آخر نسبة معلنة، لحين التحقق من استمرارها أو تحديثها.';
  return Object.freeze({...r,receipt:ticket,state,notice,reviewStart:CAL.dateKey(begin),until:CAL.dateKey(end-1),sourceBank:r.bank});
 }
 function register(items,group){if(!Array.isArray(items))throw fail('REVIEW_BAD_CATALOG');let scope;try{scope=audience().key;}catch(_){return;}const name=group||'default',previous=groups.get(name),m=group||previous?.scope!==scope?new Map():new Map(previous.items);
  for(const x of items){if(!x||typeof x.key!=='string'||!x.key)continue;m.set(x.key,Object.freeze({...x}));}groups.set(name,{scope,items:m});}
 function provider(name,loader){if(typeof loader!=='function'||!name)throw fail('REVIEW_BAD_PROVIDER');providers.set(name,loader);}
 async function refreshCatalog(){if(audience().kind==='owner'){invalidate();await prepare();return catalog();}await Promise.all(Array.from(providers,async([k,f])=>{const items=await f();if(Array.isArray(items))register(items,k);}));return catalog();}
 function catalog(){let a;try{a=audience();}catch(_){return [];}
  // The owner catalog is SQL-complete even when client providers are absent/broken.
  if(a.kind==='owner')return activeAudience===a.key&&Number.isFinite(clock)?Array.from(rules.values(),r=>({...r,bankId:r.bank,bank:r.bank_name||r.bank,packageKey:r.packageName||r.product})):[];
  const merged=new Map();for(const g of groups.values())if(g.scope===a.key)for(const [k,i] of g.items)merged.set(k,i);return Array.from(merged.values());}
 function client(){const rt=w.F99S12Runtime;const e=rt?.entry?.();if(!e||rt?.owner?.())return null;const token=e.entryToken||e.entry_token, device=e.deviceId||rt.device?.();const sec=w.F99SessionSecurity;if(sec?.entryContext){const a=sec.entryContext();if(!a||a.entryToken!==token||a.deviceId!==device)return null;}return id(token)&&device?{token,device}:null;}
 function same(actor){const now=client();return !!actor&&now?.token===actor.token&&now?.device===actor.device;}
 async function owner(action,payload={}){const rt=w.F99S12Runtime,token=rt?.ownerToken?.();if(!rt?.owner?.()||!id(token))throw fail('OWNER_REQUIRED');
  const data={...payload};
  if(action==='set'){
   const row=catalog().find(i=>i.key===data.key);if(!row)throw fail('EXACT_SOURCE_REQUIRED');
   if(!row.source||row.source.revision==null||typeof row.source.hash!=='string')throw fail('REVIEW_SOURCE_IDENTITY_REQUIRED');
   if(data.expected_revision===undefined)data.expected_revision=row.source.revision;
   if(data.expected_hash===undefined)data.expected_hash=row.source.hash;
   // The approved metadata operations stay separate from actual source numeric writes.
   if(['confirm','update'].includes(data.op)){if(data.rate===undefined)data.rate=row.rate;}
   else if(data.op!=='write'){delete data.rate;delete data.expiry;}
  }
  const online=['catalog','version','set','directory','preview','apply'].includes(action);
  const out=await remote(online?'f99r107_owner_online':'f99r107_owner',online?{p_admin_token:token,p_action:action,p_data:data}:{p_token:token,p_action:action,p_data:data});
  if(!rt.owner()||rt.ownerToken()!==token)throw fail('OWNER_SESSION_CHANGED');
  if(action==='version'){
   if(out.revision==null||!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(out.server_time)||!Number.isFinite(Date.parse(out.server_time)))throw fail('REVIEW_OWNER_VERSION_INVALID');
   if(out.revision===ownerRevision&&activeAudience===audience().key){clock=Date.parse(out.server_time);startTick=monotonic();}
  }
  if(action==='set'){invalidate();changed([data.key]);}
  if(action==='apply'){invalidate();changed([]);}
  if(action==='list'||action==='alerts'||action==='history'){const rows=out.items||out.rows;if(!Array.isArray(rows))throw fail('REVIEW_LIST_INVALID');return {...out,items:rows,rows,more:out.more===true||out.next_offset!=null};}return out;
 }
 function group(action,data={}){
  if(!['directory','preview','apply'].includes(action))return Promise.reject(fail('REVIEW_GROUP_ACTION_INVALID'));
  return owner(action,data);
 }
 if(typeof w.addEventListener==='function')w.addEventListener('f99r107:rates-changed',invalidate);
 if(typeof w.addEventListener==='function')w.addEventListener('f99m-config-confirmed',()=>{let a;try{a=audience();}catch(_){return;}if(a.kind==='owner'){invalidate();changed([],'native');}});
 function clientCall(h,action,data){if(!same(h.actor))return Promise.reject(fail('CLIENT_SESSION_CHANGED'));
  return remote('f99r107_client',{p_entry_token:h.actor.token,p_device_id:h.actor.device,p_action:action,p_request_id:h.rid,p_service:h.service,p_data:data}).then(r=>{if(!same(h.actor))throw fail('CLIENT_SESSION_CHANGED');return r;});}
 // Archive only explicitly named numeric financing outputs; nested stages/fees are frozen too.
 function numbers(x,depth=0){if(depth>6||x==null)return undefined;if(typeof x==='number')return Number.isFinite(x)?x:undefined;if(typeof x==='boolean')return x;
  if(Array.isArray(x))return x.map(v=>numbers(v,depth+1)).filter(v=>v!==undefined);
  if(typeof x!=='object')return undefined;const out={};for(const [k,v] of Object.entries(x)){if(!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(k)||/(token|secret|password|phone|name|identity|customer|client|device|timestamp|opened|recorded|created|code|(^|_)id$)/i.test(k))continue;const z=numbers(v,depth+1);if(z!==undefined)out[k]=z;}return out;}
 function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
 function safePayload(p){
  if(!p||!Array.isArray(p.recommendations)||!p.recommendations.length||!p.input_data||typeof p.input_data!=='object')throw fail('REVIEW_PAYLOAD_REQUIRED');
  const keys=new Set();
  p.recommendations.forEach((r,i)=>{
   const b=r?.receipt?.body;
   if(!r||r.rank!==i+1||typeof r.key!=='string'||!r.key||keys.has(r.key)||typeof r.bank!=='string'||!r.bank||!Number.isFinite(r.rate)||!r.values||typeof r.values!=='object'||!r.receipt?.signature||!b||!['active','review'].includes(b.status)||b.key!==r.key||String(b.bank)!==r.bank||Number(b.rate)!==r.rate)throw fail('REVIEW_POLICY_RECEIPT_REQUIRED');
   keys.add(r.key);
  });
  return freeze(clone({input_data:p.input_data,recommendations:p.recommendations}));
 }
 function makePayload(p){if(!Array.isArray(p?.results))throw fail('INVALID_RESULTS');
  const recommendations=p.results.map((row,i)=>{const item=row.review||row.policy||evaluate(row),vals={};
   if(!['active','review'].includes(item?.state))throw fail('REVIEW_STOPPED_RESULT');
   for(const [k,v] of Object.entries({...row,...row.values})){if(['rate','rank','review','policy','values'].includes(k))continue;if(typeof v!=='number'&&!['stages','fees','installments','pays','preStages','postStages','phases','paymentPhases'].includes(k))continue;const z=numbers({[k]:v});if(z)Object.assign(vals,z);}
   return {key:row.key||item.key,bank:String(item.sourceBank||row.bankId||row.bank||''),rank:i+1,rate:Number(row.rate),receipt:item.receipt,values:vals};});
  return safePayload({recommendations,input_data:numbers(p.input_data||{})||{}});
 }
 function setRanks(h){h.ranks=new Set(h.payload.recommendations.filter(r=>r.receipt.body.status==='review').map(r=>r.rank));}
 function stage(p){
  if(!Array.isArray(p?.results))throw fail('INVALID_RESULTS');if(!p.results.length)return null;
  const actor=client();if(!actor)throw fail('CLIENT_SESSION_UNVERIFIED');
  const service=String(p.service||'');if(!['buyout','mortgage_quote'].includes(service))throw fail('REVIEW_SERVICE_INVALID');
  const h={actor,rid:null,service,payload:makePayload(p),opened:new Map(),confirmed:null,committed:false,writing:null};setRanks(h);
  let resolve;const ready=new Promise(a=>{resolve=a;});ready.catch(()=>{});h.resolve=resolve;
  const handle=Object.freeze({ready,retry:()=>lookup(h)});handles.set(handle,h);return handle;
 }
 function payload(handle){const h=handles.get(handle);if(!h)throw fail('REVIEW_HANDLE_REQUIRED');return h.payload;}
 function lookup(h){
  if(h.original){const original=handles.get(h.original);if(!original)return Promise.reject(fail('REVIEW_ORIGINAL_REQUIRED'));return lookup(original);}
  if(!same(h.actor))return Promise.reject(fail('CLIENT_SESSION_CHANGED'));
  if(!h.committed||!id(h.rid)||!h.receipt)return Promise.reject(fail('COMMIT_ACK_REQUIRED'));
  if(h.confirmed)return Promise.resolve(h.confirmed);if(h.writing)return h.writing;
  // Original snapshots are read only. Only changed free adjustments use save.
  const read=h.adjustment?clientCall(h,'save',h.payload):remote('f99r107_integrated_lookup',{p_entry_token:h.actor.token,p_device_id:h.actor.device,p_request_id:h.rid});
  const job=read.then(res=>{
   if(!same(h.actor))throw fail('CLIENT_SESSION_CHANGED');
   if(h.adjustment){if(!id(res?.snapshot_id))throw fail('REVIEW_SNAPSHOT_ACK_REQUIRED');}
   else{
    if(res?.state!=='committed'||res.request_id!==h.rid||res.receipt!==h.receipt||typeof res.recorded!=='boolean')throw fail('REVIEW_SNAPSHOT_ACK_REQUIRED');
    if(res.recorded===true&&!id(res.snapshot_id))throw fail('REVIEW_SNAPSHOT_ACK_REQUIRED');
    if(res.recorded===false&&(res.snapshot_id!==null||h.ranks.size))throw fail('REVIEW_SNAPSHOT_ACK_REQUIRED');
   }
   h.confirmed=freeze(clone(res));h.resolve?.(h.confirmed);return h.confirmed;
  });h.writing=job;job.then(()=>{h.writing=null;},()=>{h.writing=null;});return job;
 }
 async function bind(handle,data){
  const h=handles.get(handle);if(!h||h.original)throw fail('REVIEW_HANDLE_REQUIRED');
  if(!same(h.actor))throw fail('CLIENT_SESSION_CHANGED');
  if(data?.ok!==true||data.state!=='committed'||!id(data.request_id)||!data.receipt)throw fail('COMMIT_ACK_REQUIRED');
  if(h.committed&&(h.rid!==data.request_id||h.receipt!==data.receipt))throw fail('REVIEW_COMMIT_CHANGED');
  const stored=safePayload(data.payload?.review107);
  if(h.committed&&JSON.stringify(stored)!==JSON.stringify(h.payload))throw fail('REVIEW_COMMIT_CHANGED');
  h.payload=stored;h.rid=data.request_id;h.receipt=data.receipt;h.committed=true;setRanks(h);
  return lookup(h);
 }
 function record(p,options={}){
  if(!options.original)return stage(p);
  if(!Array.isArray(p?.results))throw fail('INVALID_RESULTS');
  // An unaffected free edit needs no review snapshot and must not be blocked by R107.
  if(!p.results.some(r=>(r.review||r.policy||evaluate(r))?.state==='review'))return null;
  const original=handles.get(options.original);if(!original||!original.committed||!same(original.actor))throw fail('REVIEW_ORIGINAL_REQUIRED');
  if(String(p.service||'')!==original.service)throw fail('REVIEW_FREE_BASIS_CHANGED');
  const adjusted=makePayload(p);
  const canonical=x=>JSON.stringify((function ordered(v){return Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v;})(x));
  if(canonical(adjusted)===canonical(original.payload))return options.original;
  // R107 save fingerprints immutable recommendations under the SAME genuine usage.
  // Changed ranks/values/source receipts get their own snapshot, never overwrite or debit.
  const h={actor:original.actor,rid:original.rid,service:original.service,receipt:original.receipt,committed:true,adjustment:true,payload:adjusted,opened:new Map(),confirmed:null,writing:null};setRanks(h);
  const ready=lookup(h);ready.catch(()=>{});const handle=Object.freeze({ready,retry:()=>lookup(h)});handles.set(handle,h);return handle;
 }
 function open(handle,rank){const h=handles.get(handle);if(!h||!Number.isInteger(rank)||!h.ranks.has(rank))return Promise.resolve(null);
  if(!same(h.actor))return Promise.reject(fail('CLIENT_SESSION_CHANGED'));
  if(h.original)return open(h.original,h.rankMap.get(rank));
  if(!h.committed||!h.confirmed||!id(h.confirmed.snapshot_id))return Promise.reject(fail('COMMIT_ACK_REQUIRED'));
  if(h.opened.has(rank))return h.opened.get(rank);
  const p=clientCall(h,'open',{snapshot_id:h.confirmed.snapshot_id,rank});h.opened.set(rank,p);p.catch(()=>h.opened.delete(rank));return p;
 }
 function now(){try{if(Number.isFinite(clock)&&activeAudience===audience().key)return clock+(monotonic()-startTick);}catch(_){}return NaN;}
 w.F99Review107=Object.freeze({version:'R107-owner-group-review',now,revision,invalidate,prepare,evaluate,register,provider,refreshCatalog,catalog,owner,group,stage,payload,bind,record,open});
})(window);
