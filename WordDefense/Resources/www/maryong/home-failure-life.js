/* Small compositor-only overlays: 2 fire glows, 6 smoke puffs, 8 embers.
   No rAF, full-screen canvas, filters, per-frame gradients or game-state writes. */
(() => {
 'use strict';
 const app=document.getElementById('wdl-app'),scene=document.getElementById('wdl-scene');
 if(!app||!scene||document.getElementById('wd-home-failure-life'))return;
 const css=document.createElement('style');
 css.textContent=`
 #wdl .home .wb-trigger[data-r="worldBoss"]{background:url('maryong/assets/button-empty-v1.png') center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;width:calc(143*var(--u))!important;height:calc(55*var(--u))!important;min-height:0!important;padding:0!important;overflow:visible!important;filter:none!important;animation:maryong-button-breathe 3.8s ease-in-out infinite!important;isolation:isolate}
 #wdl .home .wb-trigger[data-r="worldBoss"]::before,#wdl .home .wb-trigger[data-r="worldBoss"]::after,#wdl .home .wb-trigger[data-r="worldBoss"]>svg{display:none!important}
 #wdl .home .wb-trigger[data-r="worldBoss"] .maryong-wb-label{display:block!important;position:absolute;inset:0;display:flex!important;align-items:center;justify-content:center;padding:calc(3*var(--u)) 0 0;font:400 calc(20*var(--u))/1 GWTT,sans-serif!important;color:#fff2cc!important;-webkit-text-stroke:calc(4*var(--u)) #100e14;paint-order:stroke fill;text-shadow:0 calc(2*var(--u)) 0 #100e14;white-space:nowrap;letter-spacing:0;pointer-events:none}
 #wdl .wbx .wbx-go .wb-enter.wd-btn.wb-killed{--bc-col:yellow!important;cursor:default}
 #wdl .wb-enter.wd-btn.wb-killed .wb-lb{display:inline-flex;align-items:center;gap:calc(5*var(--u))}
 #wdl .wb-enter.wd-btn.wb-killed .wb-lb .ic{width:calc(22*var(--u));height:calc(22*var(--u))}
 #wdl .home .wb-trigger.wb-failed .maryong-wb-label{color:#ffd4c6!important;font-size:calc(20*var(--u))!important}
 #wd-home-failure-life{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;--burn-play:paused}
 #wd-home-failure-life[hidden]{display:none!important}
 #wd-home-failure-life i{position:absolute;display:block;pointer-events:none;animation-play-state:var(--burn-play)!important}
 #wd-home-failure-life .fl-glow{width:100px;height:64px;margin:-32px 0 0 -50px;background:radial-gradient(ellipse,rgba(255,159,41,.30),rgba(255,92,20,.1) 45%,transparent 72%);animation:wd-fire-glow 2.6s ease-in-out infinite alternate}
 #wd-home-failure-life .fl-smoke{width:48px;height:48px;margin:-24px;background:radial-gradient(circle,rgba(43,35,48,.32) 0%,rgba(43,35,48,.17) 42%,transparent 70%);animation:wd-fire-smoke 6s linear infinite}
 #wd-home-failure-life .fl-ember{width:3px;height:4px;background:#ffd078;border-radius:50%;animation:wd-fire-ember 4.2s linear infinite}
 @keyframes wd-fire-glow{from{opacity:.3;transform:scale(.93)}to{opacity:.8;transform:scale(1.04)}}
 @keyframes wd-fire-smoke{0%{opacity:0;transform:translate(0,0) scale(.65)}20%{opacity:.55}75%{opacity:.35}100%{opacity:0;transform:translate(18px,-100px) scale(1.65)}}
 @keyframes wd-fire-ember{0%{opacity:0;transform:translate(0,0)}15%{opacity:.7}75%{opacity:.35}100%{opacity:0;transform:translate(14px,-100px)}}
 @media(prefers-reduced-motion:reduce){#wd-home-failure-life i{animation:none!important;opacity:.2}}
 `;document.head.appendChild(css);
 const host=document.createElement('div');host.id='wd-home-failure-life';host.setAttribute('aria-hidden','true');host.hidden=true;scene.appendChild(host);
 const nodes=[];
 function add(cls,x,y,delay){const e=document.createElement('i');e.className=cls;e.style.animationDelay=delay+'s';host.appendChild(e);nodes.push({e,x,y});}
 for(const [j,x] of [[0,.282],[1,.716]]){
  add('fl-glow',x,.264,-j*1.3);
  for(let i=0;i<3;i++)add('fl-smoke',x+(i-1)*.013,.253,-i*2-j*.8);
  for(let i=0;i<4;i++)add('fl-ember',x+(i-1.5)*.024,.27,-i*1.05-j*.43);
 }
 function layout(){const w=scene.clientWidth,h=scene.clientHeight,s=Math.max(w,h),ox=(w-s)/2,oy=(h-s)/2;for(const n of nodes){n.e.style.left=(ox+n.x*s)+'px';n.e.style.top=(oy+n.y*s)+'px';}}
 function sync(){const on=app.classList.contains('wd-burn')&&app.dataset.route==='home'&&!document.hidden;host.hidden=!on;host.style.setProperty('--burn-play',on?'running':'paused');if(on)layout();}
 new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class','data-route']});
 if(window.ResizeObserver)new ResizeObserver(()=>{if(!host.hidden)layout();}).observe(scene);
 document.addEventListener('visibilitychange',sync);sync();
})();
