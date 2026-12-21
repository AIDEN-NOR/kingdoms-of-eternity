// 64 Distinct Buildings across 10 Categories and 8 Epochs
// Categories: residential, industrial, production, military, science, economic, cultural, energy, defense, wonder

export const BUILDING_CATEGORIES = [
  { id: 'residential', name: 'Жилые' },
  { id: 'production', name: 'Производственные' },
  { id: 'industrial', name: 'Промышленные' },
  { id: 'economic', name: 'Экономические' },
  { id: 'military', name: 'Военные' },
  { id: 'science', name: 'Научные' },
  { id: 'cultural', name: 'Культурные' },
  { id: 'energy', name: 'Энергетические' },
  { id: 'defense', name: 'Оборонительные' },
  { id: 'wonder', name: 'Чудеса света' }
];

export const BUILDINGS = [
  // ================= RESIDENTIAL (7) =================
  {
    id: 'hut', name: 'Деревянная изба', cat: 'residential', epoch: 1, sprite: 'hut',
    cost: { wood: 25, gold: 40 }, popCap: 10, workers: 0, happiness: 1,
    desc: 'Базовое жильё для поселенцев (+10 к лимиту населения).'
  },
  {
    id: 'stone_house', name: 'Каменный дом', cat: 'residential', epoch: 2, reqTech: 'masonry', sprite: 'stone_house',
    cost: { stone: 30, wood: 20, gold: 100 }, popCap: 22, workers: 0, happiness: 2,
    desc: 'Прочный городской дом (+22 к населению, +2 счастья).'
  },
  {
    id: 'manor', name: 'Купеческая усадьба', cat: 'residential', epoch: 3, reqTech: 'urban_planning', sprite: 'manor',
    cost: { stone: 45, wood: 30, gold: 220 }, popCap: 35, workers: 0, happiness: 4, produces: { gold: 18 },
    desc: 'Престижный квартал знати (+35 населения, +18 золота).'
  },
  {
    id: 'tenement', name: 'Рабочий квартал', cat: 'residential', epoch: 4, reqTech: 'industrial_housing', sprite: 'tenement',
    cost: { stone: 60, steel: 15, gold: 320 }, popCap: 60, workers: 0, happiness: -1,
    desc: 'Плотная городская застройка для рабочих заводов (+60 населения).'
  },
  {
    id: 'apartments', name: 'Жилой комплекс', cat: 'residential', epoch: 5, reqTech: 'reinforced_concrete', sprite: 'apartments',
    cost: { stone: 80, steel: 35, gold: 520 }, popCap: 95, workers: 0, consumes: { power: 4 }, happiness: 2,
    desc: 'Многоэтажный электрифицированный жилой квартал (+95 населения).'
  },
  {
    id: 'skyscraper_res', name: 'Жилой небоскрёб', cat: 'residential', epoch: 6, reqTech: 'skyscrapers', sprite: 'skyscraper',
    cost: { steel: 80, stone: 90, gold: 1100 }, popCap: 165, workers: 0, consumes: { power: 10 }, happiness: 4,
    desc: 'Высотная башня современного мегаполиса (+165 населения).'
  },
  {
    id: 'arcology', name: 'Умная аркология', cat: 'residential', epoch: 8, reqTech: 'smart_cities', sprite: 'arcology',
    cost: { steel: 150, electronics: 80, gold: 2800 }, popCap: 320, workers: 0, consumes: { power: 18 }, happiness: 10, pollution: -8,
    desc: 'Автономный эко-небоскрёб эпохи ИИ (+320 населения, снижает загрязнение).'
  },

  // ================= PRODUCTION (10) =================
  {
    id: 'farm', name: 'Ферма', cat: 'production', epoch: 1, sprite: 'farm',
    cost: { wood: 20, gold: 35 }, workers: 4, produces: { food: 16 }, adjWaterBonus: 0.5,
    desc: 'Производит еду (+16). У воды даёт +50% урожая.'
  },
  {
    id: 'lumber_camp', name: 'Лесопилка', cat: 'production', epoch: 1, sprite: 'lumber',
    cost: { wood: 15, gold: 40 }, workers: 4, produces: { wood: 14 },
    desc: 'Заготавливает древесину (+14/ход).'
  },
  {
    id: 'quarry', name: 'Каменоломня', cat: 'production', epoch: 1, sprite: 'quarry',
    cost: { wood: 30, gold: 55 }, workers: 5, produces: { stone: 12 }, pollution: 2,
    desc: 'Добывает строительный камень (+12/ход).'
  },
  {
    id: 'hunters_lodge', name: 'Охотничий стан', cat: 'production', epoch: 1, sprite: 'hunter',
    cost: { wood: 25, gold: 50 }, workers: 3, produces: { food: 10, gold: 12 },
    desc: 'Обеспечивает дичью и пушниной (+10 еды, +12 золота).'
  },
  {
    id: 'windmill', name: 'Ветряная мельница', cat: 'production', epoch: 2, reqTech: 'crop_rotation', sprite: 'windmill',
    cost: { wood: 55, stone: 30, gold: 140 }, workers: 5, produces: { food: 34 }, adjWaterBonus: 0.3,
    desc: 'Перемалывает зерно в промышленных объёмах (+34 еды).'
  },
  {
    id: 'iron_mine', name: 'Железный рудник', cat: 'production', epoch: 2, reqTech: 'iron_smelting', sprite: 'mine',
    cost: { wood: 45, stone: 40, gold: 160 }, workers: 6, produces: { iron: 12 }, pollution: 4,
    desc: 'Добывает железную руду для кузниц и сталелитейных (+12 железа).'
  },
  {
    id: 'coal_mine', name: 'Угольная шахта', cat: 'production', epoch: 4, reqTech: 'deep_mining', sprite: 'mine',
    cost: { wood: 60, stone: 70, gold: 320 }, workers: 8, produces: { coal: 16 }, pollution: 8,
    desc: 'Добывает каменный уголь для заводов и электростанций (+16 угля).'
  },
  {
    id: 'oil_derrick', name: 'Нефтяная вышка', cat: 'production', epoch: 5, reqTech: 'oil_drilling', sprite: 'oil',
    cost: { steel: 45, gold: 560 }, workers: 7, produces: { oil: 16 }, pollution: 10,
    desc: 'Добывает сырую нефть для бронетехники и авиации (+16 нефти).'
  },
  {
    id: 'hydroponics', name: 'Гидропонная ферма', cat: 'production', epoch: 7, reqTech: 'biotech_agro', sprite: 'hydroponics',
    cost: { steel: 70, electronics: 30, gold: 1200 }, workers: 5, consumes: { power: 8 }, produces: { food: 110 }, pollution: -4,
    desc: 'Высокотехнологичное производство пищи (+110 еды).'
  },
  {
    id: 'nano_extractor', name: 'Автономный экстрактор', cat: 'production', epoch: 8, reqTech: 'autonomous_industry', sprite: 'nano',
    cost: { steel: 130, electronics: 90, gold: 2400 }, workers: 2, consumes: { power: 16 }, produces: { iron: 32, coal: 28, stone: 35 }, pollution: 2,
    desc: 'Роботизированный комплекс глубокой добычи сырья.'
  },

  // ================= INDUSTRIAL (8) =================
  {
    id: 'smithy', name: 'Кузница', cat: 'industrial', epoch: 2, reqTech: 'iron_smelting', sprite: 'smithy',
    cost: { wood: 40, stone: 45, gold: 160 }, workers: 5, consumes: { iron: 3 }, produces: { gold: 38 }, pollution: 4,
    desc: 'Куёт оружие и инструменты (3 железа → +38 золота, +10% мощи войск).'
  },
  {
    id: 'manufactory', name: 'Мануфактура', cat: 'industrial', epoch: 3, reqTech: 'guilds', sprite: 'factory',
    cost: { wood: 70, stone: 80, gold: 320 }, workers: 8, consumes: { wood: 4, iron: 3 }, produces: { gold: 85 }, pollution: 6,
    desc: 'Раннее промышленное предприятие (+85 золота/ход).'
  },
  {
    id: 'steel_mill', name: 'Сталелитейный завод', cat: 'industrial', epoch: 4, reqTech: 'metallurgy', sprite: 'factory',
    cost: { stone: 90, iron: 45, gold: 480 }, workers: 10, consumes: { iron: 8, coal: 6 }, produces: { steel: 14 }, pollution: 14, adjRoadBonus: 0.25,
    desc: 'Ключевая цепочка: 8 железа + 6 угля → 14 стали. У дороги +25%.'
  },
  {
    id: 'steam_factory', name: 'Паровая фабрика', cat: 'industrial', epoch: 4, reqTech: 'steam_engine', sprite: 'factory',
    cost: { stone: 100, steel: 30, gold: 620 }, workers: 12, consumes: { coal: 6, steel: 4 }, produces: { gold: 170 }, pollution: 15, adjRoadBonus: 0.25,
    desc: 'Массовое производство товаров на паровой тяге (+170 золота).'
  },
  {
    id: 'auto_plant', name: 'Автомобильный завод', cat: 'industrial', epoch: 5, reqTech: 'assembly_line', sprite: 'factory_mod',
    cost: { steel: 80, stone: 80, gold: 980 }, workers: 14, consumes: { steel: 8, oil: 5, power: 10 }, produces: { gold: 280 }, pollution: 14, adjRoadBonus: 0.25,
    desc: 'Конвейерное производство техники и транспорта (+280 золота).'
  },
  {
    id: 'electronics_fab', name: 'Завод электроники', cat: 'industrial', epoch: 7, reqTech: 'microprocessors', sprite: 'fab',
    cost: { steel: 110, gold: 1600 }, workers: 10, consumes: { steel: 6, power: 16 }, produces: { electronics: 16 }, pollution: 6,
    desc: 'Чистые комнаты для выпуска чипов (6 стали + 16 энергии → 16 электроники).'
  },
  {
    id: 'robotics_plant', name: 'Завод робототехники', cat: 'industrial', epoch: 7, reqTech: 'robotics', sprite: 'fab',
    cost: { steel: 140, electronics: 55, gold: 2200 }, workers: 6, consumes: { steel: 10, electronics: 8, power: 20 }, produces: { gold: 480, steel: 12 }, pollution: 4,
    desc: 'Автоматизированное производство промышленных и боевых роботов.'
  },
  {
    id: 'ai_foundry', name: 'Автономная мегафабрика', cat: 'industrial', epoch: 8, reqTech: 'autonomous_industry', sprite: 'nano',
    cost: { steel: 200, electronics: 120, gold: 3400 }, workers: 2, consumes: { power: 28 }, produces: { steel: 30, electronics: 26, gold: 620 }, pollution: 2,
    desc: 'Самоуправляемый производственный комплекс под управлением ИИ.'
  },

  // ================= ECONOMIC (7) =================
  {
    id: 'market', name: 'Рыночная площадь', cat: 'economic', epoch: 1, sprite: 'market',
    cost: { wood: 35, gold: 80 }, workers: 4, produces: { gold: 32 }, happiness: 2,
    desc: 'Центр торговли поселения (+32 золота, +2 счастья).'
  },
  {
    id: 'granary', name: 'Амбар', cat: 'economic', epoch: 1, reqTech: 'agriculture', sprite: 'granary',
    cost: { wood: 40, stone: 15, gold: 90 }, workers: 2, produces: { food: 12 },
    desc: 'Запасы зерна, ускоряют рост населения на +15%.'
  },
  {
    id: 'guild_hall', name: 'Купеческая гильдия', cat: 'economic', epoch: 2, reqTech: 'trade_routes', sprite: 'manor',
    cost: { stone: 60, wood: 45, gold: 240 }, workers: 6, produces: { gold: 75 },
    desc: 'Организует торговые караваны (+75 золота/ход).'
  },
  {
    id: 'bank', name: 'Королевский банк', cat: 'economic', epoch: 3, reqTech: 'banking', sprite: 'bank',
    cost: { stone: 95, gold: 450 }, workers: 8, produces: { gold: 155 },
    desc: 'Кредиты, векселя и рост казны (+155 золота/ход).'
  },
  {
    id: 'rail_depot', name: 'Железнодорожный узел', cat: 'economic', epoch: 4, reqTech: 'railways', sprite: 'depot',
    cost: { steel: 55, stone: 70, gold: 680 }, workers: 8, consumes: { coal: 4 }, produces: { gold: 210 }, pollution: 6,
    desc: 'Ускоряет логистику и торговлю между городами (+210 золота).'
  },
  {
    id: 'stock_exchange', name: 'Мировая биржа', cat: 'economic', epoch: 6, reqTech: 'global_markets', sprite: 'skyscraper',
    cost: { steel: 110, stone: 80, gold: 1450 }, workers: 12, consumes: { power: 12 }, produces: { gold: 460 },
    desc: 'Финансовый центр современной эпохи (+460 золота/ход).'
  },
  {
    id: 'airport', name: 'Международный аэропорт', cat: 'economic', epoch: 6, reqTech: 'jet_aviation', sprite: 'airport',
    cost: { steel: 130, oil: 30, gold: 1700 }, workers: 14, consumes: { power: 14, oil: 5 }, produces: { gold: 420 }, happiness: 4, pollution: 8,
    desc: 'Связывает империю воздушными маршрутами (+420 золота, +4 счастья).'
  },

  // ================= MILITARY (8) =================
  {
    id: 'barracks', name: 'Казармы ополчения', cat: 'military', epoch: 1, sprite: 'barracks',
    cost: { wood: 45, stone: 20, gold: 110 }, workers: 3, unlocksTier: 1,
    desc: 'Обучение пехоты и лучников Раннего Средневековья.'
  },
  {
    id: 'stables', name: 'Рыцарские конюшни', cat: 'military', epoch: 2, reqTech: 'chivalry', sprite: 'stables',
    cost: { wood: 65, stone: 55, gold: 260 }, workers: 4, unlocksTier: 2,
    desc: 'Подготовка рыцарей, кавалерии и осадных машин.'
  },
  {
    id: 'gunsmith', name: 'Оружейный арсенал', cat: 'military', epoch: 3, reqTech: 'gunpowder', sprite: 'barracks',
    cost: { stone: 85, iron: 35, gold: 420 }, workers: 5, unlocksTier: 3,
    desc: 'Производство мушкетов, пушек и подготовка стрелков Ренессанса.'
  },
  {
    id: 'shipyard', name: 'Военная верфь', cat: 'military', epoch: 3, reqTech: 'navigation', sprite: 'shipyard',
    cost: { wood: 110, stone: 60, gold: 480 }, workers: 6, unlocksTier: 3,
    desc: 'Строительство боевых кораблей и морских экспедиций.'
  },
  {
    id: 'armory_ind', name: 'Артиллерийский завод', cat: 'military', epoch: 4, reqTech: 'rifling', sprite: 'factory',
    cost: { steel: 65, stone: 75, gold: 750 }, workers: 8, consumes: { steel: 4 }, unlocksTier: 4,
    desc: 'Выпуск гаубиц, бронепоездов и стрелковых дивизий.'
  },
  {
    id: 'tank_factory', name: 'Танковый завод', cat: 'military', epoch: 5, reqTech: 'armored_warfare', sprite: 'factory_mod',
    cost: { steel: 110, oil: 30, gold: 1200 }, workers: 10, consumes: { power: 10, steel: 5 }, unlocksTier: 5,
    desc: 'Сборка танков, САУ и механизированной пехоты.'
  },
  {
    id: 'airbase', name: 'Военный аэродром', cat: 'military', epoch: 5, reqTech: 'aviation', sprite: 'airport',
    cost: { steel: 100, oil: 35, gold: 1350 }, workers: 10, consumes: { power: 10, oil: 4 }, unlocksTier: 6,
    desc: 'Базирование истребителей, бомбардировщиков и вертолётов.'
  },
  {
    id: 'drone_command', name: 'Центр БПЛА и Мехов', cat: 'military', epoch: 7, reqTech: 'autonomous_drones', sprite: 'datacenter',
    cost: { steel: 150, electronics: 80, gold: 2400 }, workers: 6, consumes: { power: 18, compute: 6 }, unlocksTier: 7,
    desc: 'Выпуск роев дронов, боевых роботов и техники эпохи ИИ.'
  },

  // ================= SCIENCE (7) =================
  {
    id: 'scribe_hut', name: 'Скрипторий', cat: 'science', epoch: 1, sprite: 'library',
    cost: { wood: 35, gold: 75 }, workers: 3, produces: { science: 8 }, education: 5,
    desc: 'Переписчики и мудрецы (+8 науки/ход, +5 образования).'
  },
  {
    id: 'university', name: 'Университет', cat: 'science', epoch: 2, reqTech: 'education_sys', sprite: 'university',
    cost: { stone: 85, wood: 50, gold: 320 }, workers: 6, produces: { science: 22 }, education: 14,
    desc: 'Высшее образование и трактаты (+22 науки, +14 образования).'
  },
  {
    id: 'observatory', name: 'Обсерватория', cat: 'science', epoch: 3, reqTech: 'astronomy', sprite: 'observatory',
    cost: { stone: 95, gold: 480 }, workers: 6, produces: { science: 36 }, education: 10,
    desc: 'Изучение звёзд и древних артефактов (+36 науки).'
  },
  {
    id: 'research_lab', name: 'Научная лаборатория', cat: 'science', epoch: 5, reqTech: 'modern_physics', sprite: 'lab',
    cost: { steel: 75, stone: 60, gold: 920 }, workers: 8, consumes: { power: 8 }, produces: { science: 65 }, education: 16,
    desc: 'Фундаментальные исследования физики и химии (+65 науки).'
  },
  {
    id: 'datacenter', name: 'Дата-центр', cat: 'science', epoch: 7, reqTech: 'global_internet', sprite: 'datacenter',
    cost: { steel: 110, electronics: 60, gold: 1800 }, workers: 6, consumes: { power: 22, electronics: 4 }, produces: { compute: 24, science: 45 },
    desc: 'Серверные кластеры (22 энергии + 4 электроники → +24 вычислений, +45 науки).'
  },
  {
    id: 'quantum_lab', name: 'Квантовый центр', cat: 'science', epoch: 7, reqTech: 'quantum_computing', sprite: 'datacenter',
    cost: { steel: 140, electronics: 95, gold: 2600 }, workers: 6, consumes: { power: 28, electronics: 6 }, produces: { compute: 55, science: 95 },
    desc: 'Квантовые процессоры для создания ИИ (+55 вычислений, +95 науки).'
  },
  {
    id: 'spaceport', name: 'Космодром', cat: 'science', epoch: 8, reqTech: 'orbital_stations', sprite: 'spaceport',
    cost: { steel: 280, electronics: 160, gold: 4500 }, workers: 12, consumes: { power: 35, oil: 10 }, produces: { science: 140, compute: 35 },
    desc: 'Запуск спутников и шаг к Космической победе!'
  },

  // ================= CULTURAL & SOCIAL (6) =================
  {
    id: 'tavern', name: 'Таверна', cat: 'cultural', epoch: 1, sprite: 'tavern',
    cost: { wood: 35, gold: 65 }, workers: 3, happiness: 7, produces: { gold: 14 },
    desc: 'Поднимает боевой дух и счастье жителей (+7 счастья).'
  },
  {
    id: 'clinic', name: 'Лазарет / Больница', cat: 'cultural', epoch: 2, reqTech: 'herbalism', sprite: 'clinic',
    cost: { stone: 50, wood: 35, gold: 190 }, workers: 4, medicine: 15, happiness: 5,
    desc: 'Снижает риск эпидемий и ускоряет прирост населения (+15 медицины).'
  },
  {
    id: 'theater', name: 'Театр и Консерватория', cat: 'cultural', epoch: 3, reqTech: 'printing_press', sprite: 'theater',
    cost: { stone: 80, wood: 55, gold: 380 }, workers: 5, happiness: 14, produces: { gold: 30 },
    desc: 'Культурный расцвет державы (+14 счастья, +30 золота).'
  },
  {
    id: 'hospital', name: 'Современный госпиталь', cat: 'cultural', epoch: 5, reqTech: 'antibiotics', sprite: 'clinic',
    cost: { steel: 65, stone: 75, gold: 880 }, workers: 8, consumes: { power: 8 }, medicine: 35, happiness: 10,
    desc: 'Передовая медицина (+35 медицины, +10 счастья).'
  },
  {
    id: 'eco_park', name: 'Эко-парк мегаполиса', cat: 'cultural', epoch: 6, reqTech: 'ecology', sprite: 'park',
    cost: { stone: 40, wood: 40, gold: 650 }, workers: 3, happiness: 12, pollution: -16,
    desc: 'Очищает воздух от промышленного смога (-16 загрязнения, +12 счастья).'
  },
  {
    id: 'holo_hub', name: 'Нейро-культурный центр', cat: 'cultural', epoch: 8, reqTech: 'smart_cities', sprite: 'arcology',
    cost: { steel: 90, electronics: 65, gold: 1900 }, workers: 4, consumes: { power: 12 }, happiness: 24, education: 20,
    desc: 'Синтез искусства и науки будущего (+24 счастья, +20 образования).'
  },

  // ================= ENERGY (5) =================
  {
    id: 'coal_plant', name: 'Угольная ТЭС', cat: 'energy', epoch: 5, reqTech: 'electricity', sprite: 'powerplant',
    cost: { steel: 60, stone: 70, gold: 620 }, workers: 6, consumes: { coal: 8 }, produces: { power: 42 }, pollution: 18,
    desc: 'Вырабатывает электроэнергию из угля (8 угля → +42 энергии).'
  },
  {
    id: 'hydro_dam', name: 'Гидроэлектростанция', cat: 'energy', epoch: 5, reqTech: 'hydropower', sprite: 'powerplant',
    cost: { steel: 95, stone: 120, gold: 960 }, workers: 5, produces: { power: 58 }, pollution: 0, adjWaterBonus: 0.4,
    desc: 'Чистая энергия рек (+58 энергии, у воды +40%).'
  },
  {
    id: 'nuclear_plant', name: 'Атомная электростанция', cat: 'energy', epoch: 6, reqTech: 'nuclear_power', sprite: 'nuclear',
    cost: { steel: 150, stone: 120, gold: 1850 }, workers: 8, produces: { power: 135 }, pollution: 2,
    desc: 'Колоссальная мощность для мегаполисов и дата-центров (+135 энергии).'
  },
  {
    id: 'solar_array', name: 'Солнечная станция', cat: 'energy', epoch: 7, reqTech: 'renewable_energy', sprite: 'solar',
    cost: { steel: 90, electronics: 45, gold: 1450 }, workers: 3, produces: { power: 85 }, pollution: -6,
    desc: 'Экологичная энергетика (+85 энергии, -6 загрязнения).'
  },
  {
    id: 'fusion_reactor', name: 'Термоядерный реактор', cat: 'energy', epoch: 8, reqTech: 'fusion_energy', sprite: 'fusion',
    cost: { steel: 220, electronics: 140, gold: 3800 }, workers: 4, produces: { power: 340 }, pollution: -10,
    desc: 'Энергия звёзд в руках вашей цивилизации (+340 энергии).'
  },

  // ================= DEFENSE (4) =================
  {
    id: 'palisade', name: 'Частокол и башня', cat: 'defense', epoch: 1, sprite: 'tower',
    cost: { wood: 35, gold: 60 }, workers: 1, defense: 18,
    desc: 'Деревянные укрепления (+18 к обороне города).'
  },
  {
    id: 'stone_wall', name: 'Каменный бастион', cat: 'defense', epoch: 2, reqTech: 'fortifications', sprite: 'castle_wall',
    cost: { stone: 75, gold: 210 }, workers: 2, defense: 45,
    desc: 'Крепостные стены и бойницы (+45 к обороне).'
  },
  {
    id: 'aa_bunker', name: 'Бункер ПВО и радар', cat: 'defense', epoch: 6, reqTech: 'radar', sprite: 'bunker',
    cost: { steel: 90, stone: 70, gold: 920 }, workers: 4, consumes: { power: 8 }, defense: 110,
    desc: 'Защита от танков, авиации и ракет (+110 к обороне).'
  },
  {
    id: 'shield_dome', name: 'Плазменный щит', cat: 'defense', epoch: 8, reqTech: 'energy_shields', sprite: 'fusion',
    cost: { steel: 180, electronics: 110, gold: 2900 }, workers: 3, consumes: { power: 24 }, defense: 260,
    desc: 'Энергетический купол над городом (+260 к обороне).'
  },

  // ================= WONDERS (3) =================
  {
    id: 'great_citadel', name: 'Великая Цитадель Вечности', cat: 'wonder', epoch: 2, reqTech: 'fortifications', sprite: 'wonder_citadel',
    cost: { stone: 240, wood: 140, gold: 1200 }, workers: 5, defense: 120, happiness: 15, produces: { gold: 120, science: 25 },
    desc: 'Второй замок и переход между крепостями. На выбранной клетке появятся ворота цитадели. Необходим для научной революции.'
  },
  {
    id: 'world_expo', name: 'Дворец Прогресса', cat: 'wonder', epoch: 4, reqTech: 'steel_architecture', sprite: 'wonder_expo',
    cost: { steel: 180, stone: 160, gold: 2200 }, workers: 8, happiness: 22, produces: { gold: 320, science: 60 },
    desc: 'Чудо света: притягивает учёных и купцов со всего континента.'
  },
  {
    id: 'singularity_core', name: 'Ядро Сингулярности', cat: 'wonder', epoch: 8, reqTech: 'agi_core', sprite: 'wonder_ai',
    cost: { steel: 320, electronics: 240, gold: 6500 }, workers: 4, consumes: { power: 60, compute: 60 }, produces: { science: 250, compute: 120 },
    desc: 'Главное Чудо Эпохи ИИ: пробуждает сверхразум и открывает финал кампании.'
  }
];

export const BUILDING_MAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
