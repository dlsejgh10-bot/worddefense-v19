/* Keep the equipped sword view; reveal all nine cards with an upward swipe. */
(()=>{'use strict';
 const style=document.createElement('style');style.textContent=`
 html body #wdl#wdl#wdl #wdl-app[data-route="sword"] .view.wd-sword-drawer:not(.wd-parked){display:flex!important;flex-direction:column!important;overflow:hidden!important}
 #wdl .view.wd-sword-drawer>.sw2h{flex:none!important;height:var(--wd-sword-stage)!important;min-height:0!important;overflow:hidden!important;transition:height 330ms cubic-bezier(.16,1,.3,1),opacity 180ms ease,margin-bottom 330ms cubic-bezier(.16,1,.3,1)}
 #wdl .view.wd-sword-drawer.wd-sword-open>.sw2h{height:0!important;opacity:0;margin-bottom:0!important;pointer-events:none}
 #wdl .view.wd-sword-drawer.wd-sword-drag>.sw2h{transition:none!important}
 #wdl .view.wd-sword-drawer>.grid{position:relative;touch-action:pan-x;overscroll-behavior:contain;user-select:none}
 #wdl .view.wd-sword-drawer>.sw2h{touch-action:pan-x}
 #wdl .view.wd-sword-open>.grid{grid-template-rows:repeat(3,minmax(0,1fr))!important;overflow:hidden!important}
 #wdl .view.wd-sword-open>.grid>.cell{min-height:0!important}
 html body #wdl#wdl#wdl #wdl-app[data-route="sword"] .view.wd-sword-open>.grid>.cell.st .art{display:block!important;height:0!important;min-height:0!important;flex:1 1 auto;margin-top:calc(4*var(--u))}
 html body #wdl#wdl#wdl #wdl-app[data-route="sword"] .view.wd-sword-open>.grid>.cell.st .art img{position:absolute!important;left:50%!important;top:0!important;transform:translateX(-50%)!important;height:100%!important;max-height:100%!important;width:auto!important;object-fit:contain}
 #wdl .wd-sword-grip{position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:8;width:64px;height:12px;padding:0;border:0;background:none;cursor:ns-resize;touch-action:none}
 #wdl .wd-sword-grip:after{content:'';display:block;width:28px;height:3px;margin:auto;border-radius:3px;background:#ecd19b;box-shadow:0 1px 1px #55341a}
 @media(prefers-reduced-motion:reduce){#wdl .view.wd-sword-drawer>.sw2h{transition-duration:1ms}}
 `;document.head.append(style);
 let current,drag,suppressClick=0,scheduled=false;
 const active=()=>document.querySelector('#wdl .wdl-app[data-route="sword"] .view[data-vr="sword"]:not(.wd-parked)');
 function open(value){if(!current)return;current.view.classList.toggle('wd-sword-open',value);current.grip.setAttribute('aria-expanded',String(value));current.grip.setAttribute('aria-label',value?'속성검 목록 접기':'전체 속성검 펼치기');current.stage.style.setProperty('height',(value?0:current.height)+'px','important');current.stage.style.setProperty('margin-bottom',(value?0:current.margin)+'px','important');current.grid.style.setProperty('grid-template-rows',value?'repeat(3,minmax(0,1fr))':'none','important');}
 function layout(c){for(const [k,v] of Object.entries({display:'flex','flex-direction':'column','overflow-y':'hidden','padding-bottom':'calc(52*var(--u))'}))c.view.style.setProperty(k,v,'important');for(const [k,v] of Object.entries({flex:'1 1 0px','min-height':'0',height:'auto','overflow-y':'auto','overflow-x':'hidden'}))c.grid.style.setProperty(k,v,'important');c.stage.style.setProperty('min-height','0','important');open(c.view.classList.contains('wd-sword-open'));}
 function measure(c){const was=c.view.classList.contains('wd-sword-open');c.view.classList.remove('wd-sword-drawer','wd-sword-open');for(const k of ['height','min-height','margin-bottom'])c.stage.style.removeProperty(k);c.height=c.stage.offsetHeight;c.scale=c.stage.getBoundingClientRect().height/c.height||1;c.margin=parseFloat(getComputedStyle(c.stage).marginBottom)||0;c.view.style.setProperty('--wd-sword-stage',c.height+'px');c.view.classList.add('wd-sword-drawer');c.view.classList.toggle('wd-sword-open',was);c.width=c.view.clientWidth;c.viewHeight=c.view.clientHeight;layout(c);}
 function mount(){scheduled=false;const view=active();if(!view){if(current)open(false);return;}const stage=view.querySelector(':scope>.sw2h'),grid=view.querySelector(':scope>.grid');if(!stage||!grid)return;
  if(current?.grid===grid)return;
  current?.resize.disconnect();const grip=document.createElement('button');grip.type='button';grip.className='wd-sword-grip';grip.setAttribute('aria-label','전체 속성검 펼치기');grip.setAttribute('aria-expanded','false');grid.prepend(grip);grid.addEventListener('dragstart',e=>e.preventDefault());
  const c=current={view,stage,grid,grip,height:0};measure(c);c.resize=new ResizeObserver(()=>{if(active()===view&&!drag&&(c.width!==view.clientWidth||c.viewHeight!==view.clientHeight))measure(c);});c.resize.observe(view);grip.addEventListener('click',()=>open(!view.classList.contains('wd-sword-open')));
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(mount);}}
 document.addEventListener('pointerdown',e=>{if(e.button!==0||!current||active()!==current.view||e.target.closest('.mback'))return;if(!current.grid.contains(e.target)&&!current.stage.contains(e.target))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),open:current.view.classList.contains('wd-sword-open'),moved:false};},true);
 document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)>Math.abs(dy)+8){drag=null;return;}if(Math.abs(dy)<8&&!drag.moved)return;drag.moved=true;e.preventDefault();current.view.classList.add('wd-sword-drag');current.stage.style.setProperty('height',Math.max(0,Math.min(current.height,(drag.open?0:current.height)+dy/current.scale))+'px','important');}, {capture:true,passive:false});
 function end(e,cancel=false){if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;current.view.classList.remove('wd-sword-drag');if(d.moved){suppressClick=performance.now()+350;const dy=e.clientY-d.y,velocity=dy/Math.max(1,performance.now()-d.time);open(cancel?d.open:Math.abs(dy)>26||Math.abs(velocity)>.25?dy<0:d.open);}else current.stage.style.removeProperty('height');}
 document.addEventListener('pointerup',e=>end(e),true);document.addEventListener('pointercancel',e=>end(e,true),true);
 document.addEventListener('click',e=>{if(performance.now()<suppressClick&&current?.view.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('wheel',e=>{if(!current||active()!==current.view||Math.abs(e.deltaY)<3||(!current.grid.contains(e.target)&&!current.stage.contains(e.target)))return;e.preventDefault();open(e.deltaY>0);},{capture:true,passive:false});
 const observer=new MutationObserver(schedule);observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-route']});schedule();
 window.WDSwordDrawer={setOpen:open,refresh(view){mount();if(current?.view===view)layout(current);},get open(){return !!current?.view.classList.contains('wd-sword-open');}};
})();
