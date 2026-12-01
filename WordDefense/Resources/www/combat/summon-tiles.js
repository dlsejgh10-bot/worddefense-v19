/* Each new letter slot: 2-5 letter tickets total 1% (0.25% each),
   plus a separate 1% for a six-letter hero ticket. Total replacement chance: 2%. */
(() => {
  'use strict';
  const STANDARD_CHANCE = .01, HERO_CHANCE = .01, CHANCE = STANDARD_CHANCE + HERO_CHANCE;
  const STANDARD_KINDS = Object.freeze(['sum2', 'sum3', 'sum4', 'sum5']), KINDS = Object.freeze([...STANDARD_KINDS, 'sum6']);
  const art = new Map(KINDS.map(k => { const im = new Image(); im.src = 'combat/summon-tile-assets/' + (k === 'sum6' ? 'hero' : k) + '.png'; return [k, im]; }));
  const roll = (random = Math.random) => {
    const chance = random();
    if (chance < STANDARD_CHANCE) return STANDARD_KINDS[Math.min(3, Math.floor(random() * 4))];
    return chance < CHANCE ? 'sum6' : null;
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
    ctx.scale(sx * Math.max(.04, Math.abs(Math.cos(t.flip * Math.PI))) * scale, sy * scale);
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
  window.WDSummonTiles = Object.freeze({chance:CHANCE,standardChance:STANDARD_CHANCE,heroChance:HERO_CHANCE,kinds:KINDS,roll});
})();
