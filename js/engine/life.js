import * as THREE from '../../assets/vendor/three.module.js';
import {model, fortress} from './blender.js';

// Precompute distance along a route and its return leg once, independent of FPS.
export function walkRoute(points) {
  const path=points.concat(points.slice(0,-1).reverse());
  const segments=[];
  let length=0;
  for(let i=1;i<path.length;i++){
    const {x,z}=path[i-1], dx=path[i].x-x, dz=path[i].z-z;
    const len=Math.hypot(dx,dz);
    if(!len)continue;
    segments.push({x,z,dx,dz,len,yaw:Math.atan2(dx,dz),start:length});
    length+=len;
  }
  return distance=>{
    if(!length)return {x:0,z:0,...points[0],yaw:0};
    const d=((distance%length)+length)%length;
    const s=segments.find(v=>d<v.start+v.len)||segments[0];
    const t=(d-s.start)/s.len;
    return {x:s.x+s.dx*t,z:s.z+s.dz*t,yaw:s.yaw};
  };
}

export function skyline(stage,owner,color,mini=false) {
  const g=new THREE.Group();
  function add(mesh,x,z,scale,y=0){
    mesh.position.set(x,y,z);
    mesh.scale.setScalar(scale);
    g.add(mesh);
  }
  const prop=name=>model(name,color);
  if(stage<2){
    add(prop('longhouse'),0,0,1.7);
    if(stage===1)for(const x of [-1.6,1.6])add(prop('watch'),x,.2,1.25);
  }else if(stage===2)add(fortress(2,owner,color),0,0,2.25);
  else{
    for(const x of [-2.15,2.15])add(fortress(2,owner,color),x,0,1.84);
    add(prop('gallery'),0,.2,1.38);
    if(stage>=4)add(prop(['academy','factory','deco','city','relay','mind'][stage-4]),0,-1.7,1.85,stage===9?1:0);
    if(!mini && stage>=4)for(const x of [-5,5]){
      add(prop(['library','factory','deco','office','relay','skykeep'][stage-4]),x,-.65,1.65);
    }
  }
  if(mini)g.scale.setScalar(stage>=3?.32:stage===1?.4:.52);
  return g;
}

// Follow contiguous stretches. Never cut across a building or a deleted road.
export function streets(grid,point) {
  const paths=[];
  for(const vertical of [false,true]){
    const rows=vertical?grid[0].length:grid.length;
    const cols=vertical?grid.length:grid[0].length;
    for(let i=0;i<rows;i++){
      let run=[];
      for(let j=0;j<=cols;j++){
        const [x,y]=vertical?[i,j]:[j,i];
        if(grid[y]?.[x]==='road')run.push(point(x,y));
        else{
          if(run.length>1)paths.push(run);
          run=[];
        }
      }
    }
  }
  return paths.sort((a,b)=>b.length-a.length);
}

// Blender's amber windows and cyan panels are encoded as vertex colours.
const nightFactor={value:0};
const illuminated=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82});
illuminated.onBeforeCompile=shader=>{
  shader.uniforms.nightFactor=nightFactor;
  shader.fragmentShader='uniform float nightFactor;\n'+shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec3 tint=vColor.rgb;
    if(distance(tint,vec3(1.,.456,.065))<.015)
      totalEmissiveRadiance+=nightFactor*vec3(2.,.87,.21);
    if(distance(tint,vec3(.054,.624,.745))<.015)
      totalEmissiveRadiance+=nightFactor*vec3(.09,.78,.95);
    if(distance(tint,vec3(.019,.091,.184))<.01)
      totalEmissiveRadiance+=nightFactor*vec3(.16,.39,.61);
  `);
};
export function populate(group,city,stage,point,north) {
  const actors=[];
  const roads=streets(city.grid,point);
  const routes=roads.map(walkRoute);
  function actor(name,path,speed,offset,height=.04,scale=1){
    const body=model(name);
    group.add(body);
    body.scale.setScalar(scale);
    const legs=[];
    if(['guard','worker','citizen'].includes(name)){
      for(const x of [-.05,.05]){
        const leg=model('boot');
        leg.position.set(x,.175,0);
        body.add(leg);
        legs.push(leg);
      }
    }
    actors.push({body,legs,path,speed,offset,height,lane:legs.length && routes.includes(path) ? .29 : 0});
  }
  for(let i=0;i<Math.min(16,4+Math.floor(city.pop/15)) && routes.length;i++){
    actor(i%4===0?'guard':i%3===0?'worker':'citizen',routes[i%routes.length],.62+.07*(i%5),i*2.39);
  }
  if(routes.length && stage>0)actor(stage>=8?'electric':stage>=6?'motor':'wagon',routes[0],stage>=6?2.3:1,1);
  if(stage>=1)actor('guard',walkRoute([{x:-7,z:north+.05},{x:3,z:north+.05}]),.72,3);
  for(const b of city.buildings.filter(b=>b.buildLeft>0).slice(0,2)){
    const {x,z}=point(b.x,b.y);
    actor('worker',walkRoute([{x:x-.45,z:z+.55},{x:x+.45,z:z+.55}]),.52,0,.03,.87);
  }
  const river=[];
  for(let y=0;y<6;y++){
    const x=city.grid[y]?.indexOf('water')??-1;
    if(x<0)break;
    const p=point(x,y);
    p.x+=.675;
    river.push(p);
  }
  if(river.length>=3){
    river.unshift({...river[0],z:north-7});
    actor(stage>=5?'freighter':'cutter',walkRoute(river),.8,7,.065,.85);
  }
  if(stage>=5){
    const z=-north+.8;
    for(const dz of [-.22,.22]){
      const rail=new THREE.Mesh(new THREE.BoxGeometry(28,.065,.065),metal);
      rail.position.set(0,.045,z+dz);
      group.add(rail);
    }
    const ties=new THREE.InstancedMesh(new THREE.BoxGeometry(.115,.05,.78),metal,56);
    for(let i=0;i<56;i++)ties.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i*.5-14,.03,z));
    group.add(ties);
    actor('locomotive',walkRoute([{x:-14,z},{x:14,z}]),3,12,.1,1.4);
  }
  if(stage>=7)actor(stage===9?'drone':'plane',walkRoute([{x:-19,z:-6},{x:19,z:4}]),4,11,5,1.5);
  for(const path of roads.slice(0,6))for(let i=0;i<path.length;i+=3){
    const p=path[i], light=model('lamp');
    light.position.set(p.x+.49,.02,p.z+.49);
    group.add(light);
  }
  group.traverse(o=>{
    if(o.geometry?.hasAttribute('color') && o.material.vertexColors)o.material=illuminated;
  });
  return (time,night)=>{
    nightFactor.value=night;
    for(const a of actors){
      const d=time*a.speed+a.offset;
      const p=a.path(d);
      const {lane}=a;
      a.body.position.set(p.x+lane*Math.cos(p.yaw),a.height,p.z-lane*Math.sin(p.yaw));
      a.body.rotation.y=p.yaw;
      a.legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*.52*Math.sin(13*d));
    }
  };
}

const metal=new THREE.MeshStandardMaterial({color:0x493c34});
