// AI Nations (2-8 states, 6 personalities), Full Diplomacy, and In-Game Player AI Creation & Delegation

import { EPOCHS } from '../../data/epochs.js';
import { AI_PERSONALITIES, AI_SPECIALIZATIONS } from '../../data/story.js';
import { BUILDINGS, BUILDING_MAP } from '../../data/buildings.js';
import { TECHS, TECH_MAP } from '../../data/techs.js';
import { UNITS, UNIT_MAP } from '../../data/units.js';
import {
  applyNationTurnEconomy, checkEpochAdvance, advanceNationEpoch, unlockAchievement
} from '../economy/economy.js';

export function initDiplomacy(nations) {
  const dip = {};
  for (const a of nations) {
    dip[a.id] = {};
    for (const b of nations) {
      if (a.id === b.id) continue;
      const pers = AI_PERSONALITIES.find(p => p.id === b.personality);
      const baseRel = pers ? Math.round(50 - pers.aggro * 25 + pers.trade * 20) : 50;
      dip[a.id][b.id] = {
        relation: Math.max(15, Math.min(85, baseRel)),
        war: false,
        trade: false,
        alliance: false,
        truceUntil: 0
      };
    }
  }
  return dip;
}

export function setDiplomacyAction(state, fromId, toId, action) {
  const r1 = state.diplomacy[fromId]?.[toId];
  const r2 = state.diplomacy[toId]?.[fromId];
  const fromN = state.nations.find(n => n.id === fromId);
  const toN = state.nations.find(n => n.id === toId);
  if (!r1 || !r2 || !fromN || !toN) return { ok: false, msg: 'Недействительная цель' };

  if (action === 'war') {
    if (state.turn < r1.truceUntil) return { ok: false, msg: `Перемирие действует до хода ${r1.truceUntil}` };
    r1.war = r2.war = true;
    r1.trade = r2.trade = false;
    r1.alliance = r2.alliance = false;
    r1.relation = r2.relation = Math.max(0, r1.relation - 45);
    state.log.unshift(`⚔ ${fromN.name} объявляет войну государству ${toN.name}!`);
    return { ok: true, msg: 'Война объявлена!' };
  }

  if (action === 'peace') {
    if (!r1.war) return { ok: false, msg: 'Вы не в состоянии войны' };
    r1.war = r2.war = false;
    r1.truceUntil = state.turn + 8;
    r2.truceUntil = state.turn + 8;
    r1.relation = r2.relation = Math.min(60, r1.relation + 20);
    state.log.unshift(`🕊 Заключён мирный договор между ${fromN.name} и ${toN.name} (перемирие 8 ходов).`);
    return { ok: true, msg: 'Мир заключён!' };
  }

  if (action === 'trade') {
    if (r1.war) return { ok: false, msg: 'Нельзя торговать во время войны' };
    if (r1.relation < 35) return { ok: false, msg: 'Слишком низкие отношения (нужно ≥ 35)' };
    r1.trade = r2.trade = true;
    r1.relation = r2.relation = Math.min(100, r1.relation + 12);
    if (fromN.isHuman) unlockAchievement(state, 'diplomat');
    state.log.unshift(`🤝 Торговое соглашение с ${toN.name} приносит дополнительное золото.`);
    return { ok: true, msg: 'Торговый договор подписан!' };
  }

  if (action === 'alliance') {
    if (r1.war) return { ok: false, msg: 'Сначала заключите мир' };
    if (r1.relation < 68) return { ok: false, msg: 'Для союза нужны отношения ≥ 68 (отправьте дары или торгуйте)' };
    r1.alliance = r2.alliance = true;
    r1.trade = r2.trade = true;
    r1.relation = r2.relation = Math.min(100, r1.relation + 15);
    if (fromN.isHuman) unlockAchievement(state, 'diplomat');
    state.log.unshift(`🛡 Военный союз с ${toN.name} скреплён печатью!`);
    return { ok: true, msg: 'Военный союз заключён!' };
  }

  if (action === 'gift') {
    if (fromN.res.gold < 200) return { ok: false, msg: 'Нужно 200 золота для дипломатического дара' };
    fromN.res.gold -= 200;
    toN.res.gold += 200;
    r1.relation = r2.relation = Math.min(100, r1.relation + 18);
    state.log.unshift(`🎁 Вы отправили дипломатический дар государству ${toN.name} (+18 отношений).`);
    return { ok: true, msg: 'Отношения улучшены (+18)!' };
  }

  if (action === 'tribute') {
    if (r1.war) return { ok: false, msg: 'В войне дань не платят' };
    const myPow = getNationMilitaryPower(state, fromId);
    const theirPow = getNationMilitaryPower(state, toId);
    if (myPow > theirPow * 1.4 && toN.res.gold >= 180) {
      const amt = Math.min(400, Math.round(toN.res.gold * 0.35));
      toN.res.gold -= amt;
      fromN.res.gold += amt;
      r1.relation = r2.relation = Math.max(0, r1.relation - 18);
      state.log.unshift(`💰 ${toN.name} уступило давлению и выплатило ${amt} золота дани.`);
      return { ok: true, msg: `Получена дань: ${amt} золота!` };
    }
    r1.relation = r2.relation = Math.max(0, r1.relation - 14);
    return { ok: false, msg: `${toN.name} отвергло требование дани (нужно превосходство армии).` };
  }

  return { ok: false, msg: 'Неизвестное действие' };
}

export function getNationMilitaryPower(state, nationId) {
  let pow = 0;
  for (const a of state.armies) {
    if (a.ownerId !== nationId) continue;
    for (const s of a.stacks) {
      const u = UNIT_MAP[s.unitId];
      if (u) pow += (u.atk + u.def + u.hp * 0.25) * s.count;
    }
  }
  return Math.round(pow);
}

// Run all AI Nations' turns using the SAME economy & tech rules as the player
// Meet the same milestones as the player without filling the whole valley with huts.
function planCity(city,nation) {
  const count=id=>city.buildings.filter(b=>b.type===id && !b.damaged).length;
  const next=EPOCHS[nation.epoch]?.req;
  const plan=['quarry','hut','scribe_hut','market','farm','iron_mine',
    'university','great_citadel','observatory','coal_mine','steel_mill','steam_factory',
    'oil_derrick','coal_plant','research_lab','airport','electronics_fab','datacenter'];
  const unlocked=b=>b.epoch<=nation.epoch && (!b.reqTech||nation.techs.includes(b.reqTech));
  const options=[];
  if(nation.economy.net.food<5)options.push('farm');
  if(city.metrics.popCap<(next?.minPop||500) && city.pop>=city.metrics.popCap-10){
    const home=BUILDINGS.filter(b=>b.popCap && unlocked(b) && (!b.cost.steel||count('steel_mill'))).at(-1);
    options.push(home.id);
  }
  for(const id of plan){
    const target=id==='market'?2:1;
    if(count(id)<target)options.push(id);
  }
  if(city.metrics.happiness<50)options.push('tavern');
  if(next && city.buildings.length<next.minBuildings){
    options.push(count('farm')*45<next.minPop?'farm':'scribe_hut');
  }
  return options.map(id=>BUILDING_MAP[id]).find(b=>unlocked(b) &&
    (!b.cost.steel||count('steel_mill')) && (!b.cost.electronics||count('electronics_fab')));
}

export function runAINationsTurn(state, onTriggerBattle) {
  const player = state.nations[0];

  for (const nation of state.nations) {
    if (nation.isHuman || !nation.alive) continue;
    const myCities = state.cities.filter(c => c.ownerId === nation.id);
    if (!myCities.length) {
      nation.alive = false;
      continue;
    }

    const pers = AI_PERSONALITIES.find(p => p.id === nation.personality) || AI_PERSONALITIES[0];

    // 1. Run same economic simulation
    applyNationTurnEconomy(state, nation);

    // 2. Try to advance Epoch if milestones met
    if (checkEpochAdvance(state, nation).canAdvance) {
      advanceNationEpoch(state, nation);
    }

    // 3. Pick next technology
    if (!nation.currentTech) {
      const avail = TECHS.filter(t =>
        !nation.techs.includes(t.id) &&
        t.epoch <= nation.epoch + 1 &&
        t.req.every(r => nation.techs.includes(r))
      );
      if (avail.length) {
        avail.sort((a, b) => a.cost - b.cost);
        nation.currentTech = avail[0].id;
        nation.techProgress = 0;
      }
    }

    // 4. Construct buildings on city grid
    for (const city of myCities) {
      const inProg = city.buildings.filter(b => b.buildLeft > 0).length;
      if (inProg >= 1) continue;
      const pick=planCity(city,nation);
      if (pick && canAfford(nation.res,pick.cost)) {
        const spot = findEmptyCityTile(city);
        if (spot) {
          spendRes(nation.res, pick.cost);
          city.buildings.push({
            id: 'b_' + Math.random().toString(36).slice(2, 8),
            type: pick.id, x: spot.x, y: spot.y, level: 1, buildLeft: 2,
            assignedWorkers: pick.workers || 0
          });
        }
      }
    }

    // 5. Train units into AI army
    let army = state.armies.find(a => a.ownerId === nation.id);
    if (!army) {
      const cap = myCities[0];
      army = {
        id: 'army_' + nation.id + '_' + state.turn,
        ownerId: nation.id,
        name: `Армия ${nation.name}`,
        general: nation.ruler,
        x: cap.wx, y: cap.wy,
        mp: 6, maxMp: 6,
        stacks: [{ unitId: 'spearman', count: 8 }]
      };
      state.armies.push(army);
    }
    army.mp = army.maxMp;

    const availUnits = UNITS.filter(u =>
      u.domain === 'land' && u.epoch <= nation.epoch &&
      (army.stacks.length<5 || army.stacks.some(s=>s.unitId===u.id)) &&
      (!u.reqTech || nation.techs.includes(u.reqTech)) &&
      canAfford(nation.res, u.cost)
    );
    const strength=army.stacks.reduce((sum,s)=>sum+s.count,0);
    if (strength<20+nation.epoch*10 && nation.res.gold>1400 && nation.economy.net.gold>40 && availUnits.length && Math.random() < (0.35 + pers.aggro * 0.45)) {
      const bestU = availUnits[availUnits.length - 1];
      const count = Math.min(4, Math.max(1, Math.floor((nation.res.gold * 0.25) / (bestU.cost.gold || 50))));
      for (let i = 0; i < count; i++) {
        if (!canAfford(nation.res, bestU.cost)) break;
        if (Object.entries(bestU.cost).some(([res,amount])=>
          nation.res[res]-amount < ({gold:1200,steel:150,iron:45,oil:30,electronics:60}[res]||0))) break;
        spendRes(nation.res, bestU.cost);
        const slot = army.stacks.find(s => s.unitId === bestU.id);
        if (slot) slot.count += 1;
        else if (army.stacks.length < 5) army.stacks.push({ unitId: bestU.id, count: 1 });
      }
    }

    // 6. Diplomacy decisions with Player
    const rel = state.diplomacy[nation.id]?.[player.id];
    if (rel && state.turn > 5) {
      if (!rel.war && !rel.alliance && state.turn >= rel.truceUntil && rel.relation < 25 && Math.random() < pers.aggro * 0.12) {
        setDiplomacyAction(state, nation.id, player.id, 'war');
      } else if (!rel.war && !rel.trade && rel.relation > 55 && Math.random() < pers.trade * 0.15) {
        setDiplomacyAction(state, nation.id, player.id, 'trade');
      }
    }

    // 7. Move AI army toward neutral deposit or hostile target
    let target = null;
    if (rel && rel.war) {
      const pCity = state.cities.find(c => c.ownerId === player.id);
      if (pCity) target = { x: pCity.wx, y: pCity.wy };
    } else {
      // Grab closest unowned resource deposit
      let bestD = Infinity;
      for (const dep of state.world.deposits) {
        if (dep.ownerId === nation.id) continue;
        const d = Math.hypot(dep.x - army.x, dep.y - army.y);
        if (d < bestD && d < 18) { bestD = d; target = { x: dep.x, y: dep.y }; }
      }
    }
    if (target) {
      const steps = Math.min(3, army.mp);
      for (let s = 0; s < steps; s++) {
        const dx = Math.sign(target.x - army.x);
        const dy = Math.sign(target.y - army.y);
        const nx = army.x + dx;
        const ny = army.y + dy;
        if (nx < 0 || ny < 0 || nx >= state.world.w || ny >= state.world.h) break;
        const tile = state.world.tiles[ny * state.world.w + nx];
        if (tile === 0 || tile === 4) break; // ocean/mountain
        army.x = nx;
        army.y = ny;

        // Capture deposit
        const dep = state.world.deposits.find(d => d.x === nx && d.y === ny);
        if (dep) dep.ownerId = nation.id;

        // Engage player army or city if at war
        if (rel && rel.war) {
          const pArmy = state.armies.find(a => a.ownerId === player.id && a.x === nx && a.y === ny);
          if (pArmy) {
            onTriggerBattle({ type: 'field', playerArmy: pArmy, enemyArmy: army, enemyNation: nation });
            return true;
          }
          const pCity = state.cities.find(c => c.ownerId === player.id && c.wx === nx && c.wy === ny);
          if (pCity) {
            onTriggerBattle({ type: 'defense', city: pCity, enemyArmy: army, enemyNation: nation });
            return true;
          }
        }
      }
    }
  }
  return false;
}

// ============================================================
// IN-GAME ARTIFICIAL INTELLIGENCE CREATION & DELEGATION
// ============================================================
export function checkAICreationReqs(state, nation) {
  const hasTech = nation.techs.includes('agi_core');
  const hasDC = state.cities.some(c => c.ownerId === nation.id && c.buildings.some(b => (b.type === 'datacenter' || b.type === 'quantum_lab') && b.buildLeft <= 0));
  const hasCompute = (nation.res.compute || 0) >= 120;
  const hasElec = (nation.res.electronics || 0) >= 80;
  const hasPower = (nation.res.power || 0) >= 40;
  return {
    ready: hasTech && hasDC && hasCompute && hasElec && hasPower,
    checks: [
      { label: 'Технология «Синтез Сверхразума (AGI)»', ok: hasTech },
      { label: 'Построен Дата-центр или Квантовый центр', ok: hasDC },
      { label: `Вычислительная мощность ≥ 120 (сейчас ${nation.res.compute || 0})`, ok: hasCompute },
      { label: `Электроника ≥ 80 (сейчас ${nation.res.electronics || 0})`, ok: hasElec },
      { label: `Свободная энергия ≥ 40 (сейчас ${nation.res.power || 0})`, ok: hasPower }
    ]
  };
}

export function createPlayerAI(state, nation, specId) {
  const chk = checkAICreationReqs(state, nation);
  if (!chk.ready) return { ok: false, msg: 'Не выполнены все условия создания ИИ' };
  const sp = AI_SPECIALIZATIONS.find(s => s.id === specId);
  if (!sp) return { ok: false, msg: 'Выберите специализацию ИИ' };
  nation.res.compute -= 120;
  nation.res.electronics -= 80;
  nation.aiCore = {
    created: true,
    spec: specId,
    name: sp.name,
    delegation: { autoBuild: false, autoResearch: false, autoTax: true }
  };
  unlockAchievement(state, 'ai_creator');
  state.log.unshift(`🤖 ИСТОРИЧЕСКОЕ СОБЫТИЕ: Создан ${sp.name}!`);
  return { ok: true, msg: `${sp.name} активирован!` };
}

export function runPlayerAIDelegation(state, nation) {
  if (!nation.aiCore?.created) return;
  const del = nation.aiCore.delegation;

  if (del.autoTax) {
    const avgH = nation.economy?.avgHappy ?? 60;
    if (avgH < 50 && nation.taxRate > 5) nation.taxRate -= 1;
    else if (avgH > 78 && nation.taxRate < 18) nation.taxRate += 1;
  }

  if (del.autoResearch && !nation.currentTech) {
    const next = TECHS.find(t => !nation.techs.includes(t.id) && t.req.every(r => nation.techs.includes(r)));
    if (next) {
      nation.currentTech = next.id;
      nation.techProgress = 0;
      state.log.unshift(`🤖 ИИ выбрал следующее исследование: «${next.name}».`);
    }
  }

  if (del.autoBuild) {
    for (const city of state.cities.filter(c => c.ownerId === nation.id)) {
      if (city.buildings.some(b => b.buildLeft > 0)) continue;
      const spot = findEmptyCityTile(city);
      if (!spot) continue;
      const pref = ['arcology', 'fusion_reactor', 'quantum_lab', 'ai_foundry', 'eco_park', 'datacenter'];
      const pickId = pref.find(id => {
        const b = BUILDING_MAP[id];
        return b && b.epoch <= nation.epoch && (!b.reqTech || nation.techs.includes(b.reqTech)) && canAfford(nation.res, b.cost);
      });
      if (pickId) {
        const b = BUILDING_MAP[pickId];
        spendRes(nation.res, b.cost);
        city.buildings.push({
          id: 'b_ai_' + Math.random().toString(36).slice(2, 7),
          type: pickId, x: spot.x, y: spot.y, level: 1, buildLeft: 2, assignedWorkers: b.workers || 0
        });
        state.log.unshift(`🤖 ИИ начал строительство «${b.name}» в городе ${city.name}.`);
      }
    }
  }
}

export function canAfford(res, cost) {
  if (!cost) return true;
  for (const [k, v] of Object.entries(cost)) {
    if ((res[k] || 0) < v) return false;
  }
  return true;
}

export function spendRes(res, cost) {
  if (!cost) return;
  for (const [k, v] of Object.entries(cost)) {
    res[k] = Math.max(0, (res[k] || 0) - v);
  }
}

export function findEmptyCityTile(city) {
  const occ = new Set(city.buildings.map(b => `${b.x},${b.y}`));
  for (let y = 1; y < city.gridH - 1; y++) {
    for (let x = 1; x < city.gridW - 1; x++) {
      if (city.grid[y][x] === 'grass' && !occ.has(`${x},${y}`)) {
        return { x, y };
      }
    }
  }
  return null;
}
