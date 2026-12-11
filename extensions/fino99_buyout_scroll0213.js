/* FINO99 current paid buyout only: one cancellable new-step scroll owner.
 * No content, business state, RPC, focus, prototype or global scroll overrides. */
(function(w,d){'use strict';
 if(w.F99BuyoutScroll)return;
 const KEY='pkg-e5ae5ee6-47b0-4ad8-bc25-f6b51408d5e8';
 const seen=new WeakSet(), known='.portal-row.assistant,.portal-note,.f25-menu,.f49-message,.f38-full,.f38-image-wrap,.f99r22-renewal,.f49-completion-request';
 let page,chat,view,observer,watch,raf=0,pending=null,armed=true,wasActive=false,serial=0,last='idle';
 const now=()=>w.performance.now();
 function scope(){try{if(!page?.classList.contains('active'))return false;const a=w.F99V32MainAccess?.(),p=typeof finoPortal==='undefined'?null:finoPortal;
  return !!(page?.classList.contains('active')&&a?.central===true&&a.owner===false&&a.packageKey===KEY&&a.allowedServices?.some(k=>k==='buyout'||k==='bot_buyout')&&(p?.mode==='buyout'||p?.strictServiceScope==='buyout'));
 }catch(_){return false;}}
 function identity(){try{const e=w.finoCentralRestoreEntry?.();return KEY+'|'+String(e?.entryToken||'');}catch(_){return '';}}
 function visible(n){return !!(n?.isConnected&&n.getClientRects().length&&!n.closest('[hidden],[inert]')&&w.getComputedStyle(n).visibility!=='hidden');}
 function stop(reason){if(raf)w.cancelAnimationFrame(raf);raf=0;pending=null;last=reason||'cancelled';}
 function geometry(){
  const c=chat.getBoundingClientRect(),vv=w.visualViewport;
  let top=Math.max(c.top+chat.clientTop,vv?.offsetTop||0),bottom=Math.min(c.bottom,(vv?.offsetTop||0)+(vv?.height||w.innerHeight));
  // Header/footer/composer are normally flex siblings, not overlays. Account for
  // a real overlap rather than subtracting their heights a second time.
  for(const n of page.querySelectorAll('.header,.portal-topbar,#f99v23-live-status,.portal-composer,.live-footer')){
   if(!visible(n))continue;const r=n.getBoundingClientRect();
   if(r.left>=c.right||r.right<=c.left)continue;
   if(r.top<=top&&r.bottom>top&&r.bottom<bottom)top=r.bottom;
   else if(r.top>top&&r.top<bottom&&r.bottom>=bottom)bottom=r.top;
  }
  return {top:top+8,bottom:bottom-8};
 }
 function desired(p){const g=geometry(),r=p.node.getBoundingClientRect();return Math.max(0,Math.min(chat.scrollHeight-chat.clientHeight,chat.scrollTop+r.top-g.top));}
 function tick(){
  raf=0;const p=pending;if(!p)return;
  if(!scope()||p.identity!==identity()||!visible(p.node)){stop('stale-or-hidden');return;}
  const t=now(),g=geometry(),r=p.node.getBoundingClientRect(),signature=[chat.clientHeight,g.top,g.bottom,r.height].map(x=>Math.round(x)).join('|');
  if(t-p.created>1400){chat.scrollTop=desired(p);stop('layout-deadline');return;}
  if(signature!==p.layout){p.layout=signature;p.stable=t;if(p.anim){p.anim=null;p.started=t;}}
  if(!p.anim){
   // WebKit's async scroll compositor can report rect and scrollTop on adjacent
   // frames. Use content position for settling only, never to restart OUR motion.
   const position=Math.round(r.top+chat.scrollTop);
   if(position!==p.position){p.position=position;p.stable=t;}
   // Bounded settling absorbs timestamp/question decoration, flex/status layout,
   // and visualViewport keyboard changes. No polling survives a completed step.
   if(t-p.stable<100&&t-p.created<1000){raf=w.requestAnimationFrame(tick);return;}
   const target=desired(p),from=chat.scrollTop;
   if(Math.abs(target-from)<1){stop('already-visible');return;}
   p.anim={from,target,start:t,duration:w.matchMedia('(prefers-reduced-motion: reduce)').matches?0:190};
   last='animating';
  }
  const a=p.anim,f=a.duration?Math.min(1,(t-a.start)/a.duration):1;
  chat.scrollTop=a.from+(a.target-a.from)*(1-Math.pow(1-f,3));
  if(f===1){stop('complete');return;}raf=w.requestAnimationFrame(tick);
 }
 function accept(node,role){
  sync();
  if(!scope())return false;
  if(!node||(node.parentElement!==chat&&!(node.matches?.('.f49-completion-request')&&chat.contains(node))))return true;
  if(seen.has(node))return true;
  seen.add(node);
  if(role==='user'||node.matches('.portal-row.user')){stop('user-row');return true;}
  if(!node.matches(known)||!armed)return true;
  // Keep the FIRST assistant/title in a flow batch, not its final options/menu.
  if(!pending){const t=now();pending={node,identity:identity(),created:t,stable:t,layout:'',anim:null,id:++serial};last='settling';}
  else if(pending.anim){stop('next-step');return acceptFresh(node);}
  if(!raf)raf=w.requestAnimationFrame(tick);return true;
 }
 function acceptFresh(node){const t=now();pending={node,identity:identity(),created:t,stable:t,layout:'',anim:null,id:++serial};last='settling';if(!raf)raf=w.requestAnimationFrame(tick);return true;}
 let viewportHeight='',viewportTop='';
 // Visual viewport metrics may force WebKit to lay out the entire document.
 // Refresh on actual viewport events only, never from a chat mutation observer.
 function resizeViewport(){const vv=w.visualViewport;if(!vv)return;
  viewportHeight=vv.height+'px';viewportTop=vv.offsetTop+'px';sync();}
 function sync(){
  if(!page)return;
  const yes=scope();
  if(page.hasAttribute('data-f99-buyout-scroll')!==yes)page.toggleAttribute('data-f99-buyout-scroll',yes);
  if(yes){
   if(viewportHeight&&page.style.getPropertyValue('--f99-scroll-height')!==viewportHeight)page.style.setProperty('--f99-scroll-height',viewportHeight);
   if(viewportTop&&page.style.getPropertyValue('--f99-scroll-top')!==viewportTop)page.style.setProperty('--f99-scroll-top',viewportTop);
   if(!wasActive)armed=true;
  }else if(wasActive){stop('out-of-scope');page.style.removeProperty('--f99-scroll-height');page.style.removeProperty('--f99-scroll-top');}
  wasActive=yes;
 }
 function cancel(e){if(!scope())return;
  if(e.type==='keydown'&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Enter','Escape','Tab'].includes(e.key))return;
  stop('user-'+e.type);armed=false;
  if(e.type==='keydown'&&e.key==='Enter'&&e.target?.id==='finoBotInput')armed=true;
 }
 function intent(e){if(!scope())return;
  const n=e.target?.closest?.('button,input[type="submit"],a');
  if(!n||n.disabled||n.closest('[aria-disabled="true"]'))return;
  // Actual control activation permits its NEW response; never re-scroll old DOM.
  stop('new-action');armed=true;
 }
 function mount(){
  page=d.getElementById('specialistBotPage');chat=d.getElementById('finoBotChat');view=page?.querySelector('.viewport');if(!page||!chat)return;
  for(const n of chat.children)seen.add(n);
  observer=new MutationObserver(rows=>{sync();if(!scope())return;for(const row of rows)for(const n of row.addedNodes)if(n.nodeType===1)accept(n);});
  observer.observe(chat,{childList:true});
  watch=new MutationObserver(sync);watch.observe(page,{attributes:true,attributeFilter:['class','hidden']});
  for(const name of ['wheel','touchstart','touchmove','pointerdown','keydown','beforeinput','input'])page.addEventListener(name,cancel,{capture:true,passive:true});
  page.addEventListener('click',intent,true);page.addEventListener('submit',intent,true);
  w.visualViewport?.addEventListener('resize',resizeViewport);w.visualViewport?.addEventListener('scroll',resizeViewport);w.addEventListener('resize',resizeViewport);w.requestAnimationFrame(resizeViewport);
  d.addEventListener('visibilitychange',()=>{if(d.hidden)stop('hidden');});
  w.addEventListener('pagehide',()=>stop('pagehide'));w.addEventListener('pageshow',sync);sync();
 }
 w.F99BuyoutScroll=Object.freeze({version:'0213-scroll-1',add:accept,request:n=>accept(n),active:scope,canFocus:()=>scope()&&armed,cancel:()=>{stop('explicit-cancel');armed=false;},probe:()=>({active:scope(),armed,phase:last,serial,pending:pending?{id:pending.id,className:pending.node.className,text:pending.node.textContent.trim().slice(0,140)}:null,scrollTop:chat?.scrollTop,scrollHeight:chat?.scrollHeight,clientHeight:chat?.clientHeight,bounds:chat?geometry():null,viewport:w.visualViewport?{height:w.visualViewport.height,offsetTop:w.visualViewport.offsetTop,scale:w.visualViewport.scale}:null})});
 if(d.getElementById('finoBotChat'))mount();else if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(window,document);
