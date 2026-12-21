import {createCityGrid,makeRng} from '../engine/state.js';
import {CAPITAL} from '../../data/capital.js';

const districts=[
  [],
  ['hut','palisade','market','quarry'],
  ['stone_house','smithy','stables','windmill'],
  ['great_citadel','university','market','stone_house'],
  ['observatory','bank','theater','manor'],
  ['steel_mill','steam_factory','tenement','rail_depot'],
  ['auto_plant','research_lab','tenement','hospital'],
  ['airport','apartments','apartments','stock_exchange'],
  ['electronics_fab','datacenter','skyscraper_res','solar_array'],
  ['arcology','quantum_lab','spaceport','fusion_reactor']
];

// A deterministic diorama with its own grid. Never inserted into a save.
export function panorama(stage,color){
  const city={...createCityGrid(makeRng('panorama'),true),id:'demo'+stage,pop:20+stage*55};
  const nation={epoch:stage<2?1:stage<4?2:stage-1,color,id:'p0'};
  for(let y=2;y<=9;y++)for(const x of [3,7])city.grid[y][x]='road';
  for(let x=1;x<=10;x++)for(const y of [2,6,9])city.grid[y][x]='road';
  const spots=[];
  city.grid.forEach((row,y)=>row.forEach((cell,x)=>{
    if(cell==='grass' && x<=10 && !city.buildings.some(b=>b.x===x && b.y===y))
      spots.push({x,y,rank:Math.hypot(x-6,y-5)});
  }));
  spots.sort((a,b)=>a.rank-b.rank);
  for(const type of districts.slice(0,stage+1).flat()){
    const {x,y}=spots.shift();
    city.buildings.push({type,x,y,buildLeft:0,id:'preview'+city.buildings.length,level:1});
  }
  return {city,nation,stage};
}

export function previewControls(scene,getColor,getStage){
  const el=id=>document.getElementById(id);
  let sample=null,zoom;
  function show(stage){
    if(!sample){
      zoom=scene.camera.zoom;
      scene.camera.zoom=Math.min(.94,scene.camera.aspect*.8);
      scene.camera.updateProjectionMatrix();
    }
    sample=panorama(stage,getColor());
    document.body.classList.add('preview');
    el('eraName').textContent=CAPITAL[stage][0];
    el('eraLine').textContent=CAPITAL[stage][1];
    el('eraIndex').textContent='ПАНОРАМА   ·   '+(stage+1)+' / '+CAPITAL.length;
    el('eraPrev').disabled=stage===0;
    el('eraNext').disabled=stage===CAPITAL.length-1;
  }
  function close(){
    if(!sample)return;
    sample=null;
    document.body.classList.remove('preview');
    scene.camera.zoom=zoom;
    scene.camera.updateProjectionMatrix();
    el('btnPanorama').focus();
  }
  el('btnPanorama').onclick=()=>show(getStage());
  el('eraExit').onclick=close;
  el('eraNext').onclick=()=>show(sample.stage+1);
  el('eraPrev').onclick=()=>show(sample.stage-1);
  for(const id of ['eraLight','cityLight'])el(id).onclick=()=>{
    scene.lightMode=scene.lightMode==='day'?'night':scene.lightMode==='night'?'auto':'day';
    el('eraLight').textContent=el('cityLight').textContent={day:'День',night:'Ночь',auto:'Сутки'}[scene.lightMode];
  };
  return {get sample(){return sample;},close};
}
