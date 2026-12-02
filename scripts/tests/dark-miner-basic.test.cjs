const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const html=fs.readFileSync(path.join(__dirname,'../../WordDefense/Resources/www/index.html'),'utf8');
test('dark miner basic echo uses the native element-colored basic effect, other dark echoes retain silhouette',()=>{
  const start=html.indexOf('function drawFx(ui) {'),end=html.indexOf('    switch (f.k)',start);
  const calls=[],ctx={save(){calls.push('save')},restore(){calls.push('restore')},globalAlpha:1};
  const context={G:{fx:[]},ctx,window:{WDSkillVFX:{drawMinerEcho(){calls.push('skill-rocks')}}},wdSilOn(){calls.push('silhouette')},wdSilOff(){},drawFx6(f){calls.push('basic:'+f.el)}};
  vm.runInNewContext(html.slice(start,end)+'\n  }\n}',context);
  for(const [minerEcho,expected]of [[true,['save','basic:9','restore']],[false,['silhouette','basic:9']]]){
    calls.length=0;context.G.fx=[{k:'slam',el:9,dk:1,minerEcho,t:.1,life:.38}];context.drawFx(false);assert.deepEqual(calls,expected);
  }
});
