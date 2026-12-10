(function(){'use strict';
 const root='sword-ui/assets/';
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.WDSwordSuccess={markup(o){
  const random=cosmeticRandom(),failed=o.ok===false;
  const stars=Array.from({length:9},()=>`<i class="swu-spark" style="--x:${7+random()*86}%;--y:${4+random()*92}%;--delay:${-random()*2600}ms;--duration:${1500+random()*1300}ms;--size:${5+random()*8}px"></i>`).join('');
  const palette={1:['#ffb52d','#fff0b5','#ff6928'],2:['#3fb9ff','#d0f5ff','#5d92ff'],3:['#8ceaff','#f1ffff','#b0d3ff'],4:['#ffe842','#fffac2','#ffb329'],5:['#62e2b5','#d6ffdd','#44c9bc'],6:['#d3a365','#f9e3b0','#b58149'],7:['#b6ef48','#eaffb0','#6eac32'],8:['#ffe187','#fff9df','#ffc652'],9:['#be8cff','#eee0ff','#7855c9']}[o.el]||['#d4d8e1','#ffffff','#99a1b2'];
  const confetti=Array.from({length:18},(_,i)=>{const angle=random()*Math.PI*2,distance=55+random()*85;return `<i class="swu-confetti" style="--dx:${Math.cos(angle)*distance}px;--dy:${Math.sin(angle)*distance}px;--turn:${i*137}deg;--delay:${i%4*42}ms;--col:${palette[i%3]}"></i>`;}).join('');
  const artFX=failed?'<i class="swu-failure-mist"></i>':`<i class="swu-success-rays"></i>${stars}`;
  if(!failed){sparkUntil=performance.now()+6000;if(!sparkTimer)sparkTimer=setTimeout(sparkWatch,120);}
  return `<img class="swu-success-frame" src="${root}success-frame-v1.webp" alt="">${failed?'':`<div class="swu-fanfare" style="--burst:${palette[0]};--bright:${palette[1]}" aria-hidden="true">${confetti}</div>`}<b class="swu-success-title">${failed?'강화 실패':'강화 성공!'}</b><div class="swu-success-name"><span class="swu-element-badge"><img src="${escape(o.elementImage)}" alt=""></span><b>${escape(o.name)} +${o.to}</b>${o.equipped?'<span class="swu-success-equipped">주무기</span>':''}</div><div class="swu-success-art" style="--burst:${palette[0]};--bright:${palette[1]}">${artFX}<img src="${escape(o.image)}" alt="${escape(o.name)}"></div><div class="swu-success-row level"><span>강화 단계</span><b>+${o.from}</b><i>➜</i><b class="next">+${o.to}</b></div><div class="swu-success-row damage"><span>속성 공격력</span><b>${escape(o.before)}%</b><i>➜</i><b class="next">${escape(o.after)}%</b></div>${o.mile?`<small class="swu-success-milestone">+${o.mile[0]} 보너스 +${Math.round((o.mile[1]-1)*100)}%</small>`:''}<button type="button" class="swu-success-ok" aria-label="강화 결과 확인"><img src="${root}orange-button-v1.webp" alt=""><b>확인</b></button>`;
 }};
 function cosmeticRandom(){let seed=(Date.now()^(performance.now()*1000))>>>0;return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
 /* 12/10 perf: 예전엔 document 에 animationiteration 리스너를 달아 별 자리를 바꿨음.
    그 리스너가 문서에 하나라도 있으면 브라우저가 화면의 '모든' 반복 애니(유물 카드 50개 등)의 한 바퀴가 끝날 때마다
    메인 스레드를 깨워 스타일을 다시 계산함 (유물 탭 S23 가만히: 3초에 약 60번).
    별이 화면에 있을 때만, 같은 순간(한 바퀴 끝 = 별이 안 보이는 때)에 타이머로 자리를 바꿈. 바꾸는 값·범위는 예전과 같음 */
 let sparkTimer=0,sparkUntil=0;const sparkSeen=new WeakMap();
 function sparkWatch(){
  sparkTimer=0;let next=Infinity,any=false;
  try{
   document.querySelectorAll('.swu-spark').forEach(star=>{
    any=true;const animation=(star.getAnimations?star.getAnimations():[])[0];if(!animation||!animation.effect)return;
    const timing=animation.effect.getComputedTiming(),iteration=timing.currentIteration,duration=+timing.duration||1800;
    if(iteration==null||timing.progress==null)return;
    const seen=sparkSeen.get(star);
    if(seen==null)sparkSeen.set(star,iteration);
    else if(iteration!==seen){sparkSeen.set(star,iteration);const r=cosmeticRandom();star.style.setProperty('--x',(7+r()*86)+'%');star.style.setProperty('--y',(4+r()*92)+'%');star.style.setProperty('--size',(5+r()*8)+'px');}
    if(animation.playState==='running')next=Math.min(next,(1-timing.progress)*duration+6);
   });
  }catch(error){}
  if(any||performance.now()<sparkUntil)sparkTimer=setTimeout(sparkWatch,any?Math.max(16,Math.min(400,next)):250);
 }
 let paper,wood;
 window.WDSwordUI={async forge(m,image,hit,element=0){
  const app=document.getElementById('wdl-app');if(!app||!m.isConnected)return()=>{};
  const box=app.getBoundingClientRect(),u=box.width/390;
  const appCSS=getComputedStyle(app),x=parseFloat(appCSS.getPropertyValue('--forge-anvil-x'))||box.width*.38,y=parseFloat(appCSS.getPropertyValue('--forge-anvil-y'))||box.width*.58,stage=document.createElement('div');stage.className='swu-forge-stage';stage.setAttribute('role','status');stage.setAttribute('aria-label','속성검 강화 중');stage.style.setProperty('--forge-x',x+'px');stage.style.setProperty('--forge-y',y+'px');
  stage.style.setProperty('--forge-col',(['#e2e5ec','#ff9d35','#4ac8ff','#c4f4ff','#ffe34b','#72ebbe','#e3b36b','#bce64d','#ffe6a1','#b58bff'][element]||'#e2e5ec'));
  stage.innerHTML=`<img class="swu-forge-sword" src="${escape(image)}" alt=""><div class="swu-forge-hammer"><div class="swu-forge-spinner"><img src="${root}forge-hammer-sheet-v1.png" alt=""></div></div><canvas class="swu-forge-sparks" aria-hidden="true"></canvas><i class="swu-forge-flash" aria-hidden="true"></i>`;
  const timers=[],animations=[];let animationFrame=0,settled=false,cleanup=()=>{};
  const camera=document.createElement('div');camera.className='swu-forge-camera';const bgY=y-716/1086*box.width,zoom=Math.max(1.8,box.height/(2*(y-bgY-15*u))+.04);camera.style.transform=`translate(${box.width/2-zoom*x}px,${box.height/2-zoom*(y-15*u)}px) scale(${zoom})`;const room=document.createElement('div');room.className='swu-forge-room';room.style.top=bgY+'px';camera.append(room);const floor=document.createElement('div');floor.className='swu-floor';floor.style.top=(bgY+box.width*4/3)+'px';for(let i=0;i<10;i++){const tile=document.createElement('i');tile.style.height=box.width*.22+'px';tile.style.backgroundSize=box.width+'px auto';floor.append(tile);}camera.append(floor);camera.append(...stage.childNodes);stage.append(camera);
  const smith=document.createElement('img');smith.className='swu-forge-smith';smith.src='npc-encounters/blacksmith-v1.png';smith.alt='대장장이';smith.style.cssText=`left:${x+20*u}px;top:${y-8*u}px;width:${96*u}px;height:${115*u}px`;camera.append(smith);
  const status=document.createElement('div');status.className='swu-forge-status';status.innerHTML='<span>강화 중</span><i aria-hidden="true"></i>';stage.append(status);
  app.append(stage);app.classList.add('swu-forging');m.style.visibility='hidden';m._forgeReturn=true;
  const hammer=stage.querySelector('.swu-forge-hammer'),sword=stage.querySelector('.swu-forge-sword'),sparkCanvas=stage.querySelector('.swu-forge-sparks'),dpr=Math.min(2,devicePixelRatio||1),sparkCtx=sparkCanvas.getContext('2d'),particles=[];sparkCanvas.width=Math.ceil(box.width*dpr);sparkCanvas.height=Math.ceil(box.height*dpr);sparkCtx.scale(dpr,dpr);const random=cosmeticRandom();
  return await new Promise(resolve=>{
   const observer=new MutationObserver(()=>{if(!m.isConnected||m._closing){cleanup();if(!settled){settled=true;resolve(()=>{});}}});observer.observe(m.parentElement,{childList:true});
   cleanup=()=>{cancelAnimationFrame(animationFrame);timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());observer.disconnect();stage.remove();app.classList.remove('swu-forging');m.style.visibility='';};
   const motion=hammer.animate([
    {transform:'translate(48px,-52px) rotate(50deg) scale(.9)',opacity:0,offset:0},
    {transform:'translate(48px,-52px) rotate(50deg)',opacity:1,offset:.035},
    {transform:'translate(48px,-52px) rotate(50deg)',opacity:1,offset:.18},
    {transform:'translate(48px,-52px) rotate(50deg)',offset:.26},
    {transform:'translate(0,0) rotate(22deg)',offset:.38},
    {transform:'translate(0,0) rotate(-58deg) scale(1,.96)',offset:.428},
    {transform:'translate(0,0) rotate(15deg)',offset:.466},
    {transform:'translate(0,0) rotate(-58deg) scale(1,.96)',offset:.492},
    {transform:'translate(0,0) rotate(15deg)',offset:.53},
    {transform:'translate(0,0) rotate(-58deg) scale(1,.96)',offset:.556},
    {transform:'translate(0,-48px) rotate(55deg) scale(1.03)',offset:.68},
    {transform:'translate(0,-48px) rotate(55deg) scale(1.03)',offset:.824},
    {transform:'translate(0,0) rotate(-61deg) scale(1.04,.94)',offset:.884},
    {transform:'translate(0,0) rotate(-49deg)',opacity:1,offset:.93},
    {transform:'translate(0,0) rotate(-49deg)',opacity:0,offset:1}
   ].map(frame=>({...frame,easing:[.38,.466,.53,.824].includes(frame.offset)?'cubic-bezier(.55,0,.95,.6)':'cubic-bezier(.2,.7,.35,1)',transform:frame.transform.replace(/(-?[\d.]+)px/g,(_,n)=>n*u+'px')})),{duration:2500,easing:'linear',fill:'both'});animations.push(motion);
   animations.push(stage.querySelector('.swu-forge-spinner').animate([{transform:'rotate(-360deg)'},{transform:'rotate(0deg)'}],{duration:450,easing:'cubic-bezier(.12,.6,.3,1)',fill:'both'}));
   const strike=index=>{
    if(!m.isConnected)return;const heavy=index===3;stage.dataset.hit=String(index+1);hit(heavy);if(heavy){stage.classList.add('last-hit');animations.push(sword.animate([{filter:'brightness(1)'},{filter:'brightness(2.6) drop-shadow(0 0 9px var(--forge-col))',offset:.3},{filter:'brightness(1)'}],{duration:380}));}animations.push(sword.animate([{translate:'0 0',scale:'1'},{translate:`0 ${heavy?4:2}px`,scale:heavy?'1.04 .95':'1.02 .98',offset:.23},{translate:'0 0',scale:'1'}],{duration:heavy?230:150,easing:'cubic-bezier(.2,.8,.2,1)'}));
    const born=(motion.currentTime||0)/1000;for(let i=0;i<(heavy?30:18);i++){const a=-Math.PI+random()*Math.PI,speed=(heavy?150:100)+random()*(heavy?160:100);particles.push({born,vx:Math.cos(a)*speed*u,vy:Math.sin(a)*speed*u,life:.22+random()*.28,length:(4+random()*8)*u,width:(1.5+random()*1.5)*u,color:['#fff4be','#ffd04d','#ff8730'][i%3]});}

   };
   const hitTimes=[1070,1230,1390,2210];let nextHit=0;const syncStrike=()=>{if(!m.isConnected||m._closing||settled)return;const t=motion.currentTime||0;status.querySelector('i').textContent='.'.repeat(1+Math.floor(t/320)%3);while(nextHit<hitTimes.length&&t>=hitTimes[nextHit])strike(nextHit++);sparkCtx.clearRect(0,0,box.width,box.height);for(let i=particles.length-1;i>=0;i--){const p=particles[i],age=t/1000-p.born;if(age>=p.life){particles.splice(i,1);continue;}const px=x+p.vx*age,py=y-6*u+p.vy*age+220*u*age*age,angle=Math.atan2(p.vy+440*u*age,p.vx);sparkCtx.globalAlpha=1-age/p.life;sparkCtx.strokeStyle=p.color;sparkCtx.lineWidth=p.width;sparkCtx.lineCap='round';sparkCtx.beginPath();sparkCtx.moveTo(px,py);sparkCtx.lineTo(px-Math.cos(angle)*p.length,py-Math.sin(angle)*p.length);sparkCtx.stroke();}sparkCtx.globalAlpha=1;stage.dataset.sparks=String(particles.length);if(t<2590)animationFrame=requestAnimationFrame(syncStrike);};animationFrame=requestAnimationFrame(syncStrike);
   timers.push(setTimeout(()=>{if(!settled){settled=true;stage.classList.add('finished');resolve(cleanup);}},2600));
  });
 },drawPaperFrame(ctx,p){
  const css=getComputedStyle(document.getElementById('wdl-ov')||document.documentElement);
  const load=key=>{const url=css.getPropertyValue(key).match(/url\(["']?(.*?)["']?\)/);if(!url)return null;const im=new Image();im.src=url[1];return im;};
  paper=paper||load('--wd-paper');wood=wood||load('--wd-frame');
  if(!paper?.complete||!paper.naturalWidth||!wood?.complete||!wood.naturalWidth)return false;
  const draw=(im,box,s,e)=>{const w=im.naturalWidth,h=im.naturalHeight,sx=[0,s,w-s],sy=[0,s,h-s],sw=[s,w-2*s,s],sh=[s,h-2*s,s],dx=[box.x,box.x+e,box.x+box.w-e],dy=[box.y,box.y+e,box.y+box.h-e],dw=[e,box.w-2*e,e],dh=[e,box.h-2*e,e];for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,sx[x],sy[y],sw[x],sh[y],dx[x],dy[y],dw[x],dh[y]);};
  const edge=p.w*.035;draw(wood,p,130,edge);draw(paper,{x:p.x+edge*.8,y:p.y+edge*.8,w:p.w-edge*1.6,h:p.h-edge*1.6},50,edge*.7);return true;
 }};
 const tracks=new Set();let scheduled=false;
 function mount(){
  scheduled=false;for(const item of tracks)if(!item.grid.isConnected){item.resize.disconnect();item.rack.remove();tracks.delete(item);}
  document.querySelectorAll('#wdl .wdl-app[data-route="sword"] .view:has(>.sw2h)>.grid').forEach(grid=>{
   if(grid._swuTrack)return;const view=grid.closest('.view'),app=view.closest('.wdl-app');view.classList.add('swu-native-scroll');view.style.setProperty('display','block','important');view.style.setProperty('overflow-y','auto','important');view.style.setProperty('overflow-x','hidden','important');view.style.setProperty('padding-bottom','calc(52*var(--u))','important');
   grid.style.setProperty('flex','none','important');grid.style.setProperty('height','auto','important');grid.style.setProperty('max-height','none','important');grid.style.setProperty('overflow','visible','important');grid.style.setProperty('padding-bottom','0','important');
   const rack=document.createElement('div');rack.className='swu-rack-frame';rack.setAttribute('aria-hidden','true');app.append(rack);grid._swuRack=rack;
   let room=app.querySelector(':scope>.swu-forge-room');if(!room){room=document.createElement('div');room.className='swu-forge-room';room.setAttribute('aria-hidden','true');app.append(room);}let floor=app.querySelector(':scope>.swu-floor');if(!floor){floor=document.createElement('div');floor.className='swu-floor';floor.setAttribute('aria-hidden','true');for(let i=0;i<10;i++)floor.append(document.createElement('i'));app.append(floor);}grid._swuTrack=true;
   const update=()=>{
    if(!grid.isConnected)return;const ab=app.getBoundingClientRect(),vr=view.getBoundingClientRect(),ped=view.querySelector('.sw2-ped'),u=ab.width/390,scroll=view.scrollTop,bgWidth=ab.width*1.15,bgLeft=ab.width*.387-bgWidth*.387,baseAnvilY=716/1086*bgWidth,anvilX=.387*ab.width;
    room.style.cssText=`left:${bgLeft}px;top:${-scroll}px;width:${bgWidth}px;mask-image:none`;floor.style.cssText=`left:${bgLeft}px;right:auto;width:${bgWidth}px;top:${bgWidth*4/3-scroll}px`;for(const tile of floor.children){tile.style.height=bgWidth*.22+'px';tile.style.backgroundSize=bgWidth+'px auto';}
    app.style.setProperty('--forge-bg-y',-scroll+'px');app.style.setProperty('--forge-anvil-x',anvilX+'px');app.style.setProperty('--forge-anvil-y',(baseAnvilY-scroll)+'px');
    if(ped){const sword=ped.querySelector('.sw2-sw');if(sword){
     // Layout offsets exclude the view's enter/leave transform; the anvil and
     // weapon scroll together, so scrollTop must not be applied a second time.
     const origin=el=>{let x=0,y=0;for(let n=el;n&&n!==app;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop;}return{x,y};};
     const p=origin(ped),head=view.querySelector('.shead'),headBottom=head?origin(head).y+head.offsetHeight:0;
     const height=Math.min(120*u,Math.max(72*u,(baseAnvilY-headBottom-10*u)/1.06));
     sword.style.setProperty('left',(anvilX-p.x)+'px','important');sword.style.setProperty('top',(baseAnvilY-p.y-height-4*u)+'px','important');
     sword.style.setProperty('bottom','auto','important');sword.style.setProperty('height',height+'px','important');
     sword.style.setProperty('transform','translateX(calc(-1*var(--tx,50%))) rotate(-9deg)','important');sword.style.setProperty('transform-origin','var(--tx,50%) 100%','important');
    }}
    const hero=view.querySelector('.sw2h');if(hero&&!view.classList.contains('wd-sword-drawer')){const old=hero._swuExtra||0,baseMargin=hero._swuBaseMargin??(hero._swuBaseMargin=parseFloat(getComputedStyle(hero).marginBottom)||0),baseTop=grid.getBoundingClientRect().top-ab.top+scroll-old,sceneBottom=860/1086*bgWidth,extra=Math.max(0,sceneBottom+14*u-baseTop);if(Math.abs(extra-old)>.5){hero._swuExtra=extra;hero.style.setProperty('margin-bottom',(baseMargin+extra)+'px','important');}}
    const g=grid.getBoundingClientRect(),drawer=view.classList.contains('wd-sword-drawer');let layoutY=0;for(let n=grid;n&&n!==app;n=n.offsetParent)layoutY+=n.offsetTop;const rackTop=(drawer?layoutY:g.top-ab.top)-10*u,span=drawer?(grid._wdSwordSpan||0):0;rack.style.cssText=`left:0;top:${rackTop}px;width:100%;height:${Math.max((drawer?grid.offsetHeight:g.height)+20*u,(drawer?app.clientHeight:ab.height)-rackTop+span+12*u)}px;transform:translate3d(0,${-(grid._wdSwordSlide||0)}px,0);will-change:transform;transition:transform 330ms cubic-bezier(.16,1,.3,1)`;
   };
   view.addEventListener('scroll',update,{passive:true});const resize=new ResizeObserver(update);resize.observe(view);resize.observe(grid);tracks.add({grid,view,resize,rack});update();window.WDSwordDrawer?.refresh(view);
  });
 }
 const queue=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(mount);}};
 new MutationObserver(queue).observe(document.getElementById('wdl')||document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-route']});queue();
})();
