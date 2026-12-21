// #3 City Sieges (Walls & Gates Destruction) & #4 Siege Engines, Catapults & Artillery

import { UNIT_MAP } from '../../data/units.js';
import { ensureCityWarfareFields, captureCity, damageCityInfrastructure } from './territories.js';

export const SIEGE_PROFILES = {
  battering_ram: { wallMult: 1.6, gateMult: 3.2, aoe: false, name: 'Таран' },
  catapult:      { wallMult: 2.2, gateMult: 1.8, aoe: true,  name: 'Катапульта' },
  trebuchet:     { wallMult: 2.8, gateMult: 2.0, aoe: true,  name: 'Требушет' },
  culverin:      { wallMult: 2.6, gateMult: 2.4, aoe: true,  name: 'Полевая пушка' },
  howitzer:      { wallMult: 3.4, gateMult: 2.8, aoe: true,  name: 'Тяжёлая гаубица' },
  mlrs:          { wallMult: 4.0, gateMult: 3.5, aoe: true,  name: 'РСЗО' },
  orbital_laser: { wallMult: 5.0, gateMult: 5.0, aoe: true,  name: 'Орбитальный узел' }
};

export function computeArmySiegePower(army) {
  let wallPower = 0;
  let gatePower = 0;
  let siegeUnits = 0;

  for (const s of (army?.stacks || [])) {
    if (s.count <= 0) continue;
    const def = UNIT_MAP[s.unitId];
    if (!def) continue;
    const prof = SIEGE_PROFILES[def.id];
    const base = def.atk * s.count * 0.45;
    if (prof) {
      wallPower += base * prof.wallMult;
      gatePower += base * prof.gateMult;
      siegeUnits += s.count;
    } else {
      wallPower += base * (def.siegePower || 1) * 0.35;
      gatePower += base * (def.siegePower || 1) * 0.55;
    }
  }
  return { wallPower: Math.round(wallPower), gatePower: Math.round(gatePower), siegeUnits };
}

export function startSiege(state, army, city) {
  ensureCityWarfareFields(city);
  const wf = state.warfare;
  const existing = wf.sieges.find(s => s.cityId === city.id && s.active);
  if (existing) {
    if (!existing.attackerArmyIds.includes(army.id)) existing.attackerArmyIds.push(army.id);
    return existing;
  }

  const siege = {
    id: `siege_${city.id}_${state.turn}`,
    cityId: city.id,
    attackerNationId: army.ownerId,
    defenderNationId: city.ownerId,
    attackerArmyIds: [army.id],
    startedTurn: state.turn,
    turnsElapsed: 0,
    wallBreached: city.wallHp <= 0,
    gateBreached: city.gateHp <= 0,
    active: true
  };
  wf.sieges.push(siege);
  state.log?.unshift(`Начата осада города «${city.name}»! Стены: ${city.wallHp}/${city.maxWallHp}, ворота: ${city.gateHp}/${city.maxGateHp}.`);
  return siege;
}

export function fireArtilleryBarrage(state, siege, target = 'walls') {
  const city = state.cities.find(c => c.id === siege.cityId);
  if (!city || !siege.active) return { ok: false, reason: 'Осада неактивна' };
  ensureCityWarfareFields(city);

  let totalWallDmg = 0;
  let totalGateDmg = 0;
  for (const aid of siege.attackerArmyIds) {
    const army = state.armies.find(a => a.id === aid);
    if (!army) continue;
    const pwr = computeArmySiegePower(army);
    totalWallDmg += pwr.wallPower;
    totalGateDmg += pwr.gatePower;
  }

  const wallDmg = target === 'gate' ? Math.round(totalWallDmg * 0.35) : Math.max(15, totalWallDmg);
  const gateDmg = target === 'walls' ? Math.round(totalGateDmg * 0.45) : Math.max(20, totalGateDmg);

  city.wallHp = Math.max(0, city.wallHp - wallDmg);
  city.gateHp = Math.max(0, city.gateHp - gateDmg);
  damageCityInfrastructure(city, Math.min(12, Math.round((wallDmg + gateDmg) / 45)));

  siege.wallBreached = city.wallHp <= 0;
  siege.gateBreached = city.gateHp <= 0;

  return {
    ok: true,
    wallDmg,
    gateDmg,
    wallHp: city.wallHp,
    gateHp: city.gateHp,
    wallBreached: siege.wallBreached,
    gateBreached: siege.gateBreached
  };
}

export function advanceSiegeTurn(state, siege) {
  if (!siege.active) return null;
  const city = state.cities.find(c => c.id === siege.cityId);
  if (!city) { siege.active = false; return null; }

  // Remove destroyed or retreated armies from siege
  siege.attackerArmyIds = siege.attackerArmyIds.filter(aid => {
    const a = state.armies.find(x => x.id === aid);
    return a && a.stacks.some(s => s.count > 0) && Math.hypot(a.x - city.wx, a.y - city.wy) <= 2.5;
  });

  if (siege.attackerArmyIds.length === 0) {
    siege.active = false;
    state.log?.unshift(`Осада города «${city.name}» снята.`);
    return { status: 'lifted' };
  }

  siege.turnsElapsed++;
  const barrage = fireArtilleryBarrage(state, siege, siege.gateBreached ? 'walls' : 'gate');

  // If both walls and gate are breached (or siege lasts >= 4 turns with breached gate), city can fall
  if (siege.wallBreached && siege.gateBreached) {
    siege.active = false;
    const cap = captureCity(state, city, siege.attackerNationId, { devastation: 40 });
    return { status: 'captured', barrage, capture: cap };
  }
  return { status: 'ongoing', barrage };
}

export function getCitySiegeDefenseMult(city) {
  ensureCityWarfareFields(city);
  const wallFactor = city.maxWallHp > 0 ? city.wallHp / city.maxWallHp : 0;
  const gateFactor = city.maxGateHp > 0 ? city.gateHp / city.maxGateHp : 0;
  return 1 + wallFactor * 0.35 + gateFactor * 0.2;
}
