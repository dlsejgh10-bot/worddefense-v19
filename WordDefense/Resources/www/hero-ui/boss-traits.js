/* One source for boss trait labels and actual incoming damage multipliers. */
(()=>{'use strict';
 const current=()=>window.WDWorldBoss.get().traits;
 const forMob=m=>m?.wbBoss&&window.WDWorldBoss.catalog[m.wbBossId||m.wbTraitId]?.traits;
 const applies=m=>!!forMob(m);
 function multiplier(m,source){const data=forMob(m);if(!data)return 1;const el=typeof source==='number'?source:source?.el;return el===data.resistElement?data.resistMultiplier:el===data.weakElement?data.weakMultiplier:1;}
 function icon(name,box,dimensions){return `<svg viewBox="${box.join(' ')}" aria-hidden="true" focusable="false"><image href="hero-ui/assets/${name}" width="${dimensions[0]}" height="${dimensions[1]}"/></svg>`;}
 const art={dark:()=>icon('boss-trait-dark-v1.png',[195,195,850,850],[1254,1254]),cc:()=>icon('boss-trait-cc-v1.png',[50,70,1150,1150],[1254,1254]),percent:()=>icon('boss-trait-percent-v1.png',[60,50,1130,1170],[1254,1254])};
 function html(){return `<div class="wbx-traits" aria-label="보스 속성과 면역"><button data-act="wbTraits" type="button" aria-label="어둠 속성 · 보스 특성 보기">${art.dark()}</button></div>`;}
 const elements=[['물리','#aeb7c2'],['불','#d96a45'],['물','#498bc2'],['얼음','#8bbfd7'],['번개','#d1ad4e'],['바람','#6cae90'],['땅','#ac8158'],['독','#83ae54'],['빛','#d7bc70'],['어둠','#70518f']];
 function elementBadge(el=current().element){const [name,color]=elements[el]||elements[0];return `<span class="rp-tag wbt-element-badge" style="--gcol:${color}">${name} 속성</span>`;}
 function open(){   /* 12/10 사용자 지시: 발록 창과 같은 모양. 보스 데이터(이름·속성·면역·저항·취약·소개)에서 만들어서 월보가 바뀌면 자동으로 바뀜 */
  const d=current(),B=window.WDWorldBoss.get(),E=i=>elements[i]||elements[0],badges=[];
  badges.push([E(d.element)[0]+' 속성',E(d.element)[1]]);
  if(d.ccImmune)badges.push(['CC 면역','#8a5a2e']);
  if(d.percentImmune)badges.push(['체퍼뎀 면역','#7a3d5c']);
  if(d.resistElement!=null&&d.resistMultiplier<1)badges.push([E(d.resistElement)[0]+' 저항','#4a5160']);
  if(d.weakElement!=null&&d.weakMultiplier>1)badges.push([E(d.weakElement)[0]+' 취약',E(d.weakElement)[1]]);
  const img=B.art||document.querySelector('#wdl .wbx-boss img')?.src||'';
  const card=window.WDAltarSac?.bossCard;
  if(card){card({title:'월드 보스',img,name:d.name||B.name,badges,story:B.story||'',bg:'radial-gradient(ellipse at 50% 60%,'+E(d.element)[1]+',#120c1c 75%)'});return;}
  window.WDLobby?._pf.modal(`<div class="wbt-detail"><div class="wbt-head"><h3>${d.name}</h3>${elementBadge()}</div><div class="wbt-paper"><ul class="wbt-lines">${badges.map(b=>'<li>■ '+b[0]+'</li>').join('')}</ul></div></div>`,{cls:'ppm wbt-trait-pop'});}

 window.WDBossTraits=Object.freeze({get data(){return current();},forMob,applies,multiplier,html,open,elementBadge,elements});
})();
