// Interactive Pannable & Zoomable 104-Technology Tree Renderer

import { TECHS, TECH_MAP, TECH_BRANCHES } from '../../data/techs.js';
import { EPOCHS } from '../../data/epochs.js';

export class TechTreeView {
  constructor(containerEl, onSelectTech) {
    this.el = containerEl;
    this.onSelectTech = onSelectTech;
    this.panX = 20;
    this.panY = 20;
    this.zoom = 0.85;
    this.dragging = false;
    this.dragStart = { x: 0, y: 0, px: 0, py: 0 };
    this.bindEvents();
  }

  bindEvents() {
    this.el.addEventListener('mousedown', e => {
      if (e.target.closest('.tech-card')) return;
      this.dragging = true;
      this.dragStart = { x: e.clientX, y: e.clientY, px: this.panX, py: this.panY };
    });
    window.addEventListener('mousemove', e => {
      if (!this.dragging) return;
      this.panX = this.dragStart.px + (e.clientX - this.dragStart.x);
      this.panY = this.dragStart.py + (e.clientY - this.dragStart.y);
      this.applyTransform();
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    this.el.addEventListener('wheel', e => {
      e.preventDefault();
      this.zoom = Math.max(0.42, Math.min(1.3, this.zoom + (e.deltaY > 0 ? -0.07 : 0.07)));
      this.applyTransform();
    }, { passive: false });
  }

  applyTransform() {
    const stage = this.el.querySelector('.tech-stage');
    if (stage) {
      stage.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    }
  }

  render(nation, branchFilter = 'all') {
    const branchColors = Object.fromEntries(TECH_BRANCHES.map(b => [b.id, b.color]));
    const filtered = branchFilter === 'all' ? TECHS : TECHS.filter(t => t.branch === branchFilter);
    const idSet = new Set(filtered.map(t => t.id));

    // Build SVG dependency lines
    let linesSvg = '';
    for (const t of filtered) {
      for (const reqId of t.req) {
        if (!idSet.has(reqId)) continue;
        const r = TECH_MAP[reqId];
        if (!r) continue;
        const done = nation.techs.includes(reqId);
        const col = done ? '#5ae07c' : 'rgba(212,175,55,0.28)';
        linesSvg += `<line x1="${r.x + 100}" y1="${r.y + 34}" x2="${t.x}" y2="${t.y + 34}" stroke="${col}" stroke-width="${done ? 2.4 : 1.5}" />`;
      }
    }

    // Epoch column headers
    const headersHtml = EPOCHS.map(ep => `
      <div class="tech-epoch-col" style="left:${(ep.id - 1) * 440 + 40}px">
        <span>ЭПОХА ${ep.id}</span>
        <strong>${ep.name}</strong>
      </div>
    `).join('');

    // Tech node cards
    const cardsHtml = filtered.map(t => {
      const done = nation.techs.includes(t.id);
      const active = nation.currentTech === t.id;
      const reqMet = t.req.every(r => nation.techs.includes(r));
      const cls = done ? 'done' : active ? 'active' : reqMet ? 'avail' : 'locked';
      const bCol = branchColors[t.branch] || '#d4af37';
      const prog = active ? ` (${Math.round(nation.techProgress)}/${t.cost})` : '';
      return `
        <div class="tech-card ${cls}" data-tid="${t.id}" style="left:${t.x}px;top:${t.y}px;border-left:4px solid ${bCol}" title="${t.desc}">
          <div class="tc-title">${t.name}</div>
          <div class="tc-meta">Эп.${t.epoch} · 🔬 ${t.cost}${prog}</div>
          <div class="tc-desc">${t.desc}</div>
        </div>
      `;
    }).join('');

    this.el.innerHTML = `
      <div class="tech-stage" style="width:3680px;height:1580px;transform:translate(${this.panX}px,${this.panY}px) scale(${this.zoom})">
        ${headersHtml}
        <svg class="tech-svg" width="3680" height="1580">${linesSvg}</svg>
        ${cardsHtml}
      </div>
    `;

    this.el.querySelectorAll('.tech-card.avail').forEach(el => {
      el.onclick = () => this.onSelectTech(el.dataset.tid);
    });
  }
}
