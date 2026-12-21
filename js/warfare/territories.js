// #1 Territory Capture & Dynamic Borders, #2 Border Fortresses, #12 Captured City Reconstruction

import { WTILE } from '../engine/state.js';

export const FORTRESS_LEVELS = [
  null,
  { level: 1, name: 'Пограничный форт', wallHp: 220, gateHp: 120, defBonus: 0.25, zocRadius: 2, vision: 6, cost: { gold: 140, wood: 45, stone: 35 } },
  { level: 2, name: 'Каменная крепость', wallHp: 460, gateHp: 240, defBonus: 0.45, zocRadius: 3, vision: 7, cost: { gold: 320, stone: 95, iron: 25 } },
  { level: 3, name: 'Бастионная цитадель', wallHp: 820, gateHp: 420, defBonus: 0.65, zocRadius: 4, vision: 8, cost: { gold: 680, steel: 55, stone: 120 } }
];

export function initTerritoryGrid(state) {
  const { w, h, tiles } = state.world;
  const ownerGrid = new Array(w * h).fill(null);

  const claim = (cx, cy, rad, ownerId) => {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy > rad * rad + 1) continue;
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const idx = y * w + x;
        if (tiles[idx] === WTILE.SEA) continue;
        ownerGrid[idx] = ownerId;
      }
    }
  };

  for (const city of state.cities) {
    if (!city.ownerId || city.ownerId === 'neutral') continue;
    claim(city.wx, city.wy, city.isCapital ? 5 : 4, city.ownerId);
  }
  return ownerGrid;
}

export function claimTerritoryRadius(state, cx, cy, rad, ownerId) {
  const wf = state.warfare;
  if (!wf?.ownerGrid) return 0;
  const { w, h, tiles } = state.world;
  let changed = 0;
  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dy * dy > rad * rad + 1) continue;
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const idx = y * w + x;
      if (tiles[idx] === WTILE.SEA) continue;
      if (wf.ownerGrid[idx] !== ownerId) {
        wf.ownerGrid[idx] = ownerId;
        changed++;
      }
    }
  }
  return changed;
}

export function captureTile(state, x, y, ownerId) {
  const wf = state.warfare;
  const { w, h, tiles } = state.world;
  if (!wf?.ownerGrid || x < 0 || y < 0 || x >= w || y >= h) return false;
  const idx = y * w + x;
  if (tiles[idx] === WTILE.SEA) return false;
  // Cannot instantly overwrite tile protected by an active enemy fortress
  const enemyFort = (wf.fortresses || []).find(
    f => f.ownerId !== ownerId && f.hp > 0 && Math.hypot(f.x - x, f.y - y) <= (FORTRESS_LEVELS[f.level]?.zocRadius || 2)
  );
  if (enemyFort) return false;
  wf.ownerGrid[idx] = ownerId;
  return true;
}

/** Returns border edge segments for fast political map border rendering */
export function computeBorderSegments(state) {
  const wf = state.warfare;
  if (!wf?.ownerGrid) return [];
  const { w, h } = state.world;
  const g = wf.ownerGrid;
  const segments = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const owner = g[y * w + x];
      if (!owner) continue;
      if (x + 1 < w && g[y * w + x + 1] !== owner) segments.push({ x, y, dir: 'E', ownerId: owner });
      if (y + 1 < h && g[(y + 1) * w + x] !== owner) segments.push({ x, y, dir: 'S', ownerId: owner });
      if (x === 0 || g[y * w + x - 1] !== owner) segments.push({ x, y, dir: 'W', ownerId: owner });
      if (y === 0 || g[(y - 1) * w + x] !== owner) segments.push({ x, y, dir: 'N', ownerId: owner });
    }
  }
  return segments;
}

export function getNationTerritoryCount(state, nationId) {
  const g = state.warfare?.ownerGrid;
  if (!g) return 0;
  let count = 0;
  for (let i = 0; i < g.length; i++) if (g[i] === nationId) count++;
  return count;
}

// ============================================================
// #2 BORDER FORTRESSES
// ============================================================
export function buildBorderFortress(state, nationId, x, y, { free = false } = {}) {
  const wf = state.warfare;
  const { w, h, tiles } = state.world;
  if (x < 0 || y < 0 || x >= w || y >= h) return { ok: false, reason: 'Вне карты' };
  const tile = tiles[y * w + x];
  if (tile === WTILE.SEA || tile === WTILE.MOUNTAIN) return { ok: false, reason: 'Неподходящий рельеф для крепости' };
  if (wf.fortresses.some(f => f.x === x && f.y === y)) return { ok: false, reason: 'На этой клетке уже есть крепость' };

  const nation = state.nations.find(n => n.id === nationId);
  if (!nation) return { ok: false, reason: 'Государство не найдено' };

  const spec = FORTRESS_LEVELS[1];
  if (!free) {
    for (const [res, amt] of Object.entries(spec.cost)) {
      if ((nation.res[res] || 0) < amt) return { ok: false, reason: `Недостаточно ресурса: ${res}` };
    }
    for (const [res, amt] of Object.entries(spec.cost)) nation.res[res] -= amt;
  }

  const fort = {
    id: `fort_${nationId}_${Date.now().toString(36)}_${wf.fortresses.length}`,
    ownerId: nationId,
    name: spec.name,
    x, y,
    level: 1,
    hp: spec.wallHp,
    maxHp: spec.wallHp,
    gateHp: spec.gateHp,
    maxGateHp: spec.gateHp,
    garrison: [{ unitId: 'spearman', count: 6 }]
  };
  wf.fortresses.push(fort);
  claimTerritoryRadius(state, x, y, spec.zocRadius + 1, nationId);
  state.log?.unshift(`${nation.name} возводит ${spec.name} на границе (${x}, ${y}).`);
  return { ok: true, fortress: fort };
}

export function upgradeBorderFortress(state, fortressId, { free = false } = {}) {
  const fort = state.warfare?.fortresses?.find(f => f.id === fortressId);
  if (!fort) return { ok: false, reason: 'Крепость не найдена' };
  const nextLvl = fort.level + 1;
  const spec = FORTRESS_LEVELS[nextLvl];
  if (!spec) return { ok: false, reason: 'Максимальный уровень крепости' };

  const nation = state.nations.find(n => n.id === fort.ownerId);
  if (!free && nation) {
    for (const [res, amt] of Object.entries(spec.cost)) {
      if ((nation.res[res] || 0) < amt) return { ok: false, reason: `Недостаточно ресурса: ${res}` };
    }
    for (const [res, amt] of Object.entries(spec.cost)) nation.res[res] -= amt;
  }

  fort.level = nextLvl;
  fort.name = spec.name;
  fort.maxHp = spec.wallHp;
  fort.hp = spec.wallHp;
  fort.maxGateHp = spec.gateHp;
  fort.gateHp = spec.gateHp;
  claimTerritoryRadius(state, fort.x, fort.y, spec.zocRadius + 1, fort.ownerId);
  return { ok: true, fortress: fort };
}

export function getFortressAt(state, x, y) {
  return state.warfare?.fortresses?.find(f => f.x === x && f.y === y && f.hp > 0) || null;
}

export function getFortressDefenseBonus(state, x, y, ownerId) {
  const f = (state.warfare?.fortresses || []).find(
    ft => ft.ownerId === ownerId && ft.hp > 0 && Math.hypot(ft.x - x, ft.y - y) <= 1.5
  );
  if (!f) return 0;
  return FORTRESS_LEVELS[f.level]?.defBonus || 0.25;
}

// ============================================================
// #12 CITY CAPTURE & POST-WAR RECONSTRUCTION
// ============================================================
export function ensureCityWarfareFields(city) {
  if (city.wallHp === undefined) {
    const base = city.isCapital ? 450 : 280;
    city.wallHp = base;
    city.maxWallHp = base;
    city.gateHp = Math.round(base * 0.55);
    city.maxGateHp = city.gateHp;
  }
  if (city.integrity === undefined) city.integrity = 100; // 0..100% (ruined < 50%)
  if (city.reconstruction === undefined) city.reconstruction = null;
  return city;
}

export function damageCityInfrastructure(city, damagePct) {
  ensureCityWarfareFields(city);
  city.integrity = Math.max(10, Math.round(city.integrity - damagePct));
  city.ruined = city.integrity < 60;
  return city.integrity;
}

export function captureCity(state, city, newOwnerId, { devastation = 35 } = {}) {
  ensureCityWarfareFields(city);
  const oldOwner = city.ownerId;
  city.ownerId = newOwnerId;
  city.isCapital = false;
  damageCityInfrastructure(city, devastation);
  city.wallHp = Math.max(0, Math.round(city.maxWallHp * 0.25));
  city.gateHp = 0;
  city.reconstruction = {
    active: true,
    progress: city.integrity,
    turnsRemaining: Math.ceil((100 - city.integrity) / 15)
  };
  claimTerritoryRadius(state, city.wx, city.wy, 4, newOwnerId);

  const nation = state.nations.find(n => n.id === newOwnerId);
  state.log?.unshift(
    `${nation?.name || newOwnerId} захватывает город «${city.name}» (целостность ${city.integrity}%, запущено восстановление).`
  );
  return { oldOwner, newOwner: newOwnerId, integrity: city.integrity };
}

export function reconstructCityTurn(state, city) {
  ensureCityWarfareFields(city);
  if (city.integrity >= 100 && city.wallHp >= city.maxWallHp && city.gateHp >= city.maxGateHp) {
    city.ruined = false;
    city.reconstruction = null;
    return false;
  }
  // Do not reconstruct while actively besieged
  const underSiege = (state.warfare?.sieges || []).some(s => s.cityId === city.id && s.active);
  if (underSiege) return false;

  const owner = state.nations.find(n => n.id === city.ownerId);
  const hasMaterials = owner && (owner.res.wood || 0) >= 8 && (owner.res.stone || 0) >= 6;
  const repairRate = hasMaterials ? 18 : 8;
  if (hasMaterials) {
    owner.res.wood -= 8;
    owner.res.stone -= 6;
  }

  city.integrity = Math.min(100, city.integrity + repairRate);
  city.wallHp = Math.min(city.maxWallHp, city.wallHp + Math.round(city.maxWallHp * 0.16));
  city.gateHp = Math.min(city.maxGateHp, city.gateHp + Math.round(city.maxGateHp * 0.22));
  city.ruined = city.integrity < 60;
  if (city.integrity >= 100) {
    city.reconstruction = null;
    state.log?.unshift(`Город «${city.name}» полностью восстановлен после осады!`);
  } else {
    city.reconstruction = {
      active: true,
      progress: city.integrity,
      turnsRemaining: Math.ceil((100 - city.integrity) / repairRate)
    };
  }
  return true;
}
