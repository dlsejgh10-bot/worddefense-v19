(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDDropPickups=api;})(typeof window==='object'?window:globalThis,function(){'use strict';
 const AUTO_MS=10000,KEYS=['gem','stone','key','sk','lotto'];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function pose(f,now){
  const age=Math.max(0,now-f.t0),t=age/1000;
  if(t<.38){const p=t/.38,e=1-Math.pow(1-p,2);return {x:f.x0+(f.x-f.x0)*e,y:f.y0+(f.y-f.y0)*p-Math.sin(p*Math.PI)*52,sx:1-.14*Math.sin(p*Math.PI),sy:1+.16*Math.sin(p*Math.PI),age};}
  const land=t-.38,bounce=land<.2?Math.sin(land/.2*Math.PI)*15:land<.35?Math.sin((land-.2)/.15*Math.PI)*5:0;
  const squash=land<.12?Math.sin(land/.12*Math.PI)*.23:0;
  return {x:f.x,y:f.y-bounce+(land>.35?Math.sin((age-730)*.004)*1.6:0),sx:1+squash,sy:1-squash,age};
 }
 function create({now=()=>performance.now(),random=Math.random,credit=()=>false,onCollect=()=>{}}={}){
  let serial=0;
  const items=B=>B.dropItems||(B.dropItems=[]);
  function spawn(B,k,n,x,y,bounds={}){
   if(!B||!KEYS.includes(k)||!Number.isSafeInteger(n)||n<=0)return null;
   if(bounds.receiptId){B.dropSeen=B.dropSeen||{};if(B.dropSeen[bounds.receiptId])return null;B.dropSeen[bounds.receiptId]=true;}
   const f={id:++serial,k,n,...bounds,x0:x,y0:y-22,x:clamp(x+(bounds.offsetX??(random()-.5)*74),bounds.minX??28,bounds.maxX??692),y:clamp(y+16+random()*9,bounds.minY??120,bounds.maxY??1400),t0:now(),picked:false};
   items(B).push(f);B.drops=B.drops||{};B.drops[k]=(B.drops[k]||0)+n;return f;
  }
  function collect(B,f,quiet=false){
   if(!f||f.picked||f.busy)return false;f.busy=true;
   let result;try{result=credit(f.k,f.n,f);}catch(e){f.busy=false;return false;}
   const finish=ok=>{f.busy=false;if(ok===false)return false;
   f.picked=true;f.pickAt=now();f.pickPose=pose(f,f.pickAt);
   B.dropPaid=B.dropPaid||{};B.dropPaid[f.k]=(B.dropPaid[f.k]||0)+f.n;
   if(!quiet)try{onCollect(f);}catch(e){}
   return true;};
   if(result?.then){result.then(finish,()=>{f.busy=false;});return true;}
   return finish(result);
  }
  function update(B){
   if(!B)return;const t=now();for(const f of items(B))if(!f.picked&&t-f.t0>=AUTO_MS)collect(B,f);
   B.dropItems=items(B).filter(f=>!f.picked||t-f.pickAt<460);
  }
  function tap(B,p){
   if(!B)return false;const t=now();let best=null,dist=42*42;
   for(const f of items(B)){if(f.picked||t-f.t0<100)continue;const q=pose(f,t),d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<=dist){best=f;dist=d;}}
   return best?collect(B,best):false;
  }
  function flush(B){if(!B)return;for(const f of items(B))collect(B,f,true);}
  function draw(B,ctx,image,font){
   if(!B||!B.dropItems?.length)return;const t=now();
   for(const f of B.dropItems){
    const q=f.picked?f.pickPose:pose(f,t),p=f.picked?clamp((t-f.pickAt)/460,0,1):0;
    if(p>=1)continue;
    ctx.save();
    if(!f.picked){ctx.fillStyle='rgba(22,16,35,.24)';ctx.beginPath();ctx.ellipse(f.x,f.y+17,16,5,0,0,Math.PI*2);ctx.fill();}
    const pop=f.picked?1+.22*Math.sin(Math.min(1,p*2)*Math.PI):1;
    ctx.globalAlpha=1-p;ctx.translate(q.x,q.y-p*58);ctx.scale(q.sx*pop,q.sy*pop);
    const im=image(f.k);if(im?.complete&&im.naturalWidth){const r=Math.min(46/im.naturalWidth,46/im.naturalHeight),w=im.naturalWidth*r,h=im.naturalHeight*r;ctx.drawImage(im,-w/2,-h/2,w,h);}
    ctx.font=font(19);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#251a1a';ctx.fillStyle='#fff9de';
    const label=f.picked?'+'+f.n:'×'+f.n;ctx.strokeText(label,10,25);ctx.fillText(label,10,25);
    ctx.restore();
   }
  }
  return {spawn,update,tap,flush,draw,collect,pose};
 }
 return {create,pose,AUTO_MS};
});
