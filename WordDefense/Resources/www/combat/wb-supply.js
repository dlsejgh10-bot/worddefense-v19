/* 12/09 월보 보급품: 로비 월드 보스 화면 오른쪽 위에서 보석 200씩 사 두면 다음 월보 1판에 적용.
   프로틴 = 마룡 그로기(기절) 동안 내 유닛 공격 속도 2배
   영웅서 = 시작하자마자 받는 소환 버튼 하나가 5글자
   신화서 = 5분에 받는 소환 버튼 하나가 6글자 */
(() => {
  'use strict';
  if (typeof dealTiles !== 'function' || typeof update !== 'function') return;
  const sup = () => (G && G.wb && G.wb.supply) || null;
  /* 판 시작: 사 둔 룬을 이 판에 옮기고 로비 쪽은 비움 (1판에 1번) */
  function take() {
    if (!G || !G.wb || G.wb.supply) return;
    let S = null; try { S = window.WDLobby && window.WDLobby.state; } catch (e) {}
    const own = (S && S.wbSupply) || {};
    G.wb.supply = { rage: !!own.rage, hero: !!own.hero, myth: !!own.myth };
    if (own.rage || own.hero || own.myth) { S.wbSupply = {}; try { window.WDLobby._att.save(true); } catch (e) {} }
  }
  const tip = (s, col) => { try { toast(s, col); } catch (e) {} };
  /* 신화서: 5분 이후 첫 지급 때 하나를 6글자로 */
  const dl = dealTiles;
  dealTiles = function () {
    const r = dl.apply(this, arguments);
    try { const P = sup(); if (P && P.myth && !P.mythUsed && G.wb.t >= 295) {
      const t = G.tiles.find(x => x.wbHero && x.state === 'deal' && x.summonTicket); if (t) { t.summonTicket = 'sum6'; t.supCombat = 1; P.mythUsed = 1; tip('신화서 · 6글자 소환!', '#8a4fc0'); } } } catch (e) {}
    return r;
  };
  const up = update;
  update = function () {
    const r = up.apply(this, arguments);
    try { if (G && G.wb && !G.over) { take(); const P = sup();
      /* 영웅서: 처음 받는 소환 버튼 하나를 5글자로 */
      if (P && P.hero && !P.heroUsed) { const t = G.tiles.find(x => x.wbHero && (x.state === 'deal' || x.state === 'hand') && x.summonTicket && !x.summonClaimed); if (t) { t.summonTicket = 'sum5'; t.supCombat = 1; P.heroUsed = 1; tip('영웅서 · 5글자 소환!', '#c98a1c'); } }
    } } catch (e) {}
    return r;
  };
  /* 프로틴: 그로기 동안 공격 속도 2배 (공속은 매 프레임 다시 계산되므로 그 뒤에 곱함) */
  const wrapRage = () => { if (typeof updateSupport !== 'function') return; const us = updateSupport; updateSupport = function () {
    const r = us.apply(this, arguments);
    try { const P = sup(); if (P && P.rage && window.WDMaryongBreak?.stunned()) { for (const T of G.towers) if (T.side === 'me') T.aspd *= 2; P.rageOn = 1; } } catch (e) {}
    return r; }; };
  if (document.readyState === 'complete') setTimeout(wrapRage, 0); else addEventListener('load', () => setTimeout(wrapRage, 0));
  window.WDWbSupply = { sup };
})();
