// 8 Historical & Futuristic Epochs + 12 Progressive Resources

export const RESOURCES = [
  { id: 'gold', name: 'Золото', short: 'Зол', color: '#f5c842', epoch: 1 },
  { id: 'wood', name: 'Древесина', short: 'Древ', color: '#a87643', epoch: 1 },
  { id: 'stone', name: 'Камень', short: 'Кам', color: '#9ea8b3', epoch: 1 },
  { id: 'food', name: 'Еда', short: 'Еда', color: '#78d468', epoch: 1 },
  { id: 'iron', name: 'Железо', short: 'Жел', color: '#8f9eb0', epoch: 2 },
  { id: 'science', name: 'Наука', short: 'Наук', color: '#61c7ff', epoch: 1 },
  { id: 'coal', name: 'Уголь', short: 'Угл', color: '#6e7580', epoch: 4 },
  { id: 'steel', name: 'Сталь', short: 'Стал', color: '#bfd0e0', epoch: 4 },
  { id: 'oil', name: 'Нефть', short: 'Нефт', color: '#7d6855', epoch: 5 },
  { id: 'power', name: 'Энергия', short: 'Энрг', color: '#ffe854', epoch: 5 },
  { id: 'electronics', name: 'Электроника', short: 'Элек', color: '#4ff2c4', epoch: 7 },
  { id: 'compute', name: 'Вычисления', short: 'Выч', color: '#c07dff', epoch: 7 }
];

export const EPOCHS = [
  {
    id: 1,
    key: 'early_medieval',
    name: 'Раннее Средневековье',
    years: '500 – 1100 гг.',
    theme: 'medieval',
    archStyle: 'timber',
    transport: 'carts',
    musicStyle: 'medieval',
    desc: 'Деревянные поселения, частоколы, земледелие и становление первых дружин.',
    unlockResources: ['gold', 'wood', 'stone', 'food', 'science'],
    req: null
  },
  {
    id: 2,
    key: 'high_kingdom',
    name: 'Расцвет Королевства',
    years: '1100 – 1450 гг.',
    theme: 'medieval',
    archStyle: 'stone_castle',
    transport: 'knights_carts',
    musicStyle: 'orchestral',
    desc: 'Каменные замки, рыцарские ордена, кузницы, гильдии купцов и первые университеты.',
    unlockResources: ['iron'],
    req: { techs: ['masonry', 'iron_smelting'], minPop: 35, minBuildings: 6, minTechCount: 5 }
  },
  {
    id: 3,
    key: 'renaissance',
    name: 'Научная революция',
    years: '1450 – 1750 гг.',
    theme: 'renaissance',
    archStyle: 'renaissance',
    transport: 'carriages',
    musicStyle: 'orchestral',
    desc: 'Обсерватория, книгопечатание, банковское дело, порох и первые мануфактуры.',
    unlockResources: [],
    req: { techs: ['gunpowder', 'banking', 'bridge_building', 'writing'], minPop: 70, minBuildings: 11, minTechCount: 14 }
  },
  {
    id: 4,
    key: 'industrial',
    name: 'Промышленная Революция',
    years: '1750 – 1900 гг.',
    theme: 'industrial',
    archStyle: 'brick_factory',
    transport: 'steam_trains',
    musicStyle: 'industrial',
    desc: 'Паровые машины, сталелитейные заводы, угольные шахты, железные дороги и массовое производство.',
    unlockResources: ['coal', 'steel'],
    req: { techs: ['steam_engine', 'metallurgy'], minPop: 120, minBuildings: 16, minTechCount: 26 }
  },
  {
    id: 5,
    key: 'mechanization',
    name: 'Эпоха Механизации',
    years: '1900 – 1955 гг.',
    theme: 'industrial',
    archStyle: 'art_deco',
    transport: 'cars',
    musicStyle: 'industrial',
    desc: 'Электрификация, нефтедобыча, автомобили, танки, авиация и радиосвязь.',
    unlockResources: ['oil', 'power'],
    req: { techs: ['electricity', 'combustion_engine'], minPop: 190, minBuildings: 22, minTechCount: 40 }
  },
  {
    id: 6,
    key: 'modern',
    name: 'Современный Мир',
    years: '1955 – 2005 гг.',
    theme: 'modern',
    archStyle: 'glass_steel',
    transport: 'modern_cars',
    musicStyle: 'modern',
    desc: 'Небоскрёбы, международная экономика, аэропорты, реактивная авиация и атомная энергия.',
    unlockResources: [],
    req: { techs: ['nuclear_power', 'jet_aviation'], minPop: 280, minBuildings: 28, minTechCount: 56 }
  },
  {
    id: 7,
    key: 'digital',
    name: 'Цифровая Эра',
    years: '2005 – 2035 гг.',
    theme: 'futuristic',
    archStyle: 'cyber_glass',
    transport: 'ev_drones',
    musicStyle: 'electronic',
    desc: 'Интернет, микроэлектроника, дата-центры, спутники, робототехника и беспилотные войска.',
    unlockResources: ['electronics', 'compute'],
    req: { techs: ['microprocessors', 'global_internet'], minPop: 380, minBuildings: 34, minTechCount: 74 }
  },
  {
    id: 8,
    key: 'ai_singularity',
    name: 'Эпоха Искусственного Интеллекта',
    years: '2035+ гг.',
    theme: 'futuristic',
    archStyle: 'utopian_ai',
    transport: 'hover_craft',
    musicStyle: 'electronic',
    desc: 'Создание собственного ИИ, умные города, термоядерный синтез, орбитальные комплексы и тайна Предтеч.',
    unlockResources: [],
    req: { techs: ['neural_architectures', 'quantum_computing'], minPop: 500, minBuildings: 40, minTechCount: 90 }
  }
];

export const SEASONS = [
  { id: 'spring', name: 'Весна', foodMult: 1.05, moveMult: 1.0, tint: 'rgba(130, 210, 120, 0.05)' },
  { id: 'summer', name: 'Лето', foodMult: 1.15, moveMult: 1.0, tint: 'rgba(255, 220, 130, 0.06)' },
  { id: 'autumn', name: 'Осень', foodMult: 1.0, moveMult: 1.0, tint: 'rgba(220, 130, 50, 0.08)' },
  { id: 'winter', name: 'Зима', foodMult: 0.82, moveMult: 0.9, tint: 'rgba(150, 200, 255, 0.12)' }
];
