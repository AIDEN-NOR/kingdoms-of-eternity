// Comprehensive automated verification suite for Strategic Warfare System (feature/warfare)
import assert from 'node:assert/strict';
import { UNITS, UNIT_MAP, WARFARE_ERA_TIERS } from '../data/units.js';
import { createNewGameState, migrateSaveIfNeeded, WTILE } from '../js/engine/state.js';
import { setDiplomacyAction } from '../js/ai/aiStates.js';
import {
  ensureWarfareState,
  processWarfareTurn
} from '../js/warfare/warfareManager.js';
import {
  captureTile,
  computeBorderSegments,
  getNationTerritoryCount,
  buildBorderFortress,
  upgradeBorderFortress,
  getFortressDefenseBonus,
  captureCity,
  reconstructCityTurn
} from '../js/warfare/territories.js';
import {
  startSiege,
  fireArtilleryBarrage,
  advanceSiegeTurn,
  computeArmySiegePower
} from '../js/warfare/siege.js';
import {
  ensureArmyGeneral,
  awardGeneralXP,
  unlockGeneralSkill,
  equipGeneralItem,
  getGeneralModifiers
} from '../js/warfare/generals.js';
import {
  updateArmyLogisticsTurn,
  applyBattleFatigue,
  launchReconMission,
  updateWarfareFog
} from '../js/warfare/logistics.js';
import {
  embarkArmy,
  executeAmphibiousLanding,
  resolveNavalBattle,
  isWaterTile,
  isCoastalTile
} from '../js/warfare/naval.js';
import {
  chooseMilitaryStance,
  isEncircled,
  executeMilitaryAITurn,
  AI_STANCES
} from '../js/warfare/militaryAI.js';
import {
  getArmyEraTier,
  getEraEvolutionChain,
  upgradeArmyStacks
} from '../js/warfare/eraProgression.js';

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`✓ ${name}`);
  passed++;
}

test('1 & 2. Territory capture, dynamic borders, and border fortresses', () => {
  const s = createNewGameState({ size: 48, seed: 'WF-TERR-1', aiCount: 2 });
  ensureWarfareState(s);
  const startTiles = getNationTerritoryCount(s, 'p0');
  assert.ok(startTiles > 20, 'Player starts with claimed territory around capital');

  const segs = computeBorderSegments(s);
  assert.ok(segs.length > 0, 'Border segments computed');

  // Find a valid non-sea, non-mountain tile for a border fortress
  let fx = -1, fy = -1;
  for (let y = 5; y < 40 && fx < 0; y++) {
    for (let x = 5; x < 40; x++) {
      const t = s.world.tiles[y * s.world.w + x];
      if (t === WTILE.GRASS) { fx = x; fy = y; break; }
    }
  }
  const built = buildBorderFortress(s, 'p0', fx, fy, { free: true });
  assert.equal(built.ok, true);
  assert.ok(getFortressDefenseBonus(s, fx, fy, 'p0') >= 0.25);

  const up = upgradeBorderFortress(s, built.fortress.id, { free: true });
  assert.equal(up.ok, true);
  assert.equal(up.fortress.level, 2);
  assert.ok(captureTile(s, fx, fy, 'p0'));
});

test('3, 4 & 12. City sieges, siege engines, wall/gate breach, capture & reconstruction', () => {
  const s = createNewGameState({ size: 48, seed: 'WF-SIEGE-1', aiCount: 2 });
  const enemyCity = s.cities.find(c => c.ownerId !== 'p0');
  const pArmy = s.armies[0];
  pArmy.x = enemyCity.wx + 1;
  pArmy.y = enemyCity.wy;
  pArmy.stacks.push({ unitId: 'catapult', count: 4 }, { unitId: 'battering_ram', count: 3 }, { unitId: 'howitzer', count: 2 });

  const sp = computeArmySiegePower(pArmy);
  assert.ok(sp.wallPower > 80 && sp.gatePower > 80);

  const siege = startSiege(s, pArmy, enemyCity);
  const bar = fireArtilleryBarrage(s, siege, 'walls');
  assert.equal(bar.ok, true);
  assert.ok(bar.wallDmg > 0 && bar.gateDmg > 0);

  // Advance siege until city is captured
  let outcome = null;
  for (let i = 0; i < 8 && siege.active; i++) outcome = advanceSiegeTurn(s, siege);
  assert.equal(outcome?.status, 'captured');
  assert.equal(enemyCity.ownerId, 'p0');
  assert.ok(enemyCity.integrity < 100);

  // Reconstruct city over turns
  const beforeInt = enemyCity.integrity;
  reconstructCityTurn(s, enemyCity);
  assert.ok(enemyCity.integrity > beforeInt);
});

test('5. Generals XP, leveling, skills & equipment modifiers', () => {
  const s = createNewGameState({ size: 48, seed: 'WF-GEN-1', aiCount: 2 });
  const gen = ensureArmyGeneral(s.armies[0]);
  const lvlRes = awardGeneralXP(gen, 350);
  assert.equal(lvlRes.leveledUp, true);
  assert.ok(gen.level >= 2 && gen.skillPoints >= 2);

  assert.equal(unlockGeneralSkill(gen, 'tactician').ok, true);
  assert.equal(unlockGeneralSkill(gen, 'siege_master').ok, true);
  assert.equal(equipGeneralItem(gen, 'steel_blade').ok, true);
  assert.equal(equipGeneralItem(gen, 'siege_manual').ok, true);

  const mods = getGeneralModifiers(gen);
  assert.ok(mods.atkMult > 1.15);
  assert.ok(mods.siegeMult > 1.4);
});

test('6 & 11. Supply lines, morale, fatigue, desertion & fog/reconnaissance', () => {
  const s = createNewGameState({ size: 48, seed: 'WF-LOG-1', aiCount: 2 });
  const army = s.armies[0];
  // Move far away from friendly territory to starve supply
  army.x = 46; army.y = 46;
  s.warfare.ownerGrid[46 * 48 + 46] = null;
  army.supply = 5;
  army.morale = 12;
  army.stacks = [{ unitId: 'swordsman', count: 20 }];

  const logRes = updateArmyLogisticsTurn(s, army);
  assert.equal(logRes.inSupply, false);
  assert.ok(logRes.deserted > 0, 'Desertion triggers when morale/supply collapse');

  applyBattleFatigue(army, { won: false, intense: true });
  assert.ok(army.fatigue >= 26);

  const recon = launchReconMission(s, 'p0', 20, 20, 8, 2);
  assert.equal(recon.ok, true);
  assert.ok(updateWarfareFog(s, 'p0') >= 0);
});

test('7. Military AI stances: defense, offense, retreat & encirclement', () => {
  const s = createNewGameState({ size: 48, seed: 'WF-AI-1', aiCount: 2 });
  const aiId = s.nations[1].id;
  setDiplomacyAction(s, 'p0', aiId, 'war');

  const pArmy = s.armies.find(a => a.ownerId === 'p0');
  const aiArmy = s.armies.find(a => a.ownerId === aiId);

  // Low morale triggers retreat
  aiArmy.morale = 15;
  assert.equal(chooseMilitaryStance(s, aiArmy).stance, AI_STANCES.RETREAT);

  // Two opposing armies around target trigger encirclement
  aiArmy.morale = 100;
  aiArmy.x = pArmy.x - 2; aiArmy.y = pArmy.y;
  s.armies.push({
    id: 'ai_flanker', ownerId: aiId, name: 'Фланговый корпус',
    x: pArmy.x + 2, y: pArmy.y, mp: 7, maxMp: 7,
    stacks: [{ unitId: 'knight', count: 10 }]
  });
  assert.equal(isEncircled(s, pArmy), true);

  const decisions = executeMilitaryAITurn(s, aiId);
  assert.ok(decisions.length >= 2);
});

test('8. Naval battles & amphibious landings', () => {
  const s = createNewGameState({ size: 48, seed: 'WF-NAV-1', aiCount: 2 });
  // Find adjacent sea & coastal tile
  let seaPos = null, coastPos = null;
  for (let y = 2; y < 46 && !coastPos; y++) {
    for (let x = 2; x < 46; x++) {
      if (isCoastalTile(s, x, y)) {
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          if (isWaterTile(s, x + dx, y + dy)) {
            coastPos = { x, y };
            seaPos = { x: x + dx, y: y + dy };
            break;
          }
        }
      }
      if (coastPos) break;
    }
  }
  assert.ok(seaPos && coastPos, 'World has sea and coastal tiles');

  const fleetA = { id: 'fA', ownerId: 'p0', name: 'Флот А', x: coastPos.x, y: coastPos.y, stacks: [{ unitId: 'landing_craft', count: 2 }, { unitId: 'musketeer', count: 8 }] };
  const fleetB = { id: 'fB', ownerId: 'ai_1', name: 'Флот Б', x: seaPos.x, y: seaPos.y, stacks: [{ unitId: 'galley', count: 2 }] };

  assert.equal(embarkArmy(s, fleetA, seaPos.x, seaPos.y).ok, true);
  const navRes = resolveNavalBattle(fleetA, fleetB);
  assert.equal(navRes.winnerId, 'fA');

  const landRes = executeAmphibiousLanding(s, fleetA, coastPos.x, coastPos.y);
  assert.equal(landRes.ok, true);
  assert.equal(fleetA.embarked, false);
});

test('9. 7-Era army progression chain (Swordsmen -> Robots)', () => {
  const chain = getEraEvolutionChain();
  assert.equal(WARFARE_ERA_TIERS.length, 7);
  assert.equal(chain.length, 7);
  assert.ok(UNIT_MAP.swordsman && UNIT_MAP.knight && UNIT_MAP.musketeer && UNIT_MAP.heavy_tank && UNIT_MAP.jet_fighter && UNIT_MAP.drone_swarm && UNIT_MAP.titan_mech);

  const s = createNewGameState({ size: 48, seed: 'WF-ERA-1', aiCount: 2 });
  const p = s.nations[0];
  const army = s.armies[0];
  army.stacks = [{ unitId: 'swordsman', count: 6 }];
  assert.equal(getArmyEraTier(army).tier, 1);

  p.epoch = 2;
  p.techs.push('chivalry');
  const up = upgradeArmyStacks(s, army, { free: true });
  assert.equal(up.upgraded, 6);
  assert.equal(army.stacks[0].unitId, 'knight');
  assert.equal(getArmyEraTier(army).tier, 2);
});

test('Performance & Save/Load serialization round-trip (128x128 world)', () => {
  const t0 = performance.now();
  const big = createNewGameState({ size: 128, seed: 'WF-PERF-128', aiCount: 6 });
  const turnRes = processWarfareTurn(big);
  const elapsedMs = performance.now() - t0;

  assert.ok(turnRes.borderCount > 0);
  assert.ok(elapsedMs < 1500, `128x128 warfare turn took too long: ${elapsedMs.toFixed(1)}ms`);

  // Save/load JSON round-trip
  const serialized = JSON.stringify(big);
  const restored = migrateSaveIfNeeded(JSON.parse(serialized));
  assert.equal(restored.warfare.ownerGrid.length, 128 * 128);
  assert.equal(restored.armies[0].generalData.level, big.armies[0].generalData.level);
  console.log(`  (128x128 init + warfare turn: ${elapsedMs.toFixed(1)}ms, save size: ${(serialized.length / 1024).toFixed(1)} KB)`);
});

console.log(`\nALL ${passed} WARFARE TESTS PASSED!`);
