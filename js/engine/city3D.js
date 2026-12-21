// True 3D WebGL PBR Isometric City Valley Builder (Three.js)
// Textured mossy valley, reflective flowing river, 3D PBR buildings (houses, castles,
// rotating windmills, factories, skyscrapers, glowing fusion domes), torchlight & raycasting.

import * as THREE from '../../assets/vendor/three.module.js';
import { model, buildingModel } from './blender.js';
import { BUILDING_MAP } from '../../data/buildings.js';
import { getSharedPBRMaterials, createDioramaProp } from './threeMaterials.js';

import {capitalStage} from '../../data/capital.js';
import {skyline,populate} from './life.js';

const TILE_S = 1.35;

export class City3DScene {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x131618);
    this.scene.fog = new THREE.FogExp2(0x131618, 0.018);

    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 120);
    this.camera.position.set(7, 18, 22);
    this.camera.lookAt(0, 0, -3.1);

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.cityGroup = new THREE.Group();
    this.scene.add(this.cityGroup);

    this.lawn=getSharedPBRMaterials().ground.clone();
    this.lawn.color.setRGB(1.64,2.38,1.27);
    this.stream=new THREE.MeshStandardMaterial({color:0x238ea4,roughness:.4});
    this.paving=new THREE.MeshStandardMaterial({color:0x575560});
    this.spinners = [];
    this.hoverBox = null;
    this.lastSignature = '';

    this.setupLighting();
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0xc8ddff, 0xb18a66, 1.65);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe6bf, 2.45);
    sun.position.set(-16, 22, 12);
    sun.shadow.normalBias=.018;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
    this.scene.add(sun);
    this.sun=sun; this.hemi=hemi; this.time=0; this.night=0;

    this.hoverBox = new THREE.Mesh(
      new THREE.PlaneGeometry(TILE_S * 0.94, TILE_S * 0.94),
      new THREE.MeshBasicMaterial({ color: 0x6effa0, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    this.hoverBox.rotation.x = -Math.PI / 2;
    this.hoverBox.position.y = 0.06;
    this.hoverBox.visible = false;
    this.scene.add(this.hoverBox);
  }

  tileTo3D(gx, gy, gridW, gridH) {
    return {
      x: (gx - (gridW - 1) / 2) * TILE_S,
      z: (gy - (gridH - 1) / 2) * TILE_S
    };
  }

  makeBuilding3D(building, color) {
    const sprite=BUILDING_MAP[building.type]?.sprite;
    const mesh=buildingModel(sprite,building,color);
    if (sprite==='windmill' && !building.buildLeft) {
      const hub=new THREE.Group();
      hub.position.set(0,1.04,.34);
      const bladeGeo=new THREE.BoxGeometry(.115,.55,.036);
      for(let j=0;j<4;j++) {
        const arm=new THREE.Group();
        const blade=new THREE.Mesh(bladeGeo,getSharedPBRMaterials().wood);
        blade.position.y=.32;
        arm.rotation.z=j*Math.PI/2;
        arm.add(blade);hub.add(arm);
      }
      this.spinners.push(hub);
      mesh.add(hub);
    }
    mesh.userData.cell={x:building.x,y:building.y};
    return mesh;
  }

  zoomBy(delta) {
    this.camera.zoom=THREE.MathUtils.clamp(this.camera.zoom*Math.exp(-delta*.001),.62,2.4);
    this.camera.updateProjectionMatrix();
  }

  rebuildCity(city, nation) {
    this.cityGroup.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.geometry && !o.geometry.hasAttribute('color')) o.geometry.dispose();
    });
    this.cityGroup.clear();
    this.picks=[];
    this.spinners = [];
    const m = getSharedPBRMaterials();
    const { gridW, gridH, grid, buildings } = city;

    // Lush PBR Valley Ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(gridW * TILE_S + 48, gridH * TILE_S + 48), this.lawn);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.cityGroup.add(ground);

    // The keep and curtain walls sit outside the playable grid.
    const north = -gridH*TILE_S/2;
    const stage=capitalStage(city,nation.epoch);
    const castle=skyline(stage,nation.id,nation.color);
    castle.position.set(-1.6,0,north-1.6);
    this.cityGroup.add(castle);
    for(const mesh of castle.children){
      mesh.userData.cell={castle:true};
      this.picks.push(mesh);
    }
    const wall=i=>model(stage<2?(i%5?'pickets':'watch'):(i%5?'wall':'tower'),nation.color);
    for(let i=0;i<gridW;i++){
      const x=(i-(gridW-1)/2)*TILE_S;
      if(stage && Math.abs(x+1.6)>(stage>=3?3.7:1.65) && grid[0][i]!=='water'){
        const piece=wall(i);
        piece.position.set(x,0,north-.48);
        this.cityGroup.add(piece);
      }
      if(grid[0][i]==='water')continue;
      const trees=model('grove'+(i%3));
      trees.position.set(x,0,north-5.0);
      trees.scale.setScalar(1.7);
      this.cityGroup.add(trees);
    }
    for (let side of [-1,1]) for(let i=0;i<gridH;i++) {
      const panel=wall(i);
      panel.position.set(side*(gridW*TILE_S/2+.5),0,(i-(gridH-1)/2)*TILE_S);
      panel.rotation.y=Math.PI/2;
      if(stage)this.cityGroup.add(panel);
      const group=model('grove'+(i%3));
      group.position.set(side*(gridW*TILE_S/2+2.35),0,panel.position.z);
      group.scale.setScalar(1.4);
      this.cityGroup.add(group);
    }
    for(const z of [-1,1]){
      const row = z<0?0:gridH-1;
      for(let x=0;x<gridW;x++)if(grid[row][x]==='water'){
        const water=new THREE.Mesh(new THREE.PlaneGeometry(TILE_S,24),this.stream);
        water.rotation.x=-Math.PI/2;
        water.position.set(this.tileTo3D(x,row,gridW,gridH).x,.03,z*(gridH*TILE_S/2+12));
        this.cityGroup.add(water);
      }
    }
    // A distant ridge hides the edge of the board behind the fortress.
    for(let i=-9;i<=9;i++){
      const channel=(grid[0].indexOf('water')+1-gridW/2)*TILE_S;
      if(Math.abs(i*2.7-channel)>2.6){
        const peak=model('ridge'+(Math.abs(i)%2));
        peak.position.set(i*2.7,-.1,north-10);
        peak.scale.setScalar(2.4+.42*Math.cos(i*13.7));
        this.cityGroup.add(peak);
      }
      if(Math.abs(i*2.1-channel)<2.2)continue;
      const wood=model(i%2?'grove0':'grove2');
      wood.position.set(i*2.1,0,north-6.3);
      wood.scale.setScalar(1.9);
      this.cityGroup.add(wood);
    }
    const occupied=new Set(buildings.map(b=>b.y*gridW+b.x));
    const grass=[];
    for(let i=0;i<gridW*gridH;i++){
      const x=i%gridW,y=Math.floor(i/gridW);
      if(!occupied.has(i) && grid[y][x]==='grass' && (i*37)%11<4)
        grass.push(this.tileTo3D(x,y,gridW,gridH));
    }
    if(grass.length){
      const meadow=model('meadow',nation.color,grass.length);
      grass.forEach((p,i)=>meadow.setMatrixAt(i,new THREE.Matrix4().makeTranslation(p.x,0,p.z)));
      meadow.castShadow=false;
      this.cityGroup.add(meadow);
    }
    const torch1 = createDioramaProp('torch');
    torch1.position.set(-2.3, 0, north-.1);
    const torch2 = createDioramaProp('torch');
    torch2.position.set(-.9, 0, north-.1);
    this.cityGroup.add(torch1, torch2);

    // River & Roads
    const roadMat = nation.epoch >= 5
      ? this.paving
      : m.stone;

    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        const tile = grid[y][x];
        if (tile === 'grass') continue;
        const p = this.tileTo3D(x, y, gridW, gridH);
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(TILE_S, TILE_S), tile === 'water' ? this.stream : roadMat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(p.x, tile === 'water' ? 0.03 : 0.02, p.z);
        plane.receiveShadow = true;
        this.cityGroup.add(plane);
        if(tile==='water'){
          const detail=model(y===6?'bridge':'ripples');
          detail.position.set(p.x,.047,p.z);
          this.cityGroup.add(detail);
        }
      }
    }

    // All 3D Buildings
    for (const b of buildings) {
      const p = this.tileTo3D(b.x, b.y, gridW, gridH);
      const mesh = this.makeBuilding3D(b, nation.color);
      this.picks.push(mesh);
      mesh.position.set(p.x, 0, p.z);
      this.cityGroup.add(mesh);
    }
    this.animateLife=populate(this.cityGroup,city,stage,(x,y)=>this.tileTo3D(x,y,gridW,gridH),north);
  }

  pickTile(clientX, clientY, W, H, gridW, gridH, select=false) {
    const mouse = new THREE.Vector2((clientX / W) * 2 - 1, -(clientY / H) * 2 + 1);
    this.raycaster.setFromCamera(mouse, this.camera);
    if(select && this.picks) {
      const [hit]=this.raycaster.intersectObjects(this.picks,false);
      if(hit)return hit.object.userData.cell;
    }
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return null;
    const gx = Math.round(hit.x / TILE_S + (gridW - 1) / 2);
    const gy = Math.round(hit.z / TILE_S + (gridH - 1) / 2);
    if (gx < 0 || gy < 0 || gx >= gridW || gy >= gridH) return null;
    return { x: gx, y: gy };
  }

  resize(W, H) {
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  }

  render(city, nation, hoverTile, dt) {
    const sig = `${Math.floor(city.pop/15)}_${city.id}_${nation.epoch}_${nation.color}_${city.buildings.map(b => `${b.id}:${b.type}:${b.damaged}:${b.x},${b.y}:${b.buildLeft}:${b.level}`).join('|')}_${city.grid.map(row=>row.join('')).join('|')}`;
    if (sig !== this.lastSignature || this.activeCity !== city) {
      this.activeCity=city;
      this.lastSignature = sig;
      this.rebuildCity(city, nation);
    }
    this.time+=dt;
    const target=this.lightMode==='night'?1:this.lightMode==='day'?0:
      THREE.MathUtils.smoothstep(-Math.cos(this.time*.075),.1,.95);
    this.night+= (target-this.night)*Math.min(1,dt*4);
    this.sun.intensity=2.45-1.82*this.night;
    this.hemi.intensity=1.65-.85*this.night;
    this.sun.color.setRGB(1-.65*this.night,.79-.34*this.night,.52+.48*this.night);
    this.animateLife(this.time,this.night);
    for (const sp of this.spinners) sp.rotation.z += dt * 1.4;

    if (hoverTile && !hoverTile.castle) {
      const p = this.tileTo3D(hoverTile.x, hoverTile.y, city.gridW, city.gridH);
      this.hoverBox.position.set(p.x, 0.07, p.z);
      this.hoverBox.visible = true;
    } else {
      this.hoverBox.visible = false;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
