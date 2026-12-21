// One flat-shaded buffer per shape and heraldic colour, shared by every copy.
import * as THREE from '../../assets/vendor/three.module.js';
import { meshes } from '../../assets/blender/meshes.js';

const cache = new Map();
const surface = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.82});
function geometry(name, heraldry) {
  const [palette, points, faces] = meshes[name];
  const key = name + (palette.includes('327ddd') ? heraldry : '');
  if (cache.has(key)) return cache.get(key);
  const colors = palette.map(c => new THREE.Color(c === '327ddd' ? heraldry : '#' + c));
  const position = [], color = [];
  for (let i=0; i<faces.length; i+=4) {
    const tint = colors[faces[i+3]];
    for (let j=0; j<3; j++) {
      const k=3*faces[i+j];
      // Convert Blender Z-up to Three Y-up without reflecting normals.
      position.push(points[k]/1000, points[k+2]/1000, -points[k+1]/1000);
      color.push(tint.r,tint.g,tint.b);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.computeVertexNormals();
  cache.set(key,geo);
  return geo;
}
export function model(name, heraldry='#327ddd', count=0) {
  const geo=geometry(name,heraldry);
  const mesh=count ? new THREE.InstancedMesh(geo,surface,count) : new THREE.Mesh(geo,surface);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
export function fortress(epoch, ownerId, color) {
  const style = ownerId==='p0' ? 0 : ownerId==null || ownerId==='neutral' ? 2 : 1;
  return model(epoch>=6?'skykeep':'citadel'+style,color);
}
const types={
  hut:'hut', hunter:'hut',stone_house:'manor',tavern:'tavern',bank:'manor',manor:'manor',
  mine:'mine',quarry:'mine',oil:'mine',lumber:'lumber',farm:'farm',hydroponics:'farm',
  windmill:'windmill',stables:'stables',market:'market',granary:'granary',smithy:'smithy',
  barracks:'barracks',castle_wall:'wall',tower:'tower',wonder_citadel:'gatehouse',
  theater:'library',library:'library',university:'library',park:'park',
  powerplant:'factory',factory:'factory',factory_mod:'factory',shipyard:'factory',
  lab:'lab',clinic:'lab',airport:'lab',observatory:'academy',nuclear:'dome',fusion:'dome',
  fab:'data',nano:'data',depot:'data',bunker:'data',datacenter:'data',solar:'solar',
  skyscraper:'city',apartments:'office',tenement:'office',arcology:'skykeep',
  spaceport:'rockets',wonder_ai:'dome',wonder_expo:'dome'
};
export function buildingModel(sprite,building,color) {
  const name=building.buildLeft>0?'site':types[sprite] || 'hut';
  const mesh=model(name,color);
  if(name==='citadel0') mesh.scale.setScalar(.8);
  return mesh;
}
