/* Each new slot: 2% summon card; conditional on a card, 1% hero (6 letters). */
(() => {
  'use strict';
  const CHANCE = .02;   /* 12/09: 1% → 2% */
  const KINDS = Object.freeze(['sum2', 'sum3', 'sum4', 'sum5', 'sum6']);
  const art = new Map(KINDS.map(k => { const im = new Image(); im.src = 'combat/summon-tile-assets/' + (k === 'sum6' ? 'hero' : k) + '.png'; return [k, im]; }));
  const roll = (random = Math.random) => {
    const chance = random();
    if (chance >= CHANCE) return null;
    const kind = random();
    return kind < .01 ? 'sum6' : kind < .41 ? 'sum2' : kind < .71 ? 'sum3' : kind < .91 ? 'sum4' : 'sum5';   /* 12/09: 등급 비율 차등 = 2글자 40 · 3글자 30 · 4글자 20 · 5글자 9 · 6글자 1% */
  };
  const deal = dealTiles;
  dealTiles = function () {
    const value = deal.apply(this, arguments);
    for (const tile of G.tiles) {
      if (tile.state !== 'deal') continue;
      const k = roll(rand); if (!k) continue;
      tile.summonTicket = k; tile.ch = ''; tile.wild = false;
    }
    return value;
  };
  const rerollBefore = reroll;
  reroll = function () {
    const game = G, count = G.rerollN, value = rerollBefore.apply(this, arguments);
    if (G !== game || G.rerollN === count) return value;
    for (const tile of G.tiles) {
      if (tile.state !== 'deal' || tile.summonTicket) continue;
      const k = roll(rand); if (!k) continue;
      tile.summonTicket = k; tile.ch = ''; tile.wild = false;
    }
    return value;
  };
  const draw = drawTile;
  drawTile = function (t) {
    if (!t.summonTicket || t.flip < .5 || t.state === 'deal') return draw(t);
    const im = art.get(t.summonTicket), w = t.w, h = t.h;
    let sx = 1 + t.q, sy = 1 - t.q;
    const stretch = Math.min(.22, Math.hypot(t.vx, t.vy) / 5000);
    if (Math.abs(t.vx) > Math.abs(t.vy)) { sx += stretch; sy -= stretch * .7; }
    else { sy += stretch; sx -= stretch * .7; }
    const scale = t.state === 'vanish' || t.state === 'fade' ? 1 - t.t * .8 : 1;
    ctx.save(); ctx.globalAlpha = clamp(t.a, 0, 1); ctx.translate(t.x, t.y); ctx.rotate(t.rot);
    const pressed = press?.game === G && press.tile === t;
    ctx.scale(sx * Math.max(.04, Math.abs(Math.cos(t.flip * Math.PI))) * scale * (pressed ? .92 : 1), sy * scale * (pressed ? .90 : 1));
    if (im?.complete && im.naturalWidth) ctx.drawImage(im, -w / 2, -h / 2, w, h);
    else panel(-w / 2, -h / 2, w, h, {r:13,fill:ITEM_DEF[t.summonTicket].col,stroke:COL.ink});
    ctx.restore();
  };
  let press = null;
  const hit = p => { for (let i = G.tiles.length - 1; i >= 0; i--) { const t = G.tiles[i]; if (t.summonTicket && !t.summonClaimed && t.state === 'hand' && t.flip >= 1 && Math.abs(p.x - t.x) <= t.w / 2 && Math.abs(p.y - t.y) <= t.h / 2) return t; } return null; };
  addEventListener('pointerdown', e => {
    if (e.target !== cv || !G || G.over || window.WDLobby?.open || gameFrozen() || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = toLocal(e), tile = hit(p); if (!tile) return;
    e.preventDefault(); e.stopImmediatePropagation(); SFX.unlock(); SFX.play('click');
    press = {game:G,tile,id:e.pointerId,x:p.x,y:p.y};
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  }, {capture:true,passive:false});
  function finish(e, cancelled) {
    if (!press || e.pointerId !== press.id) return;
    const old = press; press = null; e.preventDefault(); e.stopImmediatePropagation();
    old.tile.vq = -4;
    try { cv.releasePointerCapture(e.pointerId); } catch (_) {}
    if (cancelled || G !== old.game || G.over || gameFrozen()) return;
    const p = toLocal(e), tile = old.tile;
    if (hit(p) !== tile || Math.hypot(p.x - old.x, p.y - old.y) > 14 || tile.summonClaimed) return;
    // Keep the card in its own letter slot until a confirmed summon succeeds.
    // Delay opening so this gesture's compatibility click cannot dismiss the dialog.
    setTimeout(() => { if (G === old.game && !G.over) WDSummonSelector.open(tile.summonTicket, tile); }, 70);
  }
  addEventListener('pointerup', e => finish(e, false), {capture:true,passive:false});
  addEventListener('pointercancel', e => finish(e, true), {capture:true,passive:false});
  addEventListener('blur', () => { press = null; });
  window.WDSummonTiles = Object.freeze({chance:CHANCE,kinds:KINDS,roll});
})();
