/* One source for boss trait labels and actual incoming damage multipliers. */
(()=>{'use strict';
 const data=Object.freeze({id:'void-gaze',name:'공허의 시선',element:9,ccImmune:true,percentImmune:true,resistElement:9,resistMultiplier:.5,weakElement:8,weakMultiplier:2});
 const applies=m=>!!m?.wbBoss&&(!m.wbTraitId||m.wbTraitId===data.id);
 function multiplier(m,source){if(!applies(m))return 1;const el=typeof source==='number'?source:source?.el;return el===data.resistElement?data.resistMultiplier:el===data.weakElement?data.weakMultiplier:1;}
 function icon(name,box,dimensions){return `<svg viewBox="${box.join(' ')}" aria-hidden="true" focusable="false"><image href="hero-ui/assets/${name}" width="${dimensions[0]}" height="${dimensions[1]}"/></svg>`;}
 const art={dark:()=>icon('boss-trait-dark-v1.png',[195,195,850,850],[1254,1254]),cc:()=>icon('boss-trait-cc-v1.png',[50,70,1150,1150],[1254,1254]),percent:()=>icon('boss-trait-percent-v1.png',[60,50,1130,1170],[1254,1254])};
 function html(){return `<div class="wbx-traits" aria-label="보스 속성과 면역"><button data-act="wbTraits" type="button" aria-label="어둠 속성 · 보스 특성 보기">${art.dark()}</button><button data-act="wbTraits" type="button" aria-label="군중 제어 면역 · 보스 특성 보기">${art.cc()}</button><button data-act="wbTraits" type="button" aria-label="체력 비례 피해 면역 · 보스 특성 보기">${art.percent()}</button></div>`;}
 const elements=[['물리','#aeb7c2'],['불','#d96a45'],['물','#498bc2'],['얼음','#8bbfd7'],['번개','#d1ad4e'],['바람','#6cae90'],['땅','#ac8158'],['독','#83ae54'],['빛','#d7bc70'],['어둠','#70518f']];
 function elementBadge(el=data.element){const [name,color]=elements[el]||elements[0];return `<span class="rp-tag wbt-element-badge" style="--gcol:${color}">${name} 속성</span>`;}
 function open(){window.WDLobby?._pf.modal(`<div class="wbt-detail"><div class="wbt-head"><h3>${window.WDMaryong?'마룡':data.name}</h3>${elementBadge()}</div><div class="wbt-paper"><ul class="wbt-lines"><li>■ 체력 비례 피해 면역</li><li>■ CC 면역</li><li>■ 어둠 저항</li><li>■ 빛 취약</li></ul></div></div>`,{cls:'ppm wbt-trait-pop'});}

 window.WDBossTraits=Object.freeze({data,applies,multiplier,html,open,elementBadge,elements});
})();
