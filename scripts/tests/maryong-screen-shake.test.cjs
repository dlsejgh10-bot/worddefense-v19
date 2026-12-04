const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../../WordDefense/Resources/www/maryong/runtime.js'),'utf8');
const start=source.indexOf(' let hitShake=null;'),end=source.indexOf(" document.addEventListener('visibilitychange'",start),code=source.slice(start,end);
test('Maryong screen shake does not shadow the active-boss predicate or interrupt impact',()=>{
 const animations=[],api={stats:{}},G={wb:{t:9}};
 const document={hidden:false,getElementById(){return{animate(frames,options){const a={frames,options,cancel(){this.oncancel?.();}};animations.push(a);return a;}};}};
 const c={api,G,current:()=>G.wb,document};vm.createContext(c);vm.runInContext(code,c);
 assert.equal(c.screenShake(11),true);assert.equal(animations[0].id,'maryong-hit-shake');assert.equal(c.screenShake(14),true);animations[1].onfinish();assert.equal(api.stats.screenShakes,2);assert.equal(api.lastShake.amplitude,14);
});
test('ordinary battle and hidden document do not start a Maryong screen animation',()=>{
 const c={api:{stats:{}},G:{wb:null},current:()=>null,document:{hidden:false,getElementById:()=>({animate:()=>{throw Error('unexpected animation');}})}};vm.createContext(c);vm.runInContext(code,c);assert.equal(c.screenShake(),false);
});
