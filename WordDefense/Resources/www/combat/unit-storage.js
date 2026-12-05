/* Field tidying: keep the same unit object; only active units belong to G.towers. */
(() => {
  'use strict';
  const art={},errors=[],animations=[];
  let held=null,lastGame=null,shakeAt=-999,bagAt=-999;
  const api=window.WDStorage={ready:false,errors,capacity:3};
  const clock=()=>performance.now()/1000;
  const alphaBounds={"room-v1.png":[1254,1254,53,91,1148,1029],"pouch-v1.png":[1278,1230,227,231,741,781],"empty-hint.png":[2172,724,64,243,2047,231]};
  function load(key,file){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{
    const cached=alphaBounds[file];if(cached&&cached[0]===im.width&&cached[1]===im.height){art[key]={im,x:cached[2],y:cached[3],w:cached[4],h:cached[5]};resolve();return;}
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>12){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    art[key]={im,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};resolve();};im.onerror=()=>reject(Error(file));im.src='combat/storage-assets/'+file;});}
  Promise.all([load('room','room-v1.png'),load('bag','pouch-v1.png'),load('hint','empty-hint.png')]).then(()=>api.ready=true).catch(e=>{errors.push(String(e));console.error('Storage art',e);});
  function state(){if(G!==lastGame){lastGame=G;animations.length=0;held=null;}if(G&&!G.storage)G.storage=[];return G?.storage||[];}
  const enabled=()=>!!G&&!G.wb&&cardCapacity()<CFG.TILE_COUNT;
  const usable=()=>enabled()&&!G.over&&!G.merge&&!G.boxOpen&&!G.upgOpen&&!G.elOpen&&!G.bPop&&!G.choice&&!G.settingsOpen&&!G.summonOpen&&!G.swordConvertOpen;
  const bagRect=()=>homeRect(0);
  function roomRect(){const w=Math.min(540,PLOTS.me.w+36)*.85,h=w*(art.room?.h||1033)/(art.room?.w||1150);return{x:(W-w)/2,y:HUD.frame.y-100-h,w,h};}
  function slot(i){const r=roomRect();const uv=[[.70,.41],[.38,.72],[.78,.77]][i];return{x:r.x+r.w*uv[0],y:r.y+r.h*uv[1],w:r.w*.21,h:r.h*.26};}
  function fit(key,r,alpha=1){const a=art[key];if(!a)return;const k=Math.min(r.w/a.w,r.h/a.h),w=a.w*k,h=a.h*k;ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(a.im,a.x,a.y,a.w,a.h,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);ctx.restore();}
  function unit(T,x,y,scale=1,alpha=1){const q=Object.assign(Object.create(T),{walk:null,animT:-1,born:0,squash:0,hideUntil:0});ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);const breath=Math.sin(clock()*3+T.phase)*.022;ctx.scale(1-breath*.5,1+breath);drawTower(q,0,0,scale,false,true);ctx.restore();}
  function panelPoint(T){const i=state().indexOf(T),s=slot(Math.max(0,i));return{x:s.x,y:s.y};}
  function fail(message){shakeAt=clock();toast(message,'#b5432f');SFX.play('back');}
  function store(T){
    const list=state();if(!usable()||!T||T.side!=='me'||T.walk||T.fuse||T.wbStun>0||!G.towers.includes(T))return false;
    if(list.length>=3){fail('보관함이 가득 찼어요');return false;}
    const old={x:fzX(T.x),y:fzY(T.y)},b=bagRect();
    if(G.grid.me[T.r]?.[T.c]===T)G.grid.me[T.r][T.c]=null;
    G.towers.splice(G.towers.indexOf(T),1);list.push(T);T.stored=true;T.tgt=null;T.animT=-1;T.walk=null;
    if(G.selTower===T)G.selTower=null;G.drag=null;G.insp=null;
    // A removed caster cannot leave a new damaging field or a delayed follow-up behind.
    G.zones=G.zones.filter(z=>(z.T?._skillOwner||z.T?._skillOwnerT||z.T)!==T);
    G.projs=G.projs.filter(p=>(p.T?._skillOwner||p.T?._skillOwnerT||p.T)!==T);
    G.dk2=(G.dk2||[]).filter(q=>q.T!==T);
    G.storageOpen=false;bagAt=clock();animations.push({T,kind:'in',at:clock(),from:old,to:{x:b.x+b.w/2,y:b.y+b.h/2}});SFX.play('place');return true;
  }
  function take(T,cell){
    const list=state(),i=list.indexOf(T);if(i<0||!usable())return false;
    if(!cell)cell=emptyCells('me')[0];
    if(!cell||!Number.isInteger(cell.r)||!Number.isInteger(cell.c)||cell.r<0||cell.r>=ROWS||cell.c<0||cell.c>=COLS||G.grid.me[cell.r]?.[cell.c]){fail('필드가 가득 찼어요');return false;}
    const from=panelPoint(T),r=cellRect('me',cell.r,cell.c);
    list.splice(i,1);T.stored=false;T.r=cell.r;T.c=cell.c;T.x=r.cx;T.y=r.cy;T.tgt=null;T.walk=null;T.animT=-1;T.squash=.7;T.hideUntil=performance.now()+290;
    G.grid.me[cell.r][cell.c]=T;G.towers.push(T);animations.push({T,kind:'out',at:clock(),from,to:{x:fzX(T.x),y:fzY(T.y)}});G.storageOpen=false;bagAt=clock();SFX.play('place');return true;
  }
  function bag(){if(!enabled())return;const r=bagRect(),t=clock()-bagAt,k=t<.32?1-.13*Math.sin(t/.32*Math.PI)*Math.exp(-t*3):1;ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.scale(k,2-k);fit('bag',{x:-r.w*.43,y:-r.h*.46,w:r.w*.86,h:r.h*.92});ctx.restore();}
  const oldHud=drawHud;drawHud=function(){const r=oldHud.apply(this,arguments);state();bag();return r;};
  const oldRender=render;render=function(){const r=oldRender.apply(this,arguments);state();if(!G||WDLobby.open||!enabled())return r;
    ctx.save();const k=cv.width/W;ctx.setTransform(k,0,0,k,0,0);
    if(G.storageOpen&&usable()){
      const p=roomRect(),j=clock()-shakeAt;ctx.save();if(j<.3)ctx.translate(Math.sin(j*70)*5*(1-j/.3),0);
      fit('room',p);text('유닛 보관함',p.x+p.w*.065,p.y+p.h*.075,27,'#fff4dc',{align:'left',stroke:'#2b1b14',lw:4});text(state().length+' / 3',p.x+p.w*.93,p.y+p.h*.075,29,'#fff4dc',{align:'right',stroke:'#2b1b14',lw:5});
      if(!state().length){text('드래그로 유닛 보관',p.x+p.w/2,p.y+p.h*.52,29,'#fff4dc',{stroke:'#2b1b14',lw:5});text('효과 유지',p.x+p.w/2,p.y+p.h*.61,24,'#fff4dc',{stroke:'#2b1b14',lw:4});}
      state().forEach((T,i)=>{if(animations.some(a=>a.T===T&&a.kind==='in'&&clock()-a.at<.28))return;const s=slot(i);unit(T,s.x,s.y,1.9);ctx.save();ctx.translate(s.x,s.y+9);ctx.scale(1.16,1.16);drawTag(T,0,0);ctx.restore();});ctx.restore();
    }
    for(let i=animations.length-1;i>=0;i--){const a=animations[i],remote=a.kind.startsWith('remote'),q=(clock()-a.at)/(remote?.48:.29);if(q>=1){animations.splice(i,1);continue;}const e=1-Math.pow(1-q,3),x=lerp(a.from.x,a.to.x,e),y=lerp(a.from.y,a.to.y,e)-Math.sin(q*Math.PI)*24,sc=a.kind.endsWith('in')?1-.9*e:.38+.62*e+.14*Math.sin(q*Math.PI*2)*Math.exp(-q*2);if(remote)fit('bag',{x:a.to.x-42,y:a.to.y-52,w:84,h:84},Math.min(1,q*8)*(1-Math.max(0,(q-.7)/.3)));unit(a.T,x,y,sc,1-q*.12);}
    ctx.restore();return r;
  };
  function stop(e){e.preventDefault();e.stopImmediatePropagation();}
  function outsideUi(){return WDLobby.open||document.querySelector('.wd-summon-overlay,.wd-contract-overlay,.wd-convert-overlay');}
  cv.addEventListener('pointerdown',e=>{if(!usable()||outsideUi())return;const p=toLocal(e),b=bagRect();
    if(inR(p,b)){stop(e);G.storageOpen=!G.storageOpen;G.selTower=null;bagAt=clock();SFX.play('click');return;}
    if(!G.storageOpen)return;const r=roomRect();if(!inR(p,r)){G.storageOpen=false;G.drag=null;held=null;stop(e);return;}
    stop(e);G.drag=null;try{cv.setPointerCapture?.(e.pointerId);}catch(_){}const T=state().find((T,i)=>{const s=slot(i);return Math.abs(p.x-s.x)<s.w*.65&&p.y>s.y-s.h*.8&&p.y<s.y+s.h*.45;});held={T,x:p.x,y:p.y,moved:false};
  },{capture:true,passive:false});
  cv.addEventListener('pointermove',e=>{if(held){const p=toLocal(e);held.moved ||= Math.hypot(p.x-held.x,p.y-held.y)>10;stop(e);}},{capture:true,passive:false});
  cv.addEventListener('pointerup',e=>{
    if(held){stop(e);const h=held;held=null;if(h.T){if(!h.moved)take(h.T);else{const q=fzS(toLocal(e)),c=cellAt('me',q.x,q.y);if(c)take(h.T,c);}}return;}
    if(!usable()||!G.drag?.active)return;const p=toLocal(e);if(inR(p,bagRect())||(G.storageOpen&&inR(p,roomRect()))){stop(e);store(G.drag.T);G.drag=null;}
  },{capture:true,passive:false});
  cv.addEventListener('pointercancel',e=>{if(held||G?.drag){held=null;G.drag=null;stop(e);}},{capture:true,passive:false});
  function syncPartner(T,n,animate){
    const list=G.partnerStorage||(G.partnerStorage=[]),g=G.grid.partner;let wasStored=!!T?.stored;
    if(!T){const prev=g[n.r][n.c];G.noFan11=1;try{T=placeTower('partner',n.word,{r:n.r,c:n.c});}finally{G.noFan11=0;g[n.r][n.c]=prev;}if(!T)return null;G.towers.splice(G.towers.indexOf(T),1);wasStored=true;}
    const from={x:fzX(T.x),y:fzY(T.y)};
    T.nid=n.id;T.el=Math.max(0,Math.min(9,n.el|0));T.nk=[Math.min(n.dm/10,60),Math.min(n.as/10,10)];
    if(g[T.r]?.[T.c]===T)g[T.r][T.c]=null;
    T.r=n.r;T.c=n.c;const rc=cellRect('partner',n.r,n.c);T.x=rc.cx;T.y=rc.cy;T.walk=null;T.tgt=null;T.animT=-1;T.stored=n.stored;
    if(n.stored){const i=G.towers.indexOf(T);if(i>=0)G.towers.splice(i,1);if(!list.includes(T))list.push(T);}
    else{const i=list.indexOf(T);if(i>=0)list.splice(i,1);const prev=g[n.r][n.c];if(prev&&prev!==T)removeTower(prev);g[n.r][n.c]=T;if(!G.towers.includes(T))G.towers.push(T);}
    if(animate&&wasStored!==n.stored){const to={x:fzX(T.x),y:fzY(T.y)-12};animations.push({T,kind:n.stored?'remote-in':'remote-out',at:clock(),from:n.stored?from:to,to});if(!n.stored)T.hideUntil=performance.now()+480;}
    return T;
  }
  Object.assign(api,{enabled,store,take,roomRect,bagRect,slot,syncPartner});
  Object.defineProperty(api,'units',{get:state});
})();
