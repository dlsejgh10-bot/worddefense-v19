/* Canvas 2D area effects in ground space. Both passes use the caster's foot anchor. */
(() => {
  'use strict';
  const names=['동심 지진파','암반 왕관','갈라진 대지','이중 분출'];
  const impact=.53, duration=2.65, tau=Math.PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
  const out=x=>1-(1-clamp(x))**3;
  const mix=(a,b,t)=>a+(b-a)*t;
  const rand=n=>{const v=Math.sin(n*37.19+15.5)*49563.23;return v-Math.floor(v)};
  const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const materialPalettes=[{"outline":"#343640","face":"#91969d","side":"#626873","cap":"#c2c7cb","light":"#e8e7df","seam":"#525863","stripe":"#a5abb2","deep":"#3f444e","shadow":"#32363e"},{"outline":"#442e32","face":"#bc654f","side":"#78413e","cap":"#dc9677","light":"#f0c8a2","seam":"#6a3e3c","stripe":"#cb8064","deep":"#4c3033","shadow":"#392a2e"},{"outline":"#263d56","face":"#4c88ab","side":"#345b7b","cap":"#83b5c9","light":"#c1dce2","seam":"#334e69","stripe":"#639cb7","deep":"#293e57","shadow":"#243749"},{"outline":"#34465e","face":"#8eacbb","side":"#596e8a","cap":"#c4dae1","light":"#e3eef0","seam":"#4d6179","stripe":"#a6c1cf","deep":"#3f5269","shadow":"#303e50"},{"outline":"#443b32","face":"#b5974f","side":"#75633e","cap":"#d6c28d","light":"#f0e6c8","seam":"#6c5b3b","stripe":"#c5ab6a","deep":"#504632","shadow":"#3c362d"},{"outline":"#32453f","face":"#78a18d","side":"#4d6f66","cap":"#a8c8ae","light":"#d6e3cd","seam":"#426056","stripe":"#91b69d","deep":"#344f46","shadow":"#2b3d37"},{"outline":"#443c34","face":"#a08464","side":"#6c594a","cap":"#c8b394","light":"#e4d7bc","seam":"#5d4e42","stripe":"#b39b7b","deep":"#4b4137","shadow":"#38332d"},{"outline":"#3b4434","face":"#8f9d60","side":"#5c6e48","cap":"#bbc48b","light":"#dbe0b9","seam":"#53613f","stripe":"#a4b276","deep":"#3e4a33","shadow":"#30392a"},{"outline":"#5a554a","face":"#c9c1a7","side":"#928b78","cap":"#e2dbc8","light":"#f4efe2","seam":"#7b7463","stripe":"#d5cdb6","deep":"#6f695d","shadow":"#4d493f"},{"outline":"#231f2c","face":"#554c69","side":"#383347","cap":"#7c6d8c","light":"#aca0b8","seam":"#332e40","stripe":"#675a79","deep":"#262331","shadow":"#211e2a"}];
  const materialKeys={"#303440":"outline","#92979d":"face","#62666e":"side","#c5c8ca":"cap","#e4e2da":"light","#5b6068":"seam","#a5a9ad":"stripe","#3e4149":"deep","#62656c":"side","#85888e":"stripe","#454951":"outline","#aeb2b8":"cap","#50555d":"outline","#d5d7d8":"light","#4a4e56":"deep","#ebe8de":"light","#c6c8c9":"cap","#f4f2e8":"light","#d6d5d0":"cap","#41454c":"shadow"};
  let activeMaterial=null;
  const materialInk=color=>activeMaterial&&materialKeys[color]?activeMaterial[materialKeys[color]]:color;
  function poly(c,p,color,edge,width=1.6){
    c.beginPath();c.moveTo(...p[0]);for(const v of p.slice(1))c.lineTo(...v);c.closePath();c.fillStyle=materialInk(color);c.fill();
    if(edge){c.strokeStyle=materialInk(edge);c.lineWidth=width;c.stroke()}
  }
  function ellipse(c,x,y,rx,ry,color){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=materialInk(color);c.fill();
  }
  const stone={outline:'#303440',face:'#92979d',side:'#62666e',cap:'#c5c8ca',light:'#e4e2da',seam:'#5b6068',stripe:'#a5a9ad'};
  const slate={outline:'#303440',face:'#808389',side:'#50545d',cap:'#c1bba6',light:'#e8dcb9',seam:'#5e5e65',stripe:'#999798'};
  const ember={outline:'#372d38',face:'#79606a',side:'#4c4050',cap:'#b29483',light:'#f3ca93',seam:'#55434b',stripe:'#987570'};
  function slab(x,y,w,h,lean,delay,seed,style=stone){return {x,y,w,h,lean,delay,seed,style}}
  const project=(angle,r)=>[r*Math.cos(angle),r*.46*Math.sin(angle)];
  function ring(count,radius,height,thickness,delay,phase,style,seed){
    return Array.from({length:count},(_,i)=>{
      const a=(i+phase+(rand(seed+i)-.5)*.25)*tau/count;
      const [x,y]=project(a,radius+(rand(seed+i+2)-.5)*9);
      const heightScale=(.83+.31*rand(seed+i+5))*(1-.24*Math.max(0,Math.sin(a)));
      const piece=slab(x,y,thickness*(.78+.35*rand(i+seed)),height*heightScale,
        Math.cos(a)*height*.36,delay+.028*rand(i+seed+8),seed+i,style);
      return {...piece,angle:a};
    });
  }
  const formations=[
    [...ring(7,54,22,20,.03,.26,stone,10),...ring(11,130,40,31,.235,.54,stone,20)],
    ring(12,113,77,32,.085,.45,slate,40),
    ring(8,116,38,36,.115,.23,stone,60),
    [...ring(6,63,32,27,.035,.18,ember,80),...ring(9,130,62,42,.47,.52,ember,100)]
  ].map(rocks=>rocks.sort((a,b)=>a.y-b.y));
  const cracks=formations.map((_,i)=>Array.from({length:12},(_,j)=>{
    const a=(j+.27*i)*tau/12,radius=135+rand(j+4)*19;
    return Array.from({length:6},(_,k)=>project(a+(k%2)*(.05+rand(j)*.09),radius*k/5));
  }));
  function fissures(c,index,t){
    if(t<0)return;
    c.save();c.globalAlpha=1-smooth((t-1.15)/.75);
    for(const [j,points] of cracks[index].entries()){
      const q=clamp((t-j*.007)/(index===0?.41:.17))*5;
      for(let k=0;k<Math.ceil(q);k++){
        const a=points[k],b=lerp(a,points[k+1],Math.min(1,q-k)),width=(1-k/6)*3.4;
        poly(c,[a,[b[0],b[1]-width*.55],[b[0]+1,b[1]+width*.6],[a[0]-2,a[1]+width]],'#4a4e56');
        if(t<.48)poly(c,[a,b,[a[0]+1,a[1]+width*.43]],'#ebe8de');
      }
    }c.restore();
  }
  function rock(c,r,t,index){
    const age=t-r.delay;if(age<=0||age>1.72)return;
    const rise=out(age/(index===3?.28:.21)),fall=smooth((age-(index===3?.55:.68))/(index===3?.56:.71));
    const peak=Math.sin(Math.PI*clamp((age-.16)/.27))*3.2;
    const split=index===3?out((age-.49)/.16):0;
    const shift=split*Math.cos(r.angle)*10, twist=Math.cos(r.angle)*.12*split;
    const {w,h,lean,style:p}=r;
    c.save();c.translate(r.x,r.y);
    c.beginPath();c.rect(-160,-220,320,222);c.clip();
    c.translate(shift,h*(1-rise+fall)+peak);c.rotate(twist);
    const grain=rand(r.seed), notch=rand(r.seed+7);
    const a=[-w*.68,15],b=[-w*(.49+.19*grain)+lean*.43,-h*(.42+.20*notch)],d=[lean-w*(.23+.14*notch),-h+h*(.10+.13*grain)],e=[lean+w*(grain-.33)*.56,-h-3],f=[lean+w*(.28+.17*grain),-h+h*(.08+.09*notch)],g=[w*.52+lean*.61,-h*(.33+.25*grain)],j=[w*.64,16];
    const k=[lean+w*.02,-h+h*(.22+.13*grain)],m=[w*.10+lean*.47,-h*.43];
    poly(c,[a,b,d,e,f,g,j],p.face,p.outline,2.3);
    poly(c,[e,f,g,j,[w*.08,15],m,k],p.side);
    poly(c,[b,d,k,m],p.stripe);
    poly(c,[d,e,f,k],p.cap);
    poly(c,[d,e,lerp(e,k,.27),lerp(d,k,.19)],p.light);
    // Broken strata stay fixed to the material as it emerges through the ground.
    for(let n=0;n<2;n++){
      const q=.33+.38*n;
      const l=lerp(b,a,q),v=lerp(k,[w*.08,15],.51+.25*n),s=lerp(g,j,q);
      poly(c,[l,[v[0]-4,v[1]-2],v,s,[v[0]+1,v[1]+2.5],[l[0]+1,l[1]+1]],p.seam);
    }
    const lip=lerp(d,b,.27);
    poly(c,[d,k,[k[0]-3,k[1]+1.4],lip],p.cap);
    if(index===3 && age>.34 && age<.7){
      c.globalAlpha=Math.sin(Math.PI*(age-.34)/.36);
      poly(c,[e,[k[0]-2,k[1]+13],[m[0]+2,m[1]-7],m,[w*.04,2],[m[0]-3,m[1]-1],[m[0]-3,m[1]-9],[k[0]-5,k[1]+12]],'#ffdb84');
    }
    c.restore();
  }
  // Fractured sandstone tilts above the darker cut faces.
  function fault(c,t,r){
    const age=t-r.delay;
    if(age<=0||age>1.45)return;
    const lift=out(age/.24);
    const a=r.angle,angle=.22,hinge=65,edge=139+rand(r.seed)*9;
    const vertex=(radius,direction,z=0)=>{
      const ground=project(direction,radius);
      return [ground[0],ground[1]-z];
    };
    const h=r.h*lift,drag=10*lift;
    const foot=[vertex(hinge,a-angle*.58),vertex(hinge+4,a+angle*.64)];
    const top=[foot[0],vertex(edge-drag-7,a-angle,h*.83),vertex(edge-drag,a-.025,h+2),
      vertex(edge-drag-3,a+angle,h*.89),foot[1]];
    const base=top.map(([x,y],i)=>[x,y+([0,.83,1,.89,0][i])*h]);
    const fade=1-smooth((age-.62)/.38);if(fade<=0)return;
    c.save();c.globalAlpha*=fade;
    poly(c,base,'#3e4149');
    for(const i of [1,2,3,0]){
      const n=(i+1)%5;
      const wall=[top[i],top[n],base[n],base[i]];
      poly(c,wall,i===2?'#62656c':'#85888e','#454951',1.2);
      poly(c,[lerp(top[i],base[i],.32),lerp(top[n],base[n],.36),
        lerp(top[n],base[n],.48),lerp(top[i],base[i],.43)],'#aeb2b8');
    }
    poly(c,top,'#92979d','#50555d',1.5);
    poly(c,[top[1],top[2],top[3],lerp(top[3],foot[1],.13),lerp(top[2],foot[1],.10)],'#d5d7d8');
    c.restore();
  }

  function ripple(c,index,t){
    const travel=clamp(t/(index===3?.53:.32));
    if(travel<=0||travel>=1)return;
    c.save();c.globalAlpha=Math.sin(Math.PI*travel)*.80;
    for(let i=0;i<14;i++){
      const start=(i+.08)*tau/14,end=start+.32+rand(i)*.07;
      const radius=19+travel*128;
      const outer=[],inner=[];
      for(let n=0;n<=6;n++){
        const u=n/6,a=mix(start,end,u),rim=radius+Math.sin(3*a)*2;
        outer.push(project(a,rim));inner.push(project(a,rim-1-4*Math.sin(u*Math.PI)));
      }
      poly(c,outer.concat(inner.reverse()),i%3?'#e4e2da':'#c6c8c9');
    }c.restore();
  }
  const debris=formations.map((sources,index)=>{
    return sources.flatMap((r,k)=>Array.from({length:index===0?2:3},(_,j)=>{
      const n=k*21+j*7+index*71+4,dir=rand(n)-.44;
      return {x:r.x+(rand(n+1)-.5)*r.w,y:r.y,d:r.delay+.016+rand(n+2)*.075,
        vx:dir*(70+rand(n+3)*115),vy:-(104+rand(n+4)*137),s:2+rand(n+5)*4.7,spin:dir*9,seed:n};
    }));
  });
  function chips(c,index,t,front){
    for(const v of debris[index]){
      if((v.y>0)!==front)continue;
      const a=t-v.d, land=-2*v.vy/580;
      if(a<=0||a>land+.21)continue;
      const after=Math.max(0,a-land),fall=Math.min(a,land);
      const y=v.y+v.vy*fall+290*fall*fall-11*Math.sin(Math.PI*clamp(after/.21));
      c.save();c.globalAlpha=1-smooth(after/.21);c.translate(v.x+v.vx*(fall+after*.4),y);c.rotate(v.spin*a+v.seed);
      const s=v.s,p=index===1?slate:index===3?ember:stone;
      poly(c,[[-s,-s*.45],[s*.26,-s*.75],[s,s*.1],[-s*.31,s*.75]],p.side,p.outline,.8);
      poly(c,[[-s,-s*.45],[s*.26,-s*.75],[s*.41,-s*.12],[-s*.30,s*.17]],p.cap);
      c.restore();
    }
  }
  function strike(c,x,y,t,size){
    if(t<0||t>.14)return;
    const k=out(t/.14);
    c.save();c.translate(x,y);c.globalAlpha=1-k;
    for(let i=0;i<7;i++){
      const a=-2.96+i*.46,r=(.5+rand(i)*.6)*size,dx=Math.cos(a),dy=Math.sin(a);
      poly(c,[[dx*r*k*.55,dy*r*k*.55],[dx*r*.42-3*dy,dy*r*.42+3*dx],[dx*r*(.7+k*.5),dy*r*(.7+k*.5)],[dx*r*.4+2*dy,dy*r*.4-2*dx]],i%2?'#f4f2e8':'#d6d5d0');
    }c.restore();
  }
  function draw(c,index,t,x,y,front,element=0){
    if(t<0||t>2)return;
    const previousMaterial=activeMaterial;activeMaterial=materialPalettes[element]||materialPalettes[0];
    try{
    c.save();c.translate(x,y);c.lineJoin='round';
    const rocks=formations[index];
    if(!front){
      fissures(c,index,t);ripple(c,index,t);
      for(const r of rocks){
        const age=t-r.delay;
        if(age<=0||age>=1.65)continue;
        c.save();c.globalAlpha=.43*out(age/.09)*(1-smooth((age-.62)/.78));
          if(index===2)c.globalAlpha*=1-smooth((age-.50)/.31);
          ellipse(c,r.x,r.y+1,r.w*.76,4,'#41454c');c.restore();
      }
    }
    for(const r of rocks){
      if((r.y>0)!==front)continue;
      if(index===2)fault(c,t,r);else rock(c,r,t,index);
      if(index===3 && r.delay>.45)strike(c,r.x,r.y-4,t-r.delay,25);
    }
    chips(c,index,t,front);
    if(front)strike(c,39,-2,t,45);
    c.restore();
    }finally{activeMaterial=previousMaterial;}
  }
  globalThis.MinerSandstone={names,impact,duration,draw,materialPalettes};
})();
window.WDMinerPassiveStyle={name:"회색 암반 강타",index:2,speed:1.95,scale:.85,charge:.53/1.95,contactDelay:.24/1.5,draw:MinerSandstone.draw,fadeInPlace:true};
