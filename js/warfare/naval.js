// #8 Naval Battles & Amphibious Landings

import { UNIT_MAP } from '../../data/units.js';
import { WTILE } from '../engine/state.js';
import { captureTile } from './territories.js';

export function isWaterTile(state, x, y) {
  const { w, h, tiles } = state.world;
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  return tiles[y * w + x] === WTILE.SEA;
}

export function isCoastalTile(state, x, y) {
  const { w, h, tiles } = state.world;
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  if (tiles[y * w + x] === WTILE.SEA) return false;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (isWaterTile(state, x + dx, y + dy)) return true;
  }
  return false;
}

export function getFleetTransportCapacity(army) {
  let cap = 0;
  for (const s of (army?.stacks || [])) {
    if (s.count <= 0) continue;
    const def = UNIT_MAP[s.unitId];
    if (def && def.domain === 'sea') cap += (def.transportCap || 2) * s.count;
  }
  return cap;
}

export function isNavalArmy(army) {
  return (army?.stacks || []).some(s => s.count > 0 && UNIT_MAP[s.unitId]?.domain === 'sea');
}

export function embarkArmy(state, army, seaX, seaY) {
  if (!isWaterTile(state, seaX, seaY)) return { ok: false, reason: 'Целевая клетка не является морем' };
  const cap = getFleetTransportCapacity(army);
  const landCount = army.stacks
    .filter(s => s.count > 0 && UNIT_MAP[s.unitId]?.domain === 'land')
    .reduce((a, s) => a + s.count, 0);

  if (landCount > 0 && cap < 1) {
    return { ok: false, reason: 'Нужен флот или десантные корабли для погрузки сухопутных войск' };
  }
  army.x = seaX;
  army.y = seaY;
  army.embarked = true;
  army.navalDomain = 'sea';
  return { ok: true, embarked: true, transportCap: cap };
}

export function executeAmphibiousLanding(state, army, landX, landY) {
  if (!isCoastalTile(state, landX, landY)) return { ok: false, reason: 'Высадка возможна только на прибрежную клетку' };
  if (Math.hypot(army.x - landX, army.y - landY) > 2.2) return { ok: false, reason: 'Флот слишком далеко от берега' };

  const hasLandingCraft = army.stacks.some(s => s.count > 0 && UNIT_MAP[s.unitId]?.amphibious);
  const beachheadPenalty = hasLandingCraft ? 0.05 : 0.20;

  army.x = landX;
  army.y = landY;
  army.embarked = false;
  army.navalDomain = 'land';
  army.fatigue = Math.min(100, (army.fatigue || 0) + (hasLandingCraft ? 8 : 18));
  captureTile(state, landX, landY, army.ownerId);

  state.log?.unshift(`Армия «${army.name}» провела высадку морского десанта в (${landX}, ${landY})!`);
  return { ok: true, beachheadPenalty, landedAt: { x: landX, y: landY } };
}

export function resolveNavalBattle(attackerArmy, defenderArmy) {
  const navalPower = army => (army.stacks || []).reduce((sum, s) => {
    if (s.count <= 0) return sum;
    const u = UNIT_MAP[s.unitId];
    if (!u) return sum;
    const domainMult = u.domain === 'sea' ? 1.35 : u.domain === 'air' ? 1.2 : 0.45;
    return sum + (u.atk + u.def * 0.6) * s.count * domainMult;
  }, 0);

  const aPow = navalPower(attackerArmy);
  const dPow = navalPower(defenderArmy);
  const winner = aPow >= dPow ? attackerArmy : defenderArmy;
  const loser = winner === attackerArmy ? defenderArmy : attackerArmy;
  const ratio = Math.min(0.85, Math.max(0.15, Math.min(aPow, dPow) / Math.max(1, Math.max(aPow, dPow))));

  const applyLoss = (army, frac) => {
    let lost = 0;
    for (const s of army.stacks) {
      if (s.count <= 0) continue;
      const dl = Math.min(s.count, Math.max(1, Math.round(s.count * frac)));
      s.count -= dl;
      lost += dl;
    }
    army.stacks = army.stacks.filter(s => s.count > 0);
    return lost;
  };

  const winnerLosses = applyLoss(winner, ratio * 0.35);
  const loserLosses = applyLoss(loser, Math.min(0.95, 0.55 + (1 - ratio) * 0.4));

  return {
    winnerId: winner.id,
    loserId: loser.id,
    attackerPower: Math.round(aPow),
    defenderPower: Math.round(dPow),
    winnerLosses,
    loserLosses
  };
}
