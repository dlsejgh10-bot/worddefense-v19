(function(){'use strict';
 const endpoint='https://word-defense-adbf8.web.app/network-health.json';
 let lastOK=0,phase='',pending=null,timer=0,failures=0,root,previousFocus;
 const qa=()=>window.__wdQA===true; // 12/07: local QA (localhost/file) never talks to live servers, so the connection gate stays open there.
 const blocked=()=>!qa()&&(window.__wdNetworkBlocked===true||navigator.onLine===false||Date.now()-lastOK>45000);
 window.__wdNetworkBlocked=true;
 function mount(){if(root)return;root=document.createElement('div');root.id='wd-network-gate';root.hidden=true;root.innerHTML='<section role="alertdialog" aria-modal="true" aria-labelledby="wd-network-title"><h2 id="wd-network-title"></h2><p></p><button type="button">재시도</button></section>';document.body.append(root);root.querySelector('button').onclick=()=>check();root.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();root.querySelector('button').focus();}};}
 function publish(next){if(phase===next)return;const wasBlocked=window.__wdNetworkBlocked;phase=next;window.__wdNetworkBlocked=next!=='connected';mount();root.hidden=next==='connected';
  if(next!=='connected'){root.querySelector('h2').textContent=next==='checking'?'서버에 연결하는 중이에요':'인터넷 연결을 확인해주세요';root.querySelector('p').textContent=next==='checking'?'잠시만 기다려주세요.':'연결이 확인되면 게임을 계속할 수 있어요.';const b=root.querySelector('button');b.disabled=next==='checking';b.textContent=next==='checking'?'연결 중…':'재시도';
   if(!wasBlocked){previousFocus=document.activeElement;previousFocus?.blur?.();}if(next!=='checking')b.focus();
  }else if(previousFocus?.isConnected){previousFocus.focus?.();previousFocus=null;}
  window.dispatchEvent(new CustomEvent('wd-connectivity-change',{detail:{connected:next==='connected',phase:next}}));
 }
 function probe(){return new Promise(resolve=>{let xhr;const sent=performance.now();try{xhr=new XMLHttpRequest();xhr.open('GET',endpoint+'?t='+Date.now());xhr.responseType='json';xhr.timeout=6500;xhr.onload=()=>{const ok=xhr.status===200&&xhr.response?.service==='word-defense-connectivity'&&xhr.response?.version===1;
  // 12/07: server clock for daily resets (Date header exposed by Firebase Hosting headers). Missing header = previous behaviour.
  if(ok)try{const ms=Date.parse(xhr.getResponseHeader('Date')||'');if(ms>0)window.WDTime?.anchor(ms,performance.now()-sent);}catch(e){}
  resolve(ok);};xhr.onerror=xhr.ontimeout=xhr.onabort=()=>resolve(false);xhr.send();}catch(e){resolve(false);}});}
 function schedule(){clearTimeout(timer);if(document.hidden)return;timer=setTimeout(check,blocked()?Math.min(60000,5000*Math.pow(2,Math.min(4,Math.max(0,failures-1)))):20000);}
 function check(){if(qa()){publish('connected');return Promise.resolve(true);}if(pending)return pending;if(navigator.onLine===false){publish('offline');schedule();return Promise.resolve(false);}if(blocked())publish('checking');
  pending=probe().then(ok=>{ok=ok&&navigator.onLine!==false;if(ok){lastOK=Date.now();failures=0;}else failures++;publish(ok?'connected':'offline');return ok;}).finally(()=>{pending=null;schedule();});return pending;
 }
 window.WDConnection=Object.freeze({get blocked(){return blocked();},get ready(){return !blocked();},get phase(){return phase;},check,ensure(force=false){return !force&&!blocked()&&Date.now()-lastOK<15000?Promise.resolve(true):check();}});
 for(const name of ['pointerdown','pointerup','click','touchstart','touchend','keydown','keyup','keypress','wheel'])window.addEventListener(name,e=>{if(blocked()&&!e.target?.closest?.('#wd-network-gate')){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
 window.addEventListener('offline',()=>{publish('offline');schedule();});window.addEventListener('online',check);window.addEventListener('pageshow',check);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else check();});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check,{once:true});else check();
})();
