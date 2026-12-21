// #5 Generals with Experience, Levels, Skills & Equipment

export const GENERAL_SKILLS = [
  { id: 'tactician', name: 'Тактик', maxRank: 3, desc: '+8% к атаке армии за ранг', effect: { atkMult: 0.08 } },
  { id: 'fortifier', name: 'Инженер обороны', maxRank: 3, desc: '+10% к защите и прочности стен за ранг', effect: { defMult: 0.10 } },
  { id: 'siege_master', name: 'Мастер осад', maxRank: 3, desc: '+20% к урону осадных орудий за ранг', effect: { siegeMult: 0.20 } },
  { id: 'logistics', name: 'Интендант', maxRank: 3, desc: '-15% расхода снабжения и усталости за ранг', effect: { supplySave: 0.15 } },
  { id: 'inspirational', name: 'Воодушевление', maxRank: 3, desc: '+10 к максимальной морали армии за ранг', effect: { moraleBonus: 10 } },
  { id: 'recon_expert', name: 'Разведчик', maxRank: 2, desc: '+2 к радиусу обзора и +1 к скорости марша', effect: { visionBonus: 2, mpBonus: 1 } }
];

export const GENERAL_EQUIPMENT = [
  { id: 'steel_blade', name: 'Клинок полководца', slot: 'weapon', bonus: { atkMult: 0.10 } },
  { id: 'siege_manual', name: 'Трактат о баллистике', slot: 'relic', bonus: { siegeMult: 0.25 } },
  { id: 'aegis_armor', name: 'Кираса Эгиды', slot: 'armor', bonus: { defMult: 0.14 } },
  { id: 'war_banner', name: 'Знамя Непобедимых', slot: 'relic', bonus: { moraleBonus: 15 } },
  { id: 'spyglass', name: 'Подзорная труба / БПЛА-визор', slot: 'relic', bonus: { visionBonus: 3 } },
  { id: 'field_rations', name: 'Полевой обоз', slot: 'armor', bonus: { supplySave: 0.20 } }
];

export const SKILL_MAP = Object.fromEntries(GENERAL_SKILLS.map(s => [s.id, s]));
export const EQUIP_MAP = Object.fromEntries(GENERAL_EQUIPMENT.map(e => [e.id, e]));

export function createGeneral(name, ownerId, opts = {}) {
  return {
    id: opts.id || `gen_${ownerId}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`,
    name: name || 'Полководец',
    ownerId,
    level: opts.level || 1,
    xp: opts.xp || 0,
    skillPoints: opts.skillPoints ?? 1,
    skills: { ...(opts.skills || {}) },
    equipment: { weapon: null, armor: null, relic: null, ...(opts.equipment || {}) },
    battlesWon: opts.battlesWon || 0
  };
}

export function ensureArmyGeneral(army) {
  if (!army.generalData) {
    army.generalData = createGeneral(army.general || 'Полководец', army.ownerId, {
      level: army.lvl || 1,
      xp: army.xp || 0
    });
  }
  return army.generalData;
}

export function xpForNextLevel(level) {
  return Math.round(100 * Math.pow(level, 1.35));
}

export function awardGeneralXP(general, xpAmount) {
  if (!general || xpAmount <= 0) return { leveledUp: false, levelsGained: 0 };
  general.xp += Math.round(xpAmount);
  let gained = 0;
  while (general.xp >= xpForNextLevel(general.level)) {
    general.xp -= xpForNextLevel(general.level);
    general.level++;
    general.skillPoints++;
    gained++;
  }
  return { leveledUp: gained > 0, levelsGained: gained, level: general.level };
}

export function unlockGeneralSkill(general, skillId) {
  const def = SKILL_MAP[skillId];
  if (!general || !def) return { ok: false, reason: 'Неизвестный навык' };
  const cur = general.skills[skillId] || 0;
  if (general.skillPoints <= 0) return { ok: false, reason: 'Нет очков навыков' };
  if (cur >= def.maxRank) return { ok: false, reason: 'Навык уже на максимуме' };
  general.skills[skillId] = cur + 1;
  general.skillPoints--;
  return { ok: true, rank: general.skills[skillId] };
}

export function equipGeneralItem(general, itemId) {
  const item = EQUIP_MAP[itemId];
  if (!general || !item) return { ok: false, reason: 'Предмет не найден' };
  general.equipment[item.slot] = item.id;
  return { ok: true, slot: item.slot, item };
}

export function getGeneralModifiers(general) {
  const mods = { atkMult: 1, defMult: 1, siegeMult: 1, supplySave: 0, moraleBonus: 0, visionBonus: 0, mpBonus: 0 };
  if (!general) return mods;

  // Base passive bonus per level
  mods.atkMult += (general.level - 1) * 0.03;
  mods.defMult += (general.level - 1) * 0.02;

  for (const [sid, rank] of Object.entries(general.skills || {})) {
    const def = SKILL_MAP[sid];
    if (!def || rank <= 0) continue;
    for (const [k, v] of Object.entries(def.effect)) mods[k] += v * rank;
  }

  for (const itemId of Object.values(general.equipment || {})) {
    const item = EQUIP_MAP[itemId];
    if (!item) continue;
    for (const [k, v] of Object.entries(item.bonus)) mods[k] += v;
  }

  mods.supplySave = Math.min(0.65, mods.supplySave);
  return mods;
}
