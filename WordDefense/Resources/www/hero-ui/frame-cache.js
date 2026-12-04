/* Keep the native CSS frame/shadow on a static layer, separate from live art. */
(() => {'use strict';
 const style=document.createElement('style');style.textContent='#wdl .hr-card[data-wd-frame-cache]{background-image:none!important;filter:none!important;isolation:isolate}#wdl .hr-card>.wd-hero-frame-cache{position:absolute;inset:0;pointer-events:none;transform:translateZ(0);background-repeat:no-repeat}';document.head.append(style);
 function card(c){if(c.dataset.wdFrameCache)return true;const css=getComputedStyle(c),frame=document.createElement('div');frame.className='wd-hero-frame-cache';frame.setAttribute('aria-hidden','true');frame.style.backgroundImage=css.backgroundImage;frame.style.backgroundSize=css.backgroundSize;frame.style.backgroundPosition=css.backgroundPosition;frame.style.filter=css.filter;for(const el of [...c.children])if(!el.matches('.hr-art'))frame.append(el);c.prepend(frame);c.dataset.wdFrameCache='1';return true;}
 function prepare(){return [...document.querySelectorAll('.hr-card')].map(card);}
 window.WDHeroFrameCache={prepare};prepare();
})();
