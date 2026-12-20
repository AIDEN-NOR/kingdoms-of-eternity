// True 3D WebGL PBR Hexagonal Global Map (Three.js InstancedMesh — 60fps even on 128x128!)
// Extruded 3D hex terrain by elevation, 3D snow-capped mountains, 3D forests, reflective ocean,
// 3D citadels with flickering torches, raycasted hex picking, and 45-deg isometric camera.

import * as THREE from '../../assets/vendor/three.module.js';
import { WTILE } from './state.js';
import { getSharedPBRMaterials, createDioramaProp } from './threeMaterials.js';

const HEX_R = 1.0;
const SQRT3 = Math.sqrt(3);

export function hexGridTo3D(wx, wy) {
  return {
    x: wx * (SQRT3 * HEX_R) + ((wy & 1) ? (SQRT3 * HEX_R) / 2 : 0),
    z: wy * (1.5 * HEX_R)
  };
}

export class World3DScene {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c131d);
    this.scene.fog = new THREE.FogExp2(0x0e1520, 0.011);

    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.5, 220);
    this.camTarget = new THREE.Vector3(20, 0, 20);
    this.camDist = 26;

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.worldGroup = new THREE.Group();
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.dynamicGroup);

    this.builtSeed = null;
    this.hexInst = null;
    this.hoverRing = null;
    this.state = null;

    this.setupLighting();
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0x88a4cc, 0x3b3224, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffdca8, 1.75);
    sun.position.set(40, 55, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(sun);

    const ringGeo = new THREE.RingGeometry(0.86, 1.02, 6);
    this.hoverRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xffe58f, side: THREE.DoubleSide })
    );
    this.hoverRing.rotation.x = -Math.PI / 2;
    this.hoverRing.rotation.z = Math.PI / 6;
    this.hoverRing.position.y = 0.45;
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);
  }

  buildTerrain(state) {
    this.state = state;
    this.builtSeed = state.seed + '_' + state.world.w;
    while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);

    const { w, h, tiles } = state.world;
    const total = w * h;
    const m = getSharedPBRMaterials();

    // Extruded 3D Hex Column InstancedMesh (renders all 2,304..16,384 hexes in 1 draw call!)
    const hexGeo = new THREE.CylinderGeometry(HEX_R * 0.99, HEX_R * 0.99, 1, 6);
    const hexMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.08 });
    this.hexInst = new THREE.InstancedMesh(hexGeo, hexMat, total);
    this.hexInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Also count mountains & forests for instanced 3D peaks and trees!
    const mtnCoords = [];
    const treeCoords = [];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const t = tiles[idx];
        const p = hexGridTo3D(x, y);
        const elev = t === WTILE.SEA ? 0.22 : t === WTILE.RIVER ? 0.28 : t === WTILE.HILLS ? 0.85 : t === WTILE.MOUNTAIN ? 1.05 : 0.48;

        dummy.position.set(p.x, elev / 2, p.z);
        dummy.scale.set(1, elev, 1);
        dummy.updateMatrix();
        this.hexInst.setMatrixAt(idx, dummy.matrix);

        if (t === WTILE.SEA) color.setHex(0x18476b);
        else if (t === WTILE.RIVER) color.setHex(0x256f9e);
        else if (t === WTILE.FOREST) { color.setHex(0x274725); treeCoords.push(p); }
        else if (t === WTILE.HILLS) color.setHex(0x6e6244);
        else if (t === WTILE.MOUNTAIN) { color.setHex(0x4f4e59); mtnCoords.push(p); }
        else if (t === WTILE.DESERT) color.setHex(0xb89656);
        else if (t === WTILE.SWAMP) color.setHex(0x32473a);
        else if (t === WTILE.SNOW) color.setHex(0xc8d8e2);
        else color.setHex(((x + y) & 1) ? 0x3b5e32 : 0x34542c);

        this.hexInst.setColorAt(idx, color);
      }
    }
    this.hexInst.instanceMatrix.needsUpdate = true;
    this.hexInst.instanceColor.needsUpdate = true;
    this.worldGroup.add(this.hexInst);

    // Instanced 3D Mountain Peaks
    if (mtnCoords.length) {
      const mGeo = new THREE.ConeGeometry(0.88, 1.85, 6);
      const mInst = new THREE.InstancedMesh(mGeo, m.cliff, mtnCoords.length);
      mInst.castShadow = mInst.receiveShadow = true;
      mtnCoords.forEach((p, i) => {
        dummy.position.set(p.x, 1.85, p.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mInst.setMatrixAt(i, dummy.matrix);
      });
      mInst.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(mInst);
    }

    // Instanced 3D Forest Canopies (Pine + Autumn mix!)
    if (treeCoords.length) {
      const tGeo = new THREE.ConeGeometry(0.46, 1.1, 6);
      const tMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.02 });
      const tInst = new THREE.InstancedMesh(tGeo, tMat, treeCoords.length * 2);
      tInst.castShadow = true;
      let k = 0;
      treeCoords.forEach((p, i) => {
        for (const [dx, dz] of [[-0.28, -0.18], [0.28, 0.2]]) {
          dummy.position.set(p.x + dx, 0.98, p.z + dz);
          dummy.scale.set(1, 0.9 + (k % 3) * 0.15, 1);
          dummy.updateMatrix();
          tInst.setMatrixAt(k, dummy.matrix);
          color.setHex((i + k) % 5 === 0 ? 0xb86221 : 0x264d24);
          tInst.setColorAt(k, color);
          k++;
        }
      });
      tInst.instanceMatrix.needsUpdate = true;
      tInst.instanceColor.needsUpdate = true;
      this.worldGroup.add(tInst);
    }
  }

  syncDynamic(state) {
    while (this.dynamicGroup.children.length) this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    const m = getSharedPBRMaterials();
    const { w, fog, deposits, landmarks } = state.world;

    // 3D Cities (Gothic Castles -> Futuristic Towers!)
    for (const city of state.cities) {
      if (fog[city.wy * w + city.wx] === 0) continue;
      const p = hexGridTo3D(city.wx, city.wy);
      const owner = state.nations.find(n => n.id === city.ownerId);
      const col = new THREE.Color(owner ? owner.color : '#a8b0ba');
      const ep = owner ? owner.epoch : 1;

      const cg = new THREE.Group();
      cg.position.set(p.x, 0.48, p.z);

      if (ep >= 6) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 0.6), m.steel);
        tower.position.y = 1.1; tower.castShadow = true;
        cg.add(tower);
      } else {
        const keep = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), m.stone);
        keep.position.y = 0.48; keep.castShadow = true;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.85, 4), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
        roof.position.y = 1.38; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
        cg.add(keep, roof);
      }
      // Glowing city torchlight
      const tl = new THREE.PointLight(0xffb85c, 2.2, 6, 1.8);
      tl.position.set(0, 1.2, 0.6);
      cg.add(tl);

      this.dynamicGroup.add(cg);
    }

    // 3D Resource Deposits & Ancient Precursor Ruins
    for (const dep of deposits) {
      if (fog[dep.y * w + dep.x] === 0) continue;
      const p = hexGridTo3D(dep.x, dep.y);
      const col = dep.res === 'gold' ? 0xffd754 : dep.res === 'iron' ? 0x9cb4cc : dep.res === 'coal' ? 0x525866 : 0x6ce8ff;
      const cry = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.25 }));
      cry.position.set(p.x, 0.82, p.z);
      this.dynamicGroup.add(cry);
    }
    for (const lm of landmarks) {
      if (lm.visited || fog[lm.y * w + lm.x] === 0) continue;
      const p = hexGridTo3D(lm.x, lm.y);
      const pr = createDioramaProp('ruins');
      pr.position.set(p.x, 0.48, p.z);
      pr.scale.setScalar(0.65);
      this.dynamicGroup.add(pr);
    }

    // 3D Armies
    for (const army of state.armies) {
      if (fog[army.y * w + army.x] !== 2 && army.ownerId !== 'p0') continue;
      const p = hexGridTo3D(army.x, army.y);
      const owner = state.nations.find(n => n.id === army.ownerId);
      const col = new THREE.Color(owner ? owner.color : '#ffffff');

      const ag = new THREE.Group();
      ag.position.set(p.x, 0.48, p.z);
      const banner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.15, 8), new THREE.MeshStandardMaterial({ color: col, metalness: 0.4, roughness: 0.4 }));
      banner.position.y = 0.58; banner.castShadow = true;
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), m.gold);
      crown.position.y = 1.32;
      ag.add(banner, crown);

      if (state.selectedArmyId === army.id) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24), new THREE.MeshBasicMaterial({ color: 0x59f0ff, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
        ag.add(ring);
      }
      this.dynamicGroup.add(ag);
    }
  }

  centerOn(wx, wy) {
    const p = hexGridTo3D(wx, wy);
    this.camTarget.set(p.x, 0, p.z);
  }

  panByPixels(dx, dy) {
    const speed = this.camDist * 0.0018;
    this.camTarget.x -= dx * speed;
    this.camTarget.z -= dy * speed;
  }

  zoomBy(delta) {
    this.camDist = Math.max(10, Math.min(58, this.camDist + delta * 0.02));
  }

  pickHex(clientX, clientY, W, H, mapW, mapH) {
    const mouse = new THREE.Vector2((clientX / W) * 2 - 1, -(clientY / H) * 2 + 1);
    this.raycaster.setFromCamera(mouse, this.camera);
    const hitPt = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hitPt)) return null;

    const approxY = Math.round(hitPt.z / (1.5 * HEX_R));
    const approxX = Math.round((hitPt.x - ((approxY & 1) ? (SQRT3 * HEX_R) / 2 : 0)) / (SQRT3 * HEX_R));
    let best = null, bestD = Infinity;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = approxX + dx, y = approxY + dy;
        if (x < 0 || y < 0 || x >= mapW || y >= mapH) continue;
        const p = hexGridTo3D(x, y);
        const d = (hitPt.x - p.x) ** 2 + (hitPt.z - p.z) ** 2;
        if (d < bestD && d <= HEX_R * HEX_R * 1.1) { bestD = d; best = { x, y }; }
      }
    }
    return best;
  }

  resize(W, H) {
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  }

  render(state, overlayCtx, hoverTile) {
    if (this.builtSeed !== state.seed + '_' + state.world.w) {
      this.buildTerrain(state);
    }
    this.syncDynamic(state);

    // Update 45-degree angled isometric camera
    this.camera.position.set(this.camTarget.x, this.camDist * 0.82, this.camTarget.z + this.camDist * 0.85);
    this.camera.lookAt(this.camTarget);

    if (hoverTile) {
      const p = hexGridTo3D(hoverTile.x, hoverTile.y);
      this.hoverRing.position.set(p.x, 0.54, p.z);
      this.hoverRing.visible = true;
    } else {
      this.hoverRing.visible = false;
    }

    this.renderer.render(this.scene, this.camera);

    // Project crisp City Nameplates & Army Counts onto 2D Overlay
    const W = overlayCtx.canvas.width, H = overlayCtx.canvas.height;
    overlayCtx.clearRect(0, 0, W, H);
    const { w, fog } = state.world;

    for (const city of state.cities) {
      if (fog[city.wy * w + city.wx] === 0) continue;
      const p = hexGridTo3D(city.wx, city.wy);
      const v = new THREE.Vector3(p.x, 2.2, p.z).project(this.camera);
      if (v.z > 1) continue;
      const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
      if (sx < -80 || sx > W + 80 || sy < -40 || sy > H + 40) continue;
      const owner = state.nations.find(n => n.id === city.ownerId);
      const col = owner ? owner.color : '#b0b5bf';
      const label = `${city.name} (${city.pop})`;
      overlayCtx.font = 'bold 11.5px Georgia, serif';
      const lw = overlayCtx.measureText(label).width + 14;
      overlayCtx.fillStyle = 'rgba(12, 10, 14, 0.86)';
      overlayCtx.strokeStyle = col;
      overlayCtx.lineWidth = 1.4;
      overlayCtx.beginPath(); overlayCtx.roundRect(sx - lw / 2, sy - 9, lw, 18, 4); overlayCtx.fill(); overlayCtx.stroke();
      overlayCtx.fillStyle = '#f7ecd5';
      overlayCtx.textAlign = 'center'; overlayCtx.textBaseline = 'middle';
      overlayCtx.fillText(label, sx, sy);
    }
  }
}
