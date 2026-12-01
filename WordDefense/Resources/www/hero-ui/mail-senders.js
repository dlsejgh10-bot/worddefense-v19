(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDMailSender=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  function resolve(m,{legacy=false}={}){
    const from=typeof m.from==='string'?m.from.trim():'',id=String(m.id||''),kind=String(m.kind||''),title=String(m.title||'');
    if(from&&(!legacy||from!=='동네주민'))return from;
    if(kind==='resident'||kind==='tutorial'||/^(resident|villager|om|tut)[_:]/.test(id)||/동네주민/.test(title))return '동네주민';
    if(kind==='iap'||/^iap[_:]/.test(id))return '결제담당';
    if(id==='vip3'||kind==='vip'||/^vip[_:]/.test(id)||/\bVIP\b/i.test(title)||Number(m.rw?.vipd)>0)return 'VIP 담당';
    if(kind==='wb'||/^wb[_:]/.test(id)||/월드\s*보스/.test(title))return '월드보스';
    return '운영진';
  }
  return {resolve};
});
