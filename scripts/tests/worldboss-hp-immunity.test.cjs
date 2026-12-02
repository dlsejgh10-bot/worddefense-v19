const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../../WordDefense/Resources/www/index.html'), 'utf8');
const source = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));

function dusk(wbBoss, impactHp = 200, triggeringTargetDead = false) {
  const tasks = [], hits = [];
  const m = {hp: 10000, maxHp: 900000, x: 100, y: 100, dead: false, wbBoss};
  const T = {role: 0, len: 4, dmgMult: 2, el: 0, x: 0};
  const context = {
    window: {WDSkillVFX: {duskSingle() {}}},
    G: {t: 0, skillBurstsV4: []}, V: {warrior: {duskHp: () => .15, duskN: () => 4, duskSpeed: .8}},
    alive: () => true, warriorDuskAngle: () => 0,
    warriorDuskCut: () => ({x: 100, y: 100, angle: 0, len: 236, width: 50}),
    Q: (_, run) => tasks.push(run), lineMobs: () => [m],
    ROLES: [{dmg: 10}], TIER_MULT: {4: 2}, EL: {PHYS_DMG: 1.5},
    damageFixed(target, amount) { hits.push(amount); target.hp -= amount; }
  };
  vm.runInNewContext(source('  function warriorFive(', '  window.WDWarriorFive='), context);
  context.warriorFive(T, triggeringTargetDead ? {...m, dead: true} : m, 10);
  tasks.slice(0, -1).forEach(run => run());
  m.hp = impactHp;
  tasks.at(-1)();
  return {hits, hp: m.hp};
}

test('Gaulbi finishing cut reads current HP at impact, never maximum HP', () => {
  assert.deepEqual(dusk(false, 1000), {hits: [60, 60, 60, 150], hp: 850});
});

test('Gaulbi still slashes nearby living enemies when its triggering basic hit kills the target', () => {
  assert.deepEqual(dusk(false, 1000, true), {hits: [60, 60, 60, 150], hp: 850});
});

test('Gaulbi finishing cut deals at least one basic attack at low current HP', () => {
  assert.deepEqual(dusk(false), {hits: [60, 60, 60, 60], hp: 140});
});

test('world boss ignores HP damage but receives the basic attack floor on the final cut', () => {
  assert.deepEqual(dusk(true, 1e8), {hits: [60, 60, 60, 60], hp: 1e8 - 60});
});

test('generic HP-based damage excludes only the world boss', () => {
  const context = {EL: {PCT_TIER: {4: .5}, BOSS_PCT_MULT: .25}};
  vm.runInNewContext(source('function pctOf(', '// main hit pipeline'), context);
  assert.equal(context.pctOf({len: 4}, {maxHp: 10000}, .1), 500);
  assert.equal(context.pctOf({len: 4}, {maxHp: 10000, boss: true}, .1), 125);
  assert.equal(context.pctOf({len: 4}, {maxHp: 10000, boss: true, wbBoss: true}, .1), 0);
});

test('relic chain explosion cannot apply source-HP damage to a world boss', () => {
  const boss = {wbBoss: true}, normal = {}, victim = {maxHp: 1e8, x: 0, y: 0, wave: 1};
  const hits = [];
  const context = {
    window: {}, G: {kills: 0, fx: [], wave: 1, _bm: 0}, iqKill() {},
    RLG: key => key === 'chainBoom' ? 1 : 0,
    rand: () => .5, mobsIn: () => [victim, boss, normal],
    addFx() {}, SFX: {play() {}}, damage: (m, amount) => hits.push({m, amount}),
    DMG_COL: {1: '#fff'}, CFG: {GOLD_PER_MOB: 1, GOLD_MOB_STEP: 1, STONE_CHANCE: 0}, addGold() {}
  };
  vm.runInNewContext(source('function killMob(', 'function ccJolt('), context);
  context.killMob(victim);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].m, normal);
  assert.equal(hits[0].amount, 25000000);
});
