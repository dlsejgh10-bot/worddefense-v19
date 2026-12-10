/* Keep the exact full-map wave; copy only pixels its visible ring can sample. */
(()=>{'use strict';
 const maryong=window.WDMaryong;if(!maryong)return;
 const reference=maryong.drawWarp;
 const api=window.WDWorldBossRenderPerf={enabled:true,referenceWarp:reference,stats:{waveFrames:0,offscreenWaves:0,copiedPixels:0,fullCanvasPixels:0}};
 // Pose canvases are immutable after loading and are supersampled at 2x.
 // Reuse a device-size bitmap instead of resampling that large canvas every frame.
 const sources=new WeakSet(),ids=new WeakMap(),bitmaps=new Map();let nextId=1,pixels=0;
 const pose=maryong.poseSprite;maryong.poseSprite=function(){const sp=pose.apply(this,arguments);if(sp){sources.add(sp.c);for(const c of Object.values(sp.sil||{}))sources.add(c);}return sp;};
 const drawImage=ctx.drawImage;
 ctx.drawImage=function(im,x,y,w,h){
  if(api.enabled&&arguments.length===5&&sources.has(im)){
   const m=this.getTransform(),px=Math.abs(w)*Math.hypot(m.a,m.b),width=Math.max(32,Math.ceil(px/32)*32);
   if(width<im.width*.85){
    if(!ids.has(im))ids.set(im,nextId++);const key=ids.get(im)+':'+width;let entry=bitmaps.get(key);
    if(!entry){const c=document.createElement('canvas');c.width=width;c.height=Math.max(1,Math.round(width*im.height/im.width));const area=c.width*c.height;
     while(bitmaps.size&&(pixels+area>2*1024*1024||bitmaps.size>=16)){const first=bitmaps.keys().next().value;pixels-=bitmaps.get(first).area;bitmaps.delete(first);}
     const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);entry={c,area};bitmaps.set(key,entry);pixels+=area;api.stats.spriteMisses=(api.stats.spriteMisses||0)+1;
    }else api.stats.spriteHits=(api.stats.spriteHits||0)+1;
    api.stats.spritePixels=pixels;return drawImage.call(this,entry.c,x,y,w,h);
   }
  }
  return drawImage.apply(this,arguments);
 };
 maryong.drawWarp=function(){
  if(!api.enabled)return reference();
  const B=window.WDWorldBoss.isMaryong(G?.wb)?G.wb:null;
  if(!B||(window.WDMaryongBreak?.stunned()&&!(B.t-(B.stunWarpAt??-999)<.75)))return;   /* 12/09: 기절 순간 일렁임은 허용 */
  const age=B.t-(B.maryongWarpAt??-999);if(age<0||age>.75)return;
  const canvas=ctx.canvas,M=ctx.getTransform(),x=M.a*360+M.c*430+M.e,y=M.b*360+M.d*430+M.f,k=Math.hypot(M.a,M.b);
  const p=Math.min(1,age/.45),r=(40+1160*(1-(1-p)**3))*k,w=55*k,amp=.035*(1-age/.75)**2;
  const far=Math.hypot(Math.max(Math.abs(x),Math.abs(canvas.width-x)),Math.max(Math.abs(y),Math.abs(canvas.height-y)));
  const near=Math.hypot(Math.max(0,-x,x-canvas.width),Math.max(0,-y,y-canvas.height));
  // Once the annulus has left the canvas the original draw is a visual no-op.
  // Two device pixels preserve anti-aliasing along the last visible edge.
  if(r-w>far+2||r+w<near-2){api.stats.offscreenWaves++;return;}
  const outer=r+w+2,scale=1+amp;
  const left=Math.max(0,Math.floor((Math.max(0,x-outer)-x)/scale+x)-2),top=Math.max(0,Math.floor((Math.max(0,y-outer)-y)/scale+y)-2);
  const right=Math.min(canvas.width,Math.ceil((Math.min(canvas.width,x+outer)-x)/scale+x)+2),bottom=Math.min(canvas.height,Math.ceil((Math.min(canvas.height,y+outer)-y)/scale+y)+2);
  const width=right-left,height=bottom-top;if(width<=0||height<=0)return;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.arc(x,y,r+w,0,Math.PI*2);ctx.arc(x,y,Math.max(0,r-w),0,Math.PI*2,true);ctx.clip('evenodd');
  ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(-x,-y);ctx.drawImage(canvas,left,top,width,height,left,top,width,height);ctx.restore();
  api.stats.waveFrames++;api.stats.copiedPixels+=width*height;api.stats.fullCanvasPixels+=canvas.width*canvas.height;
  maryong.stats.warpFrames=(maryong.stats.warpFrames||0)+1;
 };
})();
