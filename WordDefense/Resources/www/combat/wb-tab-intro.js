/* 12/09: 월보 탭 들어갈 때 연출 (시안 C에서 눈 뺀 것).
   깜깜한 화면이 눈꺼풀처럼 열리며 월보 로딩 그림 → '월드 보스 마룡' 타이틀 → 페이드 → 월보 로비.
   브금은 탭 이동과 동시에 바로 시작(WBBGM.play는 go()에서 그대로). 화면 터치하면 바로 닫힘. */
(() => {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `
#wd-wbintro{position:fixed;inset:0;z-index:2147483000;background:#04030a;overflow:hidden;pointer-events:auto;animation:wbi-out .45s 1.35s ease-in forwards}
#wd-wbintro.skip{animation:wbi-out .18s ease-in forwards}
#wd-wbintro .lid{position:absolute;inset:0;clip-path:ellipse(80% 0% at 50% 44%);animation:wbi-lid .55s .05s cubic-bezier(.3,.9,.3,1) forwards}
#wd-wbintro .art{position:absolute;inset:0;margin:auto;width:min(100%,calc(100vh * 941 / 1672));height:100%;background:url('maryong/assets/loading-selected.png') center/cover no-repeat;transform:scale(1.12);animation:wbi-zoom 1.6s .05s ease-out forwards}
#wd-wbintro .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,transparent 40%,rgba(5,3,14,.85) 100%)}
#wd-wbintro .t{position:absolute;left:0;right:0;top:40%;text-align:center;color:#fff;font-family:'GWTT','Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-weight:400;font-size:min(11vw,6vh);-webkit-text-stroke:min(1.4vw,.8vh) #000;paint-order:stroke fill;letter-spacing:.06em;opacity:0;animation:wbi-title .35s .4s ease-out forwards}
#wd-wbintro .t small{display:block;font-size:.42em;color:#e0c8ff;margin-bottom:.1em}
@keyframes wbi-lid{to{clip-path:ellipse(95% 80% at 50% 44%)}}
@keyframes wbi-zoom{to{transform:scale(1.02)}}
@keyframes wbi-title{from{opacity:0;letter-spacing:.4em}to{opacity:1;letter-spacing:.06em}}
@keyframes wbi-out{to{opacity:0;visibility:hidden}}`;
  document.head.appendChild(css);
  let el = null, timer = 0;
  function close() { if (!el) return; const e = el; el = null; clearTimeout(timer); e.classList.add('skip'); setTimeout(() => e.remove(), 200); }
  function show() {
    if (el) return;
    el = document.createElement('div'); el.id = 'wd-wbintro'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="lid"><div class="art"></div><div class="vig"></div><div class="t"><small>월드 보스</small>마룡</div></div>';
    el.addEventListener('pointerdown', close, { once: true });
    document.body.appendChild(el);
    const e = el; timer = setTimeout(() => { if (el === e) el = null; e.remove(); }, 1850);
  }
  window.WDWbIntro = { show, close };
})();
