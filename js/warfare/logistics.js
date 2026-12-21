// #6 Army Supply, Morale, Fatigue & Desertion + #11 Fog of War & Reconnaissance

import { UNIT_MAP } from '../../data/units.js';
import { ensureArmyGeneral, getGeneralModifiers } from './generals.js';

export function ensureArmyLogistics(army) {
  if (army.supply === undefined) army.supply = 100;     // 0..100
  if (army.morale === undefined) army.morale = 100;     // 0..120
  if (army.fatigue === undefined) army.fatigue = 0;     // 0..100
  if (army.stance === undefined) army.stance = 'defend';
  return army;
}

export function computeSupplyLine(state, army) {
  const friendlyHubs = [
    ...state.cities.filter(c => c.ownerId === army.ownerId).map(c => ({ x: c.wx, y: c.wy, range: 10 })),
    ...(state.warfare?.fortresses || [])
      .filter(f => f.ownerId === army.ownerId && f.hp > 0)
      .map(f => ({ x: f.x, y: f.y, range: 7 }))
  ];

  let minDist = Infinity;
  let inSupply = false;
  for (const hub of friendlyHubs) {
    const d = Math.hypot(hub.x - army.x, hub.y - army.y);
    if (d < minDist) minDist = d;
    if (d <= hub.range) inSupply = true;
  }

  const onOwnTerritory = state.warfare?.ownerGrid?.[army.y * state.world.w + army.x] === army.ownerId;
  return { inSupply: inSupply || onOwnTerritory, distance: Number.isFinite(minDist) ? Math.round(minDist) : 99 };
}

export function updateArmyLogisticsTurn(state, army) {
  ensureArmyLogistics(army);
  const gen = ensureArmyGeneral(army);
  const gMods = getGeneralModifiers(gen);
  const supLine = computeSupplyLine(state, army);

  const unitLoad = (army.stacks || []).reduce((acc, s) => {
    const u = UNIT_MAP[s.unitId];
    return acc + (u ? (u.supplyCost || 1) * Math.max(1, Math.ceil(s.count / 4)) : 1);
  }, 0);

  if (supLine.inSupply) {
    army.supply = Math.min(100, army.supply + 28);
    army.fatigue = Math.max(0, army.fatigue - 16);
  } else {
    const drain = Math.max(6, Math.round((10 + unitLoad * 0.4) * (1 - gMods.supplySave)));
    army.supply = Math.max(0, army.supply - drain);
    army.fatigue = Math.min(100, army.fatigue + Math.round(10 * (1 - gMods.supplySave)));
  }

  // Morale dynamics
  const maxMorale = 100 + gMods.moraleBonus;
  if (army.supply < 25) army.morale = Math.max(0, army.morale - 14);
  else if (army.fatigue > 70) army.morale = Math.max(0, army.morale - 8);
  else if (supLine.inSupply) army.morale = Math.min(maxMorale, army.morale + 10);

  // Desertion when morale or supply collapses
  let deserted = 0;
  if (army.morale < 25 || army.supply === 0) {
    const rate = army.morale < 15 ? 0.18 : 0.09;
    for (const s of army.stacks) {
      if (s.count <= 1) continue;
      const loss = Math.max(1, Math.floor(s.count * rate));
      s.count = Math.max(1, s.count - loss);
      deserted += loss;
    }
    if (deserted > 0) {
      state.log?.unshift(`Дезертирство в армии «${army.name}»: потеряно ${deserted} бойцов (снабжение ${army.supply}%, мораль ${army.morale}%).`);
    }
  }

  return { supply: army.supply, morale: army.morale, fatigue: army.fatigue, deserted, inSupply: supLine.inSupply };
}

export function applyBattleFatigue(army, { won = true, intense = false } = {}) {
  ensureArmyLogistics(army);
  army.fatigue = Math.min(100, army.fatigue + (intense ? 26 : 16));
  army.morale = Math.max(5, Math.min(120, army.morale + (won ? 12 : -22)));
}

export function getLogisticsCombatMult(army) {
  ensureArmyLogistics(army);
  const moraleMult = 0.65 + (Math.min(120, army.morale) / 100) * 0.45;
  const fatiguePenalty = 1 - (army.fatigue / 100) * 0.25;
  const supplyPenalty = army.supply < 20 ? 0.8 : 1.0;
  return Number((moraleMult * fatiguePenalty * supplyPenalty).toFixed(3));
}

// ============================================================
// #11 FOG OF WAR & RECONNAISSANCE
// ============================================================
export function getArmyVisionRange(army) {
  const gen = ensureArmyGeneral(army);
  const gMods = getGeneralModifiers(gen);
  let maxVision = 5;
  for (const s of (army.stacks || [])) {
    if (s.count <= 0) continue;
    const def = UNIT_MAP[s.unitId];
    if (def && def.vision > maxVision) maxVision = def.vision;
  }
  return maxVision + gMods.visionBonus;
}

export function updateWarfareFog(state, nationId = 'p0') {
  const { w, h, fog } = state.world;
  if (!fog) return 0;

  // Demote currently visible (2) to explored shroud (1)
  for (let i = 0; i < fog.length; i++) if (fog[i] === 2) fog[i] = 1;

  let visibleCount = 0;
  const revealCircle = (cx, cy, rad) => {
    const r2 = rad * rad + 2;
    for (let dy = -rad; dy <= rad; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = cx + dx;
        if (x < 0 || x >= w) continue;
        const idx = y * w + x;
        if (fog[idx] !== 2) visibleCount++;
        fog[idx] = 2;
      }
    }
  };

  for (const c of state.cities) if (c.ownerId === nationId) revealCircle(c.wx, c.wy, 6);
  for (const f of (state.warfare?.fortresses || [])) if (f.ownerId === nationId && f.hp > 0) revealCircle(f.x, f.y, 6 + f.level);
  for (const a of state.armies) if (a.ownerId === nationId) revealCircle(a.x, a.y, getArmyVisionRange(a));
  for (const r of (state.warfare?.reconZones || [])) {
    if (r.ownerId === nationId && r.turnsLeft > 0) revealCircle(r.x, r.y, r.radius);
  }
  return visibleCount;
}

export function launchReconMission(state, nationId, tx, ty, radius = 8, duration = 2) {
  const wf = state.warfare;
  if (!wf) return { ok: false, reason: 'Warfare not initialized' };
  const zone = { id: `recon_${Date.now().toString(36)}`, ownerId: nationId, x: tx, y: ty, radius, turnsLeft: duration };
  wf.reconZones.push(zone);
  if (nationId === 'p0') updateWarfareFog(state, 'p0');

  // Detect enemy armies inside recon area
  const spotted = state.armies.filter(
    a => a.ownerId !== nationId && Math.hypot(a.x - tx, a.y - ty) <= radius
  );
  return { ok: true, zone, spottedCount: spotted.length, spottedArmyIds: spotted.map(a => a.id) };
}
