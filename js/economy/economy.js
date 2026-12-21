import { projects } from '../../data/capital.js';
// Deep Economy, Production Chains, Population, Happiness, Pollution, Epoch Transitions & Victory Checks

import { EPOCHS, RESOURCES, SEASONS } from '../../data/epochs.js';
import { BUILDING_MAP } from '../../data/buildings.js';
import { TECH_MAP } from '../../data/techs.js';
import { UNIT_MAP } from '../../data/units.js';
import { AI_SPECIALIZATIONS } from '../../data/story.js';

export function getTechModifiers(nation) {
  const m = {
    goldMult: 1, foodMult: 1, woodMult: 1, stoneMult: 1, sciMult: 1,
    prodMult: 1, powerMult: 1, computeMult: 1, pollutionMult: 1,
    atkMult: 1, defBonus: 0, rangedMult: 1, siegeMult: 1, navalMult: 1,
    happyBonus: 0, medBonus: 0, moraleBonus: 0, popGrowth: 0,
    mapMove: 0, visionBonus: 0, taxBonus: 0, tradeMult: 1,
    revealMap: false, unlockAI: false, secretLore: false, spaceVictory: false
  };
  for (const tid of nation.techs) {
    const t = TECH_MAP[tid];
    if (!t || !t.effect) continue;
    for (const [k, v] of Object.entries(t.effect)) {
      if (typeof v === 'boolean') m[k] = m[k] || v;
      else if (k.endsWith('Mult')) m[k] *= v;
      else if (m[k] !== undefined) m[k] += v;
    }
  }
  // Apply Player AI specialization bonuses if created!
  if (nation.aiCore && nation.aiCore.created && nation.aiCore.spec) {
    const sp = AI_SPECIALIZATIONS.find(s => s.id === nation.aiCore.spec);
    if (sp && sp.bonuses) {
      for (const [k, v] of Object.entries(sp.bonuses)) {
        if (k.endsWith('Mult')) m[k] *= v;
        else if (m[k] !== undefined) m[k] += v;
      }
    }
  }
  return m;
}

// Compute adjacency bonus for a building on a city's 16x12 grid
export function getBuildingAdjacencyMult(city, bObj) {
  const def = BUILDING_MAP[bObj.type];
  if (!def) return 1;
  let mult = 1;
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  let nearWater = false;
  let nearRoad = false;
  for (const [dx, dy] of dirs) {
    const nx = bObj.x + dx;
    const ny = bObj.y + dy;
    if (nx < 0 || ny < 0 || nx >= city.gridW || ny >= city.gridH) continue;
    const tile = city.grid[ny][nx];
    if (tile === 'water') nearWater = true;
    if (tile === 'road') nearRoad = true;
  }
  if (def.adjWaterBonus && nearWater) mult += def.adjWaterBonus;
  if (def.adjRoadBonus && nearRoad) mult += def.adjRoadBonus;
  // Building level upgrade bonus (+25% per level above 1)
  mult *= (1 + ((bObj.level || 1) - 1) * 0.25);
  return mult;
}

export function computeCityMetrics(city, nation, season) {
  const mods = getTechModifiers(nation);
  let popCap = 20;
  let jobs = 0;
  let happiness = 60 + mods.happyBonus - Math.round((nation.taxRate - 10) * 1.4);
  let pollution = 0;
  let education = 5;
  let medicine = 5 + mods.medBonus;
  let defense = 15 + mods.defBonus;
  const prod = {};
  const cons = {};
  for (const r of RESOURCES) { prod[r.id] = 0; cons[r.id] = 0; }

  // Base town hall production
  prod.gold += 18;
  prod.wood += 6;
  prod.food += 10;
  prod.science += 4;

  // Evaluate all completed buildings
  const activeBuildings = city.buildings.filter(b => b.buildLeft <= 0 && !b.damaged);
  for (const b of activeBuildings) {
    const def = BUILDING_MAP[b.type];
    if (!def) continue;
    const adj = getBuildingAdjacencyMult(city, b);
    const workerRatio = b.assignedWorkers !== undefined && def.workers > 0
      ? Math.min(1, b.assignedWorkers / def.workers)
      : 1;
    const eff = adj * (0.35 + 0.65 * workerRatio);

    if (def.popCap) popCap += Math.round(def.popCap * (1 + ((b.level || 1) - 1) * 0.2));
    if (def.workers) jobs += def.workers;
    if (def.happiness) happiness += def.happiness;
    if (def.pollution) pollution += def.pollution;
    if (def.education) education += def.education;
    if (def.medicine) medicine += def.medicine;
    if (def.defense) defense += Math.round(def.defense * (1 + ((b.level || 1) - 1) * 0.25));

    if (def.produces) {
      for (const [rk, rv] of Object.entries(def.produces)) {
        prod[rk] = (prod[rk] || 0) + rv * eff;
      }
    }
    if (def.consumes) {
      for (const [rk, rv] of Object.entries(def.consumes)) {
        cons[rk] = (cons[rk] || 0) + rv;
      }
    }
  }

  // Pollution impacts happiness (residential suffers from smog!)
  pollution = Math.max(0, Math.round(pollution * mods.pollutionMult));
  if (pollution > 15) happiness -= Math.round((pollution - 15) * 0.45);

  // Unemployment & crowding
  const pop = city.pop;
  const unemployed = Math.max(0, Math.floor(pop * 0.65) - jobs);
  if (unemployed > 18) happiness -= Math.min(15, Math.floor((unemployed - 18) / 6));
  if (pop > popCap) happiness -= 12;

  // Taxes + trade + tech multipliers
  const taxIncome = pop * (nation.taxRate / 10) * (1 + mods.taxBonus) * 1.4;
  prod.gold = Math.round((prod.gold + taxIncome) * mods.goldMult);
  prod.food = Math.round(prod.food * mods.foodMult * (season ? season.foodMult : 1));
  prod.wood = Math.round(prod.wood * mods.woodMult);
  prod.stone = Math.round(prod.stone * mods.stoneMult);
  prod.science = Math.round((prod.science + education * 0.45) * mods.sciMult);
  prod.power = Math.round(prod.power * mods.powerMult);
  prod.compute = Math.round(prod.compute * mods.computeMult);

  // Food consumption by population
  cons.food += Math.max(4, Math.round(pop * 0.32));

  happiness = Math.max(5, Math.min(100, Math.round(happiness)));

  return {
    popCap, jobs, unemployed, happiness, pollution, education, medicine, defense,
    prod, cons
  };
}

export function computeNationEconomy(state, nation) {
  const season = SEASONS[Math.floor((state.turn - 1) / 4) % 4];
  const net = {};
  const grossProd = {};
  const grossCons = {};
  for (const r of RESOURCES) { net[r.id] = 0; grossProd[r.id] = 0; grossCons[r.id] = 0; }

  let totalPop = 0, totalPopCap = 0, totalHappy = 0, totalPollution = 0, totalBuildings = 0;
  const myCities = state.cities.filter(c => c.ownerId === nation.id);

  for (const c of myCities) {
    const m = computeCityMetrics(c, nation, season);
    c.metrics = m;
    totalPop += c.pop;
    totalPopCap += m.popCap;
    totalHappy += m.happiness;
    totalPollution += m.pollution;
    totalBuildings += c.buildings.filter(b => b.buildLeft <= 0).length;
    for (const r of RESOURCES) {
      grossProd[r.id] += m.prod[r.id] || 0;
      grossCons[r.id] += m.cons[r.id] || 0;
    }
  }

  // World map captured mines & resource deposits
  for (const dep of state.world.deposits) {
    if (dep.ownerId === nation.id) {
      grossProd[dep.res] = (grossProd[dep.res] || 0) + dep.amount;
    }
  }

  // Trade agreements with AI nations
  const mods = getTechModifiers(nation);
  let tradeGold = 0;
  if (state.diplomacy) {
    for (const other of state.nations) {
      if (other.id === nation.id || !other.alive) continue;
      const rel = state.diplomacy[nation.id]?.[other.id];
      if (rel && rel.trade) tradeGold += Math.round(35 * nation.epoch * mods.tradeMult);
    }
  }
  grossProd.gold += tradeGold;

  // Army upkeep
  let upkeepGold = 0;
  const myArmies = state.armies.filter(a => a.ownerId === nation.id);
  for (const army of myArmies) {
    for (const s of army.stacks) {
      const u = UNIT_MAP[s.unitId];
      if (u) upkeepGold += Math.round(u.upkeep * s.count * 0.6);
    }
  }
  grossCons.gold += upkeepGold;

  for (const r of RESOURCES) {
    net[r.id] = Math.round(grossProd[r.id] - grossCons[r.id]);
  }

  return {
    net, grossProd, grossCons,
    totalPop: Math.round(totalPop),
    totalPopCap,
    avgHappy: myCities.length ? Math.round(totalHappy / myCities.length) : 50,
    totalPollution,
    totalBuildings,
    cityCount: myCities.length,
    tradeGold,
    upkeepGold
  };
}

export function applyNationTurnEconomy(state, nation) {
  const eco = computeNationEconomy(state, nation);
  nation.economy = eco;

  // Apply resource production chains (respecting deficits!)
  const deficits = [];
  for (const r of RESOURCES) {
    if (r.id === 'power') {
      // Electricity is grid capacity (net) rather than stockpiled infinitely
      nation.res.power = Math.max(0, eco.net.power);
      if (eco.net.power < 0) deficits.push('Энергия');
      continue;
    }
    const nextVal = (nation.res[r.id] || 0) + (eco.net[r.id] || 0);
    if (nextVal < 0) {
      nation.res[r.id] = 0;
      deficits.push(r.name);
    } else {
      nation.res[r.id] = Math.round(nextVal);
    }
  }

  // City construction queue progress & population growth / migration
  const myCities = state.cities.filter(c => c.ownerId === nation.id);
  for (const c of myCities) {
    // Advance construction timers (up to 2 concurrent builders)
    let activeBuilders = 0;
    for (const b of c.buildings) {
      if (b.buildLeft > 0 && activeBuilders < 2) {
        b.buildLeft--;
        activeBuilders++;
        if (b.buildLeft === 0 && nation.isHuman) {
          state.log.unshift(`В городе ${c.name} завершено строительство: ${BUILDING_MAP[b.type]?.name || b.type}.`);
        }
      }
    }
    // Population growth driven by food surplus, medicine, happiness
    const m = c.metrics;
    if (m) {
      const foodOk = eco.net.food >= 0;
      const growthRate = foodOk
        ? 0.04 + (m.happiness - 50) * 0.001 + m.medicine * 0.0008
        : -0.05;
      const delta = Math.max(-4, Math.min(18, Math.round(c.pop * growthRate)));
      c.pop = Math.max(8, Math.min(m.popCap, c.pop + delta));

      // Rebellion risk if happiness drops below 22
      if (m.happiness < 22 && Math.random() < 0.18 && nation.isHuman) {
        c.pop = Math.max(8, c.pop - 4);
        state.log.unshift(`⚠ Беспорядки в городе ${c.name}! Снизьте налоги или постройте культурные здания.`);
      }
    }
  }

  // Research progress
  if (nation.currentTech) {
    const t = TECH_MAP[nation.currentTech];
    if (t) {
      const sciGain = Math.max(6, eco.grossProd.science);
      nation.techProgress += sciGain;
      if (nation.techProgress >= t.cost) {
        nation.techs.push(t.id);
        nation.currentTech = null;
        nation.techProgress = 0;
        if (nation.isHuman) {
          state.log.unshift(`🔬 Технология изучена: «${t.name}»!`);
          if (t.effect?.revealMap) {
            state.world.fog.fill(2);
            state.log.unshift('🛰 Спутники полностью открыли карту мира!');
          }
        }
      }
    }
  }

  return { eco, deficits };
}

// Check if nation meets all requirements to advance to the next Epoch (cannot simply buy!)
export function checkEpochAdvance(state, nation) {
  const next=EPOCHS.find(e=>e.id===nation.epoch+1);
  if(!next?.req)return {canAdvance:false,next:null,missing:[],goals:[]};
  const owned=state.cities.filter(c=>c.ownerId===nation.id);
  const active=owned.flatMap(c=>c.buildings.filter(b=>b.buildLeft<=0 && !b.damaged));
  const population=owned.reduce((sum,c)=>sum+c.pop,0);
  const techs=new Set(nation.techs);
  const goals=[];
  function goal(label,have,need,kind,id){
    goals.push({label,have,need,kind,id,done:have>=need});
  }
  goal('Жители',population,next.req.minPop,'population');
  goal('Готовые постройки',active.length,next.req.minBuildings,'building');
  goal('Технологии',techs.size,next.req.minTechCount,'research');
  for(const id of next.req.techs){
    goal(TECH_MAP[id]?.name||id,Number(techs.has(id)),1,'research',id);
  }
  for(const id of projects[next.id]){
    goal(BUILDING_MAP[id].name,active.filter(b=>b.type===id).length,1,'project',id);
  }
  if(next.id===3){
    goal('Запас науки',nation.res.science||0,1000,'science');
    const trade=state.nations.some(n=>n.alive && n.id!==nation.id && state.diplomacy?.[nation.id]?.[n.id]?.trade);
    const markets=active.filter(b=>b.type==='market').length;
    goal('Торговый договор или два рынка',trade?2:markets,2,'trade');
  }
  const missing=goals.filter(g=>!g.done).map(g=>g.label+' '+g.have+'/'+g.need);
  return {canAdvance:!missing.length,next,missing,goals};
}

export function advanceNationEpoch(state, nation) {
  const chk = checkEpochAdvance(state, nation);
  if (!chk.canAdvance) return false;
  nation.epoch = chk.next.id;
  if (nation.isHuman) {
    state.log.unshift(`🏛 НОВАЯ ЭПОХА! Государство вступило в Эпоху ${nation.epoch}: «${chk.next.name}»!`);
    if (nation.epoch >= 2) unlockAchievement(state, 'epoch_2');
    if (nation.epoch >= 4) unlockAchievement(state, 'epoch_4');
    if (nation.epoch >= 8) unlockAchievement(state, 'epoch_8');
  }
  return true;
}

export function unlockAchievement(state, achId) {
  if (!state.achievements) state.achievements = [];
  if (!state.achievements.includes(achId)) {
    state.achievements.push(achId);
  }
}

// Check all 7 Victory Conditions!
export function checkVictoryConditions(state) {
  if (state.victory && !state.endlessMode) return state.victory;
  const p = state.nations[0];
  const eco = p.economy || computeNationEconomy(state, p);

  // Defeat check
  if (eco.cityCount === 0) {
    return { type: 'defeat', title: 'Падение Цивилизации', desc: 'Все ваши города захвачены. Ваша династия канула в лету.' };
  }

  // 1. Military Victory: control all rival capitals / eliminate all rivals
  const aliveRivals = state.nations.filter(n => !n.isHuman && n.alive && state.cities.some(c => c.ownerId === n.id));
  if (aliveRivals.length === 0 && state.nations.length > 1) {
    return { type: 'military', title: 'Военная Победа', desc: 'Все соперничающие государства покорены! Весь континент объединён под вашим знаменем.' };
  }

  // 2. Secret Precursor Story Ending: Universal AI + Precursor Cipher + Lore >= 2
  if (p.aiCore?.created && p.aiCore.spec === 'universal' && p.techs.includes('precursor_cipher') && (state.loreCount || 0) >= 2) {
    return { type: 'secret', title: 'Секретная концовка: Наследие Предтеч', desc: 'Вы расшифровали архив древней цивилизации и создали гармоничный Сверхразум «Этернум», разорвав цикл гибели империй!' };
  }

  // 3. Technological AI Victory: Created AI + Singularity Core built
  const hasSingularity = state.cities.some(c => c.ownerId === p.id && c.buildings.some(b => b.type === 'singularity_core' && b.buildLeft <= 0));
  if (p.aiCore?.created && hasSingularity) {
    return { type: 'ai', title: 'Технологическая Победа (Сингулярность)', desc: 'Ядро Сингулярности активировано! Ваш Искусственный Интеллект вывел цивилизацию за пределы человеческой истории.' };
  }

  // 4. Space Victory: Interstellar Ark + Spaceport
  const hasSpaceport = state.cities.some(c => c.ownerId === p.id && c.buildings.some(b => b.type === 'spaceport' && b.buildLeft <= 0));
  if (p.techs.includes('interstellar_ark') && hasSpaceport) {
    return { type: 'space', title: 'Космическая Победа', desc: 'Межзвёздный Ковчег стартовал с вашего космодрома! Ваша цивилизация покоряет галактику.' };
  }

  // 5. Scientific Victory: >= 95% of all technologies researched
  if (p.techs.length >= 96) {
    return { type: 'science', title: 'Научная Победа', desc: 'Ваши учёные постигли все тайны природы, материи и разума.' };
  }

  // 6. Economic Victory: Gold >= 50,000 + Post-Scarcity tech
  if (p.res.gold >= 50000 && p.techs.includes('post_scarcity')) {
    return { type: 'economic', title: 'Экономическая Победа', desc: 'Ваша финансовая империя и экономика изобилия стали центром всего мира.' };
  }

  // 7. Diplomatic Victory: Allied with all surviving AI nations (>= 2) in Epoch >= 5
  if (p.epoch >= 5 && aliveRivals.length >= 2) {
    const allAllied = aliveRivals.every(r => state.diplomacy[p.id]?.[r.id]?.alliance);
    if (allAllied) {
      return { type: 'diplomatic', title: 'Дипломатическая Победа', desc: 'Все державы мира объединились в Великий Союз под вашим мудрым лидерством!' };
    }
  }

  return null;
}
