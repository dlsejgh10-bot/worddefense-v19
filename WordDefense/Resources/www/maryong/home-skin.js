(()=>{'use strict';const style=document.createElement('style');style.textContent=`
#wdl .home .wcard{background:url('maryong/assets/wave-panel.png') center/100% 100% no-repeat!important;border:0!important;border-image:none!important;box-shadow:none!important;overflow:visible!important;padding:calc(17*var(--u)) calc(18*var(--u)) calc(12*var(--u))!important}
#wdl .home .wcard:before,#wdl .home .wcard:after{display:none!important}
#wdl .home .wcard .wtop{display:flex;align-items:center;justify-content:space-between;gap:calc(6*var(--u));height:calc(29*var(--u));margin:0!important}
#wdl .home .wcard #wdl-wt{position:static!important;display:flex;align-items:center;gap:calc(7*var(--u));font-size:calc(16*var(--u))!important;line-height:1.1!important;white-space:nowrap;color:#21190e!important;text-shadow:none!important;-webkit-text-stroke:0!important}
#wdl .home .wcard .wave-badge{position:absolute;left:calc(17*var(--u));top:calc(-9*var(--u));background:linear-gradient(#ffe398,#e6b855);border:calc(2*var(--u)) solid #67420e;border-radius:calc(7*var(--u));padding:calc(3*var(--u)) calc(11*var(--u));box-shadow:inset 0 2px 0 #fff3be;font-size:calc(17*var(--u));font-weight:900}
#wdl .home .wcard .week-label{margin-left:calc(84*var(--u));font-size:calc(13*var(--u))}
#wdl .home .wcard .dpill{display:flex!important;gap:calc(5*var(--u));padding:0!important;background:none!important;border:0!important;box-shadow:none!important;flex:none}
#wdl .home .wcard .dpill:before{display:none!important}
#wdl .home .wcard .dp{height:calc(27*var(--u))!important;width:calc(46*var(--u))!important;background:url('maryong/assets/normal-off.png') center/contain no-repeat!important;border:0!important;box-shadow:none!important;border-radius:0!important;color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;font-size:0!important;padding:0!important;overflow:visible!important}
#wdl .home .wcard .dp.on{background-image:url('maryong/assets/normal-on.png')!important}
#wdl .home .wcard .dp[data-d="hard"]{width:calc(62*var(--u))!important;background-image:url('maryong/assets/hard-on.png')!important}
#wdl .home .wcard .dp.lk{background-image:url('maryong/assets/hard-locked.png')!important}
#wdl .home .wcard .dp svg{visibility:hidden!important}
#wdl .home .wcard .wbar{margin-top:calc(7*var(--u))!important}
/* 12/11 사용자 지시: 웨이브 판 일반/어려움 버튼 없앰 (난이도는 웨이브 보상 팝업 탭에서) */
#wdl .wrb.wrb-hard img{object-fit:cover;object-position:50% 45%}
#wdl .home .wcard #wdl-wt{display:block!important;font-size:calc(16*var(--u))!important;letter-spacing:0!important;flex:1 1 auto!important;min-width:0!important;text-align:left!important}
#wdl .home .wcard #wdl-wt s{text-decoration:none;opacity:.6;padding:0 calc(3*var(--u))}
#wdl .home .wcard .dpill{gap:calc(2*var(--u))!important;align-items:center!important;width:max-content!important;min-width:0!important;justify-content:flex-end!important}
`;document.head.appendChild(style);
function sync(){const frame=document.querySelector('#wdl .home .wcard');if(!frame)return;const dpill=frame.querySelector('.dpill');if(dpill){dpill.style.setProperty('display','flex','important');}if(dpill){dpill.style.setProperty('gap','calc(2*var(--u))','important');dpill.style.setProperty('column-gap','calc(2*var(--u))','important');dpill.style.setProperty('width','max-content','important');}frame.style.setProperty('background',"url('maryong/assets/wave-panel.png') center/100% 100% no-repeat",'important');for(const b of frame.querySelectorAll('.dp')){const src=b.dataset.d==='hard'?(b.classList.contains('lk')?'hard-locked':'hard-on'):(b.classList.contains('on')?'normal-on':'normal-off');b.style.setProperty('background',`url('maryong/assets/${src}.png') center/contain no-repeat`,'important');b.style.setProperty('filter',b.dataset.d==='hard'&&!b.classList.contains('lk')&&!b.classList.contains('on')?'grayscale(.85) brightness(.7)':'none','important');/* 12/09 어려움 열렸지만 선택 안 됨 = 어둡게 (끄기 그림 없음) */b.style.setProperty('color','transparent','important');b.style.setProperty('-webkit-text-stroke','0','important');b.style.setProperty('font-size','0','important');}
 for(const b of frame.querySelectorAll('.dp')){for(const [k,v]of Object.entries({border:'0',outline:'0','border-image':'none','box-shadow':'none',width:(b.dataset.d==='hard'?'calc(64*var(--u))':'calc(48*var(--u))'),height:'calc(28*var(--u))','min-width':'0',margin:'0',flex:'0 0 auto'}))b.style.setProperty(k,v,'important');}
 const e=frame.querySelector('#wdl-wt');if(e?.querySelector('.wave-badge')){const n=/WAVE\s+(\d+)/.exec(e.textContent)?.[1]||'0';e.innerHTML=`WAVE ${n} <s>/</s> 이번 주 최고`;}}
new MutationObserver(sync).observe(document.querySelector('#wdl')||document.body,{childList:true,subtree:true});sync();
})();
