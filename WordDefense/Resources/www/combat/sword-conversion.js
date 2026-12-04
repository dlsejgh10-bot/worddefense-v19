/* Native equipment selection; existing sword levels/chance and save path remain authoritative. */
(() => {
  'use strict';
  const base = new URL('sword-conversion-assets/', document.currentScript.src), frame = new Image();
  frame.src=new URL('frame.webp',base).href;frame.onload=paint;
  const icon=el=>el?new URL('element-'+el+'.webp',base).href:'';
  const sounds=['','sizzle','wsplash','frost','pajik','hWind','hEarth','hPoison','hLight','hDark'];
  let root, panel, model=null, timer=0;
  const native=k=>(window.__V19A||{})[k]||'';
  const label=el=>ELEMS[el]?.name||WDSword.label(el);
  const conversionCost=()=>Math.min(5,Math.max(0,G?.swordConvertCount|0)+1);
  function build() {
    if(root)return;
    root=document.createElement('div');root.id='wd-sword-conversion';root.hidden=true;
    root.innerHTML='<div class="sc-dim"></div><div class="sc-wrap"><section class="sc-panel" role="dialog" aria-modal="true" aria-labelledby="sc-title"><canvas class="sc-frame" aria-hidden="true"></canvas><div class="sc-banner"><img class="sc-banner-art" alt=""><h2 id="sc-title">속성검 변환</h2><img class="sc-from" alt="현재 장착 속성"><img class="sc-to" alt="선택한 속성"><span class="sc-equipped-label"></span></div><p class="sc-hint">변환할 속성을 선택하세요</p><div class="sc-grid" role="radiogroup" aria-label="변환할 속성"></div><p class="sc-probability" aria-live="polite"></p><div class="sc-footer"><button class="sc-action sc-cancel" type="button">취소</button><button class="sc-action sc-confirm" type="button">변환</button></div></section></div>';
    document.body.append(root);panel=root.querySelector('.sc-panel');
    root.querySelector('.sc-banner-art').remove();root.querySelector('.sc-equipped-label').remove();
    for(let el=1;el<=9;el++){
      const b=document.createElement('button');b.className='sc-choice';b.type='button';b.dataset.el=el;b.setAttribute('role','radio');b.setAttribute('aria-label',label(el));
      const im=new Image();im.src=icon(el);im.alt='';
      const name=document.createElement('b');name.textContent=label(el);
      const equippedBadge=document.createElement('span');equippedBadge.className='sc-equipped';equippedBadge.textContent='장착중';
      b.append(im,name,equippedBadge);root.querySelector('.sc-grid').append(b);
      b.onclick=()=>{if(!model)return;model.selected=el;SFX.unlock();SFX.skillShot(sounds[el]);sync();};
    }
    root.querySelector('.sc-cancel').style.backgroundImage='url("'+native('btn_c_xs_red.webp')+'")';
    root.querySelector('.sc-confirm').style.backgroundImage='url("'+native('btn_c_xs_lime.webp')+'")';
    root.querySelector('.sc-cancel').onclick=cancel;
    // A touch opening the panel can synthesize its click on the newly shown dim.
    // Dismiss only when a new gesture actually began on that dim, with no delay.
    root.querySelector('.sc-dim').onclick=e=>{if(!model||model.dismissPointer==null)return;if(e.pointerId>0&&e.pointerId!==model.dismissPointer)return;cancel();};
    const confirm=root.querySelector('.sc-confirm');confirm.replaceChildren(document.createTextNode('변환 '));
    const clover=new Image();clover.src=window.__WD_CLOVER||(typeof IMG!=='undefined'?(typeof IMG.clover==='string'?IMG.clover:IMG.clover?.src):'')||'';clover.alt='클로버';const cost=document.createElement('span');cost.className='sc-cost';confirm.append(clover,cost);
    confirm.onclick=()=>{if(!model||model.busy||G!==model.game||G.over)return;const el=model.selected,cost=conversionCost();if(!el||el===WDSword.battleElement()||(G.stones|0)<cost)return;model.busy=true;
      if(WDSword.convertBattle(el)){G.stones-=cost;G.swordConvertCount=(G.swordConvertCount|0)+1;sync();SFX.play('success');root.classList.add('sc-success');
        const current=model;setTimeout(()=>{if(model===current)close();},650);
      }else model.busy=false;};
    root.addEventListener('pointerdown',e=>{if(model)model.dismissPointer=e.target.classList.contains('sc-dim')?e.pointerId:null;e.stopPropagation();});root.addEventListener('pointercancel',()=>{if(model)model.dismissPointer=null;});root.addEventListener('click',e=>e.stopPropagation());
    addEventListener('resize',position,{passive:true});visualViewport?.addEventListener('resize',position,{passive:true});
    addEventListener('wd-summon-frame-ready',paint);new ResizeObserver(paint).observe(panel);
    addEventListener('keydown',e=>{
      if(!model)return;
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}
      if(e.key==='Tab'){const bs=[...root.querySelectorAll('button:not(:disabled)')],first=bs[0],last=bs.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
    },true);
  }
  function sync() {
    if(!model)return;
    const equipped=WDSword.battleElement(),selected=model.selected;
    for(const b of root.querySelectorAll('.sc-choice')){const el=+b.dataset.el;b.classList.toggle('equipped',el===equipped);b.setAttribute('aria-checked',String(el===selected));}
    const from=root.querySelector('.sc-from');from.hidden=!equipped;if(equipped)from.src=icon(equipped);else from.removeAttribute('src');
    const target=root.querySelector('.sc-to');
    if(selected)target.src=icon(selected);else target.removeAttribute('src');
    root.querySelector('.sc-to').hidden=!selected;
    const probability=root.querySelector('.sc-probability');probability.replaceChildren();
    if(selected){const pct=+(WDSword.chanceFor(selected)*100).toFixed(1),line=document.createElement('span');line.append(pct+'% 확률로 ');const name=document.createElement('b');name.textContent=label(selected)+' 속성';name.style.color=['','#bd4116','#087cad','#27638a','#966000','#14765b','#7a542f','#527615','#966000','#58407b'][selected];line.append(name,'으로 변환');probability.append(line);}
    else probability.textContent='변환할 속성을 선택하세요';
    const cost=conversionCost();root.querySelector('.sc-cost').textContent=String(cost);
    root.querySelector('.sc-confirm').disabled=!selected||selected===equipped||(G.stones|0)<cost;
  }
  function paint(){
    if(!model||root.hidden)return;const c=root.querySelector('canvas'),w=panel.clientWidth,h=panel.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
    c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);const g=c.getContext('2d');g.scale(dpr,dpr);
    if(frame.complete&&frame.naturalWidth){const scale=w/frame.naturalWidth,top=400*scale,bot=90*scale;
      g.drawImage(frame,0,0,frame.naturalWidth,400,0,0,w,top);
      g.drawImage(frame,0,400,frame.naturalWidth,frame.naturalHeight-490,0,top,w,h-top-bot);
      g.drawImage(frame,0,frame.naturalHeight-90,frame.naturalWidth,90,0,h-bot,w,bot);}
  }
  function position(){
    if(!model)return;const r=cv.getBoundingClientRect();root.style.left=r.left+'px';root.style.top=r.top+'px';root.style.width=r.width+'px';root.style.height=r.height+'px';
    const width=Math.min(r.width*.74,390);root.style.setProperty('--sc-u',width/600+'px');
    const height=panel.offsetHeight;if(height>r.height-28)root.style.setProperty('--sc-u',width/600*(r.height-28)/height+'px');paint();
  }
  function watch(){clearTimeout(timer);if(!model)return;if(model.game!==G||G.over||!document.getElementById('wdl')?.hidden){close();return;}timer=setTimeout(watch,250);}
  function open(){
    if(!G||G.over||emoBlocked())return false;build();const selected=WDSword.battleElement()||null;
    model={game:G,selected,focus:document.activeElement,dismissPointer:null};G.swordConvertOpen=true;G.selTower=null;G.drag=null;root.hidden=false;sync();position();watch();
    requestAnimationFrame(()=>{if(model)root.querySelector('.sc-cancel').focus({preventScroll:true});});return true;
  }
  function close(){if(!model)return;const old=model;model=null;clearTimeout(timer);old.game.swordConvertOpen=false;root.hidden=true;root.classList.remove('sc-success');try{old.focus?.focus({preventScroll:true});}catch{}}
  function cancel(){if(model){SFX.play('back');close();}}
  const back=window.WDLobby?.back;if(back)WDLobby.back=function(){if(model){cancel();return true;}return back.apply(this,arguments);};
  window.WDSwordConvert={open,close,get opened(){return!!model;},get cost(){return conversionCost();},debug:()=>model?{equipped:WDSword.battleElement(),selected:model.selected,cost:conversionCost(),chance:model.selected?WDSword.chanceFor(model.selected):null}:null};
})();
