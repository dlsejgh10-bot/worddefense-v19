/* Word Defense • Canvas 2D. World coordinates are logical pixels. */
(() => {
  'use strict';
  const names = [
    ['백섬', '먹빛 단층', '뇌광 일선', '유리 파단'],
    ['비명의 파문', '백안 개방', '까마귀 장막', '가시 왕관'],
    ['핏빛 봉인', '사신의 갈고리', '심판의 눈', '흑장미 처형'],
    ['황금 서약', '비취 새순', '별빛 직조', '강철 문장']
  ];
  const families = ['직선 베기', '범위 공포', '죽음의 낙인', '주변 버프'];
  const palettes = [
    ['#85efff','#fcffff'],['#f56c72','#ffe8d8'],['#81a2ff','#e9ffff'],['#8ce4e7','#fff6e4'],
    ['#ab73ee','#f0d6ff'],['#ab9bcd','#fff1fa'],['#779acf','#cde8ff'],['#eb658c','#ffd6e6'],
    ['#ef4969','#ffdbb8'],['#c279ff','#f6e7fe'],['#dd9950','#fff1a8'],['#e25f96','#ffd7e5'],
    ['#e7ad55','#fff1b1'],['#54d8a7','#d5ffcf'],['#90b6ff','#e6f7ff'],['#6db7e8','#d9f8ff']
  ];
  const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x)), out=x=>1-(1-clamp(x))**3;
  const noise=n=>{const s=Math.sin(n*127.1+33.7)*43758.545; return s-Math.floor(s)};
  function shape(c,pts,color,close=true,w=1){
    if (!pts.length) return;
    c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p);
    if(close){c.closePath(); c.fillStyle=color; c.fill()}else{c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  }
  function oval(c,x,y,rx,ry,col,w=1,start=0,end=tau){
    c.beginPath(); c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,start,end);
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
  }
  function local(c,x,y,fn,a=1){if(a<=0)return;c.save();c.translate(x,y);c.globalAlpha*=clamp(a);fn();c.restore()}
  function flare(c,x,y,r,col){
    if(r<=0)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'aa');g.addColorStop(.28,col+'58');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function star(c,x,y,r,col,stretch=1){
    shape(c,[[x,y-r],[x+r*.17,y-r*.18],[x+r*stretch,y],[x+r*.17,y+r*.18],[x,y+r],[x-r*.17,y+r*.18],[x-r*stretch,y],[x-r*.17,y-r*.18]],col);
  }
  function sparks(c,x,y,t,n,col,seed,speed=1){
    if(t<0||t>.52)return;
    for(let i=0;i<n;i++){const angle=noise(seed+i)*tau, k=(24+noise(i+74)*115)*speed;
      const dx=Math.cos(angle)*k,dy=Math.sin(angle)*k*.7;
      local(c,x+dx*t*2,y+dy*t*2+t*t*35,()=>{
        c.rotate(angle);shape(c,[[-7*speed,0],[0,-1.5],[4,0],[0,1]],col);
      },(1-t/.52)*(0.55+noise(i+11)*.45));
    }
  }
  function blade(c,x0,y0,x1,y1,width,accent,tip){
    const angle=Math.atan2(y1-y0,x1-x0), len=Math.hypot(x1-x0,y1-y0);
    local(c,x0,y0,()=>{c.rotate(angle);
      shape(c,[[0,0],[len*.24,-width*.53],[len*.77,-width*.25],[len,0],[len*.38,width*.68]],accent);
      shape(c,[[len*.06,0],[len*.42,-width*.21],[len*.98,0],[len*.34,width*.23]],tip);
    });
  }
  function slash(c,v,t,o,targets,p){
    const end=targets.at(-1)||{x:o.x+450,y:o.y};
    const x0=o.x+10,y0=o.y-34, x1=end.x+38,y1=end.y-34;
    local(c,x0,y0,()=>{
      c.rotate(Math.atan2(y1-y0,x1-x0));const L=Math.hypot(x1-x0,y1-y0);
      if(t<.27){const a=clamp(t/.22);flare(c,0,0,8+17*a,p[0]);star(c,0,0,12*a,p[1],2.4);return}
      const u=t-.27, frac=out(u/.19), b=L*frac;
      local(c,0,0,()=>{
        if(v===0){blade(c,-18,0,b,0,10,p[0],p[1]); blade(c,6,5,b*.87,5,2,p[0],p[1]);star(c,b,0,13*(1-clamp(u/.45)),p[1],2)}
        if(v===1){ // A solid wedge with torn ink underneath.
          blade(c,-10,0,b,0,28,'#190f1f',p[0]);
          for(let i=0;i<20;i++){const x=b*noise(i+22);
            shape(c,[[x,0],[x+12,3],[x-10-noise(i)*26,4+noise(i+66)*15]],i%4?p[0]:'#221722')}
          blade(c,0,-5,b,-5,3,p[0],p[1]);
        }
        if(v===2){blade(c,0,0,b,0,4,p[0],p[1]);for(let j=-1;j<=1;j+=2){
          const pts=[[0,0]];for(let i=1;i<24;i++)pts.push([b*i/24,j*noise(i+18)*16*Math.sin(i/24*Math.PI)]);pts.push([b,0]);shape(c,pts,p[0],false,2.4)}
          for(let i=1;i<6;i++)star(c,b*i/6,0,6+noise(i)*8,p[1],1.4);
        }
        if(v===3){blade(c,0,0,b,0,3,p[0],p[1]);
          for(let i=0;i<17;i++){const x=b*(i+.4)/17, s=(i%2?1:-1), lift=out(u/.48);
            const y=s*lift*(4+noise(i+6)*16);shape(c,[[x-9,y],[x+8,y-2*s],[x+15,y-s*(10+noise(i)*14)]],i%3?p[0]:p[1]);
          }
        }
      },1-clamp((u-.11)/(v===3?.64:.44)));
    });
    targets.forEach((a,i)=>{const u=t-.28-i*.035;sparks(c,a.x,a.y-32,u,10,p[1],i*12,.73)});
  }
  function eye(c,x,y,s,col,hot){
    local(c,x,y,()=>{c.scale(s,s);c.beginPath();c.moveTo(-15,0);
      c.quadraticCurveTo(0,-14,15,0);c.quadraticCurveTo(0,14,-15,0);c.fillStyle=col;c.fill();
      shape(c,[[0,-6],[3,0],[0,6],[-3,0]],hot)});
  }
  function band(c,r,scale,col,thickness,teeth=0,rot=0){
    const pts=[];const n=teeth?teeth*2:100;
    for(let i=0;i<=n;i++){const a=tau*i/n+rot,rr=r*(teeth&&i%2?.88:1);pts.push([Math.cos(a)*rr,Math.sin(a)*rr*scale])}
    for(let i=n;i>=0;i--){const a=tau*i/n+rot,rr=r*(teeth&&i%2?.88:1)-thickness;pts.push([Math.cos(a)*rr,Math.sin(a)*rr*scale])}
    shape(c,pts,col);
  }
  function fear(c,v,t,o,targets,p,options={}){
    const u=t-.17; if(u<0)return;
    const r=225*out(u/.64);
    local(c,o.x,o.y-8,()=>{
      if(v===0){for(let i=0;i<3;i++){const rad=Math.max(1,r-i*(9+u*12));band(c,rad,.57,i===1?p[1]:p[0],i===0?6:2,24,u*.12)}}
      if(v===1){band(c,r,.59,p[0],3);eye(c,0,-49,1.1+out(u/.25),p[1],'#342643');
        for(let i=0;i<8;i++){const a=i*tau/8;eye(c,Math.cos(a)*r,Math.sin(a)*r*.59,.74,p[0],'#27182f')}}
      if(v===2){if(!options.removeCrows)for(let i=0;i<26;i++){const a=tau*i/26+u*.3,rr=r*(.6+noise(i)*.4),z=7+noise(i+6)*10;
        local(c,Math.cos(a)*rr,Math.sin(a)*rr*.6-u*10,()=>{c.rotate(.35*Math.cos(a));const f=Math.sin(u*12+i)*4;
          shape(c,[[-z,-6-f],[-z*.4,-2],[0,1],[z*.4,-5],[z,-7+f],[z*.6,2],[0,6],[-z*.6,1]],i%4?'#23273e':p[0])})}
        oval(c,0,0,r,.58*r,p[0],1.5,u,u+4.3);
      }
      if(v===3){band(c,r,.57,p[0],4);for(let i=0;i<18;i++){let a=i*tau/18,x=r*Math.cos(a),y=r*.57*Math.sin(a);
        shape(c,[[x-6,y],[x+Math.cos(a)*9,y-12-noise(i)*18],[x+6,y],[x,y+4]],i%3?p[0]:p[1])}}
    },options.markOnly?0:1-clamp((u-.34)/.66));
    targets.forEach((a,i)=>{const hit=fearHit(o,a);if(t<hit)return;const vtime=options.markAge??(t-hit);
      local(c,a.x,a.y-71-Math.sin(vtime*5)*3,()=>{for(const s of [-1,1]){
        shape(c,[[s*3,-5],[s*12,-10],[s*10,-2],[s*4,1]],p[1])}
        shape(c,[[-3,3],[0,7],[3,3]],p[0]);},Math.min(out(vtime/.1),options.markOnly?1:1-clamp((vtime-1)/.38)));
    });
  }
  function fearHit(o,a){const rad=Math.hypot(a.x-o.x,(a.y-o.y)/.57);return .17+.64*(1-Math.cbrt(1-clamp(rad/225)))}
  function glyph(c,v,x,y,z,p){
    local(c,x,y,()=>{c.scale(z,z);
      if(v===0){shape(c,[[0,-15],[12,0],[0,15],[-12,0]],'#3a192c');shape(c,[[0,-15],[12,0],[0,15],[-12,0],[0,-15]],p[0],false,2.6);shape(c,[[-5,-5],[2,-1],[-2,2],[4,7]],p[1],false,2)}
      if(v===1){oval(c,0,-2,10,10,p[0],3,1.1,6.2);shape(c,[[-4,-14],[9,-10],[12,-2],[4,-6]],p[1]);shape(c,[[-1,-1],[-4,14],[2,8]],p[0])}
      if(v===2){shape(c,[[0,-14],[15,10],[-15,10],[0,-14]],p[0],false,2);eye(c,0,2,.68,p[1],'#3b271d')}
      if(v===3){for(let i=0;i<5;i++){c.rotate(tau/5);shape(c,[[0,2],[-7,-6],[0,-15],[5,-7]],p[0])}star(c,0,0,7,p[1])}
    });
  }
  function markHit(v,i){return .77+i*[.09,.14,.055,.105][v]}
  function mark(c,v,t,o,targets,p){
    const wave=clamp((t-.12)/.45);
    local(c,o.x,o.y-7,()=>{band(c,Math.max(1,out(wave)*215),.57,p[0],2.5);},Math.sin(Math.PI*wave)*.82);
    targets.forEach((a,i)=>{
      const age=t-(.23+i*.026), hit=markHit(v,i),k=t-hit;
      if(age>0){const scale=1+.8*(1-out(age/.15));local(c,a.x,a.y-76,()=>{
        flare(c,0,0,21,p[0]);glyph(c,v,0,0,scale,p);
      },out(age/.035)*(1-clamp(k/.18)))}
      if(k<0||k>.55)return;
      local(c,a.x,a.y-34,()=>{const d=out(k/.09);
        if(v===0){blade(c,-27,27,-27+58*d,27-62*d,8,p[0],p[1]);if(k>.065)blade(c,-20,-18,22*d,20*d,4,p[0],p[1])}
        if(v===1){c.rotate(-.72);c.beginPath();c.moveTo(-35,7);c.quadraticCurveTo(-3,-35,40*d,-5);c.quadraticCurveTo(4,-15,-35,7);c.fillStyle=p[1];c.fill();blade(c,-26,14,24*d,-8*d,5,p[0],p[1])}
        if(v===2){blade(c,0,-49,0,44*d,12,p[0],p[1]);star(c,0,-1,15*(1-clamp(k/.4)),p[1],2.3)}
        if(v===3){for(let j=0;j<3;j++) {c.rotate(tau/3);blade(c,-29,-18,21*d,9*d,7,p[0],p[1])}}
      },1-clamp((k-.08)/.28));
      sparks(c,a.x,a.y-30,k,13,p[0],i+v*22);
    });
  }
  function buffHit(o,a){return .2+Math.hypot(a.x-o.x,(a.y-o.y)/.58)/510}
  function buffIcon(c,v,p){
    if(v===0){shape(c,[[-13,4],[-15,-7],[-6,-3],[0,-12],[6,-3],[15,-7],[12,4]],p[0]);shape(c,[[-11,7],[11,7]],p[1],false,2);star(c,0,-1,4,p[1])}
    if(v===1){shape(c,[[0,6],[-12,0],[-14,-10],[-4,-7]],p[0]);shape(c,[[0,3],[4,-10],[15,-13],[11,-2]],p[1]);shape(c,[[0,9],[1,-4]],p[0],false,2)}
    if(v===2){star(c,0,0,13,p[1],.85);star(c,12,-6,4,p[0]);star(c,-10,6,3,p[0])}
    if(v===3){shape(c,[[-12,-9],[0,-12],[12,-9],[10,3],[0,12],[-10,3]],p[0]);shape(c,[[-7,-4],[0,-7],[7,-4],[0,4]],p[1])}
  }
  function buff(c,v,t,o,targets,p){
    const u=t-.2,r=Math.min(223,Math.max(0,u)*510);
    if(u>0)local(c,o.x,o.y-5,()=>{
      band(c,r,.58,p[0],v===3?6:2.5,v===3?6:0);
      if(v===0){band(c,r*.91,.58,p[1],1.7);for(let i=0;i<10;i++){const a=i*tau/10;star(c,Math.cos(a)*r,Math.sin(a)*r*.58,6,p[1])}}
      if(v===1){for(let i=0;i<24;i++){const a=i*tau/24;local(c,Math.cos(a)*r,Math.sin(a)*r*.58,()=>{c.rotate(a);shape(c,[[-5,0],[1,-4],[9,0],[1,3]],p[0])})}}
      if(v===2){const pts=Array.from({length:9},(_,i)=>[Math.cos(i*tau/8)*r,Math.sin(i*tau/8)*r*.58]);shape(c,pts,p[0],false,1.5);for(const [x,y] of pts)star(c,x,y,7,p[1])}
      if(v===3){band(c,r*.83,.58,p[1],2,6)}
    },1-clamp((u-.35)/.43));
    [o,...targets].forEach((a,i)=>{const age=t-buffHit(o,a);if(age<0)return;
      local(c,a.x,a.y-2,()=>{oval(c,0,0,26,7,p[0],2);if(age<.7){for(let j=0;j<7;j++){
        let s=clamp(age/.7),x=(noise(j+i*8)-.5)*50,y=-s*(38+noise(j+15)*25);star(c,x,y,(1-s)*4+1,p[1]);}}},.8*out(age/.08));
      local(c,a.x,a.y-74-5*out(age/.14)+Math.sin(age*4)*1.5,()=>{
        flare(c,0,0,17,p[0]);buffIcon(c,v,p);
      },out(age/.1));
    });
  }
  const renderers=[slash,fear,mark,buff];
  function draw(c,id,t,origin,targets,options={}){
    if(!Number.isInteger(id)||id<0||id>15||t<0||t>2.2)return;
    c.save();c.lineJoin='round';renderers[Math.floor(id/4)](c,id%4,t,origin,targets,options.palette||palettes[id],options);c.restore();
  }
  globalThis.UserSkillFX={names,families,palettes,draw,markHit,buffHit,fearHit,duration:2.2};
})();
