/* One full-viewport lightning tint, including the extended side scenery. */
(() => {
  let overlay,last=-1;
  function sync(alpha){
    if(!overlay){overlay=document.createElement('div');overlay.id='wd-viewport-flash';overlay.setAttribute('aria-hidden','true');overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:12;background:#b77bff;opacity:0';document.body.append(overlay);}
    const value=Math.max(0,Math.min(.22,Number(alpha)||0));if(value!==last){overlay.style.opacity=String(value);last=value;}
  }
  const before=drawHud;drawHud=function(){sync(G?.wb?G.wb.flash:0);return before.apply(this,arguments);};
  let dangerCanvas,dangerLayout,dangerContext;
  function danger(alpha){
    let a=Math.max(0,Math.min(1,Number(alpha)||0));
    if(!a||!G||G.over||WDLobby.open){if(dangerCanvas)dangerCanvas.hidden=true;return true;}
    try{
      if(!dangerCanvas){
        dangerCanvas=document.createElement('canvas');dangerCanvas.id='wd-danger-viewport';dangerCanvas.setAttribute('aria-hidden','true');
        dangerCanvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:12';
        document.body.append(dangerCanvas);dangerContext=dangerCanvas.getContext('2d');
      }
      const width=innerWidth,height=innerHeight,dpr=Math.min(2,devicePixelRatio||1),key=[width,height,dpr,cv.style.left,cv.style.top,cv.style.width,cv.style.height].join('|');
      if(!dangerLayout||dangerLayout.key!==key){
        const r=cv.getBoundingClientRect();dangerLayout={key,left:r.left,top:r.top,width:r.width,height:r.height,scale:r.width/W};
        dangerCanvas.width=Math.ceil(width*dpr);dangerCanvas.height=Math.ceil(height*dpr);
      }
      dangerCanvas.hidden=false;dangerCanvas.style.opacity=String(Math.round(a*200)/200);
      if(dangerLayout.drawn)return true; // 12/07 perf: painted once per screen size, strength comes from CSS opacity
      dangerLayout.drawn=true;const r=dangerLayout,g=dangerContext;a=1;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width,height);
      // Continue the existing vignette only outside the game canvas. Its HUD,
      // warning banner and central tint are still drawn once by drawDanger10.
      g.save();g.beginPath();g.rect(0,0,width,height);g.rect(r.left,r.top,r.width,r.height);g.clip('evenodd');
      g.translate(r.left,r.top);g.scale(r.scale,r.scale);
      const gradient=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.32,W/2,H/2,Math.max(W,H)*.72);
      gradient.addColorStop(0,'rgba(255,40,40,0)');gradient.addColorStop(.6,'rgba(230,20,30,'+(.22*a)+')');gradient.addColorStop(1,'rgba(210,0,20,'+(.95*a)+')');
      g.fillStyle=gradient;g.fillRect(-r.left/r.scale,-r.top/r.scale,width/r.scale,height/r.scale);g.restore();
      const line=10*r.scale;g.lineWidth=line;g.strokeStyle='rgba(255,60,50,'+(.55*a)+')';g.strokeRect(line/2,line/2,width-line,height-line);
      return true;
    }catch(_){if(dangerCanvas)dangerCanvas.hidden=true;return false;}
  }
  window.WDViewportFlash={sync,danger};
  const go=WDLobby.go;WDLobby.go=function(){sync(0);danger(0);return go.apply(this,arguments);};
  const lobby=document.getElementById('wdl');if(lobby)new MutationObserver(()=>{if(!lobby.hidden){sync(0);danger(0);}}).observe(lobby,{attributes:true,attributeFilter:['hidden']});
})();

/* Continue native canvas popup shades into the exterior scenery, once per layer. */
(() => {
  let painting=false,shades=[],surface,g,layout;
  const fill=ctx.fillRect;
  ctx.fillRect=function(x,y,w,h){
    if(painting&&x===0&&y===0&&w===W&&h===H&&this.globalCompositeOperation==='source-over'){
      const color=this.fillStyle;
      if(typeof color==='string'&&(/^#000000[0-9a-f]{2}$/i.test(color)||/^rgba\((?:0,\s*0,\s*0|8,\s*6,\s*18),/.test(color)))shades.push({color,alpha:this.globalAlpha});
    }
    return fill.apply(this,arguments);
  };
  function finish(){
    if(!shades.length||(WDLobby.open&&!G?.skillSandbox)){if(surface)surface.hidden=true;return;}
    if(!surface){surface=document.createElement('canvas');surface.id='wd-popup-exterior';surface.setAttribute('aria-hidden','true');surface.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:13';document.body.append(surface);g=surface.getContext('2d');}
    const key=[innerWidth,innerHeight,devicePixelRatio,cv.style.left,cv.style.top,cv.style.width,cv.style.height].join('|');
    if(!layout||layout.key!==key){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);layout={key,r,dpr};surface.width=Math.ceil(innerWidth*dpr);surface.height=Math.ceil(innerHeight*dpr);}
    const sig=shades.map(s=>s.color+'@'+Math.round(s.alpha*100)).join('|');surface.hidden=false;if(layout.sig===sig)return;layout.sig=sig; // 12/07 perf: same shades as last frame = keep the pixels
    const {r,dpr}=layout;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,innerWidth,innerHeight);
    g.save();g.beginPath();g.rect(0,0,innerWidth,innerHeight);g.rect(r.left,r.top,r.width,r.height);g.clip('evenodd');
    for(const s of shades){g.globalAlpha=s.alpha;g.fillStyle=s.color;g.fillRect(0,0,innerWidth,innerHeight);}g.restore();
  }
  const original=render;render=function(){shades=[];painting=true;try{return original.apply(this,arguments);}finally{painting=false;finish();}};
})();
