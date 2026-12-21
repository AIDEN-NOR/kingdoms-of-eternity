// Kingdoms of Eternity v3 — Master Game Controller
// Ties together Global 2.5D Map, Interactive 16x12 City Builder, 104-Tech Tree,
// 8 Epochs, 65 Buildings, 52 Units, Hex Tactical Combat, Diplomacy, AI Core, Story Campaign & Saves.

import {CAPITAL,capitalStage} from '../../data/capital.js';
import {previewControls} from './panorama.js';
import { EPOCHS, RESOURCES, SEASONS } from '../../data/epochs.js';
import { BUILDINGS, BUILDING_MAP, BUILDING_CATEGORIES } from '../../data/buildings.js';
import { TECHS, TECH_MAP, TECH_BRANCHES } from '../../data/techs.js';
import { UNITS, UNIT_MAP } from '../../data/units.js';
import {
  ADVISORS, CAMPAIGN_EVENTS, RANDOM_EVENTS, AI_SPECIALIZATIONS, ACHIEVEMENTS, AI_PERSONALITIES
} from '../../data/story.js';
import {
  WTILE, createNewGameState, createCityGrid, revealPlayerFog, makeRng,
  saveToSlot, loadFromSlot, listSaveSlots, migrateSaveIfNeeded
} from '../engine/state.js';
import {
  computeNationEconomy, applyNationTurnEconomy, checkEpochAdvance,
  advanceNationEpoch, checkVictoryConditions, unlockAchievement, getTechModifiers
} from '../economy/economy.js';
import {
  setDiplomacyAction, runAINationsTurn, checkAICreationReqs, createPlayerAI,
  runPlayerAIDelegation, canAfford, spendRes, getNationMilitaryPower
} from '../ai/aiStates.js';
import * as THREE from '../../assets/vendor/three.module.js';
import {
  findWorldPath, renderMinimap
} from '../engine/worldRenderer.js';
import { World3DScene } from '../engine/world3D.js';
import { City3DScene } from '../engine/city3D.js';
import { Battle3DScene } from '../combat/battle3D.js';
import { TacticalBattle, BTILE } from '../combat/battle.js';
import { TechTreeView } from '../research/techTree.js';
import { SFX } from '../engine/audio.js';
import { TEX, initTextures } from '../engine/textures.js';

initTextures();

const $ = id => document.getElementById(id);
const canvas = $('mainCanvas');
const ctx = canvas.getContext('2d');

// True 3D WebGL Renderer (Three.js PBR + PCFSoftShadowMap + ACESFilmic Tone Mapping!)
const webglCanvas = $('webglCanvas');
const renderer3D = new THREE.WebGLRenderer({ canvas: webglCanvas, antialias: true, powerPreference: 'high-performance' });
renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer3D.shadowMap.enabled = true;
renderer3D.shadowMap.type = THREE.PCFSoftShadowMap;
renderer3D.toneMapping = THREE.ACESFilmicToneMapping;
renderer3D.toneMappingExposure = 1.15;

const world3D = new World3DScene(renderer3D);
const city3D = new City3DScene(renderer3D);
const battle3D = new Battle3DScene(renderer3D);

let state = null;
let view = 'menu'; // 'menu' | 'world' | 'city' | 'battle'
let battle = null;
let mapMode = 'political';
let selectedBuildCat = 'residential';
let cityTool = { mode: 'select', buildingId: null, movingObj: null };
let selectedCityBuildingId = null;

// World camera & pointer state
const cam = { x: 400, y: 200, zoom: 28 };
let hoverWorld = null;
let hoverCity = null;
let previewPath = [];
let dragging = false;
let dragMoved = false;
let dragStart = { x: 0, y: 0, cx: 0, cy: 0 };

const techTree = new TechTreeView($('techViewport'), (tid) => {
  if (!state) return;
  const p = state.nations[0];
  p.currentTech = tid;
  p.techProgress = 0;
  SFX.click();
  toast(`Выбрано исследование: «${TECH_MAP[tid].name}»`);
  techTree.render(p, $('techBranchFilter').value);
  updateTopHud();
  saveToSlot(state, 'auto');
});

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2800);
}

function resize() {
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W;
  canvas.height = H;
  renderer3D.setSize(W, H, false);
  world3D.resize(W, H);
  city3D.resize(W, H);
  battle3D.resize(W, H);
}
window.addEventListener('resize', resize);
resize();

function applyEraTheme() {
  if (!state) return;
  const ep = EPOCHS.find(e => e.id === state.nations[0].epoch) || EPOCHS[0];
  document.body.dataset.theme = ep.theme;
  SFX.setEpoch(ep.id);
}

function centerOnTile(wx, wy) {
  world3D.centerOn(wx, wy);
}

const preview=previewControls(city3D,()=>state.nations[0].color,()=>capitalStage(getActiveCity(),state.nations[0].epoch));
function switchView(nextView) {
  preview.close();
  view = nextView;
  $('topHud').style.display = (view === 'world' || view === 'city') ? 'flex' : 'none';
  $('worldBottomHud').style.display = view === 'world' ? 'flex' : 'none';
  $('cityHud').style.display = view === 'city' ? 'flex' : 'none';
  $('battleHud').style.display = view === 'battle' ? 'block' : 'none';
  $('btnViewWorld').classList.toggle('active', view === 'world');
  $('btnViewCity').classList.toggle('active', view === 'city');

  if (view === 'city') renderCitySidebar();
  if (view === 'world') updateWorldBottomHud();
  updateTopHud();
}

// ============================================================
// TOP RESOURCE BAR & WORLD HUD
// ============================================================
function updateTopHud() {
  if (!state) return;
  const p = state.nations[0];
  const eco = computeNationEconomy(state, p);
  p.economy = eco;
  const ep = EPOCHS.find(e => e.id === p.epoch) || EPOCHS[0];
  const season = SEASONS[Math.floor((state.turn - 1) / 4) % 4];

  const visibleRes = RESOURCES.filter(r => r.epoch <= p.epoch || (p.res[r.id] || 0) > 0 || (eco.net[r.id] || 0) !== 0);
  const chips = visibleRes.map(r => {
    const val = Math.round(p.res[r.id] || 0);
    const net = eco.net[r.id] || 0;
    const sign = net >= 0 ? `+${net}` : `${net}`;
    return `
      <div class="res-chip" title="${r.name}: ${val} (${sign}/ход)">
        <span class="res-dot" style="background:${r.color}"></span>
        <span>${r.short}: <strong>${val}</strong></span>
        <span class="res-net ${net < 0 ? 'neg' : ''}">${sign}</span>
      </div>
    `;
  }).join('');

  const curTech = p.currentTech ? `${TECH_MAP[p.currentTech].name} (${Math.round(p.techProgress)}/${TECH_MAP[p.currentTech].cost})` : 'Нет';
  $('resStrip').innerHTML = `
    <div class="res-chip" style="border-color:var(--accent)">
      <strong style="color:var(--accent)">Эп.${ep.id}: ${ep.name}</strong> · Ход ${state.turn} (${state.year} г., ${season.name})
    </div>
    ${chips}
    <div class="res-chip" title="Текущее исследование">🔬 ${curTech}</div>
  `;

  // Highlight Epoch button if ready to advance!
  const adv = checkEpochAdvance(state, p);
  $('btnOpenEpoch').classList.toggle('active', adv.canAdvance);
  $('btnOpenEpoch').textContent = adv.canAdvance ? 'Эпоха (ГОТОВО!)' : `Эпоха ${p.epoch}/8`;
}

function updateWorldBottomHud() {
  if (!state) return;
  const army = state.armies.find(a => a.id === state.selectedArmyId) || state.armies.find(a => a.ownerId === 'p0');
  if (army) {
    state.selectedArmyId = army.id;
    const stacksHtml = army.stacks.map(s => `<span class="stack-pill">${UNIT_MAP[s.unitId]?.name || s.unitId}: <strong>${s.count}</strong></span>`).join('');
    $('armyCard').innerHTML = `
      <h4>${army.name} · ${army.general} (Ур.${army.lvl || 1})</h4>
      <div class="army-meta">Очки хода: <strong>${army.mp}/${army.maxMp}</strong> · Координаты: (${army.x}, ${army.y})</div>
      <div class="stack-list">${stacksHtml}</div>
      <div style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap">
        <button class="btn" id="btnFocusArmy">К армии</button>
        <button class="btn" id="btnFoundColony">Основать город (300 зол, 60 древ)</button>
      </div>
    `;
    $('btnFocusArmy').onclick = () => centerOnTile(army.x, army.y);
    $('btnFoundColony').onclick = () => foundColonyAtArmy(army);
  }
  $('logBox').innerHTML = state.log.slice(0, 7).map(l => `<div>• ${l}</div>`).join('');
}

function foundColonyAtArmy(army) {
  const p = state.nations[0];
  if (p.res.gold < 300 || p.res.wood < 60) {
    toast('Нужно 300 золота и 60 древесины для основания нового города');
    return;
  }
  const tile = state.world.tiles[army.y * state.world.w + army.x];
  if (tile === WTILE.SEA || tile === WTILE.MOUNTAIN) {
    toast('Нельзя основать город в море или горах');
    return;
  }
  if (state.cities.some(c => Math.hypot(c.wx - army.x, c.wy - army.y) < 5)) {
    toast('Слишком близко к существующему городу (мин. 5 клеток)');
    return;
  }
  p.res.gold -= 300;
  p.res.wood -= 60;
  const rng = makeRng(state.seed + '_' + state.cities.length);
  const cg = createCityGrid(rng, false);
  const names = ['Новоград', 'Крепость Зари', 'Златополье', 'Северный Порт', 'Технополис', 'Аврора'];
  const cName = names[state.cities.length % names.length];
  const city = {
    id: 'city_p0_' + state.cities.length, ownerId: 'p0', name: cName,
    wx: army.x, wy: army.y, isCapital: false, pop: 15, ...cg
  };
  state.cities.push(city);
  state.activeCityId = city.id;
  revealPlayerFog(state);
  SFX.build();
  state.log.unshift(`Основан новый город: ${cName}!`);
  toast(`Основан город ${cName}!`);
  updateTopHud();
  updateWorldBottomHud();
  saveToSlot(state, 'auto');
}

// ============================================================
// INTERACTIVE CITY BUILDER LOGIC & SIDEBAR
// ============================================================
function getActiveCity() {
  const myCities = state.cities.filter(c => c.ownerId === 'p0');
  return myCities.find(c => c.id === state.activeCityId) || myCities[0];
}

function renderCitySidebar() {
  if (!state) return;
  const p = state.nations[0];
  const city = getActiveCity();
  if (!city) return;
  state.activeCityId = city.id;
  const m = city.metrics || computeNationEconomy(state, p) && city.metrics;

  const stage=capitalStage(city,p.epoch);
  $('btnCastle').textContent=CAPITAL[stage][0]+' · '+(stage<2?'Ратуша':'Войти в замок');
  $('btnCastle').title=CAPITAL[stage][1];
  $('cityTitle').textContent = `${city.name} (Нас. ${city.pop}/${m.popCap})`;

  // Switch between multiple owned cities
  const myCities = state.cities.filter(c => c.ownerId === 'p0');
  $('citySwitcher').innerHTML = myCities.length > 1
    ? myCities.map(c => `<button class="btn ${c.id === city.id ? 'active' : ''}" data-cid="${c.id}">${c.name}</button>`).join('')
    : '';
  $('citySwitcher').querySelectorAll('[data-cid]').forEach(btn => {
    btn.onclick = () => { state.activeCityId = btn.dataset.cid; selectedCityBuildingId = null; renderCitySidebar(); };
  });

  // Category tabs
  $('buildCatTabs').innerHTML = BUILDING_CATEGORIES.map(cat =>
    `<button class="btn ${cat.id === selectedBuildCat ? 'active' : ''}" data-cat="${cat.id}">${cat.name}</button>`
  ).join('');
  $('buildCatTabs').querySelectorAll('[data-cat]').forEach(btn => {
    btn.onclick = () => { selectedBuildCat = btn.dataset.cat; renderCitySidebar(); };
  });

  // Building catalog for selected category
  const list = BUILDINGS.filter(b => b.cat === selectedBuildCat);
  $('buildCatalog').innerHTML = list.map(b => {
    const unlocked = b.epoch <= p.epoch && (!b.reqTech || p.techs.includes(b.reqTech));
    const affordable = canAfford(p.res, b.cost);
    const sel = cityTool.mode === 'build' && cityTool.buildingId === b.id;
    const costStr = Object.entries(b.cost).map(([k, v]) => `${RESOURCES.find(r => r.id === k)?.short || k}: ${v}`).join(' · ');
    const lockMsg = !unlocked ? ` (Треб: Эп.${b.epoch}${b.reqTech ? ', ' + (TECH_MAP[b.reqTech]?.name || b.reqTech) : ''})` : '';
    return `
      <div class="build-item ${sel ? 'selected' : ''} ${!unlocked ? 'locked' : ''}" data-bid="${b.id}">
        <strong>${b.name}${lockMsg}</strong>
        <div class="b-cost" style="color:${affordable ? '#d5e6d8' : '#ff998f'}">${costStr}</div>
        <div class="b-desc">${b.desc}</div>
      </div>
    `;
  }).join('');

  $('buildCatalog').querySelectorAll('[data-bid]').forEach(el => {
    el.onclick = () => {
      const b = BUILDING_MAP[el.dataset.bid];
      const unlocked = b.epoch <= p.epoch && (!b.reqTech || p.techs.includes(b.reqTech));
      if (!unlocked) { toast(`Здание «${b.name}» ещё не открыто`); return; }
      cityTool = { mode: 'build', buildingId: b.id, movingObj: null };
      updateCityToolButtons();
      renderCitySidebar();
      toast(`Выберите свободную клетку на сетке города для постройки «${b.name}»`);
    };
  });

  // Right sidebar stats
  $('cityStatsGrid').innerHTML = `
    <div class="stat-cell">Население: <strong>${city.pop}/${m.popCap}</strong></div>
    <div class="stat-cell">Счастье: <strong style="color:${m.happiness < 40 ? 'var(--bad)' : 'var(--good)'}">${m.happiness}%</strong></div>
    <div class="stat-cell">Рабочие места: <strong>${m.jobs}</strong></div>
    <div class="stat-cell">Загрязнение: <strong style="color:${m.pollution > 25 ? 'var(--bad)' : '#ddd'}">${m.pollution}</strong></div>
    <div class="stat-cell">Образование: <strong>${m.education}</strong></div>
    <div class="stat-cell">Медицина: <strong>${m.medicine}</strong></div>
    <div class="stat-cell">Оборона: <strong>${m.defense}</strong></div>
    <div class="stat-cell">Очередь: <strong>${city.buildings.filter(b => b.buildLeft > 0).length}</strong></div>
  `;

  $('taxSlider').value = p.taxRate;
  $('taxVal').textContent = `${p.taxRate}%`;

  // Selected building inspector (Upgrade / Workers / Demolish)
  const sb = city.buildings.find(b => b.id === selectedCityBuildingId);
  if (sb) {
    const def = BUILDING_MAP[sb.type];
    const upgCost = Math.round((def.cost.gold || 100) * (sb.level || 1) * 1.2);
    $('selectedBuildingPanel').innerHTML = `
      <strong style="color:var(--accent)">${def.name} (Ур. ${sb.level || 1})</strong>
      <div style="color:var(--muted);margin:3px 0">${sb.buildLeft > 0 ? `Строится (ост. ${sb.buildLeft} х.)` : def.desc}</div>
      ${def.workers > 0 ? `<div style="margin:4px 0">Рабочие: <strong>${sb.assignedWorkers ?? def.workers}/${def.workers}</strong> <button class="btn" id="btnWMinus" style="padding:1px 6px">-</button> <button class="btn" id="btnWPlus" style="padding:1px 6px">+</button></div>` : ''}
      <div style="display:flex;gap:5px;margin-top:5px">
        <button class="btn primary" id="btnUpgB" ${sb.buildLeft > 0 || p.res.gold < upgCost ? 'disabled' : ''}>Улучшить (${upgCost} зол)</button>
        <button class="btn danger" id="btnDelB">Снести</button>
      </div>
    `;
    if ($('btnWMinus')) $('btnWMinus').onclick = () => { sb.assignedWorkers = Math.max(0, (sb.assignedWorkers ?? def.workers) - 1); updateTopHud(); renderCitySidebar(); };
    if ($('btnWPlus')) $('btnWPlus').onclick = () => { sb.assignedWorkers = Math.min(def.workers, (sb.assignedWorkers ?? def.workers) + 1); updateTopHud(); renderCitySidebar(); };
    $('btnUpgB').onclick = () => {
      if (p.res.gold < upgCost) return;
      p.res.gold -= upgCost;
      sb.level = (sb.level || 1) + 1;
      SFX.build();
      toast(`${def.name} улучшено до Ур. ${sb.level}!`);
      updateTopHud(); renderCitySidebar(); saveToSlot(state, 'auto');
    };
    $('btnDelB').onclick = () => {
      city.buildings = city.buildings.filter(x => x.id !== sb.id);
      selectedCityBuildingId = null;
      SFX.click();
      updateTopHud(); renderCitySidebar();
    };
  } else {
    $('selectedBuildingPanel').textContent = 'Кликните по зданию на сетке города, чтобы улучшить его или назначить рабочих.';
  }

  // Unit recruitment list (all unlocked units across current & past epochs)
  const availUnits = UNITS.filter(u => u.epoch <= p.epoch && (!u.reqTech || p.techs.includes(u.reqTech)));
  $('unitRecruitList').innerHTML = availUnits.reverse().map(u => {
    const costStr = Object.entries(u.cost).map(([k, v]) => `${RESOURCES.find(r => r.id === k)?.short || k}:${v}`).join(' ');
    const ok = canAfford(p.res, u.cost);
    return `
      <div class="build-item" data-uid="${u.id}">
        <strong>${u.name} (Эп.${u.epoch})</strong>
        <div class="b-cost">ОЗ ${u.hp} · Атк ${u.atk} · Защ ${u.def} · Дал ${u.range} · ${costStr}</div>
        <div class="b-desc">${u.ability} · ${ok ? 'Нажмите для найма (+3)' : 'Недостаточно ресурсов'}</div>
      </div>
    `;
  }).join('');

  $('unitRecruitList').querySelectorAll('[data-uid]').forEach(el => {
    el.onclick = () => recruitUnitInCity(city, el.dataset.uid);
  });
}

function recruitUnitInCity(city, unitId) {
  const p = state.nations[0];
  const u = UNIT_MAP[unitId];
  if (!u || !canAfford(p.res, u.cost)) { toast('Недостаточно ресурсов для найма'); return; }
  let army = state.armies.find(a => a.ownerId === 'p0');
  if (!army) {
    army = { id: 'army_p0_' + state.turn, ownerId: 'p0', name: 'Армия Империи', general: p.ruler, lvl: 1, xp: 0, x: city.wx, y: city.wy, mp: 7, maxMp: 7, stacks: [] };
    state.armies.push(army);
    state.selectedArmyId = army.id;
  }
  const slot = army.stacks.find(s => s.unitId === unitId);
  if (!slot && army.stacks.length >= 5) { toast('В армии максимум 5 слотов отрядов'); return; }
  spendRes(p.res, u.cost);
  if (slot) slot.count += 3;
  else army.stacks.push({ unitId, count: 3 });
  SFX.gold();
  toast(`Нанято: ${u.name} (+3) в армию ${army.name}`);
  updateTopHud();
  renderCitySidebar();
  saveToSlot(state, 'auto');
}

function updateCityToolButtons() {
  $('toolSelect').classList.toggle('active', cityTool.mode === 'select');
  $('toolRoad').classList.toggle('active', cityTool.mode === 'road');
  $('toolMove').classList.toggle('active', cityTool.mode === 'move');
  $('toolDemolish').classList.toggle('active', cityTool.mode === 'demolish');
}

function handleCityGridClick(gx, gy) {
  const city = getActiveCity();
  const p = state.nations[0];
  if (!city) return;
  const existing = city.buildings.find(b => b.x === gx && b.y === gy);
  const tile = city.grid[gy][gx];

  if (cityTool.mode === 'road') {
    if (tile !== 'grass' || existing) { toast('Дорогу можно класть только на свободную землю'); return; }
    if (p.res.stone < 5) { toast('Нужно 5 камня для участка дороги'); return; }
    p.res.stone -= 5;
    city.grid[gy][gx] = 'road';
    SFX.build();
    updateTopHud();
    saveToSlot(state, 'auto');
    return;
  }

  if (cityTool.mode === 'demolish') {
    if (existing) {
      city.buildings = city.buildings.filter(b => b.id !== existing.id);
      SFX.click();
      toast('Постройка снесена');
      updateTopHud(); renderCitySidebar();
    } else if (tile === 'road') {
      city.grid[gy][gx] = 'grass';
      SFX.click();
    }
    return;
  }

  if (cityTool.mode === 'move') {
    if (!cityTool.movingObj && existing) {
      cityTool.movingObj = existing;
      toast(`Перемещение «${BUILDING_MAP[existing.type].name}» — кликните по пустой клетке`);
    } else if (cityTool.movingObj && !existing && tile === 'grass') {
      cityTool.movingObj.x = gx;
      cityTool.movingObj.y = gy;
      cityTool.movingObj = null;
      SFX.build();
      toast('Здание перемещено!');
      updateTopHud();
    }
    return;
  }

  if (cityTool.mode === 'build' && cityTool.buildingId) {
    if (tile !== 'grass' || existing) { toast('Клетка занята или недоступна'); return; }
    const def = BUILDING_MAP[cityTool.buildingId];
    if (!canAfford(p.res, def.cost)) { toast('Недостаточно ресурсов'); return; }
    spendRes(p.res, def.cost);
    const nb = {
      id: 'b_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      type: def.id, x: gx, y: gy, level: 1,
      buildLeft: def.epoch >= 6 ? 3 : 2,
      assignedWorkers: def.workers || 0
    };
    city.buildings.push(nb);
    selectedCityBuildingId = nb.id;
    unlockAchievement(state, 'first_building');
    SFX.build();
    toast(`Заложено строительство: ${def.name} (${nb.buildLeft} хода)`);
    updateTopHud();
    renderCitySidebar();
    saveToSlot(state, 'auto');
    return;
  }

  // Default select mode
  selectedCityBuildingId = existing ? existing.id : null;
  renderCitySidebar();
}

// ============================================================
// WORLD MAP MOVEMENT, ENCOUNTERS & TURN EXECUTION
// ============================================================
function handleWorldClick(wx, wy) {
  if (!state || state.world.fog[wy * state.world.w + wx] === 0) return;

  // Clicking own city enters City Builder!
  const ownCity = state.cities.find(c => c.ownerId === 'p0' && c.wx === wx && c.wy === wy);
  if (ownCity) {
    state.activeCityId = ownCity.id;
    switchView('city');
    return;
  }

  const army = state.armies.find(a => a.id === state.selectedArmyId);
  if (!army) return;
  const hasNaval = state.nations[0].techs.includes('shipbuilding');
  const path = findWorldPath(state, army.x, army.y, wx, wy, hasNaval);
  if (!path.length) { toast('Сюда нет пути'); return; }

  for (const step of path) {
    const t = state.world.tiles[step.y * state.world.w + step.x];
    const cost = (t === WTILE.FOREST || t === WTILE.HILLS || t === WTILE.SWAMP || t === WTILE.RIVER) ? 2 : 1;
    if (army.mp < cost) { toast('Очки хода исчерпаны — нажмите «Следующий ход»'); break; }
    army.mp -= cost;
    army.x = step.x;
    army.y = step.y;
    revealPlayerFog(state);
    SFX.click();

    if (checkArmyEncounter(army)) break;
  }

  previewPath = [];
  updateTopHud();
  updateWorldBottomHud();
  saveToSlot(state, 'auto');
}

function checkArmyEncounter(army) {
  const p = state.nations[0];

  // 1. Capture resource deposit
  const dep = state.world.deposits.find(d => d.x === army.x && d.y === army.y && d.ownerId !== 'p0');
  if (dep) {
    dep.ownerId = 'p0';
    SFX.gold();
    state.log.unshift(`Захвачено месторождение: ${dep.name} (+${dep.amount}/ход).`);
    toast(`Захвачено: ${dep.name}!`);
  }

  // 2. Explore Ancient Precursor Ruins / Dungeon
  const lm = state.world.landmarks.find(l => !l.visited && l.x === army.x && l.y === army.y);
  if (lm) {
    lm.visited = true;
    p.res.gold += lm.rewardGold;
    p.res.science += lm.rewardSci;
    state.loreCount = (state.loreCount || 0) + 1;
    SFX.epochFanfare();
    state.log.unshift(`Исследованы ${lm.name}: +${lm.rewardGold} золота, +${lm.rewardSci} науки!`);
    toast(`${lm.name}: +${lm.rewardGold} зол, +${lm.rewardSci} науки!`);
  }

  // 3. Enemy Army
  const enemyArmy = state.armies.find(a => a.ownerId !== 'p0' && a.x === army.x && a.y === army.y);
  if (enemyArmy) {
    const enemyNation = state.nations.find(n => n.id === enemyArmy.ownerId);
    const rel = state.diplomacy.p0?.[enemyNation.id];
    if (rel && !rel.war) setDiplomacyAction(state, 'p0', enemyNation.id, 'war');
    launchBattle({ type: 'field', playerArmy: army, enemyArmy, enemyNation });
    return true;
  }

  // 4. Neutral or Enemy City Siege!
  const city = state.cities.find(c => c.ownerId !== 'p0' && c.wx === army.x && c.wy === army.y);
  if (city) {
    const enemyNation = city.ownerId ? state.nations.find(n => n.id === city.ownerId) : null;
    if (enemyNation && state.diplomacy.p0?.[enemyNation.id] && !state.diplomacy.p0[enemyNation.id].war) {
      setDiplomacyAction(state, 'p0', enemyNation.id, 'war');
    }
    const garrison = city.garrison || [{ unitId: 'spearman', count: 8 }, { unitId: 'archer', count: 5 }];
    launchBattle({ type: 'siege', playerArmy: army, city, enemyStacks: garrison, enemyNation });
    return true;
  }

  return false;
}

function endTurn() {
  if (!state || view === 'battle') return;
  SFX.click();
  state.turn++;
  const ep = state.nations[0].epoch;
  state.year += ep <= 2 ? 12 : ep <= 4 ? 5 : 2;

  const p = state.nations[0];
  const stages=new Map(state.cities.filter(c=>c.ownerId===p.id).map(c=>[c,capitalStage(c,p.epoch)]));
  const { deficits } = applyNationTurnEconomy(state, p);
  for(const [city,previous] of stages){
    const stage=capitalStage(city,p.epoch);
    if(stage>previous){
      const line=city.name+' · '+CAPITAL[stage][1];
      state.log.unshift(line);
      toast(line);
    }
  }
  runPlayerAIDelegation(state, p);

  // Refresh player armies
  const mods = getTechModifiers(p);
  for (const a of state.armies) {
    if (a.ownerId === 'p0') {
      a.maxMp = 7 + mods.mapMove;
      a.mp = a.maxMp;
    }
  }

  // Run AI nations
  const battleStarted = runAINationsTurn(state, (eng) => {
    launchBattle({
      type: eng.type,
      playerArmy: eng.playerArmy || state.armies.find(a => a.ownerId === 'p0'),
      city: eng.city,
      enemyArmy: eng.enemyArmy,
      enemyNation: eng.enemyNation
    });
  });

  if (battleStarted) return;

  if (deficits.length) toast(`Дефицит ресурсов: ${deficits.join(', ')}`);

  // Story Campaign & Random Events
  checkStoryEvents();

  // Check Victory Conditions
  const vic = checkVictoryConditions(state);
  if (vic && !state.victory) {
    state.victory = vic;
    openVictoryModal(vic);
  }

  updateTopHud();
  if (view === 'city') renderCitySidebar();
  else updateWorldBottomHud();
  saveToSlot(state, 'auto');
}

function checkStoryEvents() {
  if (!state) return;
  const p = state.nations[0];
  if (state.mode === 'campaign') {
    for (const ev of CAMPAIGN_EVENTS) {
      if (state.triggeredEvents.includes(ev.id)) continue;
      const built=ev.trigger.project && state.cities.some(c=>c.ownerId===p.id &&
        c.buildings.some(b=>b.type===ev.trigger.project && !b.buildLeft && !b.damaged));
      if (built || (ev.trigger.turn && state.turn >= ev.trigger.turn) || (ev.trigger.epoch && p.epoch >= ev.trigger.epoch)) {
        state.triggeredEvents.push(ev.id);
        openEventModal(ev);
        return;
      }
    }
  }
  if (state.turn > 3 && state.turn % 7 === 0) {
    const rndEv = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    openEventModal(rndEv);
  }
}

// ============================================================
// TACTICAL HEX BATTLE LAUNCH & HUD
// ============================================================
function launchBattle(ctxInfo) {
  const p = state.nations[0];
  const playerStacks = ctxInfo.type === 'defense'
    ? (ctxInfo.city.garrison || [{ unitId: 'spearman', count: 8 }])
    : ctxInfo.playerArmy.stacks;
  const enemyStacks = ctxInfo.enemyStacks || ctxInfo.enemyArmy.stacks;

  switchView('battle');
  battle = new TacticalBattle({
    state,
    playerNation: p,
    playerStacks,
    enemyNation: ctxInfo.enemyNation,
    enemyStacks,
    context: ctxInfo,
    onEnd: handleBattleFinish
  });
  battle3D.attachBattle(battle);
  battle.onStateChange = renderBattleHud;
  renderBattleHud(battle);
}

function renderBattleHud(b) {
  if (!b) return;
  const order = [b.activeUnit, ...b.queue].filter(u => u && u.count > 0).slice(0, 10);
  const mid = Math.ceil(order.length / 2);
  const slotHtml = (u) => {
    const act = u === b.activeUnit ? 'active' : '';
    const img = TEX.portraits[u.unitId] || '';
    return `
      <div class="hex-slot ${u.side} ${act}" title="${UNIT_MAP[u.unitId]?.name} (${u.count})">
        <div class="hex-frame"><img src="${img}" alt="" /></div>
        <div class="hex-count">${u.count}</div>
      </div>
    `;
  };
  $('battleTop').innerHTML =
    order.slice(0, mid).map(slotHtml).join('') +
    `<div class="hex-round"><span>РАУНД</span><strong>${b.round}</strong></div>` +
    order.slice(mid).map(slotHtml).join('');

  const u = b.activeUnit;
  const isP = u && u.side === 'player' && !b.autoBattle;
  const def = u ? UNIT_MAP[u.unitId] : null;
  const hpPct = u ? Math.round((u.hp / u.maxHp) * 100) : 100;
  const totHp = u ? (u.count - 1) * u.maxHp + u.hp : 0;
  const maxTot = u ? u.startCount * u.maxHp : 0;
  $('battleControls').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:4px">
      <button class="btn" id="bWait" ${isP ? '' : 'disabled'}>Ждать</button>
      <button class="btn" id="bDef" ${isP ? '' : 'disabled'}>Оборона</button>
    </div>
    <div class="active-unit-center">
      <div class="active-portrait-wrap">
        <img src="${u ? (TEX.portraits[u.unitId] || '') : ''}" alt="" />
        <div class="active-hp-bar"><div class="active-hp-fill" style="width:${hpPct}%"></div><span>${totHp}/${maxTot}</span></div>
      </div>
      <div class="active-unit-name">${def ? `${def.name} (${u.count})` : ''}</div>
    </div>
    <div style="display:flex;flex-direction:column;gap:4px">
      <button class="btn primary ${b.autoBattle ? 'active' : ''}" id="bAuto">Автобой</button>
      <button class="btn danger" id="bRetreat">Отступить</button>
    </div>
  `;
  $('bWait').onclick = () => b.wait();
  $('bDef').onclick = () => b.defend();
  $('bAuto').onclick = () => {
    b.autoBattle = !b.autoBattle;
    renderBattleHud(b);
    if (b.autoBattle && b.activeUnit?.side === 'player' && !b.busy) { b.busy = true; b.runAI(b.activeUnit); }
  };
  $('bRetreat').onclick = () => {
    b.finished = true;
    const surv = b.units.filter(x => x.side === 'player' && x.count > 0).map(x => ({ unitId: x.unitId, count: x.count }));
    handleBattleFinish({ win: false, survivors: surv, context: b.context });
  };
}

function handleBattleFinish({ win, survivors, context }) {
  const p = state.nations[0];
  if (context.playerArmy) {
    context.playerArmy.stacks = survivors.length ? survivors : [{ unitId: 'militia', count: 5 }];
  }

  if (win) {
    unlockAchievement(state, 'first_victory');
    if (context.playerArmy) context.playerArmy.lvl = (context.playerArmy.lvl || 1) + 1;
    if (context.type === 'siege' && context.city) {
      context.city.ownerId = 'p0';
      context.city.garrison = [{ unitId: 'spearman', count: 6 }];
      unlockAchievement(state, 'conqueror');
      revealPlayerFog(state);
      state.log.unshift(`🏆 Город ${context.city.name} захвачен и присоединён к вашей империи!`);
      toast(`Город ${context.city.name} захвачен!`);
    } else if (context.enemyArmy) {
      state.armies = state.armies.filter(a => a.id !== context.enemyArmy.id);
      p.res.gold += 280;
      state.log.unshift('🏆 Победа в сражении! Захвачены трофеи (+280 золота).');
      toast('Победа в сражении! +280 золота');
    }
  } else {
    const cap = state.cities.find(c => c.ownerId === 'p0');
    if (cap && context.playerArmy) { context.playerArmy.x = cap.wx; context.playerArmy.y = cap.wy; }
    state.log.unshift('Поражение! Армия отступила к столице.');
    toast('Армия отступила к столице');
  }

  battle = null;
  switchView('world');
  const vic = checkVictoryConditions(state);
  if (vic && !state.victory) { state.victory = vic; openVictoryModal(vic); }
  saveToSlot(state, 'auto');
}

// ============================================================
// MODALS: EPOCH, DIPLOMACY, AI CORE, STORY, SAVES, ENCYCLOPEDIA
// ============================================================
function openModal(html) {
  $('infoModalBox').innerHTML = html;
  $('infoModal').classList.add('open');
  const close = $('infoModalBox').querySelector('.close-info');
  if (close) close.onclick = () => $('infoModal').classList.remove('open');
}

function openCastle() {
  const city = getActiveCity();
  if (!city) return;
  openModal(`
    <div class="castle-title"><h2 id="castleName"></h2>
      <button class="btn close-info">Вернуться в город</button>
    </div>
    <div class="castle-rooms">
      <img src="./assets/blender/halls.jpg" alt="Библиотека слева, тронный зал в центре, оружейная справа">
      <button class="btn" id="roomLibrary">Библиотека<small>Технологии</small></button>
      <button class="btn" id="roomThrone">Тронный зал<small>Дипломатия</small></button>
      <button class="btn" id="roomArmory">Оружейная<small>Найм войск</small></button>
    </div>
    <div id="castleRoster"></div>`);
  const stage=capitalStage(city,state.nations[0].epoch);
  $('castleName').textContent = city.name+' · '+CAPITAL[stage][0];
  $('castleRoster').textContent = CAPITAL[stage][1];
  $('roomLibrary').onclick = () => {
    $('infoModal').classList.remove('open');
    $('btnOpenTech').click();
  };
  $('roomThrone').onclick = openDiplomacyModal;
  $('roomArmory').onclick = () => {
    const roster=$('castleRoster');
    roster.innerHTML=$('unitRecruitList').innerHTML;
    roster.querySelectorAll('[data-uid]').forEach(el=>{
      el.onclick=()=>{
        recruitUnitInCity(city,el.dataset.uid);
        $('roomArmory').click();
      };
    });
    roster.scrollIntoView({block:'nearest'});
  };
}
$('btnCastle').onclick=openCastle;

function focusGoal(goal,p){
  $('infoModal').classList.remove('open');
  if(goal.kind==='trade')return openDiplomacyModal();
  const project=goal.kind==='project'?BUILDING_MAP[goal.id]:null;
  if(goal.kind==='research'||(project?.reqTech && !p.techs.includes(project.reqTech))){
    // Guide the player to the first researchable prerequisite, preserving current research.
    let tech=TECH_MAP[project?.reqTech||goal.id];
    while(tech){
      const prerequisite=tech.req.find(id=>!p.techs.includes(id));
      if(!prerequisite)break;
      tech=TECH_MAP[prerequisite];
    }
    $('techBranchFilter').value='all';
    $('btnOpenTech').click();
    if(tech){
      techTree.panX=techTree.el.clientWidth/2-(tech.x+100)*techTree.zoom;
      techTree.panY=techTree.el.clientHeight/2-(tech.y+45)*techTree.zoom;
      techTree.applyTransform();
      techTree.el.querySelector(`[data-tid="${tech.id}"]`)?.classList.add('goal-focus');
    }
    return;
  }
  selectedBuildCat=project?.cat || (goal.kind==='science'?'science':'residential');
  cityTool={mode:'select',buildingId:null,movingObj:null};
  updateCityToolButtons();
  switchView('city');
  if(project){
    const item=$('buildCatalog').querySelector(`[data-bid="${project.id}"]`);
    item?.scrollIntoView({block:'center'});
    item?.classList.add('goal-focus');
  }
}

function openEpochModal() {
  const p = state.nations[0];
  const chk = checkEpochAdvance(state, p);
  const rows = EPOCHS.map(e => `
    <div class="dip-row" style="border-color:${e.id === p.epoch ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}">
      <div>
        <strong style="color:${e.id <= p.epoch ? 'var(--accent)' : 'var(--muted)'}">Эпоха ${e.id}: ${e.name} (${e.years})</strong>
        <div style="font-size:12px;color:var(--muted)">${e.desc}</div>
      </div>
      <span>${e.id < p.epoch ? 'Пройдена' : e.id === p.epoch ? 'Текущая' : 'Будущая'}</span>
    </div>
  `).join('');

  const nextHtml = chk.next ? `
    <div style="background:rgba(0,0,0,0.45);padding:12px;border-radius:6px;border:1px solid var(--border);margin-bottom:12px">
      <strong style="color:var(--accent)">Переход в Эпоху ${chk.next.id}: ${chk.next.name}</strong>
      <div class="era-goals">${chk.goals.map((g,index)=>{
        const req=g.kind==='project' && BUILDING_MAP[g.id].reqTech;
        const hint=req && !g.done && !p.techs.includes(req)?'<small>Исследуйте «'+TECH_MAP[req].name+'»</small>':'';
        const action=g.done?'':`<button data-goal="${index}" aria-label="Открыть — ${g.label}">↗</button>`;
        return `<div class="${g.done?'met':''}">${action}<b>${g.done?'✓':g.have+'/'+g.need}</b>${g.label}${hint}</div>`;
      }).join('')}</div>
      <button class="btn primary" id="btnDoEpoch" ${chk.canAdvance ? '' : 'disabled'}>Перейти в Эпоху ${chk.next.id}</button>
    </div>
  ` : '<div style="margin-bottom:12px;color:var(--cyan)">Вы достигли вершины истории — Эпохи Искусственного Интеллекта!</div>';

  openModal(`
    <div class="modal-head"><h2>Эпохи развития цивилизации</h2><button class="btn close-info">Закрыть</button></div>
    ${nextHtml}
    ${rows}
  `);

  $('infoModalBox').querySelectorAll('[data-goal]').forEach(button=>{
    button.onclick=()=>focusGoal(chk.goals[Number(button.dataset.goal)],p);
  });
  if ($('btnDoEpoch')) {
    $('btnDoEpoch').onclick = () => {
      if (advanceNationEpoch(state, p)) {
        applyEraTheme();
        SFX.epochFanfare();
        $('infoModal').classList.remove('open');
        switchView('city');
        const stage=capitalStage(getActiveCity(),p.epoch);
        toast(CAPITAL[stage].join(' — '));
        checkStoryEvents();
        saveToSlot(state, 'auto');
      }
    };
  }
}

function openDiplomacyModal() {
  const p = state.nations[0];
  const myPow = getNationMilitaryPower(state, 'p0');
  const rows = state.nations.filter(n => !n.isHuman && n.alive).map(n => {
    const rel = state.diplomacy.p0[n.id];
    const pers = AI_PERSONALITIES.find(x => x.id === n.personality);
    const pow = getNationMilitaryPower(state, n.id);
    const status = rel.war ? '⚔ ВОЙНА' : rel.alliance ? '🛡 СОЮЗ' : rel.trade ? '🤝 ТОРГОВЛЯ' : 'Нейтралитет';
    return `
      <div class="dip-row">
        <div>
          <strong style="color:${n.color}">${n.name}</strong> · ${n.ruler} (${pers?.name || ''})
          <div style="font-size:12px;color:var(--muted)">Эпоха ${n.epoch} · Отношения: <strong>${rel.relation}/100</strong> · Статус: <strong>${status}</strong> · Мощь: ${pow} (ваша: ${myPow})</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${rel.war
            ? `<button class="btn primary" data-dip="${n.id}:peace">Мир</button>`
            : `<button class="btn danger" data-dip="${n.id}:war">Война</button>
               <button class="btn" data-dip="${n.id}:trade" ${rel.trade ? 'disabled' : ''}>Торговля</button>
               <button class="btn" data-dip="${n.id}:alliance" ${rel.alliance ? 'disabled' : ''}>Союз</button>
               <button class="btn" data-dip="${n.id}:gift">Дар (200 зол)</button>
               <button class="btn" data-dip="${n.id}:tribute">Дань</button>`}
        </div>
      </div>
    `;
  }).join('');

  openModal(`
    <div class="modal-head"><h2>Дипломатия и Международная политика</h2><button class="btn close-info">Закрыть</button></div>
    ${rows || '<p>Все остальные государства покорены!</p>'}
  `);

  $('infoModalBox').querySelectorAll('[data-dip]').forEach(btn => {
    btn.onclick = () => {
      const [nid, act] = btn.dataset.dip.split(':');
      const res = setDiplomacyAction(state, 'p0', nid, act);
      toast(res.msg);
      updateTopHud();
      openDiplomacyModal();
      saveToSlot(state, 'auto');
    };
  });
}

function openAICoreModal() {
  const p = state.nations[0];
  if (p.aiCore?.created) {
    const del = p.aiCore.delegation;
    openModal(`
      <div class="modal-head"><h2>Искусственный Интеллект · ${p.aiCore.name}</h2><button class="btn close-info">Закрыть</button></div>
      <p style="margin-bottom:14px;color:var(--cyan)">Ваш ИИ активен и усиливает государство. Вы можете делегировать ему управление рутинными задачами:</p>
      <div class="dip-row">
        <span>Автоматическое регулирование налогов (баланс счастья и казны)</span>
        <button class="btn ${del.autoTax ? 'active' : ''}" id="togTax">${del.autoTax ? 'ВКЛ' : 'ВЫКЛ'}</button>
      </div>
      <div class="dip-row">
        <span>Автовыбор научных исследований</span>
        <button class="btn ${del.autoResearch ? 'active' : ''}" id="togRes">${del.autoResearch ? 'ВКЛ' : 'ВЫКЛ'}</button>
      </div>
      <div class="dip-row">
        <span>Автостроительство футуристических зданий в городах</span>
        <button class="btn ${del.autoBuild ? 'active' : ''}" id="togBld">${del.autoBuild ? 'ВКЛ' : 'ВЫКЛ'}</button>
      </div>
    `);
    $('togTax').onclick = () => { del.autoTax = !del.autoTax; openAICoreModal(); };
    $('togRes').onclick = () => { del.autoResearch = !del.autoResearch; openAICoreModal(); };
    $('togBld').onclick = () => { del.autoBuild = !del.autoBuild; openAICoreModal(); };
    return;
  }

  const req = checkAICreationReqs(state, p);
  const checksHtml = req.checks.map(c => `<div style="margin:4px 0;color:${c.ok ? 'var(--good)' : '#ffaba3'}">${c.ok ? '✓' : '✗'} ${c.label}</div>`).join('');
  const specsHtml = AI_SPECIALIZATIONS.map(sp => `
    <div class="dip-row">
      <div><strong>${sp.name}</strong><div style="font-size:12px;color:var(--muted)">${sp.desc}</div></div>
      <button class="btn primary" data-aispec="${sp.id}" ${req.ready ? '' : 'disabled'}>Создать</button>
    </div>
  `).join('');

  openModal(`
    <div class="modal-head"><h2>Проект «Сингулярность» — Создание ИИ</h2><button class="btn close-info">Закрыть</button></div>
    <div style="background:rgba(0,0,0,0.45);padding:12px;border-radius:6px;margin-bottom:14px">
      <strong>Требования для пробуждения ИИ:</strong>
      ${checksHtml}
    </div>
    ${specsHtml}
  `);

  $('infoModalBox').querySelectorAll('[data-aispec]').forEach(btn => {
    btn.onclick = () => {
      const res = createPlayerAI(state, p, btn.dataset.aispec);
      toast(res.msg);
      if (res.ok) { SFX.epochFanfare(); openAICoreModal(); updateTopHud(); saveToSlot(state, 'auto'); }
    };
  });
}

function openEventModal(ev) {
  const adv = ADVISORS[ev.advisor] || ADVISORS.steward;
  openModal(`
    <div class="modal-head"><h2>${ev.title}</h2></div>
    <div style="color:${adv.color};font-size:12.5px;margin-bottom:8px"><strong>${adv.name}</strong> · ${adv.role}</div>
    <p style="line-height:1.55;margin-bottom:16px">${ev.text}</p>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${ev.choices.map((c, i) => `<button class="btn primary" data-evch="${i}" style="text-align:left;padding:10px 14px">${c.label}</button>`).join('')}
    </div>
  `);
  $('infoModalBox').querySelectorAll('[data-evch]').forEach(btn => {
    btn.onclick = () => {
      const ch = ev.choices[Number(btn.dataset.evch)];
      const p = state.nations[0];
      for (const [k, v] of Object.entries(ch.effect || {})) {
        if (k === 'lore') state.loreCount = (state.loreCount || 0) + v;
        else if (k === 'diplomacy') {
          for (const n of state.nations) if (!n.isHuman) state.diplomacy.p0[n.id].relation = Math.min(100, state.diplomacy.p0[n.id].relation + v);
        } else if (k === 'happiness') {
          p.taxRate = Math.max(2, p.taxRate - Math.sign(v));
        } else if (p.res[k] !== undefined) {
          p.res[k] = Math.max(0, p.res[k] + v);
        }
      }
      $('infoModal').classList.remove('open');
      updateTopHud();
      saveToSlot(state, 'auto');
    };
  });
}

function openVictoryModal(vic) {
  openModal(`
    <div class="modal-head"><h2>${vic.title}</h2></div>
    <p style="line-height:1.6;margin-bottom:18px;font-size:15px">${vic.desc}</p>
    <div style="display:flex;gap:10px;justify-content:center">
      ${vic.type !== 'defeat' ? '<button class="btn primary" id="btnEndless">Продолжить в бесконечном режиме</button>' : ''}
      <button class="btn" id="btnVicMenu">В главное меню</button>
    </div>
  `);
  if ($('btnEndless')) $('btnEndless').onclick = () => { state.endlessMode = true; $('infoModal').classList.remove('open'); };
  $('btnVicMenu').onclick = () => { $('infoModal').classList.remove('open'); $('menuModal').classList.add('open'); switchView('menu'); };
}

function openSavesModal() {
  const slots = listSaveSlots();
  const rows = slots.map(s => `
    <div class="dip-row">
      <div>
        <strong>Слот ${s.slot}</strong>: ${s.empty ? 'Пусто' : `${s.nationName} · Ход ${s.turn} · Эпоха ${s.epoch}`}
      </div>
      <div style="display:flex;gap:6px">
        ${state ? `<button class="btn primary" data-save="${s.slot}">Сохранить</button>` : ''}
        <button class="btn" data-load="${s.slot}" ${s.empty ? 'disabled' : ''}>Загрузить</button>
      </div>
    </div>
  `).join('');

  openModal(`
    <div class="modal-head"><h2>Сохранения, Экспорт и Импорт</h2><button class="btn close-info">Закрыть</button></div>
    ${rows}
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      ${state ? '<button class="btn" id="btnExportSave">Экспорт в JSON</button>' : ''}
      <button class="btn" id="btnImportSave">Импорт из JSON</button>
    </div>
  `);

  $('infoModalBox').querySelectorAll('[data-save]').forEach(btn => {
    btn.onclick = () => { saveToSlot(state, btn.dataset.save); toast(`Сохранено в Слот ${btn.dataset.save}`); openSavesModal(); };
  });
  $('infoModalBox').querySelectorAll('[data-load]').forEach(btn => {
    btn.onclick = () => {
      const loaded = loadFromSlot(btn.dataset.load);
      if (loaded) { $('infoModal').classList.remove('open'); startGameWithState(loaded); toast(`Загружен Слот ${btn.dataset.load}`); }
    };
  });
  if ($('btnExportSave')) $('btnExportSave').onclick = () => {
    const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `kingdoms_of_eternity_turn_${state.turn}.json`; a.click();
  };
  $('btnImportSave').onclick = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json';
    inp.onchange = async () => {
      const txt = await inp.files[0].text();
      const loaded = migrateSaveIfNeeded(JSON.parse(txt));
      if (loaded) { $('infoModal').classList.remove('open'); startGameWithState(loaded); toast('Сохранение импортировано!'); }
    };
    inp.click();
  };
}

// ============================================================
// BOOTSTRAP, INPUTS & RENDER LOOP
// ============================================================
function startGameWithState(newState) {
  SFX.ensure();
  SFX.startMusic();
  state = newState;
  applyEraTheme();
  $('menuModal').classList.remove('open');
  resize();
  const cap = state.cities.find(c => c.ownerId === 'p0') || state.cities[0];
  centerOnTile(cap.wx, cap.wy);
  switchView('world');
  requestAnimationFrame(() => { resize(); centerOnTile(cap.wx, cap.wy); });
  saveToSlot(state, 'auto');
  if (state.turn === 1 && state.mode === 'campaign') checkStoryEvents();
}

// Tech filter select population
$('techBranchFilter').innerHTML = '<option value="all">Все 14 направлений (104 технологии)</option>' +
  TECH_BRANCHES.map(b => `<option value="${b.id}">${b.name}</option>`).join('');
$('techBranchFilter').onchange = () => { if (state) techTree.render(state.nations[0], $('techBranchFilter').value); };

// Wire all main buttons
$('btnStartNew').onclick = () => {
  const s = createNewGameState({
    mode: $('optMode').value,
    size: Number($('optSize').value),
    aiCount: Number($('optAI').value),
    seed: $('optSeed').value.trim() || 'ETERNITY'
  });
  startGameWithState(s);
};
$('btnDemoBattle3D').onclick = () => {
  SFX.ensure();
  SFX.startMusic();
  state = createNewGameState({ mode: 'sandbox', size: 48, aiCount: 2, seed: 'DEMO-3D' });
  applyEraTheme();
  $('menuModal').classList.remove('open');
  const pArmy = state.armies.find(a => a.ownerId === 'p0');
  pArmy.stacks = [
    { unitId: 'paladin', count: 5 },
    { unitId: 'spearman', count: 12 },
    { unitId: 'archer', count: 8 },
    { unitId: 'knight', count: 5 }
  ];
  launchBattle({
    type: 'field',
    playerArmy: pArmy,
    enemyStacks: [
      { unitId: 'halberdier', count: 10 },
      { unitId: 'crossbowman', count: 7 },
      { unitId: 'knight', count: 4 },
      { unitId: 'trebuchet', count: 2 }
    ],
    enemyNation: state.nations[1]
  });
};
$('btnContinueAuto').onclick = () => {
  const s = loadFromSlot('auto');
  if (s) startGameWithState(s);
};
if (loadFromSlot('auto')) $('btnContinueAuto').style.display = 'inline-block';

$('btnViewWorld').onclick = () => switchView('world');
$('btnViewCity').onclick = () => switchView('city');
$('btnOpenTech').onclick = () => {
  if (!state) return;
  $('techModal').classList.add('open');
  techTree.render(state.nations[0], $('techBranchFilter').value);
};
$('closeTechModal').onclick = () => $('techModal').classList.remove('open');
$('btnOpenEpoch').onclick = () => openEpochModal();
$('btnOpenDip').onclick = () => openDiplomacyModal();
$('btnOpenAI').onclick = () => openAICoreModal();
$('btnEndTurn').onclick = () => endTurn();
$('btnOpenSaves').onclick = () => openSavesModal();
$('btnMute').onclick = () => { $('btnMute').textContent = SFX.toggle() ? 'Звук' : 'Без звука'; };
$('btnOpenMenu').onclick = () => { if (state) saveToSlot(state, 'auto'); $('menuModal').classList.add('open'); };

$('toolSelect').onclick = () => { cityTool = { mode: 'select', buildingId: null, movingObj: null }; updateCityToolButtons(); };
$('toolRoad').onclick = () => { cityTool = { mode: 'road', buildingId: null, movingObj: null }; updateCityToolButtons(); };
$('toolMove').onclick = () => { cityTool = { mode: 'move', buildingId: null, movingObj: null }; updateCityToolButtons(); };
$('toolDemolish').onclick = () => { cityTool = { mode: 'demolish', buildingId: null, movingObj: null }; updateCityToolButtons(); };

$('taxSlider').oninput = () => {
  if (!state) return;
  state.nations[0].taxRate = Number($('taxSlider').value);
  updateTopHud();
  renderCitySidebar();
};

document.querySelectorAll('[data-mm]').forEach(btn => {
  btn.onclick = () => {
    mapMode = btn.dataset.mm;
    document.querySelectorAll('[data-mm]').forEach(b => b.classList.toggle('active', b === btn));
  };
});

// Menu auxiliary modals (Tutorial, Encyclopedia, Achievements, Settings, Saves)
$('btnMenuTutorial').onclick = () => openModal(`
  <div class="modal-head"><h2>Обучение — Как править империей</h2><button class="btn close-info">Закрыть</button></div>
  <p style="line-height:1.6">
    1. <strong>Город:</strong> нажмите «Город», выбирайте здания в левой панели и свободно размещайте их на изометрической сетке. Фермы у реки дают +50% урожая, заводы у дорог — +25%!<br/>
    2. <strong>Экономика и Население:</strong> следите за балансом 12 ресурсов, налогами, счастьем и загрязнением. Производственные цепочки: Железо + Уголь → Сталь → Электроника → Вычисления → ИИ.<br/>
    3. <strong>Технологии и 8 Эпох:</strong> открывайте «Технологии» (104 исследования). Чтобы перейти в следующую эпоху, выполните условия по технологиям, населению и числу построек в окне «Эпоха».<br/>
    4. <strong>Война и Дипломатия:</strong> водите армии по карте мира, захватывайте месторождения, исследуйте Руины Предтеч, торгуйте с ИИ или захватывайте вражеские города в тактических боях на гексах.<br/>
    5. <strong>Горячие клавиши:</strong> <code>Space</code> — следующий ход, <code>C</code> — город, <code>T</code> — технологии, <code>M</code> — карта мира.
  </p>
`);
$('btnMenuEncyclopedia').onclick = () => openModal(`
  <div class="modal-head"><h2>Энциклопедия Kingdoms of Eternity</h2><button class="btn close-info">Закрыть</button></div>
  <p style="margin-bottom:10px">В игре доступно <strong>${EPOCHS.length} эпох</strong>, <strong>${BUILDINGS.length} построек</strong>, <strong>${TECHS.length} технологий</strong> и <strong>${UNITS.length} типов войск</strong>.</p>
  <div style="max-height:55vh;overflow-y:auto">
    ${EPOCHS.map(e => `<div class="dip-row"><div><strong>Эпоха ${e.id}: ${e.name}</strong><div style="font-size:12px;color:var(--muted)">${e.desc}</div></div></div>`).join('')}
  </div>
`);
$('btnMenuAchievements').onclick = () => {
  const unlocked = state?.achievements || [];
  openModal(`
    <div class="modal-head"><h2>Достижения (${unlocked.length}/${ACHIEVEMENTS.length})</h2><button class="btn close-info">Закрыть</button></div>
    ${ACHIEVEMENTS.map(a => `<div class="dip-row"><div><strong>${a.name}</strong><div style="font-size:12px;color:var(--muted)">${a.desc}</div></div><span style="color:${unlocked.includes(a.id) ? 'var(--good)' : 'var(--muted)'}">${unlocked.includes(a.id) ? 'Открыто' : 'Закрыто'}</span></div>`).join('')}
  `);
};
$('btnMenuSettings').onclick = () => openModal(`
  <div class="modal-head"><h2>Настройки</h2><button class="btn close-info">Закрыть</button></div>
  <div class="dip-row"><span>Полноэкранный режим</span><button class="btn primary" id="btnFS">Переключить</button></div>
  <div class="dip-row"><span>Звук и музыка эпох</span><button class="btn" id="btnSndTog">${SFX.enabled ? 'ВКЛ' : 'ВЫКЛ'}</button></div>
`);
$('btnMenuSaves').onclick = () => openSavesModal();

document.addEventListener('click', e => {
  if (e.target.id === 'btnFS') {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }
  if (e.target.id === 'btnSndTog') {
    const on = SFX.toggle();
    e.target.textContent = on ? 'ВКЛ' : 'ВЫКЛ';
  }
});

// Keyboard shortcuts
window.addEventListener('keydown', e => {
  if(preview.sample){
    if(e.key==='Escape')preview.close();
    if(e.key==='ArrowRight')$('eraNext').click();
    if(e.key==='ArrowLeft')$('eraPrev').click();
    if(e.code==='Space')e.preventDefault();
    return;
  }
  if (!state || $('menuModal').classList.contains('open')) return;
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' && (view === 'world' || view === 'city')) { e.preventDefault(); endTurn(); }
  if (e.key === 'c' || e.key === 'C') switchView('city');
  if (e.key === 'm' || e.key === 'M') switchView('world');
  if (e.key === 't' || e.key === 'T') { $('techModal').classList.add('open'); techTree.render(state.nations[0], $('techBranchFilter').value); }
});

// Canvas mouse events (World Pan/Zoom/Click, City Grid Hover/Click, Battle Hex Hover/Click)
canvas.addEventListener('mousedown', e => {
  if (view === 'world') {
    dragging = true; dragMoved = false;
    dragStart = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY };
  }
});
window.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;

  if (view === 'world' && state) {
    if (dragging) {
      const dx = e.clientX - dragStart.lx, dy = e.clientY - dragStart.ly;
      if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 5) dragMoved = true;
      world3D.panByPixels(dx, dy);
      dragStart.lx = e.clientX; dragStart.ly = e.clientY;
    }
    const h = world3D.pickHex(mx, my, canvas.width, canvas.height, state.world.w, state.world.h);
    if (!hoverWorld || !h || hoverWorld.x !== h.x || hoverWorld.y !== h.y) {
      hoverWorld = h;
      const army = state.armies.find(a => a.id === state.selectedArmyId);
      if (hoverWorld && army && state.world.fog[hoverWorld.y * state.world.w + hoverWorld.x] > 0) {
        previewPath = findWorldPath(state, army.x, army.y, hoverWorld.x, hoverWorld.y, state.nations[0].techs.includes('shipbuilding'));
      } else previewPath = [];
    }
  } else if (view === 'city' && state) {
    const city = getActiveCity();
    hoverCity = city ? city3D.pickTile(mx, my, canvas.width, canvas.height, city.gridW, city.gridH, cityTool.mode==='select') : null;
  } else if (view === 'battle' && battle) {
    const h = battle3D.pickHex(mx, my, canvas.width, canvas.height);
    battle.hoverHex = h;
    const tip = $('battleTerrainTip');
    if (h) {
      const tile = battle.grid[h.r]?.[h.c];
      if (tile === BTILE.FOREST) { tip.innerHTML = '<strong>Лес (Укрытие)</strong><br/>Отряд получает +25% к защите.'; tip.style.display = 'block'; }
      else if (tile === BTILE.HILLS) { tip.innerHTML = '<strong>Высота (Холмы)</strong><br/>Отряд получает +20% к атаке.'; tip.style.display = 'block'; }
      else if (tile === BTILE.RIVER) { tip.innerHTML = '<strong>Сложный рельеф (Река)</strong><br/>Эта клетка считается за 2 при расчёте дистанции передвижения.'; tip.style.display = 'block'; }
      else tip.style.display = 'none';
    } else tip.style.display = 'none';
  }
});

window.addEventListener('mouseup', e => {
  if (view === 'world' && dragging) {
    dragging = false;
    if (!dragMoved && state) {
      const rect = canvas.getBoundingClientRect();
      const h = world3D.pickHex(e.clientX - rect.left, e.clientY - rect.top, canvas.width, canvas.height, state.world.w, state.world.h);
      if (h) handleWorldClick(h.x, h.y);
    }
  }
});

canvas.addEventListener('click', e => {
  if(preview.sample)return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;
  if (view === 'city' && state) {
    const city = getActiveCity();
    const h = city ? city3D.pickTile(mx, my, canvas.width, canvas.height, city.gridW, city.gridH, cityTool.mode==='select') : null;
    if (h?.castle) openCastle();
    else if (h) handleCityGridClick(h.x, h.y);
  } else if (view === 'battle' && battle) {
    const h = battle3D.pickHex(mx, my, canvas.width, canvas.height);
    if (h) battle.handleClick(h.c, h.r);
  }
});

canvas.addEventListener('wheel', e => {
  if (!['world','city'].includes(view)) return;
  e.preventDefault();
  (view==='city'?city3D:world3D).zoomBy(e.deltaY);
}, { passive: false });

$('minimapCanvas').addEventListener('click', e => {
  if (!state) return;
  const r = $('minimapCanvas').getBoundingClientRect();
  const wx = Math.floor(((e.clientX - r.left) / r.width) * state.world.w);
  const wy = Math.floor(((e.clientY - r.top) / r.height) * state.world.h);
  centerOnTile(wx, wy);
});

// Main 60 FPS 3D WebGL + 2D HUD Render Loop
let lastTs = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  const t = now / 1000;

  if (view === 'world' && state) {
    world3D.render(state, ctx, hoverWorld);
    renderMinimap($('minimapCanvas'), state, cam, canvas.width, canvas.height);
  } else if (view === 'city' && state) {
    const city = getActiveCity();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if(preview.sample)city3D.render(preview.sample.city,preview.sample.nation,null,dt);
    else if (city) city3D.render(city, state.nations[0], hoverCity, dt);
  } else if (view === 'battle' && battle) {
    battle3D.render(ctx, dt, t);
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
