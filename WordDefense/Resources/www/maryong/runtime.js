/* Isolated Maryong integration. Uses native WB cells, mixer, damage and grid. */
(()=>{'use strict';
 const current=()=>window.WDWorldBoss.isMaryong(G?.wb)?G.wb:null;
 const api=window.WDMaryong={ready:false,errors:[],stats:{checks:0,misses:0,blocked:0,sounds:0},forcePose:null};
 const sprites={},paths={idle:'maryong/assets/idle.webp',roar:'maryong/assets/roar-selected-source.png',stun:'maryong/assets/stun-clean-source.png',big:'maryong/assets/big-clean-source.png'};
 // Generated from the shipped alpha channels; dimensions guard the legacy fallback.
 const alphaBounds={"roar":{"width":1377,"height":1142,"l":72,"t":68,"w":1237,"h":1011},"stun":{"width":1457,"height":1080,"l":118,"t":65,"w":1252,"h":961},"big":{"width":1479,"height":1064,"l":28,"t":150,"w":1423,"h":789}};
 const footBounds={"idle":{"canvasWidth":940,"canvasHeight":801,"foot":420.2077582271957},"roar":{"canvasWidth":976,"canvasHeight":801,"foot":401.3604114199731},"big":{"canvasWidth":1260,"canvasHeight":708,"foot":336.5},"stun":{"canvasWidth":1038,"canvasHeight":801,"foot":485.2107219076122}};
 function normalizeBig(){
  const foot=(sp,name)=>{const cached=footBounds[name];if(cached&&cached.canvasWidth===sp.c.width&&cached.canvasHeight===sp.c.height)return cached.foot;const w=sp.c.width,h=sp.c.height,d=sp.c.getContext('2d').getImageData(0,0,w,h).data;let top=h,bottom=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>=64){top=Math.min(top,y);bottom=Math.max(bottom,y);}let l=w,r=0;for(let y=Math.floor(bottom-(bottom-top)*.08);y<=bottom;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>=64){l=Math.min(l,x);r=Math.max(r,x);}return(r-l+1)*sp.w/w;};
  const idle=foot(sprites.idle,'idle');for(const name of ['roar','big']){const sp=sprites[name],f=foot(sp,name),scale=Math.min(idle/f,680/sp.w);sp.w*=scale;sp.h*=scale;api[name+'Scale']={idleFoot:idle,foot:f*scale,scale,maxWidth:680};}
 }
 api.loading=Promise.all(Object.entries(paths).map(([name,src])=>new Promise((resolve,reject)=>{
  const im=new Image();im.onload=()=>{try{
   if(name==='big'||name==='roar'||name==='stun'){let bounds=alphaBounds[name];if(!bounds||bounds.width!==im.width||bounds.height!==im.height){const probe=document.createElement('canvas');probe.width=im.width;probe.height=im.height;const g=probe.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,im.width,im.height).data;let l=im.width,t=im.height,r=0,b=0;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(d[(y*im.width+x)*4+3]>=16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}bounds={l,t,w:r-l+1,h:b-t+1};}const {l,t,w,h}=bounds,pad=12,c=document.createElement('canvas');c.width=w+pad*2;c.height=h+pad*2;c.getContext('2d').drawImage(im,pad-l,pad-t);api[name+'Crop']={l,t,w,h,pad};sprites[name]=prepSprite(c,name==='big'?630:582.4,name==='big'?410:400.4);}
   else sprites[name]=prepSprite(im,582.4,400.4);resolve();
  }catch(e){reject(e);}};im.onerror=()=>reject(Error(src));im.src=src;
 }))).then(()=>{normalizeBig();api.ready=true;}).catch(e=>api.errors.push(String(e)));
 const poseURLs={};api.poseURL=name=>sprites[name]&&(poseURLs[name]??=sprites[name].c.toDataURL('image/png'));
 // 12/08 perf: 첫 포효 때 toDataURL(PNG 인코딩)이 메인 스레드를 ~50ms(4x 200ms) 막음 → 준비되면 쉬는 틈에 toBlob(비동기)으로 같은 그림을 미리 만들어 둠
 (function warmPose(){const go=()=>{if(!api.ready){setTimeout(go,1000);return;}for(const name of ['roar']){const c=sprites[name]?.c;if(!c||poseURLs[name]||!c.toBlob)continue;try{c.toBlob(b=>{if(b&&!poseURLs[name])poseURLs[name]=URL.createObjectURL(b);},'image/png');}catch(e){}}};(window.requestIdleCallback?requestIdleCallback(go,{timeout:4000}):setTimeout(go,2000));})();
 SFX.preloadSample('maryongLightning');SFX.preloadSample('maryongRoarBig');SFX.preloadSample('maryongRoarWeak');
 let context=null;
 function owner(src){return src&&G?.towers.find(T=>T.id===src.id&&T.side===src.side)||src;}
 function gate(src,m,fn){
  if(!current()||!src)return fn();const T=owner(src),clock=G.wb.t;
  const same=context&&context.id===src.id&&context.side===src.side&&context.target===m;
  if(same)return fn();
  const live=G.towers.includes(T),stunned=live?(T.wbStun>0):(T.wbStunUntil>clock);
  if(stunned){api.stats.blocked++;return;}
  if(T.wbBlindUntil>clock){api.stats.checks++;if(Math.random()>=.2){api.stats.misses++;if(!T._maryongMissAt||clock-T._maryongMissAt>.08){if(m){mobDmgNum(m,m.x,m.y-MOBS[m.type].size*.5,0,'#e2deed',false,T.side==='me',!!(T._sk||T._passiveHit||T._sharedSkill));const n=G.nums.at(-1);if(n&&n.v===0&&n.mob===m)n.label='MISS';}m&&(m._maryongCCMissAt=G.t);T._maryongMissAt=clock;}return;}}
  if(m)delete m._maryongCCMissAt;const previous=context;context={id:src.id,side:src.side,target:m};try{return fn();}finally{context=previous;}
 }

 const oldHit=hit;hit=function(T,m,...args){return gate(T,m,()=>oldHit(T,m,...args));};
 const oldDamage=damage;damage=function(m,amount,col,show,crit,src,...rest){return gate(src,m,()=>oldDamage(m,amount,col,show,crit,src,...rest));};
 const oldFixed=damageFixed;damageFixed=function(m,amount,col,show,crit,src,...rest){return gate(src,m,()=>oldFixed(m,amount,col,show,crit,src,...rest));};
 function contactSound(m,amount){if(!current()||m!==G.wb.boss||m.dead||!(amount>0)||G.over)return;const now=G.t;if(now-(api.lastContactAt??-9)<.15)return;api.lastContactAt=now;SFX.play('zone',.3);}
 let hitShake=null;
 function screenShake(amplitude=9,duration=340){const c=document.getElementById('c');if(!current()||!c||document.hidden)return false;hitShake?.cancel();api.stats.screenShakes=(api.stats.screenShakes||0)+1;const sign=api.stats.screenShakes%2?1:-1,a=Math.min(16,Math.max(0,amplitude)),points=[[0,1,-.5],[.08,-.85,.4],[.2,.55,-.3],[.36,-.3,.17],[.6,.12,-.07],[.82,-.035,.02],[1,0,0]];hitShake=c.animate(points.map(([offset,x,y])=>({offset,translate:`${x*a*sign}px ${y*a*sign}px`})),{duration,easing:'linear'});hitShake.id='maryong-hit-shake';const animation=hitShake;animation.onfinish=animation.oncancel=()=>{if(hitShake===animation)hitShake=null;};api.lastShake={at:G.wb.t,amplitude:a,duration};return true;}
 function cancelScreenShake(){hitShake?.cancel();hitShake=null;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelScreenShake();});
 function warning(s){if(s.hit||s.t<0)return;const q=s.circle||(s.circle=MaryongAttackModel.circle(s.r,s.c)),p=Math.min(1,s.t/s.fill);ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,q.radius,0,Math.PI*2);ctx.fillStyle='rgba(28,16,45,.24)';ctx.fill();ctx.strokeStyle=s.burstOnly?'#e2a5f4':'#d7ccef';ctx.lineWidth=s.burstOnly?3:2;ctx.stroke();ctx.beginPath();ctx.arc(q.x,q.y,q.radius*p,0,Math.PI*2);ctx.fillStyle=s.burstOnly?'rgba(176,76,218,.37)':'rgba(112,99,178,.38)';ctx.fill();ctx.restore();}
 function scene(){const v={c:ctx,fx:[],ps:[],q:[],time:0};v.add=(life,layer,draw,delay=0)=>v.fx.push({t:-delay,life,layer,draw});v.pt=o=>{o=Object.assign({vx:0,vy:0,l:.5,s:3,col:[255,255,255],k:'sp',g:0,d:0,gr:0,rot:0,vr:0,a:1,cs:'#999'},o);o.m=o.l;v.ps.push(o);};v.later=(ms,fn)=>v.q.push({t:ms/1000,fn});return v;}
 function sound(){const B=G.wb;if(B._maryongSoundAt!==B.t){B._maryongSoundAt=B.t;if(SFX.sample('maryongLightning',.5))api.stats.sounds++;}}
 function impact(s){s.maryong=scene();const effect=s.mode==='burst'?Lightning3.strike:Lightning1.strike;effect(s.maryong,s.circle?.x??s.x,(s.circle?.y??s.y)-12);sound();}
 function advance(v,time){let remain=Math.max(0,time-v.time);while(remain>1e-7){const dt=Math.min(.04,remain);remain-=dt;v.time+=dt;for(const f of v.fx)f.t+=dt;for(const q of [...v.q]){q.t-=dt;if(q.t<=0){v.q.splice(v.q.indexOf(q),1);q.fn();}}for(const p of v.ps){p.l-=dt;p.vy+=p.g*dt;const damp=Math.exp(-p.d*dt);p.vx*=damp;p.vy*=damp;p.x+=p.vx*dt;p.y+=p.vy*dt;p.s+=p.gr*dt;p.rot+=p.vr*dt;}v.fx=v.fx.filter(f=>f.t<f.life);v.ps=v.ps.filter(p=>p.l>0);}}
 function drawStrike(s){if(!s.hit||!s.maryong)return;const v=s.maryong;advance(v,Math.max(0,s.t-s.ht));for(const layer of ['g','n','s'])for(const f of v.fx)if(f.layer===layer&&f.t>=0&&layer!=='s'){ctx.save();f.draw(f.t/f.life,f.t);ctx.restore();}for(const p of v.ps){ctx.save();const a=Math.max(0,p.l/p.m);ctx.globalAlpha=a*p.a;if(p.k==='sm'){const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s);g.addColorStop(0,`rgba(${p.col},.35)`);g.addColorStop(1,`rgba(${p.col},0)`);ctx.fillStyle=g;ctx.fillRect(p.x-p.s,p.y-p.s,p.s*2,p.s*2);}else if(p.k==='gl'){ctx.globalCompositeOperation='lighter';const r=Math.max(.1,p.s*2),g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.3,`rgba(${p.col},.8)`);g.addColorStop(1,`rgba(${p.col},0)`);ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);}else if(p.k==='rk'){ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.cs;ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s);}else{ctx.strokeStyle=`rgba(${p.col},${a})`;ctx.lineWidth=p.s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.025,p.y-p.vy*.025);ctx.stroke();}ctx.restore();}}
 function drawBlind(){if(!current())return;for(const T of G.towers){if(T.stored||!(T.wbBlindUntil>G.wb.t))continue;const y=T.y+FOOT_DY-UNIT_H*.42;ctx.save();ctx.globalAlpha=Math.min(1,(T.wbBlindUntil-G.wb.t)/.7);for(let i=0;i<8;i++){const a=G.t*.85+i*2.4+T.id*.7,x=T.x+Math.sin(a)*19,yy=y+Math.cos(a*.9)*12,r=14+Math.sin(a+1)*4,g=ctx.createRadialGradient(x,yy,1,x,yy,r);g.addColorStop(0,'rgba(17,9,31,.65)');g.addColorStop(.5,'rgba(44,23,68,.42)');g.addColorStop(1,'rgba(62,35,93,0)');ctx.fillStyle=g;ctx.fillRect(x-r,yy-r,r*2,r*2);}ctx.restore();}}
 let poseB=null,poseName='idle',shownSprite=null,poseChange=null;
 function poseSprite(){if(!api.ready||!current())return null;if(window.WDMaryongEntry?.phase==='roar'){api.lastPose='roar';return sprites.roar;}const B=G.wb,age=B.t-(B.castT??-999),big=B.maryongMode==='x',name=api.forcePose||(window.WDMaryongBreak?.stunned()?'stun':age>=0&&age<(big?2.5:.65)?big?'big':'roar':'idle');if(poseB!==B){poseB=B;poseName='idle';shownSprite=sprites.idle;poseChange=null;}if(name!==poseName){poseChange={from:shownSprite||sprites.idle,to:sprites[name],at:B.t};poseName=name;}api.lastPose=name;if(poseChange){const age=B.t-poseChange.at;if(age<.055)return shownSprite=poseChange.from;shownSprite=poseChange.to;if(age>=.18)poseChange=null;return shownSprite;}return shownSprite=sprites[name];}
 const visualOffsetY=14;
 function drawGroundShadow(m){
  if(!current()||m!==G.wb.boss)return false;
  // Ground contact stays still while the body breathes, roars, and recoils.
  ctx.save();ctx.translate(m.x,m.y+6+visualOffsetY);ctx.scale(1,.11);
  const g=ctx.createRadialGradient(0,0,0,0,0,235);
  g.addColorStop(0,'rgba(12,9,19,.29)');g.addColorStop(.48,'rgba(12,9,19,.21)');g.addColorStop(.8,'rgba(12,9,19,.07)');g.addColorStop(1,'rgba(12,9,19,0)');
  ctx.fillStyle=g;ctx.fillRect(-235,-235,470,470);ctx.restore();return true;
 }
 function poseMotion(){if(!current())return null;const br=1+.004*Math.sin(G.t*1.65),age=(G.wb.t-(G.wb.castT??-999))*(window.MaryongAttackModel?.rage?.(G.wb)?1.3:1),weak=age>=0&&age<.4,fall=weak?Math.exp(-age*11):0,force=G.wb.maryongMode==='x'?18:12,swapAge=poseChange?G.wb.t-poseChange.at:99,settle=swapAge>=0&&swapAge<.18?1-.012*Math.sin(Math.PI*swapAge/.18):1;const feedback=window.WDMaryongBreakFeedback?.motion(),scale=br*settle*(feedback?.scale??1);return{sx:scale,sy:scale,dx:(weak?Math.sin(age*110)*force*fall:0)+(feedback?.dx||0),dy:visualOffsetY+(weak?-Math.sin(age*90)*force*.45*fall:0)+(feedback?.dy||0),glow:0,noHalo:true,keepAspect:true};}
 function roar(mode){if(document.hidden)return false;return SFX.sample(mode==='x'?'maryongRoarBig':'maryongRoarWeak',.5);}
 function kick(T,strength=1){T._maryongKick={at:G.wb.t,strength};}
 const originalDrawTower=drawTower;drawTower=function(T,x=T.x,y=T.y,...args){const q=T._maryongKick,age=current()&&q?G.wb.t-q.at:99;if(age>=0&&age<.34){const p=age/.34;y-=Math.sin(Math.PI*p)*18*q.strength;x+=Math.sin(p*Math.PI*4)*2*q.strength*(1-p);}return originalDrawTower(T,x,y,...args);};
 function blockedCell(side,r,c){return !!(current()&&side==='me'&&(r<0||r>=5||c<0||c>=5));}
 const oldEmpty=emptyCells;emptyCells=function(side){return oldEmpty(side).filter(q=>!blockedCell(side,q.r,q.c));};
 const oldCellAt=cellAt;cellAt=function(side,x,y){const q=oldCellAt(side,x,y);return q&&blockedCell(side,q.r,q.c)?null:q;};
 const oldPlace=placeTower;placeTower=function(side,word,cell,...args){if(blockedCell(side,cell.r,cell.c)||current()&&side==='me'&&G.towers.filter(T=>T.side==='me'&&!T.stored).length>=15)return null;return oldPlace(side,word,cell,...args);};
 const oldMove=moveTower;moveTower=function(T,r,c,...args){if(blockedCell(T.side,r,c))return;return oldMove(T,r,c,...args);};
 function drawBlocked(){}
 function range2(m,x,y){if(!current()||m!==G.wb.boss)return;const dx=Math.max(0,Math.abs(x-m.x)-150),dy=Math.max(0,y-m.y-20,m.y-350-y);return dx*dx+dy*dy;}
 let warpCanvas=null;
 function drawWarp(){const B=current();if(!B||(window.WDMaryongBreak?.stunned()&&!(B.t-(B.stunWarpAt??-999)<.75)))return;const age=B.t-(B.maryongWarpAt??-999);if(age<0||age>.75)return;const cv=ctx.canvas;if(!warpCanvas)warpCanvas=document.createElement('canvas');if(warpCanvas.width!==cv.width||warpCanvas.height!==cv.height){warpCanvas.width=cv.width;warpCanvas.height=cv.height;}const g=warpCanvas.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(cv,0,0);const M=ctx.getTransform(),x=M.a*360+M.c*430+M.e,y=M.b*360+M.d*430+M.f,k=Math.hypot(M.a,M.b),p=Math.min(1,age/.45),r=(40+1160*(1-Math.pow(1-p,3)))*k,w=55*k,amp=.035*Math.pow(1-age/.75,2);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.arc(x,y,r+w,0,Math.PI*2);ctx.arc(x,y,Math.max(0,r-w),0,Math.PI*2,true);ctx.clip('evenodd');ctx.translate(x,y);ctx.scale(1+amp,1+amp);ctx.translate(-x,-y);ctx.drawImage(warpCanvas,0,0);ctx.restore();api.stats.warpFrames=(api.stats.warpFrames||0)+1;}
 Object.assign(api,{...MaryongAttackModel,visualOffsetY,drawGroundShadow,range2,drawWarp,roar,kick,blockedCell,drawBlocked,sound,contactSound,screenShake,cancelScreenShake,warning,impact,drawStrike,drawBlind,poseSprite,poseMotion,gate,paths,sprites});Object.assign(window.__wd,{hit,damage,damageFixed});
})();
