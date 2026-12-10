/* World-layer-only zoom-out and spring return; never pauses the battle or scales HUD. */
(()=>{'use strict';
 const WAIT=1000,OUT=350,HOLD=500,RETURN=1100,ZOOM=OUT+HOLD+RETURN,END=WAIT+ZOOM;let event=null,root=null,ink=null,g=null,last=-Infinity;
 const stats={starts:0,roars:0,draws:0};
 const now=()=>nowMs();
 function hide(){if(root)root.hidden=true;}
 function cancel(){if(event&&window.WDMaryong?.forcePose==='roar')window.WDMaryong.forcePose=event.pose;event=null;hide();}
 function valid(){return !!event&&G===event.game&&G?.wb===event.boss&&!G.over&&!G.effectPreview;}
 function arm(){cancel();if(!window.WDWorldBoss.isMaryong(G?.wb))return false;const c=document.getElementById('c');if(!c)return false;event={game:G,boss:G.wb,canvas:c,pose:window.WDMaryong?.forcePose,start:null,roared:false,hiddenAt:null};return true;}
 function start(){if(!valid()&&!arm())return false;if(event.start!==null)return false;event.start=now();stats.starts++;return true;}
 function mount(){if(root)return;root=document.createElement('div');root.id='wd-maryong-entry';root.hidden=true;root.setAttribute('aria-hidden','true');root.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:13;overflow:hidden';ink=document.createElement('canvas');ink.style.cssText='display:block;width:100%;height:100%;pointer-events:none';root.appendChild(ink);document.body.appendChild(root);g=ink.getContext('2d');}
 function age(){return event?.start===null?0:Math.max(0,now()-event.start);}
 function launch(){const e=event;if(e.roared)return;e.roared=true;stats.roars++;window.WDMaryong.forcePose='roar';window.WDMaryong.roar('x');

  mount();root.hidden=false;last=-Infinity;
 }
 function tick(){if(!event)return false;if(!valid()){cancel();return false;}if(window.WDLobby?.open){cancel();return false;}if(document.hidden||event.hiddenAt!==null)return true;
  if(event.start===null){const wipe=document.getElementById('wdl-wipe');if(!wipe?.classList.contains('game-entry'))start();return true;}
  const ms=age(),k=event.slow||1;if(ms>=WAIT+ZOOM*k){cancel();return false;}if(ms>=WAIT)launch();return true;
 }
 function draw(){if(!tick()||!event?.roared||document.hidden)return;const t=now();if(t-last<1000/30)return;last=t;
  const d=Math.min(1.5,devicePixelRatio||1),w=innerWidth,h=innerHeight;if(ink.width!==Math.ceil(w*d)||ink.height!==Math.ceil(h*d)){ink.width=Math.ceil(w*d);ink.height=Math.ceil(h*d);}
  const k=event.slow||1,p=Math.min(1,(age()-WAIT)/(ZOOM*k)),a=Math.sin(Math.PI*p)*.38,phase=Math.floor((age()-WAIT)/55);g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.save();g.translate(w/2,h*.37);
  for(let i=0;i<30;i++){const r=n=>{const v=Math.sin(n*91.7)*43758.5;return v-Math.floor(v);},angle=i/30*Math.PI*2+(r(i+phase*7)-.5)*.035,rx=w*(.37+r(i+phase)*.055),ry=h*(.24+r(i+phase+12)*.04),x=Math.cos(angle)*rx,y=Math.sin(angle)*ry,ox=Math.cos(angle)*w*1.5,oy=Math.sin(angle)*h*1.5,thick=1+r(i+8)*2;g.fillStyle='rgba(236,220,255,'+a+')';g.beginPath();g.moveTo(x,y);g.lineTo(ox-Math.sin(angle)*thick,oy+Math.cos(angle)*thick);g.lineTo(ox+Math.sin(angle)*thick,oy-Math.cos(angle)*thick);g.fill();}
  g.restore();stats.draws++;
 }
 const oldNew=newGame;newGame=function(){cancel();const r=oldNew.apply(this,arguments);arm();return r;};
 const oldUpdate=update;update=function(dt){tick();return oldUpdate.apply(this,arguments);};
 const oldRender=render;render=function(){try{return oldRender.apply(this,arguments);}finally{draw();}};
 document.addEventListener('visibilitychange',()=>{if(!event)return;if(document.hidden){event.hiddenAt=now();event.animation?.pause?.();hide();}else if(event.hiddenAt!==null){if(event.start!==null)event.start+=now()-event.hiddenAt;event.hiddenAt=null;event.animation?.play?.();if(event.roared&&root)root.hidden=false;}});

 function recover(slow){if(!arm())return false;event.slow=slow||1;event.start=now()-WAIT;stats.starts++;launch();return true;}   // 12/09: slow = 5분 페이즈 포효를 느리게(음미)
 function cameraMotion(){if(!valid()||event.start===null||document.hidden)return{scale:1,dx:0,dy:0};const t=(age()-WAIT)/(event.slow||1);if(t<=0||t>=ZOOM)return{scale:1,dx:0,dy:0};if(t<OUT){const q=t/OUT;return{scale:1-.10*(1-Math.pow(1-q,3)),dx:0,dy:0};}if(t<OUT+HOLD){const q=(t-OUT)/HOLD,a=2.4*Math.sin(Math.PI*q);return{scale:.9,dx:Math.sin(t*.063)*a,dy:Math.sin(t*.079)*a*.6};}const q=(t-OUT-HOLD)/RETURN,e=q*q*(3-2*q);return{scale:.9+.1*e,dx:0,dy:0};}
 function cameraScale(){return cameraMotion().scale;}
 if(typeof fzOn==='function'){const nativeFz=fzOn;fzOn=function(){nativeFz.apply(this,arguments);const m=cameraMotion();if(m.scale!==1||m.dx||m.dy){ctx.translate(360+m.dx,760+m.dy);ctx.scale(m.scale,m.scale);ctx.translate(-360,-760);}};}

 window.WDMaryongEntry={start,recover,cancel,cameraScale,cameraMotion,stats,get active(){return valid();},get phase(){return !valid()?'idle':event.start===null||age()<WAIT?'wait':'roar';}};
})();
