/* Keep numeric anchors fixed; only position the arrow in the visible gap. */
(() => {
  let queued = false;
  const observed = new WeakSet();
  const resize = new ResizeObserver(schedule);
  const measure = document.createElement('canvas').getContext('2d');
  const stoneImages=new Map(),stoneBars=new WeakSet();
  function fitStoneBar(bar){
    if(!stoneBars.has(bar)){
      stoneBars.add(bar);resize.observe(bar);bar._wdStoneImage=getComputedStyle(bar).backgroundImage;
      new MutationObserver(()=>{const bg=getComputedStyle(bar).backgroundImage;if(bg!==bar._wdStoneImage){bar._wdStoneImage=bg;schedule();}}).observe(bar,{attributes:true,attributeFilter:['style']});
    }
    const bg=getComputedStyle(bar).backgroundImage;
    const source=bar._wdStoneOutput&&bg===bar._wdStoneOutput?bar._wdStoneSource:bg;
    const url=/url\(["']?([^"')]+)["']?\)/.exec(source)?.[1];if(!url)return;
    let asset=stoneImages.get(url);
    if(!asset){asset={};stoneImages.set(url,asset);const im=new Image();im.onload=()=>{
      const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);
      const data=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}
      Object.assign(asset,{ready:r>l&&b>t,w:c.width,h:c.height,l,t,r,b,im,layouts:new Map()});schedule();
    };im.src=url;return;}
    if(!asset.ready)return;
    const style=getComputedStyle(bar),width=parseFloat(style.width)||bar.clientWidth,height=parseFloat(style.height)||bar.clientHeight;if(!width||!height)return;
    const inkHeight=height; // The stone and selected banner share the full native tab height.
    const k=inkHeight/(asset.b-asset.t),caps=Math.min((asset.r-asset.l)*.11,width/k*.24),capWidth=caps*k;
    const dpr=devicePixelRatio||1,key=width+'x'+height+'@'+dpr;
    let output=asset.layouts.get(key);
    if(!output){
      const c=document.createElement('canvas');c.width=Math.ceil(width*dpr);c.height=Math.ceil(height*dpr);const g=c.getContext('2d');g.scale(dpr,dpr);
      const sh=asset.b-asset.t,srcMid=asset.r-asset.l-caps*2,dstMid=width-capWidth*2;
      g.drawImage(asset.im,asset.l,asset.t,caps,sh,0,0,capWidth,inkHeight);
      // Keep every stone pixel square. Crop/repeat the flat centre; never stretch it vertically.
      let x=capWidth,remaining=dstMid;while(remaining>.001){const sw=Math.min(srcMid,remaining/k);g.drawImage(asset.im,asset.l+caps,asset.t,sw,sh,x,0,sw*k,inkHeight);x+=sw*k;remaining-=sw*k;}
      g.drawImage(asset.im,asset.r-caps,asset.t,caps,sh,width-capWidth,0,capWidth,inkHeight);
      output='url("'+c.toDataURL()+'")';asset.layouts.set(key,output);
    }
    bar._wdStoneSource=source;bar._wdStoneOutput=output;bar._wdStoneImage=output;
    bar.style.setProperty('background-image',output,'important');bar.style.setProperty('background-size',width+'px '+height+'px','important');bar.style.setProperty('background-position','0px 0px','important');
    bar._wdStoneFit={image:url,width,height,scaleX:k,scaleY:k,left:0,top:0,right:width,bottom:height,source:[asset.w,asset.h],ink:[asset.l,asset.t,asset.r,asset.b],layout:'uniform-caps-and-tiled-centre'};

  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      document.querySelectorAll('#wdl-tabs.tabbar').forEach(fitStoneBar);
      document.querySelectorAll('#wdl-stbar b,#wdl .collection-head .kchip b,#wdl .hr-skslot b').forEach(value => {
        const host=value.parentElement;
        if(!host.offsetWidth)return;
        if(!observed.has(host)){observed.add(host);resize.observe(host);}
        const icon=host.querySelector('img'),long=value.textContent.trim().length>=7;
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
      document.querySelectorAll('.wdl-app[data-route="hero"] .hr-grid').forEach(grid=>{grid.scrollTop=0;grid.scrollLeft=0;});
      document.querySelectorAll('#wdl .hr-stats .hr-vals').forEach(host => {
        if (!observed.has(host)) { observed.add(host); resize.observe(host); }
        const a = host.querySelector('.hr-rc'), b = host.querySelector('.hr-nx,.hr-nv'), arrow = host.querySelector('.hr-arw');
        if (!a || !b || !arrow || !host.offsetWidth) return;
        const h = host.getBoundingClientRect(), x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
        const scale = h.width / host.offsetWidth;
        if (scale > 0) arrow.style.left = (((x.right + y.left) / 2 - h.left) / scale) + 'px';
      });
      document.querySelectorAll('#wdl .sc.k-gem .sc-art img').forEach(im => {
        if (im.dataset.footAligned || !im.complete || !im.naturalWidth) return;
        try {
          const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
          const g = c.getContext('2d'); g.drawImage(im, 0, 0);
          const rgba = g.getImageData(0, 0, c.width, c.height).data; let bottom = 0;
          for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 160) bottom = Math.max(bottom, Math.floor((i - 3) / 4 / c.width) + 1);
          im.style.setProperty('--gem-foot-inset', ((1 - bottom / c.height) * 100) + '%'); im.dataset.footAligned = '1';
        } catch (_) {}
      });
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
    addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule);
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
