// Unified Strategic Warfare Manager: initialization, turn processing & save/load hydration

import {
  initTerritoryGrid,
  ensureCityWarfareFields,
  reconstructCityTurn,
  computeBorderSegments
} from './territories.js';
import { advanceSiegeTurn } from './siege.js';
import { ensureArmyGeneral } from './generals.js';
import { ensureArmyLogistics, updateArmyLogisticsTurn, updateWarfareFog } from './logistics.js';
import { executeMilitaryAITurn } from './militaryAI.js';

export function ensureWarfareState(state) {
  if (!state || !state.world) return null;
  const expectedLen = state.world.w * state.world.h;

  if (!state.warfare || !Array.isArray(state.warfare.ownerGrid) || state.warfare.ownerGrid.length !== expectedLen) {
    state.warfare = {
      version: 1,
      ownerGrid: initTerritoryGrid(state),
      fortresses: state.warfare?.fortresses || [],
      sieges: state.warfare?.sieges || [],
      reconZones: state.warfare?.reconZones || [],
      battleHistory: state.warfare?.battleHistory || []
    };
  } else {
    state.warfare.fortresses = state.warfare.fortresses || [];
    state.warfare.sieges = state.warfare.sieges || [];
    state.warfare.reconZones = state.warfare.reconZones || [];
    state.warfare.battleHistory = state.warfare.battleHistory || [];
  }

  for (const city of (state.cities || [])) ensureCityWarfareFields(city);
  for (const army of (state.armies || [])) {
    ensureArmyGeneral(army);
    ensureArmyLogistics(army);
  }
  return state.warfare;
}

export function processWarfareTurn(state) {
  ensureWarfareState(state);
  const wf = state.warfare;

  // 1. Decay temporary recon zones
  for (const rz of wf.reconZones) rz.turnsLeft = Math.max(0, rz.turnsLeft - 1);
  wf.reconZones = wf.reconZones.filter(rz => rz.turnsLeft > 0);

  // 2. Update supply, morale, fatigue & desertion for every army
  const logisticsSummary = [];
  for (const army of state.armies) {
    if (!army.stacks.some(s => s.count > 0)) continue;
    logisticsSummary.push({ armyId: army.id, ...updateArmyLogisticsTurn(state, army) });
  }

  // 3. Advance active city sieges
  const siegeResults = [];
  for (const siege of wf.sieges) {
    if (siege.active) {
      const res = advanceSiegeTurn(state, siege);
      if (res) siegeResults.push({ siegeId: siege.id, ...res });
    }
  }
  wf.sieges = wf.sieges.filter(s => s.active);

  // 4. Reconstruct damaged/captured cities not under siege
  for (const city of state.cities) reconstructCityTurn(state, city);

  // 5. Run strategic military AI for non-human nations
  const aiDecisions = {};
  for (const nation of state.nations) {
    if (!nation.isHuman && nation.alive) {
      aiDecisions[nation.id] = executeMilitaryAITurn(state, nation.id);
    }
  }

  // 6. Refresh player fog of war
  updateWarfareFog(state, 'p0');

  return {
    logisticsSummary,
    siegeResults,
    aiDecisions,
    borderCount: computeBorderSegments(state).length
  };
}
