/* 12/10 perf: 무거울 때만 효과를 싸게 그리는 모드 (사용자 허락: "효과 필요하면 저퀄로 해도 된다").
   render() 한 번에 걸린 시간을 재서, 60fps 를 못 지킬 만큼 무거우면 켜고 충분히 가벼워지면 끈다.
   켜지면 window.WDLITE=1 → 효과 쪽 코드가 이 값을 보고 싼 길로 간다. 게임 규칙·판정·체력바·이름표·데미지 숫자는 그대로.
   지금 줄이는 것(전부 "무거울 때만"):
     · 유닛 반짝이(센 단어 유닛 주변 별·빛)            index.html drawUnitFx
     · 몹 발밑 그림자(보스 제외)                        index.html drawMob
     · 몹 화상 불꽃(화상 색 덧칠은 남음)                이 파일(WDElementFX.drawBurn 감쌈)
     · 월보 배경 불·연기·안개                           combat/wb-ambient.js
     · 연쇄번개 빛 = 매번 새로 만드는 대신 미리 그린 빛  skill-vfx-v4/chain-b.js
   끄기: localStorage wd_lite=0 또는 주소에 ?nolite. 시험: WDLiteMode.force(true/false/null) */
(() => {
  'use strict';
  if (window.WDLiteMode) return;
  const api = window.WDLiteMode = { on: false, forced: null, ema: 0, flips: 0, why: '', force(v) { api.forced = v === null || v === undefined ? null : !!v; if (api.forced !== null && api.on !== api.forced) { api.on = api.forced; window.WDLITE = api.on ? 1 : 0; api.flips++; } return api.forced; } };
  window.WDLITE = 0;
  try {
    if (/[?&]nolite\b/.test(location.search)) { api.why = 'url'; return; }
    try { if (localStorage.getItem('wd_lite') === '0') { api.why = 'localStorage'; return; } } catch (e) {}
    if (typeof render !== 'function') { api.why = 'no-render'; return; }
    /* 켜는 기준: 그리기 13ms 초과가 45프레임 이어짐(= 60fps 못 지킴). 끄는 기준: 줄인 상태에서 8.5ms 미만이 240프레임 + 켠 지 6초 이상.
       (끄는 기준을 낮게 잡아야 "켜짐→빨라짐→꺼짐→느려짐"을 되풀이하지 않는다) */
    const ON_MS = 13, OFF_MS = 8.5, ON_N = 45, OFF_N = 240, MIN_ON = 6000;
    let ema = 0, cnt = 0, tOn = 0;
    const set = v => { v = !!v; if (v === api.on) return; api.on = v; window.WDLITE = v ? 1 : 0; api.flips++; };
    const R0 = render;
    render = function () {
      const t = performance.now();
      try { return R0.apply(this, arguments); }
      finally {
        const d = performance.now() - t; ema = ema ? ema * 0.92 + d * 0.08 : d; api.ema = ema;
        if (api.forced !== null) set(api.forced);
        else if (!(typeof G === 'object' && G && !G.over)) { cnt = 0; set(false); }
        else if (!api.on) { cnt = ema > ON_MS ? cnt + 1 : 0; if (cnt >= ON_N) { cnt = 0; tOn = t; set(true); } }
        else { cnt = ema < OFF_MS ? cnt + 1 : 0; if (cnt >= OFF_N && t - tOn > MIN_ON) { cnt = 0; set(false); } }
      }
    };
    /* 몹 화상 불꽃: 무거울 때는 안 그림 (화상 중인 건 몸 색 덧칠로 계속 보임) */
    const fx = window.WDElementFX;
    if (fx && typeof fx.drawBurn === 'function') { const b0 = fx.drawBurn; fx.drawBurn = function () { if (window.WDLITE) return; return b0.apply(this, arguments); }; }
  } catch (err) { api.why = 'error:' + (err && err.message); }
})();
