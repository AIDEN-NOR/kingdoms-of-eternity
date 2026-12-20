// Optimized 2.5D Isometric World Map Renderer (Viewport Culling, 48x48..128x128,
// Seasons, Day/Night, Clouds, Water Animation, Flags, Map Modes, Minimap & A* Pathfinding)

import { WTILE } from './state.js';
import { SEASONS } from '../../data/epochs.js';
import { drawWavingFlag } from './sprites.js';

export function worldToScreen(wx, wy, cam) {
  const tw = cam.zoom * 1.8;
  const th = cam.zoom * 0.92;
  const sx = (wx - wy) * (tw / 2) + cam.x;
  const sy = (wx + wy) * (th / 2) + cam.y;
  return { sx, sy, tw, th };
}

export function screenToWorld(px, py, cam, w, h) {
  const tw = cam.zoom * 1.8;
  const th = cam.zoom * 0.92;
  const dx = px - cam.x;
  const dy = py - cam.y;
  const wx = Math.floor((dx / (tw / 2) + dy / (th / 2)) / 2);
  const wy = Math.floor((dy / (th / 2) - dx / (tw / 2)) / 2);
  if (wx < 0 || wy < 0 || wx >= w || wy >= h) return null;
  return { x: wx, y: wy };
}

export function findWorldPath(state, sx, sy, gx, gy, allowNaval = false) {
  const { w, h, tiles } = state.world;
  if (sx === gx && sy === gy) return [];
  const startK = `${sx},${sy}`;
  const goalK = `${gx},${gy}`;
  const open = [{ x: sx, y: sy, g: 0, f: Math.abs(gx - sx) + Math.abs(gy - sy) }];
  const came = new Map();
  const gScore = new Map([[startK, 0]]);
  const closed = new Set();
  const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];

  let iter = 0;
  while (open.length && iter < 1200) {
    iter++;
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    const ck = `${cur.x},${cur.y}`;
    if (ck === goalK) {
      const path = [];
      let k = goalK;
      while (k && k !== startK) {
        const [px, py] = k.split(',').map(Number);
        path.push({ x: px, y: py });
        k = came.get(k);
      }
      path.reverse();
      return path;
    }
    if (closed.has(ck)) continue;
    closed.add(ck);

    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nk = `${nx},${ny}`;
      if (closed.has(nk)) continue;
      const t = tiles[ny * w + nx];
      if (t === WTILE.MOUNTAIN) continue;
      if (t === WTILE.SEA && !allowNaval) continue;
      const cost = (t === WTILE.FOREST || t === WTILE.HILLS || t === WTILE.SWAMP || t === WTILE.RIVER) ? 2 : 1;
      const ng = cur.g + cost;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng);
        came.set(nk, ck);
        open.push({ x: nx, y: ny, g: ng, f: ng + Math.abs(gx - nx) + Math.abs(gy - ny) });
      }
    }
  }
  return [];
}

export function renderGlobalMap(ctx, state, cam, hoverTile, previewPath, mapMode, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const { w, h, tiles, fog, deposits, landmarks } = state.world;
  const season = SEASONS[Math.floor((state.turn - 1) / 4) % 4];
  const isWinter = season.id === 'winter';
  const isAutumn = season.id === 'autumn';

  ctx.fillStyle = '#09111a';
  ctx.fillRect(0, 0, W, H);

  // Compute approximate visible tile bounds for fast culling (handles 128x128 at 60fps!)
  const corners = [
    screenToWorld(0, 0, cam, w, h) || { x: 0, y: 0 },
    screenToWorld(W, 0, cam, w, h) || { x: w - 1, y: 0 },
    screenToWorld(0, H, cam, w, h) || { x: 0, y: h - 1 },
    screenToWorld(W, H, cam, w, h) || { x: w - 1, y: h - 1 }
  ];
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (const pt of corners) {
    minX = Math.min(minX, pt.x); maxX = Math.max(maxX, pt.x);
    minY = Math.min(minY, pt.y); maxY = Math.max(maxY, pt.y);
  }
  // Safe generous margin around screen corners
  minX = Math.max(0, minX - 18); maxX = Math.min(w - 1, maxX + 18);
  minY = Math.max(0, minY - 18); maxY = Math.min(h - 1, maxY + 18);

  const tw = cam.zoom * 1.8;
  const th = cam.zoom * 0.92;

  // Build quick owner lookup for political borders
  const cityOwnerColor = (x, y) => {
    for (const c of state.cities) {
      if (!c.ownerId) continue;
      if (Math.abs(c.wx - x) <= 4 && Math.abs(c.wy - y) <= 4 && Math.hypot(c.wx - x, c.wy - y) <= 4.3) {
        const n = state.nations.find(na => na.id === c.ownerId);
        return n ? n.color : null;
      }
    }
    return null;
  };

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * w + x;
      const fState = fog[idx];
      const sx = (x - y) * (tw / 2) + cam.x;
      const sy = (x + y) * (th / 2) + cam.y;
      if (sx < -tw || sx > W + tw || sy < -th * 2 || sy > H + th * 2) continue;

      ctx.beginPath();
      ctx.moveTo(sx, sy - th / 2);
      ctx.lineTo(sx + tw / 2, sy);
      ctx.lineTo(sx, sy + th / 2);
      ctx.lineTo(sx - tw / 2, sy);
      ctx.closePath();

      if (fState === 0) {
        ctx.fillStyle = '#0c1018';
        ctx.fill();
        continue;
      }

      const tile = tiles[idx];
      let fill = '#355430';
      if (tile === WTILE.SEA) {
        const wave = Math.sin(t * 2 + x * 0.6 + y * 0.4) * 8;
        fill = `rgb(${18 + wave * 0.4}, ${56 + wave}, ${92 + wave})`;
      } else if (tile === WTILE.RIVER) fill = '#276a94';
      else if (tile === WTILE.GRASS) fill = isWinter ? '#7f949c' : (isAutumn ? '#5c5b2f' : ((x + y) & 1 ? '#395c32' : '#33542d'));
      else if (tile === WTILE.FOREST) fill = isWinter ? '#597070' : '#254225';
      else if (tile === WTILE.HILLS) fill = isWinter ? '#8c99a1' : '#5e563c';
      else if (tile === WTILE.MOUNTAIN) fill = '#474752';
      else if (tile === WTILE.DESERT) fill = '#b59859';
      else if (tile === WTILE.SWAMP) fill = '#34473a';
      else if (tile === WTILE.SNOW) fill = '#c8d8e0';

      ctx.fillStyle = fill;
      ctx.fill();

      // Political territory tint (stronger in Political map mode!)
      const polCol = cityOwnerColor(x, y);
      if (polCol && tile !== WTILE.SEA) {
        ctx.fillStyle = polCol + (mapMode === 'political' ? '55' : '22');
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // 2.5D Terrain details (Forest trees, Mountain peaks, Water shimmer)
      if (tile === WTILE.FOREST) {
        const treeCol = isWinter ? '#3a5757' : isAutumn ? '#8c4b1f' : '#1b381b';
        for (const [dx, dy] of [[-7, -2], [6, 1], [0, -5]]) {
          ctx.fillStyle = '#3b2618';
          ctx.fillRect(sx + dx - 1, sy + dy, 2, 5);
          ctx.fillStyle = treeCol;
          ctx.beginPath();
          ctx.moveTo(sx + dx, sy + dy - 12);
          ctx.lineTo(sx + dx - 6, sy + dy + 1);
          ctx.lineTo(sx + dx + 6, sy + dy + 1);
          ctx.closePath(); ctx.fill();
        }
      } else if (tile === WTILE.MOUNTAIN) {
        ctx.fillStyle = '#52525e';
        ctx.beginPath();
        ctx.moveTo(sx, sy - th * 0.95);
        ctx.lineTo(sx - tw * 0.36, sy + th * 0.15);
        ctx.lineTo(sx + tw * 0.36, sy + th * 0.15);
        ctx.closePath(); ctx.fill();
        // Snow cap
        ctx.fillStyle = '#dce6ed';
        ctx.beginPath();
        ctx.moveTo(sx, sy - th * 0.95);
        ctx.lineTo(sx - tw * 0.14, sy - th * 0.45);
        ctx.lineTo(sx + tw * 0.12, sy - th * 0.48);
        ctx.closePath(); ctx.fill();
      } else if (tile === WTILE.SEA && (x + y) % 4 === 0) {
        const wOff = Math.sin(t * 2.5 + x) * 4;
        ctx.strokeStyle = 'rgba(180,230,255,0.22)';
        ctx.beginPath(); ctx.moveTo(sx - 6 + wOff, sy); ctx.lineTo(sx + 6 + wOff, sy); ctx.stroke();
      }

      if (fState === 1) {
        ctx.fillStyle = 'rgba(6, 10, 16, 0.48)';
        ctx.fill();
      }
    }
  }

  // Hover highlight
  if (hoverTile && fog[hoverTile.y * w + hoverTile.x] > 0) {
    const { sx, sy } = worldToScreen(hoverTile.x, hoverTile.y, cam);
    ctx.beginPath();
    ctx.moveTo(sx, sy - th / 2); ctx.lineTo(sx + tw / 2, sy);
    ctx.lineTo(sx, sy + th / 2); ctx.lineTo(sx - tw / 2, sy);
    ctx.closePath();
    ctx.strokeStyle = '#ffe58f';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Preview movement path
  if (previewPath && previewPath.length) {
    for (let i = 0; i < previewPath.length; i++) {
      const { sx, sy } = worldToScreen(previewPath[i].x, previewPath[i].y, cam);
      ctx.fillStyle = i < 6 ? '#6eff9e' : '#ff9452';
      ctx.beginPath(); ctx.arc(sx, sy, i === previewPath.length - 1 ? 5.5 : 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Resource deposits
  for (const dep of deposits) {
    if (fog[dep.y * w + dep.x] === 0) continue;
    const { sx, sy } = worldToScreen(dep.x, dep.y, cam);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    const col = dep.res === 'gold' ? '#f5c842' : dep.res === 'iron' ? '#9cb2c9'
      : dep.res === 'coal' ? '#525866' : dep.res === 'oil' ? '#3d322c'
      : dep.res === 'wood' ? '#8c5a2b' : '#b8c0c8';
    ctx.fillStyle = '#241e1b';
    ctx.beginPath(); ctx.roundRect(sx - 10, sy - 10, 20, 14, 3); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(sx, sy - 4, mapMode === 'resources' ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
    if (dep.ownerId) {
      const n = state.nations.find(na => na.id === dep.ownerId);
      if (n) drawWavingFlag(ctx, sx + 8, sy - 2, n.color, t, 0.7);
    }
  }

  // Ancient Precursor Ruins & Dungeons
  for (const lm of landmarks) {
    if (lm.visited || fog[lm.y * w + lm.x] === 0) continue;
    const { sx, sy } = worldToScreen(lm.x, lm.y, cam);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    ctx.fillStyle = '#6c7a89';
    ctx.fillRect(sx - 7, sy - 18, 5, 18);
    ctx.fillRect(sx + 2, sy - 14, 5, 14);
    ctx.fillStyle = '#6ce8ff';
    ctx.shadowColor = '#6ce8ff'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(sx, sy - 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Cities on Global Map (architecture evolves visually with Nation Epoch!)
  for (const city of state.cities) {
    if (fog[city.wy * w + city.wx] === 0) continue;
    const { sx, sy } = worldToScreen(city.wx, city.wy, cam);
    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
    const owner = state.nations.find(n => n.id === city.ownerId);
    const col = owner ? owner.color : '#a8a8b3';
    const ep = owner ? owner.epoch : 1;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 4, 22, 10, 0, 0, Math.PI * 2); ctx.fill();

    if (ep >= 6) {
      // Modern / Futuristic skyline
      ctx.fillStyle = '#2d455e'; ctx.fillRect(-14, -22, 9, 24);
      ctx.fillStyle = '#3b5c7d'; ctx.fillRect(-4, -34, 10, 36);
      ctx.fillStyle = '#273c52'; ctx.fillRect(7, -18, 8, 20);
      ctx.fillStyle = ep >= 7 ? '#59e3ff' : '#ffe88a';
      ctx.fillRect(-2, -30, 6, 3); ctx.fillRect(-2, -23, 6, 3); ctx.fillRect(-2, -16, 6, 3);
    } else if (ep >= 4) {
      // Industrial city with brick factory & smoke
      ctx.fillStyle = '#7d4436'; ctx.fillRect(-15, -16, 30, 18);
      ctx.fillStyle = '#4a4e54'; ctx.fillRect(-8, -28, 7, 16);
      ctx.fillStyle = '#3a3d42'; ctx.fillRect(5, -24, 5, 12);
    } else {
      // Medieval Wooden / Stone Citadel
      ctx.fillStyle = ep === 1 ? '#7d5a38' : '#78736c';
      ctx.fillRect(-15, -14, 30, 16);
      ctx.fillRect(-18, -22, 8, 24);
      ctx.fillRect(10, -22, 8, 24);
      ctx.fillRect(-6, -28, 12, 28);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-8, -28); ctx.lineTo(0, -39); ctx.lineTo(8, -28); ctx.fill();
    }
    drawWavingFlag(ctx, 13, -18, col, t, 0.85);

    // City Nameplate
    ctx.font = 'bold 11px Georgia, serif';
    const label = `${city.name} (${city.pop})`;
    const lw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(12, 12, 16, 0.86)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-lw / 2, 8, lw, 17, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5ebd6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 16.5);
    ctx.restore();
  }

  // Armies on Global Map
  for (const army of state.armies) {
    if (fog[army.y * w + army.x] !== 2 && army.ownerId !== 'p0') continue;
    const { sx, sy } = worldToScreen(army.x, army.y, cam);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    const owner = state.nations.find(n => n.id === army.ownerId);
    const col = owner ? owner.color : '#fff';
    const isSel = state.selectedArmyId === army.id;
    const bob = Math.sin(t * 4) * 2;

    ctx.save();
    ctx.translate(sx, sy - 6 + bob);
    if (isSel) {
      ctx.strokeStyle = '#59e3ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 8, 16, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Shield emblem (original vector, no emoji!)
    ctx.fillStyle = col;
    ctx.strokeStyle = '#141218';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -16); ctx.lineTo(10, -16); ctx.lineTo(10, -4);
    ctx.lineTo(0, 4); ctx.lineTo(-10, -4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Crossed sword silhouette inside shield
    ctx.strokeStyle = '#141218';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(5, -3); ctx.moveTo(5, -12); ctx.lineTo(-5, -3); ctx.stroke();
    // Total troop count badge
    const total = army.stacks.reduce((a, s) => a + s.count, 0);
    ctx.fillStyle = '#0e0c12';
    ctx.fillRect(-10, 5, 20, 12);
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(total), 0, 14);
    ctx.restore();
  }

  // Drifting Atmospheric Clouds & Soft Shadows
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const cx = ((t * 14 * (0.7 + i * 0.12) + i * 290) % (W + 300)) - 150;
    const cy = 90 + (i * 137) % Math.max(200, H - 180);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 95, 34, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 45, cy - 10, 65, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Seasonal & Day/Night atmospheric tint
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, W, H);
  const nightPhase = Math.max(0, Math.sin(state.turn * 0.7)) * 0.14;
  if (nightPhase > 0.02) {
    ctx.fillStyle = `rgba(10, 18, 42, ${nightPhase})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// Live Interactive Minimap Renderer
export function renderMinimap(mCanvas, state, cam, viewW, viewH) {
  const mctx = mCanvas.getContext('2d');
  const mw = mCanvas.width, mh = mCanvas.height;
  const { w, h, tiles, fog } = state.world;
  const cw = mw / w, ch = mh / h;

  mctx.fillStyle = '#070a10';
  mctx.fillRect(0, 0, mw, mh);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (fog[idx] === 0) continue;
      const t = tiles[idx];
      mctx.fillStyle = t === WTILE.SEA ? '#133754' : t === WTILE.RIVER ? '#235e82'
        : t === WTILE.FOREST ? '#234224' : t === WTILE.MOUNTAIN ? '#666773'
        : t === WTILE.DESERT ? '#a88c52' : t === WTILE.SNOW ? '#bfd0d9' : '#3d5e37';
      mctx.fillRect(x * cw, y * ch, Math.ceil(cw), Math.ceil(ch));
    }
  }
  for (const c of state.cities) {
    if (fog[c.wy * w + c.wx] === 0) continue;
    const owner = state.nations.find(n => n.id === c.ownerId);
    mctx.fillStyle = owner ? owner.color : '#ddd';
    mctx.fillRect(c.wx * cw - 2, c.wy * ch - 2, 5, 5);
  }
  // Camera center indicator
  const center = screenToWorld(viewW / 2, viewH / 2, cam, w, h);
  if (center) {
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 1.5;
    mctx.strokeRect(center.x * cw - 12, center.y * ch - 8, 24, 16);
  }
}
