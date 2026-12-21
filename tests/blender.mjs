import assert from 'node:assert/strict';
import { meshes } from '../assets/blender/meshes.js';
import { buildingModel, fortress, model } from '../js/engine/blender.js';
import { BUILDINGS } from '../data/buildings.js';

for(const [name,[palette,points,faces]] of Object.entries(meshes)){
  assert(points.length>0 && points.length%3===0,name);
  assert(faces.length>0 && faces.length%4===0,name);
  assert(palette.every(c=>/^[a-f0-9]{6}$/.test(c)),name);
  assert(points.every(Number.isFinite),name);
  assert(faces.every((n,i)=>Number.isInteger(n) && n>=0 && n<(i%4===3 ? palette.length : points.length/3)),name);
  const a=model(name);
  assert.equal(a.geometry,model(name).geometry);
  assert.equal(a.geometry.attributes.position.count,faces.length/4*3);
  assert.equal(a.geometry.attributes.position.count,a.geometry.attributes.color.count);
}
const variants=new Set(['p0','p1',null].map(id=>fortress(1,id,'#ffaa11').geometry));
assert.equal(variants.size,3);
assert(!variants.has(fortress(6,'p0','#ffaa11').geometry));
for(const def of BUILDINGS){
  const built=buildingModel(def.sprite,{buildLeft:0},'#ffaa11');
  assert.notEqual(built.geometry,model('site').geometry,def.id);
  if(!['hut','hunter'].includes(def.sprite)) assert.notEqual(built.geometry,model('hut').geometry,def.id);
}
console.log(Object.keys(meshes).length,'Blender meshes,',BUILDINGS.length,'building definitions checked');
