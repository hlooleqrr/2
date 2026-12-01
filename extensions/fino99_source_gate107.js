/* R107 isolated SOURCE gate. No equations, receipt fields, meters, rights, identity or UI.
 * Native provenance stays in WeakMaps. Local traces are NOT server attestation.
 * Server independently reconstructs dependencies at the first committed transition.
 */
(function(root){'use strict';
 const enc=v=>String(v==null?'':v).replace(/%/g,'%25').replace(/:/g,'%3A').replace(/\|/g,'%7C');
 const fail=c=>{throw Object.assign(Error(c),{code:c})};
 const originals=new WeakMap(),bankOrigins=new WeakMap(),traces=new WeakMap(),synthetic=new WeakSet(),requests=new Map();
 const services=new Set(['transfer','combined:mortgage_quote','combined:mortgage_compare']);
 let current=null,observerInstalled=false;
 const clone=x=>JSON.parse(JSON.stringify(x));
 function markRate(row,source,bank,segment,index){originals.set(row,{setting_key:'fino99_finance_config',key:['personal',enc(bank),enc(segment),String(Math.max(0,Number(source.min||0))),source.max==null||source.max===''||!Number.isFinite(Number(source.max))?'':String(Number(source.max))].join('|'),locator:{bank_id:bank,segment,row_index:index},rate:Number(source.rate||0),source});return row;}
 function markBanks(banks){for(const b of banks||[])if(b&&typeof b==='object')bankOrigins.set(b,{setting_key:'f99m_mortgage',key:'mortgage:f99m:base:'+enc(b.key),locator:{bank:b.key,field:'baseRate'},rate:Number(b.baseRate),source:b});return banks;}
 function mortgage(bank,cfg,plan,slot,rate){const source=(((bank.rate_meta||bank.rates_meta||{})[plan]||{})[slot])||bank;return {setting_key:'f99re_config',key:'mortgage:re42:bank:'+enc(bank.id)+':'+enc(plan)+':'+enc(slot),locator:{bank:bank.id,plan,support:slot},rate:Number(rate),source};}
 function transfer(bank,cfg,field,rate){const source=((cfg.transfer||{}).banks||{})[bank.id]||{};return {setting_key:'f99re_config',key:field==='rate'?'mortgage:re42:transfer:'+enc(bank.id):'personal:re42:transfer:'+enc(bank.id)+':'+field,locator:{transfer_bank:bank.id,field},rate:Number(rate),source};}
 function check(d,portion){if(!current)return true;if(!d||!Number.isFinite(d.rate))return fail('SOURCE_GATE_ORIGIN_REQUIRED');const row={...d,portion};current.seen.set(d.key,row);const decision=current.decisions.get(d.key);const allowed=current.phase==='probe'||!!decision&&['active','review'].includes(decision.status)&&Number(decision.rate)===d.rate;current.attempts.push({key:d.key,portion,allowed});if(allowed)current.used.set(portion,row);return allowed;}
 function allowMortgage(bank,cfg,plan,slot,rate){return synthetic.has(bank)||check(mortgage(bank,cfg,plan,slot,rate),'mortgage');}
 function allowTransfer(bank,cfg,field,rate,portion){if(current?.skipPersonal&&field!=='rate')return true;return check(transfer(bank,cfg,field,rate),portion||field);}
 function personalKind(kind,enabled){if(current){current.personalKind=kind;current.skipPersonal=kind==='new'&&!enabled;}}
 // Exact original findRate first-match boundary, never another sector/table or value matching.
 function personalFallback(bank,inp,table,value){if(!current||current.skipPersonal)return value;const salary=Number(inp.net)||0;const index=table.findIndex(r=>salary>=r.min&&salary<=r.max);if(index<0||!(Number(value)>0))return NaN;const d=originals.get(table[index]);if(!d){current.unavailable.push({bank,reason:'UNATTESTED_SEEDED_RATES'});return NaN;}return check(d,current.personalKind==='new'?'personal_new_base':'personal_buyout')?value:NaN;}
 function beginBank(){if(current){current.used=new Map();current.attempts=[];current.unavailable=[];current.skipPersonal=false;}}
 function endBank(result){if(!current)return result;if(result&&(result.eligible===true||(!result.error&&result.finance>0))){const tr=result.transfer;const deps=[...current.used.values()].filter(d=>!tr||!d.portion.startsWith('personal')||(d.portion==='personal_buyout'?!!tr.personalBuy:!!tr.personalNew)).map(({source,...d})=>({...d,...(tr?.personalNew?.source==='assumed'&&d.portion==='personal_new_base'?{derived:{kind:'native_personal_new_add',effective_rate:tr.personalNew.rate}}:{})}));current.completed.push({bank:result.id||result.key,dependencies:deps,attempts:clone(current.attempts),unavailable:clone(current.unavailable)});}return result;}
 function allowLegacy(bank){if(!current)return true;const origin=bankOrigins.get(bank);if(!origin)return fail('SOURCE_GATE_LEGACY_ORIGIN_REQUIRED');return check(origin,'legacy_base');}
 function scope(compute,phase,decisions){if(current)return fail('SOURCE_GATE_REENTRANT');const c={phase,decisions,seen:new Map(),used:new Map(),attempts:[],unavailable:[],completed:[]};current=c;try{const result=compute();traces.set(result,c);return {result,context:c};}finally{current=null;}}
 function nativeTrace(compute){return scope(compute,'probe',new Map());}
 function descriptorRows(context){return [...context.seen.values()].map(({source,...d})=>({...d,expiry:root.F99ReviewMortgage107?.expiry?.(source)||'',effective:root.F99ReviewMortgage107?.start?.(source)||''}));}
 function entry(){const e=root.finoCentralRestoreEntry?.();if(!e?.entryToken)return fail('SOURCE_GATE_SESSION_REQUIRED');return {p_entry_token:e.entryToken,p_device_id:e.deviceId||root.finoCentralDeviceId?.()||''};}
 async function remote(fn,args){const r=await root.finoRpc(fn,args,15000);if(r?.ok!==true||r.data?.ok!==true)return fail(r?.data?.reason||'SOURCE_GATE_UPSTREAM_FAILED');return r.data;}
 async function readSources(service){if(!services.has(service))return fail('SOURCE_GATE_SERVICE_REQUIRED');const auth=entry();for(let restart=0;restart<3;restart++){let offset=0,revision=null,server_time=null,changed=false;const items=[],keys=new Set();for(;;){const page=await remote('f99r107_gate_sources',{...auth,p_service:service,p_offset:offset,p_limit:100});if(!Array.isArray(page.items)||page.revision==null||!Number.isFinite(Date.parse(page.server_time))||!Number.isSafeInteger(page.total)||page.total<0)return fail('SOURCE_GATE_PAGE_INVALID');if(offset===0){revision=page.revision;server_time=page.server_time;}else if(page.revision!==revision){changed=true;break;}for(const row of page.items){if(!row||typeof row.key!=='string'||keys.has(row.key))return fail('SOURCE_GATE_PAGE_INVALID');keys.add(row.key);items.push(row);}if(page.next_offset==null){if(items.length!==page.total)return fail('SOURCE_GATE_PAGE_INCOMPLETE');break;}if(!Number.isSafeInteger(page.next_offset)||page.next_offset<=offset)return fail('SOURCE_GATE_PAGE_INVALID');offset=page.next_offset;}if(changed)continue;const nowAuth=entry();if(nowAuth.p_entry_token!==auth.p_entry_token||nowAuth.p_device_id!==auth.p_device_id)return fail('SOURCE_GATE_SESSION_CHANGED');return {items,revision,server_time,auth};}return fail('SOURCE_GATE_CURSOR_CHANGED');}
 async function prepare(compute,service){const snapshot=await readSources(service);const pass=scope(compute,'gate',new Map(snapshot.items.map(r=>[r.key,r])));return {result:pass.result,context:pass.context,snapshot,service};}
 function armRequest(handle,id){if(!handle||!services.has(handle.service)||!id)return fail('SOURCE_GATE_REQUEST_REQUIRED');requests.set(id,{handle,attempted:false});}
 async function preflight(args,service){return remote('f99r107_gate_preflight',{p_entry_token:args.p_entry_token,p_device_id:args.p_device_id,p_service:service,p_payload:args.p_payload});}
 // Installed BEFORE both original wrappers capture finoRpc; native arguments/response pass through verbatim.
 // NULL lookups and replay attempts get no new gate. First failed source preflight submits NO native commit.
 function installObserver(){if(observerInstalled)return;if(typeof root.finoRpc!=='function')return fail('SOURCE_GATE_RPC_REQUIRED');observerInstalled=true;const raw=root.finoRpc;root.finoRpc=async function(fn,args,...rest){const req=requests.get(args?.p_request_id);
   if(fn==='f99calc_commit'&&args?.p_payload!=null&&req&&!req.attempted){const service=req.handle.service;await preflight(args,service);req.attempted=true;}
   if(['f99r54_client_meter','f99v21_client_use_and_meter'].includes(fn)&&req)return fail('SOURCE_GATE_NATIVE_COMMIT_REQUIRED');
   return raw.call(this,fn,args,...rest);
  };}
 function trace(result){const t=traces.get(result);return t?{dependencies:t.completed,seen:descriptorRows(t)}:null;}
 root.F99SourceGate107=Object.freeze({version:'R107-isolated',markRate,markBanks,markSynthetic:b=>synthetic.add(b),allowMortgage,allowTransfer,personalKind,personalFallback,allowLegacy,beginBank,endBank,nativeTrace,prepare,readSources,armRequest,installObserver,trace,descriptorRows,
  // Synthetic fixture only, not an entitlement or server authorization surface.
  evaluateForFixture(compute,items){return scope(compute,'gate',new Map(items.map(r=>[r.key,r])));}});
 if(typeof module==='object'&&module.exports)module.exports=root.F99SourceGate107;
})(typeof window!=='undefined'?window:globalThis);
