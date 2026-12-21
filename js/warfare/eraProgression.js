// #9 Military Progression Across 7 Eras:
// Мечники -> Рыцари -> Мушкетёры -> Танки -> Авиация -> Беспилотники -> Боевые роботы

import { UNITS, UNIT_MAP, WARFARE_ERA_TIERS } from '../../data/units.js';

export function getArmyEraTier(army) {
  let maxTier = 1;
  for (const s of (army?.stacks || [])) {
    if (s.count <= 0) continue;
    const def = UNIT_MAP[s.unitId];
    if (def && def.eraTier > maxTier) maxTier = def.eraTier;
  }
  return WARFARE_ERA_TIERS.find(t => t.tier === maxTier) || WARFARE_ERA_TIERS[0];
}

export function getEraEvolutionChain() {
  return WARFARE_ERA_TIERS.map(t => ({
    ...t,
    units: UNITS.filter(u => u.eraTier === t.tier).map(u => ({ id: u.id, name: u.name, role: u.role, epoch: u.epoch }))
  }));
}

export function canUnitUpgrade(unitId, nation) {
  const cur = UNIT_MAP[unitId];
  if (!cur || !cur.upgradeTo) return { ok: false, reason: 'Максимальная ступень развития' };
  const next = UNIT_MAP[cur.upgradeTo];
  if (!next) return { ok: false, reason: 'Целевой юнит не найден' };
  if (nation.epoch < next.epoch) return { ok: false, reason: `Требуется эпоха ${next.epoch}` };
  if (next.reqTech && !(nation.techs || []).includes(next.reqTech)) {
    return { ok: false, reason: `Требуется технология: ${next.reqTech}` };
  }
  const goldCost = Math.max(20, Math.round(((next.cost.gold || 50) - (cur.cost.gold || 20)) * 0.65));
  return { ok: true, from: cur, to: next, goldPerUnit: goldCost };
}

export function upgradeArmyStacks(state, army, { free = false } = {}) {
  const nation = state.nations.find(n => n.id === army.ownerId);
  if (!nation) return { upgraded: 0, changes: [] };

  let upgraded = 0;
  const changes = [];
  for (const stack of army.stacks) {
    if (stack.count <= 0) continue;
    const check = canUnitUpgrade(stack.unitId, nation);
    if (!check.ok) continue;
    const totalGold = check.goldPerUnit * stack.count;
    if (!free && (nation.res.gold || 0) < totalGold) continue;
    if (!free) nation.res.gold -= totalGold;

    const prevId = stack.unitId;
    stack.unitId = check.to.id;
    upgraded += stack.count;
    changes.push({ from: prevId, to: check.to.id, count: stack.count, goldSpent: free ? 0 : totalGold });
  }
  if (changes.length > 0) {
    state.log?.unshift(`Армия «${army.name}» перевооружена (${upgraded} бойцов перешли на новый уровень эпохи).`);
  }
  return { upgraded, changes };
}
