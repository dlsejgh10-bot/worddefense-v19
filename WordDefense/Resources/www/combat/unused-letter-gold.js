/* Automatic next-hand reclaim. Manual rerolls never call collect(). */
(() => {
  'use strict';
  const RATE=.001,MIN=1,GAP=120,FLIGHT=460;
  const valueFor=game=>Number.isFinite(game?.gold)?Math.max(MIN,game.gold*RATE):0;
  const api=window.WDUnusedLetters={rate:RATE,minimum:MIN,get value(){return valueFor(G);},valueFor,revision:'unused-letters-flight-min1-v4',collect,draw};
  function collect(game){
    if(!game||game!==G||game.over)return 0;
    const left=game.tiles.filter(t=>['hand','row','fail'].includes(t.state)&&!t.summonClaimed&&!t.unusedGoldClaimed).sort((a,b)=>a.i-b.i);
    if(!left.length)return 0;
    const effect=game.unusedCardRefund||(game.unusedCardRefund={items:[],pending:0,total:0,count:0,popAt:-Infinity,landings:[]});
    // Every leftover card uses the same pre-reclaim wallet; no within-hand compounding.
    const now=nowMs(),each=valueFor(game),fraction=game.goldFrac||0;
    left.forEach((t,i)=>{
      t.unusedGoldClaimed=true;
      const credited=Math.floor(fraction+each*(i+1))-Math.floor(fraction+each*i);
      effect.items.push({card:{...t,state:'hand',flip:1,rot:t.rot||0,q:0,vx:0,vy:0,a:1},x:t.x,y:t.y,value:each,credited,at:now+i*GAP,landed:false});
      t.state='gone';
    });
    const value=left.length*each,before=game.gold;
    // Secure once now; only the displayed wallet catches up at each landing.
    addGold(value);effect.pending+=game.gold-before;effect.total+=value;effect.count+=left.length;
    return value;
  }
  function draw(){
    if(!G?.unusedCardRefund)return;
    const e=G.unusedCardRefund,now=nowMs(),b=HUD.gold,target={x:b.x+24,y:b.y+b.h/2};
    for(const f of e.items){
      const t=(now-f.at)/FLIGHT;
      if(t>=1){
        if(!f.landed){f.landed=true;e.pending=Math.max(0,e.pending-f.credited);e.popAt=now;e.popValue=f.value;e.landings.push({at:now,value:f.value,credited:f.credited});GBNC9=now;if(f.value>0)SFX.play('coin',.55);}
        continue;
      }
      const p=Math.max(0,t),ease=p*p*p,mx=(f.x+target.x)/2+30,my=Math.min(f.y,target.y)-60;
      const x=(1-ease)**2*f.x+2*(1-ease)*ease*mx+ease*ease*target.x;
      const y=(1-ease)**2*f.y+2*(1-ease)*ease*my+ease*ease*target.y;
      const scale=1+.07*Math.sin(p*Math.PI)-.85*ease;
      drawTile({...f.card,x,y,w:f.card.w*scale,h:f.card.h*scale,rot:f.card.rot*(1-p)-.18*p,a:1-.3*ease});
    }
    e.items=e.items.filter(f=>!f.landed);
    const pop=(now-e.popAt)/1000;
    if(pop>=0&&pop<.55){
      const scale=1+.16*Math.sin(Math.min(1,pop/.14)*Math.PI);
      ctx.save();ctx.globalAlpha=pop<.35?1:Math.max(0,(.55-pop)/.2);
      text('+'+Number(e.popValue||0).toLocaleString('ko-KR',{maximumFractionDigits:3})+'G',b.x+b.w/2,b.y-10-pop*12,Math.round(20*scale),'#ffe58a',{stroke:'#2a1d16',lw:4});ctx.restore();
    }
  }
  const previous=drawHud;
  drawHud=function(){const result=previous.apply(this,arguments);draw();return result;};
})();
