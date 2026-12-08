/* V1 spring motion/audio applied to native item acquisition, without the reference demo canvas. */
(()=>{'use strict';
const W=360,H=200,CY=100,VI='#9b5cff',AM='#ffc21a',BIG=3000;
const cl=v=>Math.max(0,Math.min(1,v)),out=v=>1-Math.pow(1-cl(v),3);
const E=v=>v<=0?0:1-Math.exp(-8.5*v)*Math.cos(22*v);
let NAME='획득했습니다',BREATH=1,C,M;
function env(t,d,v,a){const g=C.createGain();a=a||.006;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(M);return g}
function tone(t,d,f0,f1,v,ty,a){const o=C.createOscillator();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);o.connect(env(t,d,v,a));o.start(t);o.stop(t+d+.05)}
function nz(t,d,f0,f1,v,ty,a){const b=C.createBuffer(1,Math.ceil(C.sampleRate*d),C.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const s=C.createBufferSource();s.buffer=b;const f=C.createBiquadFilter();f.type=ty;f.Q.value=1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(f);f.connect(env(t,d,v,a));s.start(t)}
const whoosh=(t,v)=>nz(t,.22,500,5500,v||.3,'bandpass',.08);
const boing=t=>{tone(t,.1,300,560,.22,'sine',.005);tone(t+.1,.1,560,380,.2,'sine',.005);tone(t+.2,.12,380,450,.16,'sine',.005)};
const thump=(t,v)=>{tone(t,.35,130,48,v,'sine');nz(t,.12,2500,300,v*.4,'lowpass')};
const pop=(t,f)=>tone(t,.09,f,f*1.7,.2,'sine',.004);
const shim=(t,v)=>[1568,1976,2349,2637].forEach((f,i)=>tone(t+i*.05,.16,f,f,v,'triangle',.005));

function sound({context,output}){
 if(!context||!output)return false;C=context;const bus=C.createGain();bus.gain.value=.432;bus.connect(output);M=bus;const t=C.currentTime+.01;
 whoosh(t);boing(t+.24);thump(t+.35,.55);pop(t+.38,900);
 for(let p=0;p<[...NAME].length;p++)pop(t+.4+p*.035,430+p*80);
 shim(t+.78,.1);setTimeout(()=>bus.disconnect(),3000);return true;
}
// Native compositor animations: no 20/30fps canvas loop or repeated size reads.
function mount(el,o){
 if(!o?.paid)return null;el.classList.add('acq-paid-spring');const band=el.querySelector('.acq-band');if(!band)return()=>el.classList.remove('acq-paid-spring');
 const effects=document.createElement('div');effects.className='acq-paid-effects';effects.setAttribute('aria-hidden','true');
 effects.innerHTML='<i class="paid-glint"></i>'+Array.from({length:4},(_,i)=>'<i class="paid-star paid-star-'+i+'" style="--p:'+i+'"></i>').join('');band.appendChild(effects);
 let stopped=false;return()=>{if(stopped)return;stopped=true;effects.remove();el.classList.remove('acq-paid-spring');};
}
window.WDPaidAcquire={mount,sound,spring:E};
})();
