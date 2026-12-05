(()=>{'use strict';

const L=window.GameLayout={W:852,H:1846,left:36,laneWidth:195,centers:[133.5,328.5,523.5,718.5],colors:['#35edec','#ff67a5','#ffd14b','#579cff'],hitY:1568,spawnY:650,laneTop:620,approach:(window.SONG_CHART.approachSeconds||1.00),touchTop:1508,touchBottom:1815,keyY:1665,keyW:176,keyH:116};

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

const musicalBeat=t=>(t-window.SONG_CHART.firstBeat)/window.SONG_CHART.beat,beatPhase=t=>((musicalBeat(t)%1)+1)%1;

const moves=[{name:'엉덩이춤',frames:[1,2,3,4,5,4,3,2,1],beats:4},{name:'디스코 포인트',frames:[1,0,7,0,1],beats:2},{name:'발차기',frames:[1,6,7,6,1],beats:2},{name:'비보잉',frames:[8,9,10,11,11,12,13,14,15,1],beats:4}];

function onHit(s){const prev=s.pose??1,list=Array.from({length:16},(_,i)=>i).filter(i=>i!==1&&i!==prev);s.pose=list[Math.floor(Math.random()*list.length)];s.mirrored=Math.random()<.5;s.poseTime=s.time;s.danceHistory.push({pose:s.pose,mirrored:s.mirrored,start:s.time});}

function onMiss(s){s.pose=1;s.mirrored=false;s.poseTime=s.time;}

function onCombo(s){}

function box(g,x,y,w,h,r,fill,stroke=null,line=2){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}}

function text(g,s,x,y,size=40,color='#ffffff',align='center',outline=5){g.save();g.font=`${size}px Game`;g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';if(outline){g.strokeStyle='#070c18';g.lineWidth=outline;g.strokeText(s,x,y)}g.fillStyle=color;g.fillText(s,x,y);g.restore()}

function contain(g,img,cx,cy,w,h){const scale=Math.min(w/img.width,h/img.height);g.drawImage(img,cx-img.width*scale/2,cy-img.height*scale/2,img.width*scale,img.height*scale)}

// Notes repeat the same four images and glow widths. Rasterize those glows once;
// repeatedly filtering the large source PNG stalls software/mobile canvases.
const noteSprites=new WeakMap();
const noteGhosts=new WeakMap();
function noteGhost(img){if(!noteGhosts.has(img)){const tile=document.createElement('canvas');tile.width=190;tile.height=108;const ctx=tile.getContext('2d');ctx.filter='blur(2px)';contain(ctx,img,95,54,154,72);noteGhosts.set(img,tile)}return noteGhosts.get(img)}
function noteSprite(img,fever){
 let variants=noteSprites.get(img);if(!variants){variants=[];noteSprites.set(img,variants)}
 const index=fever?1:0;
 if(!variants[index]){
  const tile=document.createElement('canvas');tile.width=190;tile.height=108;
  const ctx=tile.getContext('2d');ctx.shadowColor=fever?'#ffd34d':L.colors[Number(img._lane)||0];
  ctx.shadowBlur=fever?10:3;contain(ctx,img,95,54,154,72);variants[index]=tile;
 }
 return variants[index];
}

function bar(g,x,y,w,h,ratio,color){box(g,x-3,y-3,w+6,h+6,h/2+2,'#050a15','#6785a3',2);g.save();g.beginPath();g.roundRect(x,y,w,h,h/2);g.clip();const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,'#fff6b8');grad.addColorStop(.25,color);grad.addColorStop(1,color);box(g,x,y,w*clamp(ratio),h,h/2,grad);g.fillStyle='#ffffff20';g.fillRect(x,y,w,h*.4);g.restore()}

function dancer(g,poses,s,t){const requested=s.pose??1,index=poses[requested]?requested:1,m=window.POSE_METRICS[index],beat=musicalBeat(t),pulse=Math.exp(-beatPhase(t)*7),age=Math.max(0,t-(s.poseTime??-10)),kick=Math.sin(age*31)*Math.exp(-age*14),scale=m.scale*(1+.012*pulse);g.save();g.translate(426+Math.sin(beat*Math.PI)*4,466-Math.sin(beat*Math.PI*2)*2-Math.max(0,kick)*6);g.rotate(kick*.018);g.scale((s.mirrored?-1:1)*scale*(1+kick*.055),scale*(1-kick*.06));g.drawImage(poses[index],-m.cx,-m.bottom);g.restore();window.dancerFrameInfo={pose:index,mirrored:!!s.mirrored,headArea:m.headArea*scale*scale,baseHeadArea:m.headArea*m.scale*m.scale,spring:kick,scale,time:t};}

// Keep blurred additive primitives on bounded surfaces. A shadow on the main
// canvas forces a full-cabinet compositing pass for every individual spark.
const glowLayers=new Map();
function glowLayer(g,key,x,y,w,h,paint,blend='source-over',fixed=false){
 const scale=L.renderScale||1,pw=Math.ceil(w*scale),ph=Math.ceil(h*scale);
 let item=glowLayers.get(key);
 if(!item||item.canvas.width!==pw||item.canvas.height!==ph){const canvas=document.createElement('canvas');canvas.width=pw;canvas.height=ph;item={canvas,ctx:canvas.getContext('2d'),ready:false};glowLayers.set(key,item);}
 if(!fixed||!item.ready){const q=item.ctx;q.setTransform(scale,0,0,scale,-x*scale,-y*scale);q.clearRect(x,y,pw/scale,ph/scale);q.save();paint(q);q.restore();item.ready=true;}
 g.save();g.shadowBlur=0;g.globalCompositeOperation=blend;g.drawImage(item.canvas,x,y,pw/scale,ph/scale);g.restore();
}

function combo(g,s,t){glowLayer(g,'combo',150,610,552,290,q=>window.ComboRenderer.draw(q,s,t));}

const capMeta=[{x:239,y:431,w:773,h:440,clearMargin:247},{x:220,y:448,w:810,h:417,clearMargin:228},{x:206,y:430,w:831,h:508,clearMargin:214},{x:197,y:417,w:857,h:479,clearMargin:205}];

function prepare(im){window.ComboRenderer.prepare(im['combo-atlas'],im['combo-fever-atlas']);for(let i=0;i<4;i++){
 im['note-'+i]._lane=i;

 const img=im['cap-'+i],cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);

 // Native compositing preserves each cap's geometry and works offline without pixel reads.

 ctx.globalCompositeOperation='color';ctx.fillStyle='#ffbe35';ctx.fillRect(0,0,cv.width,cv.height);ctx.globalCompositeOperation='destination-in';ctx.drawImage(img,0,0);ctx.globalCompositeOperation='source-over';im['cap-gold-'+i]=cv;

}}

function cap(g,img,meta,cx,cy,w,h){g.drawImage(img,meta.x,meta.y,meta.w,meta.h,cx-w/2,cy-h/2,w,h)}

function feverFX(g,s,t){if(!s.feverActive)return;const pulse=Math.exp(-beatPhase(t)*6);g.save();g.globalCompositeOperation='lighter';

 for(const x of [28,824]){

  for(let k=0;k<7;k++){const y=L.hitY+2-((t*310+k*160)%1080);g.globalAlpha=.3+.3*pulse;g.fillStyle='#ffdf83';g.beginPath();g.ellipse(x,y,2.3,12+12*pulse,0,0,7);g.fill()}

 }

 for(let j=0;j<3;j++){const phase=(t*.9+j/3)%1;g.globalAlpha=(1-phase)*.4;g.strokeStyle='#ffe29c';g.lineWidth=2+3*(1-phase);g.beginPath();g.ellipse(426,L.hitY-phase*700,65+phase*320,9+phase*42,0,0,Math.PI*2);g.stroke();}g.globalAlpha=.35+.25*pulse;glowLayer(g,'fever-halo',210,380,432,132,q=>{q.strokeStyle='#ffcb5b';q.lineWidth=3;q.shadowBlur=18;q.beginPath();q.ellipse(426,446,147+12*pulse,12+5*pulse,0,0,7);q.stroke();},'lighter');g.restore();

 const age=s.time-s.feverStarted;if(age<.8){glowLayer(g,'fever-title',0,520,L.W,660,g=>{g.save();g.translate(426,904-age*95);const z=.9+.15*Math.exp(-age*10);g.scale(z,z);g.globalAlpha=Math.min(1,age*12)*Math.min(1,(.8-age)*4);g.shadowColor='#ffb930';g.shadowBlur=24;text(g,'FEVER!',0,0,104,'#ffe594','center',13);g.strokeStyle='#ffdb86';g.lineWidth=3;for(let k=0;k<8;k++){const a=k*Math.PI/4,rr=100+age*340;g.beginPath();g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr*.5);g.lineTo(Math.cos(a)*(rr+38),Math.sin(a)*(rr+38)*.5);g.stroke()}g.restore()},'source-over')}

}

function holdFinishFX(g,s){for(const h of s.holdBursts??[]){const a=h.age,p=clamp(a/.6),x=L.centers[h.lane],col=h.gold?'#ffd66a':L.colors[h.lane];g.save();g.globalCompositeOperation='lighter';g.shadowColor=col;g.shadowBlur=22;g.strokeStyle=col;

 for(let k=0;k<2;k++){const q=clamp(p-k*.12);g.globalAlpha=(1-q)*(k?.55:.95);g.lineWidth=5*(1-q)+1;g.beginPath();g.ellipse(x,L.hitY,18+q*170,5+q*48,0,0,Math.PI*2);g.stroke()}

 g.globalAlpha=Math.max(0,1-a/.18);const flash=g.createRadialGradient(x,L.hitY,2,x,L.hitY,75);flash.addColorStop(0,'#ffffff');flash.addColorStop(.28,'#fff8db');flash.addColorStop(1,col+'00');g.fillStyle=flash;g.fillRect(x-80,L.hitY-80,160,160);

 if(a<.25){g.globalAlpha=(1-a/.25)*.9;const beam=g.createLinearGradient(0,L.hitY-230,0,L.hitY);beam.addColorStop(0,col+'00');beam.addColorStop(1,'#fff6c1');g.fillStyle=beam;g.fillRect(x-9*(1-p),L.hitY-230,18*(1-p),230)}

 g.globalAlpha=1-p;g.lineWidth=2.5;for(let k=0;k<7;k++){const angle=Math.PI*(1.08+k*.14),r=30+p*180;g.beginPath();g.moveTo(x+Math.cos(angle)*r,L.hitY+Math.sin(angle)*r);g.lineTo(x+Math.cos(angle)*(r+32),L.hitY+Math.sin(angle)*(r+32));g.stroke()}g.restore();}}

let stagePattern,spawnMask,spawnMaskScale,spawnMaskY;
const noteLayer=document.createElement('canvas'),ng=noteLayer.getContext('2d');

function clearNoteTrack(scale){
 const fadeFrom=L.spawnY-50;
 // Pixels above the fade and below the visible track never reach the cabinet.
 const top=Math.floor(fadeFrom*scale),bottom=Math.ceil(Math.min(L.H,L.hitY+15)*scale);
 const width=Math.round(L.W*scale),height=bottom-top;
 if(noteLayer.width!==width)noteLayer.width=width;
 if(noteLayer.height!==height)noteLayer.height=height;
 ng.setTransform(scale,0,0,scale,0,-top);
 const area={top:top/scale,height:height/scale,topPixels:top};
 ng.clearRect(0,area.top,L.W,area.height);
 if(spawnMaskScale!==scale||spawnMaskY!==L.spawnY){
  spawnMask=ng.createLinearGradient(0,fadeFrom,0,L.spawnY+90);
  spawnMask.addColorStop(0,'#ffffff00');spawnMask.addColorStop(.2,'#ffffff00');spawnMask.addColorStop(1,'#ffffffff');
  spawnMaskScale=scale;spawnMaskY=L.spawnY;
 }
 return area;
}

function drawNoteTrack(g,area){
 ng.save();ng.beginPath();ng.rect(0,area.top,L.W,L.spawnY+90-area.top);ng.clip();
 ng.globalCompositeOperation='destination-in';ng.fillStyle=spawnMask;
 ng.fillRect(0,area.top,L.W,area.height);ng.restore();
 // Match the full canvas's original rounding when resampling on a wide viewport.
 const yPerPixel=L.H/Math.round(L.H*(L.renderScale||1));
 g.drawImage(noteLayer,0,area.topPixels*yPerPixel,L.W,noteLayer.height*yPerPixel);
}

function stageLight(g,t,fever){const beatPulse=Math.exp(-beatPhase(t)*6),rotation=Math.sin(t*.55)*.16;g.save();g.beginPath();[[269,170],[586,170],[780,196],[783,339],[731,427],[122,427],[70,339],[75,196]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();

 if(!stagePattern){stagePattern=document.createElement('canvas');stagePattern.width=852;stagePattern.height=460;const p=stagePattern.getContext('2d');p.fillStyle='#171c34';p.fillRect(0,0,852,460);for(let yy=163;yy<460;yy+=15)for(let xx=50;xx<810;xx+=15){p.fillStyle=(xx+yy)%30?'#35405c50':'#4a507349';p.beginPath();p.arc(xx+(yy%30?7:0),yy,3.2,0,7);p.fill()}}

 g.drawImage(stagePattern,0,0);const ambient=g.createRadialGradient(426,449,10,426,398,385);ambient.addColorStop(0,fever?'#ffbd48b0':'#f8be6699');ambient.addColorStop(.48,'#a77a3430');ambient.addColorStop(1,'#111a2800');g.fillStyle=ambient;g.fillRect(40,150,770,300);

 g.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const angle=-Math.PI+(i+.5)*Math.PI/9+rotation,width=.055+.018*Math.sin(t*.8+i);const gr=g.createRadialGradient(426,451,0,426,451,510);gr.addColorStop(0,'#fff0b570');gr.addColorStop(.35,'#ffc96740');gr.addColorStop(1,'#ffd67700');g.globalAlpha=(fever?.7:.42)+beatPulse*.18;g.fillStyle=gr;g.beginPath();g.moveTo(426,451);g.lineTo(426+Math.cos(angle-width)*650,451+Math.sin(angle-width)*650);g.lineTo(426+Math.cos(angle+width)*650,451+Math.sin(angle+width)*650);g.closePath();g.fill()}

 const glow=g.createRadialGradient(426,437,1,426,437,110+20*beatPulse);glow.addColorStop(0,'#ffe5a36b');glow.addColorStop(1,'#ffd06c00');g.globalAlpha=.7;g.fillStyle=glow;g.fillRect(280,310,292,145);g.restore();window.stageLightInfo={coded:true,rotation,intensity:beatPulse,time:t};}

function drawMissFragments(g,images,state){
 for(const burst of state.noteMissBursts||[]){
  const progress=clamp(burst.age/.26),img=images['note-'+(burst.gold?2:burst.lane)];
  if(!img)continue;
  const scale=Math.min(154/img.width,72/img.height),width=img.width*scale,height=img.height*scale;
  g.save();g.translate(L.centers[burst.lane],burst.y);g.globalAlpha=.72*(1-progress)**1.4;
  for(let row=0;row<2;row++)for(let col=0;col<3;col++){
   const dx=(col-1)*progress*12,dy=(row-.5)*progress*10+progress*progress*5;
   g.drawImage(img,col*img.width/3,row*img.height/2,img.width/3,img.height/2,
    -width/2+col*width/3+dx,-height/2+row*height/2+dy,width/3,height/2);
  }
  g.restore();
 }
}

function drawBoard(g,img){const sy=img.height/1846,bottom=271,middle=L.H-bottom-600;g.drawImage(img,0,0,img.width,600*sy,0,0,L.W,600);g.drawImage(img,0,600*sy,img.width,975*sy,0,600,L.W,middle);g.drawImage(img,0,1575*sy,img.width,bottom*sy,0,L.H-bottom,L.W,bottom);}

// Rasterize the cabinet at its display resolution once per viewport.
let cabinet;
function cabinetSurface(board) {
 const scale=L.renderScale||1, width=Math.round(L.W*scale), height=Math.round(L.H*scale);
 if(cabinet && cabinet.width===width && cabinet.height===height)return cabinet;
 cabinet=document.createElement('canvas');cabinet.width=width;cabinet.height=height;
 const ctx=cabinet.getContext('2d');ctx.scale(scale,scale);drawBoard(ctx,board);
 ctx.beginPath();ctx.roundRect(35,L.laneTop,782,L.hitY-L.laneTop+15,8);ctx.clip();
 for(let i=0;i<4;i++){
  const sx=[56,263,471,683][i]/934*board.width,sw=[189,190,192,192][i]/934*board.width;
  ctx.drawImage(board,sx,600/1684*board.height,sw,780/1684*board.height,L.left+i*L.laneWidth,L.laneTop,L.laneWidth,L.hitY-L.laneTop+15);
 }
 return cabinet;
}
// Share rasterized glows instead of blurring each spark on every frame.
const sparks=new Map();
function spark(color){
 if(!sparks.has(color)){
  const tile=document.createElement('canvas');tile.width=40;tile.height=24;
  const ctx=tile.getContext('2d');ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=6;
  ctx.fillRect(15,11,10,2);sparks.set(color,tile);
 }
 return sparks.get(color);
}
const padSprites=new WeakMap();
function litPad(g,img,meta,press){
 let frames=padSprites.get(img);if(!frames){frames=[];padSprites.set(img,frames)}
 const key=press?1:0;
 if(!frames[key]){
  const tile=document.createElement('canvas');tile.width=236;tile.height=180;
  const ctx=tile.getContext('2d');ctx.shadowColor=g.shadowColor;
  ctx.shadowBlur=press?10:12;ctx.shadowOffsetY=press?2:7;
  cap(ctx,img,meta,30+L.keyW/2,30+L.keyH/2,L.keyW,L.keyH);frames[key]=tile;
 }
 return frames[key];
}
const reducedHUDMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let hudGlow=0,hudFrameTime;
function drawHUD(g,im,s,clock){
 g.drawImage(im['hud-rail-v54'],0,0);
 const dt=clamp(clock-(hudFrameTime??clock),0,.05);hudFrameTime=clock;
 const impact=s.mode==='playing'?clamp(s.audioReaction?.impact||0):0;
 const reduced=!!reducedHUDMotion?.matches;
 const target=Math.sqrt(clamp((impact-.10)/.90));
 const response=target>hudGlow?(reduced?.09:.018):(reduced?.28:.13);
 hudGlow+=(target-hudGlow)*(1-Math.exp(-dt/response));
 if(hudGlow>.005){g.save();g.globalCompositeOperation='screen';g.globalAlpha=hudGlow*(reduced?.38:.98);g.drawImage(im['hud-glow-v54'],0,0);g.restore();}

 const hpWidth=146*clamp(s.hp/window.RhythmRules.config.maxHealth);
 if(hpWidth>0){
  g.save();g.beginPath();g.rect(86,88,hpWidth,34);g.clip();
  g.beginPath();g.roundRect(86,88,146,34,15);g.clip();
  if(s.hp<=window.RhythmRules.config.lowHealth){const red=g.createLinearGradient(0,88,0,122);red.addColorStop(0,'#ffb0ad');red.addColorStop(.48,'#ff5061');red.addColorStop(1,'#b51938');g.fillStyle=red;g.fillRect(86,88,146,34);}
  else g.drawImage(im['hud-life-v53'],86,88);
  g.restore();
 }
 for(let i=0;i<5;i++){
  const fill=clamp((s.fever-i*20)/20);
  if(fill<=0)continue;
  const x=632+i*38;
  g.save();g.beginPath();g.rect(x,93,31*fill,25);g.clip();g.drawImage(im['hud-fever-v53'],x,93);g.restore();
 }
 g.drawImage(im['hud-pause-v53'],506,49);
 text(g,String(Math.round(s.displayScore)).padStart(6,'0'),389,91,53,'#ffffff','center',5);
}

function draw(g,im,poses,s,pads,clock){const t=s.mode==='ready'?clock*.7:s.time,active=s.feverActive,color=i=>active?'#ffd34d':L.colors[i];g.drawImage(cabinetSurface(im['board-lyrics-v29']),0,0,L.W,L.H);
 stageLight(g,t,active);drawHUD(g,im,s,clock);



 if(active){const pulse=Math.exp(-beatPhase(t)*6),v=pulse*16,lo=Math.floor(v),hi=Math.min(16,lo+1),f=v-lo,alpha=.55+.25*pulse;g.save();g.globalCompositeOperation='lighter';
  // Interpolate pre-rendered glow samples; motion, alpha and sparkle positions stay continuous.
  function sample(key,x,y,w,h,paint){for(const [step,weight]of [[lo,1-f],[hi,f]]){if(weight<=0)continue;g.globalAlpha=alpha*weight;glowLayer(g,key+'-'+step,x,y,w,h,q=>{q.shadowColor='#ffac26';q.shadowBlur=15+12*step/16;paint(q,step/16);},'lighter',true);}}
  sample('fever-hud-ring',530,0,322,225,q=>{q.strokeStyle='#ffd970';q.lineWidth=2.5;q.beginPath();q.roundRect(622,86,196,46,22);q.stroke();});
  for(let k=0;k<8;k++){const phase=(t*1.4+k/8)%1,xx=624+phase*190,yy=85-Math.sin(phase*Math.PI)*16;g.save();g.translate(xx,yy);sample('fever-hud-spark-'+k%2,-86,-86,172,172,(q,p)=>{q.fillStyle=k%2?'#fff2ae':'#ffb326';q.beginPath();q.arc(0,0,1.2+p*1.8,0,7);q.fill();});g.restore();}g.restore();}

 dancer(g,poses,s,t);window.GameLyrics?.draw(g,s);

 if(active){const age=s.time-s.feverStarted;if(age<.65){g.save();g.globalAlpha=(1-age/.65)*.55;g.strokeStyle='#ffdc70';g.lineWidth=3;g.beginPath();g.ellipse(426,423,110+age*320,20+age*44,0,0,Math.PI*2);g.stroke();g.restore()}}

 g.fillStyle='#090f20';g.fillRect(55,604,742,18);
 g.save();g.beginPath();g.roundRect(35,L.laneTop,782,L.hitY-L.laneTop+15,8);g.clip();

 for(let i=0;i<4;i++){


  const hold=s.notes.some(n=>n.lane===i&&n.status==='holding'),p=Math.max(s.pulses[i],hold?.3+.04*Math.sin(t*32):0);

  if(p>.005){g.save();g.globalAlpha=p;const grad=g.createLinearGradient(0,L.hitY-440,0,L.hitY);grad.addColorStop(0,color(i)+'00');grad.addColorStop(1,color(i)+'80');g.fillStyle=grad;g.fillRect(43+i*195,L.hitY-440,181,450);g.restore()}

 }

 for(let i=1;i<4;i++){g.strokeStyle='#080e1d';g.lineWidth=6;g.beginPath();g.moveTo(36+i*195,L.laneTop);g.lineTo(36+i*195,L.hitY);g.stroke();g.strokeStyle='#58678345';g.lineWidth=1;g.stroke()}

 const noteArea=clearNoteTrack(L.renderScale||1);ng.save();

 const speed=(L.hitY-L.spawnY)/L.approach;

 for(const n of s.notes){if(s.mode==='failing'||n.status==='hit'||n.status==='miss'||n.status==='skipped')continue;const raw=L.hitY+(s.time-n.t)*speed,held=n.status==='holding',head=held?L.hitY:raw,tail=L.hitY+(s.time-n.t-n.duration)*speed;if(head<L.spawnY-50||tail>L.hitY+80)continue;

  const x=L.centers[n.lane],col=color(n.lane);

  if(n.duration){const top=Math.max(L.spawnY,tail),h=Math.max(1,head-top),w=104;glowLayer(ng,'hold-note-'+n.lane,x-125,L.spawnY-70,250,L.hitY-L.spawnY+155,ng=>{ng.save();ng.globalAlpha=held?.94:.78;ng.shadowColor=col;ng.shadowBlur=held?20:7;const grad=ng.createLinearGradient(x-w/2,0,x+w/2,0);grad.addColorStop(0,col+'55');grad.addColorStop(.18,col+'c0');grad.addColorStop(.5,col+'80');grad.addColorStop(.82,col+'c0');grad.addColorStop(1,col+'55');box(ng,x-w/2,top,w,h,18,grad,col,2.5);

   ng.beginPath();ng.roundRect(x-w/2+2,top+2,w-4,Math.max(1,h-4),16);ng.clip();ng.fillStyle='#ffffff28';ng.fillRect(x-w/2+9,top+8,3,h);ng.fillStyle='#ffffff12';ng.fillRect(x-10,top,20,h);ng.strokeStyle='#ffffff14';ng.lineWidth=5;for(let yy=top-90;yy<head+90;yy+=100){ng.beginPath();ng.moveTo(x-48,yy+(t*38)%100);ng.lineTo(x+48,yy-48+(t*38)%100);ng.stroke()}ng.restore();

  });}

  if(!held&&window.SONG_CHART.noteMotionBlur){ng.save();const ghost=noteGhost(im['note-'+(active?2:n.lane)]);for(const [age,alpha] of [[.026,.055],[.013,.11]]){ng.globalAlpha=alpha;ng.drawImage(ghost,x-95,head-speed*age-54,190,108);}ng.restore();}
  if(!held)ng.drawImage(noteSprite(im['note-'+(active?2:n.lane)],active),x-95,head-54,190,108);

 }

 ng.restore();drawNoteTrack(g,noteArea);drawMissFragments(g,im,s);combo(g,s,t);

 g.restore();

 glowLayer(g,'hit-line-'+active,0,L.hitY-48,L.W,96,q=>{q.shadowColor=active?'#ffd45a':'#81f7ff';q.shadowBlur=13;box(q,30,L.hitY-4,792,7,3,active?'#fff0bc':'#e4ffff');},'source-over',true);

 for(let i=0;i<4;i++){const p=pads[i],x=L.centers[i];

  // Fixed socket stays attached to the board; only its independent cap compresses.

  box(g,x-91,L.keyY-44,182,112,22,'#050b12','#243b54',3);

  if(active){g.save();g.globalAlpha=.22+.12*Math.sin(t*Math.PI*2/window.SONG_CHART.beat);glowLayer(g,'fever-pad-'+i,x-150,L.keyY-110,300,245,q=>{q.shadowColor='#ffc94d';q.shadowBlur=23;box(q,x-87,L.keyY-37,174,100,18,'#ffc335');},'source-over',true);g.restore()}

  const press=clamp(p.y/11),dy=press*13,capH=L.keyH*(1-press*.13);

  g.save();g.translate(x,L.keyY);g.transform(1,0,[-.16,-.055,.055,.16][i],1,0,0);g.shadowColor=color(i);const padImage=litPad(g,im[active?'cap-gold-'+i:'cap-'+i],capMeta[i],p.down);
  g.drawImage(padImage,-L.keyW/2-30,dy-capH/2-30*capH/L.keyH,236,180*capH/L.keyH);g.restore();

  if(p.flash>.01){const v=clamp(p.flash)*4,lo=Math.floor(v),hi=Math.min(4,lo+1),f=v-lo;g.save();g.translate(x,L.keyY+dy);for(const[step,weight]of[[lo,1-f],[hi,f]]){if(weight<=0)continue;g.globalAlpha=weight;glowLayer(g,'pad-flash-'+(active?'gold':i)+'-'+step,-170,-130,340,275,q=>{const flash=step/4;q.globalCompositeOperation='lighter';q.globalAlpha=flash*.65;q.strokeStyle=color(i);q.shadowColor=color(i);q.shadowBlur=24;q.lineWidth=3+3*flash;q.beginPath();q.roundRect(-88,-48,176,100,22);q.stroke();q.globalAlpha=flash*.16;box(q,-72,-34,144,54,14,'#eaffff');},'lighter',true);}g.restore();}

 }

 feverFX(g,s,t);if(s.holdBursts?.length)glowLayer(g,'hold-finish',0,L.hitY-320,L.W,460,q=>holdFinishFX(q,s),'lighter');

 // Short elliptical shockwaves, fine streaks and a compact light cross follow hits.

 g.save();g.globalCompositeOperation='lighter';for(const r of s.rings){const q=r.age/.38;g.globalAlpha=(1-q)*.75;g.strokeStyle=r.color;g.lineWidth=3*(1-q)+1;g.beginPath();g.ellipse(r.x,r.y,17+q*66,5+q*15,0,0,Math.PI*2);g.stroke();if(q<.4){g.globalAlpha=(1-q/.4)*.8;g.fillStyle='#fff9d6';g.fillRect(r.x-48,r.y-2,96,3);g.fillRect(r.x-1,r.y-33,2,66)}}g.restore();

 for(const p of s.particles){g.save();g.globalAlpha=clamp(p.life/p.max);g.translate(p.x,p.y);g.rotate(Math.atan2(p.vy,p.vx));g.drawImage(spark(p.color),-p.r-15,-12,30+p.r*3.5,24);g.restore()}

 const age=s.time-s.judgeTime;if(age>=0&&age<.62){g.save();g.translate(426,1479-Math.min(age,.15)*70);const z=1+Math.exp(-age*21)*.18+Math.max(0,1-(s.time-(s.holdCompleteTime??-10))/.16)*.14;g.scale(z,z);g.globalAlpha=clamp((.62-age)*6);contain(g,im['judge-'+s.judge.toLowerCase()],0,0,400,147);g.restore()}

 window.NeonBorder.draw(g,s);

 const danger=s.hp<=window.RhythmRules.config.lowHealth&&(s.mode==='playing'||s.mode==='paused');if(danger){const alpha=.42+.16*Math.sin(t*6);g.save();g.strokeStyle=`rgba(255,43,71,${alpha})`;g.shadowColor='#ff234c';g.shadowBlur=30;g.lineWidth=12;g.beginPath();g.roundRect(9,9,834,L.H-18,38);g.stroke();g.restore();for(const[x1,x2]of [[0,70],[852,782]]){const gr=g.createLinearGradient(x1,0,x2,0);gr.addColorStop(0,`rgba(228,12,45,${alpha*.35})`);gr.addColorStop(1,'#df123000');g.fillStyle=gr;g.fillRect(Math.min(x1,x2),0,70,L.H)}}

 window.renderInfo={fever:active,noteSkins:Array(4).fill(active?'gold':null).map((x,i)=>x||i),keySkins:Array(4).fill(active?'gold':null).map((x,i)=>x||i),lowHealth:danger,padBounds:L.centers.map(x=>({x:x-101,y:L.keyY-L.keyH/2-12,w:202,h:L.keyH+32})),timerVisible:false,lyricsBounds:{x:62,y:487,w:728,h:80},laneTop:L.laneTop,logicalHeight:L.H,noteStyle:'original-sprite',approach:L.approach,spawnFade:true,holdFinishEffects:(s.holdBursts??[]).length,scoreCenter:[386,81],separateCaps:true,sourceMargins:capMeta.map(m=>m.clearMargin),independentFeverCaps:true,capSkews:[-.16,-.055,.055,.16],feverFX:active,holdHeadHidden:true};

}

window.CabinetRenderer={draw,onCombo,moves,prepare,onHit,onMiss};window.GameViewport.fit();

})();

