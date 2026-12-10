/* User-selected visual B from 연쇄번개 시안 3종.html. No audio, damage or CC changes. */
(()=>{
 'use strict';
 const fx=window.WDElementFX,TAU=Math.PI*2,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-cl(x))**3;
 const Y1=[255,244,190],Y2=[255,226,122],rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
 const GS={};/* 12/10 perf: 무거울 때(combat/lite-mode.js)는 빛을 매번 새로 만들지 않고 미리 그린 동그란 빛을 늘려 붙임 */
 function glow(c,x,y,r,col,a){if(r<=0||a<=0)return;if(window.WDLITE){const k=col[0]+','+col[1]+','+col[2];let s=GS[k];if(!s){s=document.createElement('canvas');s.width=s.height=64;const g2=s.getContext('2d'),gg=g2.createRadialGradient(32,32,0,32,32,32);gg.addColorStop(0,rgba(col,1));gg.addColorStop(1,rgba(col,0));g2.fillStyle=gg;g2.fillRect(0,0,64,64);GS[k]=s;}const ga=c.globalAlpha;c.globalAlpha=ga*Math.min(1,a);c.drawImage(s,x-r,y-r,r*2,r*2);c.globalAlpha=ga;return;}const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,Math.min(1,a)));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
 function points(x1,y1,x2,y2,seed){let pts=[[x1,y1],[x2,y2]],d=Math.hypot(x2-x1,y2-y1)*.1;for(let it=0;it<4;it++){const next=[];for(let j=0;j<pts.length-1;j++){const a=pts[j],b=pts[j+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,o=(hsh(seed+it*71+j*13)-.5)*d;next.push(a,[(a[0]+b[0])/2-dy/L*o,(a[1]+b[1])/2+dx/L*o]);}next.push(pts.at(-1));pts=next;d*=.55;}return pts;}
 function bolt(c,A,B,age,seed,density=1){if(age<0||age>=.32)return;const p=age/.32,a=1-cl((p-.45)/.55),pts=points(A.x,A.y,B.x,B.y,seed+Math.floor(age/.07)*117),n=Math.max(2,Math.ceil(pts.length*cl(age/.05)));c.save();c.globalCompositeOperation='lighter';c.lineJoin=c.lineCap='round';for(const[w,col,alpha,soft]of [[7,Y2,.1,true],[3.4,Y2,.3,true],[1.8,Y1,1,false]]){c.lineWidth=w;c.strokeStyle=rgba(col,alpha*a*(soft?density:1));c.beginPath();for(let i=0;i<n;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);c.stroke();}glow(c,B.x,B.y,16,Y2,.35*a*density);c.restore();}
 function node(c,x,y,age,seed=1){if(age<0||age>=.9)return;c.save();c.globalCompositeOperation='lighter';if(age<.4){const p=age/.4,k=1-p;glow(c,x,y,22*(.6+.4*k),Y2,.5*k);glow(c,x,y,8,Y1,.8*k);c.strokeStyle=rgba(Y1,.4*k);c.lineWidth=1.1;c.beginPath();c.arc(x,y,5+ease(p)*16,0,TAU);c.stroke();}for(let i=0;i<4;i++){const life=.5+hsh(seed+i*7)*.4;if(age>=life)continue;const vx=(hsh(seed+i*17)-.5)*50,vy=-12-hsh(seed+i*23)*24,move=(1-Math.exp(-1.2*age))/1.2;glow(c,x+(hsh(seed+i*31)-.5)*10+vx*move,y+(hsh(seed+i*37)-.5)*10+vy*move,(1.5+hsh(seed+i*41)*.9)*3,i%2?Y1:Y2,.8*(1-age/life));}c.restore();}
 fx.drawChainB=bolt;fx.drawChainBNode=node;fx.chainSelection='B · 소프트 글로우';fx.chainBWidths=[7,3.4,1.8];
 const contact=fx.drawContact;fx.drawContact=function(c,el,x,y,t,seed){if(el===4)return node(c,x,y,t,seed);return contact.apply(this,arguments);};
 let nodeSeen=new Set();
 const rawNode=node;
 function onceNode(c,x,y,age,seed){if(age<0||age>=.9)return;const k=Math.round(x/8)+':'+Math.round(y/8);if(nodeSeen.has(k))return;nodeSeen.add(k);rawNode(c,x,y,age,seed);}
 fx.drawContact=function(c,el,x,y,t,seed){if(el===4)return onceNode(c,x,y,t,seed);return contact.apply(this,arguments);};
 drawCh13=function(){
  const now=nowMs();CHS13.length=0;nodeSeen=new Set();const groups=new Map();
  CH13=CH13.filter(link=>{const age=link.fq!=null?link.fq*.32:(now-link.t0)/1000;if(age>=.97)return false;if(age<0)return true;
   const A={x:link.a?.x??link.x0,y:link.a?mobCY13(link.a):link.y0},B={x:link.b?.x??link.x1,y:link.b?mobCY13(link.b):link.y1};
   const ids=[Math.round(A.x/6)+':'+Math.round(A.y/6),Math.round(B.x/6)+':'+Math.round(B.y/6)].sort(),key=ids.join('|'),old=groups.get(key);
   if(old){old.count++;if(age<old.age)Object.assign(old,{link,age,A,B});}else groups.set(key,{link,age,A,B,count:1});return true;
  });
  for(const {link,age,A,B,count}of groups.values()){
   bolt(ctx,A,B,age,link.sd,1/Math.sqrt(count));onceNode(ctx,B.x,B.y,age-.07,link.sd);if(link.hop===0)onceNode(ctx,A.x,A.y,age,link.sd+11);
  }
  fx.chainBDiagnostics={links:CH13.length,drawnLinks:groups.size,nodes:nodeSeen.size};
 };
 Object.assign(window.__wd,{drawCh13});
})();
