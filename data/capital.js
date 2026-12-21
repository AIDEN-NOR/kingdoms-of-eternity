// The extra stages inside ages I and II are driven by completed construction.
export const CAPITAL = [
  ['Поселение','Первые семьи поставили ратушу на опушке.'],
  ['Острог','Заострённый дуб очертил границы первого укрепления.'],
  ['Каменный замок','Над деревянными крышами поднялся первый каменный донжон.'],
  ['Две крепости','Каменная галерея связала башни двух замков.'],
  ['Научная революция','Под куполом обсерватории впервые составили карту звёзд.'],
  ['Промышленный город','Фабричные молоты задали улицам новый ритм.'],
  ['Город моторов','По дорогам, где ходили обозы, мчатся первые автомобили.'],
  ['Мегаполис','Башни света сомкнулись над улицами, не знающими сна.'],
  ['Цифровой город','Оптические линии связали кварталы в единую сеть.'],
  ['Город разума','В полночь город впервые ответил голосом собственного разума.']
];

export function capitalStage(city, epoch) {
  if (epoch >= 3) return Math.min(9,epoch+1);
  const completed = city.buildings.filter(b=>b.buildLeft<=0 && !b.damaged);
  if (epoch === 2) return completed.some(b=>b.type==='great_citadel') ? 3 : 2;
  return completed.some(b=>b.type==='palisade') || completed.length>=6 ? 1 : 0;
}

// Every requirement is attainable with construction from the preceding era.
export const projects = {
  2: ['quarry'],
  3: ['great_citadel','university'],
  4: ['observatory'],
  5: ['steel_mill','steam_factory'],
  6: ['research_lab'],
  7: ['airport'],
  8: ['datacenter','electronics_fab']
};
