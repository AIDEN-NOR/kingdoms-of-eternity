// Painterly 2.5D Isometric City Valley Builder Renderer
// Uses rich seamless meadow/water/cobblestone textures (NO flat checkerboard squares!),
// organic surrounding forest & cliffs, glowing lanterns, and era-evolving architecture!

import { BUILDING_MAP } from '../../data/buildings.js';
import { drawCityBuilding } from './sprites.js';
import { TEX } from './textures.js';

export function cityTileToScreen(gx, gy, W, H, gridW, gridH) {
  const isCompact = W <= 960;
  const usableH = isCompact ? H * 0.46 : H * 0.72;
  const tw = Math.min(W / (gridW * 1.15), usableH / (gridH * 0.68), 68);
  const th = tw * 0.52;
  const originX = W * 0.5;
  const originY = (isCompact ? H * 0.34 : H * 0.5) - ((gridW + gridH) * th) * 0.23 + 24;
  const sx = (gx - gy) * (tw / 2) + originX;
  const sy = (gx + gy) * (th / 2) + originY;
  return { sx, sy, tw, th };
}

export function screenToCityTile(px, py, W, H, gridW, gridH) {
  const isCompact = W <= 960;
  const usableH = isCompact ? H * 0.46 : H * 0.72;
  const tw = Math.min(W / (gridW * 1.15), usableH / (gridH * 0.68), 68);
  const th = tw * 0.52;
  const originX = W * 0.5;
  const originY = (isCompact ? H * 0.34 : H * 0.5) - ((gridW + gridH) * th) * 0.23 + 24;
  const dx = px - originX;
  const dy = py - originY;
  const gx = Math.floor((dx / (tw / 2) + dy / (th / 2)) / 2);
  const gy = Math.floor((dy / (th / 2) - dx / (tw / 2)) / 2);
  if (gx < 0 || gy < 0 || gx >= gridW || gy >= gridH) return null;
  return { x: gx, y: gy };
}

const patCache = new WeakMap();
function getCityPats(ctx) {
  let m = patCache.get(ctx);
  if (m) return m;
  m = {};
  for (const k of ['grass', 'river', 'road', 'asphalt']) {
    if (TEX.terrain[k]) m[k] = ctx.createPattern(TEX.terrain[k], 'repeat');
  }
  patCache.set(ctx, m);
  return m;
}

export function renderCityBuilder(ctx, city, nation, hoverTile, tool, selectedBuildingId, t) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const { gridW, gridH, grid, buildings } = city;
  const ep = nation.epoch;
  const pats = getCityPats(ctx);

  // Atmospheric painted backdrop (subtle dark-fantasy valley + castle sky!)
  ctx.fillStyle = ep >= 7 ? '#091122' : '#0f1612';
  ctx.fillRect(0, 0, W, H);
  if (TEX.battleBg) {
    const img = TEX.battleBg;
    const sc = Math.max(W / img.width, H / img.height);
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc);
    ctx.restore();
  }

  // Draw organic textured valley ground (seamless grass, sparkling river, cobblestone/asphalt roads)
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      const { sx, sy, tw, th } = cityTileToScreen(x, y, W, H, gridW, gridH);
      const tile = grid[y][x];

      ctx.beginPath();
      ctx.moveTo(sx, sy - th / 2 - 0.5);
      ctx.lineTo(sx + tw / 2 + 0.5, sy);
      ctx.lineTo(sx, sy + th / 2 + 0.5);
      ctx.lineTo(sx - tw / 2 - 0.5, sy);
      ctx.closePath();

      if (tile === 'water') {
        ctx.fillStyle = pats.river || '#235e82';
        ctx.fill();
        const sh = Math.sin(t * 2.8 + x + y) * 3;
        ctx.strokeStyle = 'rgba(185, 238, 255, 0.3)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx - 8 + sh, sy); ctx.lineTo(sx + 8 + sh, sy); ctx.stroke();
      } else if (tile === 'road') {
        ctx.fillStyle = (ep >= 5 ? pats.asphalt : pats.road) || '#6e5c45';
        ctx.fill();
        if (ep >= 5) {
          ctx.fillStyle = 'rgba(255, 224, 120, 0.35)';
          ctx.fillRect(sx - 2, sy - 1, 4, 2);
        }
      } else {
        ctx.fillStyle = pats.grass || '#355430';
        ctx.fill();
      }

      // Only show subtle grid lines when placing a building or road!
      if (tool.mode === 'build' || tool.mode === 'road' || tool.mode === 'move') {
        ctx.strokeStyle = 'rgba(255, 240, 200, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  // Hover & Placement preview with Adjacency Bonus indicator
  if (hoverTile) {
    const { sx, sy, tw, th } = cityTileToScreen(hoverTile.x, hoverTile.y, W, H, gridW, gridH);
    const occupied = buildings.some(b => b.x === hoverTile.x && b.y === hoverTile.y);
    const tile = grid[hoverTile.y][hoverTile.x];
    const canPlace = tool.mode === 'road' || tool.mode === 'build' ? (tile === 'grass' && !occupied) : true;

    ctx.beginPath();
    ctx.moveTo(sx, sy - th / 2); ctx.lineTo(sx + tw / 2, sy);
    ctx.lineTo(sx, sy + th / 2); ctx.lineTo(sx - tw / 2, sy);
    ctx.closePath();
    ctx.fillStyle = canPlace ? 'rgba(90, 235, 160, 0.28)' : 'rgba(235, 75, 65, 0.35)';
    ctx.fill();
    ctx.strokeStyle = canPlace ? '#7effb0' : '#ff5947';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    if (tool.mode === 'build' && tool.buildingId && canPlace) {
      const def = BUILDING_MAP[tool.buildingId];
      let bonusText = '';
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nt = grid[hoverTile.y + dy]?.[hoverTile.x + dx];
        if (def?.adjWaterBonus && nt === 'water') bonusText = '+50% бонус у воды!';
        if (def?.adjRoadBonus && nt === 'road') bonusText = '+25% бонус у дороги!';
      }
      if (bonusText) {
        ctx.fillStyle = '#ffe87a';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(bonusText, sx, sy - 24);
      }
    }
  }

  // Living traffic along roads
  const roadTiles = [];
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      if (grid[y][x] === 'road') roadTiles.push({ x, y });
    }
  }
  if (roadTiles.length > 2) {
    const count = Math.min(12, Math.max(4, Math.floor(city.pop / 12)));
    for (let i = 0; i < count; i++) {
      const idxF = (t * (0.7 + (i % 3) * 0.25) + i * 2.7) % roadTiles.length;
      const r0 = roadTiles[Math.floor(idxF)];
      const r1 = roadTiles[(Math.floor(idxF) + 1) % roadTiles.length];
      const frac = idxF - Math.floor(idxF);
      const { sx, sy } = cityTileToScreen(r0.x + (r1.x - r0.x) * frac, r0.y + (r1.y - r0.y) * frac, W, H, gridW, gridH);

      if (ep >= 7) {
        ctx.fillStyle = '#59e3ff';
        ctx.beginPath(); ctx.ellipse(sx, sy - 3, 5.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      } else if (ep >= 5) {
        ctx.fillStyle = i % 2 === 0 ? '#c9453b' : '#4a7ba6';
        ctx.fillRect(sx - 5, sy - 4, 10, 5);
      } else {
        ctx.fillStyle = i % 3 === 0 ? '#8c5e35' : '#f0e2c2';
        ctx.beginPath(); ctx.arc(sx, sy - 3, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Draw Buildings sorted by depth
  const sorted = [...buildings].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const b of sorted) {
    const { sx, sy, tw } = cityTileToScreen(b.x, b.y, W, H, gridW, gridH);
    const sc = tw / 54;
    if (selectedBuildingId === b.id) {
      ctx.strokeStyle = '#59e3ff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(sx, sy + 2, 22 * sc, 11 * sc, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawCityBuilding(ctx, b, sx, sy, sc, ep, t, nation.color);
  }
}
