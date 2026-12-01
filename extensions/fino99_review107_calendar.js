/* FINO99 R107. Pure Gregorian, Saudi civil time. No bank rates, fees or eligibility math here. */
(function(root){'use strict';
 const DAY=86400000, OFFSET=10800000, BOOT='2026-12-01', BOOT_END='2026-12-11';
 const dateKey=ms=>new Date(ms+OFFSET).toISOString().slice(0,10);
 function validDay(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const v=Date.parse(s+'T00:00:00Z');return Number.isFinite(v)&&new Date(v).toISOString().slice(0,10)===s;}
 const start=s=>validDay(s)?Date.parse(s+'T00:00:00Z')-OFFSET:NaN;
 const nextMonth=s=>{const d=new Date(start(s)+OFFSET);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)-OFFSET;};
 const dateValue=v=>{if(v==null||v==='')return '';if(validDay(v))return v;if(typeof v==='string'&&/^\d{4}-\d\d-\d\dT/.test(v)&&/(Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v)))return dateKey(Date.parse(v));return null;};
 const dayPart=v=>{if(v==null||v==='')return '';return dateValue(v);};
 function state(item,policy,now){
   const key=item?.key, expiry=dayPart(item?.expiry), p=policy||{}, rate=item?.rate;
   let until=null, reviewStart=null, days=Number.isInteger(p.days)&&p.days>=0?p.days:10;
   const ret=(state,notice='',why='')=>({key,state,notice,why,expiry,days,until,reviewStart,confirmedAt:p.confirmedAt||null,stopped:p.stopped===true});
   if(!key||!Number.isFinite(now)||expiry===null||rate==null||rate===''||!Number.isFinite(Number(rate)))return ret('stopped','','invalid');
   if(p.stopped===true)return ret('stopped','','owner_stop');
   const confirmed=Date.parse(p.confirmedAt||'');
   const matches=Number.isFinite(confirmed)&&confirmed<=now && p.confirmedRate!=null && Number(p.confirmedRate)===Number(rate)&&dayPart(p.confirmedExpiry)===expiry;
   // Never treat a mere extension, import timestamp, page visit or start of a new month as confirmation.
   const effective=matches&&p.hasNewExpiry===true?dayPart(p.newExpiry):expiry;
   if(effective===null)return ret('stopped','','invalid_expiry');
   const cutoff=effective?start(effective)+DAY:NaN;
   let begin;let dated=!!effective;
   if(dated && (!matches||cutoff>confirmed||p.hasNewExpiry===true)){begin=cutoff;}
   else if(matches){begin=nextMonth(dateKey(confirmed));dated=false;}
   else {const first=dayPart(item.knownSince);begin=first&&start(first)>=start(BOOT)?nextMonth(first):start(BOOT);}
   reviewStart=dateKey(begin);
   let end=begin+days*DAY;
   if(begin<=start(BOOT)&&!matches){begin=start(BOOT);reviewStart=BOOT;end=p.days==null?start(BOOT_END):begin+days*DAY;}
   const scoped=(p.cycle==null||p.cycle===reviewStart); const manual=dayPart(p.until);
   if(manual&&scoped)end=start(manual)+DAY;
   until=dateKey(end-1);
   if(now<begin)return ret('active');
   if(now>=end)return ret('stopped','','grace_elapsed');
   return ret('review',dated?'⚠️ تم الاحتساب مبدئيًا وإرشاديًا وفق النسبة المنتهية بتاريخ '+effective+'، لحين التحقق من استمرارها أو تحديثها.':'⚠️ تم الاحتساب مبدئيًا وإرشاديًا وفق آخر نسبة معلنة، لحين التحقق من استمرارها أو تحديثها.');
 }
 const api=Object.freeze({evaluate:state,dateKey,validDay,start,dateValue});if(typeof module==='object'&&module.exports)module.exports=api;else root.F99ReviewCalendar107=api;
})(typeof window==='object'?window:globalThis);
