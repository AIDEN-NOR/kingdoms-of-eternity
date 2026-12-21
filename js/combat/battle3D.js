// True 3D WebGL PBR Hex Tactical Battlefield (Three.js — Disciples: Liberation aesthetic!)
// 45-deg angled camera, soft PCF shadows, flickering torch PointLights, 3D cliffs/stream/ruins/barrels/autumn trees,
// articulated 3D PBR units with glowing ground rings, volumetric Holy Light Beam with dynamic PointLight, and raycasting.

import * as THREE from '../../assets/vendor/three.module.js';
import { UNIT_MAP } from '../../data/units.js';
import { getSharedPBRMaterials, createDioramaProp, createUnit3DMesh } from '../engine/threeMaterials.js';
import { B_COLS, B_ROWS, BTILE } from './battle.js';

const HEX_R = 1.05;
const SQRT3 = Math.sqrt(3);

export function hexToWorld3D(c, r) {
  const x = (c - (B_COLS - 1) / 2) * (SQRT3 * HEX_R) + ((r & 1) ? (SQRT3 * HEX_R) / 2 : 0);
  const z = (r - (B_ROWS - 1) / 2) * (1.5 * HEX_R);
  return new THREE.Vector3(x, 0, z);
}

export class Battle3DScene {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x131110);
    this.scene.fog = new THREE.FogExp2(0x141210, 0.022);

    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 120);
    this.camera.position.set(0, 14.5, 15.2);
    this.camera.lookAt(0, 0, 0.4);

    this.raycaster = new THREE.Raycaster();
    this.hexMeshes = [];
    this.unitMeshes = new Map(); // uid -> THREE.Group
    this.torches = [];
    this.vfx3D = [];
    this.battle = null;

    this.setupLighting();
    this.buildEnvironmentDiorama();
  }

  setupLighting() {
    // Cool twilight sky + warm earthy ground bounce
    const hemi = new THREE.HemisphereLight(0x6b7fa3, 0x3b2f24, 0.72);
    this.scene.add(hemi);

    // Warm low-angle dusk sun casting crisp soft shadows across the hexes
    const sun = new THREE.DirectionalLight(0xffcf94, 1.85);
    sun.position.set(12, 18, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 55;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    // Subtle cool rim light from back-left
    const rim = new THREE.DirectionalLight(0x5282b8, 0.55);
    rim.position.set(-14, 9, -12);
    this.scene.add(rim);
  }

  buildEnvironmentDiorama() {
    const m = getSharedPBRMaterials();

    // 1. Textured PBR Ground Plane (mossy dark earth & cobblestones)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 36), m.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. Elevated Rocky Cliffs framing top-left & back edge (just like reference screenshot!)
    const cliffCoords = [
      [-11.5, 1.1, -6.5, 4.8, 2.4, 3.6],
      [-7.5, 0.9, -8.5, 5.2, 2.0, 3.2],
      [-2.0, 0.7, -9.2, 6.0, 1.6, 2.8],
      [5.5, 1.0, -8.8, 5.5, 2.2, 3.0],
      [11.8, 1.2, -6.2, 4.5, 2.5, 3.6],
      [-12.2, 0.6, 0.5, 3.2, 1.3, 4.5]
    ];
    for (const [x, y, z, sx, sy, sz] of cliffCoords) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), m.cliff);
      c.position.set(x, y, z);
      c.scale.set(sx, sy, sz);
      c.castShadow = c.receiveShadow = true;
      this.scene.add(c);
    }

    // 3. Shallow Reflective Dark Stream winding top-left
    this.streamMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), m.water);
    this.streamMesh.rotation.x = -Math.PI / 2;
    this.streamMesh.rotation.z = 0.22;
    this.streamMesh.position.set(-8.5, 0.03, -5.8);
    this.scene.add(this.streamMesh);

    // 4. Autumn Golden-Orange Trees & Dark Pines around perimeter
    const treeSpots = [
      [10.2, -5.2, 'tree_autumn'], [8.8, -6.6, 'tree_autumn'],
      [-10.4, -4.4, 'tree_pine'], [-11.0, 4.8, 'tree_pine'],
      [11.2, 3.8, 'tree_autumn'], [-6.5, -7.2, 'tree_pine']
    ];
    for (const [x, z, kind] of treeSpots) {
      const tr = createDioramaProp(kind);
      tr.position.set(x, 0, z);
      tr.scale.setScalar(1.25);
      this.scene.add(tr);
    }

    // 5. Flickering Torches casting warm orange PointLight across the ruins & hexes!
    const torchSpots = [[-6.2, -5.2], [6.4, -4.8], [-9.2, 2.2], [9.5, 1.5]];
    for (const [x, z] of torchSpots) {
      const torch = createDioramaProp('torch');
      torch.position.set(x, 0, z);
      this.scene.add(torch);
      this.torches.push(torch);
    }

    // 6. Decorative Ruins & Barrels along edges
    const deco = [
      [6.8, -2.5, 'barrels'], [7.6, -1.8, 'ruins'],
      [-8.2, 4.2, 'ruins'], [2.5, -6.8, 'rock'], [-2.8, 6.2, 'rock']
    ];
    for (const [x, z, kind] of deco) {
      const pr = createDioramaProp(kind);
      pr.position.set(x, 0, z);
      this.scene.add(pr);
    }
  }

  attachBattle(battle) {
    this.battle = battle;

    // Clear previous battle dynamic meshes
    for (const h of this.hexMeshes) this.scene.remove(h.group);
    this.hexMeshes = [];
    for (const mesh of this.unitMeshes.values()) this.scene.remove(mesh);
    this.unitMeshes.clear();

    // Build interactive 3D Hex Grid (11x7)
    const hexShape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 180) * (60 * i - 30);
      const vx = (HEX_R - 0.04) * Math.cos(a);
      const vy = (HEX_R - 0.04) * Math.sin(a);
      if (i === 0) hexShape.moveTo(vx, vy); else hexShape.lineTo(vx, vy);
    }
    hexShape.closePath();
    const fillGeo = new THREE.ShapeGeometry(hexShape);
    const edgeGeo = new THREE.EdgesGeometry(fillGeo);

    for (let r = 0; r < B_ROWS; r++) {
      for (let c = 0; c < B_COLS; c++) {
        const pos = hexToWorld3D(c, r);
        const tile = battle.grid[r][c];
        const grp = new THREE.Group();
        grp.position.copy(pos);

        const fillMat = new THREE.MeshBasicMaterial({
          color: tile === BTILE.FOREST ? 0x2a6e34 : tile === BTILE.HILLS ? 0x9e7d3b : tile === BTILE.RIVER ? 0x266d9e : tile === BTILE.FORT ? 0x6b5b47 : (tile === BTILE.WALL || tile === BTILE.GATE) ? 0x5c5550 : 0x181614,
          transparent: true,
          opacity: tile === BTILE.OPEN ? 0.08 : 0.38,
          side: THREE.DoubleSide
        });
        const fillMesh = new THREE.Mesh(fillGeo, fillMat);
        fillMesh.rotation.x = -Math.PI / 2;
        fillMesh.position.y = 0.025;
        fillMesh.userData = { hexC: c, hexR: r };
        grp.add(fillMesh);

        const lineMat = new THREE.LineBasicMaterial({ color: 0xd9ccb0, transparent: true, opacity: 0.28 });
        const outline = new THREE.LineSegments(edgeGeo, lineMat);
        outline.rotation.x = -Math.PI / 2;
        outline.position.y = 0.032;
        grp.add(outline);

        // 3D Props on Obstacle / Forest / Siege Wall / Gate hexes
        if (tile === BTILE.OBSTACLE) {
          const kind = (c + r) % 3 === 0 ? 'ruins' : ((c + r) % 2 === 0 ? 'rock' : 'barrels');
          const pr = createDioramaProp(kind);
          grp.add(pr);
        } else if (tile === BTILE.WALL || tile === BTILE.GATE) {
          const isGate = tile === BTILE.GATE;
          const wallMesh = new THREE.Mesh(
            new THREE.BoxGeometry(isGate ? 1.35 : 1.55, isGate ? 1.5 : 2.1, 0.55),
            new THREE.MeshStandardMaterial({ color: isGate ? 0x5c3c20 : 0x78746e, roughness: 0.85, metalness: isGate ? 0.25 : 0.05 })
          );
          wallMesh.position.y = isGate ? 0.75 : 1.05;
          wallMesh.castShadow = wallMesh.receiveShadow = true;
          grp.add(wallMesh);
          grp.userData.fortMesh = wallMesh;
        } else if (tile === BTILE.FOREST) {
          const tr = createDioramaProp('tree_pine');
          tr.scale.setScalar(0.55);
          tr.position.set(0.35, 0, -0.25);
          grp.add(tr);
        }

        this.scene.add(grp);
        this.hexMeshes.push({ c, r, group: grp, fillMesh, fillMat, lineMat, baseTile: tile });
      }
    }

    // Spawn 3D Articulated Units
    for (const u of battle.units) {
      const def = UNIT_MAP[u.unitId];
      const mesh = createUnit3DMesh(def, u.side);
      mesh.position.copy(hexToWorld3D(u.c, u.r));
      this.scene.add(mesh);
      this.unitMeshes.set(u.uid, mesh);
    }

    // Hook into Battle VFX so attacks/spells spawn Volumetric 3D Beams, Parabolic Siege Arcs & Lunge Animations!
    const origAttack = battle.performAttack.bind(battle);
    battle.performAttack = (att, targ) => {
      const def = UNIT_MAP[att.unitId];
      const fromPos = hexToWorld3D(att.c, att.r);
      const pos = hexToWorld3D(targ.c, targ.r);
      this.triggerLungeAnimation(att.uid, fromPos, pos);
      if (def.role === 'siege') {
        this.spawnParabolicShot(fromPos, pos, 0xff7a2a);
        this.cameraShake = Math.max(this.cameraShake || 0, 0.35);
      } else if (def.epoch >= 7 || def.id === 'paladin' || def.id === 'archer' || Math.random() < 0.45) {
        this.spawnHolyBeam(pos.x, pos.z, def.epoch >= 7 ? 0x6beeff : 0xffe484);
      } else {
        this.spawnImpactFlash(pos.x, pos.z, 0xffaa55);
      }
      origAttack(att, targ);
    };

    // Dramatic opening Holy Light Beam showcase on first enemy when demo starts!
    const firstEnemy = battle.units.find(u => u.side === 'enemy');
    if (firstEnemy) {
      const ep = hexToWorld3D(firstEnemy.c, firstEnemy.r);
      this.spawnHolyBeam(ep.x, ep.z, 0xffe58a);
    }
  }

  // Parabolic 3D Catapult / Artillery Projectile Arc
  spawnParabolicShot(fromPos, toPos, colorHex = 0xff7a2a) {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    ball.position.copy(fromPos).add(new THREE.Vector3(0, 1.1, 0));
    this.scene.add(ball);
    const start = fromPos.clone().add(new THREE.Vector3(0, 1.1, 0));
    const end = toPos.clone().add(new THREE.Vector3(0, 0.3, 0));
    this.vfx3D.push({
      mesh: ball,
      age: 0,
      maxAge: 0.65,
      update: (t) => {
        ball.position.lerpVectors(start, end, t);
        ball.position.y += Math.sin(t * Math.PI) * 4.2;
        if (t >= 0.95) this.spawnImpactFlash(toPos.x, toPos.z, colorHex);
      }
    });
  }

  // Brief melee lunge animation toward target
  triggerLungeAnimation(uid, fromPos, toPos) {
    const mesh = this.unitMeshes.get(uid);
    if (!mesh) return;
    const dir = toPos.clone().sub(fromPos).normalize().multiplyScalar(0.55);
    this.vfx3D.push({
      mesh: null,
      age: 0,
      maxAge: 0.24,
      update: (t) => {
        const offset = Math.sin(t * Math.PI);
        mesh.position.set(fromPos.x + dir.x * offset, offset * 0.25, fromPos.z + dir.z * offset);
      }
    });
  }

  // Iconic Volumetric Golden Pillar of Light from the Sky (illuminates surrounding 3D rocks & units!)
  spawnHolyBeam(x, z, colorHex = 0xffe58a) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);

    // Inner blinding white-gold core
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    core.position.y = 9;
    grp.add(core);

    // Outer volumetric golden aura
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.15, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.position.y = 9;
    grp.add(outer);

    // Ground impact ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.35, 28),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    grp.add(ring);

    // Intense Dynamic PointLight lighting up surrounding PBR rocks, barrels & warriors!
    const light = new THREE.PointLight(colorHex, 22, 12, 1.6);
    light.position.y = 2.2;
    grp.add(light);

    this.scene.add(grp);
    this.vfx3D.push({ grp, core, outer, ring, light, age: 0, maxAge: 1.15 });
  }

  spawnImpactFlash(x, z, colorHex = 0xff8844) {
    const grp = new THREE.Group();
    grp.position.set(x, 0.8, z);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 12, 10),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const light = new THREE.PointLight(colorHex, 10, 7, 1.8);
    grp.add(sphere, light);
    this.scene.add(grp);
    this.vfx3D.push({ grp, outer: sphere, light, age: 0, maxAge: 0.45 });
  }

  pickHex(clientX, clientY, W, H) {
    const mouse = new THREE.Vector2((clientX / W) * 2 - 1, -(clientY / H) * 2 + 1);
    this.raycaster.setFromCamera(mouse, this.camera);
    const targets = this.hexMeshes.map(h => h.fillMesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    const { hexC, hexR } = hits[0].object.userData;
    return { c: hexC, r: hexR };
  }

  resize(W, H) {
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  }

  render(overlayCtx, dt, t) {
    if (!this.battle) return;
    const b = this.battle;

    // Flicker torches dynamically
    for (let i = 0; i < this.torches.length; i++) {
      const tr = this.torches[i];
      const light = tr.getObjectByName('torchLight');
      const flame = tr.getObjectByName('flame');
      if (light) light.intensity = 4.2 + Math.sin(t * 11 + i * 2.3) * 0.85;
      if (flame) flame.scale.y = 0.85 + Math.sin(t * 15 + i) * 0.25;
    }

    // Update Hex highlights (reachable / hover)
    const active = b.activeUnit;
    for (const h of this.hexMeshes) {
      const isReach = active?.side === 'player' && b.reachable.has(`${h.c},${h.r}`);
      const isHover = b.hoverHex && b.hoverHex.c === h.c && b.hoverHex.r === h.r;
      if (isHover) {
        h.lineMat.color.setHex(0xffe88a);
        h.lineMat.opacity = 0.95;
        h.fillMat.opacity = 0.36;
      } else if (isReach) {
        h.lineMat.color.setHex(0x59e8ff);
        h.lineMat.opacity = 0.78;
        h.fillMat.color.setHex(h.baseTile === BTILE.RIVER ? 0xd9963b : 0x3eb8cf);
        h.fillMat.opacity = 0.28;
      } else {
        h.lineMat.color.setHex(0xd9ccb0);
        h.lineMat.opacity = 0.26;
        h.fillMat.color.setHex(h.baseTile === BTILE.FOREST ? 0x2a6e34 : h.baseTile === BTILE.HILLS ? 0x9e7d3b : h.baseTile === BTILE.RIVER ? 0x266d9e : 0x181614);
        h.fillMat.opacity = h.baseTile === BTILE.OPEN ? 0.06 : 0.32;
      }
    }

    // Animate 3D Units smoothly
    for (const u of b.units) {
      const mesh = this.unitMeshes.get(u.uid);
      if (!mesh) continue;
      mesh.visible = u.count > 0;
      if (!mesh.visible) continue;
      const targetPos = hexToWorld3D(u.c, u.r);
      mesh.position.lerp(targetPos, Math.min(1, dt * 9));
      const body = mesh.getObjectByName('body');
      if (body) body.position.y = Math.sin(t * 3.2 + u.uid) * 0.05;
      const ring = mesh.getObjectByName('activeRing');
      if (ring) {
        ring.visible = active && active.uid === u.uid;
        if (ring.visible) ring.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
      }
    }

    // Sync breached 3D siege walls/gates with tactical grid
    for (const h of this.hexMeshes) {
      if (h.group.userData.fortMesh) {
        const curTile = b.grid[h.r]?.[h.c];
        h.group.userData.fortMesh.visible = (curTile === BTILE.WALL || curTile === BTILE.GATE);
      }
    }

    // Animate 3D Volumetric Beams, Parabolic Siege Shots, Lunges & Impact Lights
    for (let i = this.vfx3D.length - 1; i >= 0; i--) {
      const v = this.vfx3D[i];
      v.age += dt;
      if (v.age >= v.maxAge) {
        if (v.grp) this.scene.remove(v.grp);
        if (v.mesh) this.scene.remove(v.mesh);
        this.vfx3D.splice(i, 1);
        continue;
      }
      const p = v.age / v.maxAge;
      if (typeof v.update === 'function') {
        v.update(p);
        continue;
      }
      const env = Math.sin(p * Math.PI);
      if (v.core) v.core.material.opacity = env * 0.95;
      if (v.outer) {
        v.outer.material.opacity = env * 0.6;
        v.outer.scale.set(1 + p * 0.4, 1, 1 + p * 0.4);
      }
      if (v.ring) {
        v.ring.scale.setScalar(0.8 + p * 1.4);
        v.ring.material.opacity = (1 - p) * 0.85;
      }
      if (v.light) v.light.intensity = env * 22;
    }

    // Subtle camera impact shake on artillery/siege hits
    if (this.cameraShake > 0.005) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
      this.camera.position.set(
        (Math.random() - 0.5) * this.cameraShake * 0.9,
        14.5 + (Math.random() - 0.5) * this.cameraShake * 0.5,
        15.2
      );
    } else {
      this.camera.position.set(0, 14.5, 15.2);
    }
    this.camera.lookAt(0, 0, 0.4);

    // Render 3D WebGL Scene!
    this.renderer.render(this.scene, this.camera);

    // Project 3D Unit Stack Counts, HP Bars & Floating Damage onto 2D Overlay Canvas
    const W = overlayCtx.canvas.width, H = overlayCtx.canvas.height;
    overlayCtx.clearRect(0, 0, W, H);

    for (const u of b.units) {
      if (u.count <= 0) continue;
      const mesh = this.unitMeshes.get(u.uid);
      if (!mesh) continue;
      const v = mesh.position.clone();
      v.y += 1.65;
      v.project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * W;
      const sy = (-v.y * 0.5 + 0.5) * H;

      // Mini HP bar
      const pct = Math.max(0, Math.min(1, u.hp / u.maxHp));
      overlayCtx.fillStyle = 'rgba(0,0,0,0.78)';
      overlayCtx.fillRect(sx - 20, sy - 6, 40, 5);
      overlayCtx.fillStyle = u.side === 'player' ? '#5ae07c' : '#e84c3d';
      overlayCtx.fillRect(sx - 20, sy - 6, 40 * pct, 5);

      // Stack count badge
      overlayCtx.fillStyle = u.side === 'player' ? '#162d22' : '#3a1414';
      overlayCtx.strokeStyle = u.side === 'player' ? '#6be08e' : '#e05a4f';
      overlayCtx.lineWidth = 1.5;
      overlayCtx.beginPath();
      overlayCtx.roundRect(sx + 14, sy + 28, 24, 16, 4);
      overlayCtx.fill(); overlayCtx.stroke();
      overlayCtx.fillStyle = '#fff5dc';
      overlayCtx.font = 'bold 11px Georgia, serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.textBaseline = 'middle';
      overlayCtx.fillText(String(u.count), sx + 26, sy + 36);
    }

    // Project Floating Damage Numbers (`-85`)
    for (let i = b.floats.length - 1; i >= 0; i--) {
      const f = b.floats[i];
      f.age += dt;
      if (f.age >= f.maxAge) { b.floats.splice(i, 1); continue; }
      const p = f.age / f.maxAge;
      const v = hexToWorld3D(f.c, f.r);
      v.y += 1.9 + p * 1.4;
      v.project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * W;
      const sy = (-v.y * 0.5 + 0.5) * H;

      overlayCtx.save();
      overlayCtx.globalAlpha = 1 - p * p;
      overlayCtx.font = 'bold 26px Georgia, serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.lineWidth = 4; overlayCtx.strokeStyle = '#000';
      overlayCtx.strokeText(f.text, sx, sy);
      overlayCtx.fillStyle = f.color;
      overlayCtx.fillText(f.text, sx, sy);
      overlayCtx.restore();
    }
  }
}
