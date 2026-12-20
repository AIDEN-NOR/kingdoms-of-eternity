// Painterly 2.5D Hexagonal Global Map Renderer (HoMM3 / Disciples aesthetic!)
// Uses cached seamless Canvas textures, organic trees & craggy mountains,
// glowing political hex borders, animated water caustics, clouds, flags & minimap.

import { WTILE } from './state.js';
import { SEASONS } from '../../data/epochs.js';
import { drawWavingFlag } from './sprites.js';
import { TEX } from './textures.js';

const Y_SCALE = 0.68;
const SQRT3 = Math.sqrt(3);

export function worldToScreen(wx, wy, cam) {
  const size = cam.zoom;
  const w = SQRT3 * size;
  const sx = cam.x + w * (wx + 0.5 * (wy & 1));
  const sy = cam.y + (size * 1.5 * wy) * Y_SCALE;
  return { sx, sy, size };
}

export function screenToWorld(px, py, cam, mapW, mapH) {
  const size = cam.zoom;
  const ly = (py - cam.y) / Y_SCALE;
  const lx = px - cam.x;
  const approxY = Math.round(ly / (size * 1.5));
  const w = SQRT3 * size;
  const approxX = Math.round(lx / w - 0.5 * (approxY & 1));

  let best = null, bestD = Infinity;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = approxX + dx, y = approxY + dy;
      if (x < 0 || y < 0 || x >= mapW || y >= mapH) continue;
      const p = worldToScreen(x, y, cam);
      const d = (px - p.sx) ** 2 + ((py - p.sy) / Y_SCALE) ** 2;
      if (d < bestD && d <= size * size * 0.95) { bestD = d; best = { x, y }; }
    }
  }
  return best;
}

function drawHex(ctx, cx, cy, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const vx = cx + size * Math.cos(a);
    const vy = cy + size * Math.sin(a) * Y_SCALE;
    if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
}

const HEX_EVEN = [[1,0],[0,-1],[-1,-1],[-1,0],[-1,1],[0,1]];
const HEX_ODD  = [[1,0],[1,-1],[0,-1],[-1,0],[0,1],[1,1]];
function hexNeigh(x, y) {
  return ((y & 1) ? HEX_ODD : HEX_EVEN).map(([dx, dy]) => [x + dx, y + dy]);
}

export function findWorldPath(state, sx, sy, gx, gy, allowNaval = false) {
  const { w, h, tiles } = state.world;
  if (sx === gx && sy === gy) return [];
  const startK = `${sx},${sy}`, goalK = `${gx},${gy}`;
  const open = [{ x: sx, y: sy, g: 0, f: Math.hypot(gx - sx, gy - sy) }];
  const came = new Map(), gScore = new Map([[startK, 0]]), closed = new Set();

  let iter = 0;
  while (open.length && iter < 1400) {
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

    for (const [nx, ny] of hexNeigh(cur.x, cur.y)) {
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
        open.push({ x: nx, y: ny, g: ng, f: ng + Math.hypot(gx - nx, gy - ny) });
      }
    }
  }
  return [];
}

// Cache CanvasPatterns on first use
const patternCache = new WeakMap();
function getPatterns(ctx) {
  let map = patternCache.get(ctx);
  if (map) return map;
  map = {};
  for (const [k, canvas] of Object.entries(TEX.terrain)) {
    if (canvas) map[k] = ctx.createPattern(canvas, 'repeat');
  }
  patternCache.set(ctx, map);
  return map;
}

export function renderGlobalMap(ctx, state, cam, hoverTile, previewPath, mapMode, t) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const { w, h, tiles, fog, deposits, landmarks } = state.world;
  const season = SEASONS[Math.floor((state.turn - 1) / 4) % 4];
  const isWinter = season.id === 'winter', isAutumn = season.id === 'autumn';
  const size = cam.zoom;
  const pats = getPatterns(ctx);

  ctx.fillStyle = '#090e16';
  ctx.fillRect(0, 0, W, H);

  // Visible row/col range for fast 60fps culling even on 128x128 maps
  const minY = Math.max(0, Math.floor((-cam.y / Y_SCALE) / (size * 1.5)) - 2);
  const maxY = Math.min(h - 1, Math.ceil(((H - cam.y) / Y_SCALE) / (size * 1.5)) + 2);
  const hexW = SQRT3 * size;
  const minX = Math.max(0, Math.floor((-cam.x) / hexW) - 2);
  const maxX = Math.min(w - 1, Math.ceil((W - cam.x) / hexW) + 2);

  // Territory owner helper
  const getOwner = (x, y) => {
    for (const c of state.cities) {
      if (!c.ownerId) continue;
      if (Math.abs(c.wx - x) <= 4 && Math.abs(c.wy - y) <= 4 && Math.hypot(c.wx - x, c.wy - y) <= 4.1) {
        return c.ownerId;
      }
    }
    return null;
  };

  // Align world patterns with camera pan so textures stick to the land!
  ctx.save();
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * w + x;
      const fState = fog[idx];
      const { sx, sy } = worldToScreen(x, y, cam);
      if (sx < -size * 2 || sx > W + size * 2 || sy < -size * 2 || sy > H + size * 2) continue;

      drawHex(ctx, sx, sy, size + 0.8);

      if (fState === 0) {
        ctx.fillStyle = '#0b0f17';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.025)';
        ctx.lineWidth = 1;
        ctx.stroke();
        continue;
      }

      const tile = tiles[idx];
      const patKey = tile === WTILE.SEA ? 'sea'
        : tile === WTILE.RIVER ? 'river'
        : tile === WTILE.FOREST ? 'forest'
        : tile === WTILE.HILLS ? 'hills'
        : tile === WTILE.MOUNTAIN ? 'mountain'
        : tile === WTILE.DESERT ? 'desert'
        : tile === WTILE.SWAMP ? 'swamp'
        : tile === WTILE.SNOW ? 'snow'
        : isWinter ? 'grassWinter' : isAutumn ? 'grassAutumn' : 'grass';

      ctx.save();
      ctx.translate(cam.x, cam.y);
      ctx.fillStyle = pats[patKey] || '#34522e';
      ctx.restore();
      ctx.fill();

      // Soft organic hex seam
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Glowing Political Territory Borders (like v2!)
      const ownerId = tile !== WTILE.SEA ? getOwner(x, y) : null;
      if (ownerId) {
        const owner = state.nations.find(n => n.id === ownerId);
        if (owner) {
          ctx.fillStyle = owner.color + (mapMode === 'political' ? '38' : '18');
          ctx.fill();
          const neighs = hexNeigh(x, y);
          const edgeMap = [0, 5, 4, 3, 2, 1];
          for (let i = 0; i < 6; i++) {
            const [nx, ny] = neighs[i];
            const nOwner = (nx >= 0 && ny >= 0 && nx < w && ny < h) ? getOwner(nx, ny) : null;
            if (nOwner !== ownerId) {
              const ei = edgeMap[i];
              const a1 = (Math.PI / 180) * (60 * ei - 30);
              const a2 = (Math.PI / 180) * (60 * ((ei + 1) % 6) - 30);
              ctx.beginPath();
              ctx.moveTo(sx + size * 0.96 * Math.cos(a1), sy + size * 0.96 * Math.sin(a1) * Y_SCALE);
              ctx.lineTo(sx + size * 0.96 * Math.cos(a2), sy + size * 0.96 * Math.sin(a2) * Y_SCALE);
              ctx.strokeStyle = owner.color;
              ctx.lineWidth = 2.6;
              ctx.stroke();
            }
          }
        }
      }

      // Lush 2.5D Organic Terrain Props (multi-layered HoMM3-style trees, rocky peaks, dunes, reeds)
      const sc = size / 34;
      if (tile === WTILE.FOREST) {
        for (const [dx, dy, ts] of [[-11, -3, 1], [10, -2, 0.92], [0, 4, 1.12]]) {
          const tx = sx + dx * sc, ty = sy + dy * sc;
          // Ambient occlusion shadow
          ctx.fillStyle = 'rgba(0,0,0,0.36)';
          ctx.beginPath(); ctx.ellipse(tx + 2, ty + 4 * sc, 9 * ts * sc, 4.5 * ts * sc, 0, 0, Math.PI * 2); ctx.fill();
          // Trunk
          ctx.fillStyle = '#402a1a';
          ctx.fillRect(tx - 1.5 * sc, ty - 2 * sc, 3 * sc, 7 * sc);
          // Layered painterly foliage crown
          const colDark = isWinter ? '#2c4a4c' : ((x + y) % 4 === 0 || isAutumn) ? '#7d3d18' : '#18361a';
          const colMid  = isWinter ? '#4a7073' : ((x + y) % 4 === 0 || isAutumn) ? '#b86327' : '#2b592b';
          const colHi   = isWinter ? '#8fb8ba' : ((x + y) % 4 === 0 || isAutumn) ? '#e08e3d' : '#4a853c';
          ctx.fillStyle = colDark;
          ctx.beginPath(); ctx.arc(tx, ty - 7 * ts * sc, 9 * ts * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = colMid;
          ctx.beginPath(); ctx.arc(tx - 2 * sc, ty - 10 * ts * sc, 7.5 * ts * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = colHi;
          ctx.beginPath(); ctx.arc(tx - 3.5 * sc, ty - 12 * ts * sc, 4.5 * ts * sc, 0, Math.PI * 2); ctx.fill();
        }
      } else if (tile === WTILE.MOUNTAIN) {
        // Multi-faceted shaded rocky mountain ridge
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath(); ctx.ellipse(sx + 4 * sc, sy + 7 * sc, 24 * sc, 10 * sc, 0, 0, Math.PI * 2); ctx.fill();
        // Dark shadow slope (right)
        ctx.fillStyle = '#363640';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 26 * sc); ctx.lineTo(sx + 23 * sc, sy + 9 * sc); ctx.lineTo(sx - 2 * sc, sy + 11 * sc);
        ctx.closePath(); ctx.fill();
        // Lit rock slope (left)
        ctx.fillStyle = '#636270';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 26 * sc); ctx.lineTo(sx - 23 * sc, sy + 9 * sc); ctx.lineTo(sx - 2 * sc, sy + 11 * sc);
        ctx.closePath(); ctx.fill();
        // Snow peak highlight
        ctx.fillStyle = '#e3edf2';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 26 * sc); ctx.lineTo(sx - 9 * sc, sy - 11 * sc); ctx.lineTo(sx - 2 * sc, sy - 13 * sc); ctx.lineTo(sx + 7 * sc, sy - 10 * sc);
        ctx.closePath(); ctx.fill();
      } else if (tile === WTILE.HILLS) {
        const hg = ctx.createLinearGradient(sx - 18 * sc, sy - 8 * sc, sx + 18 * sc, sy + 6 * sc);
        hg.addColorStop(0, '#8a7a52'); hg.addColorStop(1, '#473e29');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.ellipse(sx, sy + 2 * sc, 19 * sc, 9 * sc, 0, Math.PI, 0); ctx.fill();
      } else if (tile === WTILE.SEA && (x + y) % 3 === 0) {
        const wOff = Math.sin(t * 2.4 + x * 0.8 + y) * 5;
        ctx.strokeStyle = 'rgba(180, 232, 255, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(sx - 10 * sc + wOff, sy); ctx.quadraticCurveTo(sx + wOff, sy - 3, sx + 10 * sc + wOff, sy); ctx.stroke();
      }

      if (fState === 1) {
        drawHex(ctx, sx, sy, size + 0.8);
        ctx.fillStyle = 'rgba(8, 11, 18, 0.5)';
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Hover highlight
  if (hoverTile && fog[hoverTile.y * w + hoverTile.x] > 0) {
    const { sx, sy } = worldToScreen(hoverTile.x, hoverTile.y, cam);
    drawHex(ctx, sx, sy, size - 1);
    ctx.strokeStyle = 'rgba(255, 228, 140, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Movement path preview
  if (previewPath && previewPath.length) {
    for (let i = 0; i < previewPath.length; i++) {
      const { sx, sy } = worldToScreen(previewPath[i].x, previewPath[i].y, cam);
      ctx.fillStyle = i < 6 ? '#6eff9e' : '#ff9452';
      ctx.beginPath(); ctx.arc(sx, sy, i === previewPath.length - 1 ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Resource deposits (detailed mines/wells instead of dots)
  for (const dep of deposits) {
    if (fog[dep.y * w + dep.x] === 0) continue;
    const { sx, sy } = worldToScreen(dep.x, dep.y, cam);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    const col = dep.res === 'gold' ? '#ffd754' : dep.res === 'iron' ? '#a6bdd4'
      : dep.res === 'coal' ? '#606875' : dep.res === 'oil' ? '#4a3d35'
      : dep.res === 'wood' ? '#a8723d' : '#c5cdd6';

    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Mine portal arch
    ctx.fillStyle = '#47403a';
    ctx.beginPath(); ctx.arc(0, 2, 11, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#141110';
    ctx.beginPath(); ctx.arc(0, 2, 6, Math.PI, 0); ctx.closePath(); ctx.fill();
    // Glowing resource vein crystal
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -10, mapMode === 'resources' ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
    if (dep.ownerId) {
      const n = state.nations.find(na => na.id === dep.ownerId);
      if (n) drawWavingFlag(ctx, 10, 0, n.color, t, 0.78);
    }
    ctx.restore();
  }

  // Ancient Precursor Ruins
  for (const lm of landmarks) {
    if (lm.visited || fog[lm.y * w + lm.x] === 0) continue;
    const { sx, sy } = worldToScreen(lm.x, lm.y, cam);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#6c7a89';
    ctx.fillRect(-8, -18, 5, 20); ctx.fillRect(3, -14, 5, 16);
    ctx.fillStyle = '#78f5ff';
    ctx.shadowColor = '#59e3ff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, -21, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // Cities on Global Map (Gothic Citadels -> Industrial -> Futuristic)
  for (const city of state.cities) {
    if (fog[city.wy * w + city.wx] === 0) continue;
    const { sx, sy } = worldToScreen(city.wx, city.wy, cam);
    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
    const owner = state.nations.find(n => n.id === city.ownerId);
    const col = owner ? owner.color : '#b0b5bf';
    const ep = owner ? owner.epoch : 1;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath(); ctx.ellipse(0, 6, 25, 11, 0, 0, Math.PI * 2); ctx.fill();

    if (ep >= 6) {
      const g = ctx.createLinearGradient(-16, -34, 16, 4);
      g.addColorStop(0, '#5a82a8'); g.addColorStop(1, '#1d2d42');
      ctx.fillStyle = g;
      ctx.fillRect(-15, -24, 9, 26); ctx.fillRect(-5, -38, 11, 40); ctx.fillRect(7, -20, 9, 22);
      ctx.fillStyle = ep >= 7 ? '#59e3ff' : '#ffe88a';
      for (let wy = -32; wy <= -8; wy += 7) ctx.fillRect(-3, wy, 7, 3);
    } else {
      // Shaded HoMM3 stone/timber citadel
      const wg = ctx.createLinearGradient(-20, -28, 20, 4);
      wg.addColorStop(0, ep === 1 ? '#9c754b' : '#9c958a');
      wg.addColorStop(1, ep === 1 ? '#573c22' : '#4a4640');
      ctx.fillStyle = wg;
      ctx.fillRect(-17, -16, 34, 20);
      ctx.fillRect(-21, -26, 10, 30);
      ctx.fillRect(11, -26, 10, 30);
      ctx.fillRect(-7, -34, 14, 36);
      // Spires
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-23, -26); ctx.lineTo(-16, -38); ctx.lineTo(-9, -26); ctx.fill();
      ctx.beginPath(); ctx.moveTo(9, -26); ctx.lineTo(16, -38); ctx.lineTo(23, -26); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-9, -34); ctx.lineTo(0, -49); ctx.lineTo(9, -34); ctx.fill();
      // Warm torchlit gate
      ctx.fillStyle = '#ffcf66';
      ctx.beginPath(); ctx.arc(0, 4, 5.5, Math.PI, 0); ctx.fill();
    }
    drawWavingFlag(ctx, 14, -22, col, t, 0.9);

    ctx.font = 'bold 11.5px Georgia, serif';
    const label = `${city.name} (${city.pop})`;
    const lw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(12, 10, 14, 0.88)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-lw / 2, 10, lw, 18, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7ecd5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 19);
    ctx.restore();
  }

  // Armies on Global Map (Mounted Heraldic Commander Token with Portrait!)
  for (const army of state.armies) {
    if (fog[army.y * w + army.x] !== 2 && army.ownerId !== 'p0') continue;
    const { sx, sy } = worldToScreen(army.x, army.y, cam);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    const owner = state.nations.find(n => n.id === army.ownerId);
    const col = owner ? owner.color : '#fff';
    const isSel = state.selectedArmyId === army.id;
    const bob = Math.sin(t * 4) * 2;

    ctx.save();
    ctx.translate(sx, sy - 8 + bob);
    if (isSel) {
      ctx.strokeStyle = '#59e3ff'; ctx.lineWidth = 2.6;
      ctx.shadowColor = '#59e3ff'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(0, 10, 17, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // Circular medallion with hero art for player
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -10, 14, 0, Math.PI * 2); ctx.clip();
    if (army.ownerId === 'p0' && TEX.heroArt) {
      ctx.drawImage(TEX.heroArt, -14, -24, 28, 28);
    } else {
      ctx.fillStyle = col; ctx.fillRect(-14, -24, 28, 28);
    }
    ctx.restore();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -10, 14, 0, Math.PI * 2); ctx.stroke();

    const total = army.stacks.reduce((a, s) => a + s.count, 0);
    ctx.fillStyle = '#121015';
    ctx.strokeStyle = col; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-11, 2, 22, 13, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(total), 0, 12);
    ctx.restore();
  }

  // Drifting clouds & seasonal mood lighting
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const cx = ((t * 14 * (0.7 + i * 0.12) + i * 290) % (W + 300)) - 150;
    const cy = 90 + (i * 137) % Math.max(200, H - 180);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 105, 36, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48, cy - 10, 72, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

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
  const center = screenToWorld(viewW / 2, viewH / 2, cam, w, h);
  if (center) {
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 1.5;
    mctx.strokeRect(center.x * cw - 12, center.y * ch - 8, 24, 16);
  }
}
