/* 12/09 푸딩과의 사이: 매판(모험·월보·대전 등) 끝날 때 10% 확률로 푸딩 획득 → 상점에 가면 푸딩이 자동으로 말을 검.
   6단계: 최악 → 증오 → 아는삼촌 → 호기심 → 친근 → 설렘 (준 푸딩 수 0/60/120/180/240/300, 등간격). 푸딩 줄 때마다 재화 1개 + 호감도 +1. 재화 평균 가치(보석 기준)는 지금 단계에 따라: 최악 50 · 증오 80 · 아는삼촌 110 · 호기심 140 · 친근 170 · 설렘 200.
     상점 시세: 골드 30 = 보석 1, 열쇠 = 300, 스킬석 = 500.
     가치 125 미만: 보석 v 또는 골드 30v (반반). 125 이상: 열쇠 15% · 스킬석 5% · 나머지 80%는 보석/골드 w = (v-70)/0.8 → 평균이 정확히 v */
(() => {
  'use strict';
  const VAL = [50, 80, 110, 140, 170, 200];   /* 지금 단계별 1번 보상 가치 (최악→설렘) */
  function stageRw(v) {
    const q = Math.random();
    if (v >= 125) { if (q < 0.15) return { key: 1 }; if (q < 0.2) return { sk: 1 }; v = Math.round((v - 70) / 0.8); }
    return Math.random() < 0.5 ? { gem: v } : { gold: v * 30 };
  }

  const ST = [['최악', 0, '#e24b4a'], ['증오', 60, '#d85a30'], ['아는삼촌', 120, '#888780'], ['호기심', 180, '#378add'], ['친근', 240, '#1d9e75'], ['설렘', 300, '#d4537e']];
  const BUBBLE = [["어서가세요!", "뭐 사게요?", "구경만 할 거면 가요", "흥, 왕초보네", "만지지 마세요", "비싼 거예요", "돈은 있어요?", "빨리 고르세요", "또 오셨네…", "문 닫을 거예요"], ["또 왔어요?", "흥, 뭐 줄까요", "푸딩 있어요?", "빨리 사고 가요", "오늘은 뭐요?", "미워도 손님이죠", "흥, 어서 와요", "할인은 없어요", "쳐다보지 마요", "아직 화났어요"], ["아, 또 오셨네요?", "어서 오세요", "오늘도 왔네요", "뭐 찾아요?", "단골 다 됐네요", "새 물건 왔어요", "천천히 보세요", "오늘은 뭐 사요?", "안녕하세요", "또 봬요"], ["어디 다녀왔어요?", "그건 왜 사요?", "오늘 뭐 했어요?", "궁금한 거 있어요", "그 칼 멋있네요", "얘기 좀 해 줘요", "표정 좋네요?", "모험 어땠어요?", "뭐 숨겼어요?", "요즘 바빠요?"], ["왔어요? 반가워요", "기다렸어요!", "오늘도 수고했어요", "차 한잔 할래요?", "다친 데 없죠?", "좋은 거 남겨놨어요", "어서 와요!", "오늘은 좀 쉬어요", "같이 놀아요", "왔다! 반가워요"], ["…기다렸잖아요", "늦었잖아요…", "보고 싶… 아니에요", "오늘 멋있… 아니에요", "왜 이제 와요", "히, 왔어요?", "빨리 와요…", "어디 갔었어요?", "쳐다보지 마요…", "오늘 저 어때요?"]];   /* 상점 말풍선: 단계별 10개, 상점 들어갈 때마다 무작위 */
  const UP = [   /* 단계 오를 때: 대사 1줄만 (상승 안내 문구 없음) */
    '',
    '그거 제 푸딩이잖아요! 돌려줘요',
    '또 푸딩이에요? 이제 좀 아는 사이네요',
    '푸딩을 어디서 이렇게 구해요?',
    '또 챙겨왔네요? 우리 친하죠?',
    '또 제 생각 했어요? …푸딩 얘기예요!',
  ];
  const SAME = [
    [
    "흥, 푸딩으로 넘어갈 줄 알고요? / …일단 받을게요",
    "왕초보가 푸딩은 어디서 났대요?",
    "이거 유통기한 지난 거 아니죠?",
    "푸딩 하나로 용서받을 생각 마세요",
    "…놓고 가세요. 말은 걸지 말고요",
    "뭘 쳐다봐요? 푸딩만 주고 가요",
    "이런다고 할인 안 해줘요",
    "흥, 이번 한 번만 받아 주는 거예요",
    "왕초보 주제에 눈치는 있네요",
    "푸딩은 죄가 없으니까 받을게요",
    "손 씻고 만진 거 맞죠?",
    "이걸로 뇌물 쓰는 거예요? / 싸구려 뇌물이네요",
    "제가 푸딩 좋아하는 건 어떻게 알았어요? / …아무튼 기분 나빠요",
    "고맙다는 말은 기대하지 마세요",
    "푸딩 놓고 뒤로 세 걸음 물러나요",
    "또 왕초보네. 푸딩은 받을게요",
    "지난번 일 아직 안 잊었거든요",
    "흥, 맛없으면 환불이에요",
    "이거 주고 뭐 바라는 거 있죠?",
    "…진열대 망가뜨리지 말고 가요",
    "가게 앞에서 얼쩡대지 마세요 / 푸딩은 두고요",
    "이 푸딩, 설마 훔친 거 아니죠?",
    "줘도 안 반가워요. 진짜로요",
    "왕초보한테 받는 건 자존심 상하는데…",
    "푸딩 숟가락은 왜 없어요?",
    "네네, 받았어요. 이제 가세요",
    "흥! …푸딩은 맛있겠네요",
    "이걸로 끝이에요? 성의가 없네요",
    "웃지 마세요. 아직 화났거든요",
    "푸딩 고르는 눈은 있네요. 그것만요"
    ],
    [
    "또 푸딩이에요? / …잘 먹을게요. 흥",
    "아직 미워요. 푸딩이랑은 별개예요",
    "흥, 오늘은 커스터드네요",
    "푸딩 받는다고 마음 풀린 거 아니에요",
    "…이번 건 좀 탱글하네요",
    "자꾸 오지 마세요 / 푸딩 줄 때만 와요",
    "또 왔어요? 푸딩 있으면 들어와요",
    "미운 사람한테 받는 푸딩도 맛있네요",
    "흥, 고맙단 말은 안 할 거예요",
    "이거 어디서 샀어요? 비싼 거잖아요",
    "푸딩 냄새로 알았어요. 또 왔구나",
    "제 앞에서 먹지 마세요. 제 거예요",
    "아까 문 앞에서 서성인 거 다 봤어요",
    "푸딩은 받을게요. 마음은 안 받아요",
    "…카라멜 소스도 있네요. 흥",
    "이런다고 친해지는 거 아니에요",
    "진열대 정리 좀 돕고 가요. 농담이에요",
    "자꾸 주면 버릇돼요. 그만 줘요 / …아니, 주긴 줘요",
    "흥, 오늘 운 좋은 줄 알아요",
    "왕초보도 가끔은 쓸모가 있네요",
    "푸딩 하나에 화가 조금 풀렸어요. 아주 조금요",
    "또 푸딩? 냉장고가 꽉 찼잖아요",
    "웃는 거 아니에요. 원래 이렇게 생겼어요",
    "줄 거면 두 개 줘요",
    "…다음엔 초코맛도 괜찮아요",
    "흥, 밥은 먹고 다녀요?",
    "푸딩 받았으니 오늘은 봐줄게요",
    "아직 용서 안 했어요. 아마도요",
    "이거 혹시 직접 만든 거예요? / 에이, 아니겠죠",
    "흥, 또 와요. 아, 푸딩 들고요"
    ],
    [
    "푸딩 고마워요 / 다음엔 딸기맛으로요",
    "아, 그 사람이네. 푸딩 고마워요",
    "오늘도 푸딩이에요? 단골 다 됐네요",
    "이제 얼굴은 좀 알겠네요",
    "푸딩 받으면 기분은 좋네요",
    "어제도 왔었죠? 아닌가?",
    "다음엔 차갑게 해서 줘요",
    "가게 사람들이 누구냐고 묻더라고요 / 그냥 아는 사람이라고 했어요",
    "푸딩 주는 사람은 기억해요",
    "오늘 장사 잘 되라고 주는 거예요?",
    "고마워요. 이건 진심이에요",
    "…아까 넘어진 거 못 본 척할게요",
    "푸딩 덕분에 오늘 좀 힘나네요",
    "요즘 자주 보네요",
    "이거 먹으면서 장부 정리해야겠다",
    "누가 보면 친한 줄 알겠어요",
    "뭐, 나쁜 사람은 아닌 것 같네요",
    "푸딩 고르는 취향은 저랑 맞네요",
    "오늘 손님 중에 제일 반가운 건 푸딩이에요",
    "이름이 뭐였더라… 아, 됐어요",
    "푸딩 받았으니 물 한 잔 줄게요",
    "요즘 모험은 잘 돼요?",
    "또 오면 진열대 좋은 자리 보여 줄게요",
    "그냥 지나가다 들른 거죠? 알아요",
    "고마워요. 근데 숟가락은 제 거 써요",
    "이 정도면 동네 사람이네요",
    "지난번 거보다 이게 낫네요",
    "푸딩 주는 손이 꽤 익숙해졌네요",
    "다음에 또 봐요. 아, 푸딩도요",
    "오늘은 웃어 줄게요. 오늘만요"
    ],
    [
    "오늘 푸딩은 어디서 났어요? / 비밀이에요? 치사하게",
    "요즘 뭐 하고 다녀요? 궁금해서요",
    "그 칼은 어디서 났어요?",
    "몬스터 많이 잡았어요? 얘기 좀 해 줘요",
    "이 푸딩 가게 저도 가 보고 싶어요",
    "오늘은 표정이 좋네요. 무슨 일 있어요?",
    "푸딩 말고 좋아하는 건 뭐예요?",
    "왜 매번 푸딩이에요? / …제가 좋아해서요?",
    "월드보스 봤어요? 진짜 커요?",
    "다쳤어요? 여기 상처 있는데",
    "오늘은 어디까지 갔다 왔어요?",
    "글자로 싸운다는 거 신기하네요",
    "가방에 뭐 들었어요? 잠깐만 봐도 돼요?",
    "푸딩 주는 사람이 궁금해지기 시작했어요",
    "어제 늦게까지 불 켜져 있던데, 뭐 했어요?",
    "제일 센 단어는 뭐예요?",
    "동네주민 할아버지랑 친해요? / 그분 좀 수상하던데",
    "같이 다니는 동료는 없어요?",
    "이 푸딩, 혹시 저 주려고 산 거예요?",
    "요즘 왜 이렇게 자주 와요? / 아, 물건 사러요? 네…",
    "모험 얘기 듣는 거 재밌네요",
    "마룡이랑 싸워 봤어요? 무섭지 않아요?",
    "오늘은 그냥 가요? 얘기 좀 하다 가요",
    "푸딩 다 먹고 감상 말해 줄게요",
    "그 모자는 어디서 샀어요?",
    "상점 말고 바깥은 어때요?",
    "다음엔 무슨 맛 가져올지 궁금하네요",
    "요즘 좀 늘었다면서요? 소문 들었어요",
    "쉬는 날엔 뭐 해요?",
    "궁금한 거 생기면 또 물어봐도 되죠?"
    ],
    [
    "푸딩 고마워요! / 같이 먹을래요?",
    "왔어요? 오늘도 수고했어요",
    "숟가락 두 개 꺼내 놨어요",
    "오늘은 제가 차 내올게요",
    "푸딩 먹으면서 얘기해요",
    "다친 데는 없죠? 다행이다",
    "기다렸어요. 아, 푸딩을요",
    "오늘 가게 한가해서 심심했는데 잘 왔어요",
    "좋은 물건 들어오면 제일 먼저 알려 줄게요",
    "고마워요. 덕분에 오늘 행복해요",
    "이번 건 진짜 맛있다! 어디 거예요?",
    "모험 끝나면 꼭 들러요",
    "오늘도 무사히 왔네요",
    "푸딩 반 나눠 줄게요. 아, 큰 쪽으로요",
    "요즘 얼굴 보는 게 낙이에요",
    "피곤해 보여요. 좀 쉬다 가요",
    "다음엔 제가 푸딩 살게요",
    "이제 우리 친구 맞죠?",
    "오늘 머리 바꿨는데 알아봤어요?",
    "푸딩 먹고 힘내서 또 나가요",
    "고맙다는 말, 이제 잘 나오네요",
    "무리하지 마요. 걱정되니까",
    "문 닫을 시간인데 조금 더 있다 가요",
    "푸딩 냄새 나서 누군지 바로 알았어요",
    "오늘도 같이 먹으니까 더 맛있네요",
    "가게 일 좀 도와줄래요? 농담이에요. 반만요",
    "월드보스 잡으면 축하 푸딩이에요",
    "웃는 게 보기 좋네요",
    "내일도 올 거죠?",
    "푸딩 덕분에 단골 중에 제일 좋아요"
    ],
    [
    "또 푸딩…? / 이러면 곤란한데… 히",
    "늦었잖아요. 기다린 거 아니거든요",
    "오, 오늘 멋있… 아니, 푸딩이 멋있다고요",
    "손 닿았다… 아, 아무것도 아니에요",
    "왜 이렇게 쳐다봐요… 얼굴에 뭐 묻었어요?",
    "푸딩보다 오는 게 더 좋… 아니에요!",
    "오늘 일부러 예쁘게 하고 온 거 아니에요",
    "다치지 마요. 진짜로요",
    "…이 푸딩, 아껴 먹을래요",
    "심장이 빨리 뛰네요. 계단 때문이에요",
    "오늘 하루 종일 문만 봤… 아, 손님 오나 해서요",
    "같이 축제 갈래요? 그냥 물어본 거예요!",
    "그 사람 누구예요? 아까 같이 있던 사람이요",
    "푸딩 받을 때마다 이상해요",
    "가지 마요… 아니, 조심히 가요",
    "얼굴 빨간 거 아니에요. 가게가 더워서요",
    "오늘 꿈에 나왔… 아니, 아무것도요",
    "이 리본, 어울려요? 그냥 물어본 거예요",
    "푸딩 고마워요… 정말로요",
    "다음에 또 올 거죠? 꼭요",
    "제 이름 불러 줄래요? …역시 됐어요!",
    "모험 나가면 걱정돼서 일이 안 돼요",
    "푸딩보다 달달한 게 있네요… 아니에요",
    "혹시 다른 상점도 가요? 안 가죠?",
    "…조금만 더 있다 가면 안 돼요?",
    "오늘따라 왜 이렇게 다정해요",
    "첫날엔 왕초보라고 해서 미안했어요",
    "이거 먹으면 무슨 맛인지 알려 줄게요… 둘이 같이요",
    "아, 앞머리 이상하죠? 보지 마요",
    "푸딩 몇 개째인지… 세고 있던 거 아니에요!"
    ]
    ];   /* 단계 그대로일 때: 단계별 30개, 바로 전 대사는 빼고 무작위 */
  function pick(arr, key) { const s0 = S() || {}; let k = Math.floor(Math.random() * arr.length); if (arr.length > 1 && k === s0[key]) k = (k + 1) % arr.length; s0[key] = k; return arr[k]; }
  const PT = 'hero-ui/assets/shopkeeper-elf-idle-v1.png';
  const DROP_ICON = 'knight-oath/assets/drops-v1/pudding.png';
  const S = () => window.WDLobby && window.WDLobby.state;
  const save = () => { try { window.WDLobby._att.save(true); } catch (e) {} };
  const lv = n => { let i = 0; for (let k = 0; k < ST.length; k++) if (n >= ST[k][1]) i = k; return i; };
  const n = () => (S() && S().pud) | 0;
  /* 판 끝날 때 한 번: 10% */
  function roll() {
    const s = S(); if (!s || Math.random() >= 0.1) return false;
    s.pudPend = (s.pudPend | 0) + 1; save();
    return true;
  }
  /* 상점 들어갔을 때: 받은 푸딩만큼 올리고 푸딩이 말을 검 */
  let busy = false;
  function talk() {
    const s = S(); if (!s || busy || !((s.pudPend | 0) > 0) || !window.WDTut || !window.WDTut.sayAs) return false;
    if (!(s.tut && s.tut.shopReunionV1 === 3)) return false;   /* 첫 재회 대사가 먼저 */
    const got = s.pudPend | 0, a = lv(n()); s.pud = n() + got; s.pudPend = 0; const b = lv(s.pud);
    const rw = { gem: 0, gold: 0, key: 0, sk: 0 };
    for (let k = 0; k < got; k++) { const r = stageRw(VAL[lv(n() - got + k + 1)]); for (const x in r) rw[x] += r[x]; }   /* 푸딩 1개마다 1번, 그 푸딩을 준 뒤 단계 기준 */
    for (const x in rw) if (!rw[x]) delete rw[x];
    if (rw.gem) s.gems = (s.gems || 0) + rw.gem; if (rw.gold) s.gold = (s.gold || 0) + rw.gold; if (rw.key) s.keys = (s.keys | 0) + rw.key; if (rw.sk) s.skStone = (s.skStone | 0) + rw.sk;   /* 보상과 단계를 같은 저장 한 번에 (두 번 받거나 못 받는 일 없음) */
    save();
    busy = true;
    const lines = b > a ? UP[b] : pick(SAME[b], 'pudLast');
    window.WDTut.sayAs('푸딩', PT, lines, () => { busy = false; render(); try { window.WDLobby._att.renderTop(); window.WDLobby._acq.acqRw(Object.assign({}, rw, { aff: got })); } catch (e) {} });   /* 획득 화면: 받은 재화 + 호감도 +N */
    return true;
  }
  function render() {
    const bb = document.querySelector('#wdl .shopv .sbanner .shopkeeper-bubble'); if (!bb) return;
    const i = lv(n()); if (bb.dataset.pl !== String(i)) { bb.dataset.pl = String(i); bb.textContent = BUBBLE[i][Math.floor(Math.random() * BUBBLE[i].length)]; }   /* 상점 화면이 새로 그려질 때마다 새 대사 */
    const ban = bb.parentElement; let bar = ban.querySelector('.pudbar');
    if (!bar) { bar = document.createElement('div'); bar.className = 'pudbar'; ban.appendChild(bar); }
    const sig = i + ':' + n(); if (bar.dataset.sig === sig) return; bar.dataset.sig = sig;
    bar.innerHTML = `<img src="hero-ui/assets/affinity-heart.svg" alt=""><div><b>호감 <em style="color:${ST[i][2]}">${ST[i][0]}</em></b><span>${ST.map((x, k) => `<i style="background:${k <= i ? ST[i][2] : '#4a3a55'}"></i>`).join('')}</span></div>`;
  }
  const css = document.createElement('style');
  css.textContent = '#wdl .shopv .sbanner .pudbar{position:absolute;z-index:3;left:calc(10*var(--u));top:calc(2*var(--u));width:calc(124*var(--u));display:flex;align-items:center;gap:calc(6*var(--u));padding:calc(5*var(--u)) calc(8*var(--u)) calc(5*var(--u)) calc(5*var(--u));border-radius:calc(10*var(--u));background:#2b2033;border:calc(1.5*var(--u)) solid #4a3a55;font-family:GWTT,sans-serif;color:#fff;pointer-events:none;box-sizing:border-box}' +
    '#wdl .shopv .sbanner .pudbar img{width:calc(26*var(--u));height:calc(26*var(--u));flex:none}#wdl .shopv .sbanner .pudbar div{flex:1;min-width:0}' +
    '#wdl .shopv .sbanner .pudbar b{display:block;font-weight:400;font-size:calc(12*var(--u));line-height:1.1;white-space:nowrap}#wdl .shopv .sbanner .pudbar em{font-style:normal}' +
    '#wdl .shopv .sbanner .pudbar span{display:flex;gap:calc(2*var(--u));margin-top:calc(4*var(--u))}#wdl .shopv .sbanner .pudbar i{flex:1;height:calc(5*var(--u));border-radius:calc(3*var(--u))}';
  document.head.appendChild(css);
  setInterval(() => { try { const r = document.querySelector('#wdl .wdl-app'); if (r && r.dataset.route === 'shop' && window.WDLobby && window.WDLobby.open && !window.__wdWarming && window.__wdStartupClosed !== false) { render(); talk(); }   /* 12/11: 시작 로딩 중 상점 미리 그리기 땐 푸딩 대사 안 띄움 */ } catch (e) {} }, 300);
  function add(k) { const s = S(); if (!s) return false; s.pudPend = (s.pudPend | 0) + (k | 0 || 1); save(); return true; }   /* 12/10: 보스 드랍으로 주운 푸딩 */
  window.WDPudding = { icon: DROP_ICON, add, roll, talk, render, level: () => ST[lv(n())][0], count: n };
})();
