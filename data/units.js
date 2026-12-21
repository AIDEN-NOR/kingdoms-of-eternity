// 56 Distinct Military Units across all 8 Epochs & 7 Strategic Warfare Eras
// Progression chain: Мечники -> Рыцари -> Мушкетёры -> Танки -> Авиация -> Беспилотники -> Боевые роботы

export const WARFARE_ERA_TIERS = [
  { tier: 1, key: 'swordsmen', name: 'Эпоха мечников', minEpoch: 1, icon: '⚔️', flagship: 'swordsman' },
  { tier: 2, key: 'knights', name: 'Эпоха рыцарей', minEpoch: 2, icon: '🛡️', flagship: 'knight' },
  { tier: 3, key: 'musketeers', name: 'Эпоха мушкетёров', minEpoch: 3, icon: '🔫', flagship: 'musketeer' },
  { tier: 4, key: 'tanks', name: 'Эпоха танков', minEpoch: 5, icon: '🚜', flagship: 'heavy_tank' },
  { tier: 5, key: 'aviation', name: 'Эпоха авиации', minEpoch: 6, icon: '✈️', flagship: 'jet_fighter' },
  { tier: 6, key: 'drones', name: 'Эпоха беспилотников', minEpoch: 7, icon: '🛸', flagship: 'drone_swarm' },
  { tier: 7, key: 'robots', name: 'Эпоха боевых роботов', minEpoch: 8, icon: '🤖', flagship: 'titan_mech' }
];

const RAW_UNITS = [
  // === EPOCH 1: EARLY MEDIEVAL ===
  { id: 'militia', name: 'Ополченец', epoch: 1, domain: 'land', role: 'melee', hp: 18, atk: 5, def: 4, spd: 4, range: 1, upkeep: 1, cost: { gold: 30, food: 5 }, ability: 'Стена вил (+2 защ)', upgradeTo: 'swordsman', palette: { main: '#5c4b3a', trim: '#a68d68', weapon: '#8c8c8c' } },
  { id: 'swordsman', name: 'Мечник', epoch: 1, domain: 'land', role: 'melee', hp: 26, atk: 9, def: 6, spd: 4, range: 1, upkeep: 2, cost: { gold: 55, wood: 4, food: 6 }, ability: 'Щитовой строй (+15% натиск)', upgradeTo: 'knight', palette: { main: '#3c527a', trim: '#e0bc51', weapon: '#dce4eb' } },
  { id: 'spearman', name: 'Копейщик', epoch: 1, domain: 'land', role: 'melee', hp: 24, atk: 7, def: 7, spd: 4, range: 1, upkeep: 2, cost: { gold: 48, wood: 4 }, ability: 'Фаланга (+4 защ)', upgradeTo: 'halberdier', palette: { main: '#2a4a7a', trim: '#d4af37', weapon: '#cfd8e0' } },
  { id: 'hunter', name: 'Охотник', epoch: 1, domain: 'land', role: 'ranged', hp: 16, atk: 7, def: 3, spd: 5, range: 4, upkeep: 2, cost: { gold: 52, wood: 6 }, ability: 'Лесная засада', vision: 7, upgradeTo: 'archer', palette: { main: '#2c5433', trim: '#967249', weapon: '#8c6239' } },
  { id: 'archer', name: 'Лучник', epoch: 1, domain: 'land', role: 'ranged', hp: 18, atk: 8, def: 4, spd: 4, range: 5, upkeep: 2, cost: { gold: 65, wood: 8 }, ability: 'Град стрел (+30% урон)', upgradeTo: 'crossbowman', palette: { main: '#385c3a', trim: '#d4af37', weapon: '#a67b4b' } },
  { id: 'axeman', name: 'Топорщик', epoch: 1, domain: 'land', role: 'melee', hp: 28, atk: 10, def: 5, spd: 4, range: 1, upkeep: 3, cost: { gold: 75, wood: 6 }, ability: 'Раскол щита', upgradeTo: 'halberdier', palette: { main: '#6e2c26', trim: '#b89658', weapon: '#b5bec7' } },
  { id: 'scout_rider', name: 'Конный разведчик', epoch: 1, domain: 'land', role: 'cav', hp: 26, atk: 8, def: 5, spd: 7, range: 1, upkeep: 3, cost: { gold: 85, food: 10 }, ability: 'Быстрый налёт', vision: 8, upgradeTo: 'knight', palette: { main: '#4f3d2c', trim: '#d4af37', weapon: '#c2cad1' } },
  { id: 'catapult', name: 'Катапульта', epoch: 1, domain: 'land', role: 'siege', hp: 36, atk: 16, def: 4, spd: 2, range: 6, upkeep: 4, cost: { gold: 150, wood: 26, stone: 12 }, ability: 'Камнемет (x2 по стенам)', siegePower: 2.2, upgradeTo: 'trebuchet', palette: { main: '#6b4728', trim: '#a68d68', weapon: '#8c949e' } },
  { id: 'galley', name: 'Ладья', epoch: 1, domain: 'sea', role: 'naval', hp: 45, atk: 9, def: 6, spd: 5, range: 2, upkeep: 3, cost: { gold: 110, wood: 35 }, ability: 'Таран', transportCap: 2, upgradeTo: 'caravel', palette: { main: '#6b4728', trim: '#c9a23b', weapon: '#a68258' } },

  // === EPOCH 2: HIGH KINGDOM (7) ===
  { id: 'halberdier', name: 'Алебардщик', epoch: 2, reqTech: 'iron_smelting', domain: 'land', role: 'melee', hp: 36, atk: 12, def: 11, spd: 4, range: 1, upkeep: 3, cost: { gold: 95, iron: 6 }, ability: 'Строй алебард', palette: { main: '#254275', trim: '#e0bc51', weapon: '#dce4eb' } },
  { id: 'crossbowman', name: 'Арбалетчик', epoch: 2, reqTech: 'iron_smelting', domain: 'land', role: 'ranged', hp: 26, atk: 14, def: 6, spd: 4, range: 5, upkeep: 3, cost: { gold: 105, iron: 5, wood: 6 }, ability: 'Бронебойный болт', palette: { main: '#3c3128', trim: '#d4af37', weapon: '#7a5230' } },
  { id: 'knight', name: 'Тяжёлый рыцарь', epoch: 2, reqTech: 'chivalry', domain: 'land', role: 'cav', hp: 56, atk: 18, def: 15, spd: 6, range: 1, upkeep: 5, cost: { gold: 190, iron: 12 }, ability: 'Рыцарский натиск (+40%)', palette: { main: '#1e3a6e', trim: '#ffd966', weapon: '#eef5fc' } },
  { id: 'paladin', name: 'Паладин Ордена', epoch: 2, reqTech: 'chivalry', domain: 'land', role: 'heavy', hp: 64, atk: 19, def: 17, spd: 5, range: 1, upkeep: 6, cost: { gold: 240, iron: 14 }, ability: 'Благословение (лечение)', palette: { main: '#e6dec8', trim: '#f0c446', weapon: '#fff4b3' } },
  { id: 'battering_ram', name: 'Таран', epoch: 2, reqTech: 'siege_craft', domain: 'land', role: 'siege', hp: 70, atk: 20, def: 14, spd: 3, range: 1, upkeep: 4, cost: { gold: 180, wood: 25, iron: 8 }, ability: 'Пролом стен (x2 по городам)', palette: { main: '#5e3c20', trim: '#787e85', weapon: '#4a4e54' } },
  { id: 'trebuchet', name: 'Требушет', epoch: 2, reqTech: 'siege_craft', domain: 'land', role: 'siege', hp: 42, atk: 24, def: 6, spd: 2, range: 7, upkeep: 6, cost: { gold: 260, wood: 30, stone: 15 }, ability: 'Осадный залп (AoE)', palette: { main: '#694628', trim: '#c7a454', weapon: '#9aa3ad' } },
  { id: 'caravel', name: 'Каравелла', epoch: 2, reqTech: 'shipbuilding', domain: 'sea', role: 'naval', hp: 75, atk: 16, def: 12, spd: 6, range: 3, upkeep: 5, cost: { gold: 220, wood: 45 }, ability: 'Абордаж', palette: { main: '#613c21', trim: '#e8e0cf', weapon: '#a88352' } },

  // === EPOCH 3: RENAISSANCE & GUNPOWDER (7) ===
  { id: 'pikeman', name: 'Пикинёр терции', epoch: 3, reqTech: 'line_tactics', domain: 'land', role: 'melee', hp: 48, atk: 17, def: 16, spd: 4, range: 1, upkeep: 4, cost: { gold: 145, iron: 8 }, ability: 'Каре против кавалерии', palette: { main: '#7a2222', trim: '#e5be4f', weapon: '#dce4eb' } },
  { id: 'musketeer', name: 'Мушкетёр', epoch: 3, reqTech: 'gunpowder', domain: 'land', role: 'ranged', hp: 38, atk: 24, def: 10, spd: 4, range: 5, upkeep: 5, cost: { gold: 175, iron: 10 }, ability: 'Залп шеренги (+35%)', palette: { main: '#244075', trim: '#f0c446', weapon: '#524942' } },
  { id: 'dragoon', name: 'Драгун', epoch: 3, reqTech: 'gunpowder', domain: 'land', role: 'cav', hp: 62, atk: 23, def: 14, spd: 6, range: 3, upkeep: 6, cost: { gold: 230, iron: 12 }, ability: 'Огневой манёвр', palette: { main: '#265c3a', trim: '#e0bc51', weapon: '#5e554d' } },
  { id: 'cuirassier', name: 'Кирасир', epoch: 3, reqTech: 'line_tactics', domain: 'land', role: 'cav', hp: 76, atk: 26, def: 20, spd: 6, range: 1, upkeep: 7, cost: { gold: 270, iron: 16 }, ability: 'Стальной клин', palette: { main: '#b8c4d0', trim: '#d4af37', weapon: '#eef5fc' } },
  { id: 'culverin', name: 'Полевая пушка', epoch: 3, reqTech: 'gunpowder', domain: 'land', role: 'siege', hp: 52, atk: 34, def: 9, spd: 3, range: 7, upkeep: 8, cost: { gold: 340, iron: 20 }, ability: 'Картечь (AoE)', palette: { main: '#423c38', trim: '#c79a3b', weapon: '#2e2d30' } },
  { id: 'galleon', name: 'Галеон', epoch: 3, reqTech: 'navigation', domain: 'sea', role: 'naval', hp: 130, atk: 32, def: 22, spd: 6, range: 5, upkeep: 8, cost: { gold: 380, wood: 65, iron: 18 }, ability: 'Бортовой залп', palette: { main: '#57361d', trim: '#ffd966', weapon: '#3a3838' } },
  { id: 'frigate', name: 'Фрегат', epoch: 3, reqTech: 'navigation', domain: 'sea', role: 'naval', hp: 105, atk: 29, def: 18, spd: 8, range: 5, upkeep: 7, cost: { gold: 330, wood: 55, iron: 14 }, ability: 'Перехват', palette: { main: '#453121', trim: '#e8e0cf', weapon: '#4a4745' } },

  // === EPOCH 4: INDUSTRIAL REVOLUTION (6) ===
  { id: 'rifleman', name: 'Стрелок-гвардеец', epoch: 4, reqTech: 'rifling', domain: 'land', role: 'ranged', hp: 62, atk: 34, def: 18, spd: 5, range: 6, upkeep: 6, cost: { gold: 240, steel: 10 }, ability: 'Штыковая / прицельный огонь', palette: { main: '#2b3e52', trim: '#d4af37', weapon: '#4d463e' } },
  { id: 'gatling', name: 'Пулемётный расчёт', epoch: 4, reqTech: 'rifling', domain: 'land', role: 'ranged', hp: 70, atk: 42, def: 22, spd: 3, range: 6, upkeep: 8, cost: { gold: 340, steel: 16 }, ability: 'Подавляющий огонь (Ослабление)', palette: { main: '#454b52', trim: '#c79a3b', weapon: '#2a2d33' } },
  { id: 'howitzer', name: 'Тяжёлая гаубица', epoch: 4, reqTech: 'rifling', domain: 'land', role: 'siege', hp: 74, atk: 54, def: 15, spd: 3, range: 8, upkeep: 10, cost: { gold: 460, steel: 24, coal: 10 }, ability: 'Артподготовка (AoE)', palette: { main: '#4d5247', trim: '#b89452', weapon: '#2e332b' } },
  { id: 'hussar_ind', name: 'Уланский эскадрон', epoch: 4, reqTech: 'railways', domain: 'land', role: 'cav', hp: 85, atk: 38, def: 22, spd: 7, range: 2, upkeep: 8, cost: { gold: 320, steel: 12 }, ability: 'Фланговый обход', palette: { main: '#7a1f28', trim: '#ffd966', weapon: '#d8e0e8' } },
  { id: 'ironclad', name: 'Броненосец', epoch: 4, reqTech: 'ironclads', domain: 'sea', role: 'naval', hp: 210, atk: 52, def: 38, spd: 6, range: 6, upkeep: 12, cost: { gold: 560, steel: 38, coal: 18 }, ability: 'Бронебойный калибр', palette: { main: '#475059', trim: '#c9a23b', weapon: '#282d33' } },
  { id: 'armored_train', name: 'Бронепоезд', epoch: 4, reqTech: 'railways', domain: 'land', role: 'heavy', hp: 180, atk: 50, def: 36, spd: 6, range: 6, upkeep: 12, cost: { gold: 540, steel: 36, coal: 16 }, ability: 'Залп башен', palette: { main: '#383d42', trim: '#c95c38', weapon: '#1f2326' } },

  // === EPOCH 5: MECHANIZATION (7) ===
  { id: 'infantry_mech', name: 'Мотопехота', epoch: 5, reqTech: 'combustion_engine', domain: 'land', role: 'ranged', hp: 92, atk: 48, def: 28, spd: 6, range: 6, upkeep: 9, cost: { gold: 360, steel: 16, oil: 6 }, ability: 'Окопаться (+6 защ)', palette: { main: '#4a573d', trim: '#9ca88c', weapon: '#2e332a' } },
  { id: 'light_tank', name: 'Лёгкий танк', epoch: 5, reqTech: 'armored_warfare', domain: 'land', role: 'armor', hp: 145, atk: 62, def: 42, spd: 7, range: 5, upkeep: 12, cost: { gold: 520, steel: 30, oil: 12 }, ability: 'Танковый прорыв', palette: { main: '#4a5740', trim: '#7f8c73', weapon: '#2e3629' } },
  { id: 'heavy_tank', name: 'Тяжёлый танк', epoch: 5, reqTech: 'armored_warfare', domain: 'land', role: 'armor', hp: 220, atk: 78, def: 58, spd: 5, range: 5, upkeep: 15, cost: { gold: 740, steel: 48, oil: 16 }, ability: 'Фугасный снаряд (AoE)', palette: { main: '#3d4736', trim: '#8f9c82', weapon: '#22261e' } },
  { id: 'biplane', name: 'Истребитель-биплан', epoch: 5, reqTech: 'aviation', domain: 'air', role: 'air', hp: 110, atk: 64, def: 26, spd: 9, range: 6, upkeep: 12, cost: { gold: 540, steel: 24, oil: 14 }, ability: 'Воздушный перехват', palette: { main: '#5c6b78', trim: '#e05a4f', weapon: '#c7d0d9' } },
  { id: 'bomber_ww', name: 'Бомбардировщик', epoch: 5, reqTech: 'aviation', domain: 'air', role: 'air', hp: 140, atk: 84, def: 28, spd: 7, range: 7, upkeep: 15, cost: { gold: 720, steel: 36, oil: 20 }, ability: 'Ковровая бомбардировка (AoE)', palette: { main: '#4d5863', trim: '#d4af37', weapon: '#2b3036' } },
  { id: 'submarine', name: 'Подводная лодка', epoch: 5, reqTech: 'oil_drilling', domain: 'sea', role: 'naval', hp: 160, atk: 76, def: 32, spd: 7, range: 5, upkeep: 13, cost: { gold: 640, steel: 38, oil: 16 }, ability: 'Торпедный залп', palette: { main: '#2a3640', trim: '#6e8294', weapon: '#192126' } },
  { id: 'battleship', name: 'Линкор', epoch: 5, reqTech: 'electricity', domain: 'sea', role: 'naval', hp: 310, atk: 92, def: 62, spd: 6, range: 8, upkeep: 18, cost: { gold: 980, steel: 65, oil: 24 }, ability: 'Главный калибр (AoE)', palette: { main: '#4c5966', trim: '#b8c4d0', weapon: '#252c33' } },
  { id: 'landing_craft', name: 'Десантный корабль', epoch: 5, reqTech: 'combustion_engine', domain: 'sea', role: 'naval', hp: 190, atk: 34, def: 46, spd: 7, range: 3, upkeep: 10, cost: { gold: 480, steel: 30, oil: 10 }, ability: 'Высадка десанта на берег', amphibious: true, transportCap: 5, palette: { main: '#49545e', trim: '#e0bc51', weapon: '#2b3238' } },

  // === EPOCH 6: MODERN WORLD (6) ===
  { id: 'spec_ops', name: 'Спецназ', epoch: 6, reqTech: 'modern_armor', domain: 'land', role: 'ranged', hp: 135, atk: 76, def: 44, spd: 6, range: 6, upkeep: 13, cost: { gold: 580, steel: 20, oil: 8 }, ability: 'Тактический штурм', palette: { main: '#2b333b', trim: '#59a6ff', weapon: '#1a1f24' } },
  { id: 'mbt', name: 'Основной боевой танк', epoch: 6, reqTech: 'modern_armor', domain: 'land', role: 'armor', hp: 320, atk: 112, def: 82, spd: 6, range: 6, upkeep: 20, cost: { gold: 1050, steel: 60, oil: 22 }, ability: 'Динамическая защита', palette: { main: '#575c48', trim: '#a6ad8f', weapon: '#2e3026' } },
  { id: 'attack_heli', name: 'Ударный вертолёт', epoch: 6, reqTech: 'jet_aviation', domain: 'air', role: 'air', hp: 200, atk: 108, def: 46, spd: 8, range: 7, upkeep: 18, cost: { gold: 960, steel: 42, oil: 24 }, ability: 'Ракеты воздух-земля', palette: { main: '#38453d', trim: '#ff9d52', weapon: '#1f2622' } },
  { id: 'jet_fighter', name: 'Реактивный истребитель', epoch: 6, reqTech: 'jet_aviation', domain: 'air', role: 'air', hp: 210, atk: 118, def: 52, spd: 10, range: 7, upkeep: 20, cost: { gold: 1120, steel: 50, oil: 28 }, ability: 'Сверхзвуковой удар', palette: { main: '#697887', trim: '#61c7ff', weapon: '#39424a' } },
  { id: 'mlrs', name: 'РСЗО (Ракетная система)', epoch: 6, reqTech: 'rocketry', domain: 'land', role: 'siege', hp: 165, atk: 134, def: 34, spd: 5, range: 9, upkeep: 20, cost: { gold: 1180, steel: 55, oil: 22 }, ability: 'Ракетный залп (AoE)', palette: { main: '#4d5444', trim: '#e05a4f', weapon: '#282c24' } },
  { id: 'destroyer', name: 'Ракетный эсминец', epoch: 6, reqTech: 'radar', domain: 'sea', role: 'naval', hp: 410, atk: 126, def: 78, spd: 7, range: 8, upkeep: 22, cost: { gold: 1380, steel: 80, oil: 28 }, ability: 'Крылатые ракеты', palette: { main: '#586775', trim: '#8ad4ff', weapon: '#2d353d' } },

  // === EPOCH 7: DIGITAL ERA (6) ===
  { id: 'exo_trooper', name: 'Боец в экзоскелете', epoch: 7, reqTech: 'robotics', domain: 'land', role: 'ranged', hp: 230, atk: 125, def: 78, spd: 6, range: 6, upkeep: 18, cost: { gold: 980, steel: 36, electronics: 18 }, ability: 'Кибер-прицел (+35%)', palette: { main: '#2c3d4f', trim: '#4ff2c4', weapon: '#70f7d3' } },
  { id: 'drone_swarm', name: 'Рой ударных БПЛА', epoch: 7, reqTech: 'autonomous_drones', domain: 'air', role: 'air', hp: 210, atk: 142, def: 62, spd: 10, range: 7, upkeep: 16, cost: { gold: 1080, electronics: 34 }, ability: 'Перегрузка ПВО (AoE)', upgradeTo: 'ai_interceptor', palette: { main: '#252b36', trim: '#59e3ff', weapon: '#8cf0ff' } },
  { id: 'recon_drone', name: 'Разведывательный БПЛА', epoch: 7, reqTech: 'autonomous_drones', domain: 'air', role: 'support', hp: 120, atk: 42, def: 38, spd: 12, range: 6, upkeep: 10, cost: { gold: 640, electronics: 22 }, ability: 'Дальняя разведка (радиус 12)', vision: 12, palette: { main: '#2c3645', trim: '#4ff2c4', weapon: '#9bf7de' } },
  { id: 'stealth_jet', name: 'Стелс-бомбардировщик', epoch: 7, reqTech: 'stealth_tech', domain: 'air', role: 'air', hp: 290, atk: 168, def: 76, spd: 10, range: 8, upkeep: 24, cost: { gold: 1580, steel: 55, electronics: 38 }, ability: 'Невидимый удар (без ответа)', palette: { main: '#1c2026', trim: '#c07dff', weapon: '#9261cc' } },
  { id: 'combat_ugv', name: 'Боевой робот-танк', epoch: 7, reqTech: 'autonomous_drones', domain: 'land', role: 'armor', hp: 430, atk: 158, def: 108, spd: 7, range: 7, upkeep: 22, cost: { gold: 1480, steel: 68, electronics: 32 }, ability: 'Авторемонт', palette: { main: '#333d47', trim: '#ff9d52', weapon: '#ffb578' } },
  { id: 'cyber_warfare', name: 'Комплекс РЭБ', epoch: 7, reqTech: 'global_internet', domain: 'land', role: 'support', hp: 220, atk: 98, def: 68, spd: 6, range: 8, upkeep: 18, cost: { gold: 1220, electronics: 42 }, ability: 'ЭМИ-импульс (Ослабление)', palette: { main: '#223845', trim: '#4ff2c4', weapon: '#80ffdb' } },
  { id: 'carrier', name: 'Атомный авианосец', epoch: 7, reqTech: 'satellites', domain: 'sea', role: 'naval', hp: 620, atk: 175, def: 112, spd: 7, range: 9, upkeep: 30, cost: { gold: 2200, steel: 110, electronics: 52 }, ability: 'Авиакрыло (AoE)', palette: { main: '#465463', trim: '#59e3ff', weapon: '#2a333d' } },

  // === EPOCH 8: AI SINGULARITY (6) ===
  { id: 'android_guard', name: 'Автономный андроид', epoch: 8, reqTech: 'autonomous_industry', domain: 'land', role: 'ranged', hp: 360, atk: 195, def: 128, spd: 7, range: 7, upkeep: 22, cost: { gold: 1650, steel: 48, electronics: 42 }, ability: 'Роевой интеллект', palette: { main: '#e2e8f0', trim: '#59e3ff', weapon: '#8cf0ff' } },
  { id: 'titan_mech', name: 'Штурмовой Мех «Титан»', epoch: 8, reqTech: 'energy_shields', domain: 'land', role: 'heavy', hp: 680, atk: 245, def: 168, spd: 6, range: 7, upkeep: 32, cost: { gold: 2650, steel: 110, electronics: 68 }, ability: 'Плазменный щит и залп', palette: { main: '#2a3040', trim: '#c07dff', weapon: '#e0b3ff' } },
  { id: 'hover_tank', name: 'Гравитанк «Аврора»', epoch: 8, reqTech: 'fusion_energy', domain: 'land', role: 'armor', hp: 560, atk: 230, def: 148, spd: 9, range: 8, upkeep: 28, cost: { gold: 2350, steel: 90, electronics: 64 }, ability: 'Рельсотрон (игнор брони)', palette: { main: '#38465e', trim: '#4ff2c4', weapon: '#80ffdb' } },
  { id: 'ai_interceptor', name: 'ИИ-перехватчик «Валькирия»', epoch: 8, reqTech: 'orbital_weapons', domain: 'air', role: 'air', hp: 420, atk: 255, def: 118, spd: 11, range: 8, upkeep: 28, cost: { gold: 2450, steel: 75, electronics: 72 }, ability: 'Гиперзвуковой лазер', palette: { main: '#1e2433', trim: '#59e3ff', weapon: '#b5f5ff' } },
  { id: 'orbital_laser', name: 'Орбитальный узел «Гелиос»', epoch: 8, reqTech: 'orbital_weapons', domain: 'air', role: 'siege', hp: 520, atk: 310, def: 135, spd: 8, range: 10, upkeep: 36, cost: { gold: 3400, steel: 120, electronics: 110 }, ability: 'Орбитальный луч (AoE)', palette: { main: '#252238', trim: '#ffe57f', weapon: '#fff2b3' } },
  { id: 'precursor_avatar', name: 'Аватар Сингулярности', epoch: 8, reqTech: 'agi_core', domain: 'air', role: 'heavy', hp: 920, atk: 360, def: 210, spd: 9, range: 9, upkeep: 40, cost: { gold: 4500, electronics: 160, compute: 80 }, ability: 'Квантовый коллапс (AoE)', palette: { main: '#18142b', trim: '#d58cff', weapon: '#ffffff' } }
];

const UPGRADE_DEFAULTS = {
  knight: 'musketeer',
  halberdier: 'pikeman',
  crossbowman: 'musketeer',
  trebuchet: 'culverin',
  battering_ram: 'culverin',
  musketeer: 'rifleman',
  pikeman: 'rifleman',
  culverin: 'howitzer',
  caravel: 'galleon',
  galleon: 'ironclad',
  frigate: 'ironclad',
  rifleman: 'infantry_mech',
  howitzer: 'mlrs',
  ironclad: 'battleship',
  light_tank: 'mbt',
  heavy_tank: 'mbt',
  biplane: 'jet_fighter',
  bomber_ww: 'stealth_jet',
  battleship: 'destroyer',
  mbt: 'combat_ugv',
  jet_fighter: 'drone_swarm',
  destroyer: 'carrier',
  exo_trooper: 'android_guard',
  combat_ugv: 'titan_mech'
};

function inferEraTier(u) {
  if (u.epoch <= 1) return 1; // мечники
  if (u.epoch === 2) return 2; // рыцари
  if (u.epoch === 3 || u.epoch === 4) return 3; // мушкетёры / порох
  if (u.epoch === 5) return u.domain === 'air' ? 5 : 4; // танки / ранняя авиация
  if (u.epoch === 6) return u.domain === 'air' ? 5 : 4; // современная авиация / танки
  if (u.epoch === 7) return 6; // беспилотники
  return 7; // боевые роботы
}

export const UNITS = RAW_UNITS.map(u => ({
  ...u,
  eraTier: u.eraTier ?? inferEraTier(u),
  siegePower: u.siegePower ?? (u.role === 'siege' ? 2.4 : u.role === 'armor' ? 1.45 : u.role === 'air' ? 1.35 : 1.0),
  vision: u.vision ?? (u.domain === 'air' ? 9 : u.role === 'cav' ? 7 : u.domain === 'sea' ? 6 : 5),
  supplyCost: u.supplyCost ?? Math.max(1, Math.round(u.upkeep * 0.7)),
  transportCap: u.transportCap ?? (u.domain === 'sea' ? (u.epoch >= 5 ? 4 : 2) : 0),
  amphibious: u.amphibious ?? (u.domain === 'sea' || u.domain === 'air'),
  upgradeTo: u.upgradeTo ?? UPGRADE_DEFAULTS[u.id] ?? null
}));

export const UNIT_MAP = Object.fromEntries(UNITS.map(u => [u.id, u]));
