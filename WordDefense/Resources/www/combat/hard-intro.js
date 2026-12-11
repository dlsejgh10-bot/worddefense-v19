/* 12/11 사용자 지시: 판 입장 연출 = 일러가 눈꺼풀처럼 열리며 타이틀 → 페이드 → 전투 (월보 탭 연출 wb-tab-intro.js 와 같은 방식).
   하드 = combat/hard-intro/hard-intro.webp + '어려움', 일반 = startup/battle-loading-v1.png + '일반'.
   기존 입장 화면(#wdl-wipe 의 일러)은 없애고 이 연출이 그 자리를 대신함: 입장 화면이 뜨는 순간 시작 → 판 시간이 흐르기 시작하면 잠깐 보여주고 페이드.
   월보 입장은 기존 그대로. 화면 터치하면 (판 시작 뒤) 바로 닫힘 */
(() => {
  'use strict';
  const ART = {
    hard: { src: 'combat/hard-intro/hard-intro.webp?v=20261211a', ar: '1024 / 1536', bg: '#0d0814', sub: 'HARD', name: '어려움', subc: '#ffb3a8' },
    normal: { src: 'startup/battle-loading-v1.png', ar: '1086 / 1448', bg: '#1d3550', sub: 'NORMAL', name: '일반', subc: '#bfe6ff' },
  };
  for (const k in ART) { const im = new Image(); im.src = ART[k].src; }
  const css = document.createElement('style');
  css.textContent = `
#wd-hdintro{position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:auto}
#wd-hdintro.go{animation:hdi-out .45s 1.1s ease-in forwards}
#wd-hdintro.skip{animation:hdi-out .18s ease-in forwards}
#wd-hdintro .lid{position:absolute;inset:0}
/* 12/11 fps: 눈꺼풀 열림을 clip-path(매 프레임 다시 그림) 대신 가운데 구멍 뚫린 막을 transform 으로 키움 (GPU 합성만) */
#wd-hdintro .eye{position:absolute;left:50%;top:44%;width:300vmax;height:300vmax;margin:-150vmax 0 0 -150vmax;background:radial-gradient(ellipse 0.9% 0.5% at 50% 50%,transparent 70%,var(--bg) 100%);transform:scale(1);will-change:transform;animation:hdi-eye .55s .05s cubic-bezier(.3,.9,.3,1) forwards;pointer-events:none}
#wd-hdintro .art{position:absolute;inset:0;margin:auto;height:100%;background:center/cover no-repeat;transform:scale(1.12);will-change:transform;animation:hdi-zoom 1.9s .05s ease-out forwards}
#wd-hdintro .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(10,5,18,.8) 100%)}
#wd-hdintro .t{position:absolute;left:0;right:0;top:44%;text-align:center;color:#fff;font-family:'GWTT','Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-weight:400;font-size:min(13vw,7vh);-webkit-text-stroke:min(1.5vw,.85vh) #000;paint-order:stroke fill;letter-spacing:.06em;opacity:0;will-change:transform,opacity;animation:hdi-title .35s .45s ease-out forwards}
#wd-hdintro .t small{display:block;font-size:.4em;margin-bottom:.1em}
@keyframes hdi-eye{to{transform:scale(140)}}
@keyframes hdi-zoom{to{transform:scale(1.02)}}
@keyframes hdi-title{from{opacity:0;transform:scaleX(1.6)}to{opacity:1;transform:none}}
@keyframes hdi-out{to{opacity:0;visibility:hidden}}
/* 기존 입장 일러 없앰 (일반·하드). 월보는 그대로 */
#wdl-wipe.game-entry:not(.worldboss-entry):not(.worldboss-exit):not(#_w){background:#0d0814!important}
#wdl-wipe.game-entry:not(.worldboss-entry):not(.worldboss-exit)::before{content:none!important;background:none!important}
#wdl-wipe.game-entry:not(.worldboss-entry):not(.worldboss-exit) #wdl-wipe-img,#wdl-wipe.game-entry:not(.worldboss-entry):not(.worldboss-exit) p{display:none!important}`;
  document.head.appendChild(css);

  let el = null, timer = 0, startedAt = 0, waitGame = false;
  function remove() { window.__wdIntroMode = ''; window.__wdStartArt = 0; if (!el) return; const e = el; el = null; clearTimeout(timer); e.remove(); }
  function close() { if (!el || waitGame) return; const e = el; el = null; clearTimeout(timer); e.classList.add('skip'); window.__wdIntroMode = ''; window.__wdStartArt = 0; setTimeout(() => e.remove(), 200); }
  function show(mode) {
    if (el) return;
    const A = ART[mode] || ART.normal;
    el = document.createElement('div'); el.id = 'wd-hdintro'; el.setAttribute('aria-hidden', 'true'); el.style.background = A.bg; el.style.setProperty('--bg', A.bg); window.__wdIntroMode = mode;   /* 브금 바로 전투곡 (index.html bgmWant) */
    el.innerHTML = `<div class="lid"><div class="art" style="width:min(100%,calc(100vh * ${A.ar}));background-image:url('${A.src}')"></div><div class="vig"></div><div class="eye"></div><div class="t"><small style="color:${A.subc}">${A.sub}</small>${A.name}</div></div>`;
    /* 12/11 사용자 지시: 로딩창처럼 탭해도 안 넘어감 */
    document.body.appendChild(el);
    startedAt = performance.now(); waitGame = true; window.__wdStartArt = 1; gShow = typeof G !== 'undefined' ? G : null;   /* 12/11 사용자 지시: 일러 떠 있는 동안 전투·대사 멈춤 (index.html gameFrozen) */
    clearTimeout(timer); timer = setTimeout(remove, 30000);   /* 안전장치 */
  }
  function go() {   /* 판이 시작됨 → 최소 1.6초는 보여주고 페이드 */
    if (!el || !waitGame) return; waitGame = false;
    const e = el, wait = Math.max(0, 500 - (performance.now() - startedAt));
    setTimeout(() => { if (el === e) { e.classList.add('go'); clearTimeout(timer); timer = setTimeout(() => { if (el === e) remove(); }, 1650); } }, wait);
  }

  /* 입장 화면(#wdl-wipe.game-entry)이 뜨는 순간 연출 시작 */
  let wipeOn = false, gShow = null;
  setInterval(() => {
    try {
      const w = document.getElementById('wdl-wipe');
      const on = !!(w && w.classList.contains('game-entry') && !w.classList.contains('worldboss-entry') && !w.classList.contains('worldboss-exit'));
      if (on && !wipeOn && !window.__wdNetResume) show(w.classList.contains('hard-entry') ? 'hard' : 'normal');
      wipeOn = on;
      const wipeGone = !w || !w.classList.contains('on');   /* 기존 원형 전환이 다 걷힌 뒤에 페이드 (원 안 보이게) */
      if (el && waitGame && typeof G !== 'undefined' && G && G !== gShow && !G.over && !G.wb && wipeGone) go();   /* 새 판이 만들어짐 (전투 시간은 일러 동안 0 에서 멈춰 있음) */
      if (el && waitGame && !on && !(typeof G !== 'undefined' && G && (+G.t || 0) > 0)) { /* 입장 취소됨 */ if (performance.now() - startedAt > 1500) remove(); }
    } catch (e) {}
  }, 60);
  window.WDHardIntro = { show, close, go };
})();
