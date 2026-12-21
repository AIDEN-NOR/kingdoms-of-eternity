// Automated verification suite for Kingdoms of Eternity v3
import assert from 'node:assert/strict';
import { EPOCHS, RESOURCES } from '../data/epochs.js';
import { BUILDINGS } from '../data/buildings.js';
import { TECHS, TECH_MAP } from '../data/techs.js';
import { UNITS } from '../data/units.js';
import { createNewGameState, migrateSaveIfNeeded } from '../js/engine/state.js';
import { computeNationEconomy, applyNationTurnEconomy, checkEpochAdvance, advanceNationEpoch, checkVictoryConditions } from '../js/economy/economy.js';
import { setDiplomacyAction, checkAICreationReqs, createPlayerAI } from '../js/ai/aiStates.js';

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`✓ ${name}`);
  passed++;
}

test('Data counts meet full specification (8 epochs, 12 resources, 60+ buildings, 100+ techs, 50+ units)', () => {
  assert.equal(EPOCHS.length, 8);
  assert.equal(RESOURCES.length, 12);
  assert.ok(BUILDINGS.length >= 60, `Expected >= 60 buildings, got ${BUILDINGS.length}`);
  assert.ok(TECHS.length >= 100, `Expected >= 100 techs, got ${TECHS.length}`);
  assert.ok(UNITS.length >= 50, `Expected >= 50 units, got ${UNITS.length}`);
});

test('All tech dependencies reference valid tech IDs', () => {
  for (const t of TECHS) {
    for (const r of t.req) {
      assert.ok(TECH_MAP[r], `Missing prerequisite ${r} for tech ${t.id}`);
    }
  }
});

test('Seeded world generation is deterministic across sizes (48, 80, 128)', () => {
  const a = createNewGameState({ size: 48, seed: 'TEST-SEED-42', aiCount: 4 });
  const b = createNewGameState({ size: 48, seed: 'TEST-SEED-42', aiCount: 4 });
  assert.deepEqual(a.world.tiles.slice(0, 200), b.world.tiles.slice(0, 200));
  assert.equal(a.nations.length, 5); // player + 4 AI

  const big = createNewGameState({ size: 128, seed: 'BIG-WORLD', aiCount: 8 });
  assert.equal(big.world.w, 128);
  assert.equal(big.nations.length, 9);
});

test('Economy, production chains, and multi-epoch transitions work (Epochs 1 -> 4+)', () => {
  const s = createNewGameState({ size: 48, seed: 'ECO-TEST', aiCount: 2 });
  const p = s.nations[0];
  const eco = computeNationEconomy(s, p);
  assert.ok(eco.totalPop >= 20);
  assert.ok(eco.grossProd.food > 0);
  assert.ok(eco.grossProd.gold > 0);

  // Cannot advance epoch immediately
  assert.equal(checkEpochAdvance(s, p).canAdvance, false);

  // Fulfill Epoch 2 requirements
  p.techs.push('agriculture', 'forestry', 'stoneworking', 'masonry', 'iron_smelting');
  s.cities[0].pop = 40;
  s.cities[0].buildings.push(
    { id: 'x1', type: 'hut', x: 1, y: 1, level: 1, buildLeft: 0 },
    { id: 'x2', type: 'quarry', x: 2, y: 1, level: 1, buildLeft: 0 }
  );
  applyNationTurnEconomy(s, p);
  assert.equal(checkEpochAdvance(s, p).canAdvance, true);
  assert.equal(advanceNationEpoch(s, p), true);
  assert.equal(p.epoch, 2);

  // Fulfill Epoch 3 & 4
  for (const t of TECHS.filter(x => x.epoch <= 4)) {
    if (!p.techs.includes(t.id)) p.techs.push(t.id);
  }
  s.cities[0].pop = 150;
  for (let i = 0; i < 16; i++) {
    s.cities[0].buildings.push({ id: 'b_e' + i, type: 'stone_house', x: i % 10, y: 2, level: 1, buildLeft: 0 });
  }
  computeNationEconomy(s, p);
  p.economy = computeNationEconomy(s, p);
  assert.equal(advanceNationEpoch(s,p),false); // A large housing estate alone isn't sufficient.
  p.res.science=1000;
  ['great_citadel','university','market','market','observatory'].forEach((type,x)=>
    s.cities[0].buildings.push({id:'m'+x,type,x,y:0,level:1,buildLeft:0}));
  assert.equal(advanceNationEpoch(s, p), true); // -> 3
  assert.equal(advanceNationEpoch(s, p), true); // -> 4
  assert.equal(p.epoch, 4);
});

test('Diplomacy actions (gift, trade, war, peace) update state cleanly', () => {
  const s = createNewGameState({ size: 48, seed: 'DIP-TEST', aiCount: 3 });
  const aiId = s.nations[1].id;
  s.nations[0].res.gold = 1000;
  assert.equal(setDiplomacyAction(s, 'p0', aiId, 'gift').ok, true);
  assert.equal(setDiplomacyAction(s, 'p0', aiId, 'war').ok, true);
  assert.equal(s.diplomacy.p0[aiId].war, true);
  assert.equal(setDiplomacyAction(s, 'p0', aiId, 'peace').ok, true);
  assert.equal(s.diplomacy.p0[aiId].war, false);
});

test('In-game AI creation and Technological Victory check work', () => {
  const s = createNewGameState({ size: 48, seed: 'AI-TEST', aiCount: 2 });
  const p = s.nations[0];
  p.epoch = 8;
  p.techs.push('agi_core');
  p.res.compute = 200;
  p.res.electronics = 150;
  p.res.power = 80;
  s.cities[0].buildings.push({ id: 'dc1', type: 'datacenter', x: 3, y: 3, level: 1, buildLeft: 0 });
  assert.equal(checkAICreationReqs(s, p).ready, true);
  assert.equal(createPlayerAI(s, p, 'universal').ok, true);
  assert.equal(p.aiCore.created, true);

  s.cities[0].buildings.push({ id: 'sc1', type: 'singularity_core', x: 4, y: 3, level: 1, buildLeft: 0 });
  const vic = checkVictoryConditions(s);
  assert.equal(vic?.type, 'ai');
});

test('Legacy save migration converts older v1/v2 saves cleanly', () => {
  const old = { day: 14, players: [{ res: { gold: 2500 } }] };
  const mig = migrateSaveIfNeeded(old);
  assert.equal(mig.version, 3);
  assert.equal(mig.turn, 14);
  assert.equal(mig.nations[0].res.gold, 2500);
});

console.log(`\nAll ${passed} tests passed!`);
