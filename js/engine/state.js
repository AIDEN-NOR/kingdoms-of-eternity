// Seeded Procedural World Generator (48x48, 80x80, 128x128), City Grid Setup,
// Multi-Slot Save/Load, JSON Export/Import, and Legacy Save Migration.

import { RESOURCES } from '../../data/epochs.js';
import { AI_NATIONS_PRESETS } from '../../data/story.js';
import { initDiplomacy } from '../ai/aiStates.js';
import { computeNationEconomy } from '../economy/economy.js';
import { ensureWarfareState } from '../warfare/warfareManager.js';

export const SAVE_PREFIX = 'koe_v3_slot_';
export const AUTOSAVE_KEY = 'koe_v3_autosave';

// Deterministic Mulberry32 PRNG for reproducible seeded worlds
export function makeRng(seedInput) {
  let h = 2166136261 >>> 0;
  const str = String(seedInput || 'ETERNITY');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise for continents, mountains, biomes
function makeNoise2D(rng) {
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + t * (b - a);
  const hash = (x, y) => perm[(perm[x & 255] + (y & 255)) & 255] / 255;

  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf);
    const aa = hash(xi, yi), ba = hash(xi + 1, yi);
    const ab = hash(xi, yi + 1), bb = hash(xi + 1, yi + 1);
    return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v);
  };
}

// World Tile IDs:
// 0 = Deep/Coastal Sea, 1 = Grass, 2 = Forest, 3 = Hills, 4 = Mountain,
// 5 = Desert, 6 = Swamp, 7 = Snow, 8 = River
export const WTILE = {
  SEA: 0, GRASS: 1, FOREST: 2, HILLS: 3, MOUNTAIN: 4,
  DESERT: 5, SWAMP: 6, SNOW: 7, RIVER: 8
};

export function createCityGrid(rng, isCapital = false) {
  const gridW = 16, gridH = 12;
  const grid = Array.from({ length: gridH }, () => Array(gridW).fill('grass'));

  // Scenic river running along right/bottom edge so water-adjacent farms shine!
  let rx = gridW - 3;
  for (let y = 0; y < gridH; y++) {
    grid[y][rx] = 'water';
    if (rx + 1 < gridW) grid[y][rx + 1] = 'water';
    if (rng() < 0.35 && rx > gridW - 5) rx--;
  }

  // Starter roads forming a small village crossroads
  for (let x = 4; x <= 10; x++) grid[6][x] = 'road';
  for (let y = 3; y <= 9; y++) grid[y][7] = 'road';

  // Starter buildings (wood settlement with peasants, wooden houses, farm, lumber camp)
  const buildings = [
    { id: 'b_hut1', type: 'hut', x: 5, y: 5, level: 1, buildLeft: 0, assignedWorkers: 0 },
    { id: 'b_farm1', type: 'farm', x: rx - 1, y: 5, level: 1, buildLeft: 0, assignedWorkers: 4 },
    { id: 'b_lumber1', type: 'lumber_camp', x: 5, y: 7, level: 1, buildLeft: 0, assignedWorkers: 4 }
  ];
  if (isCapital) {
    buildings.push({ id: 'b_barracks1', type: 'barracks', x: 8, y: 5, level: 1, buildLeft: 0, assignedWorkers: 3 });
  }

  return { gridW, gridH, grid, buildings };
}

export function createNewGameState(opts = {}) {
  const size = [48, 80, 128].includes(opts.size) ? opts.size : 48;
  const seed = opts.seed || ('KOE-' + Math.floor(1000 + Math.random() * 9000));
  const aiCount = Math.max(2, Math.min(8, opts.aiCount || 4));
  const mode = opts.mode || 'campaign'; // 'campaign' | 'sandbox'
  const rng = makeRng(seed);
  const nElev = makeNoise2D(rng);
  const nMoist = makeNoise2D(rng);

  const tiles = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size, ny = y / size;
      // Island/continent falloff near edges
      const edge = Math.min(nx, 1 - nx, ny, 1 - ny) * 3.8;
      const e = (nElev(nx * 5.2, ny * 5.2) * 0.65 + nElev(nx * 12, ny * 12) * 0.35) * Math.min(1, edge + 0.15);
      const m = nMoist(nx * 6 + 11, ny * 6 + 7);
      const lat = Math.abs(ny - 0.5) * 2; // 0 equator, 1 poles

      let t = WTILE.GRASS;
      if (e < 0.32) t = WTILE.SEA;
      else if (e > 0.72) t = WTILE.MOUNTAIN;
      else if (e > 0.62) t = WTILE.HILLS;
      else if (lat > 0.78) t = WTILE.SNOW;
      else if (lat < 0.28 && m < 0.36) t = WTILE.DESERT;
      else if (m > 0.68 && e < 0.44) t = WTILE.SWAMP;
      else if (m > 0.52) t = WTILE.FOREST;
      tiles[y * size + x] = t;
    }
  }

  // Carve a few rivers from hills/mountains toward sea
  for (let rv = 0; rv < Math.floor(size / 10); rv++) {
    let rx = Math.floor(size * (0.2 + rng() * 0.6));
    let ry = Math.floor(size * (0.2 + rng() * 0.6));
    for (let step = 0; step < 24; step++) {
      if (rx <= 1 || ry <= 1 || rx >= size - 2 || ry >= size - 2) break;
      const idx = ry * size + rx;
      if (tiles[idx] === WTILE.SEA) break;
      if (tiles[idx] !== WTILE.MOUNTAIN) tiles[idx] = WTILE.RIVER;
      rx += rng() < 0.5 ? (rng() < 0.5 ? 1 : -1) : 0;
      ry += rng() < 0.65 ? 1 : -1;
    }
  }

  // Find valid land spawn tiles spaced apart
  const landTiles = [];
  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) {
      const t = tiles[y * size + x];
      if (t === WTILE.GRASS || t === WTILE.FOREST || t === WTILE.HILLS) {
        landTiles.push({ x, y });
      }
    }
  }

  const pickFarSpot = (used, minDist) => {
    for (let tries = 0; tries < 250; tries++) {
      const cand = landTiles[Math.floor(rng() * landTiles.length)];
      if (!cand) break;
      if (used.every(u => Math.hypot(u.x - cand.x, u.y - cand.y) >= minDist)) {
        return cand;
      }
    }
    return landTiles[Math.floor(rng() * landTiles.length)] || { x: Math.floor(size / 2), y: Math.floor(size / 2) };
  };

  const makeEmptyRes = (starter = false) => {
    const r = {};
    for (const res of RESOURCES) r[res.id] = 0;
    if (starter) {
      r.gold = 360;
      r.wood = 140;
      r.stone = 85;
      r.food = 110;
      r.science = 20;
    }
    return r;
  };

  // Create Player + AI Nations
  const nations = [
    {
      id: 'p0', isHuman: true, alive: true,
      name: opts.nationName || 'Королевство Вечности',
      ruler: opts.rulerName || 'Правитель Артур I',
      dynasty: 'Династия Зари',
      color: '#e5be4f',
      epoch: 1,
      taxRate: 10,
      res: makeEmptyRes(true),
      techs: [],
      currentTech: 'agriculture',
      techProgress: 0,
      aiCore: { created: false, spec: null, delegation: { autoBuild: false, autoResearch: false, autoTax: false } }
    }
  ];

  for (let i = 0; i < aiCount; i++) {
    const preset = AI_NATIONS_PRESETS[i % AI_NATIONS_PRESETS.length];
    nations.push({
      id: 'ai_' + (i + 1), isHuman: false, alive: true,
      name: preset.name, ruler: preset.ruler, personality: preset.personality,
      color: preset.color, epoch: 1, taxRate: 10,
      res: makeEmptyRes(true),
      techs: [], currentTech: 'agriculture', techProgress: 0,
      aiCore: { created: false, spec: null }
    });
  }

  const cities = [];
  const armies = [];
  const usedSpots = [];
  const minSep = Math.max(8, Math.floor(size / (aiCount + 1.5)));

  nations.forEach((n, idx) => {
    const sp = pickFarSpot(usedSpots, minSep);
    usedSpots.push(sp);
    // Clear immediate tile to grass
    tiles[sp.y * size + sp.x] = WTILE.GRASS;
    const cg = createCityGrid(rng, true);
    cities.push({
      id: 'city_' + n.id + '_0',
      ownerId: n.id,
      name: idx === 0 ? 'Град Рассвета' : `Столица ${n.name.split(' ')[0]}`,
      wx: sp.x, wy: sp.y,
      isCapital: true,
      pop: 22,
      ...cg
    });

    armies.push({
      id: 'army_' + n.id + '_0',
      ownerId: n.id,
      name: idx === 0 ? 'Королевская дружина' : `Авангард ${n.name.split(' ')[0]}`,
      general: n.ruler,
      lvl: 1, xp: 0,
      x: Math.min(size - 2, sp.x + 1),
      y: sp.y,
      mp: 7, maxMp: 7,
      stacks: [
        { unitId: 'spearman', count: 10 },
        { unitId: 'archer', count: 6 },
        { unitId: 'scout_rider', count: 3 }
      ]
    });
  });

  // Neutral settlements (captureable!), Ancient Precursor Ruins, Resource Deposits
  const deposits = [];
  const landmarks = [];
  const depositTypes = [
    { res: 'gold', name: 'Золотая жила', amount: 28 },
    { res: 'wood', name: 'Древний бор', amount: 16 },
    { res: 'stone', name: 'Мраморный карьер', amount: 15 },
    { res: 'iron', name: 'Железный кряж', amount: 14 },
    { res: 'coal', name: 'Угольный пласт', amount: 16 },
    { res: 'oil', name: 'Нефтяной бассейн', amount: 14 }
  ];

  // Ensure 3 starter deposits near player capital
  const pCap = cities[0];
  for (let i = 0; i < 3; i++) {
    const dx = [-3, 3, 0][i];
    const dy = [2, -2, 3][i];
    const tx = Math.max(2, Math.min(size - 3, pCap.wx + dx));
    const ty = Math.max(2, Math.min(size - 3, pCap.wy + dy));
    if (tiles[ty * size + tx] !== WTILE.SEA && tiles[ty * size + tx] !== WTILE.MOUNTAIN) {
      deposits.push({
        id: 'dep_start_' + i, x: tx, y: ty,
        res: depositTypes[i].res, name: depositTypes[i].name, amount: depositTypes[i].amount, ownerId: null
      });
    }
  }

  const totalDeps = Math.floor(size * 0.65);
  for (let i = 0; i < totalDeps; i++) {
    const sp = pickFarSpot(usedSpots, 3);
    usedSpots.push(sp);
    const dt = depositTypes[i % depositTypes.length];
    deposits.push({ id: 'dep_' + i, x: sp.x, y: sp.y, res: dt.res, name: dt.name, amount: dt.amount, ownerId: null });
  }

  // Neutral free cities
  const neutralCount = Math.max(2, Math.floor(size / 22));
  for (let i = 0; i < neutralCount; i++) {
    const sp = pickFarSpot(usedSpots, 7);
    usedSpots.push(sp);
    const cg = createCityGrid(rng, false);
    cities.push({
      id: 'city_neutral_' + i,
      ownerId: null,
      name: ['Вольный Острог', 'Забытая Крепость', 'Речной Форт', 'Серебряный Брод', 'Старая Цитадель'][i % 5],
      wx: sp.x, wy: sp.y,
      isCapital: false,
      pop: 16,
      garrison: [{ unitId: 'spearman', count: 8 }, { unitId: 'archer', count: 5 }],
      ...cg
    });
  }

  // Ancient Precursor Ruins & Dungeons
  const ruinCount = Math.max(5, Math.floor(size / 8));
  for (let i = 0; i < ruinCount; i++) {
    const sp = pickFarSpot(usedSpots, 4);
    usedSpots.push(sp);
    landmarks.push({
      id: 'lm_' + i,
      kind: i % 2 === 0 ? 'ruins' : 'dungeon',
      name: i % 2 === 0 ? 'Руины Предтеч' : 'Древнее подземелье',
      x: sp.x, y: sp.y,
      visited: false,
      rewardGold: Math.round(180 + rng() * 240),
      rewardSci: Math.round(45 + rng() * 65)
    });
  }

  // Fog of war: 0 = hidden, 1 = explored, 2 = visible
  const fog = new Uint8Array(size * size);

  const state = {
    version: 3,
    mode,
    seed,
    turn: 1,
    year: 500,
    nations,
    cities,
    armies,
    diplomacy: initDiplomacy(nations),
    world: { w: size, h: size, tiles: Array.from(tiles), fog: Array.from(fog), deposits, landmarks },
    selectedArmyId: armies[0].id,
    activeCityId: cities[0].id,
    triggeredEvents: [],
    loreCount: 0,
    achievements: [],
    victory: null,
    endlessMode: false,
    log: ['Вы начинаете путь с небольшого поселения «Град Рассвета». Развивайте базу, науку и армию!']
  };

  ensureWarfareState(state);
  revealPlayerFog(state);
  computeNationEconomy(state, state.nations[0]);
  return state;
}

export function revealPlayerFog(state) {
  const { w, h, fog } = state.world;
  for (let i = 0; i < fog.length; i++) if (fog[i] === 2) fog[i] = 1;

  const revealCircle = (cx, cy, rad) => {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy > rad * rad + 2) continue;
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && y >= 0 && x < w && y < h) fog[y * w + x] = 2;
      }
    }
  };
  for (const c of state.cities) if (c.ownerId === 'p0') revealCircle(c.wx, c.wy, 6);
  for (const a of state.armies) if (a.ownerId === 'p0') revealCircle(a.x, a.y, 5);
}

// ============================================================
// SAVE / LOAD / EXPORT / IMPORT & LEGACY MIGRATION
// ============================================================
export function saveToSlot(state, slot = 'auto') {
  const key = slot === 'auto' ? AUTOSAVE_KEY : SAVE_PREFIX + slot;
  const payload = {
    savedAt: new Date().toISOString(),
    turn: state.turn,
    epoch: state.nations[0].epoch,
    nationName: state.nations[0].name,
    state
  };
  try {
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadFromSlot(slot = 'auto') {
  const key = slot === 'auto' ? AUTOSAVE_KEY : SAVE_PREFIX + slot;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      return migrateSaveIfNeeded(parsed.state || parsed);
    }
    // Check legacy v2 or v1 saves for automatic migration!
    if (slot === 'auto') {
      const legV2 = localStorage.getItem('koe_v2_save');
      if (legV2) return migrateSaveIfNeeded(JSON.parse(legV2));
    }
  } catch {}
  return null;
}

export function listSaveSlots() {
  const slots = [];
  for (let i = 1; i <= 4; i++) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + i);
      if (raw) {
        const p = JSON.parse(raw);
        slots.push({ slot: i, empty: false, turn: p.turn, epoch: p.epoch, nationName: p.nationName, savedAt: p.savedAt });
      } else {
        slots.push({ slot: i, empty: true });
      }
    } catch {
      slots.push({ slot: i, empty: true });
    }
  }
  return slots;
}

export function migrateSaveIfNeeded(data) {
  if (!data) return null;
  if (data.version === 3 && data.nations && data.world) {
    ensureWarfareState(data);
    return data;
  }
  // Migrate older v1/v2 save into a fresh v3 state while preserving gold & progress!
  const migrated = createNewGameState({ size: 48, seed: 'MIGRATED' });
  if (data.day) migrated.turn = data.day;
  if (data.players && data.players[0]?.res?.gold) {
    migrated.nations[0].res.gold = Math.max(360, data.players[0].res.gold);
  }
  migrated.log.unshift('Старое сохранение успешно перенесено в Kingdoms of Eternity v3!');
  return migrated;
}
