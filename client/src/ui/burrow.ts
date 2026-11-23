// Hearthwood: your burrow under the great oak. A single-screen room that fills up as you learn:
// every neighbour you help, grump you befriend, glade you find and shrine you medal at gives you a
// piece. Tap a spot to choose what goes there. Befriended neighbours drop by for a visit.
// Spec: docs/implementation-specs/003-hearthwood-helping.md section 8.
import { layer, closeLayer, esc } from './overlay';
import { saveState, type SaveState } from '../game/state';
import { ROOM_SLOTS, DECOR, DECOR_BY_ID, ownedDecor, ownsDecor, placeDecor, placedCount, WELL_RESTED_MIN, WELL_RESTED_ANSWERS } from '../game/decor';
import { drawDecor, decorIcon } from '../art/decor';
import { critterPortrait } from '../art/critters';
import { sheetImage, scarfColour } from '../game/look';
import { regions } from '../content';

const W = 160, H = 100;
/** where each spot sits in the room (art units) and how big it is drawn */
const SPOT: Record<string, { x: number; y: number; k: number }> = {
  'wall-1': { x: 6, y: 10, k: 1 }, 'wall-2': { x: 28, y: 10, k: 1 }, 'wall-3': { x: 100, y: 10, k: 1 },
  window: { x: 66, y: 6, k: 1 },
  'mantel-1': { x: 124, y: 20, k: 1 }, 'mantel-2': { x: 140, y: 20, k: 1 },
  'floor-l': { x: 4, y: 54, k: 2 }, 'floor-r': { x: 86, y: 54, k: 2 },
  rug: { x: 44, y: 70, k: 2 }, table: { x: 125, y: 66, k: 1 },
  'garden-1': { x: 50, y: 24, k: 1 }, 'garden-2': { x: 66, y: 24, k: 1 }, 'garden-3': { x: 82, y: 24, k: 1 },
};
const SKY: Record<string, [string, string]> = {
  'hw-hollow': ['#cfe6ec', '#a8c88a'], 'hw-meadow': ['#f8e2bc', '#c8c070'], 'hw-roots': ['#3a2a1e', '#8a6a48'], 'hw-heights': ['#bcd6ee', '#b4cc96'],
};
const VISIT_LINES = ['"I brought you a crumb of cake."', '"What a cosy room!"', '"I hope I\'m not too early."', '"Tell me what you learned today."', '"Your kettle sounds happy."', '"I could stay here all afternoon."'];

/** a befriended neighbour's first frame (16 px) from its monster sheet */
function critterFrame(id: string): HTMLCanvasElement | null {
  const img = sheetImage('mon:' + id);
  if (!img) return null;
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  c.getContext('2d')!.drawImage(img, 0, 0, 16, 16, 0, 0, 16, 16);
  return c;
}

export function openBurrow(s: SaveState): Promise<void> {
  return new Promise(resolve => {
    const friends = regions.flatMap(r => r.quests).filter(q => q.critter && s.quests[q.id]?.cleared);
    const visitors = [...friends].sort(() => Math.random() - 0.5).slice(0, 2).map(q => ({ q, line: VISIT_LINES[Math.floor(Math.random() * VISIT_LINES.length)], frame: critterFrame(q.critter!) }));
    const el = layer(`<div class="panel burrow">
        <div class="title">Your burrow</div>
        <div class="subtitle">Under the great oak · tap a spot to choose what goes there</div>
        <div class="room"><canvas width="${W}" height="${H}"></canvas><div class="spots"></div></div>
        <div class="visits"></div>
        <div class="pick"></div>
        <p class="meta counts"></p>
        <div class="row" style="margin-top:10px"><button class="btn primary done"><span class="kbd">Esc</span>Back to the Hollow</button></div>
      </div>`);
    const canvas = el.querySelector('canvas')!;
    const g = canvas.getContext('2d')!; g.imageSmoothingEnabled = false;
    const spots = el.querySelector('.spots') as HTMLElement;
    const pick = el.querySelector('.pick') as HTMLElement;
    const medal = (id: string) => { const shrine = DECOR_BY_ID[id]?.from; return Math.max(1, s.minis[shrine]?.medal ?? 1); };
    let open: string | null = null;

    function draw() {
      const [sky, ground] = SKY[s.region ?? 'hw-hollow'] ?? SKY['hw-hollow'];
      g.clearRect(0, 0, W, H);
      // wall, wallpaper stripes, skirting
      g.fillStyle = '#efe2c4'; g.fillRect(0, 0, W, 60);
      g.fillStyle = '#e6d6b2'; for (let x = 0; x < W; x += 8) g.fillRect(x, 0, 3, 58);
      g.fillStyle = '#8a6440'; g.fillRect(0, 56, W, 4);
      // the window: the realm you're in
      g.fillStyle = '#6a4a30'; g.fillRect(48, 4, 52, 40);
      g.fillStyle = sky; g.fillRect(50, 6, 48, 30); g.fillStyle = ground; g.fillRect(50, 36, 48, 6);
      g.fillStyle = '#6a4a30'; g.fillRect(73, 6, 2, 36); g.fillRect(50, 20, 48, 2);
      // fireplace with the mantel
      g.fillStyle = '#9a8a7a'; g.fillRect(120, 36, 38, 22); g.fillStyle = '#3a2a20'; g.fillRect(128, 42, 22, 16);
      g.fillStyle = '#f0a040'; g.fillRect(134, 50, 10, 6); g.fillStyle = '#f8d870'; g.fillRect(137, 48, 4, 6);
      g.fillStyle = '#7a5a3a'; g.fillRect(118, 34, 42, 3);
      // floor boards
      g.fillStyle = '#b08a5a'; g.fillRect(0, 60, W, 40);
      g.fillStyle = '#9a7648'; for (let y = 64; y < H; y += 6) g.fillRect(0, y, W, 1);
      // the little table
      g.fillStyle = '#8a6440'; g.fillRect(120, 80, 26, 3); g.fillRect(122, 83, 2, 14); g.fillRect(142, 83, 2, 14);
      // pieces in their spots
      const placed = s.burrow?.placed ?? {};
      for (const r of ROOM_SLOTS) {
        const id = placed[r.id], p = SPOT[r.id];
        if (!id || !ownsDecor(s, id) || DECOR_BY_ID[id]?.slot !== r.slot) continue;
        drawDecor(g, id, p.x, p.y, p.k, DECOR_BY_ID[id].slot === 'garden' ? medal(id) : 3);
      }
      // you: in the armchair if it's in the room, else on the rug
      const chair = Object.entries(placed).find(([, v]) => v.startsWith('armchair'))?.[0];
      const me = new Image();
      me.onload = () => {
        const at = chair && SPOT[chair] ? { x: SPOT[chair].x + 7, y: SPOT[chair].y + 3 } : { x: 62, y: 66 };
        g.drawImage(me, at.x, at.y, 18, 18);
        // friends who dropped by sit on the floor
        visitors.forEach((v, i) => { if (v.frame) g.drawImage(v.frame, 104 - i * 18 + (chair === 'floor-r' ? -36 : 0), 80, 16, 16); });
      };
      me.src = critterPortrait(s.critter ?? 'fox', scarfColour(s), 1);
    }

    function renderSpots() {
      const scale = canvas.clientWidth / W || 4;
      const placed = s.burrow?.placed ?? {};
      spots.innerHTML = ROOM_SLOTS.map(r => {
        const p = SPOT[r.id], size = 16 * p.k * scale;
        const empty = !placed[r.id];
        return `<button class="spot ${empty ? 'empty' : ''} ${open === r.id ? 'on' : ''}" data-spot="${r.id}" title="${esc(r.label)}" style="left:${p.x * scale}px;top:${p.y * scale}px;width:${size}px;height:${size}px">${empty ? '+' : ''}</button>`;
      }).join('');
      spots.querySelectorAll<HTMLButtonElement>('[data-spot]').forEach(b => b.onclick = () => { open = open === b.dataset.spot ? null : b.dataset.spot!; renderPick(); renderSpots(); });
    }

    function renderPick() {
      if (!open) { pick.innerHTML = ''; return; }
      const spot = ROOM_SLOTS.find(r => r.id === open)!;
      const fits = ownedDecor(s).filter(d => d.slot === spot.slot);
      const missing = DECOR.filter(d => d.slot === spot.slot && !d.gold && !ownsDecor(s, d.id)).length;
      pick.innerHTML = `<div class="sect"><h4>${esc(spot.label)}</h4>
        <div class="decor-list">${fits.map(d => `<button class="btn decor ${s.burrow?.placed[open!] === d.id ? 'primary' : ''}" data-id="${d.id}" title="${esc(d.line)}"><img src="${decorIcon(d.id, 2, d.slot === 'garden' ? medal(d.id) : 3)}" alt=""> ${esc(d.name)}</button>`).join('') || '<span class="meta">Nothing for this spot yet.</span>'}
        ${s.burrow?.placed[open] ? '<button class="btn" data-id="">Clear this spot</button>' : ''}</div>
        ${missing ? `<div class="meta" style="margin-top:6px">${missing} more ${missing === 1 ? 'piece fits' : 'pieces fit'} here. Help neighbours, befriend grumps, find glades and earn shrine medals to collect them.</div>` : ''}</div>`;
      pick.querySelectorAll<HTMLButtonElement>('[data-id]').forEach(b => b.onclick = () => {
        placeDecor(s, open!, b.dataset.id || null);
        saveState(s);
        draw(); renderPick(); renderSpots(); renderCounts();
      });
    }

    function renderCounts() {
      const own = ownedDecor(s).length, all = DECOR.length, n = placedCount(s);
      el.querySelector('.counts')!.innerHTML = `${own} of ${all} pieces collected · ${n} of ${ROOM_SLOTS.length} spots filled.
        ${n >= WELL_RESTED_MIN ? `<span class="gold">Cosy enough: rest at the hearth and you wake up well rested (+10% embers for ${WELL_RESTED_ANSWERS} right answers).</span>` : `Fill ${WELL_RESTED_MIN} spots, then rest at the hearth to wake up well rested.`}`;
    }

    el.querySelector('.visits')!.innerHTML = visitors.length
      ? visitors.map(v => `<div class="meta"><b>${esc(v.q.enemy.split(',')[0])}</b> dropped by: ${esc(v.line)}</div>`).join('')
      : '<div class="meta">It\'s quiet today. Friends you help will drop by.</div>';
    draw(); renderCounts();
    requestAnimationFrame(renderSpots);
    const onResize = () => renderSpots();
    window.addEventListener('resize', onResize);
    const finish = () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onResize); closeLayer(el); resolve(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
    window.addEventListener('keydown', onKey, true);
    (el.querySelector('.done') as HTMLButtonElement).onclick = finish;
  });
}
