/* Three once-per-save AI encounters after the first tutorial, including existing players. */
(() => {
  'use strict';
  const lobby=()=>window.WDLobby;
  const state=()=>lobby()?.state;
  const save=()=>lobby()?._att.save(true)===true;
  const words=new Map();
  const merchant=new Image();
  merchant.src='hero-ui/assets/shopkeeper-elf-idle-v1.png';
  let selected=null,run=null,previousProfile=null;

  function progress() {
    const s=state();
    if(!s?.nick || s.tut?.intro===1 || s.tut?.intro===2)return null;
    if(!s.welcomeAI){
      s.welcomeAI={v:1,firstPlayed:false,secondPlayed:false,thirdPlayed:false};
      if(!save()){delete s.welcomeAI;return null;}
    }
    return s.welcomeAI;
  }

  function compact() {
    const p=progress();
    return !!p&&!p.firstPlayed;
  }

  function refreshLobby() {
    document.getElementById('wdl')?.classList.toggle('welcome-first-main',compact());
  }

  function restoreProfile() {
    if(previousProfile){Object.assign(PROFILE.partner,previousProfile);previousProfile=null;}
  }

  function end(game) {
    if(run && game && run.game!==game)return;
    if(run)document.querySelector('.om-bub')?.classList.remove('on');
    run=null;selected=null;restoreProfile();refreshLobby();
  }

  function pre(wb) {
    end();
    if(wb || window.__wdIntro || window.__wdFMrun || (window.__wdQA&&window.__wdCombatSimulation))return;
    const p=progress();
    if(!p)return;
    selected=!p.firstPlayed?'first':!p.secondPlayed?'second':!p.thirdPlayed?'third':null;
  }

  function upcoming() {   /* 12/10: 다음 판에 만날 NPC (상태 안 바꿈) - 게임 시작 전 '입장하시겠습니까?' 팝업용. pre()와 같은 조건 */
    if(window.__wdIntro || window.__wdFMrun || (window.__wdQA&&window.__wdCombatSimulation))return null;
    const s=state(); if(!s?.nick || s.tut?.intro===1 || s.tut?.intro===2)return null;
    const p=s.welcomeAI; if(!p)return 'first';
    return !p.firstPlayed?'first':!p.secondPlayed?'second':!p.thirdPlayed?'third':null;
  }

  function identity(profile) {
    if(!selected)return false;
    previousProfile={nick:profile.nick,avatar:profile.avatar,fi:profile.fi,lv:profile.lv};
    profile.nick=selected==='first'?'푸딩':selected==='second'?'은둔고수sz':'대장장이';
    profile.avatar=selected==='first'?8:selected==='second'?33:34;
    profile.fi=0;
    return true;
  }

  async function ready() {
    if(selected==='first')await merchant.decode();
  }

  function begin(game) {
    if(!selected)return true;
    const p=progress(),key=selected==='first'?'firstPlayed':selected==='second'?'secondPlayed':'thirdPlayed';
    const old=p[key];p[key]=true;
    if(!save()){p[key]=old;return false;}
    run={game,kind:selected,element:selected==='first'?6:selected==='third'?9:8,seen:new Set(),queue:[],nextAt:0,lastCountAt:-1,bosses:0};
    game.welcomeAI=selected;
    if(selected==='third')spawnSmith(game);
    refreshLobby();
    return true;
  }

  function allowedWord(word) {
    if(!run||(typeof G!=='undefined'&&run.game!==G))return word;
    const original=DICT[word];
    if(!original || original[1]===run.element)return word;
    const key=run.element+':'+word.length+':'+original[0];
    if(!words.has(key)){
      const sameRole=(BYLEN[word.length]||[]).filter(w=>DICT[w][1]===run.element&&DICT[w][0]===original[0]);
      const pool=sameRole.length?sameRole:(BYLEN[word.length]||[]).filter(w=>DICT[w][1]===run.element);
      words.set(key,pool);
    }
    const pool=words.get(key);
    if(!pool.length)return word;   /* 12/11: 그 속성·글자수 단어가 없으면 원래 단어 그대로 (예전엔 throw → 매 프레임 오류로 전투 화면이 안 그려짐) */
    return pool[Math.floor(Math.random()*pool.length)];
  }

  function keepElement(tower) {
    if(run && tower?.side==='partner' && !tower.starterCannon){
      tower.el=run.element;tower.convEl=0;tower.convT=0;delete tower.swordConv;
    }
  }

  function line(id,text,urgent=false,immediate=false) {
    if(!run || run.seen.has(id))return;
    run.seen.add(id);
    if(immediate){run.queue=[];run.nextAt=0;}
    if(urgent){
      run.queue=run.queue.filter(item=>item.urgent);
      run.queue.push({text,urgent:true});
      run.nextAt=Math.min(run.nextAt,performance.now()+600);
    } else run.queue.push({text,urgent:false});
  }

  function tick(game) {
    if(!run || run.game!==game || lobby()?.open || game.wb)return;
    if(game.over){document.querySelector('.om-bub')?.classList.remove('on');return;}
    const age=game.t;
    if(run.kind==='first'){
      if(age>=.7)line('hello','우왕 캐리해주시는거에영?');
      if(age>=4)line('thanks','감사합니당');
      if(game.wave>=2)line('support','저는 열심히 서포팅할게요!');
      if(game.wave>=4)line('hold','제가 꽉 잡아둘 테니까 다 잡아주세영!');
      if(game.wave>=7)line('good','아닛 왜 이렇게 잘하심!');
      if(game.wave>=7&&run.seen.has('good'))line('previous','전판놈 완전트롤ㅠ');
      if(game.wave>=12)line('clear','이대로면 클리어 각 아닌가영?');
    } else if(run.kind==='second') {
      if(age>=.7)line('laugh','ㅋ');
      if(age>=4)line('lucky','운이좋네');
      if(age>=7)line('bus','님은 버스나타삼ㅋ');
      if(age>=10)line('easy','발로해도 걍깸ㅋ');
      if(game.wave>=4)line('support','님 서폿이나 뽑으셈ㅋ');
    }
    if(run.kind==='third'){
      if(age>=.7)line('smithHello','ㅎㅇㅎㅇ');
      if(age>=4)line('smithHammer','오랜만에 망치좀 써볼까!');
    }
    const boss=game.mobs.some(m=>m.boss&&!m.dead);
    if(boss&&game.waveT>0&&run.kind!=='third'){
      const prefix='bossTime'+game.wave+':';
      if(game.waveT<=10)line(prefix+'10',run.kind==='first'?'어..?':'...아 뭐함..?',true,true);
      if(game.waveT<=5)line(prefix+'5',run.kind==='first'?'어어..? 설마..':'아... 팀운..',true,true);
    }
    if(age-run.lastCountAt>=.25){
      run.lastCountAt=age;
      const alive=game.mobs.reduce((count,mob)=>count+(!mob.dead?1:0),0);
      if(run.kind==='first'){
        if(alive>=85)line('warning85','저기요..??',true);
        if(alive>=90)line('warning90','어..?',true);
        if(alive>=95)line('warning95','어어..? 설마..',true);
      } else if(run.kind==='second') {
        if(alive>=90)line('warning90','...아 뭐함..?',true);
        if(alive>=95)line('warning95','아... 팀운..',true);
      }
      if(run.kind==='third'&&(alive>=90||(boss&&game.waveT>0&&game.waveT<=20)))wakeSmith(game);
    }
    const now=performance.now();
    if(run.queue.length&&now>=run.nextAt){
      const item=run.queue.shift();
      window.WDOM?.bubble(item.text,item.urgent?2600:3200);
      run.nextAt=now+(item.urgent?2800:3500);
    }
  }


  // The back nine cells are c2..4: c0..1 touch the entry road.
  function restricted(){return run?.kind==='first';}
  function allowedCell(r,c){return !restricted()||(r>=0&&r<3&&c>=2&&c<5);}
  function cells(list){return restricted()?list.filter(p=>allowedCell(p.r??p[0],p.c??p[1])):list;}
  function spawnSmith(game){
    const word=(BYLEN[5]||[]).find(w=>DICT[w][1]===9&&ROLES[DICT[w][0]]?.key==='miner');
    if(!word)throw Error('Missing five-letter dark miner');
    const target=game.grid.partner[2][0];
    if(target)removeTower(target);
    const T=placeTower('partner',word,{r:2,c:0});
    T.welcomeSmith=true;T.sleeping=true;T.sleepClock=0;T.sleepSnore=0;T.sleepZAt=game.t;
    run.smith=T;
  }
  function wakeSmith(game){
    const T=run.smith;if(!T?.sleeping||!game.towers.includes(T))return;
    if(!window.WDMinerSleep?.wake(T))return;
    line('smithWakePower','자! 이것이 나의 힘!',true);
    line('smithWakeLaugh','크하하!',true);
    const boss=game.mobs.find(m=>m.boss&&!m.dead);
    if(!boss)return;
    const candidates=emptyCells('partner').concat([{r:T.r,c:T.c}]);
    candidates.sort((a,b)=>{const A=cellRect('partner',a.r,a.c),B=cellRect('partner',b.r,b.c);return Math.hypot(A.cx-boss.x,A.cy-boss.y)-Math.hypot(B.cx-boss.x,B.cy-boss.y);});
    const cell=candidates[0];if(!cell)return;
    game.grid.partner[T.r][T.c]=null;game.grid.partner[cell.r][cell.c]=T;
    const rc=cellRect('partner',cell.r,cell.c);T.r=cell.r;T.c=cell.c;T.x=rc.cx;T.y=rc.cy;T.walk=null;
  }

  function bossKill() {
    if(run?.kind==='first'){const wins=['우왕! 님아 최고에영!','저 서포팅 잘했죠?','보스도 별거 아니네영!'];line('catBoss'+run.bosses,wins[run.bosses%wins.length],true);run.bosses++;return;}
    if(run?.kind==='third'){
      const wins=[['망치 한 방이면 충분하다!'],['이 정도면 몸풀기도 안 됐군!'],['다음 놈은 좀 튼튼한 걸로 데려와!'],['보스라길래 좀 단단할 줄 알았지!'],['쇠도 두들기면 펴지는데, 네놈이라고 다를까!']];
      const index=run.bosses++,pair=wins[index%wins.length];
      pair.forEach((text,i)=>line('smithBoss'+index+':'+i,text,true));return;
    }
    if(run?.kind!=='second')return;
    const taunts=['척살.','심판.','삭제.'];
    line('boss'+run.bosses,taunts[run.bosses%taunts.length],true);
    run.bosses++;
  }

  window.WDWelcomeAI={upcoming,restricted,allowedCell,cells,smith:T=>!!run&&T===run.smith,compact,refreshLobby,pre,identity,ready,begin,end,tick,allowedWord,keepElement,bossKill,
    get selected(){return selected;},get active(){return !!run;},
    portrait(side){return side==='partner'&&run?.kind==='first'&&merchant.complete&&merchant.naturalWidth?merchant:null;}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refreshLobby,{once:true});
  else refreshLobby();
})();
