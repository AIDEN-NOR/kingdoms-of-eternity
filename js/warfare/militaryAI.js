// #7 Military AI: Defense, Offense, Retreat & Encirclement

import { UNIT_MAP } from '../../data/units.js';
import { WTILE } from '../engine/state.js';
import { ensureArmyLogistics, getLogisticsCombatMult } from './logistics.js';
import { captureTile } from './territories.js';
import { startSiege } from './siege.js';

export const AI_STANCES = {
  DEFEND: 'defend',
  ATTACK: 'attack',
  RETREAT: 'retreat',
  ENCIRCLE: 'encircle'
};

export function estimateArmyStrength(army) {
  if (!army?.stacks) return 0;
  const raw = army.stacks.reduce((acc, s) => {
    const u = UNIT_MAP[s.unitId];
    return acc + (u ? (u.atk * 1.15 + u.def + u.hp * 0.15) * s.count : 0);
  }, 0);
  return Math.round(raw * getLogisticsCombatMult(army));
}

export function isEncircled(state, targetArmy) {
  const enemies = state.armies.filter(
    a => a.ownerId !== targetArmy.ownerId && a.stacks.some(s => s.count > 0) && Math.hypot(a.x - targetArmy.x, a.y - targetArmy.y) <= 3.2
  );
  if (enemies.length < 2) return false;
  // Check if enemy armies cover opposite flanks (dot product < -0.25)
  for (let i = 0; i < enemies.length; i++) {
    for (let j = i + 1; j < enemies.length; j++) {
      const v1x = enemies[i].x - targetArmy.x, v1y = enemies[i].y - targetArmy.y;
      const v2x = enemies[j].x - targetArmy.x, v2y = enemies[j].y - targetArmy.y;
      const len = (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1;
      if ((v1x * v2x + v1y * v2y) / len < -0.25) return true;
    }
  }
  return false;
}

export function chooseMilitaryStance(state, army) {
  ensureArmyLogistics(army);
  const myStr = estimateArmyStrength(army);

  // Critical morale, supply, or severe fatigue -> RETREAT to nearest friendly city/fortress
  if (army.morale < 30 || army.supply < 20 || army.fatigue > 85) {
    return { stance: AI_STANCES.RETREAT, reason: 'low_logistics' };
  }

  const enemiesAtWar = state.armies.filter(a => {
    if (a.ownerId === army.ownerId || !a.stacks.some(s => s.count > 0)) return false;
    return Boolean(state.diplomacy?.[army.ownerId]?.[a.ownerId]?.war);
  });

  if (enemiesAtWar.length === 0) {
    return { stance: AI_STANCES.DEFEND, reason: 'peacetime' };
  }

  // Find closest enemy army
  enemiesAtWar.sort((a, b) => Math.hypot(a.x - army.x, a.y - army.y) - Math.hypot(b.x - army.x, b.y - army.y));
  const nearestEnemy = enemiesAtWar[0];
  const enemyStr = estimateArmyStrength(nearestEnemy);

  // Check if any friendly city is threatened
  const threatenedCity = state.cities.find(
    c => c.ownerId === army.ownerId && Math.hypot(c.wx - nearestEnemy.x, c.wy - nearestEnemy.y) <= 6
  );
  if (threatenedCity && myStr >= enemyStr * 0.65) {
    return { stance: AI_STANCES.DEFEND, target: { x: threatenedCity.wx, y: threatenedCity.wy }, reason: 'defend_city' };
  }

  if (myStr < enemyStr * 0.6) {
    return { stance: AI_STANCES.RETREAT, reason: 'outnumbered' };
  }

  // If another friendly army is already engaging the same enemy -> ENCIRCLE from opposite flank!
  const alliedEngaging = state.armies.find(
    a => a.id !== army.id && a.ownerId === army.ownerId && Math.hypot(a.x - nearestEnemy.x, a.y - nearestEnemy.y) <= 4.5
  );
  if (alliedEngaging) {
    const flankX = Math.max(1, Math.min(state.world.w - 2, Math.round(nearestEnemy.x * 2 - alliedEngaging.x)));
    const flankY = Math.max(1, Math.min(state.world.h - 2, Math.round(nearestEnemy.y * 2 - alliedEngaging.y)));
    return { stance: AI_STANCES.ENCIRCLE, target: { x: flankX, y: flankY, enemyId: nearestEnemy.id }, reason: 'pincer_flank' };
  }

  // Otherwise ATTACK enemy city or army
  const enemyCity = state.cities.find(c => state.diplomacy?.[army.ownerId]?.[c.ownerId]?.war);
  const target = enemyCity ? { x: enemyCity.wx, y: enemyCity.wy, cityId: enemyCity.id } : { x: nearestEnemy.x, y: nearestEnemy.y, enemyId: nearestEnemy.id };
  return { stance: AI_STANCES.ATTACK, target, reason: 'offensive' };
}

function stepToward(state, army, tx, ty, steps = 2) {
  const { w, h, tiles } = state.world;
  for (let s = 0; s < steps; s++) {
    const dx = Math.sign(tx - army.x);
    const dy = Math.sign(ty - army.y);
    if (dx === 0 && dy === 0) break;
    const nx = Math.max(0, Math.min(w - 1, army.x + dx));
    const ny = Math.max(0, Math.min(h - 1, army.y + dy));
    if (tiles[ny * w + nx] === WTILE.SEA || tiles[ny * w + nx] === WTILE.MOUNTAIN) break;
    army.x = nx;
    army.y = ny;
    captureTile(state, nx, ny, army.ownerId);
  }
}

export function executeMilitaryAITurn(state, nationId) {
  const myArmies = state.armies.filter(a => a.ownerId === nationId && a.stacks.some(s => s.count > 0));
  const decisions = [];

  for (const army of myArmies) {
    const plan = chooseMilitaryStance(state, army);
    army.stance = plan.stance;

    if (plan.stance === AI_STANCES.RETREAT) {
      const home = state.cities.find(c => c.ownerId === nationId);
      if (home) stepToward(state, army, home.wx, home.wy, 2);
    } else if (plan.target) {
      stepToward(state, army, plan.target.x, plan.target.y, 2);
      if (plan.target.cityId) {
        const city = state.cities.find(c => c.id === plan.target.cityId);
        if (city && Math.hypot(army.x - city.wx, army.y - city.wy) <= 2) {
          startSiege(state, army, city);
        }
      }
    }
    decisions.push({ armyId: army.id, stance: plan.stance, reason: plan.reason, x: army.x, y: army.y });
  }
  return decisions;
}
