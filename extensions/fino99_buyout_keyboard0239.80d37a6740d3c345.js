/* FINO99 keyboard 0239: exact paid buyout scope, native editable focus only.
 * Bounded viewport settling; never changes finance, focus(), global scroll or prototypes. */
(function(w,d){'use strict';
 if(w.F99BuyoutKeyboard)return;
 const SELECT='input:not([type]),input[type="text"],input[type="number"],input[type="tel"],input[type="email"],input[type="url"],input[type="search"],input[type="password"],textarea,[contenteditable="true"],[contenteditable="plaintext-only"]';
 let page,chat,composer,target=null,lease=null,raf=0,timer=0,compact=false,manual=false,base=0,width=0,lastHeight=0,lastLayout=0,serial=0,last='idle',entry='';
 const now=()=>w.performance.now();
 const active=()=>!!w.F99BuyoutScroll?.active();
 const identity=()=>{try{return String(w.finoCentralRestoreEntry?.()?.entryToken||'');}catch(_){return '';}};
 function visible(n){return !!(n?.isConnected&&n.getClientRects().length&&!n.closest('[hidden],[inert],.portal-hidden')&&w.getComputedStyle(n).visibility!=='hidden');}
 function editable(n){return !!(n?.matches?.(SELECT)&&!n.disabled&&!n.readOnly&&visible(n)&&(chat.contains(n)||composer?.contains(n))&&!n.closest('[role="dialog"],[aria-modal="true"]'));}
 function stop(reason){if(raf)w.cancelAnimationFrame(raf);if(timer)w.clearTimeout(timer);raf=timer=0;lease=null;last=reason;}
 function mark(yes){if(compact===yes)return;compact=yes;page.toggleAttribute('data-f99-buyout-keyboard',yes);}
 function metrics(){const v=w.visualViewport;return {height:v?.height||w.innerHeight,top:v?.offsetTop||0,width:v?.width||w.innerWidth,scale:v?.scale||1};}
 function chooseQuestion(n){
  if(chat.contains(n)){
   let row=n;while(row.parentElement&&row.parentElement!==chat)row=row.parentElement;
   // A long inline form must retain the active field's own label, not an unrelated result title.
   const form=n.closest('form')||row;
   const heading=form.querySelector('[data-f99-question],.f99-smart-question,legend,h1,h2,h3,h4,p');
   return visible(heading)?heading:row;
  }
  const rows=chat.querySelectorAll('.portal-row.assistant,.portal-note,.f49-message,.f38-full,.f25-menu,.f49-completion-request');
  for(let i=rows.length-1;i>=0;i--){const r=rows[i];if(!visible(r))continue;
   const q=r.querySelector('.f99-smart-question,[data-f99-question]');return visible(q)?q:r;
  }return null;
 }
 function begin(reason){
  if(!active()||!editable(target)||manual)return;
  stop(reason);w.F99BuyoutScroll?.cancel();
  const t=now();lease={id:++serial,target,question:chooseQuestion(target),entry:identity(),created:t,changed:t,signature:'',writes:0};
  last=reason;queue();
 }
 function queue(){if(lease&&!raf)raf=w.requestAnimationFrame(tick);}
 function tick(){
  raf=0;const p=lease;if(!p)return;
  if(!active()||p.entry!==identity()||target!==p.target||d.activeElement!==target||!editable(target)){stop('stale-focus');return;}
  const v=metrics();if(!compact||v.scale!==1){stop('no-keyboard');return;}
  const c=chat.getBoundingClientRect(),f=target.getBoundingClientRect(),q=visible(p.question)?p.question.getBoundingClientRect():null;
  const top=Math.max(c.top+chat.clientTop,v.top)+8,bottom=Math.min(c.bottom,v.top+v.height)-8;
  const signature=[c.height,top,bottom,f.height,f.top+chat.scrollTop,q?.top+chat.scrollTop].map(x=>Math.round(x||0)).join('|');
  const t=now();if(signature!==p.signature){p.signature=signature;p.changed=t;}
  if(t-p.created>1500){stop('settled-deadline');return;}
  // Wait for native keyboard/header/accessory layout, not for a newly inserted message.
  if(t-p.changed<90){queue();return;}
  let delta=0;
  if(chat.contains(target)){
   // Preserve heading + field together when possible; for a tall form prefer the field and its label.
   let wantedTop=q?.top??f.top;
   if(f.bottom-wantedTop>bottom-top){
    const label=target.closest('label')||(target.id&&Array.from(chat.querySelectorAll('label')).find(n=>n.htmlFor===target.id));
    wantedTop=visible(label)?label.getBoundingClientRect().top:f.top-24;
   }
   if(wantedTop<top)delta=wantedTop-top;
   else if(f.bottom>bottom)delta=Math.min(wantedTop-top,f.bottom-bottom);
  }else if(q){
   // The composer is a flex sibling: only move the current question if it is clipped.
   if(q.top<top)delta=q.top-top;
   else if(q.bottom>bottom)delta=Math.min(q.top-top,q.bottom-bottom);
  }
  if(Math.abs(delta)>1){
   const before=chat.scrollTop;chat.scrollTop=Math.max(0,Math.min(chat.scrollHeight-chat.clientHeight,before+delta));
   if(Math.abs(chat.scrollTop-before)>1)p.writes++;
  }
  last='keyboard-visible';
  // Keep a finite quiet window for iOS' delayed focus pan / accessory bar, then release ownership.
  if(t-p.created<650){queue();return;}
  stop('complete');
 }
 function sync(){
  const v=metrics();
  if(!active()){
   stop('out-of-scope');mark(false);target=null;manual=false;base=0;width=0;entry='';lastHeight=v.height;return;
  }
  const id=identity();if(entry&&entry!==id){stop('entry-changed');mark(false);target=null;manual=true;base=0;}entry=id;
  const layoutHeight=d.documentElement.clientHeight||w.innerHeight;
  const rotated=width&&Math.abs(v.width-width)>32;
  const relayout=lastLayout&&Math.abs(layoutHeight-lastLayout)>60&&Math.abs(v.height-layoutHeight)<3;
  if(!width||rotated||relayout){
   // A width/orientation change is not itself a keyboard. The layout viewport is
   // the closed-height reference when WebKit keeps it behind the native keyboard.
   base=Math.max(v.height,layoutHeight);width=v.width;
  }
  const valid=editable(d.activeElement);if(valid)target=d.activeElement;
  if(!valid){target=null;manual=false;}
  if(!compact&&!valid)base=Math.max(layoutHeight,v.height);
  if(!base)base=Math.max(v.height,d.documentElement.clientHeight||0);
  const loss=base-v.height;
  const yes=valid&&v.scale===1&&loss>Math.max(100,base*.16);
  const opening=yes&&!compact,closing=!yes&&compact;
  if(closing){stop('keyboard-closed');mark(false);manual=false;base=v.height;}
  else if(opening){mark(true);if(!manual)begin('keyboard-open');}
  else if(yes&&rotated&&!manual)begin('keyboard-rotation');
  else if(yes&&Math.abs(v.height-lastHeight)>24&&!manual)begin('keyboard-height');
  if(!yes&&!rotated&&v.height>base)base=v.height;
  lastHeight=v.height;lastLayout=layoutHeight;
  if(lease)queue();
 }
 function focus(e){
  if(!active()||!editable(e.target))return;
  target=e.target;manual=false;
  // Programmatic focus on a new native question must not interrupt its reveal.
  // begin() takes over only once a true keyboard viewport contraction is observed.
  sync();if(compact)begin('focus-existing-question');
 }
 function intent(e){
  if(!active())return;
  if((e.type==='touchmove'||e.type==='wheel')&&chat.contains(e.target)){manual=true;stop('manual-'+e.type);return;}
  const n=e.target?.closest?.(SELECT);
  if(n&&editable(n)){
   // Retapping a still-focused field after Done may reopen the keyboard without focusin.
   if(n===d.activeElement){target=n;manual=false;if(compact)begin('refocus');}
   return;
  }
  if(chat.contains(e.target)){manual=true;stop('manual-'+e.type);}
 }
 function blur(){if(timer)w.clearTimeout(timer);timer=w.setTimeout(()=>{timer=0;sync();},0);}
 function mount(){
  page=d.getElementById('specialistBotPage');chat=d.getElementById('finoBotChat');composer=d.getElementById('portalComposer');if(!page||!chat)return;
  page.addEventListener('focusin',focus,true);page.addEventListener('focusout',blur,true);
  for(const name of ['pointerdown','touchstart','touchmove','wheel'])page.addEventListener(name,intent,{capture:true,passive:true});
  page.addEventListener('keydown',e=>{if(active()&&['PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key)&&!editable(e.target)){manual=true;stop('manual-key');}},true);
  w.visualViewport?.addEventListener('resize',sync);w.visualViewport?.addEventListener('scroll',sync);w.addEventListener('resize',sync);w.addEventListener('orientationchange',()=>{sync();});
  new MutationObserver(sync).observe(page,{attributes:true,attributeFilter:['class','hidden','data-f99-buyout-scroll']});
  d.addEventListener('visibilitychange',()=>{if(d.hidden)stop('hidden');else sync();});w.addEventListener('pagehide',()=>stop('pagehide'));w.addEventListener('pageshow',sync);sync();
 }
 w.F99BuyoutKeyboard=Object.freeze({version:'0239-keyboard-1',active,probe:()=>({active:active(),compact,manual,phase:last,serial,target:target?.id||target?.tagName||null,baseline:base,viewport:metrics(),pending:lease?{id:lease.id,writes:lease.writes}:null})});
 if(d.getElementById('finoBotChat'))mount();else d.addEventListener('DOMContentLoaded',mount,{once:true});
})(window,document);
