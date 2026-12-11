/* Keep numeric anchors fixed; only position the arrow in the visible gap. */
(() => {
  let queued = false;
  const observed = new WeakSet();
  const fittedValues = new WeakMap(), gemFootprints = new Map(), arrowFit = new WeakMap();
  /* 12/08 perf: 화면 크기는 바뀔 때(resize)만 읽어 둠 — 매번 innerWidth/innerHeight 를 읽으면 강제 레이아웃 (값 동일) */
  let vw = innerWidth, vh = innerHeight; addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; }, { passive: true });
  const resize = new ResizeObserver(entries => {
    for (const entry of entries) { arrowFit.delete(entry.target); for (const value of entry.target.querySelectorAll('b')) fittedValues.delete(value); }
    schedule();
  });
  const inactive = node => {const view=node.closest('.view[data-vr]');return view && (view.classList.contains('wd-parked') || view.dataset.vr!==document.getElementById('wdl-app')?.dataset.route);};
  const measure = document.createElement('canvas').getContext('2d');
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      // 12/08 perf: 로비가 가려진 동안(전투)엔 로비 전용 맞춤을 건너뜀. 획득 창(#wd-acq) 높이만 맞춤
      const lobbyHidden = !!document.getElementById('wdl')?.hidden;
      if (!lobbyHidden) {
      // The sticky sword title has transparent space above its art. Clip the
      // scrolling preview/cards at the title's lower edge, preserving page scroll.
      document.querySelectorAll('.wdl-app[data-route="sword"] .view:not(.wd-parked)').forEach(view => {
        const head=view.querySelector(':scope > .shead');
        if(!head)return;
        const bottom=head.getBoundingClientRect().bottom;
        view.querySelectorAll(':scope > .sw2h,:scope > .grid').forEach(part=>{
          const r=part.getBoundingClientRect(),scale=r.height/part.offsetHeight;
          if(!(scale>0))return;
          const top=Math.max(0,Math.min(part.offsetHeight,(bottom-r.top)/scale));
          const clip=top>.1?'inset('+top.toFixed(2)+'px 0 0 0)':'';
          if(part.style.clipPath!==clip)part.style.clipPath=clip;
        });
      });
      document.querySelectorAll('.shopv .sgrid.g2 .sc.k-gem').forEach(card=>{
        if(card.querySelector(':scope > .gem-aura'))return;
        const aura=document.createElement('i');aura.className='gem-aura';aura.setAttribute('aria-hidden','true');card.prepend(aura);
      });
      document.querySelectorAll('#wdl-stbar b,#wdl .collection-head .kchip b,#wdl .hr-skslot b').forEach(value => {
        const host=value.parentElement;
        if(inactive(host))return;
        if(!observed.has(host)){observed.add(host);resize.observe(host);}
        const icon=host.querySelector('img'),long=value.textContent.trim().length>=7;
        const signature=[value.textContent,icon?.src||'',host.className,value.className,vw,vh,document.fonts?.status].join('|');
        if(fittedValues.get(value)===signature)return;
        if(!host.offsetWidth)return;
        fittedValues.set(value,signature);
        if(long){
          const size=host.clientHeight*.56;
          host.style.setProperty('gap',(host.clientHeight*.09).toFixed(2)+'px','important');
          host.style.setProperty('padding-left','2px','important');host.style.setProperty('padding-right','2px','important');
          if(icon){icon.style.setProperty('width',size.toFixed(2)+'px','important');icon.style.setProperty('height',size.toFixed(2)+'px','important');}
        }else{
          for(const key of ['gap','padding-left','padding-right'])host.style.removeProperty(key);
          if(icon){icon.style.removeProperty('width');icon.style.removeProperty('height');}
        }
        value.style.removeProperty('font-size');
        const v=getComputedStyle(value),h=getComputedStyle(host);
        const available=host.clientWidth-(parseFloat(h.paddingLeft)||0)-(parseFloat(h.paddingRight)||0)-(icon?.offsetWidth||0)-(parseFloat(h.columnGap)||0)-2;
        if(available<=0)return;
        const base=parseFloat(v.fontSize);measure.font=v.fontWeight+' '+base+'px '+v.fontFamily;
        const width=measure.measureText(value.textContent.trim()).width;
        const size=Math.min(base,base*available/Math.max(1,width));
        value.style.setProperty('font-size',size.toFixed(2)+'px','important');
      });

      document.querySelectorAll('#wdl .hr-stats .hr-vals').forEach(host => {
        if(inactive(host))return;
        if (!observed.has(host)) { observed.add(host); resize.observe(host); }
        const a = host.querySelector('.hr-rc'), b = host.querySelector('.hr-nx,.hr-nv'), arrow = host.querySelector('.hr-arw');
        if (!a || !b || !arrow) return;
        // 12/08 perf: 숫자·크기가 그대로면 다시 재지 않음 (매 DOM 변경·스크롤마다 강제 레이아웃 하던 것)
        const sig = [a.textContent, b.textContent, a.className, b.className, host.className, vw, vh, document.fonts?.status].join('|');
        if (arrowFit.get(host) === sig) return;
        if (!host.offsetWidth) return;
        arrowFit.set(host, sig);
        const h = host.getBoundingClientRect(), x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
        const scale = h.width / host.offsetWidth;
        if (scale > 0) arrow.style.left = (((x.right + y.left) / 2 - h.left) / scale) + 'px';
      });
      document.querySelectorAll('#wdl .sc.k-gem .sc-art img').forEach(im => {
        if (inactive(im) || im.dataset.footAligned || !im.complete || !im.naturalWidth) return;
        const source=im.currentSrc||im.src,cached=gemFootprints.get(source);
        if(cached!==undefined){im.style.setProperty('--gem-foot-inset',cached);im.dataset.footAligned='1';return;}
        try {
          const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
          const g = c.getContext('2d'); g.drawImage(im, 0, 0);
          const rgba = g.getImageData(0, 0, c.width, c.height).data; let bottom = 0;
          for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 160) bottom = Math.max(bottom, Math.floor((i - 3) / 4 / c.width) + 1);
          if (bottom < c.height * 0.7) return; /* 12/11: 아이폰에서 덜 디코딩된 그림을 재면 투명으로 읽혀 그림이 아래로 밀려 고정되던 문제: 이상한 값은 쓰지도 저장하지도 않고 다음에 다시 잰 */ const inset=((1-bottom/c.height)*100)+'%';gemFootprints.set(source,inset);im.style.setProperty('--gem-foot-inset',inset);im.dataset.footAligned='1';
        } catch (_) {}
      });
      }
      document.querySelectorAll('#wd-acq.hr-acq .acq-body').forEach(body => {
        if (!observed.has(body)) { observed.add(body); resize.observe(body); }
        const overlay = body.closest('#wd-acq');
        overlay.style.setProperty('--bh', 'calc(' + body.offsetHeight + 'px + 12*var(--cu))');
      });
    });
  }
  function start() {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('load', schedule, true);
    /* 12/10 perf: 스크롤 위치에 따라 달라지는 건 속성검 탭의 제목 아래 자르기뿐. 예전엔 어떤 스크롤이든(창 안 목록, 다른 탭)
       스크롤 프레임마다 문서 전체를 여러 번 훑었음 (S23 프레임당 약 0.9ms). 속성검 탭이 아니면 스크롤이 멈춘 뒤 한 번만 맞춤 */
    let scrollIdle = 0;
    document.addEventListener('scroll', () => {
      const app = document.getElementById('wdl-app');
      if (!app || app.dataset.route === 'sword') { schedule(); return; }
      clearTimeout(scrollIdle); scrollIdle = setTimeout(schedule, 300);
    }, true);
    addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule);
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
