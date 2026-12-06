(()=>{
const T='딜량 2배찬스!',W=360,H=160,DUR=2.15;
const pal=[['#00e5ff','#ffffff','#052a55','#010b1f'],['#ff2bd6','#31f6ff','#2a0652','#0c0120'],['#ffc933','#fff6c2','#3a2600','#0b0700'],['#ff4a1c','#ffd23f','#5c0606','#1a0202'],['#ffb81f','#fff1a8','#4a0d12','#12020a']];
function palette(opt){
 const el=opt.element??window.WDBossTraits?.forMob(window.__wd?.G?.wb?.boss)?.element??9;
 const base=opt.color||(typeof ELEMS!=='undefined'?ELEMS[el]?.color:null)||['#b4b8bf','#ff783d','#459fe7','#9ce7ff','#ffe04f','#8bdbad','#bf955e','#a4ce58','#ffe18c','#ad78df'][el]||'#ad78df';
 const n=parseInt(base.replace('#',''),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255,hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 return[base,hex(r+(255-r)*.7,g+(255-g)*.7,b+(255-b)*.7),hex(r*.25,g*.25,b*.25),hex(r*.065,g*.065,b*.065)];
}

const cl=v=>Math.max(0,Math.min(1,v)),out=v=>1-Math.pow(1-cl(v),3),back=v=>{v=cl(v)-1;return 1+v*v*(2.7*v+1.7)};
const rnd=i=>{const x=Math.sin(i*91.7)*43758.5;return x-Math.floor(x)};
function text(g,k,x,y,s,col,p=pal[k]){g.save();g.translate(x,y);g.scale(s,s);g.transform(1,0,-.18,1,0,0);g.font=typeof canvasFont==='function'?canvasFont(38):"400 38px 'GWTT',sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 if(col){g.fillStyle=col;g.fillText(T,0,0)}else{g.lineWidth=10;g.strokeStyle=p[3];g.strokeText(T,0,4);g.strokeText(T,0,0);g.lineWidth=4;g.strokeStyle=p[0];g.shadowColor=p[0];g.shadowBlur=18;g.strokeText(T,0,0);g.shadowBlur=0;const f=g.createLinearGradient(0,-19,0,19);f.addColorStop(0,'#fff');f.addColorStop(.5,'#fff');f.addColorStop(.55,p[1]);f.addColorStop(1,p[0]);g.fillStyle=f;g.fillText(T,0,0)}g.restore()}
// 좌표계는 360x160, cy=80. 배경은 투명(게임 화면 위에 겹침)
function draw(g,k,t,p=pal[k]){const cy=H/2,all=k===4,a=t-.16,end=out((t-1.85)/.2);
 const open=back((t-.14)/.18)*(1-out((t-1.9)/.18));
 // Keep the battlefield visible: only the announcement band paints its backdrop.
 const sh=a>0&&a<.3?(1-a/.3)*(all?11:7):0;g.translate((rnd(t*997)-.5)*sh,(rnd(t*571)-.5)*sh);
 const h=Math.max(0,39*open);
 if(h>0){const b=g.createLinearGradient(0,cy-h,0,cy+h);b.addColorStop(0,p[3]);b.addColorStop(.5,p[2]);b.addColorStop(1,p[3]);g.save();if(k===3||all){g.translate(W/2,cy);g.rotate(-.07);g.translate(-W/2,-cy)}
  g.fillStyle=b;g.fillRect(-20,cy-h,W+40,h*2);g.save();g.beginPath();g.rect(-20,cy-h,W+40,h*2);g.clip();g.globalCompositeOperation='lighter';
  if(k===2||all){g.save();g.translate(W/2,cy);g.rotate(t*.7);for(let i=0;i<18;i++){g.rotate(Math.PI/9);g.fillStyle='rgba(255,196,40,.2)';g.beginPath();g.moveTo(0,0);g.lineTo(260,-18);g.lineTo(260,18);g.fill()}g.restore()}
  if(k!==2)for(let i=0;i<34;i++){const x=((rnd(i)*W-t*(500+rnd(i+9)*700))%(W+140)+W+140)%(W+140)-70;g.fillStyle=i%3?p[0]:p[1];g.globalAlpha=.18+rnd(i+3)*.4;g.fillRect(x,cy-h+rnd(i+5)*h*2,20+rnd(i+7)*70,1+rnd(i+2)*2)}
  g.restore();g.shadowColor=p[0];g.shadowBlur=14;g.fillStyle=p[0];g.fillRect(-20,cy-h-2,W+40,3);g.fillRect(-20,cy+h-1,W+40,3);g.restore()}
 g.globalCompositeOperation='lighter';
 if(t<.34){const x=out(t/.12)*(W+40);g.globalAlpha=1-cl((t-.14)/.2);g.shadowColor=p[0];g.shadowBlur=24;g.fillStyle='#fff';g.beginPath();g.moveTo(0,cy);g.lineTo(x*.7,cy-5);g.lineTo(x,cy);g.lineTo(x*.7,cy+5);g.fill();g.shadowBlur=0;g.globalAlpha=1}
 if((k===0||all)&&a>0&&t<1.9){g.strokeStyle=all?'#9ef6ff':p[1];g.shadowColor='#00e5ff';g.shadowBlur=10;g.lineWidth=1.5;for(let j=0;j<4;j++){const s=Math.floor(t*16)*7+j*31;let x=rnd(s)*W,y=j%2?cy+42:cy-42;g.beginPath();g.moveTo(x,y);for(let i=1;i<7;i++)g.lineTo(x+i*13,y+(rnd(s+i)-.5)*24);g.stroke()}g.shadowBlur=0}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(a>0&&t<2.05){let x=W/2,s=1+Math.sin(Math.max(0,a-.25)*14)*.025;
  if(k===2||all)s*=a<.14?3-2*out(a/.14):1;else if(k===3)x-=(1-back(a/.22))*340;else x+=(1-back(a/.2))*340;
  x+=end*(k===3?420:-420);g.globalAlpha=1-end;
  if((k===1||all)&&(a<.3||(t%.55)<.09)){g.globalCompositeOperation='lighter';text(g,k,x-6,cy,s,'#ff2bd6',p);text(g,k,x+6,cy+2,s,'#31f6ff',p);g.globalCompositeOperation='source-over'}
  text(g,k,x,cy,s,undefined,p);
  const sw=((a-.35)%.8)/.4;if(a>.35&&sw<1){g.save();g.beginPath();const sx=x-130+sw*260;g.moveTo(sx,cy-22);g.lineTo(sx+16,cy-22);g.lineTo(sx+4,cy+22);g.lineTo(sx-12,cy+22);g.clip();text(g,k,x,cy,s,'#fff',p);g.restore()}g.globalAlpha=1}
 const fl=a>0&&a<.16?(1-a/.16)*.7:0;if(fl){g.fillStyle='rgba(255,255,255,'+fl+')';g.fillRect(-20,-400,W+40,960)}}
let C,M;
function env(t,d,v){const g=C.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(M);return g}
function tone(t,d,f0,f1,v,type){const o=C.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);o.connect(env(t,d,v));o.start(t);o.stop(t+d+.02)}
function noise(t,d,f0,f1,v,type){const b=C.createBuffer(1,Math.ceil(C.sampleRate*d),C.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=C.createBufferSource();s.buffer=b;const f=C.createBiquadFilter();f.type=type;f.Q.value=1.2;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(f);f.connect(env(t,d,v));s.start(t)}
function sound(k){
 if(!C){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();const c=C.createDynamicsCompressor();c.connect(C.destination);M=C.createGain();M.gain.value=.6;M.connect(c)}
 C.resume();const t=C.currentTime+.01,h=t+.16,all=k===4;
 noise(t,.16,600,9000,.8,'bandpass');tone(h,.45,160,38,1,'sine');noise(h,.22,3000,200,.7,'lowpass');
 if(k===0||all){for(let i=0;i<9;i++)noise(h+i*.035,.03,5000+Math.random()*4000,3000,all?.25:.5,'highpass');tone(h,.35,2400,500,.12,'sawtooth')}
 if(k===1||all)[220,880,330,1320,440,1760].forEach((f,i)=>tone(h+i*.045,.04,f,f*1.02,all?.1:.22,'square'));
 if(k===2||all){[523,659,784,1047,1319].forEach((f,i)=>{tone(h+.05+i*.06,.5,f,f,.22,'triangle');tone(h+.05+i*.06,.3,f*2,f*2,.07,'sine')});noise(h+.1,.8,7000,9000,.18,'highpass')}
 if(k===3||all){noise(h,.9,1400,250,all?.45:.7,'lowpass');tone(h,.5,90,220,.25,'sawtooth')}
 noise(t+1.85,.2,7000,500,.45,'bandpass')}

let itemContext=null,itemAt=-Infinity;
function itemChime(opt={}){
 const ac=opt.context||window.__wdAudio;if(!ac||ac.state==='closed')return false;
 if(ac!==itemContext){itemContext=ac;itemAt=-Infinity;}if(ac.currentTime-itemAt<.12)return true;itemAt=ac.currentTime;
 const mix=ac.createGain();mix.gain.value=.6*Math.pow(10,-3/20);mix.connect(opt.output||ac.destination);const at=ac.currentTime+.01;
 [523,659,784,1047,1319].forEach((f,i)=>{
  for(const [harmonic,level,duration,type]of [[1,.22,.5,'triangle'],[2,.07,.3,'sine']]){
   const o=ac.createOscillator(),g=ac.createGain(),t=at+.05+i*.06;o.type=type;o.frequency.value=f*harmonic;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(mix);o.start(t);o.stop(t+duration+.02);o.onended=()=>{o.disconnect();g.disconnect();if(i===4&&harmonic===1)mix.disconnect();};
  }
 });return true;
}

let cur=null;
// WDFever.play(0~4) : 게임 화면 위에 1번 재생. 터치를 막지 않음
window.WDFever={itemChime,stop(){cur?.();},play(k=3,opt={}){
 if(cur)cur();const c=document.createElement('canvas'),d=Math.min(2,window.devicePixelRatio||1),vw=innerWidth,vh=innerHeight;
 c.width=vw*d;c.height=vh*d;c.style.cssText='position:fixed;left:0;top:0;width:'+vw+'px;height:'+vh+'px;pointer-events:none;z-index:14';
 document.body.appendChild(c);const g=c.getContext('2d'),r=document.getElementById('c')?.getBoundingClientRect()||{left:0,top:0,width:vw,height:vh},sc=Math.min(r.width,600)/W,p=palette(opt),cx=opt.anchor?.x??r.left+r.width/2,cy=opt.anchor?.y??r.top+r.height*(opt.y??.75);let raf,t0=null;
 if(opt.sound!==false)try{sound(k)}catch(e){}
 const stop=()=>{cancelAnimationFrame(raf);c.remove();cur=null};cur=stop;
 raf=requestAnimationFrame(function f(n){if(t0===null)t0=n;const t=(n-t0)/1000;if(t>=DUR||document.hidden||(opt.isActive&&!opt.isActive()))return stop();
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(d*sc,0,0,d*sc,d*(cx-W*sc/2),d*(cy-H*sc/2));draw(g,k,t,p);raf=requestAnimationFrame(f)});return stop;}};
})();
