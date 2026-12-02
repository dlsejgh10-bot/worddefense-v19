const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../../WordDefense/Resources/www');
function setup(){
 let now=Date.UTC(2026,11,3),saveOK=true,nativeCalls=0,events=0;
 const W={WDConnection:{ensure:async()=>true},WDLotto:{unlocked:()=>false},WDLobby:{state:{},_pf:{ensureUid:()=> 'test-wallet'},_att:{save:()=>saveOK},_lotto:{applyTotal(){}}},WDAdsNative:{available:()=>false,showRewarded(){nativeCalls++;throw Error('SDK must not be used');}},dispatchEvent(e){if(e.type==='wd-rewarded-ad-complete')events++;}};
 const c={window:W,Date:{now:()=>now},Event:class{constructor(type){this.type=type;}}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'lotto-ui/game-service.js'),'utf8'),c);
 return{W,service:W.WDLottoService(),nextDay(){now+=86400000},save(value){saveOK=value},stats:()=>({nativeCalls,events})};
}
test('unconnected ad button gives one ticket even with all relics at level zero',async()=>{
 const s=setup(),r=await s.service.watchAd();assert.equal(r.rewarded,true);assert.equal(r.tickets,1);assert.equal(r.adAvailable,false);assert.deepEqual(s.stats(),{nativeCalls:0,events:1});
 await assert.rejects(s.service.open({requestId:'locked-ticket-test'}),e=>e.code==='locked');
});
test('daily limit survives service recreation, and next Korean day grants one again',async()=>{
 const s=setup();await s.service.watchAd();await assert.rejects(s.W.WDLottoService().watchAd(),e=>e.code==='daily-limit');s.nextDay();assert.equal((await s.service.watchAd()).tickets,2);assert.equal(s.stats().events,2);
});
test('repeated taps cannot grant more than one ticket',async()=>{
 const s=setup(),r=await Promise.allSettled(Array.from({length:5},()=>s.service.watchAd()));assert.equal(r.filter(r=>r.status==='fulfilled').length,1);assert.equal(s.W.WDLobby.state.lottoLocal.tickets,1);assert.equal(s.stats().events,1);
});
test('failed save does not consume daily reward or mint a ticket',async()=>{
 const s=setup();await s.service.state();s.save(false);await assert.rejects(s.service.watchAd(),/저장 공간/);assert.equal(s.W.WDLobby.state.lottoLocal.tickets,0);assert.equal(s.W.WDLobby.state.lottoLocal.lastAdDay,-1);s.save(true);assert.equal((await s.service.watchAd()).tickets,1);
});
test('cached remote ad configuration cannot connect a real ad SDK in this release',async()=>{
 let calls=0,rewards=0,events=0;const data={wd_remote_cfg:JSON.stringify({ads:{enabled:true,android:{rewarded:'ca-app-pub-1234567890123456/1234567890'}}})};
 const W={WD_APP:{platform:'android',build:80,channel:'store'},WDNativeRaw:{adsInit(){calls++},adsShowRewarded(id){calls++;W.__wdAdCb(id,true,null);}},dispatchEvent(){events++}};
 const c={window:W,localStorage:{getItem:k=>data[k]||null,setItem:(k,v)=>{data[k]=v}},document:{readyState:'loading',addEventListener(){}},addEventListener(){},Event:class{},setTimeout,clearTimeout,console};
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),start=html.lastIndexOf('<script>',html.indexOf('/* b174: 원격 설정'))+8,end=html.indexOf('</script>',start);vm.runInNewContext(html.slice(start,end),c);
 assert.equal(W.WDRemote.adsEnabled(),false);assert.equal(W.WDAdsNative.available(),false);await W.WDAds.showRewarded(()=>{rewards++},'relic_free_rewarded');assert.equal(rewards,1);assert.equal(events,1);assert.equal(calls,0);
});
