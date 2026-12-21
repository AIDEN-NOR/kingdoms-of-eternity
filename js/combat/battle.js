// 2.5D Hex Tactical Combat Engine (All 52 Units across 8 Epochs, Terrain Modifiers, VFX, Auto-battle)

import { UNIT_MAP } from '../../data/units.js';
import { drawTacticalUnit } from '../engine/sprites.js';
import { getTechModifiers } from '../economy/economy.js';
import { SFX } from '../engine/audio.js';
import { ensureArmyGeneral, getGeneralModifiers, awardGeneralXP } from '../warfare/generals.js';
import { getLogisticsCombatMult, applyBattleFatigue } from '../warfare/logistics.js';
import { SIEGE_PROFILES } from '../warfare/siege.js';

export const B_COLS = 11;
export const B_ROWS = 7;

export const BTILE = {
  OPEN: 0,
  FOREST: 1,   // +25% defense cover
  HILLS: 2,    // +20% attack high ground
  RIVER: 3,    // 2x movement cost
  OBSTACLE: 4, // Impassable rock / ruins
  WALL: 5,     // Siege fortification wall (destructible)
  GATE: 6,     // Siege city gate (destructible)
  FORT: 7      // Fortress rampart (+35% defense)
};

const HEX_DIRS_EVEN = [[1,0],[0,-1],[-1,-1],[-1,0],[-1,1],[0,1]];
const HEX_DIRS_ODD  = [[1,0],[1,-1],[0,-1],[-1,0],[0,1],[1,1]];

function hexNeighbors(c, r) {
  return ((r & 1) ? HEX_DIRS_ODD : HEX_DIRS_EVEN).map(([dc, dr]) => [c + dc, r + dr]);
}
function hexDist(c1, r1, c2, r2) {
  const x1 = c1 - ((r1 - (r1 & 1)) >> 1), z1 = r1, y1 = -x1 - z1;
  const x2 = c2 - ((r2 - (r2 & 1)) >> 1), z2 = r2, y2 = -x2 - z2;
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
}
function hexToPx(c, r, size, yScale, ox, oy) {
  const w = Math.sqrt(3) * size;
  return { x: ox + w * (c + 0.5 * (r & 1)), y: oy + (size * 1.5 * r) * yScale };
}
function drawHex(ctx, cx, cy, size, yScale) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const vx = cx + size * Math.cos(a), vy = cy + size * Math.sin(a) * yScale;
    if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
}

let battleBgImg = null;
const imgLoader = new Image();
imgLoader.onload = () => { battleBgImg = imgLoader; };
imgLoader.src = './assets/art/battle_bg.jpg';

let uidSeq = 1;

export class TacticalBattle {
  constructor(opts) {
    // opts: { state, playerNation, playerArmy, enemyNation, enemyStacks, context, onEnd }
    this.state = opts.state;
    this.playerNation = opts.playerNation;
    this.playerArmy = opts.playerArmy || null;
    this.enemyNation = opts.enemyNation || null;
    this.enemyArmy = opts.enemyArmy || null;
    this.context = opts.context;
    this.onEnd = opts.onEnd;
    this.isSiege = opts.context?.type === 'siege';
    this.isNaval = opts.context?.type === 'naval';
    this.wallHp = this.isSiege ? (opts.context?.city?.wallHp ?? 300) : 0;
    this.gateHp = this.isSiege ? (opts.context?.city?.gateHp ?? 180) : 0;
    this.maxWallHp = this.wallHp;
    this.maxGateHp = this.gateHp;

    this.pGenMods = this.playerArmy ? getGeneralModifiers(ensureArmyGeneral(this.playerArmy)) : { atkMult: 1, defMult: 1, siegeMult: 1, moraleBonus: 0 };
    this.eGenMods = this.enemyArmy ? getGeneralModifiers(ensureArmyGeneral(this.enemyArmy)) : { atkMult: 1, defMult: 1, siegeMult: 1, moraleBonus: 0 };
    this.pLogMult = this.playerArmy ? getLogisticsCombatMult(this.playerArmy) : 1;
    this.eLogMult = this.enemyArmy ? getLogisticsCombatMult(this.enemyArmy) : 1;

    this.round = 1;
    this.autoBattle = false;
    this.busy = false;
    this.finished = false;
    this.hoverHex = null;
    this.vfx = [];
    this.floats = [];
    this.log = ['Сражение началось! Используйте рельеф: леса дают укрытие, холмы — бонус к атаке.'];

    // Generate tactical terrain (forest cover, hills high-ground, river crossing, obstacles, or siege walls)
    this.grid = Array.from({ length: B_ROWS }, () => Array(B_COLS).fill(BTILE.OPEN));
    if (this.isSiege) {
      for (let r = 0; r < B_ROWS; r++) {
        this.grid[r][7] = r === 3 ? BTILE.GATE : BTILE.WALL;
        if (r === 1 || r === 5) this.grid[r][8] = BTILE.FORT;
      }
      this.log.unshift('Осада города! Используйте осадные орудия для пролома стен и ворот.');
    } else if (this.isNaval) {
      for (let r = 0; r < B_ROWS; r++) {
        for (let c = 2; c <= 8; c++) this.grid[r][c] = BTILE.RIVER;
      }
      this.log.unshift('Морское сражение! Флот и авиация получают преимущество на воде.');
    } else {
      for (let r = 0; r < B_ROWS; r++) {
        for (let c = 3; c <= 7; c++) {
          const rn = Math.random();
          if (rn < 0.14) this.grid[r][c] = BTILE.FOREST;
          else if (rn < 0.26) this.grid[r][c] = BTILE.HILLS;
          else if (rn < 0.34) this.grid[r][c] = BTILE.RIVER;
          else if (rn < 0.40 && c >= 4 && c <= 6) this.grid[r][c] = BTILE.OBSTACLE;
        }
      }
    }

    const pMods = getTechModifiers(this.playerNation);
    const eMods = this.enemyNation ? getTechModifiers(this.enemyNation) : { atkMult: 1, defBonus: 0 };

    this.units = [];
    const leftSlots = [[1, 1], [1, 3], [1, 5], [2, 2], [2, 4]];
    opts.playerStacks.slice(0, 5).forEach((s, i) => {
      if (s.count <= 0) return;
      const [c, r] = leftSlots[i];
      this.grid[r][c] = BTILE.OPEN;
      this.units.push(this.makeStack(s, 'player', c, r, pMods));
    });

    const rightSlots = [[9, 1], [9, 3], [9, 5], [8, 2], [8, 4]];
    opts.enemyStacks.slice(0, 5).forEach((s, i) => {
      if (s.count <= 0) return;
      const [c, r] = rightSlots[i];
      this.grid[r][c] = BTILE.OPEN;
      this.units.push(this.makeStack(s, 'enemy', c, r, eMods));
    });

    this.queue = [];
    this.activeUnit = null;
    this.reachable = new Map();
    this.onStateChange = null;

    this.buildRoundQueue();
    this.nextTurn();
  }

  makeStack(slot, side, c, r, mods) {
    const def = UNIT_MAP[slot.unitId] || UNIT_MAP.spearman;
    const gMods = side === 'player' ? this.pGenMods : this.eGenMods;
    const logMult = side === 'player' ? this.pLogMult : this.eLogMult;
    return {
      uid: uidSeq++,
      unitId: def.id,
      side,
      c, r,
      px: 0, py: 0,
      count: slot.count,
      startCount: slot.count,
      hp: def.hp,
      maxHp: def.hp,
      atk: Math.max(1, Math.round(def.atk * (mods.atkMult || 1) * (gMods.atkMult || 1) * logMult)),
      def: Math.round((def.def + Math.round((mods.defBonus || 0) * 0.2)) * (gMods.defMult || 1)),
      spd: def.spd,
      range: def.range,
      morale: Math.min(120, 100 + (gMods.moraleBonus || 0)),
      retaliated: false,
      moved: false,
      defending: false,
      hitFlash: 0
    };
  }

  getLayout(W, H) {
    const size = Math.min(W / 21, H / 11.4);
    const yScale = 0.64;
    const gridW = Math.sqrt(3) * size * B_COLS;
    const gridH = size * 1.5 * (B_ROWS - 1) * yScale;
    return { size, yScale, ox: (W - gridW) / 2 + size * 0.7, oy: (H - gridH) / 2 + size * 0.35 };
  }

  unitAt(c, r) {
    return this.units.find(u => u.count > 0 && u.c === c && u.r === r);
  }

  buildRoundQueue() {
    this.units.forEach(u => { u.retaliated = false; u.moved = false; u.defending = false; });
    this.queue = this.units.filter(u => u.count > 0).sort((a, b) => b.spd - a.spd || (a.side === 'player' ? -1 : 1));
  }

  computeReachable(u) {
    if (!u || u.moved) return new Map();
    const def = UNIT_MAP[u.unitId];
    const isAir = def.domain === 'air';
    const dist = new Map([[`${u.c},${u.r}`, 0]]);
    const pq = [{ c: u.c, r: u.r, d: 0 }];
    while (pq.length) {
      pq.sort((a, b) => a.d - b.d);
      const cur = pq.shift();
      for (const [nc, nr] of hexNeighbors(cur.c, cur.r)) {
        if (nc < 0 || nr < 0 || nc >= B_COLS || nr >= B_ROWS) continue;
        if (this.unitAt(nc, nr)) continue;
        const tile = this.grid[nr][nc];
        if ((tile === BTILE.OBSTACLE || tile === BTILE.WALL || tile === BTILE.GATE) && !isAir) continue;
        const cost = (tile === BTILE.RIVER && !isAir && def.domain !== 'sea') ? 2 : 1;
        const nd = cur.d + cost;
        if (nd > u.spd) continue;
        const k = `${nc},${nr}`;
        if (nd < (dist.get(k) ?? Infinity)) {
          dist.set(k, nd);
          pq.push({ c: nc, r: nr, d: nd });
        }
      }
    }
    dist.delete(`${u.c},${u.r}`);
    return dist;
  }

  canAttack(att, targ) {
    if (!att || !targ || targ.count <= 0 || att.side === targ.side) return false;
    return hexDist(att.c, att.r, targ.c, targ.r) <= att.range;
  }

  nextTurn() {
    if (this.checkVictory()) return;
    while (this.queue.length && this.queue[0].count <= 0) this.queue.shift();
    if (!this.queue.length) {
      this.round++;
      this.buildRoundQueue();
    }
    this.activeUnit = this.queue.shift();
    if (!this.activeUnit || this.activeUnit.count <= 0) { this.checkVictory(); return; }
    this.reachable = this.computeReachable(this.activeUnit);
    if (this.onStateChange) this.onStateChange(this);

    if (this.activeUnit.side === 'enemy' || this.autoBattle) {
      this.busy = true;
      setTimeout(() => this.runAI(this.activeUnit), 360);
    }
  }

  calcDamage(att, targ) {
    const aTile = this.grid[att.r][att.c];
    const tTile = this.grid[targ.r][targ.c];
    const aDef = UNIT_MAP[att.unitId];
    let atk = att.atk * (aTile === BTILE.HILLS ? 1.2 : 1);
    if (this.isNaval && aDef?.domain === 'sea') atk *= 1.25;

    // Flanking / encirclement bonus (+25% if 2+ opposing units surround target)
    const adjacentAttackers = hexNeighbors(targ.c, targ.r)
      .map(([nc, nr]) => this.unitAt(nc, nr))
      .filter(u => u && u.side === att.side).length;
    if (adjacentAttackers >= 2) atk *= 1.25;

    let def = targ.def * (tTile === BTILE.FOREST ? 1.25 : 1) * (tTile === BTILE.FORT ? 1.35 : 1) * (targ.defending ? 1.35 : 1);
    const ratio = Math.max(0.45, Math.min(2.6, 1 + (atk - def) * 0.045));
    return Math.max(2, Math.round((atk * 0.65) * att.count * ratio * (0.9 + Math.random() * 0.2)));
  }

  /** Siege wall/gate breach attack from siege engines */
  attackFortification(att, c, r) {
    const tile = this.grid[r]?.[c];
    if (tile !== BTILE.WALL && tile !== BTILE.GATE) return 0;
    const def = UNIT_MAP[att.unitId];
    const prof = SIEGE_PROFILES[def.id];
    const gMods = att.side === 'player' ? this.pGenMods : this.eGenMods;
    const mult = tile === BTILE.GATE ? (prof?.gateMult || 1.2) : (prof?.wallMult || 1.0);
    const dmg = Math.max(12, Math.round(att.atk * att.count * 0.55 * mult * (gMods.siegeMult || 1)));
    if (tile === BTILE.GATE) {
      this.gateHp = Math.max(0, this.gateHp - dmg);
      if (this.gateHp <= 0) { this.grid[r][c] = BTILE.OPEN; this.log.unshift('Ворота проломлены!'); }
    } else {
      this.wallHp = Math.max(0, this.wallHp - dmg);
      if (this.wallHp <= 0) { this.grid[r][c] = BTILE.OPEN; this.log.unshift('Крепостная стена разрушена!'); }
    }
    this.vfx.push({ kind: 'boom', c, r, color: '#ff8a3a', age: 0, maxAge: 0.65 });
    this.floats.push({ c, r, text: `-${dmg} 🧱`, color: '#ff9452', age: 0, maxAge: 1.2 });
    return dmg;
  }

  applyDamage(targ, dmg, color = '#ffe58f') {
    let total = (targ.count - 1) * targ.maxHp + targ.hp - dmg;
    const prev = targ.count;
    if (total <= 0) { targ.count = 0; targ.hp = 0; }
    else {
      targ.count = Math.ceil(total / targ.maxHp);
      targ.hp = total - (targ.count - 1) * targ.maxHp;
    }
    targ.hitFlash = 1;
    this.floats.push({ c: targ.c, r: targ.r, text: `-${dmg}`, color, age: 0, maxAge: 1.2 });
    return prev - targ.count;
  }

  performAttack(att, targ) {
    const def = UNIT_MAP[att.unitId];
    const dmg = this.calcDamage(att, targ);
    const isAoE = def.role === 'siege' || def.ability.includes('AoE');

    if (def.epoch >= 8 || def.id === 'orbital_laser') {
      this.vfx.push({ kind: 'beam', c: targ.c, r: targ.r, color: '#ffe57f', age: 0, maxAge: 0.75 });
      SFX.laser();
    } else if (isAoE) {
      this.vfx.push({ kind: 'boom', c: targ.c, r: targ.r, color: '#ff6a2b', age: 0, maxAge: 0.6 });
      SFX.cannon();
    } else if (att.range > 1) {
      this.vfx.push({ kind: 'proj', c: targ.c, r: targ.r, fc: att.c, fr: att.r, color: '#ffe08a', age: 0, maxAge: 0.35 });
      SFX.shot();
    } else {
      this.vfx.push({ kind: 'slash', c: targ.c, r: targ.r, color: '#fff', age: 0, maxAge: 0.35 });
      SFX.sword();
    }

    const lost = this.applyDamage(targ, dmg);
    this.log.unshift(`${def.name} (${att.count}) наносит ${dmg} урона по ${UNIT_MAP[targ.unitId].name}${lost ? ` (-${lost})` : ''}.`);

    if (isAoE) {
      for (const [nc, nr] of hexNeighbors(targ.c, targ.r)) {
        const u2 = this.unitAt(nc, nr);
        if (u2 && u2.side !== att.side) {
          this.applyDamage(u2, Math.round(dmg * 0.55), '#ff9452');
        }
      }
    }

    // Melee retaliation
    if (att.range === 1 && targ.count > 0 && !targ.retaliated && hexDist(att.c, att.r, targ.c, targ.r) === 1) {
      targ.retaliated = true;
      setTimeout(() => {
        if (this.finished || att.count <= 0 || targ.count <= 0) return;
        const rDmg = Math.round(this.calcDamage(targ, att) * 0.75);
        this.applyDamage(att, rDmg, '#ff8573');
        SFX.sword();
        if (this.onStateChange) this.onStateChange(this);
        setTimeout(() => { this.busy = false; this.nextTurn(); }, 280);
      }, 240);
      return;
    }

    if (this.onStateChange) this.onStateChange(this);
    setTimeout(() => { this.busy = false; this.nextTurn(); }, 340);
  }

  handleClick(c, r) {
    if (this.busy || this.finished || !this.activeUnit || this.activeUnit.side !== 'player') return;
    const u = this.activeUnit;
    const clicked = this.unitAt(c, r);

    if (clicked && clicked.side === 'enemy') {
      if (this.canAttack(u, clicked)) {
        this.busy = true;
        this.performAttack(u, clicked);
        return;
      }
      // Melee move-and-attack
      if (u.range === 1 && !u.moved) {
        for (const [nc, nr] of hexNeighbors(c, r)) {
          if (this.reachable.has(`${nc},${nr}`)) {
            this.busy = true;
            u.c = nc; u.r = nr; u.moved = true;
            setTimeout(() => this.performAttack(u, clicked), 200);
            return;
          }
        }
      }
      return;
    }

    if (!clicked && this.reachable.has(`${c},${r}`)) {
      u.c = c; u.r = r; u.moved = true;
      this.reachable = new Map();
      SFX.click();
      const anyTarget = this.units.some(e => e.side === 'enemy' && e.count > 0 && this.canAttack(u, e));
      if (this.onStateChange) this.onStateChange(this);
      if (!anyTarget) {
        this.busy = true;
        setTimeout(() => { this.busy = false; this.nextTurn(); }, 180);
      }
    }
  }

  defend() {
    if (this.busy || !this.activeUnit || this.activeUnit.side !== 'player') return;
    this.activeUnit.defending = true;
    this.log.unshift(`${UNIT_MAP[this.activeUnit.unitId].name} переходит в глухую оборону (+35% защ).`);
    this.nextTurn();
  }

  wait() {
    if (this.busy || !this.activeUnit || this.activeUnit.side !== 'player') return;
    this.queue.push(this.activeUnit);
    this.nextTurn();
  }

  runAI(u) {
    if (this.finished || u.count <= 0) { this.busy = false; return; }
    const foes = this.units.filter(x => x.side !== u.side && x.count > 0);
    if (!foes.length) { this.busy = false; this.checkVictory(); return; }
    foes.sort((a, b) => hexDist(u.c, u.r, a.c, a.r) - hexDist(u.c, u.r, b.c, b.r));
    const targ = foes[0];
    if (this.canAttack(u, targ)) { this.performAttack(u, targ); return; }

    const reach = this.computeReachable(u);
    let best = null, bestD = hexDist(u.c, u.r, targ.c, targ.r);
    for (const [k] of reach) {
      const [c, r] = k.split(',').map(Number);
      const d = hexDist(c, r, targ.c, targ.r);
      if (d < bestD) { bestD = d; best = { c, r }; }
    }
    if (best) {
      u.c = best.c; u.r = best.r; u.moved = true;
      if (this.canAttack(u, targ)) { setTimeout(() => this.performAttack(u, targ), 200); return; }
    }
    if (this.onStateChange) this.onStateChange(this);
    setTimeout(() => { this.busy = false; this.nextTurn(); }, 220);
  }

  checkVictory() {
    if (this.finished) return true;
    const pAlive = this.units.some(u => u.side === 'player' && u.count > 0);
    const eAlive = this.units.some(u => u.side === 'enemy' && u.count > 0);
    if (!pAlive || !eAlive) {
      this.finished = true;
      const win = pAlive && !eAlive;
      const survivors = this.units.filter(u => u.side === 'player' && u.count > 0).map(u => ({ unitId: u.unitId, count: u.count }));
      if (win) SFX.victory(); else SFX.defeat();
      setTimeout(() => this.onEnd({ win, survivors, context: this.context }), 550);
      return true;
    }
    return false;
  }

  screenToHex(px, py, W, H) {
    const { size, yScale, ox, oy } = this.getLayout(W, H);
    const ly = (py - oy) / yScale, lx = px - ox;
    const ar = Math.round(ly / (size * 1.5));
    const w = Math.sqrt(3) * size;
    const ac = Math.round(lx / w - 0.5 * (ar & 1));
    let best = null, bestD = Infinity;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const c = ac + dc, r = ar + dr;
        if (c < 0 || r < 0 || c >= B_COLS || r >= B_ROWS) continue;
        const p = hexToPx(c, r, size, yScale, ox, oy);
        const d = (px - p.x) ** 2 + ((py - p.y) / yScale) ** 2;
        if (d < bestD && d <= size * size * 0.92) { bestD = d; best = { c, r }; }
      }
    }
    return best;
  }

  render(ctx, dt, t) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const { size, yScale, ox, oy } = this.getLayout(W, H);

    ctx.fillStyle = '#0c0b0f';
    ctx.fillRect(0, 0, W, H);
    if (battleBgImg) {
      const sc = Math.max(W / battleBgImg.width, H / battleBgImg.height);
      const dw = battleBgImg.width * sc, dh = battleBgImg.height * sc;
      ctx.drawImage(battleBgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.fillStyle = 'rgba(10, 9, 13, 0.30)';
      ctx.fillRect(0, 0, W, H);
    }

    // Draw Hex Tactical Grid with Terrain Types
    for (let r = 0; r < B_ROWS; r++) {
      for (let c = 0; c < B_COLS; c++) {
        const { x, y } = hexToPx(c, r, size, yScale, ox, oy);
        const tile = this.grid[r][c];
        drawHex(ctx, x, y, size - 1.5, yScale);

        if (tile === BTILE.FOREST) ctx.fillStyle = 'rgba(38, 92, 46, 0.42)';
        else if (tile === BTILE.HILLS) ctx.fillStyle = 'rgba(138, 114, 62, 0.38)';
        else if (tile === BTILE.RIVER) ctx.fillStyle = 'rgba(38, 118, 168, 0.44)';
        else if (tile === BTILE.OBSTACLE) ctx.fillStyle = 'rgba(20, 18, 22, 0.65)';
        else ctx.fillStyle = 'rgba(18, 16, 16, 0.14)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(225, 212, 185, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (this.activeUnit?.side === 'player' && this.reachable.has(`${c},${r}`)) {
          ctx.fillStyle = 'rgba(90, 225, 245, 0.18)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(90, 225, 245, 0.68)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        if (this.hoverHex && this.hoverHex.c === c && this.hoverHex.r === r) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
      }
    }

    // Draw units sorted by Y
    const scale = Math.max(0.75, size / 44);
    const alive = this.units.filter(u => u.count > 0);
    for (const u of alive) {
      const p = hexToPx(u.c, u.r, size, yScale, ox, oy);
      if (u.px === 0 && u.py === 0) { u.px = p.x; u.py = p.y; }
      u.px += (p.x - u.px) * Math.min(1, dt * 11);
      u.py += (p.y - u.py) * Math.min(1, dt * 11);
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 3.5);
    }
    alive.sort((a, b) => a.py - b.py);
    for (const u of alive) {
      const isAct = this.activeUnit && this.activeUnit.uid === u.uid;
      const isTarg = this.activeUnit?.side === 'player' && u.side === 'enemy' && this.canAttack(this.activeUnit, u);
      drawTacticalUnit(ctx, u, u.px, u.py, scale, t, isAct, isTarg);
    }

    // VFX
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      const v = this.vfx[i];
      v.age += dt;
      if (v.age >= v.maxAge) { this.vfx.splice(i, 1); continue; }
      const p = v.age / v.maxAge;
      const pos = hexToPx(v.c, v.r, size, yScale, ox, oy);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (v.kind === 'beam') {
        const bw = (26 + (1 - p) * 20) * scale;
        ctx.globalAlpha = Math.sin(p * Math.PI);
        ctx.fillStyle = v.color;
        ctx.fillRect(pos.x - bw * 0.5, 0, bw, pos.y + 8);
      } else if (v.kind === 'boom') {
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = v.color;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - 12, (16 + p * 48) * scale, 0, Math.PI * 2); ctx.fill();
      } else if (v.kind === 'proj') {
        const fp = hexToPx(v.fc, v.fr, size, yScale, ox, oy);
        const cx = fp.x + (pos.x - fp.x) * p, cy = fp.y - 20 + (pos.y - fp.y) * p - Math.sin(p * Math.PI) * 24;
        ctx.fillStyle = v.color;
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = v.color; ctx.lineWidth = 4 * (1 - p);
        ctx.beginPath(); ctx.arc(pos.x, pos.y - 22, 22 * scale, -0.7, 1.4); ctx.stroke();
      }
      ctx.restore();
    }

    // Floating damage numbers
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.age += dt;
      if (f.age >= f.maxAge) { this.floats.splice(i, 1); continue; }
      const p = f.age / f.maxAge;
      const pos = hexToPx(f.c, f.r, size, yScale, ox, oy);
      ctx.save();
      ctx.globalAlpha = 1 - p * p;
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#000';
      ctx.strokeText(f.text, pos.x, pos.y - 48 * scale - p * 34);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, pos.x, pos.y - 48 * scale - p * 34);
      ctx.restore();
    }
  }
}
