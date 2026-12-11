/* 12/12 사용자 지시: 로비 정리 (미리보기에서 확정한 모양)
   왼쪽: 요약 버튼(출석·신규 유저 페스티벌·설정·친구 초대를 묶은 창) + 우편·퀘스트·배틀패스·로또, 이름은 굵은 테두리 글씨
   오른쪽: 현상금·기사단·불타는 주말, 아래에 검정 타이머 뱃지 (노란 시계 + 노란 시간)
   로비가 다시 그려질 때마다 다시 붙임 (MutationObserver). */
(() => {
  'use strict';
  const U = n => `calc(${n}*var(--u))`;
  const CLOCK = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2" fill="none" stroke="#ffd23f" stroke-width="2"/><path d="M8 4.6V8.3L10.4 9.8" fill="none" stroke="#ffd23f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NAVY = 'runtime-images/9dab7150cf705353b1d80a1c.webp', PAPER = 'runtime-images/75a3d455aed96bf6d68c2eb5.webp';
  const css = document.createElement('style');
  css.id = 'wd-lobby-v2-css';
  css.textContent = `
#wdl .home .fside.l{gap:${U(6.3)}!important}
#wdl .home .fside.l .sgear,#wdl .home .fside.l .sb[data-k="att"],#wdl .home .fside.l .sb[data-k="nue"],#wdl .home .fside.l .sb[data-k="inv"]{display:none!important}
#wdl .home .fside.l .sb b.ol{display:flex!important;align-items:center;justify-content:center;height:${U(16)};line-height:1;white-space:nowrap;margin-top:${U(1)}!important;position:relative;z-index:2;-webkit-text-stroke:${U(3.2)} #14100c!important;paint-order:stroke fill!important}
#wd-sum-btn b.ol{display:none!important}
#wd-sum-btn .sbi{position:relative}
#wd-sum-btn .sbi img{width:100%;height:100%;object-fit:contain}
#wd-sum-btn .ndot{position:absolute!important;top:${U(1.8)}!important;right:${U(2.7)}!important;left:auto!important;bottom:auto!important;transform:none!important;margin:0!important}
#wdl .home .sumtab.r{right:${U(12.6)}!important;gap:${U(10)}!important;align-items:center!important}
#wdl .home .sumtab.r .sb[data-k="inv"],#wdl .home .sumtab.r .sb[data-k="kreq"]{display:none!important}
#wdl .home .sumtab.r .sb[data-k="bounty"],#wdl .home .sumtab.r .sb[data-k="knight"]{display:flex!important;flex-direction:column;align-items:center;height:auto;position:relative;overflow:visible}
#wdl .home .sumtab.r .sb[data-k="knight"][hidden]{display:flex!important}
#wdl .home .sumtab.r .sb[data-k="bounty"] b.ol,#wdl .home .sumtab.r .sb[data-k="knight"] b.ol{display:none!important}
#wdl .home .sumtab.r .sb[data-k="bounty"] .sbi,#wdl .home .sumtab.r .sb[data-k="knight"] .sbi{width:${U(48.75)}!important;height:${U(48.75)}!important}
#wdl .home .sumtab.r .sb[data-k="bounty"] .sbi img,#wdl .home .sumtab.r .sb[data-k="knight"] .sbi img{width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;transform:none!important;margin:0!important}
#wdl .home .sumtab.r .wd-weekend-trigger{position:relative!important;inset:auto!important;transform:none;margin:0!important;width:auto!important;height:auto!important;padding:0!important;display:flex!important;flex-direction:column;align-items:center;overflow:visible!important;filter:none!important;animation:wdLbWkHop 5s ease-in-out infinite!important}
#wdl .home .sumtab.r .wd-weekend-trigger img{width:${U(60.5)}!important;height:${U(60.5)}!important;object-fit:contain;position:static!important}
#wdl .wd-tbadge{display:flex;align-items:center;justify-content:center;gap:${U(2.7)};align-self:center;flex:0 0 auto;height:${U(16)};margin:${U(-1)} ${U(-36)} 0;padding:0 ${U(4.5)};border-radius:${U(4.5)};background:rgba(0,0,0,.82);color:#ffd23f;font-family:var(--fd);font-size:${U(11.5)};font-weight:800;line-height:1;white-space:nowrap;position:relative;z-index:3;pointer-events:none;box-sizing:border-box}
#wdl .wd-tbadge svg{width:${U(10)};height:${U(10)};flex:0 0 auto;display:block}
#wdl .home .dock.st{gap:${U(4.5)}!important}
#wdl .home .dock .wb-trigger{transform:scale(.86);transform-origin:right bottom}
#wdl .home .sb .sbi.wd-hop{animation:wdLbHop 7s ease-in-out infinite}
@keyframes wdLbHop{0%,90%,100%{transform:translateY(0)}95%{transform:translateY(-1px)}}
@keyframes wdLbWkHop{0%,88%,100%{transform:translateY(0)}93%{transform:translateY(-2px)}}
@keyframes wdSumIn{from{opacity:0;transform:translateY(${U(16)}) scale(.88)}to{opacity:1;transform:none}}
@keyframes wdSumFade{from{opacity:0}to{opacity:1}}
/* 12/12 사용자 지시: 배틀패스·현상금·기사모집·영웅탭 팝업 열 때 튀는 모션 줄이기 */
/* 영웅탭 팝업(영웅 상세·스킬·패시브, 보스 특성)도 같이 */
#wdl-hov .hr-pan.hr-in,#wdl-app > .hr-ov .hr-pan.hr-in,.mback:not(.out) .modal.wbt-trait-pop,.mback:not(.out) .modal.bpq2,.mback:not(.out) .modal.bounty-poster,.mback:not(.out) .modal.ko-popup{animation:wdSoftIn .26s cubic-bezier(.2,.8,.3,1) both!important}
@keyframes wdSoftIn{from{opacity:0;transform:translateY(calc(10*var(--u))) scale(.96)}to{opacity:1;transform:none}}
#wd-sum-ov{position:absolute;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;animation:wdSumFade .2s ease both}
#wd-sum-ov>.ws-box{position:relative;width:min(${U(350)},94vw);box-sizing:border-box;border:${U(14)} solid transparent;border-image:url(${NAVY}) 24 fill / ${U(14)} stretch;padding:${U(10)} ${U(6)} ${U(6)};animation:wdSumIn .32s cubic-bezier(.3,1.25,.5,1) both}
#wd-sum-ov .ws-x{position:absolute!important;top:${U(-12)}!important;right:${U(-12)}!important;left:auto!important;bottom:auto!important;margin:0!important;transform:scale(.72)!important;transform-origin:top right!important;z-index:2}
#wd-sum-ov .ws-paper{box-sizing:border-box;border:${U(10)} solid transparent;border-image:url(${PAPER}) 50 fill / ${U(10)} stretch;padding:${U(4)} ${U(8)}}
#wd-sum-ov .ws-row{display:flex!important;margin:0!important;align-items:center;gap:${U(10)};width:100%;padding:${U(9)} ${U(6)};background:none;border:0;border-top:${U(1.5)} solid rgba(80,50,20,.22);text-align:left;font-family:var(--fd);color:#3a2412;cursor:pointer}
#wd-sum-ov .ws-row:first-child{border-top:0}
#wd-sum-ov .ws-row .ws-ic{position:relative;display:inline-flex}
#wd-sum-ov .ws-row img{flex:0 0 auto;margin:0!important;width:${U(40)};height:${U(40)};object-fit:contain}
#wd-sum-ov .ws-row .ndot{display:block!important;position:absolute!important;right:-5px!important;top:-5px!important;left:auto!important;bottom:auto!important;transform:none!important;margin:0!important}
#wd-sum-ov .ws-row .ws-tx{display:flex;flex-direction:column;gap:${U(2)}}
#wd-sum-ov .ws-row b{font-size:${U(18)}}
#wd-sum-ov .ws-row small{font-size:${U(13)};opacity:.7}
#wd-sum-ov .ws-row .ws-go{margin-left:auto;font-size:${U(22)};opacity:.45}
`;
  document.head.appendChild(css);

  const $ = s => document.querySelector(s);
  const home = () => $('#wdl .home');
  const S = () => window.WDLobby && window.WDLobby.state;
  const fmt = ms => { const h = Math.floor(ms / 36e5); return h >= 1 ? h + '시간' : Math.max(1, Math.ceil(ms / 6e4)) + '분'; };
  const dotOn = b => { const d = b && b.querySelector('.ndot'); return !!(d && !d.hidden && getComputedStyle(d).display !== 'none'); };
  const mailN = () => { try { return window.WDMail && window.WDMail.count ? window.WDMail.count() | 0 : 0; } catch (e) { return 0; } };

  /* 요약 창 */
  function openSum() {
    const wdl = $('#wdl'), h = home(); if (!wdl || !h) return;
    $('#wd-sum-ov')?.remove();
    const nue = h.querySelector('.sb[data-k="nue"]'), gear = h.querySelector('.sgear'), att = h.querySelector('.sb[data-k="att"]'), invB = h.querySelector('.sb[data-k="inv"]');
    const img = b => b?.querySelector('img')?.src || '';
    const rows = [
      ['gear', img(gear), '설정', '소리, 계정, 언어', false],
      att ? ['att', img(att), '출석', '매일 출석 보상', dotOn(att)] : null,
      nue ? ['nue', img(nue), '신규 유저 페스티벌', '기간 한정 보상', dotOn(nue)] : null,
      ['inv', img(invB), '친구 초대', '초대하고 보상 받기', false],
    ].filter(Boolean);
    const ov = document.createElement('div'); ov.id = 'wd-sum-ov';
    ov.innerHTML = `<div class="ws-box"><button class="ws-x wd-x" type="button" aria-label="닫기"></button><div class="ws-paper">${rows.map(([k, src, name, sub, dot]) => `<button type="button" class="ws-row" data-sum="${k}"><span class="ws-ic"><img src="${src}" alt="">${dot ? '<i class="ndot"></i>' : ''}</span><span class="ws-tx"><b>${name}</b><small>${sub}</small></span><span class="ws-go">›</span></button>`).join('')}</div></div>`;
    wdl.appendChild(ov);
    const close = () => ov.remove();
    ov.onclick = e => { if (e.target === ov) close(); };
    ov.querySelector('.ws-x').onclick = e => { e.stopPropagation(); close(); };
    ov.querySelectorAll('[data-sum]').forEach(b => b.onclick = e => {
      e.stopPropagation(); const k = b.dataset.sum; close();
      setTimeout(() => {
        if (k === 'att') att?.click();
        else if (k === 'inv') { if (window.WDInv) window.WDInv.open(); else invB?.click(); }
        else if (k === 'gear') gear?.click();
        else if (k === 'nue') nue?.click();
      }, 80);
    });
  }

  /* 타이머 뱃지 */
  const KST = 9 * 36e5, DAY = 864e5;
  function weekendText(now) {
    const k = new Date(now + KST), dow = k.getUTCDay(), mid = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST;
    if (dow === 5 || dow === 6 || dow === 0) return [true, fmt(mid + (dow === 5 ? 3 : dow === 6 ? 2 : 1) * DAY - now)];
    const ms = mid + (5 - dow) * DAY - now, h = Math.floor(ms / 36e5);
    return [false, h >= 24 ? Math.floor(h / 24) + '일 후 시작' : fmt(ms) + ' 후 시작'];
  }
  function bountyText(now) {
    const B = window.WDBounty; if (!B) return null;
    const st = B.state && B.state(); if (st && (st.done || st.claimed)) return [false, '완료'];
    return B.nextReset ? [true, fmt(Math.max(0, B.nextReset(now) - now))] : null;
  }
  function knightText(now) {
    const m = S() && S().knightMembership, O = window.WDKnightOath;
    if (!m) return O && O.season ? [true, fmt(Math.max(0, O.season().end - now))] : null;
    if (now < m.end) return [false, '지원완료'];
    let w = null; try { w = window.WDKnightReq && window.WDKnightReq._win(); } catch (e) {}
    if (w) return (w.r.got || (w.r.n | 0) >= w.ms.goal) ? [false, '임무완료'] : [true, fmt(w.left)];
    return [false, '한가함'];
  }
  function badge(host, val) {
    if (!host) return;
    let b = host.querySelector(':scope > .wd-tbadge');
    if (!val) { b?.remove(); return; }
    if (!b) { b = document.createElement('b'); b.className = 'wd-tbadge'; host.appendChild(b); }
    const html = (val[0] ? CLOCK : '') + '<span>' + val[1] + '</span>';
    if (b.innerHTML !== html) b.innerHTML = html;
  }
  function tick() {
    const h = home(); if (!h) return; const now = Date.now();
    badge(h.querySelector('.sumtab.r .sb[data-k="bounty"]'), bountyText(now));
    badge(h.querySelector('.sumtab.r .sb[data-k="knight"]'), knightText(now));
    const wk = h.querySelector('.sumtab.r .wd-weekend-trigger'); if (wk) badge(wk, weekendText(now));
    const sum = h.querySelector('#wd-sum-btn .ndot'); if (sum) sum.hidden = !(dotOn(h.querySelector('.sb[data-k="att"]')) || dotOn(h.querySelector('.sb[data-k="nue"]')));
    h.querySelectorAll('.fside .sb, .sumtab.r .sb').forEach(b => { const s = b.querySelector('.sbi'); if (s) s.classList.toggle('wd-hop', b.offsetParent !== null && dotOn(b)); });
  }

  /* 로비가 그려질 때마다 붙이기 */
  function apply() {
    const h = home(); if (!h) return;
    const L = h.querySelector('.fside.l');
    if (L && !L.querySelector('#wd-sum-btn')) {
      const b = document.createElement('button'); b.className = 'sb'; b.id = 'wd-sum-btn'; b.type = 'button'; b.setAttribute('data-press', ''); b.setAttribute('aria-label', '요약');
      b.innerHTML = '<span class="sbi"><img src="lobby-ui/assets/side-summary.png?v=3" alt=""><i class="ndot" hidden></i></span>';
      b.addEventListener('click', e => { e.stopPropagation(); openSum(); });
      L.prepend(b);
    }
    const R = h.querySelector('.sumtab.r'), wk = h.querySelector('.wd-weekend-trigger');
    if (R && wk && wk.parentElement !== R) R.appendChild(wk);
    tick();
  }
  let raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); }); };
  function start() {
    const root = $('#wdl') || document.body;
    new MutationObserver(ms => { for (const m of ms) if (m.addedNodes.length && !(m.target.closest && m.target.closest('.wd-tbadge, #wd-sum-ov'))) { later(); break; } }).observe(root, { childList: true, subtree: true });
    apply(); setInterval(tick, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.WDLobbyV2 = { apply, openSum };
})();
