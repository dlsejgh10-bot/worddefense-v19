/* 12/09 기사임무: 서약한 기사는 기수 마감 바로 첫 임무를 받고, 그 뒤로 계속 반복:
   (12/12 변경: 모든 기사단원 공통 달력, 임무 4일 · 쉼 1일, 14일마다 기수 마감과 맞음 — win() 참고)
   예전: 임무 72시간(3일치 분량, 8~9판) → 2일 쉼 → 한국시간 00시에 다음 임무 (기수 마감이 모두 같은 시각이라 모두 같은 시각에 열리고 닫힘).
   임무 = 물품 찾기 / 월보 물품 모으기 / 보스 처치. 물품은 전투 중 특별 드랍처럼 떨어짐 → 의뢰인에게 완료하기. 기한이 지나면 진행 기록 삭제. */
(() => {
  'use strict';
  const LIMIT = 96 * 3600e3,   /* 12/12 사용자 지시: 임무 4일 */ REST = 2 * 864e5, DAY = 864e5, KST = 9 * 3600e3, DROP = 0.1, RW = { gold: 10000, gem: 100, key: 1 };
  /* 임무 목록 (차례대로 돌아감). 새 임무는 여기에 추가 */
  /* type: find = 모험 판마다 10% 확률(9판째 반드시)로 전투 중 물품 드랍 / runs = 아무 판 N판 / wave = 모험에서 웨이브 N 도달 / wb = 월드보스 N번 도전 / wbdrop = 월드보스 한 판마다 item 2~3개 랜덤 드랍, goal개 모으기 / boss = 모험에서 vis 보스 goal마리 처치 / clear = 일반 모드 클리어 */
  const MISSIONS = [
    /* 12/10 사용자 지시: 첫 임무 = 커플팬티 찾기 (대장장이 + 동네주민). 기간 3일 그대로, 물품 2개 */
    { who: '대장장이 · 동네주민', portrait: 'npc-encounters/blacksmith-v1.png', type: 'find', goal: 2, pity: 5, items: ['대장장이 팬티', '동네주민 팬티'], story: '어제 오후 7시경, 대장장이와 동네주민 할아버지가<br>숲속 온천에서 커플팬티를 잃어버렸다고 한다.',
      askTalk: [['대장장이', 'npc-encounters/blacksmith-v1.png', '이봐 {닉네임}! / 영감이랑 숲속 온천에 갔다가... / 우리 커플팬티가 사라졌어!'], ['동네주민', 'runtime-images/248aad706a89b9ac729cb8fb.webp', '와따시 것도 같이 말일세 / 할멈한테 들키면 끝장이구만 / 두 장 다 찾아오게나!'], ['동네주민', 'runtime-images/248aad706a89b9ac729cb8fb.webp', '자네것도 사줄까?'], ['대장장이', 'npc-encounters/blacksmith-v1.png', '오! 이친구 핑크가 딱이겠는데?'], ['동네주민', 'runtime-images/248aad706a89b9ac729cb8fb.webp', '촤하하!'], ['대장장이', 'npc-encounters/blacksmith-v1.png', '크하하!']],
      task: '커플팬티 찾기', found: '커플팬티를 다 찾았다! 기사임무에서 완료하세요',
      endTalk: [['대장장이', 'npc-encounters/blacksmith-v1.png', '오! 둘 다 찾았군! / 역시 {닉네임}이야'], ['동네주민', 'runtime-images/248aad706a89b9ac729cb8fb.webp', '이걸로 할멈한테 안 들키겠구만'], ['동네주민', 'runtime-images/248aad706a89b9ac729cb8fb.webp', '촤하하!'], ['대장장이', 'npc-encounters/blacksmith-v1.png', '크하하!'], ['동네주민', 'runtime-images/248aad706a89b9ac729cb8fb.webp', '촤하하!'], ['대장장이', 'npc-encounters/blacksmith-v1.png', '크하하!']] },
    { who: '푸딩', portrait: 'hero-ui/assets/shopkeeper-elf-idle-v1.png', type: 'find', goal: 1, story: '푸딩이 할머니께 물려받은 푸딩 제조법 쪽지를<br>바람에 날려 버렸다고 한다.', ask: '{닉네임}~ 큰일 났어요! / 할머니 푸딩 제조법이 날아갔어요 / 그거 없으면 장사 끝이에요!', task: '푸딩 제조법 찾기', found: '푸딩 제조법을 찾았다! 기사임무에서 완료하세요', lines: '찾았다~! / 이제 다시 만들 수 있어요! / 첫 판은 {닉네임} 거예요!' },
    { who: '훈련교관', portrait: 'npc-encounters/instructor-v1.png', type: 'boss', goal: 14, vis: 'v_goblin_b', item: '킹고블린', story: '킹고블린들이 훈련장 목검을<br>몽땅 훔쳐 갔다고 한다.', ask: '어이 신병! / 고블린 놈들한테 목검을 털렸다 / 14마리 잡아 와, 못 잡으면 연병장 100바퀴다!', task: '킹고블린 14마리 처치', found: '킹고블린을 혼내 줬다! 기사임무에서 완료하세요', lines: '…생각보다 쓸 만하군 / 착각하지 마라, 칭찬 아니다 / 밥은 먹고 다녀라' },
    { who: '동네주민', portrait: 'runtime-images/248aad706a89b9ac729cb8fb.webp', type: 'find', goal: 1, story: '동네주민 할아버지가 산책길에<br>틀니를 잃어버렸다고 한다.', ask: '어이 {닉네임}, 큰일 났네 / 와따시 틀니가 사라졌구만 / 국밥을 못 씹으니 얼른 찾아오게!', task: '틀니 찾기', found: '틀니를 찾았다! 기사임무에서 완료하세요', lines: '오호 이거구만! / 이제 국밥 고기도 씹겠어 / 자네도 쓸모가 있구만, 촤하하!' },
    { who: '대장장이', portrait: 'npc-encounters/blacksmith-v1.png', type: 'wbdrop', goal: 10, item: '월드보스 비늘', story: '대장장이가 월드보스 비늘로<br>절대 안 찢어지는 속옷을 개발 중이라고 한다.', ask: '{닉네임}... 이건 비밀 연구야 / 절대 안 찢어지는 속옷이지 / 월드보스 비늘 10개만 구해 와!', task: '월드보스 비늘 10개 모으기', found: '월드보스 비늘을 다 모았다! 기사임무에서 완료하세요', lines: '크하하! / 이 광택 좀 봐라! / 이제 다신 안 찢어진다!' },
    { who: '푸딩', portrait: 'hero-ui/assets/shopkeeper-elf-idle-v1.png', type: 'find', goal: 1, story: '푸딩이 아껴 둔 바닐라 빈 주머니를<br>숲에서 떨어뜨렸다고 한다.', ask: '{닉네임}~ 바닐라 빈이 없어졌어요! / 그게 있어야 향이 나는데... / 숲에서 좀 찾아 줘요!', task: '바닐라 빈 찾기', found: '바닐라 빈을 찾았다! 기사임무에서 완료하세요', lines: '이 향기...! / 바로 이거예요~ / 오늘 푸딩은 특별할 거예요!' },
    { who: '훈련교관', portrait: 'npc-encounters/instructor-v1.png', type: 'wbdrop', goal: 10, item: '월드보스 뼈', story: '훈련교관이 월드보스 뼈로<br>신병 훈련용 무기를 만들고 싶다고 한다.', ask: '{닉네임} 신병! / 그 나무 막대기로 뭘 하겠다고? / 월드보스 뼈 10개 가져와, 제대로 된 걸 만들어 주지', task: '월드보스 뼈 10개 모으기', found: '월드보스 뼈를 다 모았다! 기사임무에서 완료하세요', lines: '흥, 다 모았군 / 이걸로 만든 몽둥이다 / 죽기 싫으면 잃어버리지 마라' },
    { who: '동네주민', portrait: 'runtime-images/248aad706a89b9ac729cb8fb.webp', type: 'find', goal: 1, story: '동네주민 할아버지가 젊을 적 할멈에게 받은<br>은반지를 텃밭에서 잃어버렸다고 한다.', ask: '{닉네임}, 이건 비밀일세 / 할멈이 준 반지를 잃어버렸네 / 들키기 전에 찾아오게나!', task: '은반지 찾기', found: '은반지를 찾았다! 기사임무에서 완료하세요', lines: '오오 이거일세! / 할멈한테 등짝 맞을 뻔했구만 / 이 은혜는 안 잊겠네, 촤하하!' },
    { who: '푸딩', portrait: 'hero-ui/assets/shopkeeper-elf-idle-v1.png', type: 'wbdrop', goal: 10, item: '월드보스 점액', story: '푸딩이 월드보스 점액을 넣으면<br>푸딩이 엄청 탱글해진다는 소문을 들었다고 한다.', ask: '{닉네임}~ 소문 들었어요? / 월드보스 점액을 넣으면 엄청 탱글해진대요 / 월드보스 가서 10개만 모아 줘요!', task: '월드보스 점액 10개 모으기', found: '월드보스 점액을 다 모았다! 기사임무에서 완료하세요', lines: '와아~ 이 탱글함 좀 봐요! / 전설의 푸딩 완성이에요! / 한 입 먹어 볼래요?' },
    { who: '훈련교관', portrait: 'npc-encounters/instructor-v1.png', type: 'find', goal: 1, story: '훈련교관이 30년 쓴 호루라기를<br>훈련 중에 잃어버렸다고 한다.', ask: '어이 신병… / 내 호루라기 못 봤나? / 웃지 마라, 찾아오기 전엔 휴가 없다!', task: '호루라기 찾기', found: '호루라기를 찾았다! 기사임무에서 완료하세요', lines: '삐익---! / …이 소리다 / 뭘 봐, 가서 쉬어라' },
    { who: '동네주민', portrait: 'runtime-images/248aad706a89b9ac729cb8fb.webp', type: 'wbdrop', goal: 10, item: '월드보스 발톱', story: '동네주민 할아버지가 월드보스 발톱으로<br>튼튼한 텃밭 갈퀴를 만들고 싶다고 한다.', ask: '{닉네임}, 부탁 하나 하세 / 월드보스 발톱이면 돌밭도 갈겠더구만 / 10개만 구해 오게나!', task: '월드보스 발톱 10개 모으기', found: '월드보스 발톱을 다 모았다! 기사임무에서 완료하세요', lines: '허허 이거 대단하구먼! / 올해 농사는 풍년일세 / 배추 나오면 한 포기 주지, 촤하하!' },
    { who: '동네주민', portrait: 'runtime-images/248aad706a89b9ac729cb8fb.webp', type: 'boss', goal: 16, vis: 'v_slime_b', item: '킹슬라임', story: '킹슬라임들이 동네 장독대를<br>죄다 깔고 앉아 망가뜨리고 있다고 한다.', ask: '어이 {닉네임}! / 킹슬라임 놈들이 장독을 깔아뭉개는구만 / 16마리만 혼내 주고 오게!', task: '킹슬라임 16마리 처치', found: '킹슬라임을 혼내 줬다! 기사임무에서 완료하세요', lines: '오호 속이 시원하구만! / 된장 익으면 자네도 한 숟갈 주지 / 딱 한 숟갈일세, 촤하하!' },
    { who: '훈련교관', portrait: 'npc-encounters/instructor-v1.png', type: 'boss', goal: 2, vis: 'v_skeleton_b', item: '킹해골', story: '훈련교관이 킹해골의 두개골로<br>훈련장 표지를 세우고 싶다고 한다.', ask: '{닉네임} 신병! / 킹해골은 너 같은 애송이가 잡을 놈이 아니다 / …그래도 2마리 잡아 와 봐', task: '킹해골 2마리 처치', found: '킹해골을 쓰러뜨렸다! 기사임무에서 완료하세요', lines: '…진짜 잡아 왔군 / 이 두개골은 정문에 건다 / 옷 꼴은 여전히 거지꼴이구만, 이거라도 챙겨!' },
    { who: '대장장이', portrait: 'npc-encounters/blacksmith-v1.png', type: 'boss', goal: 5, vis: 'v_golem_b', item: '킹골렘', story: '대장장이가 킹골렘의 심장석으로<br>꺼지지 않는 화로를 만들고 싶다고 한다.', ask: '{닉네임}! 킹골렘 심장석 알지? / 그걸 화로에 넣으면 불이 안 꺼져 / 5마리 잡아서 가져와!', task: '킹골렘 5마리 처치', found: '킹골렘을 쓰러뜨렸다! 기사임무에서 완료하세요', lines: '이 열기 좀 봐라! / 이제 밤새 두들길 수 있어! / 크하하!' },
    { who: '푸딩', portrait: 'hero-ui/assets/shopkeeper-elf-idle-v1.png', type: 'boss', goal: 14, vis: 'v_goblin_b', item: '킹고블린', story: '킹고블린들이 가게에 몰래 들어와<br>푸딩을 전부 훔쳐 먹었다고 한다.', ask: '{닉네임}~ 이것 좀 봐요! / 킹고블린이 푸딩을 다 훔쳐 먹었어요 / 14마리 혼내 주고 와요!', task: '킹고블린 14마리 처치', found: '킹고블린을 혼내 줬다! 기사임무에서 완료하세요', lines: '흥, 꼴좋다~! / 이제 푸딩 도둑은 없겠죠? / 고생했어요, {닉네임}! 서비스 푸딩이에요!' },
  ];
  const DROP_ART = {'대장장이 팬티':'blacksmith-underwear','동네주민 팬티':'villager-underwear','푸딩 제조법':'pudding-recipe','틀니':'dentures','월드보스 비늘':'boss-scale','바닐라 빈':'vanilla-bag','월드보스 뼈':'boss-bone','은반지':'silver-ring','월드보스 점액':'boss-slime','호루라기':'whistle','월드보스 발톱':'boss-claw'};
  const itemIcon = name => DROP_ART[name] ? 'knight-oath/assets/drops-v1/' + DROP_ART[name] + '.png' : undefined;
  const L = () => window.WDLobby, S = () => L() && L().state;
  /* 12/10: 폰 시계를 바꿔서 다음 임무를 미리 여는 것 막기 → 월보와 같은 서버 시각 (WD_SRV_OFF, 오프라인이면 마지막으로 잰 값) */
  const srvNow = () => { let o = +window.WD_SRV_OFF; if (window.WD_SRV_OFF == null || !isFinite(o)) { try { const v = JSON.parse(localStorage.getItem('wd_srvoff') || 'null'); o = v && isFinite(+v.off) ? +v.off : 0; } catch (e) { o = 0; } } return Date.now() + (Math.abs(o) < 400 * DAY ? o : 0); };
  const asset = n => 'knight-oath/assets/' + n + '.png';
  const mid = t => Math.ceil((t + KST) / DAY) * DAY - KST;
  /* 12/12 사용자 지시: 임무 시간은 모든 기사단원 공통 (1기 마감 = 전체 임무 달력 시작). 2기·3기도 같은 날 같은 임무, 기수 마감 다음부터 진행 중인 임무에 합류 */
  const ANCHOR = Date.parse('2026-12-14T00:00:00+09:00'); const BLOCK = 14 * DAY;   /* 기수 주기와 같음 (oath.js PERIOD) */   /* t 이후 첫 한국시간 00시 */
  /* 기수 마감부터 임무 회차 계산: i번째 임무 시작 시각 */
  const lim = i => MISSIONS[i % MISSIONS.length].limit || LIMIT;   /* 12/10 임무마다 기간 (첫 임무 2배) */
  function slot(end, now) {
    let st = end, i = 0;
    while (true) { const nx = mid(st + lim(i) + REST); if (nx > now) break; st = nx; i++; if (i > 2000) break; }
    return { i, st };
  }
  function win() {
    const s = S(), m = s && s.knightMembership; if (!m || !(m.end > 0)) return null;
    const now = srvNow(); if (now < m.end || now < ANCHOR) return null;
    /* 12/12 사용자 지시: 임무 시간은 모든 기사단원 공통. 기수 14일 = [임무 4일 · 쉼 1일] [임무 4일 · 쉼 1일] [임무 4일]
       → 기수 마감(14일마다) = 그 기수의 첫 임무 시작 시각과 딱 맞음. 새 기수의 첫 임무 = 커플팬티 찾기(0번) */
    const k = Math.floor((now - ANCHOR) / BLOCK), off = now - ANCHOR - k * BLOCK, j = Math.min(2, Math.floor(off / (5 * DAY)));
    const st = ANCHOR + k * BLOCK + j * 5 * DAY, endAt = st + LIMIT; if (now >= endAt) return null;   /* 쉬는 날 */
    const i = k * 3 + j, isFirst = Math.abs(st - m.end) < 3600e3, ms = isFirst ? MISSIONS[0] : MISSIONS[i % MISSIONS.length], id = 'g:' + i + (isFirst ? ':f' : '');
    if (s.kreq && s.kreq.id !== id) { delete s.kreq; try { L()._att.save(true); } catch (e) {} }   /* 지난 회차 물품·진행 기록 삭제 */
    if (!s.kreq) s.kreq = { id, n: 0, got: false };
    return { m, i, ms, r: s.kreq, left: endAt - now };
  }
  const visible = () => { const w = win(); return !!(w && !w.r.got); };
  /* 판 끝날 때 한 번 (기한 안에서만 셈) */
  /* 판 끝날 때 한 번. ctx = { mode: 'adv' | 'wb', wave } */
  function run(ctx) {
    ctx = ctx || {}; const w = win(); if (!w || w.r.got) return; const ms = w.ms, g = ms.goal, n0 = w.r.n | 0; if (n0 >= g) return;
    let n = n0;
    if (ms.type === 'find') { if (ctx.mode !== 'adv') return; w.r.t = (w.r.t | 0) + 1; try { L()._att.save(true); } catch (e) {} return; }   /* 못 찾고 끝난 판 수 (9판째엔 반드시 떨어짐). 물품은 전투 중에 떨어짐 (killDrop) */
    else if (ms.type === 'runs') n = n0 + 1;
    else if (ms.type === 'wave') { if (ctx.mode === 'adv' && (ctx.wave | 0) >= ms.need) n = g; }
    else if (ms.type === 'wb') { if (ctx.mode === 'wb') n = n0 + 1; }
    else if (ms.type === 'clear') { if (ctx.mode === 'adv' && ctx.win && ctx.diff === 'normal') n = g; }
    else if (ms.type === 'wbdrop') return;   /* 월보 물품은 전투 중 5분 안에 떨어짐 (killDrop) */
    if (n === n0) return;
    w.r.n = Math.min(g, n); try { L()._att.save(true); } catch (e) {}
    if (w.r.n >= g) { const msg = ms.found; setTimeout(() => { try { L()._pf.toast(msg); } catch (e) {} }, 1800); }
  }
  /* 보스 처치 (boss 임무): 게임의 killMob 을 감싸서 셈. 월보·스킬연습은 제외 */
  const counted = new WeakSet();
  function noteKill(m) {
    if (!m || !m.boss || m.wbBoss || !m.dead || counted.has(m)) return; const G0 = typeof G !== 'undefined' ? G : null; if (G0 && (G0.wb || G0.skillSandbox)) return;
    const w = win(); if (!w || w.r.got || w.ms.type !== 'boss' || m.vis !== w.ms.vis) return; const g = w.ms.goal, n0 = w.r.n | 0; if (n0 >= g) return;
    counted.add(m); w.r.n = n0 + 1; try { L()._att.save(true); } catch (e) {}
    const t = w.r.n >= g ? w.ms.found : w.ms.item + ' 처치 (' + w.r.n + '/' + g + ')'; try { L()._pf.toast(t); } catch (e) {}
  }
  function hookKill() { if (window.__krKill || typeof killMob !== 'function') return; const o = killMob; killMob = function (m) { const was = !!(m && m.dead), r = o.apply(this, arguments); if (!was && m && m.dead) try { noteKill(m); } catch (e) {} return r; }; window.__krKill = 1; }
  /* 전투 중 물품 드랍 (특별 드랍처럼 떨어짐). 게임이 몹 죽을 때마다 부름 → {n, label, icon} 이면 그 자리에 떨어뜨림
     find: 판 시작 때 10% 확률(9판째엔 반드시)로 이번 판에 떨어질지 정하고, 5~45마리째 처치 때 떨어짐
     wbdrop: 월보 0:20~2:30 사이 정해진 시각 이후 첫 처치 때 2~3개 (일찍 져도 거의 나오게) */
  const itemName = (ms, n) => (ms.items && ms.items[Math.max(0, Math.min(ms.items.length - 1, n | 0))]) || ms.item || ms.task.replace(/ 찾기$/, '');
  function killDrop(G0, m) {
    const w = win(); if (!w || w.r.got || (w.r.n | 0) >= w.ms.goal || !m || m.wbBoss) return null; const ms = w.ms;
    if (ms.type === 'find' && !G0.wb && !G0.skillSandbox) {
      /* 12/10 사용자 지시: 판당 최대 1개 물품 = 미리 넣어둠. 판마다 10%(보장 판수면 반드시)로 당첨 정하고, 당첨이면 보스 웨이브 하나를 뽑아 그 보스가 들고 있음 */
      if (G0.__krW === undefined) { const BW = [10,20,30,40],   /* 12/10 사용자 지시: 퀘스트 물품은 10~40웨 보스 중 하나 (누구나 거기까진 가서 받을 수 있게) */ pity = (w.r.t | 0) + 1 >= (ms.pity || 9); G0.__krW = (pity || Math.random() < DROP) ? BW[Math.floor(Math.random() * BW.length)] : -1; }
      if (!m.boss || G0.__krDone || G0.__krW < 0 || (m.wave | 0) !== G0.__krW) return null; G0.__krDone = 1; return { n: 1, label: itemName(ms, w.r.n), icon: ms.icon || itemIcon(itemName(ms, w.r.n)) };
    }
    if (ms.type === 'wbdrop' && G0.wb) {
      const B = G0.wb; if (B.__kr === undefined) B.__kr = { at: 20 + Math.random() * 130 };
      if (!B.__kr || !((B.t || 0) >= B.__kr.at)) return null; B.__kr = null; return { n: 2 + Math.floor(Math.random() * 2), label: itemName(ms), icon: ms.icon || itemIcon(itemName(ms)) };
    }
    return null;
  }
  /* 떨어지는 순간 진행도에 넣음 */
  function credit(n) {
    const w = win(); if (!w || w.r.got) return true; const g = w.ms.goal;
    const n0 = w.r.n | 0; w.r.n = Math.min(g, n0 + (n | 0)); if (w.ms.type === 'find') w.r.t = 0;   /* 12/10 물품 2개 임무: 찾으면 '못 찾은 판 수' 다시 셈 */
    try { L()._att.save(true); } catch (e) {}
    const t = w.r.n >= g ? w.ms.found : itemName(w.ms, n0) + ' (' + w.r.n + '/' + g + ')'; setTimeout(() => { try { L()._pf.toast(t); } catch (e) {} }, 900);
    return true;
  }
  const hms = ms => { const t = Math.max(0, Math.floor(ms / 60000)); return Math.floor(t / 60) + '시간 ' + (t % 60) + '분'; };
  let pop = null, asking = false;
  /* 12/10 의뢰인 둘: [[이름, 초상, 대사], ...] 차례로 */
  function talk(segs, done) {
    const T = window.WDTut; if (!T || !T.sayAs) { done(); return; }
    let k = 0; const nx = () => { if (k >= segs.length) { done(); return; } const [who, pt, lines] = segs[k++]; try { T.sayAs(who, pt, lines, nx, { small: segs.some(q => q[0] !== who) }); } catch (e) { done(); } }; nx();
  }
  function body() {
    const w = win(); if (!w) return '<p class="kr-none">임무 기한이 끝났어요</p>';
    const img = L()._att.IMG, n = w.r.n | 0, GOAL = w.ms.goal, done = n >= GOAL;
    const items = [{ img: img.coin, name: RW.gold.toLocaleString('ko-KR'), n: 0, quantityLabel: '' }, { img: img.gem, name: '보석', n: 0, quantityLabel: '×' + RW.gem }, { img: img.key, name: '열쇠', n: 0, quantityLabel: '×' + RW.key }];
    return `<div class="ko-countdown">남은 시간 <b data-kr-left>${hms(w.left)}</b></div>
      <div class="ko-oath"><p class="kr-who"><span class="${w.ms.who === '푸딩' ? 'pud' : ''}">의뢰인</span><b>${w.ms.who}</b></p><p>${w.ms.story}</p></div>
      <div class="kr-task"><b>${w.ms.task}</b><div class="kr-bar"><i style="width:${Math.min(1, n / GOAL) * 100}%"></i><span>진행도 ${Math.min(n, GOAL)} / ${GOAL}</span></div></div>
      <section class="ko-rewards"><h4>임무 보상</h4><div class="ko-items">${window.WDAcq && window.WDAcq.cardsHTML ? window.WDAcq.cardsHTML(items) : ''}</div></section>
      <button type="button" class="kr-go ko-submit btn gold" ${done && !w.r.got ? '' : 'disabled'}>${w.r.got ? '완료' : done ? '완료하기' : w.ms.type === 'find' ? '찾는 중' : w.ms.type === 'wbdrop' ? '모으는 중' : w.ms.type === 'boss' ? '사냥 중' : '진행 중'}</button>`;
  }
  function open() {
    if (!L() || pop?.isConnected) return; const w = win(); if (!w) return;
    if (!w.r.seen) {   /* 그 임무 처음 누르면 의뢰인이 먼저 말을 걺 → 끝나면 임무 창 */
      if (asking) return; asking = true; w.r.seen = true; try { L()._att.save(true); } catch (e) {}
      try { if (window.WDTut && window.WDTut.sayAs) { const segs = w.ms.askTalk || [[w.ms.who, w.ms.portrait, w.ms.ask]]; return talk(segs, () => { asking = false; open(); }); } } catch (e) {}
      asking = false;
    }
    pop = L().modal(`<div class="ko-document kr-doc"><button class="ko-close kr-x wd-x" type="button" aria-label="닫기"></button>
      <header class="ko-header"><img class="ko-helmet" src="${asset('helmet')}" alt=""><h3>기사단 임무</h3></header>${body()}</div>`,
      { cls: 'ko-popup kr-popup', x: false, dismiss: true, onclose: () => { pop = null; } });
    pop.querySelector('.kr-x').addEventListener('click', () => L().closeModal(pop));
    pop.querySelector('.kr-go')?.addEventListener('click', claim);
  }
  let talking = false;
  function claim() {
    const w = win(); if (talking || !w || w.r.got || (w.r.n | 0) < w.ms.goal) return;
    talking = true; if (pop) L().closeModal(pop);
    const give = () => {
      talking = false; const w2 = win(); if (!w2 || w2.r.got || w2.r.id !== w.r.id || (w2.r.n | 0) < w2.ms.goal) return;
      w2.r.got = true;
      try { L()._att.giveRw(Object.assign({}, RW), null, null, { src: 'oath' }); } catch (e) { w2.r.got = false; return; }   /* giveRw 가 보상과 완료 표시를 같이 저장 */
      tick();
    };
    /* 물품 전달 → 대장장이 대사 후 보상 */
    const say = () => { try { talk(w.ms.endTalk || [[w.ms.who, w.ms.portrait, w.ms.lines]], give); } catch (e) { give(); } };
    setTimeout(say, 450);   /* 팝업이 완전히 닫힌 뒤 대사 시작 (열린 창이 있으면 대사가 안 뜸) */
  }
  function tick() {
    try { hookKill(); } catch (e) {}
    const v = visible();
    const w0 = win();
    document.querySelectorAll('.sb[data-k="kreq"]').forEach(el => { el.hidden = !v; const b = el.querySelector('b'); if (b && w0) { const t = hms(w0.left); if (b.textContent !== t) b.textContent = t; } });   /* 버튼 = 뱃지 + 남은 시간만 */
    const t = pop && pop.querySelector('[data-kr-left]'); const w = win();
    if (t && w) t.textContent = hms(w.left); else if (pop && !w) L().closeModal(pop);
  }
  const css = document.createElement('style');
  css.textContent = '#wdl#wdl .home .fside .sb[data-k="kreq"]>b.ol{background:linear-gradient(180deg,#363e52,#181d2b);border:2px solid #0e121c;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.15);border-radius:999px;white-space:nowrap;color:#fff;font-size:calc(10*var(--u))!important;padding:0 5px!important;align-self:flex-end}' +
    '.ko-popup.kr-popup{--u:calc(min(1.25px,calc(100vw / 390),calc((100dvh - 28px) / 665))*.88)}.kr-popup .ko-items{grid-template-columns:repeat(3,calc(74*var(--u)))!important;justify-content:center!important}.kr-popup .ko-oath{gap:calc(4*var(--u))}.kr-popup .ko-oath p.kr-who{display:flex!important;align-items:center;justify-content:center;gap:calc(6*var(--u))}.kr-who span{background:#6b4426;color:#fff7de;border-radius:calc(5*var(--u));padding:0 calc(10*var(--u));font-size:calc(15*var(--u));line-height:calc(26*var(--u))}.kr-who span.pud{background:#f5c9dd;color:#fff;-webkit-text-stroke:calc(3*var(--u)) #000;paint-order:stroke fill}.kr-who b{font-weight:400;font-size:calc(23*var(--u));color:#302014}' +
    '.kr-task{margin:calc(12*var(--u)) calc(14*var(--u)) calc(22*var(--u));text-align:center}.kr-task b{display:block;font:400 calc(18*var(--u))/1.2 var(--fd);color:#c0392b;margin-bottom:calc(6*var(--u))}.kr-bar{position:relative;width:calc(150*var(--u));margin:0 auto;height:calc(18*var(--u));background:#3a2a1c;border:calc(1.5*var(--u)) solid #1a120a;border-radius:calc(5*var(--u));overflow:hidden}.kr-bar i{position:absolute;left:0;top:0;bottom:0;background:#6fb84a}.kr-bar span{position:relative;display:block;text-align:center;font-size:calc(12*var(--u));line-height:calc(16*var(--u));color:#fff;-webkit-text-stroke:calc(1.5*var(--u)) #000;paint-order:stroke fill}.kr-none{text-align:center}';
  document.head.appendChild(css);
  setInterval(tick, 1000);
  window.WDKnightReq = { visible, open, run, claim, killDrop, credit, left: () => { const w = win(); return w ? hms(w.left) : ''; }, _win: win };
})();
