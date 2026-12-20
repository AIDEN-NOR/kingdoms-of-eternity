// 104 Interconnected Technologies across 14 Branches & 8 Epochs
// Branches: agro, arch, mil, econ, med, edu, ind, energy, trans, air, elec, robo, ai, space

export const TECH_BRANCHES = [
  { id: 'agro', name: 'Сельское хозяйство', color: '#6ad466' },
  { id: 'arch', name: 'Архитектура', color: '#c9a675' },
  { id: 'mil', name: 'Военное дело', color: '#e05a4f' },
  { id: 'econ', name: 'Экономика', color: '#f5c842' },
  { id: 'med', name: 'Медицина', color: '#ff7b9c' },
  { id: 'edu', name: 'Образование', color: '#61c7ff' },
  { id: 'ind', name: 'Промышленность', color: '#b58d67' },
  { id: 'energy', name: 'Энергетика', color: '#ffe854' },
  { id: 'trans', name: 'Транспорт', color: '#78b0e0' },
  { id: 'air', name: 'Авиация', color: '#8ad4ff' },
  { id: 'elec', name: 'Электроника', color: '#4ff2c4' },
  { id: 'robo', name: 'Робототехника', color: '#ff9d52' },
  { id: 'ai', name: 'Искусственный интеллект', color: '#c07dff' },
  { id: 'space', name: 'Космические исследования', color: '#9cb0ff' }
];

const RAW_TECHS = [
  // === EPOCH 1 (12 techs) ===
  ['agriculture', 'Земледелие', 'agro', 1, 35, [], 'Открывает Амбары и повышает урожай ферм (+15% еды).', { foodMult: 1.15 }],
  ['forestry', 'Лесозаготовка', 'agro', 1, 35, [], 'Повышает добычу древесины на лесопилках (+20%).', { woodMult: 1.2 }],
  ['stoneworking', 'Каменотёсное дело', 'arch', 1, 40, [], 'Повышает добычу камня (+20%) и прочность построек.', { stoneMult: 1.2 }],
  ['masonry', 'Каменная кладка', 'arch', 1, 55, ['stoneworking'], 'Открывает каменные дома и путь к Эпохе 2.', { defBonus: 5 }],
  ['militia_drill', 'Дружинная выучка', 'mil', 1, 40, [], '+10% к атаке пехоты и лучников.', { atkMult: 1.1 }],
  ['archery_craft', 'Мастерство лука', 'mil', 1, 45, ['militia_drill'], 'Усиливает лучников и охотников (+15% дальний урон).', { rangedMult: 1.15 }],
  ['barter_trade', 'Меновая торговля', 'econ', 1, 35, [], '+15% дохода золота с рынков.', { goldMult: 1.15 }],
  ['tax_ledger', 'Податные книги', 'econ', 1, 45, ['barter_trade'], 'Повышает эффективность налогов без потери счастья.', { taxBonus: 0.1 }],
  ['herbalism', 'Травничество', 'med', 1, 45, ['agriculture'], 'Открывает Лазарет и снижает смертность от болезней.', { medBonus: 8 }],
  ['writing', 'Письменность', 'edu', 1, 40, [], '+20% к генерации научных очков.', { sciMult: 1.2 }],
  ['iron_smelting', 'Плавка железа', 'ind', 1, 60, ['stoneworking'], 'Открывает Железные рудники, Кузницы и путь к Эпохе 2.', { ironUnlock: true }],
  ['wheel_roads', 'Колесо и тракты', 'trans', 1, 40, [], '+1 к скорости перемещения армий на глобальной карте.', { mapMove: 1 }],

  // === EPOCH 2 (13 techs) ===
  ['crop_rotation', 'Трёхполье', 'agro', 2, 95, ['agriculture'], 'Открывает Ветряные мельницы (+20% еды).', { foodMult: 1.2 }],
  ['irrigation', 'Оросительные каналы', 'agro', 2, 110, ['crop_rotation'], 'Усиливает прибрежные фермы и рост городов.', { popGrowth: 0.15 }],
  ['fortifications', 'Крепостное зодчество', 'arch', 2, 115, ['masonry'], 'Открывает Каменные бастионы и Великую Цитадель.', { defBonus: 15 }],
  ['gothic_arch', 'Готическая архитектура', 'arch', 2, 120, ['fortifications'], '+6 к счастью во всех городах.', { happyBonus: 6 }],
  ['chivalry', 'Рыцарский кодекс', 'mil', 2, 110, ['militia_drill', 'iron_smelting'], 'Открывает Рыцарские конюшни и тяжёлую кавалерию.', { atkMult: 1.1 }],
  ['siege_craft', 'Осадная инженерия', 'mil', 2, 130, ['fortifications', 'chivalry'], 'Открывает требушеты и тараны против крепостей.', { siegeMult: 1.25 }],
  ['trade_routes', 'Торговые гильдии', 'econ', 2, 100, ['tax_ledger'], 'Открывает Купеческую гильдию и международную торговлю.', { goldMult: 1.15 }],
  ['coinage', 'Чеканка монеты', 'econ', 2, 115, ['trade_routes'], '+20% к казне от всех налогов и рынков.', { goldMult: 1.15 }],
  ['anatomy', 'Основы анатомии', 'med', 2, 110, ['herbalism'], 'Восстановление армий после боя +20%.', { medBonus: 10 }],
  ['education_sys', 'Схоластика и Университеты', 'edu', 2, 115, ['writing'], 'Открывает Университеты (+25% науки).', { sciMult: 1.25 }],
  ['water_wheel', 'Водяное колесо', 'ind', 2, 105, ['iron_smelting'], '+20% производительности кузниц и лесопилок.', { prodMult: 1.15 }],
  ['bridge_building', 'Мостостроение', 'trans', 2, 100, ['wheel_roads', 'masonry'], 'Снимает штраф переправы через реки.', { riverPass: true }],
  ['shipbuilding', 'Кораблестроение', 'trans', 2, 120, ['forestry', 'trade_routes'], 'Позволяет строить верфи и выходить в моря.', { navalUnlock: true }],

  // === EPOCH 3 (13 techs) ===
  ['botany', 'Агрономия и ботаника', 'agro', 3, 180, ['irrigation'], '+18% производства пищи во всех городах.', { foodMult: 1.18 }],
  ['urban_planning', 'Градостроительство', 'arch', 3, 190, ['gothic_arch'], 'Открывает Купеческие усадьбы и расширяет города.', { happyBonus: 5 }],
  ['star_forts', 'Бастионные крепости', 'arch', 3, 210, ['fortifications', 'gunpowder'], '+25% к обороне всех городов.', { defBonus: 20 }],
  ['gunpowder', 'Порох', 'mil', 3, 210, ['siege_craft', 'iron_smelting'], 'Открывает Оружейный арсенал, мушкетёров и пушки. Ключ к Эпохе 3.', { atkMult: 1.15 }],
  ['line_tactics', 'Линейная тактика', 'mil', 3, 225, ['gunpowder'], '+15% к дисциплине и морали войск.', { moraleBonus: 12 }],
  ['banking', 'Банковское дело', 'econ', 3, 200, ['coinage'], 'Открывает Королевский банк. Ключ к Эпохе 3.', { goldMult: 1.2 }],
  ['mercantilism', 'Меркантилизм', 'econ', 3, 230, ['banking'], '+25% дохода от торговых соглашений с ИИ.', { tradeMult: 1.25 }],
  ['surgery', 'Полевая хирургия', 'med', 3, 195, ['anatomy'], 'Снижает потери войск в бою на 15%.', { medBonus: 12 }],
  ['printing_press', 'Книгопечатание', 'edu', 3, 205, ['education_sys'], 'Открывает Театр и ускоряет все исследования (+25%).', { sciMult: 1.25 }],
  ['astronomy', 'Астрономия', 'edu', 3, 220, ['printing_press'], 'Открывает Обсерваторию и расшифровывает древние руины.', { sciMult: 1.15 }],
  ['guilds', 'Мануфактурный уклад', 'ind', 3, 205, ['water_wheel', 'trade_routes'], 'Открывает Мануфактуры (+20% производства).', { prodMult: 1.2 }],
  ['navigation', 'Океанская навигация', 'trans', 3, 215, ['shipbuilding', 'astronomy'], 'Открывает Военные верфи, фрегаты и колонизацию.', { mapMove: 1 }],
  ['optics', 'Оптика и линзы', 'elec', 3, 230, ['astronomy'], 'Увеличивает дальность разведки и стрельбы.', { visionBonus: 2 }],

  // === EPOCH 4 (14 techs) ===
  ['fertilizers', 'Минеральные удобрения', 'agro', 4, 340, ['botany'], '+25% урожайности ферм и мельниц.', { foodMult: 1.25 }],
  ['industrial_housing', 'Городская застройка', 'arch', 4, 340, ['urban_planning'], 'Открывает Рабочие кварталы для быстрого роста городов.', { popGrowth: 0.15 }],
  ['steel_architecture', 'Стальные каркасы', 'arch', 4, 390, ['metallurgy', 'industrial_housing'], 'Открывает Дворец Прогресса и высотное строительство.', { happyBonus: 6 }],
  ['rifling', 'Нарезное оружие', 'mil', 4, 360, ['line_tactics', 'metallurgy'], 'Открывает Артиллерийский завод и стрелковые дивизии.', { atkMult: 1.15 }],
  ['ironclads', 'Броненосцы', 'mil', 4, 390, ['navigation', 'metallurgy'], 'Открывает паровые броненосцы на море.', { navalMult: 1.3 }],
  ['capitalism', 'Индустриальная экономика', 'econ', 4, 370, ['mercantilism'], '+20% дохода всех промышленных предприятий.', { goldMult: 1.2 }],
  ['vaccination', 'Вакцинация', 'med', 4, 350, ['surgery'], 'Защита от эпидемий (+20 медицины).', { medBonus: 20 }],
  ['public_schools', 'Всеобщее образование', 'edu', 4, 360, ['printing_press'], '+30% к научным очкам во всех городах.', { sciMult: 1.3 }],
  ['deep_mining', 'Глубокие шахты', 'ind', 4, 320, ['guilds'], 'Открывает Угольные шахты (+25% добычи руд).', { coalUnlock: true }],
  ['metallurgy', 'Бессемеровская сталь', 'ind', 4, 350, ['deep_mining'], 'Открывает Сталелитейные заводы. Ключ к Эпохе 4.', { steelUnlock: true }],
  ['steam_engine', 'Паровая машина', 'energy', 4, 350, ['deep_mining'], 'Открывает Паровые фабрики. Ключ к Эпохе 4.', { prodMult: 1.25 }],
  ['thermodynamics', 'Термодинамика', 'energy', 4, 390, ['steam_engine'], 'Снижает расход угля на заводах на 20%.', { energyEff: 0.2 }],
  ['railways', 'Железные дороги', 'trans', 4, 370, ['steam_engine', 'metallurgy'], 'Открывает Ж/Д узлы и +2 к скорости армий.', { mapMove: 2 }],
  ['telegraph', 'Телеграф', 'elec', 4, 380, ['optics', 'steam_engine'], 'Мгновенная связь, +15% эффективности дипломатии и разведки.', { visionBonus: 2 }],

  // === EPOCH 5 (14 techs) ===
  ['mechanized_farms', 'Тракторы и комбайны', 'agro', 5, 560, ['fertilizers', 'combustion_engine'], '+30% производства продовольствия.', { foodMult: 1.3 }],
  ['reinforced_concrete', 'Железобетон', 'arch', 5, 540, ['steel_architecture'], 'Открывает Жилые комплексы и прочные бункеры.', { defBonus: 20 }],
  ['armored_warfare', 'Танковая доктрина', 'mil', 5, 590, ['rifling', 'combustion_engine'], 'Открывает Танковый завод и бронетехнику.', { atkMult: 1.2 }],
  ['combined_arms', 'Общевойсковой бой', 'mil', 5, 630, ['armored_warfare', 'aviation'], '+20% урона при совместной атаке разных родов войск.', { moraleBonus: 15 }],
  ['central_banking', 'Центральный банк', 'econ', 5, 560, ['capitalism'], 'Стабилизирует экономику, +20% золота.', { goldMult: 1.2 }],
  ['antibiotics', 'Антибиотики', 'med', 5, 570, ['vaccination'], 'Открывает Современный госпиталь (+35 медицины).', { medBonus: 25 }],
  ['modern_physics', 'Ядерная и квантовая физика', 'edu', 5, 610, ['public_schools', 'electricity'], 'Открывает Научную лабораторию (+35% науки).', { sciMult: 1.35 }],
  ['oil_drilling', 'Нефтедобыча', 'ind', 5, 520, ['deep_mining', 'thermodynamics'], 'Открывает Нефтяные вышки и топливо.', { oilUnlock: true }],
  ['assembly_line', 'Конвейерное производство', 'ind', 5, 590, ['oil_drilling', 'electricity'], 'Открывает Автозавод (+30% темпов строительства).', { prodMult: 1.3 }],
  ['electricity', 'Электрификация', 'energy', 5, 540, ['thermodynamics', 'telegraph'], 'Открывает Угольную ТЭС и энергосеть. Ключ к Эпохе 5.', { powerUnlock: true }],
  ['hydropower', 'Гидроэнергетика', 'energy', 5, 580, ['electricity'], 'Открывает ГЭС — чистую энергию без смога.', { powerMult: 1.2 }],
  ['combustion_engine', 'Двигатель внутреннего сгорания', 'trans', 5, 540, ['oil_drilling', 'railways'], 'Автомобили, танки и путь к Эпохе 5.', { mapMove: 2 }],
  ['aviation', 'Авиация', 'air', 5, 600, ['combustion_engine'], 'Открывает Военный аэродром, бипланы и бомбардировщики.', { airUnlock: true }],
  ['radio', 'Радиосвязь', 'elec', 5, 560, ['electricity', 'telegraph'], 'Повышает координацию армий и счастье граждан.', { happyBonus: 8 }],

  // === EPOCH 6 (13 techs) ===
  ['genetics', 'Генетика и селекция', 'agro', 6, 860, ['mechanized_farms', 'antibiotics'], '+30% продовольствия и ускоренный рост населения.', { foodMult: 1.3 }],
  ['skyscrapers', 'Небоскрёбы', 'arch', 6, 880, ['reinforced_concrete'], 'Открывает Жилые небоскрёбы и Мировую биржу.', { happyBonus: 6 }],
  ['ecology', 'Экологические стандарты', 'arch', 6, 850, ['hydropower', 'genetics'], 'Открывает Эко-парки и снижает загрязнение на 30%.', { pollutionMult: 0.7 }],
  ['radar', 'Радар и ПВО', 'mil', 6, 890, ['radio', 'aviation'], 'Открывает Бункер ПВО и усиливает оборону.', { defBonus: 35 }],
  ['modern_armor', 'Композитная броня', 'mil', 6, 940, ['combined_arms', 'radar'], 'Открывает основные боевые танки и ударные вертолёты.', { atkMult: 1.2 }],
  ['global_markets', 'Глобальные рынки', 'econ', 6, 910, ['central_banking', 'jet_aviation'], 'Открывает Мировую биржу (+30% золота).', { goldMult: 1.3 }],
  ['biomedicine', 'Биомедицина', 'med', 6, 890, ['antibiotics', 'genetics'], '+25 медицины и защита населения.', { medBonus: 25 }],
  ['higher_academies', 'Академии наук', 'edu', 6, 920, ['modern_physics'], '+35% скорости всех исследований.', { sciMult: 1.35 }],
  ['plastics_polymers', 'Полимеры и композиты', 'ind', 6, 880, ['assembly_line', 'oil_drilling'], '+25% эффективности заводов.', { prodMult: 1.25 }],
  ['nuclear_power', 'Ядерная энергетика', 'energy', 6, 930, ['modern_physics', 'electricity'], 'Открывает АЭС. Ключ к Эпохе 6.', { powerMult: 1.3 }],
  ['jet_aviation', 'Реактивная авиация', 'air', 6, 920, ['aviation', 'radar'], 'Открывает Аэропорт и реактивные истребители. Ключ к Эпохе 6.', { mapMove: 2 }],
  ['transistors', 'Транзисторы и ЭВМ', 'elec', 6, 950, ['radio', 'modern_physics'], 'Фундамент для микроэлектроники и компьютеров.', { sciMult: 1.2 }],
  ['rocketry', 'Ракетостроение', 'space', 6, 980, ['jet_aviation', 'modern_physics'], 'Запуск первых ракет и спутников.', { spaceProgress: 1 }],

  // === EPOCH 7 (13 techs) ===
  ['biotech_agro', 'Гидропоника и биотех', 'agro', 7, 1320, ['genetics', 'ecology'], 'Открывает Гидропонные фермы (+40% пищи).', { foodMult: 1.4 }],
  ['green_cities', 'Устойчивые мегаполисы', 'arch', 7, 1350, ['skyscrapers', 'ecology'], 'Снижает загрязнение и повышает счастье (+10).', { happyBonus: 10, pollutionMult: 0.75 }],
  ['stealth_tech', 'Стелс-технологии', 'mil', 7, 1420, ['modern_armor', 'microprocessors'], 'Открывает стелс-авиацию и высокоточное оружие.', { atkMult: 1.22 }],
  ['autonomous_drones', 'Беспилотные системы', 'mil', 7, 1450, ['robotics', 'global_internet'], 'Открывает Центр БПЛА и Мехов.', { atkMult: 1.18 }],
  ['digital_economy', 'Цифровая экономика', 'econ', 7, 1380, ['global_markets', 'global_internet'], '+35% доходов казны и мгновенная торговля.', { goldMult: 1.35 }],
  ['cyber_medicine', 'Кибермедицина', 'med', 7, 1390, ['biomedicine', 'microprocessors'], 'Роботизированная хирургия (+35 медицины).', { medBonus: 35 }],
  ['renewable_energy', 'Возобновляемая энергия', 'energy', 7, 1340, ['nuclear_power', 'ecology'], 'Открывает Солнечные станции и чистую сеть.', { powerMult: 1.25 }],
  ['microprocessors', 'Микропроцессоры', 'elec', 7, 1320, ['transistors'], 'Открывает Завод электроники. Ключ к Эпохе 7.', { electronicsUnlock: true }],
  ['global_internet', 'Глобальная сеть', 'elec', 7, 1380, ['microprocessors', 'satellites'], 'Открывает Дата-центры и вычисления. Ключ к Эпохе 7.', { computeUnlock: true }],
  ['robotics', 'Промышленная робототехника', 'robo', 7, 1440, ['microprocessors', 'plastics_polymers'], 'Открывает Завод робототехники (+35% производства).', { prodMult: 1.35 }],
  ['machine_learning', 'Машинное обучение', 'ai', 7, 1500, ['global_internet'], 'Первые нейросети оптимизируют науку (+35%).', { sciMult: 1.35 }],
  ['satellites', 'Орбитальные спутники', 'space', 7, 1360, ['rocketry', 'transistors'], 'Открывает всю карту мира (снимает туман войны!).', { revealMap: true }],
  ['quantum_computing', 'Квантовые вычисления', 'ai', 7, 1620, ['machine_learning', 'higher_academies'], 'Открывает Квантовый центр. Ключ к Эпохе 8.', { computeMult: 1.4 }],

  // === EPOCH 8 (12 techs) ===
  ['smart_cities', 'Умные города', 'arch', 8, 2100, ['green_cities', 'neural_architectures'], 'Открывает Аркологии и Нейро-культурные центры.', { happyBonus: 18 }],
  ['energy_shields', 'Энергетические щиты', 'mil', 8, 2250, ['fusion_energy', 'stealth_tech'], 'Открывает Плазменные щиты городов и мехов.', { defBonus: 80 }],
  ['orbital_weapons', 'Орбитальная оборона', 'mil', 8, 2400, ['energy_shields', 'orbital_stations'], 'Открывает финальные юниты Эпохи ИИ.', { atkMult: 1.3 }],
  ['post_scarcity', 'Экономика изобилия', 'econ', 8, 2300, ['digital_economy', 'autonomous_industry'], '+50% казны и шаг к Экономической победе.', { goldMult: 1.5 }],
  ['longevity', 'Биоинженерия долголетия', 'med', 8, 2150, ['cyber_medicine', 'biotech_agro'], '+50 медицины и +20 счастья.', { medBonus: 50, happyBonus: 20 }],
  ['autonomous_industry', 'Автономная индустрия', 'robo', 8, 2200, ['robotics', 'neural_architectures'], 'Открывает Автономные мегафабрики и экстракторы.', { prodMult: 1.5 }],
  ['fusion_energy', 'Термоядерный синтез', 'energy', 8, 2250, ['renewable_energy', 'quantum_computing'], 'Открывает Термоядерный реактор (+60% энергии).', { powerMult: 1.6 }],
  ['neural_architectures', 'Глубокие нейроархитектуры', 'ai', 8, 2050, ['machine_learning', 'quantum_computing'], 'Ключ к Эпохе 8 и подготовке создания ИИ.', { sciMult: 1.4 }],
  ['agi_core', 'Синтез Сверхразума (AGI)', 'ai', 8, 2800, ['neural_architectures', 'fusion_energy'], 'Открывает создание собственного ИИ и Ядро Сингулярности!', { unlockAI: true }],
  ['precursor_cipher', 'Шифр Предтеч', 'ai', 8, 2600, ['neural_architectures', 'astronomy'], 'Раскрывает тайну древней магии и прежней цивилизации ИИ.', { secretLore: true }],
  ['orbital_stations', 'Орбитальные станции', 'space', 8, 2350, ['satellites', 'fusion_energy'], 'Открывает Космодром и космическую программу.', { spaceProgress: 2 }],
  ['interstellar_ark', 'Межзвёздный Ковчег', 'space', 8, 3200, ['orbital_stations', 'agi_core'], 'Открывает Космическую победу — колонизацию галактики!', { spaceVictory: true }]
];

// Assign deterministic (x, y) coordinates grouped by Epoch (columns) and Branch (rows)
const branchIndex = Object.fromEntries(TECH_BRANCHES.map((b, i) => [b.id, i]));
const epochBranchCount = {};

export const TECHS = RAW_TECHS.map(([id, name, branch, epoch, cost, req, desc, effect]) => {
  const key = `${epoch}_${branch}`;
  const sub = epochBranchCount[key] || 0;
  epochBranchCount[key] = sub + 1;
  return {
    id, name, branch, epoch, cost, req, desc, effect,
    x: (epoch - 1) * 440 + sub * 212 + 40,
    y: branchIndex[branch] * 105 + 56
  };
});

export const TECH_MAP = Object.fromEntries(TECHS.map(t => [t.id, t]));
