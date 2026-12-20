// Procedural PBR Material Library, 3D Articulated Units & Dark-Fantasy Diorama Props (Three.js)

import * as THREE from '../../assets/vendor/three.module.js';

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Generate paired Albedo + Bump CanvasTextures for rich PBR roughness/relief
export function makePBRTexturePair(baseRGB, accentRGB, style = 'earth', repeat = 4) {
  const size = 256;
  const cAlb = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cAlb.width = cBmp.width = size;
  cAlb.height = cBmp.height = size;
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBmp.getContext('2d');

  ctxA.fillStyle = `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`;
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Layered painterly noise patches
  for (let i = 0; i < 420; i++) {
    const x = hash(i, 1) * size;
    const y = hash(i, 2) * size;
    const r = 4 + hash(i, 3) * 18;
    const isDark = i % 2 === 0;
    ctxA.fillStyle = isDark
      ? `rgba(${accentRGB[0]},${accentRGB[1]},${accentRGB[2]},0.26)`
      : `rgba(${Math.min(255, baseRGB[0] + 22)},${Math.min(255, baseRGB[1] + 22)},${Math.min(255, baseRGB[2] + 16)},0.18)`;
    ctxA.beginPath();
    ctxA.ellipse(x, y, r, r * 0.7, hash(i, 4) * 3.14, 0, Math.PI * 2);
    ctxA.fill();

    const bv = isDark ? 95 : 165;
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.32)`;
    ctxB.beginPath();
    ctxB.arc(x, y, r * 0.8, 0, Math.PI * 2);
    ctxB.fill();
  }

  // Cobblestone / Masonry / Wood grain lines
  if (style === 'stone') {
    ctxA.strokeStyle = 'rgba(18,16,14,0.45)';
    ctxB.strokeStyle = '#303030';
    ctxA.lineWidth = ctxB.lineWidth = 3;
    for (let y = 0; y < size; y += 32) {
      ctxA.beginPath(); ctxA.moveTo(0, y); ctxA.lineTo(size, y); ctxA.stroke();
      ctxB.beginPath(); ctxB.moveTo(0, y); ctxB.lineTo(size, y); ctxB.stroke();
      const off = (y / 32) % 2 === 0 ? 0 : 24;
      for (let x = off; x < size; x += 48) {
        ctxA.beginPath(); ctxA.moveTo(x, y); ctxA.lineTo(x, y + 32); ctxA.stroke();
        ctxB.beginPath(); ctxB.moveTo(x, y); ctxB.lineTo(x, y + 32); ctxB.stroke();
      }
    }
  } else if (style === 'earth') {
    // Mossy tufts & fallen autumn leaves
    for (let i = 0; i < 120; i++) {
      const x = hash(i + 700, 1) * size;
      const y = hash(i + 700, 2) * size;
      ctxA.fillStyle = i % 6 === 0 ? 'rgba(168,94,38,0.42)' : 'rgba(54,82,42,0.38)';
      ctxA.beginPath(); ctxA.arc(x, y, 2 + hash(i, 5) * 4, 0, Math.PI * 2); ctxA.fill();
    }
  }

  const map = new THREE.CanvasTexture(cAlb);
  const bumpMap = new THREE.CanvasTexture(cBmp);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  bumpMap.repeat.set(repeat, repeat);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

let cachedMats = null;
export function getSharedPBRMaterials() {
  if (cachedMats) return cachedMats;
  const earth = makePBRTexturePair([62, 66, 44], [38, 42, 28], 'earth', 7);
  const stone = makePBRTexturePair([92, 88, 80], [54, 50, 46], 'stone', 2);
  const cliff = makePBRTexturePair([72, 68, 60], [42, 38, 34], 'stone', 3);
  const wood  = makePBRTexturePair([108, 72, 42], [68, 44, 24], 'earth', 2);
  const clay  = makePBRTexturePair([142, 106, 72], [96, 68, 44], 'earth', 1);

  cachedMats = {
    ground: new THREE.MeshStandardMaterial({ map: earth.map, bumpMap: earth.bumpMap, bumpScale: 0.14, roughness: 0.92, metalness: 0.04 }),
    stone:  new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.18, roughness: 0.86, metalness: 0.08 }),
    cliff:  new THREE.MeshStandardMaterial({ map: cliff.map, bumpMap: cliff.bumpMap, bumpScale: 0.24, roughness: 0.94, metalness: 0.05 }),
    wood:   new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.12, roughness: 0.85, metalness: 0.05 }),
    clay:   new THREE.MeshStandardMaterial({ map: clay.map, bumpMap: clay.bumpMap, bumpScale: 0.08, roughness: 0.72, metalness: 0.05 }),
    water:  new THREE.MeshStandardMaterial({ color: 0x1a3d52, roughness: 0.15, metalness: 0.55, transparent: true, opacity: 0.86 }),
    gold:   new THREE.MeshStandardMaterial({ color: 0xd9b048, roughness: 0.32, metalness: 0.82 }),
    steel:  new THREE.MeshStandardMaterial({ color: 0x9aa6b5, roughness: 0.35, metalness: 0.78 }),
    autumnLeaf: new THREE.MeshStandardMaterial({ color: 0xc97422, roughness: 0.88, metalness: 0.02 }),
    pineLeaf:   new THREE.MeshStandardMaterial({ color: 0x2a4d29, roughness: 0.9, metalness: 0.02 })
  };
  return cachedMats;
}

// Build 3D Diorama Props (Rocks, Ruined Gothic Arches, Barrels & Amphorae, Autumn Trees, Flickering Torches)
export function createDioramaProp(kind) {
  const m = getSharedPBRMaterials();
  const g = new THREE.Group();

  if (kind === 'rock') {
    const geo = new THREE.DodecahedronGeometry(0.62, 1);
    const mesh = new THREE.Mesh(geo, m.cliff);
    mesh.scale.set(1.2, 0.75, 1.0);
    mesh.position.y = 0.32;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), m.stone);
    sub.position.set(0.45, 0.18, 0.28);
    sub.castShadow = sub.receiveShadow = true;
    g.add(sub);
  } else if (kind === 'ruins') {
    // Weathered Gothic broken pillars & rubble
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.42), m.stone);
    p1.position.set(-0.35, 0.82, 0);
    p1.castShadow = p1.receiveShadow = true;
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.42), m.stone);
    p2.position.set(0.38, 0.52, 0.15);
    p2.castShadow = p2.receiveShadow = true;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.55), m.cliff);
    slab.position.set(0, 0.12, 0.25);
    slab.rotation.z = 0.12;
    slab.castShadow = slab.receiveShadow = true;
    g.add(p1, p2, slab);
  } else if (kind === 'barrels') {
    // Wooden barrels + clay amphorae (exact nod to right side of Disciples: Liberation screenshot!)
    for (const [bx, bz, s] of [[-0.28, -0.1, 1], [0.24, 0.18, 0.92]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.22 * s, 0.62 * s, 10), m.wood);
      b.position.set(bx, 0.31 * s, bz);
      b.castShadow = b.receiveShadow = true;
      g.add(b);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.245 * s, 0.02, 6, 12), m.steel);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(bx, 0.42 * s, bz);
      g.add(hoop);
    }
    const jar = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), m.clay);
    jar.scale.set(0.85, 1.25, 0.85);
    jar.position.set(0.22, 0.26, -0.25);
    jar.castShadow = jar.receiveShadow = true;
    g.add(jar);
  } else if (kind === 'tree_autumn' || kind === 'tree_pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.5, 7), m.wood);
    trunk.position.y = 0.75;
    trunk.castShadow = trunk.receiveShadow = true;
    g.add(trunk);
    const leafMat = kind === 'tree_autumn' ? m.autumnLeaf : m.pineLeaf;
    for (const [lx, ly, lz, r] of [[0, 1.85, 0, 0.85], [-0.45, 1.5, 0.25, 0.6], [0.48, 1.55, -0.2, 0.62], [0.1, 2.25, 0.15, 0.52]]) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
      crown.position.set(lx, ly, lz);
      crown.castShadow = crown.receiveShadow = true;
      g.add(crown);
    }
  } else if (kind === 'torch') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.45, 6), m.wood);
    post.position.y = 0.72;
    post.castShadow = true;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.34, 6),
      new THREE.MeshBasicMaterial({ color: 0xffb84d })
    );
    flame.position.y = 1.55;
    flame.name = 'flame';
    const light = new THREE.PointLight(0xff8c33, 4.5, 9.5, 1.7);
    light.position.y = 1.75;
    light.name = 'torchLight';
    g.add(post, flame, light);
  }
  return g;
}

// Build Articulated 3D PBR Unit Figurine (casts real shadows, metallic armor, ground rings!)
export function createUnit3DMesh(unitDef, side) {
  const m = getSharedPBRMaterials();
  const group = new THREE.Group();

  const mainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(unitDef.palette.main),
    roughness: unitDef.epoch >= 5 ? 0.38 : 0.65,
    metalness: unitDef.role === 'heavy' || unitDef.role === 'armor' ? 0.72 : 0.25
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(unitDef.palette.trim),
    roughness: 0.32,
    metalness: 0.78
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: unitDef.epoch >= 7 ? 0x9eb0c2 : 0xdcb48e, roughness: 0.7 });

  // 1. Glowing Ground Faction Ring (Green ally / Red enemy) + Hidden Cyan Active Ring
  const ringCol = side === 'player' ? 0x4de07c : 0xe0483d;
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.68, 28),
    new THREE.MeshBasicMaterial({ color: ringCol, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.04;
  group.add(baseRing);

  const activeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.70, 0.86, 32),
    new THREE.MeshBasicMaterial({ color: 0x59f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.05;
  activeRing.visible = false;
  activeRing.name = 'activeRing';
  group.add(activeRing);

  // 2. Articulated Body Group (for breathing/bobbing & attack lunge!)
  const body = new THREE.Group();
  body.name = 'body';
  group.add(body);

  if (unitDef.role === 'armor' || unitDef.role === 'siege') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.68), mainMat);
    hull.position.y = 0.28; hull.castShadow = hull.receiveShadow = true;
    const turret = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.44), trimMat);
    turret.position.set(0, 0.58, 0); turret.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 8), m.steel);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.52, 0.58, 0); barrel.castShadow = true;
    body.add(hull, turret, barrel);
  } else if (unitDef.role === 'air') {
    const fuse = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 8), mainMat);
    fuse.rotation.z = -Math.PI / 2; fuse.position.y = 1.25; fuse.castShadow = true;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 1.35), trimMat);
    wings.position.y = 1.25; wings.castShadow = true;
    body.add(fuse, wings);
  } else {
    // Articulated Armored Warrior / Archer / Mage / Mech
    const scaleH = unitDef.role === 'heavy' ? 1.18 : 1.0;
    // Legs
    for (const lz of [-0.13, 0.13]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.55 * scaleH, 7), m.steel);
      leg.position.set(0, 0.27 * scaleH, lz); leg.castShadow = true;
      body.add(leg);
    }
    // Armored Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.62 * scaleH, 8), mainMat);
    torso.position.y = 0.82 * scaleH; torso.castShadow = torso.receiveShadow = true;
    body.add(torso);
    // Pauldrons
    for (const pz of [-0.26, 0.26]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), trimMat);
      p.position.set(0, 1.04 * scaleH, pz); p.castShadow = true;
      body.add(p);
    }
    // Cloak
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85 * scaleH, 0.42), mainMat);
    cloak.position.set(-0.22, 0.62 * scaleH, 0); cloak.rotation.z = 0.18; cloak.castShadow = true;
    body.add(cloak);
    // Head + Helmet
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat);
    head.position.y = 1.28 * scaleH; head.castShadow = true;
    body.add(head);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), trimMat);
    helm.position.y = 1.31 * scaleH; helm.castShadow = true;
    body.add(helm);
    // Weapon (Sword / Spear / Staff / Rifle)
    const weap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15 * scaleH, 6), m.steel);
    weap.position.set(0.32, 0.92 * scaleH, 0.24);
    weap.rotation.z = -0.35;
    weap.castShadow = true;
    body.add(weap);
    // Shield
    if (unitDef.role === 'melee' || unitDef.role === 'heavy') {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.36), trimMat);
      sh.position.set(0.22, 0.82 * scaleH, -0.26); sh.castShadow = true;
      body.add(sh);
    }
  }

  // Face right for player, left for enemy
  body.rotation.y = side === 'player' ? 0 : Math.PI;
  return group;
}
