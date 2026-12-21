import assert from 'node:assert/strict';
import {CAPITAL,capitalStage,projects} from '../data/capital.js';
import {BUILDING_MAP} from '../data/buildings.js';
import {TECHS,TECH_MAP} from '../data/techs.js';
import {createNewGameState,makeRng} from '../js/engine/state.js';
import {advanceNationEpoch,checkEpochAdvance} from '../js/economy/economy.js';
import {runAINationsTurn} from '../js/ai/aiStates.js';
import {panorama} from '../js/ui/panorama.js';
import {walkRoute,streets,skyline} from '../js/engine/life.js';

for(const stage of CAPITAL.keys()){
  const {city,nation}=panorama(stage,'#226699');
  assert.equal(capitalStage(city,nation.epoch),stage);
  const occupied=new Set();
  for(const b of city.buildings){
    assert.ok(BUILDING_MAP[b.type]);
    assert.equal(city.grid[b.y][b.x],'grass');
    assert(!occupied.has(b.x+','+b.y));
    occupied.add(b.x+','+b.y);
  }
  for(const mini of [true,false])assert(skyline(stage,nation.id,nation.color,mini).children.length);
}
const route=walkRoute([{x:0,z:0},{x:0,z:0},{x:0,z:4},{x:3,z:4}]);
assert.equal(route(5).x,1);
assert.equal(route(9).x,1);
assert.deepEqual(route(-1),route(13));
assert.equal(walkRoute([{x:1,z:2}])(100).z,2);
assert.equal(streets([['road','road','grass','road','road']],(x,y)=>({x,z:y})).length,2);

const state=createNewGameState({seed:'capital',aiCount:2});
const n=state.nations[0],city=state.cities.find(c=>c.ownerId===n.id);
assert.equal(capitalStage(city,1),0);
n.techs=TECHS.map(t=>t.id);
city.pop=510;
n.res.science=1000;
const add=type=>city.buildings.push({type,buildLeft:0});
for(let i=0;i<42;i++)add('hut');
assert.equal(capitalStage(city,1),1);
for(let epoch=2;epoch<=8;epoch++){
  assert(!advanceNationEpoch(state,n));
  for(const id of projects[epoch]){
    const b=BUILDING_MAP[id];
    assert(b.epoch<epoch && (!b.reqTech||TECH_MAP[b.reqTech].epoch<epoch));
    add(id);
    const last=city.buildings.at(-1);
    last.damaged=true;
    assert(!advanceNationEpoch(state,n));
    last.damaged=false;
    last.buildLeft=1;
    assert(!advanceNationEpoch(state,n));
    last.buildLeft=0;
  }
  if(epoch===3){
    assert.equal(capitalStage(city,2),3);
    const rel=state.diplomacy[n.id][state.nations[1].id];
    assert(!checkEpochAdvance(state,n).canAdvance);
    rel.trade=true;
    assert(checkEpochAdvance(state,n).canAdvance);
    rel.trade=false;
    add('market');add('market');
    n.res.science=999;
    assert(!advanceNationEpoch(state,n));
    n.res.science=1000;
  }
  assert(advanceNationEpoch(state,n));
  assert.equal(n.epoch,epoch);
}
assert(!advanceNationEpoch(state,n));
const random=Math.random;
try{
  Math.random=makeRng('milestones');
  const sim=createNewGameState({seed:'capital',aiCount:2});
  for(;sim.turn<=450 && sim.nations[1].epoch<8;sim.turn++)runAINationsTurn(sim,()=>{});
  assert.equal(sim.nations[1].epoch,8);
  console.log('AI reached epoch 8 on turn',sim.turn-1);
}finally{Math.random=random;}
console.log('10 stages, routes, 7 transitions, damaged and unfinished projects, science and trade passed');
