/* Temporary native-damage adapter for the user's Death Mark drawing. */
(()=>{'use strict';const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),eo=p=>1-Math.pow(1-p,3);
const impactTime=.3*.4*(1-Math.cbrt(.5));
const slashScale=1.3;
const markScale=age=>1-.04*(1-Math.cos(Math.max(0,age-.3)*Math.PI*2/1.8))/2;
const heard=new WeakMap();for(const n of ['refMark','refMarkSlash','refMarkHit'])SFX.preloadSample(n);
function burstSound(m){const game=G;SFX.sample('refMarkSlash',.28);(G.skq||(G.skq=[])).push({t:impactTime,fn:()=>{if(G===game)SFX.sample('refMarkHit',.48);}});}
const seal=new Image();seal.src=new URL('assets/ghost-curse-eye-v1.png',document.currentScript.src).href;
const sealReady=seal.decode().catch(e=>console.warn('Curse seal image',e));
const colors=['#b9b6b2','#d95d3b','#428ed0','#8acde2','#d0ac4b','#6fb59e','#9f7951','#8ca94c','#eadcaf','#794b8e'];
const sealCache=new Map();
// Prepare the reference image's pixel data outside the game's rendering thread.
// Keep the browser's own 256px downsample so every platform uses its original edges.
const preparedSeals=new Map();
function buildSealColors({data:{image,colors}}) {
  try {
    const w=256,h=Math.round(256*image.height/image.width),canvas=new OffscreenCanvas(w,h);
    const g=canvas.getContext('2d');
    g.drawImage(image,0,0,w,h);image.close();
    const base=g.getImageData(0,0,w,h).data,buffers=[];
    for(let el=0;el<9;el++){
      const rgb=[1,3,5].map(i=>parseInt(colors[el].slice(i,i+2),16));
      const table=new Uint8ClampedArray(766*3);
      for(let sum=0;sum<=765;sum++){
        const light=sum/765,t=Math.max(0,Math.min(1,(light-.68)/.32));
        for(let j=0;j<3;j++)table[sum*3+j]=el===0?Math.round(light*255):light>.68?rgb[j]*(1-t)+255*t:rgb[j]*(.28+.72*light/.68);
      }
      const data=new Uint8ClampedArray(base);
      for(let i=0;i<data.length;i+=4)if(data[i+3]){
        const k=(data[i]+data[i+1]+data[i+2])*3;
        data[i]=table[k];data[i+1]=table[k+1];data[i+2]=table[k+2];
      }
      buffers.push(data.buffer);
    }
    self.postMessage({w,h,buffers},buffers);
  }catch{self.postMessage(null)}
}
async function prepareSealColors() {
  if(!seal.naturalWidth||typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function')return;
  let worker,url,bitmap;
  try{
    const h=Math.round(256*seal.height/seal.width);
    bitmap=await createImageBitmap(seal);
    const source='self.onmessage='+buildSealColors.toString()+';';
    url=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));worker=new Worker(url);
    const done=()=>{worker.terminate();URL.revokeObjectURL(url);};
    worker.onerror=done;
    worker.onmessage=({data})=>{
      try{
        if(data?.w!==256||data.h!==h||data.buffers?.length!==9)return;
        for(let el=0;el<9;el++)if(!sealCache.has(el))preparedSeals.set(el,new ImageData(new Uint8ClampedArray(data.buffers[el]),data.w,data.h));
      }finally{done();}
    };
    worker.postMessage({image:bitmap,colors},[bitmap]);bitmap=null;
  }catch{bitmap?.close();worker?.terminate();if(url)URL.revokeObjectURL(url);}
}
sealReady.then(prepareSealColors);

function sealFor(el){el=el|0;if(el===9)return seal;if(sealCache.has(el))return sealCache.get(el);if(!seal.naturalWidth)return seal;const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*seal.height/seal.width);const g=c.getContext('2d');
 const prepared=preparedSeals.get(el);
 if(prepared){g.putImageData(prepared,0,0);preparedSeals.delete(el);sealCache.set(el,c);return c;}
 g.drawImage(seal,0,0,c.width,c.height);const pixels=g.getImageData(0,0,c.width,c.height),d=pixels.data,h=colors[el]||colors[0],rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const light=(d[i]+d[i+1]+d[i+2])/765;if(el===0){d[i]=d[i+1]=d[i+2]=Math.round(light*255);continue;}for(let j=0;j<3;j++){const t=clamp((light-.68)/.32);d[i+j]=light>.68?rgb[j]*(1-t)+255*t:rgb[j]*(.28+.72*light/.68);}}g.putImageData(pixels,0,0);sealCache.set(el,c);return c;}

function drawMark(m,age){
 if(!seal.complete||!seal.naturalWidth)return;
 const sprite=SPR.mobs[m.vis||m.type],height=sprite?.h||42,size=clamp(height*.82,32,46);
 const open=age<.3?clamp(1-Math.exp(-age*18)*Math.cos(age*26),0,1.12):1;
 const fade=1,x=m.x,y=m.y-height*.45,accent=colors[m._markElement||0];

 ctx.save();ctx.translate(x,y);
 if(age<.24){const p=age/.24,e=eo(p);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-p)*(1-p)*.72;ctx.fillStyle=accent;ctx.beginPath();ctx.ellipse(0,0,size*(.23+.38*e),size*(.12+.19*e),-.2,0,TAU);ctx.fill();ctx.globalAlpha=(1-p)*.8;ctx.strokeStyle=accent;ctx.lineWidth=2.4*(1-p)+.5;ctx.beginPath();ctx.ellipse(0,0,size*(.26+.4*e),size*(.14+.25*e),-.2,0,TAU);ctx.stroke();for(let i=0;i<6;i++){const a=i*TAU/6+.2,r=size*(.22+.42*e),k=size*.075*(1-p);ctx.fillStyle=accent;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+k*2),Math.sin(a)*(r+k*2));ctx.lineTo(Math.cos(a)*r-Math.sin(a)*k,Math.sin(a)*r+Math.cos(a)*k);ctx.lineTo(Math.cos(a)*r+Math.sin(a)*k,Math.sin(a)*r-Math.cos(a)*k);ctx.closePath();ctx.fill();}}
 const breathe=markScale(age);ctx.scale(open*breathe,open*breathe);
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade*.96;
 // The eye gently returns to its original size; pressure stays independent.
 const eye=sealFor(m._markElement||0);ctx.drawImage(eye,eye.width*.125,eye.height*.125,eye.width*.75,eye.height*.75,-size/2,-size/2,size,size);
 if(age<.28){const p=age/.28;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-p)*.65;ctx.strokeStyle=accent;ctx.lineWidth=1.5*(1-p)+.5;for(let i=0;i<10;i++){const a=i*TAU/10,r=size*(.4+p*.5),r2=r+size*.18*(1-p);ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);ctx.stroke();}}
ctx.restore();
}

function cast(s,t){if(t<0||t>=.6)return;const pressure=s.markPressure||(s.markPressure={x:s.source.x,y:s.source.y,R:s.R||trange(s.source),warp:true});window.WDSkillVFX?.markPressure(pressure,t);const p=t/.6;ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-p)*.8;ctx.strokeStyle=colors[s.source.el||0];ctx.lineWidth=6*(1-p);ctx.beginPath();ctx.arc(s.T.x,s.T.y-12,eo(p)*(s.R||trange(s.source)),0,TAU);ctx.stroke();ctx.restore();}
function finishShape(b,t){if(t<0||t>=impactTime+.32)return;const q=clamp((t-impactTime)/.32),e=eo(q),accent=colors[b.el||0];if(t>=impactTime){ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-q)**2*.38;ctx.fillStyle=accent;ctx.beginPath();ctx.ellipse(b.x,b.y,10+e*28,6+e*14,0,0,TAU);ctx.fill();ctx.globalAlpha=(1-q)**2*.42;ctx.strokeStyle=accent;ctx.lineWidth=2*(1-q)+.4;ctx.beginPath();ctx.ellipse(b.x,b.y,10+e*32,7+e*17,0,0,TAU);ctx.stroke();ctx.restore();}if(t>=.3)return;const p=t/.3,x=b.x,y=b.y,ang=-.8,len=150,dx=Math.cos(ang),dy=Math.sin(ang),h=len/2;
 const ax=x-dx*h,ay=y-dy*h,bx=x+dx*h,by=y+dy*h,cx=x,cy=y,B=u=>[(1-u)**2*ax+2*(1-u)*u*cx+u*u*bx,(1-u)**2*ay+2*(1-u)*u*cy+u*u*by];
 // Filled ribbon geometry and timing from the attached effect pack's slash().
 const N=26,h2=eo(clamp(p/.4)),t2=p<.18?0:eo((p-.18)/.82)*.985,a=1-clamp((p-.6)/.4);
 const rb=k=>{const L=[],R=[];for(let i=0;i<=N;i++){const u=t2+(h2-t2)*i/N,[px,py]=B(u),[qx,qy]=B(Math.min(1,u+.01)),d=Math.hypot(qx-px,qy-py)||1,tx=-(qy-py)/d,ty=(qx-px)/d,s=i/N,w=k*Math.pow(Math.sin(Math.PI*Math.pow(s,.75)),1.4);L.push([px+tx*w,py+ty*w]);R.push([px-tx*w,py-ty*w]);}ctx.beginPath();L.concat(R.reverse()).forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();};
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.fillStyle=accent;ctx.globalAlpha=a*.2;rb(8);ctx.fill();ctx.globalAlpha=a*.9;rb(3.4);ctx.fill();ctx.fillStyle='#fff';ctx.globalAlpha=a;rb(1.3);ctx.fill();
 const[hx,hy]=B(h2),g=ctx.createRadialGradient(hx,hy,0,hx,hy,20);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,20,0,TAU);ctx.fill();ctx.restore();}
function finish(b,t){ctx.save();ctx.translate(b.x,b.y);ctx.scale(slashScale,slashScale);ctx.translate(-b.x,-b.y);try{return finishShape(b,t);}finally{ctx.restore();}}
window.WDTempGhostMark={source:'사용자 시안 상단 2번 · 보라색 눈 낙인',temporary:false,slashScale,markScale,ready:sealReady,asset:seal,sealFor,colors,impactTime,burstSound,draw(m){if(m._markCutVisual)m=Object.assign(Object.create(m),{_markVisualBorn:m._markCutVisual.born,_markElement:m._markCutVisual.el});if(m._markVisualBorn==null)m._markVisualBorn=G.t;const age=G.t-m._markVisualBorn;if(age<0)return;if(m._markAudioBorn!==m._markVisualBorn){m._markAudioBorn=m._markVisualBorn;let group=heard.get(G);if(!group){group=new Set();heard.set(G,group);}if(!group.has(m._markVisualBorn)){group.add(m._markVisualBorn);if(group.size>600)group.delete(group.values().next().value);SFX.sample('refMark',.32);}}drawMark(m,age);},cast,finish};
})();
