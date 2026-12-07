/* Local AI hero levels and the requested first-row fear / sword formation. */
(() => {
  'use strict';
  const enabled = () => !!G && !G.wb && !G.om && !G.netGid && !window.WDCoop?.live()&&!window.WDWelcomeAI?.restricted();
  const role = T => ROLES[T.role]?.key;
  const level = T => !enabled() || T.side !== 'partner' ? null : role(T) === 'debuffer' ? 10 : role(T) === 'warrior' ? 15 : null;
  const preferred = (roleIndex, len) => !enabled() ? [] : ROLES[roleIndex]?.key === 'debuffer' && len >= 4 ? [[0,1],[0,3]] : ROLES[roleIndex]?.key === 'warrior' ? [[0,2]] : [];
  function targets() {
    if (!enabled()) return [];
    const units = G.towers.filter(T => T.side === 'partner' && !T.fuse && !(T.hideUntil && nowMs() < T.hideUntil));
    const best = key => units.filter(T => role(T) === key).sort((a,b) => b.len-a.len || a.id-b.id);
    const ghosts = best('debuffer').filter(T => T.len >= 4).slice(0,2), warrior = best('warrior')[0];
    return ghosts.map((T,i) => ({T,r:0,c:i?3:1})).concat(warrior?[{T:warrior,r:0,c:2}]:[]);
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
  const keep = T => window.WDWelcomeAI?.smith(T)||T.len >= 4 && targets().some(q => q.T === T);
  window.WDPartnerAI = {enabled,preferred,arrange,fixed,keep,level,
    passive:T => {const L=level(T);return L==null?null:Math.min(10,Math.floor(L/3));},
    // Hero level does not grant separately learned active-skill levels.
    active:() => null,
    bonus:T => {const L=level(T);return L==null?null:window.WDHero?.stat(L,role(T));},
    debug:() => targets().map(({T,r,c})=>({word:T.word,role:role(T),row:r+1,column:c+1,heroLevel:level(T),passive:Math.floor(level(T)/3)}))};
})();
