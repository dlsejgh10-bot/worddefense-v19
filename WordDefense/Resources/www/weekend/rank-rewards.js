(function(root){'use strict';
const ENERGY_COST=3,tiers={F:{gold:[8,400],gem:[8,40],key:0,stone:0},C:{gold:[160,800],gem:[16,80],key:.08,stone:.008},B:{gold:[240,1200],gem:[24,160],key:.16,stone:.016},A:{gold:[400,2400],gem:[40,240],key:.24,stone:.04},S:{gold:[800,2400],gem:[80,400],key:.40,stone:.16}};
function random(){if(typeof crypto!=='undefined'&&crypto.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296}return Math.random();}
function roll(rank,rng=random){const tier=tiers[rank];if(!tier)throw Error('Invalid rank');const between=range=>range[0]+Math.floor(rng()*(range[1]-range[0]+1));const rewards=[{type:'gold',icon:'coin',amount:between(tier.gold)},{type:'gem',icon:'gem',amount:between(tier.gem)}];for(const type of ['key','stone'])if(tier[type]>0&&rng()<tier[type])rewards.push({type,icon:type,amount:1});return rewards;}
function normalizePending(receipt){
 if(receipt?.rank==='S'&&!receipt.granted){
  for(const reward of receipt.rewards||[]){
   if(reward.type==='gem'&&reward.amount>500)reward.amount=500;
  }
 }
 return receipt;
}
const api={ENERGY_COST,tiers,roll,normalizePending};root.RankRewards=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
