/* CI/diag only: drive tabs, measure tab-switch frames + layout, ask the runner for screenshots ("SHOT name") */
(async function () {
  if (window.__wdDiagRan) return; window.__wdDiagRan = 1;
  const log = m => { const s = typeof m === 'string' ? m : JSON.stringify(m); try { window.webkit.messageHandlers.WDNative.postMessage({ method: 'diagLog', id: '0', msg: s }); } catch (e) {} try { (window.__diagOut || (window.__diagOut = [])).push(s); console.log('WDDIAG ' + s); } catch (e) {} };
  const sl = ms => new Promise(r => setTimeout(r, ms));
  const visibleAssetsReady=async label=>{
    const began=performance.now(),images=[...document.images].filter(im=>{
      const r=im.getBoundingClientRect(),c=getComputedStyle(im);
      return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&c.visibility!=='hidden'&&c.display!=='none';
    });
    let timer;try{await Promise.race([
      Promise.all(images.map(async im=>{if(!im.getAttribute('src'))throw Error('Visible image has no source: '+label);await im.decode();if(!im.naturalWidth)throw Error('Visible image decoded empty: '+label);})),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Visible image preparation timed out: '+label)),10000);})
    ]);}finally{clearTimeout(timer);}
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    log({visiblePreparation:{label,images:images.length,elapsedMs:Math.round(performance.now()-began)},scope:'Visible image decode and two paint frames; transition metrics remain separate and unchanged'});
  };

  try {
    if (!localStorage.getItem('wd_diag_seed')) {
      const S = { nick: '배고픈여우', gold: 50000, gems: 5000, tut: { intro: 3, lobby: 3, battle: 3, defeat: 3, draw: 3, sword: 3, relic: 3, inbox: 3, wb: 3, bp: 3, win1: 3 } };
      const gd=Math.floor((Date.now()+9*3600e3)/86400e3);S.tut['G'+Math.floor((gd+3)/7)+'_'+((gd+3)%7+7)%7]=3;
      localStorage.clear(); localStorage.setItem('wd_main_v1', JSON.stringify(S)); localStorage.setItem('wd_diag_seed', '1'); log('seeded, reloading'); location.reload(); return;
    }
  } catch (e) { log('seed err ' + e); }
  for (let i = 0; i < 300 && !(window.WDLobby && document.querySelector('#wdl-tabs .tab')); i++) await sl(200);
  const startupBegin=performance.now();
  for(let i=0;i<600&&!window.__wdStartupClosed;i++){
    if(document.querySelector('#wd-startup[aria-busy="false"]'))throw Error('Startup failed before UI diagnostics');
    await sl(200);
  }
  if(!window.__wdStartupClosed||document.getElementById('wd-startup'))throw Error('Startup still covers the game; refusing hidden-tab measurements');
  log({startupClosed:true,waitMs:Math.round(performance.now()-startupBegin)});
  // Run the fixed source's saved-progress reload after the normal checks.
  // Keep the historical baseline's original first-start frame measurements.
  const coldKey='wd_diag_cold_after_checks';
  const coldState=()=>{const s=WDLobby.state,levels=v=>Object.entries(v||{}).sort(([a],[b])=>a.localeCompare(b)).map(([k,o])=>[k,o.lv,o.s||0,o.p||0]);return {uid:s.uid,gold:s.gold,gems:s.gems,enhStone:s.enhStone,skStone:s.skStone,keys:s.keys,equip:s.equip,heroes:levels(s.heroLv),relics:levels(s.relics),swords:levels(s.swords)};};
  const coldSaved=window.WD_APP?.platform==='ios'&&window.__wdWarmStatus?localStorage.getItem(coldKey):null;
  await sl(1000);
  if(window.WDConnection){for(let i=0;i<100&&!WDConnection.ready;i++)await sl(200);if(!WDConnection.ready)throw Error('Online gate did not confirm backend access');}
  let heroPaints=0;const originalClear=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.classList?.contains('hr-starlight'))heroPaints++;return originalClear.apply(this,args);};
  const clean = async () => { document.querySelectorAll('#wdl-ov .mback').forEach(e => WDLobby.closeModal(e)); for(let i=0;i<100&&document.querySelector('#wdl-ov .mback');i++)await sl(50); if(document.querySelector('#wdl-ov .mback'))throw Error('Modal did not close'); await sl(400); };
  for(const t of (window.WDTut?.TUT||[]))WDLobby.state.tut[t.id]=3;
  await clean(); await WDLobby._att.exitToLobby('home'); await sl(1500); await clean();
  if(!WDLobby.open||document.querySelector('#wdl').hidden)throw new Error('Lobby is not visible before UI diagnostics');
  const R = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; };
  const cs = getComputedStyle(document.documentElement);
  log({ ua: navigator.userAgent, inner: [innerWidth, innerHeight], dpr: devicePixelRatio, cls: document.documentElement.className, wst: cs.getPropertyValue('--wst'), wsb: cs.getPropertyValue('--wsb'), q: location.search });
  const shot = async n => {
    await sl(300);await visibleAssetsReady('shot:'+n);
    if(document.getElementById('wd-startup'))throw Error('Startup overlay reappeared before '+n);
    const cover=document.elementFromPoint(innerWidth/2,Math.max(60,SAFE.t+24));
    if(cover?.closest('#wd-startup,#wdl-login,#wdl-intro'))throw Error('A blocking screen covers '+n);
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Snapshot timed out '+n)),30000);
      window.__wdDiagShotDone=(name,ok)=>{if(name!==n)return;clearTimeout(timer);ok?resolve():reject(new Error('Snapshot failed '+n));};
      window.webkit.messageHandlers.WDNative.postMessage({method:'diagShot',name:n});
    });
    log('SAVED '+n);
  };
  if(coldSaved){
    if(!WDLobby._b146.loaded())throw Error('Existing save is not loaded after restart');
    if(JSON.stringify(coldState())!==coldSaved)throw Error('Existing progress changed during cold startup');
    const pixels=Object.fromEntries(Object.entries(__wd.SPR.mobs).map(([k,v])=>{const d=v.c.getContext('2d').getImageData(0,0,v.c.width,v.c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>16)n++;return[k,n];}));
    if(Object.keys(pixels).length<20||Object.values(pixels).some(n=>n<50))throw Error('Missing monster pixels after cold startup');
    await shot('lobbycold');log({nativeColdReloadVerified:true,retained:coldState(),monsterPixelsAfterColdReload:pixels,app:window.WD_APP,warm:window.__wdWarmStatus});log('DONE');return;
  }
  await shot('lobby');

  // maryong85Regression: inspect the actual native WKWebView, never a hidden layer.
  const checkInside=(child,parent,label)=>{const a=child.getBoundingClientRect(),b=parent.getBoundingClientRect();if(a.width<=0||a.height<=0||a.left<b.left-1||a.right>b.right+1||a.top<b.top-1||a.bottom>b.bottom+1)throw Error('Outside sword frame: '+label);};
  WDLobby.go('sword',{force:true,noanim:true});await sl(700);
  document.querySelector('[data-act="cell"][data-k="sword"][data-i="5"]').click();await sl(800);
  {const modal=document.querySelector('.swu-modal'),panel=modal.querySelector('.swu-panel');for(const cls of ['.swu-header','.swu-core','.swu-cost','.swu-actions'])checkInside(panel.querySelector(cls),panel,cls);for(const cls of ['#wdl-ehero','.swu-values'])checkInside(panel.querySelector(cls),panel.querySelector('.swu-core'),cls);log({swordPopupNative:true,modal:R(modal),panel:R(panel)});await shot('swordpopup');}
  await clean();WDLobby.go('home',{force:true,noanim:true});await sl(500);
  // Programmatic click has no fresh physical pointerdown, so let the existing
  // modal-removal compatibility-click guard expire. Never disable that guard.
  for(let i=0;i<100&&document.querySelector('#wdl-ov .mback');i++)await sl(50);
  if(document.querySelector('#wdl-ov .mback'))throw Error('Sword popup did not finish closing');
  await sl(400);
  const weekendErrors85=[];const weekendError85=e=>weekendErrors85.push(String(e.message||e.reason||e));addEventListener('error',weekendError85);addEventListener('unhandledrejection',weekendError85);
  const trigger85=document.querySelector('.wd-weekend-trigger');log({weekendBeforeClick:{handler:typeof trigger85?.onclick,calendar:WeekendRules.calendar(WDWeekendHost.now()),date:new Date().toISOString()}});
  trigger85.click();log({weekendAfterClick:{host:!!document.querySelector('#wd-weekend-view'),errors:weekendErrors85}});let weekend,home85;
  for(let i=0;i<200&&!home85;i++){await sl(150);weekend=document.querySelector('#wd-weekend-view iframe')?.contentWindow;const h=weekend?.document.querySelector('#home-frame')?.contentWindow;if(h?.compositionReady&&h.weekendUiReady)home85=h;}
  if(!home85){
    const w=document.querySelector('#wd-weekend-view iframe')?.contentWindow,h=w?.document.querySelector('#home-frame')?.contentWindow;
    log({weekendLoadFailure:{hostPresent:!!document.querySelector('#wd-weekend-view'),frameUrl:w?.location.href,homeUrl:h?.location.href,compositionReady:h?.compositionReady,uiReady:h?.weekendUiReady,compositionError:h?.compositionError,gameError:w?.gameError,loading:h?.document.getElementById('loading')?.textContent,failedImages:h?[...h.document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')):[],resources:h?.performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').slice(-2).join('/'),duration:Math.round(r.duration)}))}});
    await shot('weekendloadfailure');throw Error('Weekend home did not finish loading');
  }
  const buttonPixels=()=>{const b=home85.layerLayout.button,c=home85.document.getElementById('home-sharp-ui'),d=c.getContext('2d').getImageData(b.x|0,b.y|0,b.w|0,b.h|0).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>16)n++;return n;};
  const initialButton=buttonPixels();if(initialButton<1000)throw Error('Initial weekend button missing');
  home85.setHomeRenderHeight(home85.homeRenderInfo.logical[1]);await sl(150);if(buttonPixels()<1000)throw Error('Weekend button lost on unchanged resize');
  weekend.document.querySelector('#auto').checked=true;await weekend.GameHome.start();
  for(let i=0;i<200&&weekend.rhythmGame?.state.mode!=='playing';i++)await sl(100);
  if(weekend.rhythmGame?.state.mode!=='playing')throw Error('Weekend practice did not start');
  weekend.rhythmGame.finish(false);weekend.document.querySelector('#return').click();await sl(700);
  if(!weekend.GameHome.visible||buttonPixels()<1000)throw Error('Weekend button missing after a run');
  await shot('weekendreturn');log({weekendReturnNative:true,initialButtonPixels:initialButton,returnedButtonPixels:buttonPixels(),practice:true});
  WDWeekendHost.exitToLobby();await sl(500);
  for(const wb of [false,true]){await WDLobby._att.startGame(null,wb?{hp:5e8,maxHp:5e8,period:1}:undefined);await sl(1600);window.__wdOMPause=true;G.toasts=[];if(G.wb){G.wb.strikes=[];G.wb.boltT=G.wb.nextMob=1e9;G.insp=G.wb.boss;if(mobName(G.insp)!=='마룡')throw Error('Wrong battle boss display name');}G.insp=null;render();await sl(450);const r=cv.getBoundingClientRect(),q=r.width/W,gap=innerHeight-r.top-(HUD.reroll.y+HUD.reroll.h)*q;if(gap<12||gap>25)throw Error('Unexpected iPhone footer inset '+gap);const cr=WDCornerButtons.speedRect(),controlGap=(HUD.frame.y-cr.y-cr.h)*q;if(controlGap<7||controlGap>9)throw Error('Bottom icon overlaps frame');if(wb){const c=__wdWBBGD(),d=c.getContext('2d').getImageData(0,0,c.width,160).data;let worst=0;for(let y=0;y<160;y++){let n=0;for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(d[i]===105&&d[i+1]===98&&d[i+2]===115)n++;}worst=Math.max(worst,n/c.width);}if(worst>.1)throw Error('Flat grey background strip');log({nativeMapSeamFixed:true,maxGreyRow:worst,controlGap});}await shot(wb?'maryongfooter':'normalfooter');log({footerNative:true,worldBoss:wb,gap,iphoneLift:WDWoodHUD.iphoneLift});window.__wdOMPause=false;await WDLobby._att.exitToLobby('home');await sl(400);}

  log('Main-tab diagnostics exclude the separately hosted weekend game.');
  if(window.__wdDiagIncludeWeekend)try {
    document.querySelector('.wd-weekend-trigger')?.click();
    let home;
    for(let i=0;i<100&&!home;i++){await sl(200);const w=document.querySelector('#wd-weekend-view iframe')?.contentWindow;const h=w?.document.querySelector('#home-frame')?.contentWindow;if(h?.compositionReady)home=h;}
    if(home){home.__wdLobbyProfOn=true;home.__wdLobbyTimes=[];const before=home.discoEffects.frames;await sl(5000);const times=home.__wdLobbyTimes.slice().sort((a,b)=>a-b);log({weekendRender:home.homeRenderInfo,weekendFrames5s:home.discoEffects.frames-before,weekendRenderMeanMs:times.reduce((a,b)=>a+b,0)/times.length,weekendRenderP95Ms:times[Math.floor(times.length*.95)]});await shot('weekend');}
    window.WDWeekendHost?.exitToLobby();await sl(800);
  } catch(e){log('weekend error '+e);}
  /* Capture every frame until the 1.7s timer actually resumes, including stalls longer than that window. */
  window.__fd = []; let last = 0, rafClock = null;
  const f = timestamp => { const now=performance.now(); rafClock={timestamp,now,gap:now-timestamp}; if(last)window.__fd.push([now,now-last]);last=now;requestAnimationFrame(f);};requestAnimationFrame(f);
  for(let i=0;i<100&&window.__fd.length<2;i++)await sl(100);
  log({frameClock:rafClock,visibility:document.visibilityState,framesBeforeTabs:window.__fd.length});
  if(window.__fd.length<2)throw Error('Simulator produced no animation frames before tab measurements');
  const tabEl = n => [...document.querySelectorAll('#wdl-tabs .tab')].find(x => x.textContent.includes(n));
  const tap = el => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', o)); try { const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] })); } catch (e) {}
    el.dispatchEvent(new PointerEvent('pointerup', o)); el.dispatchEvent(new MouseEvent('click', o)); };
  try { WDLobby.go('hero'); await sl(800);const S=WDLobby.state;S.heroLv||={};for(const card of document.querySelectorAll('.hr-card'))S.heroLv[card.dataset.k]={lv:20,s:10};S.swords[1]={lv:10};S.equip=1;WDLobby.go('hero',{force:true,noanim:true});await sl(1200); await shot('herotop'); const grid=document.querySelector('.hr-grid'); if(grid){grid.scrollTop=grid.scrollHeight;await sl(600);await shot('heroend');log({heroCards:document.querySelectorAll('.hr-card').length,heroScroll:grid.scrollTop,heroTestButtons:document.querySelectorAll('.hr-qa-combat').length});} WDLobby.go('home');await sl(500); } catch(e){log('hero error '+e);}
  // Timers can resume before the next paint after an expensive tab switch.
  // Await that paint too, preserving its entire stall in the frame samples.
  const nextVisibleFrame = () => new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('No visible animation frame for 30 seconds')),30000);
    requestAnimationFrame(()=>{clearTimeout(timeout);resolve();});
  });
  const seq = ['상점', '유물', '속성검', '영웅', '전투', '유물', '영웅', '속성검', '상점', '전투'];
  const res = [];
  for (let round = 0; round < 2; round++) for (const n of seq) {
    const t0 = performance.now(); tap(tabEl(n)); await sl(1700); await nextVisibleFrame();
    const fr = window.__fd.filter(a => a[0] > t0).map(a => a[1]);
    if(!fr.length)throw Error('No visible animation frames after '+n);
    res.push({ n, round, max: Math.round(Math.max(...fr)), j33: fr.filter(d => d > 34).length, j50: fr.filter(d => d > 50).length, sum: fr.reduce((a, b) => a + b, 0), cnt: fr.length });
  }
  const agg = rs => ({ worstFrame: Math.max(...rs.map(r => r.max)), meanWorst: Math.round(rs.reduce((a, r) => a + r.max, 0) / rs.length), jank34: rs.reduce((a, r) => a + r.j33, 0), jank50: rs.reduce((a, r) => a + r.j50, 0), fps: +(rs.reduce((a, r) => a + r.cnt, 0) / rs.reduce((a, r) => a + r.sum, 0) * 1000).toFixed(1) });
  log({ tabs1: agg(res.filter(r => !r.round)), tabs2: agg(res.filter(r => r.round)), per: res.map(r => r.n + r.round + ':' + r.max).join(' ') });
  const steadyFrames=async(label,scroll)=>{
    const times=[],scrollWork=[],begin=performance.now();let previous=begin;
    await new Promise(resolve=>{const tick=()=>{const now=performance.now();times.push(now-previous);previous=now;
      if(scroll){const workStart=performance.now();scroll.scrollTop=(Math.sin((now-begin)/900-Math.PI/2)+1)/2*(scroll.scrollHeight-scroll.clientHeight);scrollWork.push(performance.now()-workStart);}
      if(now-begin<4000)requestAnimationFrame(tick);else resolve();};requestAnimationFrame(tick);});
    times.sort((a,b)=>a-b);scrollWork.sort((a,b)=>a-b);log({steady:label,frames:times.length,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1),...(scroll?{scrollWorkP95:scrollWork[Math.floor(scrollWork.length*.95)],scrollWorkMax:scrollWork.at(-1),scrollExtent:scroll.scrollHeight-scroll.clientHeight}: {})});
  };
  for(const r of ['home','sword','relic','hero','shop']){
    tap(tabEl({home:'전투',sword:'속성검',relic:'유물',hero:'영웅',shop:'상점'}[r]));await sl(1000);await visibleAssetsReady('steady:'+r);const paintsBefore=heroPaints;await steadyFrames(r,null);if(r==='hero'){log({visibleHeroPaints:heroPaints-paintsBefore});if(heroPaints<=paintsBefore)throw Error('Visible hero effects did not paint');}
    if(r==='hero')await steadyFrames('heroScroll',document.querySelector('.hr-grid'));
  }
  WDBP.open();await sl(1200);await shot('battlepass');await steadyFrames('battlepass',null);await steadyFrames('battlepassScroll',document.querySelector('#wdl-ov .bpl'));
  log({renderLifecycle:{backdrop:document.getElementById('wdl-bgfill')?.dataset.rasterBackdrop||null,covered:document.getElementById('wdl-app')?.classList.contains('wd-modal-covered'),hiddenRunning:document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.target?.closest('.wd-parked')).length}});
  const baseline=!document.querySelector('link[href*="render-lifecycle.css"]');
  if(!baseline&&document.getElementById('wdl-bgfill')?.dataset.rasterBackdrop!=='1')throw Error('Static backdrop cache did not render');
  if(!baseline&&document.getAnimations().some(a=>a.playState==='running'&&a.effect?.target?.closest('.wd-parked')))throw Error('Parked tab animation still running');
  await clean();await sl(500);
  /* same taps with single changes switched on, to see what the cost is on a real WKWebView */
  const VAR = [['base', '#wdl .view{contain:none;transform:none}#wdl .view.enter,#wdl .view.leave{will-change:auto}'], ['layers', '']];
  for (const [vn, css, jsf] of VAR) {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); const undo = jsf ? jsf() : null; await sl(300);
    const rr = [];
    for (const n of seq) { const t0 = performance.now(); tap(tabEl(n)); await sl(1700); await nextVisibleFrame(); const fr = window.__fd.filter(a => a[0] > t0).map(a => a[1]); if(!fr.length)throw Error('No visible variant frames after '+n);rr.push({ n, round: 0, max: Math.round(Math.max(...fr)), j33: fr.filter(d => d > 34).length, j50: fr.filter(d => d > 50).length, sum: fr.reduce((a, b) => a + b, 0), cnt: fr.length }); }
    log({ variant: vn, r: agg(rr) }); st.remove(); if (undo) undo(); await sl(300);
  }
  tap(tabEl('상점')); await sl(1500);
  log({ shop: [...document.querySelectorAll('#wdl .sgrid .sc')].slice(0, 6).map(e => R(e)[1]), tabs: R(document.querySelector('#wdl-tabs')), app: R(document.querySelector('#wdl .wdl-app')), view: R(document.querySelector('#wdl .view.on') || document.querySelector('#wdl .view')) });
  const dailyHeights=[...document.querySelectorAll('.shop-daily>.sc')].map(c=>c.getBoundingClientRect().height);log({dailyHeights});if(dailyHeights.length!==6||dailyHeights.some(h=>h<100))throw new Error('Daily shop card collapsed');
  await shot('shop');
  if(window.__wdWarmStatus){
    const section=document.querySelector('.view[data-vr="shop"] .sgrid.g2');section.scrollIntoView({block:'center'});
    for(let i=0;i<100&&section.querySelectorAll('.sc.k-gem').length!==6;i++)await sl(100);
    const cards=[...section.querySelectorAll('.sc.k-gem')];if(cards.length!==6)throw Error('Missing weekly gem products');
    cards[5].scrollIntoView({block:'center'});await sl(1000);
    const chest=cards[5].querySelector('.sc-art img');await Promise.race([chest.decode(),sl(10000).then(()=>{throw Error('Gem chest decode timeout');})]);
    await sl(500);const cr=chest.getBoundingClientRect(),sr=cards[5].querySelector('.sc-slot').getBoundingClientRect();
    if(cr.height<10||cr.top<sr.top-2||cr.bottom>sr.bottom+2||cr.left<sr.left-2||cr.right>sr.right+2)throw Error('67,000 gem chest escaped its product slot');
    await shot('gem67000');log({gem67000InsideSlot:true,chest:R(chest),slot:R(cards[5].querySelector('.sc-slot'))});
    tap(tabEl('전투'));await sl(800);const oldRelics=WDLobby.state.relics;WDLobby.state.relics={};WDLotto.mount();
    tap(document.querySelector('.home [data-act="lottoOpen"]'));
    for(let i=0;i<100&&WDLotto.popup?.snapshot().phase!=='locked';i++)await sl(100);
    if(WDLotto.popup?.snapshot().phase!=='locked'||document.querySelector('[data-lotto-ad]').disabled||!document.querySelector('[data-lotto-open]').disabled)throw Error('Lv0 lottery ad/open conditions incorrect');
    tap(document.querySelector('.lt-count'));if(WDLotto.popup.element.hidden)throw Error('Inside lottery tap closed the popup');
    const longPlate=document.querySelector('.lt-lock-plate');await longPlate.decode();const plate=longPlate.getBoundingClientRect(),ad=document.querySelector('[data-lotto-ad]').getBoundingClientRect(),odds=document.querySelector('[data-lotto-odds]').getBoundingClientRect();if(Math.abs(plate.width/plate.height-longPlate.naturalWidth/longPlate.naturalHeight)>.01||plate.bottom>=ad.top||ad.bottom>=odds.top)throw Error('Lottery native wide button distorted or overlapped');
    await shot('lottolv0');tap(WDLotto.popup.element);if(!WDLotto.popup.element.hidden)throw Error('Lottery outside tap did not close');
    WDLobby.state.relics=oldRelics;WDLotto.mount();
    const rw=WDBP.RW;if(rw.f[46].gold!==30000||rw.p[46].gold!==300000||rw.p[48].sk!==100||rw.p[49].stone!==50)throw Error('Updated battlepass payouts mismatch');
    const oldBP=JSON.parse(JSON.stringify(WDBP.st()));Object.assign(WDBP.st(),{exp:4900,prem:1,pfx:1});WDBP.open();await sl(600);
    document.querySelector('.bpr[data-lv="47"]').scrollIntoView({block:'center'});await shot('bpupdated');await clean();WDLobby.state.bp=oldBP;
    log({lottoLv0AdEnabled:true,lottoOpeningStillLocked:true,lottoOutsideClose:true,battlepassUpdated:{free46:30000,premium46:300000,premium48SkillStones:100,premium49EnhanceStones:50}});
  }
  tap(tabEl('유물')); await sl(1500);
  log({ relic: [...document.querySelectorAll('#wdl .rl-grid > *, #wdl .grid .rcell')].slice(0, 6).map(e => R(e)[1]) });
  await shot('relic');
  const sc = document.querySelector('#wdl .view.on') || document.querySelector('#wdl .view'); if (sc) { const s = [...sc.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (s) s.scrollTop = 400; } await sl(600);
  await shot('relic2');
  tap(tabEl('전투')); await sl(1200); try { WDLobby.go('home'); } catch (e) {} await sl(800);
  try { WDLobby._att.startGame(null); } catch (e) { log('start err ' + e); }
  for (let k = 0; k < 150; k++) { if (window.__wd && __wd.G && __wd.G.towers) break; await sl(100); }
  await sl(4500); await clean();
  await shot('battle');
  const nonempty = c => { const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>16)n++;return n; };
  const monsters=Object.fromEntries(Object.entries(__wd.SPR.mobs).map(([k,v])=>[k,nonempty(v.c)]));
  log({monsterPixels:monsters});
  if(Object.keys(monsters).length<20||Object.values(monsters).some(n=>n<50))throw Error('Missing monster pixels');
  for(const [key,a] of Object.entries(__wd.ANIM))if(a.frames.some(c=>nonempty(c)<50))throw Error('Blank attack frame '+key);
  G.noPartnerAI=true;G.partnerQ=[];G.spawnQ=[];G.towers=[];G.grid.me.forEach(r=>r.fill(null));G.grid.partner.forEach(r=>r.fill(null));G.mobs=[];G.banner=null;G.over=null;G.waveT=9999;G.speed=1;
  for(const side of ['me','partner'])for(let i=0;i<15;i++){const w=Object.keys(DICT).find(w=>w.length===5&&DICT[w][0]===i%11);if(w){const t=placeTower(side,w,{r:Math.floor(i/5),c:i%5});t.born=0;t.hideUntil=0;t.desc7=0;anim3(t);}}
  for(let i=0;i<96;i++){spawnMob({type:'slime',wave:30,portal:i%2?'bot':'top'});const m=G.mobs.at(-1);m.d=m.path.entryLen+(i%48)/48*m.path.loopLen;m.hp=m.maxHp=1e12;m.spawnT=2;}
  await sl(3000);
  const start=performance.now();await sl(20000);const frames=window.__fd.filter(a=>a[0]>start).map(a=>a[1]).sort((a,b)=>a-b);
  if(!frames.length)throw Error('No animation frame samples during heavy combat');
  log({combat:{frames:frames.length,p50:frames[Math.floor(frames.length*.5)],p95:frames[Math.floor(frames.length*.95)],mobs:G.mobs.length,towers:G.towers.length,frameErrors:window.__frameErr||0,scope:'iOS simulator, 96 monsters and 30 towers, 20 seconds'}});
  if(window.__frameErr)throw Error('Combat render errors');
  await shot('battleheavy');
  if(window.WDViewportFlash?.danger){
    WDViewportFlash.danger(1);
    const c=document.getElementById('wd-danger-viewport'),r=c?.getBoundingClientRect();
    if(!c||c.hidden||r.x!==0||r.y!==0||Math.abs(r.width-innerWidth)>1||Math.abs(r.height-innerHeight)>1)throw Error('Danger border did not cover the viewport');
    const g=c.getContext('2d'),sx=c.width/innerWidth,sy=c.height/innerHeight;
    const alpha=(x,y)=>g.getImageData(Math.min(c.width-1,Math.round(x*sx)),Math.min(c.height-1,Math.round(y*sy)),1,1).data[3];
    const edges=[alpha(innerWidth/2,1),alpha(innerWidth/2,innerHeight-2),alpha(1,innerHeight/2),alpha(innerWidth-2,innerHeight/2)];
    if(edges.some(a=>!a)||getComputedStyle(c).pointerEvents!=='none')throw Error('Danger border missing an edge or blocking input');
    log({dangerViewport:{width:r.width,height:r.height,edges,safeTop:SAFE.t}});
  }
  await WDLobby._att.exitToLobby('home');await sl(1000);await WDLobby._att.startGame();await sl(4000);
  if(!G.mobs.length)throw Error('No monsters after battle reentry');
  await shot('battlereentry');
  if(window.WDSummonTiles && WDSummonSelector.open.toString().includes('sourceTile')){
    G.tiles=[];G.items.me=[];G.banner=null;G.waveT=30;G.tileT=1;
    for(let i=0;i<6;i++){const h=homeRect(i);G.tiles.push(mkCard(i<5?'':'가',h.x+h.w/2,h.y+h.h/2,h.w,h.h,{i,summonTicket:i<5?'sum'+(i+2):null}));}
    await sl(1200);await shot('summoncards');
    for(const k of ['sum2','sum3','sum4','sum5','sum6']){
      const tile=G.tiles.find(t=>t.summonTicket===k),r=cv.getBoundingClientRect();
      const l=window.WDWoodHUD?.viewportLayout;
      const o={bubbles:true,cancelable:true,clientX:l?l.left+tile.x/W*l.width:r.left+tile.x*r.width/W,clientY:l?l.top+(tile.y-l.sy/l.k)/((cv.height-l.sy)/l.k)*l.height:r.top+tile.y*r.height/H,pointerId:41,pointerType:'touch',isPrimary:true};
      cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o));await sl(250);
      if(WDSummonSelector.debug()?.k!==k||tile.state!=='hand'||items('me').some(it=>it.k===k))throw Error('Lower summon card moved or failed to open '+k);
      if(l){const d=document.querySelector('#wd-summon-selector .ss-dim').getBoundingClientRect();if(Math.abs(d.left)>1||Math.abs(d.top)>1||Math.abs(d.right-innerWidth)>1||Math.abs(d.bottom-innerHeight)>1)throw Error('Summon popup did not dim full viewport');}
      if(k==='sum3')await shot('summonselector');
      document.querySelector('#wd-summon-selector .ss-cancel, #wd-summon-selector .ss-dim').click();await sl(450);
      if(WDSummonSelector.opened||tile.state!=='hand'||tile.summonClaimed)throw Error('Cancel consumed lower card '+k);
    }
    await shot('summoncancel');log({summonCards:{kinds:['sum2','sum3','sum4','sum5','sum6'],openWithoutTransfer:true,cancelKeepsCard:true}});
  }
  if(window.WDWoodHUD?.viewportLayout){
    const costs=WDHero.GOLD;if(costs.length!==29||costs.reduce((a,b)=>a+b,0)!==1995000||costs.some(n=>n%5000))throw Error('Rounded hero prices mismatch');
    const l=WDWoodHUD.viewportLayout,p=toLocal({clientX:l.left+l.width/2,clientY:l.top+l.height/2});
    if(Math.abs(p.x-W/2)>.05||l.scale<1||l.bottom>innerHeight+1||(innerWidth/innerHeight<=.75?(l.left>1||l.left+l.width<innerWidth-1):l.scale>1.081))throw Error('Bottom panel layout/input mismatch');
    G.elOpen=true;await sl(250);await shot('cameradim');
    const c=document.getElementById('wd-popup-exterior');if(!c||c.hidden)throw Error('Missing exterior popup shade');
    const cg=c.getContext('2d');if(cg.getImageData(c.width/2,c.height/2,1,1).data[3])throw Error('Popup exterior shade doubled the game center');
    if(SAFE.t>2&&!cg.getImageData(c.width/2,1,1,1).data[3])throw Error('Camera safe area stayed bright during popup');
    G.elOpen=false;await sl(100);if(!c.hidden)throw Error('Exterior popup shade survived close');
    log({nextBuildUI:{heroTotal:1995000,bottomScale:l.scale,bottom:l.bottom,cameraDim:true,centerNotDoubled:true}});await shot('bottompanel');
    window.WD_WB_RUN={hp:500000000,maxHp:500000000};newGame();G.banner=null;G.spawnQ=[];G.wb.radio=null;
    await sl(700);await shot('wbtop');log({worldBossSafeTop:{safe:SAFE.t,canvasTop:parseFloat(cv.style.top)||0,scope:'Actual WKWebView rendering; screenshot must be inspected'}});
    window.WD_WB_RUN=null;newGame();await sl(300);
  }
  if(window.WDStorage){
    for(let i=0;i<100&&!WDStorage.ready;i++)await sl(200);if(!WDStorage.ready)throw Error('Storage artwork failed to load');
    const paused=window.__wdOMPause;window.__wdOMPause=true;window.WD_WB_RUN=null;newGame();G.wave=41;G.banner=null;G.toasts=[];G.spawnQ=[];G.partnerQ=[];G.mobs=[];G.towers=[];G.storage=[];G.grid.me.forEach(r=>r.fill(null));G.grid.partner.forEach(r=>r.fill(null));G.storageOpen=true;
    await sl(350);await shot('storageempty');
    const role=ROLES.findIndex(r=>r.key==='warrior'),word=BYLEN[4].find(w=>DICT[w][0]===role);
    for(let i=0;i<3;i++){const T=placeTower('me',word,{r:0,c:i});T.born=0;T.hideUntil=0;if(!WDStorage.store(T))throw Error('Storage put failed');}
    const first=G.storage[0],id=first.id;
    if(G.storage.length!==3||G.towers.length||G.grid.me.flat().some(Boolean))throw Error('Storage duplicated or left an active unit');
    G.fx=[];G.toasts=[];await sl(400);await shot('storagethree');
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)placeTower('me',word,{r,c});
    if(WDStorage.take(first)||G.storage.length!==3)throw Error('Full field consumed stored unit');
    G.towers=[];G.grid.me.forEach(r=>r.fill(null));
    if(!WDStorage.take(first)||!G.towers.includes(first)||first.id!==id||G.storage.length!==2)throw Error('Storage take identity failed');
    G.fx=[];G.toasts=[];await sl(400);await shot('storagetake');
    log({storage:{capacity:3,storedUnitsInactive:true,fullFieldBlocked:true,takePreservesIdentity:true,artErrors:WDStorage.errors}});
    G.storageOpen=false;newGame();window.__wdOMPause=paused;
  }
  // Confirm custom-scheme fetch and native decoding of the exact bundled MP3s.
  // Run after frame sampling so this extra verification does not skew FPS.
  const audioPaths=[...new Set([...document.scripts].flatMap(s=>(s.textContent||'').match(/runtime-audio\/[a-f0-9]+\.mp3/g)||[]))];
  if(audioPaths.length){
    if(audioPaths.length!==3)throw Error('Expected three bundled BGM sources');
    const ac=new (window.AudioContext||window.webkitAudioContext)(),audio=[];
    try{for(const src of audioPaths){const response=await fetch(new URL(src,document.baseURI));if(!response.ok)throw Error('Bundled audio fetch failed: '+src+' status='+response.status+' type='+response.type);const bytes=await response.arrayBuffer(),buffer=await ac.decodeAudioData(bytes);if(!buffer.length||!buffer.numberOfChannels)throw Error('Empty bundled BGM');audio.push({src,status:response.status,frames:buffer.length,channels:buffer.numberOfChannels,sampleRate:buffer.sampleRate});}}finally{await ac.close();}
    log({bundledAudio:audio});
  }
  if(window.WD_APP?.platform==='ios'&&window.__wdWarmStatus){
    await WDLobby._att.exitToLobby('home');await sl(700);
    if(!WDLobby._b146.loaded()||!WDLobby._att.save(true))throw Error('Unable to save existing progress before cold reload');
    localStorage.setItem(coldKey,JSON.stringify(coldState()));log('cold-reload after completed frame/combat/audio checks');location.reload();return;
  }
  log('DONE');
})().catch(e=>{try{window.webkit.messageHandlers.WDNative.postMessage({method:'diagLog',id:'0',msg:'ERROR '+String(e.message||e)+' '+String(e.stack||'')})}catch(_){}});
