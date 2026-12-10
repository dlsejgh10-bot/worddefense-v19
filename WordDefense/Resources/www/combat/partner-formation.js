/* Local AI hero levels and the requested first-row fear / sword formation. */
(() => {
  'use strict';
  const enabled = () => !!G && !G.wb && !G.om && !G.netGid && !window.WDCoop?.live()&&!window.WDWelcomeAI?.restricted();
  const role = T => ROLES[T.role]?.key;
  const omHard = T => !!(G && G.omHard && T && T.side === 'partner');   /* 12/10 하드 동네주민: 모든 유닛 영웅 24렙, 스킬 10렙 */
  const level = T => omHard(T) ? 24 : !enabled() || T.side !== 'partner' ? null : G.aiProf ? G.aiProf.hero : role(T) === 'debuffer' ? 10 : role(T) === 'warrior' ? 15 : null;   /* 12/10: 일반 울팀 = 판마다 영웅 1~20렙 (G.aiProf) */
  const preferred = (roleIndex, len) => !enabled() ? [] : ROLES[roleIndex]?.key === 'debuffer' ? (gate() ? [[0,0],[0,1]] : [[2,2],[2,3]]) : ROLES[roleIndex]?.key === 'warrior' ? [[2,1]] : ROLES[roleIndex]?.key === 'mage' ? (gate() ? [[1,0],[1,1]] : [[1,2],[1,3]]) : [];   /* 12/10: 메이지(충격포) = 가운데 줄 3·4번째 칸 */   /* 12/10 사용자 지시: 울팀 유령 = 가운데 길목에 붙은 줄(울팀 판 3번째 줄 = r2) 3·4번째 칸, 검사는 같은 줄 2번째 칸. 메이지는 가운데 줄(r1) */
  function targets() {
    if (!enabled()) return [];
    const units = G.towers.filter(T => T.side === 'partner' && !T.fuse && !(T.hideUntil && nowMs() < T.hideUntil));
    const best = key => units.filter(T => role(T) === key).sort((a,b) => b.len-a.len || a.id-b.id);
    const ghosts = best('debuffer').slice(0,2), warrior = best('warrior')[0], mages = best('mage').slice(0,2);   /* 12/10 사용자 지시: 글자 수 상관없이 가장 긴 유령·메이지 2마리씩 자리 잡음 (합성 보호는 4글자 이상만: keep) */
    const G8 = gate(); return ghosts.map((T,i) => G8 ? {T,r:0,c:i?1:0} : {T,r:2,c:i?3:2}).concat(warrior?[{T:warrior,r:2,c:1}]:[]).concat(mages.map((T,i) => G8 ? {T,r:1,c:i?1:0} : {T,r:1,c:i?3:2}));
  }
  function arrange() {
    for (const {T,r,c} of targets()) {
      if (T.walk || T.sleeping || window.WDWelcomeAI?.smith(T) || (T.r === r && T.c === c)) continue;
      const other = G.grid.partner[r][c]; if (other?.walk || other?.fuse) continue;
      moveTower(T,r,c); return true;
    }
    return false;
  }
  const fixed = T => (window.WDWelcomeAI?.smith(T)&&T.sleeping)||targets().some(q => q.T === T && T.r === q.r && T.c === q.c);
  /* 12/10 사용자 지시: 유령·메이지 자리(진형 2칸씩)가 그 직업으로 다 차기 전까지는 그 직업 유닛을 하나도 재료(합성·융합·판매)로 안 씀. 다 차면 자리에 선 2마리만 지키고 나머지는 상관없음 */
  const slotsOf = k => { const gate = false; return k === 'debuffer' ? (gate ? [[0,0],[0,1]] : [[2,2],[2,3]]) : (gate ? [[1,0],[1,1]] : [[1,2],[1,3]]); };
  const seated = k => slotsOf(k).every(([r,c]) => { const x = G.grid.partner[r] && G.grid.partner[r][c]; return x && role(x) === k && !x.walk; });
  const keep = T => window.WDWelcomeAI?.smith(T)||(enabled() && T.side === 'partner' && (role(T) === 'debuffer' || role(T) === 'mage') && !seated(role(T)))||(T.len >= 4 || role(T) === 'debuffer') && targets().some(q => q.T === T);
  function mainEl() { const w = {}; for (const T of G.towers) if (T.side === 'partner' && T.el > 0 && !T.starterCannon) w[T.el] = (w[T.el] || 0) + (T.len || 0); let best = 0, bv = 0; for (const k in w) if (w[k] > bv) { bv = w[k]; best = +k; } return best; }
  const gate = () => false;   /* 12/10 사용자 지시: 땅·얼음이어도 입구(좌상단) 배치 안 함 - 유령은 항상 중간길 옆 3·4열, 메이지는 가운데 줄 3·4열 */
  const blocked = () => false;
  /* 12/10 사용자 지시: 실제 사람처럼 - 울팀도 소환 4번마다 소환 보너스(모든 강화 +1), 웨이브마다 실력(s) 확률로 가장 낮은 강화 +1 (자기 골드로 강화하는 셈) */
  if (typeof partnerPlace === 'function') { const _pp = partnerPlace; partnerPlace = function () { const n0 = G ? G.towers.filter(T => T.side === 'partner').length : 0; const r = _pp.apply(this, arguments);   /* 12/10: 진짜 소환만 셈 (합성·융합 결과는 안 셈) */
    try { if (G && G.pUpg && !G.over && G.towers.filter(T => T.side === 'partner').length >= n0) { G.pSummons = (G.pSummons | 0) + 1; if (G.pSummons % 4 === 0) for   /* 12/10: 카드로만 소환하니 사람과 같이 4번마다 */ (let i = 0; i < G.pUpg.length; i++) if (G.pUpg[i] < CFG.UPG_MAX) G.pUpg[i]++; } } catch (e) {} return r; }; }
  if (typeof update === 'function') { const _u2 = update; let lastW = -1; update = function () { const r = _u2.apply(this, arguments); try {
    if (G && G.pUpg && G.aiProf && !G.over && G.wave !== lastW) { lastW = G.wave; for (let k = 0; k < 1; k++) if (Math.random() < .25 * G.aiProf.s) {   /* 12/10: 골드 강화는 비싸서 드묾 */ let gi = 0; for (let i = 1; i < G.pUpg.length; i++) if (G.pUpg[i] < G.pUpg[gi]) gi = i; if (G.pUpg[gi] < CFG.UPG_MAX) G.pUpg[gi]++; } }
  } catch (e) {} return r; }; }
  /* 12/10 사용자 지시: 카드로 만드는 단어 길이 - 초보는 거의 2글자(4글자 3%, 5·6글자 없음), 고수일수록 긴 단어 */
  const cardLen = (left, sk) => { const W = [[2, 75 - 50 * sk], [3, 22 + 13 * sk], [4, 3 + 22 * sk], [5, 9 * sk], [6, 5 * sk]].filter(p => p[1] > 0).filter(p => p[0] <= left && (left - p[0] === 0 || left - p[0] >= 2)); return W.length ? weighted(W) : 0; };
  /* 12/10 사용자 지시: 소환은 카드로 정해져 있음 → 울팀(aiProf)도 사람처럼 카드 받을 때(3웨이브마다)만, 받은 카드 글자 수(6장, 31웨부터 줄어듦) 안에서 단어를 만들어 소환. 웨이브마다 넣던 봇 소환은 뺌 (합성 예약은 그대로) */
  if (typeof update === 'function') { const _u4 = update; let lw4 = -1, lg4 = null; update = function (dt) { const r = _u4.apply(this, arguments); try {
    if (G !== lg4) { lg4 = G; lw4 = -1; G.pCard = []; }
    if (G && !G.over && G.aiProf && enabled() && !G.omHard && !G.wb) {
      if (G.wave !== lw4) { lw4 = G.wave; G.partnerQ = (G.partnerQ || []).filter(q => q.merge);
        if ((G.wave - 1) % CFG.DEAL_EVERY === 0) { let left = typeof cardCapacity === 'function' ? cardCapacity(G.wave) : 6, t = 0; G.pCard = [];
          while (left >= 2) { const L = cardLen(left, G.aiProf.s); if (!L) break; left -= L; t += 2 + Math.random() * 4; G.pCard.push({ t, len: L }); } } }
      if (G.pCard && G.pCard.length && typeof dt === 'number') for (const q of G.pCard) q.t -= dt;
      while (G.pCard && G.pCard.length && G.pCard[0].t <= 0) { const q = G.pCard.shift(), keep = CFG.PARTNER_LEN; CFG.PARTNER_LEN = [[q.len, 1]]; try { partnerPlace(); } finally { CFG.PARTNER_LEN = keep; } }
    } } catch (e) {} return r; }; }
  /* 12/10 사용자 지시: 칸이 거의 차면(빈칸 3개 이하) 알아서 합성·융합해서 덱 정제 (2.5초마다 1번, 진행 중인 융합이 없을 때만. 진형 유닛은 keep 으로 빠짐) */
  if (typeof update === 'function') { const _u = update; let nextT = 0; update = function () { const r = _u.apply(this, arguments); try {
    if (G && !G.over && enabled() && !G.noPartnerAI && !window.WDWelcomeAI?.restricted() && G.t >= nextT) { nextT = G.t + 2.5;
      let empty = 0; for (const row of G.grid.partner) for (const x of row) if (!x) empty++;
      if (empty <= 3 && !(G.fuses || []).some(F => F.side === 'partner') && typeof partnerTryMerge === 'function') { if (!partnerTryMerge() && typeof partnerTryFuse === 'function') partnerTryFuse(); } }
  } catch (e) {} return r; }; }
  window.WDPartnerAI = {enabled,preferred,arrange,fixed,keep,level,mainEl,blocked, cardLen, avoid: x => { const e = typeof x === 'string' ? DICT[x] && DICT[x][1] : x && x.el; return enabled() && (e === 3 || e === 6) ? [[0,0],[0,1],[1,0],[1,1]] : []; },   /* 12/10 사용자 지시: 얼음(3)·땅(6) 유닛은 입구 쪽 좌상단 4칸 금지 - 입구에서 기절시키면 중간 길목 유인이 안 됨 */
    passive:T => {if(omHard(T))return 10;if(G.aiProf&&enabled()&&T.side==='partner')return role(T)==='debuffer'||role(T)==='mage'?Math.max(8,G.aiProf.skill):G.aiProf.skill;   /* 12/10: 충격포(메이지 패시브)도 8렙 이상 */   /* 12/10 사용자 지시: 울팀 유령 패시브(공포) 8렙 이상 */const L=level(T);return L==null?null:Math.min(10,Math.floor(L/3));},
    // Hero level does not grant separately learned active-skill levels.
    active:T => omHard(T) ? 10 : G.aiProf&&enabled()&&T.side==='partner' ? G.aiProf.skill : null,   /* 12/10: 일반 울팀 스킬 0~5렙 */
    bonus:T => {const L=level(T);return L==null?null:window.WDHero?.stat(L,role(T));},
    debug:() => targets().map(({T,r,c})=>({word:T.word,role:role(T),row:r+1,column:c+1,heroLevel:level(T),passive:Math.floor(level(T)/3)}))};
})();
