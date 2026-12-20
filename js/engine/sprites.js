// Original Procedural 2.5D Isometric Sprites for Buildings (all 8 Epochs),
// Waving Flags, Smoke/Torches, Terrain Props, and Military Units (No flat boxes, no emojis!)

import { BUILDING_MAP } from '../../data/buildings.js';
import { UNIT_MAP } from '../../data/units.js';

// Draw an isometric 3D box (left wall, right wall, top roof)
export function drawIsoBox(ctx, x, y, w, d, h, colTop, colLeft, colRight) {
  // Left face
  ctx.fillStyle = colLeft;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x, y + d);
  ctx.lineTo(x, y + d - h);
  ctx.lineTo(x - w, y - h);
  ctx.closePath();
  ctx.fill();

  // Right face
  ctx.fillStyle = colRight;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x, y + d);
  ctx.lineTo(x, y + d - h);
  ctx.lineTo(x + w, y - h);
  ctx.closePath();
  ctx.fill();

  // Top face
  ctx.fillStyle = colTop;
  ctx.beginPath();
  ctx.moveTo(x, y - d - h);
  ctx.lineTo(x + w, y - h);
  ctx.lineTo(x, y + d - h);
  ctx.lineTo(x - w, y - h);
  ctx.closePath();
  ctx.fill();
}

// Draw a pitched roof over an iso box
function drawIsoRoof(ctx, x, y, w, d, baseH, peakH, colLeft, colRight) {
  ctx.fillStyle = colLeft;
  ctx.beginPath();
  ctx.moveTo(x - w - 2, y - baseH);
  ctx.lineTo(x, y + d - baseH + 2);
  ctx.lineTo(x, y - baseH - peakH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colRight;
  ctx.beginPath();
  ctx.moveTo(x + w + 2, y - baseH);
  ctx.lineTo(x, y + d - baseH + 2);
  ctx.lineTo(x, y - baseH - peakH);
  ctx.closePath();
  ctx.fill();
}

export function drawWavingFlag(ctx, x, y, color, t, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#d4c4a8';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18 * scale);
  ctx.stroke();

  const w1 = Math.sin(t * 5 + x * 0.1) * 2.2 * scale;
  const w2 = Math.cos(t * 5 + y * 0.1) * 2.5 * scale;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -18 * scale);
  ctx.quadraticCurveTo(7 * scale, -18 * scale + w1, 13 * scale, -14 * scale + w2);
  ctx.lineTo(13 * scale, -9 * scale + w2);
  ctx.quadraticCurveTo(6 * scale, -11 * scale + w1, 0, -10 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSmokePlume(ctx, x, y, t, scale = 1, color = 'rgba(210,210,220,0.36)') {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const p = ((t * 0.45 + i * 0.25) % 1);
    const sx = x + Math.sin(t * 1.8 + i * 2) * 5 * p * scale + p * 8 * scale;
    const sy = y - p * 26 * scale;
    const r = (3 + p * 7) * scale;
    ctx.globalAlpha = (1 - p) * 0.55;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Detailed 2.5D Isometric Building Renderer (adapts visually to both building type and current Epoch!)
export function drawCityBuilding(ctx, bObj, x, y, scale, epoch, t, nationColor = '#e5be4f') {
  const def = BUILDING_MAP[bObj.type];
  if (!def) return;
  const sp = def.sprite || 'hut';
  const s = scale;

  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(3 * s, 4 * s, 21 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Under construction scaffolding animation!
  if (bObj.buildLeft > 0) {
    drawIsoBox(ctx, 0, 2 * s, 15 * s, 8 * s, 8 * s, '#8c7352', '#6b5338', '#4f3c27');
    ctx.strokeStyle = '#d9b578';
    ctx.lineWidth = 1.4 * s;
    for (let i = -12; i <= 12; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i * s, 2 * s);
      ctx.lineTo(i * s, -18 * s);
      ctx.stroke();
    }
    // Crane / pulley bobbing
    const bob = Math.sin(t * 4) * 3 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -16 * s);
    ctx.lineTo(14 * s, -16 * s);
    ctx.moveTo(4 * s, -16 * s);
    ctx.lineTo(4 * s, -8 * s + bob);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Architectural style evolves subtly with Era for older buildings!
  const modernUpgrade = epoch >= 6 && def.epoch <= 2;

  if (sp === 'farm' || sp === 'hydroponics') {
    // Golden wheat rows or futuristic glowing greenhouse
    if (sp === 'hydroponics') {
      drawIsoBox(ctx, 0, 4 * s, 18 * s, 10 * s, 10 * s, 'rgba(90,240,185,0.65)', '#285e54', '#1b423b');
      ctx.strokeStyle = '#7effd4';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-10 * s, -10 * s, 20 * s, 8 * s);
    } else {
      ctx.fillStyle = '#5e4626';
      ctx.beginPath();
      ctx.moveTo(0, -10 * s); ctx.lineTo(20 * s, 0); ctx.lineTo(0, 10 * s); ctx.lineTo(-20 * s, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d9b44a';
      ctx.lineWidth = 2.2 * s;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-12 * s + i * 3 * s, -2 * s + i * 2 * s);
        ctx.lineTo(4 * s + i * 3 * s, -9 * s + i * 2 * s);
        ctx.stroke();
      }
      // Small barn
      drawIsoBox(ctx, -8 * s, -2 * s, 7 * s, 4 * s, 7 * s, '#9c6c3b', '#7a522a', '#5c3c1e');
      drawIsoRoof(ctx, -8 * s, -2 * s, 7 * s, 4 * s, 7 * s, 6 * s, '#b88c3e', '#8c682b');
    }
  } else if (sp === 'windmill') {
    drawIsoBox(ctx, 0, 2 * s, 9 * s, 5 * s, 22 * s, '#cfc6b4', '#a89f8e', '#7d7567');
    drawIsoRoof(ctx, 0, 2 * s, 9 * s, 5 * s, 22 * s, 9 * s, '#7a3b2c', '#57281d');
    // Rotating sails!
    ctx.save();
    ctx.translate(4 * s, -16 * s);
    ctx.rotate(t * 1.4);
    ctx.strokeStyle = '#efe2c6';
    ctx.lineWidth = 2.2 * s;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14 * s, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(245,235,210,0.75)';
      ctx.fillRect(4 * s, 0, 9 * s, 3.5 * s);
    }
    ctx.restore();
  } else if (sp === 'factory' || sp === 'factory_mod' || sp === 'powerplant') {
    const wallL = sp === 'factory_mod' ? '#6e7680' : '#8a4636';
    const wallR = sp === 'factory_mod' ? '#4c5259' : '#5e2e23';
    drawIsoBox(ctx, -2 * s, 4 * s, 16 * s, 9 * s, 14 * s, '#45484f', wallL, wallR);
    // Tall smokestacks
    drawIsoBox(ctx, 10 * s, -4 * s, 3.5 * s, 2 * s, 26 * s, '#2e3036', '#6b362b', '#47231c');
    drawIsoBox(ctx, 3 * s, -7 * s, 3.5 * s, 2 * s, 22 * s, '#2e3036', '#6b362b', '#47231c');
    drawSmokePlume(ctx, 10 * s, -30 * s, t, s);
    drawSmokePlume(ctx, 3 * s, -29 * s, t + 0.5, s * 0.85);
    // Warm factory windows
    ctx.fillStyle = '#ffcf66';
    ctx.fillRect(-10 * s, -6 * s, 4 * s, 4 * s);
    ctx.fillRect(-3 * s, -3 * s, 4 * s, 4 * s);
  } else if (sp === 'skyscraper' || sp === 'arcology' || sp === 'fab' || sp === 'datacenter' || sp === 'nano') {
    const tall = sp === 'skyscraper' ? 42 : sp === 'arcology' ? 48 : 22;
    const cTop = sp === 'arcology' || sp === 'datacenter' ? '#4ff2c4' : '#8fb3d4';
    const cL = sp === 'datacenter' ? '#1e354d' : '#3a5875';
    const cR = sp === 'datacenter' ? '#142436' : '#25394d';
    drawIsoBox(ctx, 0, 4 * s, 14 * s, 8 * s, tall * s, cTop, cL, cR);
    // Illuminated cyber/glass windows
    ctx.fillStyle = sp === 'arcology' ? '#7effdb' : sp === 'datacenter' ? '#c07dff' : '#b8e8ff';
    for (let wy = 6; wy < tall - 4; wy += 7) {
      ctx.fillRect(-10 * s, (2 - wy) * s, 7 * s, 2.2 * s);
      ctx.fillRect(3 * s, (2 - wy) * s, 7 * s, 2.2 * s);
    }
    if (sp === 'arcology') {
      // Glowing crown ring
      ctx.strokeStyle = '#59e3ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, (4 - tall) * s, 11 * s, 5 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (sp === 'nuclear' || sp === 'fusion') {
    // Cooling tower or glowing plasma dome
    if (sp === 'fusion') {
      drawIsoBox(ctx, 0, 4 * s, 16 * s, 9 * s, 8 * s, '#364559', '#253040', '#19212c');
      const pulse = 0.75 + Math.sin(t * 4) * 0.25;
      const g = ctx.createRadialGradient(0, -10 * s, 2, 0, -10 * s, 16 * s);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, `rgba(90, 235, 255, ${pulse})`);
      g.addColorStop(1, 'rgba(140, 80, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -10 * s, 15 * s, Math.PI, 0); ctx.fill();
    } else {
      ctx.fillStyle = '#8b949e';
      ctx.beginPath();
      ctx.moveTo(-12 * s, 4 * s);
      ctx.quadraticCurveTo(-7 * s, -12 * s, -9 * s, -26 * s);
      ctx.lineTo(9 * s, -26 * s);
      ctx.quadraticCurveTo(7 * s, -12 * s, 12 * s, 4 * s);
      ctx.closePath(); ctx.fill();
      drawSmokePlume(ctx, 0, -28 * s, t, s * 1.1, 'rgba(240,248,255,0.45)');
    }
  } else if (sp === 'barracks' || sp === 'castle_wall' || sp === 'tower' || sp === 'wonder_citadel') {
    const h = sp === 'wonder_citadel' ? 30 : sp === 'tower' ? 22 : 16;
    drawIsoBox(ctx, 0, 4 * s, 15 * s, 8 * s, h * s, '#96928c', '#75716b', '#524e4a');
    // Corner turrets
    drawIsoBox(ctx, -11 * s, 0, 4 * s, 3 * s, (h + 7) * s, '#a6a29c', '#827e78', '#5c5853');
    drawIsoBox(ctx, 11 * s, 0, 4 * s, 3 * s, (h + 7) * s, '#a6a29c', '#827e78', '#5c5853');
    drawWavingFlag(ctx, 0, (4 - h - 4) * s, nationColor, t, s * 0.9);
  } else if (sp === 'wonder_ai' || sp === 'spaceport') {
    drawIsoBox(ctx, 0, 4 * s, 18 * s, 10 * s, 12 * s, '#2e3548', '#1f2533', '#151924');
    // Launch rocket or Singularity Spire
    ctx.fillStyle = sp === 'spaceport' ? '#e8edf2' : '#c07dff';
    ctx.beginPath();
    ctx.moveTo(0, -44 * s);
    ctx.lineTo(-7 * s, -12 * s);
    ctx.lineTo(7 * s, -12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#59e3ff';
    ctx.shadowColor = '#59e3ff';
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, -28 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // Classic HoMM3-style medieval/renaissance timber & stone buildings (huts, houses, university, tavern, market, library)
    const isStone = modernUpgrade || def.epoch >= 2 || sp === 'university' || sp === 'bank' || sp === 'clinic' || sp === 'observatory';
    const h = sp === 'university' || sp === 'bank' || sp === 'theater' ? 18 : 12;
    const w = sp === 'market' ? 16 : 13;
    drawIsoBox(
      ctx, 0, 4 * s, w * s, 7 * s, h * s,
      isStone ? '#b8b0a2' : '#a88459',
      isStone ? '#8f877a' : '#85623d',
      isStone ? '#665f55' : '#5e4328'
    );
    const roofL = sp === 'tavern' || sp === 'theater' ? '#9e382e'
      : sp === 'university' || sp === 'observatory' ? '#2c4c7a'
      : isStone ? '#7a3d2b' : '#b88d42';
    const roofR = sp === 'university' ? '#1c3354' : '#59291d';
    drawIsoRoof(ctx, 0, 4 * s, w * s, 7 * s, h * s, 10 * s, roofL, roofR);

    // Warm glowing torch / window light
    const flick = 0.75 + Math.sin(t * 8 + x) * 0.25;
    ctx.fillStyle = `rgba(255, 206, 95, ${flick})`;
    ctx.fillRect(-6 * s, -3 * s, 3.5 * s, 4.5 * s);
    ctx.fillRect(3 * s, -3 * s, 3.5 * s, 4.5 * s);
  }

  // Upgrade level stars
  if ((bObj.level || 1) > 1) {
    ctx.fillStyle = '#ffe27a';
    ctx.font = `bold ${Math.round(10 * s)}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('★'.repeat(bObj.level - 1), 0, -28 * s);
  }

  ctx.restore();
}

// ============================================================
// 2.5D TACTICAL UNIT FIGURINE RENDERER (All 8 Epochs: Infantry, Cavalry, Siege, Tanks, Planes, Mechs!)
// ============================================================
export function drawTacticalUnit(ctx, stack, x, y, scale, t, isActive, isTargetable) {
  const def = UNIT_MAP[stack.unitId];
  if (!def) return;
  const pal = def.palette;
  const dir = stack.side === 'player' ? 1 : -1;
  const bob = Math.sin(t * 3.5 + stack.uid) * (def.domain === 'air' ? 5 : 2) * scale;

  ctx.save();
  ctx.translate(x, y);

  // Ground rings (Cyan active, Green ally, Red enemy)
  const r = 22 * scale;
  ctx.save();
  ctx.scale(1, 0.56);
  if (isActive) {
    ctx.beginPath(); ctx.arc(0, 0, r + 5 * scale, 0, Math.PI * 2);
    ctx.strokeStyle = '#59e3ff'; ctx.lineWidth = 3.8 * scale;
    ctx.shadowColor = '#59e3ff'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = stack.side === 'player' ? '#5ae07c' : (isTargetable ? '#ff5947' : '#d9483b');
  ctx.lineWidth = 2.6 * scale;
  ctx.stroke();

  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath(); ctx.ellipse(0, 2 * scale, 17 * scale, 12 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Figurine geometry based on unit role!
  ctx.save();
  ctx.translate(0, (def.domain === 'air' ? -24 : -4) * scale + bob);
  ctx.scale(dir * scale, scale);

  if (def.role === 'armor' || def.role === 'siege') {
    // Tank / Artillery / Trebuchet hull
    ctx.fillStyle = '#1f2226';
    ctx.beginPath(); ctx.roundRect(-20, -10, 40, 11, 4); ctx.fill();
    ctx.fillStyle = pal.main;
    ctx.beginPath(); ctx.roundRect(-18, -22, 36, 14, 4); ctx.fill();
    // Turret & Cannon barrel
    ctx.fillStyle = pal.trim;
    ctx.beginPath(); ctx.roundRect(-8, -32, 18, 11, 3); ctx.fill();
    ctx.strokeStyle = pal.weapon;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(8, -27); ctx.lineTo(28, -30); ctx.stroke();
  } else if (def.role === 'air') {
    // Aircraft / Helicopter / Drone / Valkyrie
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(24, -10);
    ctx.lineTo(-16, -24);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-16, 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.trim;
    ctx.beginPath(); ctx.ellipse(4, -10, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Glowing thruster
    ctx.fillStyle = '#59e3ff';
    ctx.beginPath(); ctx.arc(-13, -10, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (def.role === 'naval') {
    // Warship hull & sail/turrets
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(-22, -8); ctx.lineTo(24, -8); ctx.lineTo(16, 4); ctx.lineTo(-18, 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-4, -30, 8, 22);
  } else if (def.role === 'cav') {
    // Horse + Mounted Knight
    ctx.fillStyle = '#593b24';
    ctx.beginPath(); ctx.roundRect(-16, -22, 28, 13, 5); ctx.fill();
    ctx.fillRect(-13, -10, 4, 11); ctx.fillRect(6, -10, 4, 11);
    ctx.beginPath(); ctx.arc(14, -26, 6, 0, Math.PI * 2); ctx.fill();
    // Rider
    ctx.fillStyle = pal.main;
    ctx.fillRect(-6, -38, 12, 18);
    ctx.fillStyle = pal.trim;
    ctx.beginPath(); ctx.arc(0, -43, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.weapon; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(4, -32); ctx.lineTo(24, -46); ctx.stroke();
  } else {
    // Infantry / Ranged / Heavy / Mech
    const w = def.role === 'heavy' ? 20 : 14;
    const h = def.role === 'heavy' ? 28 : 22;
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(-6, -13, 5, 13);
    ctx.fillRect(2, -13, 5, 13);
    ctx.fillStyle = pal.main;
    ctx.beginPath(); ctx.roundRect(-w / 2, -13 - h, w, h, 4); ctx.fill();
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-w / 2, -24, w, 3.5);
    // Head/helmet
    ctx.fillStyle = def.epoch >= 7 ? pal.trim : '#deb896';
    ctx.beginPath(); ctx.arc(0, -20 - h, 6.5, 0, Math.PI * 2); ctx.fill();
    // Weapon
    ctx.strokeStyle = pal.weapon;
    ctx.lineWidth = def.role === 'ranged' ? 2.4 : 3;
    if (def.role === 'ranged') {
      ctx.beginPath(); ctx.moveTo(4, -26); ctx.lineTo(22, -29); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(6, -22); ctx.lineTo(20, -44); ctx.stroke();
    }
  }

  if (stack.hitFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, stack.hitFlash)})`;
    ctx.beginPath(); ctx.arc(0, -24, 22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Stack count badge + HP bar
  ctx.fillStyle = stack.side === 'player' ? '#152e22' : '#3a1414';
  ctx.strokeStyle = stack.side === 'player' ? '#6be08e' : '#e05a4f';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(10 * scale, -4 * scale, 24, 16, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5dc';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(stack.count), 10 * scale + 12, -4 * scale + 8);

  const hpPct = Math.max(0, Math.min(1, stack.hp / stack.maxHp));
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(-16 * scale, -58 * scale, 32 * scale, 4.5);
  ctx.fillStyle = stack.side === 'player' ? '#5ae07c' : '#e84c3d';
  ctx.fillRect(-16 * scale, -58 * scale, 32 * scale * hpPct, 4.5);

  ctx.restore();
}
