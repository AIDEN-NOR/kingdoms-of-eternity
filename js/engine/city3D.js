// True 3D WebGL PBR Isometric City Valley Builder (Three.js)
// Textured mossy valley, reflective flowing river, 3D PBR buildings (houses, castles,
// rotating windmills, factories, skyscrapers, glowing fusion domes), torchlight & raycasting.

import * as THREE from '../../assets/vendor/three.module.js';
import { BUILDING_MAP } from '../../data/buildings.js';
import { getSharedPBRMaterials, createDioramaProp } from './threeMaterials.js';

const TILE_S = 1.35;

export class City3DScene {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x131618);
    this.scene.fog = new THREE.FogExp2(0x131618, 0.018);

    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 120);
    this.camera.position.set(15, 16, 17);
    this.camera.lookAt(0, 0, 0);

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.cityGroup = new THREE.Group();
    this.scene.add(this.cityGroup);

    this.spinners = [];
    this.hoverBox = null;
    this.lastSignature = '';

    this.setupLighting();
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0x88a4cc, 0x3b3024, 0.82);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffd49e, 1.85);
    sun.position.set(16, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
    this.scene.add(sun);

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

  makeBuilding3D(bObj, epoch, nationColor) {
    const def = BUILDING_MAP[bObj.type];
    const m = getSharedPBRMaterials();
    const g = new THREE.Group();
    const sp = def?.sprite || 'hut';

    if (bObj.buildLeft > 0) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), m.wood);
      base.position.y = 0.23; base.castShadow = base.receiveShadow = true;
      g.add(base);
      return g;
    }

    if (sp === 'farm' || sp === 'hydroponics') {
      const field = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.08, 1.15),
        new THREE.MeshStandardMaterial({ color: sp === 'hydroponics' ? 0x38b88a : 0xb5913b, roughness: 0.9 })
      );
      field.position.y = 0.05; field.receiveShadow = true;
      const barn = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), m.wood);
      barn.position.set(-0.28, 0.28, -0.25); barn.castShadow = true;
      g.add(field, barn);
    } else if (sp === 'windmill') {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.35, 8), m.stone);
      tower.position.y = 0.68; tower.castShadow = true;
      const hub = new THREE.Group();
      hub.position.set(0, 1.12, 0.28);
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.03), m.wood);
        blade.position.y = 0.32;
        const arm = new THREE.Group();
        arm.rotation.z = (Math.PI / 2) * i;
        arm.add(blade);
        hub.add(arm);
      }
      this.spinners.push(hub);
      g.add(tower, hub);
    } else if (sp === 'factory' || sp === 'factory_mod' || sp === 'powerplant') {
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.95), m.cliff);
      hall.position.y = 0.36; hall.castShadow = hall.receiveShadow = true;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.65, 8), m.stone);
      stack.position.set(0.32, 0.82, -0.25); stack.castShadow = true;
      g.add(hall, stack);
    } else if (sp === 'skyscraper' || sp === 'arcology' || sp === 'datacenter' || sp === 'fab') {
      const h = sp === 'arcology' ? 2.6 : sp === 'skyscraper' ? 2.2 : 1.1;
      const mat = new THREE.MeshStandardMaterial({ color: sp === 'datacenter' ? 0x1e344d : 0x456b8f, roughness: 0.22, metalness: 0.72 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, h, 0.85), mat);
      b.position.y = h / 2; b.castShadow = b.receiveShadow = true;
      g.add(b);
    } else if (sp === 'fusion' || sp === 'wonder_ai') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.45, 12), m.steel);
      base.position.y = 0.22;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), new THREE.MeshStandardMaterial({ color: 0x59e3ff, emissive: 0x38b8e0, emissiveIntensity: 0.7, roughness: 0.15 }));
      dome.position.y = 0.6;
      const light = new THREE.PointLight(0x59e3ff, 3.5, 6);
      light.position.y = 1.0;
      g.add(base, dome, light);
    } else {
      // Medieval/Renaissance Timber & Stone House / Castle / Barracks / Tavern
      const isStone = epoch >= 2 || def?.epoch >= 2;
      const h = sp === 'barracks' || sp === 'wonder_citadel' ? 1.05 : 0.68;
      const walls = new THREE.Mesh(new THREE.BoxGeometry(0.92, h, 0.88), isStone ? m.stone : m.wood);
      walls.position.y = h / 2; walls.castShadow = walls.receiveShadow = true;
      const roofCol = sp === 'university' ? 0x2a4a7a : sp === 'tavern' ? 0x8f3229 : (isStone ? 0x7a3e2c : 0xa87d38);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.62, 4), new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.8 }));
      roof.position.y = h + 0.3; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(walls, roof);
    }
    return g;
  }

  rebuildCity(city, nation) {
    while (this.cityGroup.children.length) this.cityGroup.remove(this.cityGroup.children[0]);
    this.spinners = [];
    const m = getSharedPBRMaterials();
    const { gridW, gridH, grid, buildings } = city;

    // Lush PBR Valley Ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(gridW * TILE_S + 16, gridH * TILE_S + 16), m.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.cityGroup.add(ground);

    // Perimeter autumn/pine trees & warm torches
    for (let i = -3; i <= 3; i++) {
      const tr = createDioramaProp(i % 2 === 0 ? 'tree_autumn' : 'tree_pine');
      tr.position.set(i * 3.4, 0, -(gridH * TILE_S) / 2 - 2.2);
      this.cityGroup.add(tr);
    }
    const torch1 = createDioramaProp('torch');
    torch1.position.set(-4, 0, -3);
    const torch2 = createDioramaProp('torch');
    torch2.position.set(4, 0, 3);
    this.cityGroup.add(torch1, torch2);

    // River & Roads
    const roadMat = nation.epoch >= 5
      ? new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.85 })
      : m.stone;

    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        const tile = grid[y][x];
        if (tile === 'grass') continue;
        const p = this.tileTo3D(x, y, gridW, gridH);
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(TILE_S, TILE_S), tile === 'water' ? m.water : roadMat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(p.x, tile === 'water' ? 0.03 : 0.02, p.z);
        plane.receiveShadow = true;
        this.cityGroup.add(plane);
      }
    }

    // All 3D Buildings
    for (const b of buildings) {
      const p = this.tileTo3D(b.x, b.y, gridW, gridH);
      const mesh = this.makeBuilding3D(b, nation.epoch, nation.color);
      mesh.position.set(p.x, 0, p.z);
      this.cityGroup.add(mesh);
    }
  }

  pickTile(clientX, clientY, W, H, gridW, gridH) {
    const mouse = new THREE.Vector2((clientX / W) * 2 - 1, -(clientY / H) * 2 + 1);
    this.raycaster.setFromCamera(mouse, this.camera);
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
    const sig = `${city.id}_${nation.epoch}_${city.buildings.map(b => `${b.id}:${b.x},${b.y}:${b.buildLeft}:${b.level}`).join('|')}_${city.grid.flat().filter(x => x === 'road').length}`;
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.rebuildCity(city, nation);
    }
    for (const sp of this.spinners) sp.rotation.z += dt * 1.4;

    if (hoverTile) {
      const p = this.tileTo3D(hoverTile.x, hoverTile.y, city.gridW, city.gridH);
      this.hoverBox.position.set(p.x, 0.07, p.z);
      this.hoverBox.visible = true;
    } else {
      this.hoverBox.visible = false;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
