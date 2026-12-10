/* 12/11 사용자 지시: 월드 보스 죽는 연출.
   기준 = 내가 입장할 때 받은 체력(B.bossHp). 다른 사람 피해(xDmg)는 안 셈 → 들어갈 때 30만이면 내 피해 30만에 죽음.
   죽으면: 딜 더 안 들어감 → 그로기(비틀비틀 + 머리 위 별) → '퍼엉' 한 번 → 1만 G 드랍 → 주우면(최대 3초) 격파로 끝 */
(() => {
  'use strict';
  if (typeof drawField !== 'function') return;
  const GROG = 1.8, PUFF = .8, GOLD = 10000;
  const on = () => typeof G !== 'undefined' && G && G.wb && !G.over && G.wb.boss;
  const cl = v => Math.max(0, Math.min(1, v)), eo = t => 1 - Math.pow(1 - t, 3);

  window.WDWbDeath = {
    pre() { const B = on() ? G.wb : null, m = B && B.boss, D = B && B.wbDeath; if (D && m && !m.dead) m.hp = D.hp; },   /* 죽은 뒤엔 피해 안 들어감 */
    post(X) {
      const B = on() ? G.wb : null; if (!B) return; const m = B.boss;
      if (D0(B) && m && !m.dead) m.hp = B.wbDeath.hp, B.dmg = B.bossHp;
      if (!B.wbDeath && m && !m.dead && B.bossHp > 0 && B.bossHp - B.dmg <= 0) {
        m.hp += B.dmg - B.bossHp; B.dmg = B.bossHp;   /* 넘친 피해는 버림 (내 피해 = 들어올 때 남은 체력까지) */
        B.wbDeath = { at: B.t, hp: m.hp, x: m.x, y: m.y };
        B.strikes = []; B.castT = -999; B.punchT = -999;   /* 공격 멈춤 */
        try { const s = B.maryongBreak; if (s) { s.stunUntil = B.t + 999; s.readyAt = B.t + 999; } } catch (e) {}   /* 그로기 모습 */
        try { SFX.sample('maryongRoarWeak', .55); } catch (e) {}
        for (const k of G.mobs) if (k.wbMob && !k.dead) k.stunT = Math.max(k.stunT || 0, 99);
      }
      const D = B.wbDeath; if (!D) return;
      if (!D.puff && B.t - D.at >= GROG) {
        D.puff = B.t; D.x = m.x; D.y = m.y;
        try { SFX.play('boom'); } catch (e) {}
        m.dead = true;
        for (const k of G.mobs) if (k.wbMob) k.dead = true;   /* 졸몹도 같이 사라짐 */
        G.mobs = G.mobs.filter(k => !k.dead);
        try { X.DROP_PICKUPS.spawn(B, 'gold', GOLD, D.x, D.y, { ...X.dropVisibleBounds(), special: true }); } catch (e) { console.warn(e); }
      }
      if (D.puff && !D.end) {
        const left = (B.dropItems || []).some(f => !f.picked);
        if ((!left && B.t - D.puff >= PUFF + .6) || B.t - D.puff >= 3.5) { D.end = 1; X.wbEnd(true, 'kill'); }
      }
    }
  };
  const D0 = B => B.wbDeath && !B.wbDeath.puff;

  const _df = drawField;
  drawField = function () {
    const r = _df.apply(this, arguments);
    try {
      const B = typeof G !== 'undefined' && G && G.wb, D = B && B.wbDeath; if (!D) return r;
      const m = B.boss;
      if (!D.puff && m) {   /* 그로기: 머리 위 빙글빙글 별 */
        const a = B.t - D.at, cx = m.x, cy = m.y - 150;
        ctx.save(); ctx.globalAlpha = cl(a / .25);
        for (let i = 0; i < 3; i++) { const an = a * 4 + i * 2.094, x = cx + Math.cos(an) * 46, y = cy + Math.sin(an) * 14;
          ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 3; ctx.beginPath();
          for (let k = 0; k < 10; k++) { const rr = k % 2 ? 6 : 14, t = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); }
          ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
        ctx.restore();
      }
      if (D.puff) {   /* 퍼엉: 연기 뭉게 한 번 */
        const u = (B.t - D.puff) / PUFF; if (u < 1) {
          ctx.save(); const R = 60 + 130 * eo(u), al = 1 - u;
          for (let i = 0; i < 9; i++) { const an = i * .698 + .3, d = R * .55, x = D.x + Math.cos(an) * d, y = D.y - 60 + Math.sin(an) * d * .75, rr = R * (.42 + .08 * (i % 3));
            ctx.globalAlpha = al * .85; ctx.fillStyle = i % 2 ? '#5b4a5e' : '#7a6a7c'; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); }
          ctx.globalAlpha = al * cl(1 - u * 1.6); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(D.x, D.y - 60, R * .5, 0, 7); ctx.fill();
          ctx.restore();
        }
      }
    } catch (e) {}
    return r;
  };
})();
