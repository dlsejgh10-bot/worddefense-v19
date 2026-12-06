/* Full viewport WB low-health warning, including native safe-area surroundings. */
(()=>{'use strict';
 let root,canvas,g,width=0,height=0,dpr=1,last=-Infinity;
 const stats={draws:0,shows:0,hides:0,width:0,height:0};
 function hide(){if(root&&!root.hidden){root.hidden=true;stats.hides++;}}
 function mount(){
  if(root)return;
  root=document.createElement('div');root.id='wd-wb-danger-viewport';root.hidden=true;root.setAttribute('aria-hidden','true');
  root.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;z-index:14;pointer-events:none;overflow:hidden;contain:strict';
  canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';g=canvas.getContext('2d');root.appendChild(canvas);document.body.appendChild(root);
  const lobby=document.getElementById('wdl');if(lobby)new MutationObserver(()=>{if(window.WDLobby?.open)hide();}).observe(lobby,{attributes:true,attributeFilter:['hidden']});
 }
 function sync(active,now){
  if(!active||document.hidden||window.WDLobby?.open){hide();return false;}
  mount();if(root.hidden){root.hidden=false;last=-Infinity;stats.shows++;}
  const w=innerWidth,h=innerHeight,px=Math.min(2,devicePixelRatio||1);
  if(w!==width||h!==height||px!==dpr){width=w;height=h;dpr=px;canvas.width=Math.ceil(w*px);canvas.height=Math.ceil(h*px);last=-Infinity;}
  if(now-last<1000/30)return true;last=now;
  const pu=Math.pow(.5+.5*Math.sin(now/1000*6.4),2);
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width,height);g.save();g.translate(width/2,height/2);g.scale(1,height/width);
  const v=g.createRadialGradient(0,0,width*.34,0,0,width*.74);
  v.addColorStop(0,'rgba(220,16,24,0)');v.addColorStop(.55,'rgba(220,16,24,'+(.22+.18*pu)+')');v.addColorStop(1,'rgba(200,6,14,'+(.62+.28*pu)+')');
  g.fillStyle=v;g.fillRect(-width,-width,2*width,2*width);g.restore();stats.draws++;stats.width=width;stats.height=height;return true;
 }
 const priorRender=render;render=function(){try{return priorRender.apply(this,arguments);}finally{sync(!!G?.wb&&!G.over&&(window.__wdWBG?.dangerOn?.()??(typeof dangerOn==='function'?dangerOn():false)),nowMs());}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
 window.WDWorldBossDanger={sync,hide,stats};
})();
