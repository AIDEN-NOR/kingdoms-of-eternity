// Painterly Dark-Fantasy Texture & Sprite Cache (HoMM3 / Disciples: Liberation aesthetic)
// Eliminates flat colored squares by pre-rendering textured offscreen canvases with
// lighting gradients, stone/wood grain, foliage clusters, ambient occlusion, and portraits.

import { UNITS } from '../../data/units.js';

export const TEX = {
  terrain: {},
  portraits: {},
  battleBg: null,
  heroArt: null,
  castleArt: null
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Deterministic hash for texture grain
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Generate rich painterly seamless terrain tile pattern (128x128)
function makeTerrainPattern(baseRGB, varRGB, speckleCol, style) {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  // Base warm radial/linear shading
  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`);
  g.addColorStop(1, `rgb(${varRGB[0]},${varRGB[1]},${varRGB[2]})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Soft painterly brush dabs
  for (let i = 0; i < 160; i++) {
    const x = hash2(i, 1) * s;
    const y = hash2(i, 2) * s;
    const r = 4 + hash2(i, 3) * 14;
    ctx.fillStyle = i % 2 === 0
      ? `rgba(${varRGB[0]},${varRGB[1]},${varRGB[2]},0.22)`
      : `rgba(${Math.min(255, baseRGB[0] + 20)},${Math.min(255, baseRGB[1] + 20)},${Math.min(255, baseRGB[2] + 15)},0.16)`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, hash2(i, 4) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine organic details (grass blades, pebbles, sand ripples, snow sparkles, water caustics)
  for (let i = 0; i < 95; i++) {
    const x = hash2(i + 300, 5) * s;
    const y = hash2(i + 300, 6) * s;
    ctx.fillStyle = speckleCol;
    if (style === 'grass') {
      ctx.fillRect(x, y, 1.5, 4);
    } else if (style === 'water') {
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'desert') {
      ctx.fillRect(x, y, 14, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + hash2(i, 7) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

// Painterly chiaroscuro character portrait for Battle Hex Initiative Bar & Unit Cards
function makeUnitPortrait(u) {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const pal = u.palette;

  // Moody dark-fantasy chiaroscuro backdrop
  const bg = ctx.createRadialGradient(s * 0.5, s * 0.35, 10, s * 0.5, s * 0.5, s * 0.75);
  bg.addColorStop(0, pal.main);
  bg.addColorStop(0.55, '#1b171b');
  bg.addColorStop(1, '#08070a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // Warm/colored rim glow
  const rim = ctx.createRadialGradient(s * 0.5, s * 0.45, 16, s * 0.5, s * 0.45, 58);
  rim.addColorStop(0, pal.trim + '66');
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, s, s);

  if (u.role === 'armor' || u.role === 'siege' || u.role === 'naval' || u.role === 'air') {
    // Detailed dramatic vehicle/war-machine silhouette
    ctx.save();
    ctx.translate(s / 2, s * 0.58);
    if (u.role === 'air') {
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(44, 8); ctx.lineTo(14, 12); ctx.lineTo(22, 26);
      ctx.lineTo(0, 18); ctx.lineTo(-22, 26); ctx.lineTo(-14, 12); ctx.lineTo(-44, 8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#8ef5ff';
      ctx.beginPath(); ctx.ellipse(0, -8, 6, 12, 0, 0, Math.PI * 2); ctx.fill();
    } else if (u.role === 'naval') {
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.moveTo(-42, 4); ctx.lineTo(44, 4); ctx.lineTo(32, 24); ctx.lineTo(-34, 24);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.trim;
      ctx.beginPath(); ctx.moveTo(-6, -34); ctx.quadraticCurveTo(22, -16, -6, 2); ctx.fill();
      ctx.strokeStyle = '#e8dcc2'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -36); ctx.lineTo(-6, 4); ctx.stroke();
    } else {
      // Tank / Siege Cannon
      ctx.fillStyle = '#1b1d22';
      ctx.beginPath(); ctx.roundRect(-42, 6, 84, 18, 8); ctx.fill();
      ctx.fillStyle = pal.main;
      ctx.beginPath(); ctx.roundRect(-36, -10, 72, 20, 6); ctx.fill();
      ctx.fillStyle = pal.trim;
      ctx.beginPath(); ctx.roundRect(-18, -24, 34, 16, 5); ctx.fill();
      ctx.strokeStyle = pal.weapon; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(14, -17); ctx.lineTo(48, -22); ctx.stroke();
    }
    ctx.restore();
  } else {
    // Detailed character portrait (shoulders, cloak, shaded face/visor, glowing rim)
    const sh = ctx.createLinearGradient(20, 82, 108, 128);
    sh.addColorStop(0, pal.main);
    sh.addColorStop(1, '#121015');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.moveTo(10, s);
    ctx.quadraticCurveTo(24, 82, 64, 78);
    ctx.quadraticCurveTo(104, 82, 118, s);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = pal.trim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(22, 120); ctx.quadraticCurveTo(64, 82, 106, 120); ctx.stroke();

    // Head
    ctx.fillStyle = u.epoch >= 7 ? '#a8b8c8' : '#dcb38d';
    ctx.beginPath(); ctx.ellipse(64, 52, 21, 26, 0, 0, Math.PI * 2); ctx.fill();
    const shade = ctx.createLinearGradient(42, 40, 86, 65);
    shade.addColorStop(0, 'rgba(255,245,220,0.16)');
    shade.addColorStop(0.55, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.ellipse(64, 52, 21, 26, 0, 0, Math.PI * 2); ctx.fill();

    // Helmet / Hood / Visor
    ctx.fillStyle = u.role === 'ranged' ? pal.main : pal.trim;
    ctx.beginPath();
    ctx.arc(64, 48, 24, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(86, 66); ctx.lineTo(75, 58); ctx.lineTo(75, 44);
    ctx.quadraticCurveTo(64, 34, 53, 44); ctx.lineTo(53, 58); ctx.lineTo(42, 66);
    ctx.closePath(); ctx.fill();

    // Eyes / Glowing cyber-visor
    ctx.fillStyle = u.epoch >= 7 ? '#59e3ff' : '#fff3d6';
    ctx.fillRect(54, 51, 6, 3);
    ctx.fillRect(68, 51, 6, 3);
  }

  // Vignette
  const vg = ctx.createRadialGradient(s / 2, s / 2, s * 0.34, s / 2, s / 2, s * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.68)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, s, s);
  return c.toDataURL('image/jpeg', 0.86);
}

export function initTextures() {
  TEX.terrain.grass = makeTerrainPattern([52, 82, 42], [38, 64, 32], 'rgba(130,175,92,0.28)', 'grass');
  TEX.terrain.grassAutumn = makeTerrainPattern([92, 84, 44], [68, 58, 30], 'rgba(215,145,65,0.28)', 'grass');
  TEX.terrain.grassWinter = makeTerrainPattern([126, 144, 152], [96, 114, 124], 'rgba(235,245,255,0.3)', 'snow');
  TEX.terrain.forest = makeTerrainPattern([32, 56, 30], [20, 38, 20], 'rgba(84,125,64,0.25)', 'grass');
  TEX.terrain.hills = makeTerrainPattern([94, 82, 56], [68, 58, 38], 'rgba(165,148,110,0.26)', 'rock');
  TEX.terrain.mountain = makeTerrainPattern([74, 72, 82], [48, 46, 54], 'rgba(195,202,214,0.25)', 'rock');
  TEX.terrain.desert = makeTerrainPattern([184, 152, 92], [148, 116, 64], 'rgba(235,205,135,0.28)', 'desert');
  TEX.terrain.swamp = makeTerrainPattern([48, 66, 52], [30, 44, 36], 'rgba(120,175,135,0.22)', 'rock');
  TEX.terrain.snow = makeTerrainPattern([196, 212, 222], [162, 180, 194], 'rgba(255,255,255,0.45)', 'snow');
  TEX.terrain.sea = makeTerrainPattern([22, 62, 98], [14, 42, 72], 'rgba(145,215,255,0.2)', 'water');
  TEX.terrain.river = makeTerrainPattern([32, 94, 134], [20, 68, 102], 'rgba(175,235,255,0.28)', 'water');
  TEX.terrain.road = makeTerrainPattern([118, 98, 72], [86, 70, 50], 'rgba(210,190,155,0.26)', 'rock');
  TEX.terrain.asphalt = makeTerrainPattern([58, 62, 70], [42, 46, 52], 'rgba(180,190,200,0.14)', 'rock');

  for (const u of UNITS) {
    TEX.portraits[u.id] = makeUnitPortrait(u);
  }

  const load = (src, key) => {
    const i = new Image();
    i.onload = () => { TEX[key] = i; };
    i.src = src;
  };
  load('./assets/art/battle_bg.jpg', 'battleBg');
  load('./assets/art/hero_sylvan.jpg', 'heroArt');
  load('./assets/art/castle_inferno.jpg', 'castleArt');
}
