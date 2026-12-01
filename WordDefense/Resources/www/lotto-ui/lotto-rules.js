(function(root,factory){const rules=factory();if(typeof module==='object'&&module.exports)module.exports=rules;else root.WDLottoRules=rules;})(typeof window==='object'?window:globalThis,function(){'use strict';
 const TOTAL=814506000;
 const RANKS=Object.freeze([
  {rank:1,weight:100,gold:3000000},{rank:2,weight:814506,gold:150000},
  {rank:3,weight:4479783,gold:50000},{rank:4,weight:20362650,gold:15000},
  {rank:5,weight:244351800,gold:3000},{rank:6,weight:544497161,gold:500}
 ].map(Object.freeze));
 function rankFor(n){if(!Number.isInteger(n)||n<0||n>=TOTAL)throw RangeError('draw');for(const r of RANKS){if(n<r.weight)return r;n-=r.weight;}}
 function draw(){const a=new Uint32Array(1),limit=Math.floor(4294967296/TOTAL)*TOTAL;let n;do{globalThis.crypto.getRandomValues(a);n=a[0];}while(n>=limit);return rankFor(n%TOTAL);}
 return Object.freeze({TOTAL,RANKS,rankFor,draw});
});
