/* Name dialog only: native visual keyboard bounds, exact paid package. No focus or finance changes. */
(function(w,d){'use strict';
 if(w.F99NameKeyboard0239)return;
 const KEY='pkg-e5ae5ee6-47b0-4ad8-bc25-f6b51408d5e8';let panel=null;
 function scope(){try{const a=w.F99V32MainAccess?.();return a?.central===true&&a.owner===false&&a.packageKey===KEY&&a.allowedServices?.some(k=>k==='buyout'||k==='bot_buyout');}catch(_){return false;}}
 function clear(p){if(!p)return;p.removeAttribute('data-f99-name-keyboard');p.style.removeProperty('--f99-name-height');p.style.removeProperty('--f99-name-top');}
 function sync(){const p=d.getElementById('f99v21-name-panel');if(panel&&panel!==p)clear(panel);panel=p;
  const v=w.visualViewport,h=v?.height||w.innerHeight,top=v?.offsetTop||0,layout=d.documentElement.clientHeight||w.innerHeight;
  const input=d.activeElement,yes=scope()&&p&&!p.hidden&&p.contains(input)&&input?.matches('input:not([type]),input[type="text"],textarea')&&!input.readOnly&&!input.disabled&&(v?.scale||1)===1&&layout-h>Math.max(100,layout*.16);
  if(!yes){clear(p);return;}p.setAttribute('data-f99-name-keyboard',h<260?'short':'open');
  for(const [key,value] of [['--f99-name-height',h+'px'],['--f99-name-top',top+'px']])if(p.style.getPropertyValue(key)!==value)p.style.setProperty(key,value);
 }
 const style=d.createElement('style');style.id='f99-name-keyboard0239-css';style.textContent='#f99v21-name-panel[data-f99-name-keyboard]{top:var(--f99-name-top)!important;bottom:auto!important;height:var(--f99-name-height)!important;max-height:var(--f99-name-height)!important;box-sizing:border-box!important;padding:6px 16px!important;overflow:auto!important;align-items:safe center!important}#f99v21-name-panel[data-f99-name-keyboard] .f21-card{max-height:100%;overflow:auto;box-sizing:border-box}#f99v21-name-panel[data-f99-name-keyboard="short"] .f21-card{padding-top:18px!important;padding-bottom:18px!important}';d.head.append(style);
 d.addEventListener('focusin',sync,true);d.addEventListener('focusout',()=>w.setTimeout(sync,0),true);w.visualViewport?.addEventListener('resize',sync);w.visualViewport?.addEventListener('scroll',sync);w.addEventListener('resize',sync);w.addEventListener('pageshow',sync);
 w.F99NameKeyboard0239=Object.freeze({version:'0239-name-1'});sync();
})(window,document);
