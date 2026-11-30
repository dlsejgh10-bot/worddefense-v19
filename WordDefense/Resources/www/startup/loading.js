(()=>{
 'use strict';
 const root=document.getElementById('wd-startup');if(!root)return;
 const label=root.querySelector('.start-label'),fill=root.querySelector('.start-fill'),track=root.querySelector('.start-track'),retry=root.querySelector('.start-retry');
 let done=false,progress=0,phrase=0,failed=false,warm=0;
 const dots=['.','..','...','..','.',''];
 label.textContent='히얏흐얏.';
 const words=setInterval(()=>{if(!failed)label.textContent='히얏흐얏'+dots[(++phrase)%dots.length]},320);
 function set(v){if(done||failed)return;progress=Math.max(progress,Math.min(1,Number(v)||0));fill.style.width=(progress*100)+'%';track.setAttribute('aria-valuenow',Math.round(progress*100));}
 function finish(){if(done)return;done=true;setTimeout(()=>{root.remove();clearInterval(words);clearInterval(watch);clearTimeout(timeout);window.__wdStartupClosed=true},0)}
 function fail(){if(done||failed)return;failed=true;clearInterval(words);label.textContent='다시 해볼까?';retry.hidden=false;root.setAttribute('aria-busy','false');}
 retry.addEventListener('click',()=>location.reload());
 window.WDStartup={set,fail};
 const watch=setInterval(()=>{
  if(window.__wdFailed){fail();return;}
  if(window.__wdLoaded&&window.WDLobby?.state&&document.readyState!=='loading'){
   /* t73: 닫기 전에 탭·배틀패스 화면을 로딩 화면 뒤에서 한 번씩 미리 그림 (최대 6초) */
   if(typeof window.__wdWarm==='function'&&!warm){warm=1;set(Math.max(progress,.9));Promise.resolve().then(()=>window.__wdWarm()).catch(()=>{}).then(()=>{warm=2;});}
   if(typeof window.__wdWarm!=='function'||warm===2){set(1);finish();}
  }
 },50);
 const timeout=setTimeout(fail,60000);
 set(.02);
})();
