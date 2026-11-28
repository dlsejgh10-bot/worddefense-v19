/* Canvas 2D combat FX. Coordinates use the feet of each actor as the origin. */
(() => {
  'use strict';
  const families=['직선 베기','범위 공포','죽음의 낙인','주변 버프'];
  const names=[['백섬','먹빛 단층','뇌광 일선','유리 파단'],['비명의 파문','백안 개방','까마귀 장막','가시 왕관'],['핏빛 봉인','사신의 갈고리','심판의 눈','흑장미 처형'],['황금 서약','비취 새순','별빛 직조','강철 문장']];
  // Shadow, saturated body, illuminated edge, hot core.
  const palettes=[
    ['#16385b','#2478b9','#69eaff','#efffff'],['#1d111f','#9b2640','#ff5557','#ffdda5'],
    ['#2c2360','#5955d5','#93acff','#fcfbff'],['#123c51','#157d91','#83fff0','#fff7ce'],
    ['#23112e','#642879','#c65de6','#ffdcff'],['#25152c','#773a64','#e8a3ca','#fff1de'],
    ['#111927','#3e476f','#89a5de','#e2edff'],['#2a121e','#642441','#dc4974','#ffdec5'],
    ['#40152b','#a12043','#ff4e67','#fff0c0'],['#251535','#68278d','#c475ff','#f6deff'],
    ['#3b2519','#a9581e','#ffbd57','#fffae4'],['#32152e','#802750','#ef638c','#ffe0ca'],
    ['#5c3520','#be772b','#ffcf66','#fff6d2'],['#133e36','#227b52','#72e7a2','#e8ffbf'],
    ['#27234b','#5b56a4','#9ec8ff','#fff4de'],['#17384a','#2b6f91','#7de2f0','#e8ffff']
  ];
  const TAU=2*Math.PI, clamp=x=>Math.max(0,Math.min(1,x)), ease=x=>1-(1-clamp(x))**3;
  const rnd=n=>{const v=Math.sin(n*78.233+13.7)*43758.5453;return v-Math.floor(v)};
  const fade=(age,hold,tail)=>age<0?0:1-clamp((age-hold)/tail);
  const paths=new Map();
  function ink(c,data,fill,edge,width=1){
    if(!paths.has(data))paths.set(data,new Path2D(data));
    const path=paths.get(data);
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path)}
  }
  function at(c,x,y,opacity,fn){if(opacity<=0)return;c.save();c.translate(x,y);c.globalAlpha*=clamp(opacity);fn();c.restore()}
  function poly(c,points,fill,edge,width=1){
    c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function ramp(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([a,k])=>g.addColorStop(a,k));return g}
  function glow(c,x,y,w,h,color,intensity=1){
    at(c,x,y,intensity,()=>{c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color+'ce');g.addColorStop(.35,color+'75');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(-1,-1,2,2)});
  }
  function flash(c,x,y,r,p,tilt=0){
    at(c,x,y,1,()=>{c.rotate(tilt);glow(c,0,0,r*1.5,r,p[2],.7);
      c.scale(r/24,r/24);ink(c,'M-34 0 Q-5 -2 -2 -5 L0 -23 Q2 -4 5 -2 L34 0 Q4 2 2 5 L0 23 Q-2 3 -6 2 Z',p[3])});
  }
  function flareBits(c,x,y,age,p,seed,count=15,range=65){
    at(c,x,y,fade(age,.07,.40),()=>{for(let i=0;i<count;i++){
      const a=rnd(seed+i)*TAU, d=(.15+rnd(i+62)*.85)*range*ease(age/.45);
      at(c,Math.cos(a)*d,Math.sin(a)*d*.8+age*age*45,1,()=>{c.rotate(a);const l=3+rnd(i+11)*14;
        poly(c,[[-l,0],[1,-1.8],[4,0],[1,1.5]],i%3?p[2]:p[3])});
    }});
  }
  function ellipse(c,x,y,w,h,color,width,start=0,end=TAU){
    if(w<=0||h<=0)return;c.beginPath();c.ellipse(x,y,w,h,0,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  // Filled, tapering curved band, defined by its centerline and thickness along it.
  function ribbon(c,curve,half,fill,steps=32){
    const above=[],below=[];
    for(let i=0;i<=steps;i++){
      const u=i/steps,[x,y]=curve(u),a=curve(Math.max(0,u-.005)),b=curve(Math.min(1,u+.005));
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,k=half(u)/len;
      above.push([x-dy*k,y+dx*k]);below.push([x+dy*k,y-dx*k]);
    }poly(c,above.concat(below.reverse()),fill);
  }
  function crescent(c,x,y,angle,sx,sy,p){
    at(c,x,y,1,()=>{c.rotate(angle);c.scale(sx,sy);
      ink(c,'M-63 20 C-45 -33 11 -51 65 -23 C16 -39 -25 -16 -63 20Z',p[1]);
      ink(c,'M-63 20 C-38 -25 18 -46 65 -23 C17 -40 -30 -18 -63 20Z',p[2]);
      ink(c,'M-58 15 Q-6 -45 58 -26 Q0 -43 -58 15Z',p[3])});
  }
  const markHit=(v,i)=>.77+i*[.09,.14,.055,.105][v];
  const buffHit=(o,a)=>.2+Math.hypot(a.x-o.x,(a.y-o.y)/.58)/510;
  const fearHit=(o,a)=>.17+.64*(1-Math.cbrt(1-clamp(Math.hypot(a.x-o.x,(a.y-o.y)/.57)/225)));
  function slash(c,v,t,o,targets,p){
    const end=targets[targets.length-1]||{x:o.x+426,y:o.y}, age=t-.27;
    const dx=end.x-o.x+44,dy=end.y-o.y-11,len=Math.hypot(dx,dy);
    at(c,o.x+7,o.y-33,1,()=>{c.rotate(Math.atan2(dy,dx));
      if(age<0){flash(c,0,0,17*ease(t/.24),p,-.16);return}
      const advance=ease(age/.15),tail=ease((age-.19)/.48),x=len*tail,L=len*advance-x;
      if(L>1)at(c,x,0,fade(age,.20,.43),()=>{
        glow(c,L*.52,0,L*.66,38,p[1],.82);
        const base=ramp(c,0,0,L,0,[[0,p[1]+'00'],[.19,p[1]],[.64,p[2]],[1,p[3]]]);
        if(v===0){
          ribbon(c,u=>[L*u,Math.sin(u*Math.PI)*-7],u=>Math.sin(Math.PI*u)**.85*16,base);
          crescent(c,L*.13,2,-.14,L/280,.69,p);
          ribbon(c,u=>[L*u,1-9*Math.sin(u*Math.PI)],u=>5*Math.sin(Math.PI*u),p[3]);
          for(let j=0;j<5;j++){const start=rnd(j+6)*L*.6;poly(c,[[start-45,8+j*3],[start+62,5+j*3],[start+110,5+j*3]],p[2])}
        }else if(v===1){
          const torn=[[0,2],[L*.17,-21],[L*.53,-15],[L,0]];
          for(let j=18;j>=0;j--){const k=j/19;torn.push([L*k,4+Math.sin(Math.PI*k)*(8+rnd(j)*31)],[L*k-14,6])}
          poly(c,torn,p[0],p[1],2);
          ribbon(c,u=>[L*u,-11*Math.sin(Math.PI*u)],u=>8*Math.sin(Math.PI*u),base);
          for(let j=0;j<19;j++){const k=rnd(j)*.9;poly(c,[[L*k,6],[L*k+12,8],[L*k-30,20+25*rnd(j+10)]],j%3?p[1]:p[2])}
        }else if(v===2){
          for(let j=0;j<3;j++){const pts=[[0,0]];for(let i=1;i<18;i++)pts.push([L*i/18,Math.sin(i*.85+j*2)*rnd(i+3)*52*Math.sin(i*Math.PI/18)]);pts.push([L,0]);
            poly(c,pts,null,p[1],9-j*2);poly(c,pts,null,j===1?p[3]:p[2],3-j*.5)}
          ribbon(c,u=>[L*u,0],u=>4*Math.sin(Math.PI*u),p[3]);
        }else{
          for(let j=0;j<19;j++){const k=(j+.5)/19,s=j%2?1:-1,h=(12+32*rnd(j+9))*Math.sin(Math.PI*k), lift=ease(age/.3);
            at(c,L*k,s*lift*h*.46,1,()=>{c.rotate(s*lift*.16);poly(c,[[-21,0],[12,-4*s],[30,s*-h],[0,s*-h*.68]],j%2?p[1]:p[2],p[2],.8);
              poly(c,[[12,-4*s],[30,-s*h],[-4,-s*h*.4]],j%3?p[2]:p[3])})}
          ribbon(c,u=>[L*u,0],u=>4*Math.sin(Math.PI*u),p[3]);
        }
        flash(c,L,0,23*fade(age,.10,.20),p,-.25);
      });
    });
    targets.forEach((a,i)=>{const k=age-.045-i*.026;
      at(c,a.x,a.y-28,fade(k,.03,.1),()=>flash(c,0,0,17,p,-.8));flareBits(c,a.x,a.y-27,k,p,i+19,13,57)});
  }
  function skull(c,p){
    ink(c,'M-23 -16 Q-31 -31 -27 -48 Q-21 -36 -11 -34 Q2 -43 14 -34 Q21 -39 28 -50 Q33 -30 24 -15 Q27 -2 16 6 L11 19 L6 10 L1 24 L-5 10 L-12 19 L-16 5 Q-29 1 -23 -16Z',p[0],p[2],2);
    ink(c,'M-24 -22 L-3 -13 Q-8 -2 -18 -9Z M24 -22 L3 -13 Q9 -2 18 -9Z',p[3]);ink(c,'M0 -8 L4 0 L-4 0Z',p[2]);
  }
  function eye(c,p){
    ink(c,'M-38 1 Q-10 -29 9 -19 Q26 -15 38 -3 Q13 18 -5 16 Q-24 16 -38 1Z',p[0],p[2],2.5);
    ink(c,'M-30 0 Q-1 -25 31 -3 Q4 18 -30 0Z',p[3]);ink(c,'M0 -13 Q11 -1 1 12 Q-9 0 0 -13Z',p[1]);ink(c,'M0 -8 L3 -1 L0 6 L-2 -1Z',p[0]);
  }
  function bird(c,p,flap){
    c.scale(1,.74+.35*Math.sin(flap));
    ink(c,'M-26 -17 Q-16 -14 -9 -5 L-12 -13 Q-3 -10 1 -3 Q7 -10 15 -8 L21 -4 L29 -2 L18 0 Q12 6 3 6 L-9 15 L-5 7 L-17 9 L-9 2 Q-22 -2 -26 -17Z',p[0],p[1],1.2);
    ink(c,'M-24 -15 Q-13 -6 1 1 Q-7 2 -15 -4Z M7 -4 Q13 -9 19 -4 L14 -5Z',p[2]);
  }
  function fear(c,v,t,o,targets,p,under){
    const age=t-.17,r=225*ease(age/.64);
    if(age<0||r<1)return;
    if(under)at(c,o.x,o.y-4,fade(age,.34,.64),()=>{
      c.scale(1,.55);
      const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,p[0]+'3a');g.addColorStop(.60,p[0]+'ad');g.addColorStop(.82,p[1]+'b5');g.addColorStop(.96,p[2]+'7a');g.addColorStop(1,p[0]+'00');
      c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
      for(let j=0;j<(v===0?3:1);j++){const R=r*(1-j*.16);
        ribbon(c,u=>{const a=u*TAU,rad=R*(1+.018*Math.sin(a*(v===0?15:7)+age*7));return [rad*Math.cos(a),rad*Math.sin(a)]},
          u=>(2+5*(.5+.5*Math.sin(u*TAU*5+age*4)))*(1-j*.23),j===1?p[2]:p[1],128)}
    });
    if(under)return;
    at(c,o.x,o.y-7,fade(age,.29,.52),()=>{
      if(v===0){at(c,0,-39-24*ease(age/.4),.96,()=>{c.scale(1.13,1.05);skull(c,p)});
        for(let j=0;j<10;j++){const a=TAU*j/10;at(c,r*Math.cos(a),r*.55*Math.sin(a),.75,()=>{c.rotate(.5*Math.cos(a));c.scale(.4,.64);ink(c,'M-12 5 Q-24 -8 -3 -25 Q5 -35 0 -43 Q18 -32 7 -18 Q0 -9 10 -4Z',p[1],p[2],2)})}
      }else if(v===1){
        at(c,0,-82,1,()=>{const open=ease(age/.19);c.scale(1.52,open*1.22);eye(c,p)});
        for(let j=0;j<7;j++){const a=j*TAU/7;at(c,r*Math.cos(a),r*.52*Math.sin(a)-8,.92,()=>{c.rotate(Math.sin(a)*.3);c.scale(.49,.50);eye(c,p)})}
      }else if(v===2){
        for(let j=0;j<17;j++){const a=TAU*j/17+age*.62,rad=r*(.46+.58*rnd(j+2));
          at(c,Math.cos(a)*rad,Math.sin(a)*rad*.49-18-age*32,.96,()=>{const size=.43+.53*rnd(j+33);c.rotate(Math.cos(a)*.38);c.scale(Math.sin(a)>0?size:-size,size);bird(c,p,age*17+j)})}
      }else{
        for(let j=0;j<16;j++){const a=j*TAU/16+.13, x=r*Math.cos(a),y=r*.51*Math.sin(a);
          at(c,x,y,1,()=>{c.scale(Math.cos(a)>0?1:-1,.55+.52*rnd(j+7));c.rotate(.37);ink(c,'M-12 5 Q-3 -8 -11 -26 L-3 -22 Q5 -37 -1 -64 Q20 -44 10 -21 L19 -28 Q17 -6 5 5Z',p[0],p[2],1.6);ink(c,'M-2 0 Q8 -18 3 -47 Q12 -26 6 -15Z',p[1])})}
      }
    });
    targets.forEach(a=>{const age=t-fearHit(o,a);at(c,a.x,a.y-75,fade(age,.9,.35)*ease(age/.06),()=>{c.scale(.34,.34);skull(c,p)})});
  }
  function rose(c,p){
    for(let j=0;j<6;j++)at(c,0,0,1,()=>{c.rotate(j*TAU/6);ink(c,'M0 2 Q-19 -3 -14 -16 Q-7 -19 1 -24 Q14 -22 11 -9Z',j%2?p[1]:p[0],p[2],1.1)});
    ink(c,'M-10 -5 L0 -13 L10 -6 L8 4 L-2 10 L-8 4 L3 4 L6 -3 L0 -7Z',p[2]);
  }
  function seal(c,v,p){
    if(v===0){
      ink(c,'M0 -26 L17 -7 L13 11 L0 27 L-13 11 L-17 -7Z',p[0],p[2],2);
      ink(c,'M-10 -9 L-3 -6 L0 -16 L3 -6 L10 -9 L7 2 L2 5 L0 16 L-2 5 L-7 2Z',p[3]);
    }else if(v===1){
      ink(c,'M-12 12 C-29 -11 -6 -34 17 -23 Q3 -22 -1 -12 Q-11 0 -3 7 L17 -13 L20 -8 L0 12 L-3 22 L-8 24 L-7 15Z',p[0],p[2],2);
      ink(c,'M-18 1 Q-21 -21 11 -23 Q-11 -19 -18 1Z',p[3]);
    }else if(v===2){poly(c,[[0,-24],[24,16],[-24,16]],p[0],p[2],2);at(c,0,2,1,()=>{c.scale(.56,.56);eye(c,p)})}
    else rose(c,p);
  }
  function mark(c,v,t,o,targets,p,under){
    if(under){
      const u=clamp((t-.12)/.42);at(c,o.x,o.y-4,Math.sin(u*Math.PI)*.8,()=>{glow(c,0,0,210*ease(u)+1,88*ease(u)+1,p[1]);ellipse(c,0,0,219*ease(u),103*ease(u),p[2],2)});
      return;
    }
    targets.forEach((a,i)=>{
      const cast=t-.12, age=t-.23-i*.026, k=t-markHit(v,i);
      if(cast>=0&&age<.18){
        const head=ease(cast/(.12+i*.026)),tail=ease((age+.015)/.18);
        if(head>tail){const curve=u=>{const q=tail+(head-tail)*u;return [(o.x+(a.x-o.x)*q),(o.y-36+(a.y-83-o.y+36)*q)-31*Math.sin(q*Math.PI)]};
          ribbon(c,curve,u=>4*Math.sin(u*Math.PI),p[2]);const [x,y]=curve(1);flash(c,x,y,9,p)}
      }
      at(c,a.x,a.y-83,(1-clamp((k-.035)/.16))*ease(age/.055),()=>{
        const z=1+.44*(1-ease(age/.15));c.scale(z,z);
        glow(c,0,0,28,31,p[1],.8);seal(c,v,p);
      });
      at(c,a.x,a.y-32,fade(k,.055,.30),()=>{
        const d=ease(k/.085);c.rotate((i%2?1:-1)*.11);c.scale(Math.max(.01,d),Math.max(.01,d));
        if(v===0){
          crescent(c,0,0,-.81,.92,.96,p);if(k>.05)crescent(c,1,-2,.78,.62,.66,p);
        }else if(v===1){
          c.rotate(-.32);ink(c,'M-42 40 C-67 -35 -12 -65 52 -40 Q-27 -37 -39 19 Q-29 7 -16 7 Q-34 24 -42 40Z',p[1],p[2],2);
          ink(c,'M-42 36 Q-60 -37 46 -41 Q-40 -35 -42 36Z',p[3]);
        }else if(v===2){
          poly(c,[[0,53],[-12,-31],[-3,-85],[0,-38],[11,-56],[6,10]],p[2]);poly(c,[[0,53],[-3,-39],[0,-73],[3,-12]],p[3]);
          ellipse(c,0,21,27,6,p[2],2);
        }else{
          for(let j=0;j<3;j++)crescent(c,0,0,j*TAU/3+k*4,.64,.72,p);
          at(c,0,0,.9,()=>{c.scale(.46,.46);rose(c,p)});
        }
        flash(c,-2,0,18*fade(k,.025,.12),p,-.5);
      });
      flareBits(c,a.x,a.y-31,k,p,42+i*16,19,71);
    });
  }
  function leaf(c,x,y,a,s,p){
    at(c,x,y,1,()=>{c.rotate(a);c.scale(s,s);ink(c,'M0 0 Q-13 -6 -9 -24 Q8 -20 0 0Z',p[1],p[2],1.1);ink(c,'M0 0 Q-5 -6 -8 -21 Q-3 -13 0 0Z',p[3])});
  }
  function wing(c,p){
    ink(c,'M0 2 C-18 -11 -27 -16 -52 -41 Q-52 -27 -44 -19 L-53 -25 Q-47 -12 -35 -7 L-46 -10 Q-37 0 -24 3 L-31 4 Q-20 12 -7 9Z',p[1],p[2],1.4);
    ink(c,'M-2 4 Q-31 -9 -50 -36 Q-36 -13 -7 7Z M-18 2 L-45 -17 L-32 -4Z',p[3]);
  }
  function crest(c,v,p){
    if(v===0){
      ink(c,'M-19 -9 L-9 -3 L0 -18 L9 -3 L19 -9 L14 9 Q0 15 -14 9Z',p[1],p[2],2);
      ink(c,'M-15 -5 L-8 1 L0 -13 L7 1 L15 -4 L11 4 L-12 5Z',p[3]);
      ink(c,'M-12 11 Q0 15 12 10 L11 14 Q0 18 -10 14Z',p[2]);
    }else if(v===1){leaf(c,1,7,-.47,.94,p);leaf(c,0,6,1.03,.88,p);ink(c,'M-2 14 Q3 4 -4 -9',null,p[3],2)}
    else if(v===2){flash(c,0,0,16,p,-.22);ellipse(c,0,0,15,15,p[2],1,.4,3.4)}
    else{
      ink(c,'M0 -17 Q9 -12 18 -12 L15 2 Q12 12 0 19 Q-14 11 -15 2 L-18 -12 Q-7 -12 0 -17Z',p[0],p[2],2.5);
      ink(c,'M0 -12 L12 -8 L10 2 L0 13Z',p[1]);ink(c,'M-8 0 L0 -7 L8 0 L0 8Z',p[3]);
    }
  }
  function buff(c,v,t,o,targets,p,under){
    const u=t-.2,r=Math.min(222,Math.max(0,u)*510);
    if(under&&r>0)at(c,o.x,o.y-4,fade(u,.36,.52),()=>{
      glow(c,0,0,r*1.11,r*.58,p[1],.87);
      if(v===0){
        for(let j=0;j<12;j++){
          const b=j*TAU/12+u*.19;
          ribbon(c,k=>[Math.cos(b+k*.43)*r,Math.sin(b+k*.43)*r*.52],k=>2+2*Math.sin(Math.PI*k),p[2]);
          const x=Math.cos(b)*r,y=Math.sin(b)*r*.52;poly(c,[[x-4,y],[x,y-6],[x+4,y],[x,y+6]],p[3]);
        }
        ellipse(c,0,0,r*.88,r*.455,p[1],2);
      }else if(v===1){
        for(let j=0;j<4;j++){const a=j*TAU/4;
          const vine=k=>{const angle=a+k*1.5+u*.3,rad=r*(.24+.77*k);return [Math.cos(angle)*rad,Math.sin(angle)*rad*.56]};
          ribbon(c,vine,k=>1+4*(1-k),p[2]);for(let n=1;n<=8;n++){const q=n/8,[x,y]=vine(q);leaf(c,x,y,a+1.5*q+(n%2?1:-1)*.9,.55+q*.38,p)}
        }
      }else if(v===2){
        const points=Array.from({length:9},(_,j)=>[Math.cos(j*TAU/9+u*.16)*r,Math.sin(j*TAU/9+u*.16)*r*.52]);
        for(let j=0;j<9;j++){poly(c,[points[j],points[(j+2)%9]],null,p[1],2);poly(c,[points[j],points[(j+1)%9]],null,p[2],1.5);flash(c,...points[j],j%3?6:12,p,.3)}
      }else{
        for(let j=0;j<6;j++){const a=j*TAU/6,b=(j+1)*TAU/6;
          const ax=r*Math.cos(a),ay=r*.53*Math.sin(a),bx=r*Math.cos(b),by=r*.53*Math.sin(b);
          const height=23*ease(u/.2);
          poly(c,[[ax,ay],[ax,ay-height],[bx,by-height],[bx,by]],ramp(c,ax,ay,ax,ay-height,[[0,p[1]+'18'],[1,p[2]+'70']]),p[2],1.3)}
      }
    });
    if(under)return;
    [o,...targets].forEach((a,i)=>{
      const age=t-buffHit(o,a);if(age<0)return;
      const s=ease(age/.12),life=fade(age,.24,.48);
      at(c,a.x,a.y-3,s,()=>{
        const base=ramp(c,0,0,0,-85,[[0,p[2]+'8f'],[.4,p[1]+'34'],[1,p[1]+'00']]);
        at(c,0,0,life,()=>{poly(c,[[-24,0],[-34,-89],[33,-89],[24,0]],base);
          for(let j=0;j<9;j++){const q=clamp(age/.60),x=(rnd(i*19+j)-.5)*58;flash(c,x,-5-q*(34+42*rnd(j+1)),(1-q)*5,p,.15)}
        });
        ellipse(c,0,0,23,5,p[2]+'bd',1.8);
      });
      at(c,a.x,a.y-78-5*s,s,()=>{
        const z=1+.25*Math.sin(Math.PI*clamp(age/.23));c.scale(z,z);
        glow(c,0,0,30,25,p[1],.85);
        if(v===0)for(const d of [-1,1])at(c,d*8,2,life,()=>{c.scale(d*(.58+.3*s),.61);wing(c,p)});
        if(v===1)for(const d of [-1,1])at(c,d*4,6,life,()=>{c.scale(d,1);ink(c,'M0 0 Q-30 -3 -25 -26 Q-23 -36 -17 -32 Q-12 -26 -21 -23',null,p[2],2);leaf(c,-19,-4,-1,.56,p)});
        if(v===2)for(let n=0;n<3;n++){let a=age*4+n*TAU/3;flash(c,Math.cos(a)*26,Math.sin(a)*11,4*life,p)}
        if(v===3)for(const d of [-1,1])at(c,d*6,3,life,()=>{c.scale(d,1);ink(c,'M-14 -14 L-33 -7 L-29 9 L-14 16 L-20 5Z',p[1],p[2],1.4)});
        crest(c,v,p);
      });
    });
  }
  function layer(c,id,t,o,targets,under){
    if(!Number.isInteger(id)||id<0||id>=16||t<0||t>2.2)return;
    c.save();c.lineJoin='round';c.lineCap='round';
    const f=id>>2,v=id%4,p=palettes[id];
    if(f===0){if(!under)slash(c,v,t,o,targets,p)}
    else [fear,mark,buff][f-1](c,v,t,o,targets,p,under);
    c.restore();
  }
  const drawUnder=(c,id,t,o,targets)=>layer(c,id,t,o,targets,true);
  const drawOver=(c,id,t,o,targets)=>layer(c,id,t,o,targets,false);
  function draw(c,id,t,o,targets){drawUnder(c,id,t,o,targets);drawOver(c,id,t,o,targets)}
  globalThis.UserCrowAuraFX={names,families,palettes,draw,drawUnder,drawOver,fearHit,buffHit,markHit,duration:2.2};
})();
