// Interactive 2.5D Isometric City Builder Renderer
// Free building placement on 16x12 grid, roads, adjacency highlights,
// era-evolving buildings, and living citizens / carts / cars / hovercraft!

import { BUILDING_MAP } from '../../data/buildings.js';
import { drawCityBuilding } from './sprites.js';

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

export function renderCityBuilder(ctx, city, nation, hoverTile, tool, selectedBuildingId, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const { gridW, gridH, grid, buildings } = city;
  const ep = nation.epoch;

  // Scenic sky & horizon backdrop adapted to Epoch
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  if (ep >= 7) {
    bgGrad.addColorStop(0, '#0a1224'); bgGrad.addColorStop(1, '#122236');
  } else if (ep >= 4) {
    bgGrad.addColorStop(0, '#1e222b'); bgGrad.addColorStop(1, '#2b2724');
  } else {
    bgGrad.addColorStop(0, '#16221c'); bgGrad.addColorStop(1, '#0e1410');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Draw isometric grid tiles
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      const { sx, sy, tw, th } = cityTileToScreen(x, y, W, H, gridW, gridH);
      const tile = grid[y][x];

      ctx.beginPath();
      ctx.moveTo(sx, sy - th / 2);
      ctx.lineTo(sx + tw / 2, sy);
      ctx.lineTo(sx, sy + th / 2);
      ctx.lineTo(sx - tw / 2, sy);
      ctx.closePath();

      if (tile === 'water') {
        const sh = Math.sin(t * 2.5 + x + y) * 10;
        ctx.fillStyle = `rgb(${24 + sh * 0.3}, ${76 + sh}, ${120 + sh})`;
      } else if (tile === 'road') {
        ctx.fillStyle = ep >= 5 ? '#3c4047' : ep >= 2 ? '#6e6559' : '#7a6445';
      } else {
        ctx.fillStyle = ((x + y) & 1) ? '#375731' : '#32502c';
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Road center dashes in modern eras
      if (tile === 'road' && ep >= 5) {
        ctx.fillStyle = 'rgba(255, 224, 120, 0.35)';
        ctx.fillRect(sx - 2, sy - 1, 4, 2);
      }
    }
  }

  // Hover & Placement preview with Adjacency Bonus indicator!
  if (hoverTile) {
    const { sx, sy, tw, th } = cityTileToScreen(hoverTile.x, hoverTile.y, W, H, gridW, gridH);
    const occupied = buildings.some(b => b.x === hoverTile.x && b.y === hoverTile.y);
    const tile = grid[hoverTile.y][hoverTile.x];
    const canPlace = tool.mode === 'road'
      ? (tile === 'grass' && !occupied)
      : tool.mode === 'build'
        ? (tile === 'grass' && !occupied)
        : true;

    ctx.beginPath();
    ctx.moveTo(sx, sy - th / 2);
    ctx.lineTo(sx + tw / 2, sy);
    ctx.lineTo(sx, sy + th / 2);
    ctx.lineTo(sx - tw / 2, sy);
    ctx.closePath();
    ctx.fillStyle = canPlace ? 'rgba(90, 235, 160, 0.28)' : 'rgba(235, 75, 65, 0.35)';
    ctx.fill();
    ctx.strokeStyle = canPlace ? '#7effb0' : '#ff5947';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Show adjacency bonus hint if placing a farm/factory!
    if (tool.mode === 'build' && tool.buildingId && canPlace) {
      const def = BUILDING_MAP[tool.buildingId];
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      let bonusText = '';
      for (const [dx, dy] of dirs) {
        const nx = hoverTile.x + dx, ny = hoverTile.y + dy;
        const nt = grid[ny]?.[nx];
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

  // Living city traffic along road tiles (peasants/carts -> carriages -> cars -> hovercraft!)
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
      const gx = r0.x + (r1.x - r0.x) * frac;
      const gy = r0.y + (r1.y - r0.y) * frac;
      const { sx, sy } = cityTileToScreen(gx, gy, W, H, gridW, gridH);

      if (ep >= 7) {
        // Hovercraft with cyan glow
        ctx.fillStyle = '#59e3ff';
        ctx.beginPath(); ctx.ellipse(sx, sy - 3, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      } else if (ep >= 5) {
        // Automobile
        ctx.fillStyle = i % 2 === 0 ? '#c9453b' : '#4a7ba6';
        ctx.fillRect(sx - 5, sy - 4, 10, 5);
        ctx.fillStyle = '#ffe88a';
        ctx.fillRect(sx + 4, sy - 3, 2, 2);
      } else {
        // Citizen / Cart
        ctx.fillStyle = i % 3 === 0 ? '#8c5e35' : '#e6d4b3';
        ctx.beginPath(); ctx.arc(sx, sy - 3, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Draw all Buildings sorted by isometric depth (x + y)
  const sorted = [...buildings].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const b of sorted) {
    const { sx, sy, tw } = cityTileToScreen(b.x, b.y, W, H, gridW, gridH);
    const sc = tw / 56;
    if (selectedBuildingId === b.id) {
      ctx.strokeStyle = '#59e3ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(sx, sy + 2, 22 * sc, 11 * sc, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawCityBuilding(ctx, b, sx, sy, sc, ep, t, nation.color);
  }
}
