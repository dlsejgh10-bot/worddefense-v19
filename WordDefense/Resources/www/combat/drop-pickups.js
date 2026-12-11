(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDDropPickups=api;})(typeof window==='object'?window:globalThis,function(){'use strict';
 const AUTO_MS=10000,KEYS=['gold','gem','stone','key','sk','lotto','relic','kreq','pud'];   /* kreq = 기사 의뢰 물품 (보상 합계엔 안 넣음) */
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const reflect=(v,a,b)=>{const w=b-a;if(!(w>0))return a;const t=((v-a)%(2*w)+2*w)%(2*w);return a+(t>w?2*w-t:t);};
 function pose(f,now){
  const age=Math.max(0,now-f.t0),t=age/1000;
  if(t<.38){const p=t/.38,e=1-Math.pow(1-p,2);return {x:reflect(f.x0+((f.rawX??f.x)-f.x0)*e,f.minX??28,f.maxX??692),y:reflect(f.y0+((f.rawY??f.y)-f.y0)*p-Math.sin(p*Math.PI)*52,f.minY??120,f.maxY??1400),sx:1-.14*Math.sin(p*Math.PI),sy:1+.16*Math.sin(p*Math.PI),age};}
  const land=t-.38,bounce=land<.2?Math.sin(land/.2*Math.PI)*15:land<.35?Math.sin((land-.2)/.15*Math.PI)*5:0;
  const squash=land<.12?Math.sin(land/.12*Math.PI)*.23:0;
  // Short grounded hops, separated by several quiet seconds; no idle floating.
  const phase=((f.id||0)*.61803398875)%1,first=2.2+phase*1.4,period=3.6+phase*2.1;
  const idle=land-first,hop=idle>=0?idle%period:-1;
  const lift=hop>=0&&hop<.18?Math.sin(hop/.18*Math.PI)*10:hop>=.18&&hop<.32?Math.sin((hop-.18)/.14*Math.PI)*4:0;
  const settle=hop>=.32&&hop<.42?Math.sin((hop-.32)/.1*Math.PI)*.1:0;
  return {x:f.x,y:clamp(f.y-bounce-lift,f.minY??120,f.maxY??1400),sx:1+squash+settle,sy:1-squash-settle,age};
 }
 let fanfareSprite=null;
 function rewardFanfare(ctx){if(fanfareSprite)return fanfareSprite;const doc=ctx.canvas?.ownerDocument||(typeof document==='object'?document:null);if(!doc)return null;const c=doc.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.translate(128,128);for(let i=0;i<18;i++)for(const [a,b,col]of [[0,7,'#ffc93366'],[7,10,'#fff6c233']]){g.beginPath();g.moveTo(0,0);g.arc(0,0,128,(i*20+a)*Math.PI/180,(i*20+b)*Math.PI/180);g.closePath();g.fillStyle=col;g.fill();}g.globalCompositeOperation='destination-in';const mask=g.createRadialGradient(0,0,128*.08,0,0,128*.69);mask.addColorStop(0,'#000');mask.addColorStop(1,'transparent');g.fillStyle=mask;g.fillRect(-128,-128,256,256);return fanfareSprite=c;}
 function create({now=()=>performance.now(),random=Math.random,credit=()=>false,onDrop=()=>{},onCollect=()=>{}}={}){
  let serial=0;
  const items=B=>B.dropItems||(B.dropItems=[]);
  function spawn(B,k,n,x,y,bounds={}){
   if(!B||!KEYS.includes(k)||!Number.isSafeInteger(n)||n<=0)return null;
   if(k==='relic'&&(n!==1||!Number.isSafeInteger(bounds.ri)||bounds.ri<0))return null;
   if(bounds.receiptId){B.dropSeen=B.dropSeen||{};if(B.dropSeen[bounds.receiptId])return null;B.dropSeen[bounds.receiptId]=true;}
   const minX=bounds.minX??28,maxX=bounds.maxX??692,minY=bounds.minY??120,maxY=bounds.maxY??1400;
   const x0=clamp(x,minX,maxX),y0=clamp(y-22,minY,maxY);
   let rawX=x0+(bounds.offsetX||0)+(random()-.5)*76,rawY=clamp(y,minY,maxY)+20+(random()-.5)*36;
   if(k==='relic'){
    const nearby=items(B).filter(o=>!o.picked),candidates=[[0,0],[0,-86],[86,0],[-86,0],[0,86],[86,-86],[-86,-86],[86,86],[-86,86]];
    let best=candidates[0],score=-1;
    for(const delta of candidates){const px=reflect(rawX+delta[0],minX,maxX),py=reflect(rawY+delta[1],minY,maxY),d=Math.min(Infinity,...nearby.map(o=>Math.hypot(px-o.x,py-o.y)));if(d>score){score=d;best=delta;}if(d>=68)break;}
    rawX+=best[0];rawY+=best[1];
   }
   const f={id:++serial,k,n,...bounds,minX,maxX,minY,maxY,x0,y0,rawX,rawY,x:reflect(rawX,minX,maxX),y:reflect(rawY,minY,maxY),t0:now(),picked:false};
   items(B).push(f);if(k!=='kreq'){B.drops=B.drops||{};B.drops[k]=(B.drops[k]||0)+n;
   const group=f.special?'specialDropsTotal':'basicDropsTotal';B[group]=B[group]||{};B[group][k]=(B[group][k]||0)+n;}
   if(k==='relic'){B.relicDrops=B.relicDrops||{};B.relicDrops[f.ri]=(B.relicDrops[f.ri]||0)+n;}
   grant(B,f);try{onDrop(f);}catch(e){}return f;
  }
  // The reward is secured when it drops. Touch/auto-collection is visual only.
  function grant(B,f){
   if(f.credited)return true;if(f.crediting)return f.crediting;
   const done=ok=>{f.crediting=null;if(ok===false)return false;f.credited=true;
    if(f.k!=='kreq'){B.dropPaid=B.dropPaid||{};B.dropPaid[f.k]=(B.dropPaid[f.k]||0)+f.n;}return true;};
   let result;try{result=credit(f.k,f.n,f);}catch(e){return false;}
   if(result?.then){f.crediting=Promise.resolve(result).then(done,()=>{f.crediting=null;return false;});return f.crediting;}
   return done(result);
  }
  function collect(B,f,quiet=false){
   if(!f||f.picked||f.busy)return false;f.busy=true;
   let result;try{result=grant(B,f);}catch(e){f.busy=false;return false;}
   const finish=ok=>{f.busy=false;if(ok===false)return false;
   f.picked=true;f.pickAt=now();f.pickPose=pose(f,f.pickAt);
   if(!quiet)try{onCollect(f);}catch(e){}
   return true;};
   if(result?.then){result.then(finish,()=>{f.busy=false;});return true;}
   return finish(result);
  }
  function update(B){
   if(!B)return;const t=now();for(const f of items(B)){if(!f.credited&&(!f.retryAt||t>=f.retryAt)){f.retryAt=t+1000;grant(B,f);}if(!f.picked&&t-f.t0>=AUTO_MS)collect(B,f);}
   B.dropItems=items(B).filter(f=>!f.picked||t-f.pickAt<460);
  }
  function tap(B,p){
   if(!B)return false;const t=now();let best=null,dist=42*42;
   for(const f of items(B)){if(f.picked||t-f.t0<100)continue;const q=pose(f,t),d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<=dist){best=f;dist=d;}}
   return best?collect(B,best):false;
  }
  function flush(B){if(!B)return;for(const f of items(B))grant(B,f);}
  function collectAll(B){if(!B)return 0;let n=0;for(const f of items(B))if(!f.picked&&!f.busy){collect(B,f);n++;}return n;}   /* 12/11 사용자 지시: 판 끝나면 결과창 전에 남은 드랍 한꺼번에 획득 */
  function draw(B,ctx,image,font){
   if(!B||!B.dropItems?.length)return;const t=now();
   // All fanfare rays are behind all item art, including adjacent drops.
   for(const f of B.dropItems){
    if(f.picked)continue;const q=pose(f,t);
    ctx.save();ctx.fillStyle='rgba(22,16,35,.24)';ctx.beginPath();ctx.ellipse(f.x,f.y+17,16,5,0,0,Math.PI*2);ctx.fill();
    if(f.special){
      const fan=rewardFanfare(ctx),p=clamp((q.age-180)/1100,0,1),e=1-Math.pow(1-p,3),size=140*(.7+.3*e);
      if(fan){ctx.translate(q.x,q.y);ctx.scale(q.sx,q.sy*240/370);ctx.globalAlpha=Math.min(1,q.age/180);ctx.rotate(q.age/18000*Math.PI*2);ctx.drawImage(fan,-size/2,-size/2,size,size);}

    }
    ctx.restore();
   }
   for(const f of B.dropItems){
    const q=f.picked?f.pickPose:pose(f,t),p=f.picked?clamp((t-f.pickAt)/460,0,1):0;
    if(p>=1)continue;
    ctx.save();
    const pop=f.picked?1+.22*Math.sin(Math.min(1,p*2)*Math.PI):1;
    ctx.globalAlpha=1-p;ctx.translate(q.x,q.y-p*58);ctx.scale(q.sx*pop,q.sy*pop);
    const im=image(f.k,f);if(im?.complete&&im.naturalWidth){const r=Math.min(46/im.naturalWidth,46/im.naturalHeight),w=im.naturalWidth*r,h=im.naturalHeight*r;ctx.drawImage(im,-w/2,-h/2,w,h);}
    if(f.k==='relic'){ctx.restore();continue;}
    ctx.font=font(19);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#251a1a';ctx.fillStyle='#fff9de';
    const label=f.picked?'+'+f.n:'×'+f.n;ctx.strokeText(label,10,25);ctx.fillText(label,10,25);
    ctx.restore();
   }
  }
  return {spawn,update,tap,flush,collectAll,draw,collect,pose};
 }
 return {create,pose,AUTO_MS};
});
