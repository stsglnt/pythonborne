// Character screen (Souls-style): rotating preview, wardrobe (purely visual) and stats.

import { regions, regionById, cosy } from '../content';
import { HF } from '../art/hero';
import { CHARMS } from '../content/npcs';
import { AMULETS } from '../content/amulets';
import { accessoryImg } from '../art/accessories';
import { gearList } from '../game/gear';
import { SLOTS, PRESETS, CHEST, currentLook, isUnlocked, previewItem, scarfColour, type Slot } from '../game/look';
import { CRITTERS, critterPortrait } from '../art/critters';
import { pathWeapons, weaponUnlocked, wielded, weaponIcon } from '../game/weapons';
import { keyItemsFor } from '../content/keyitems';
import { keyItemImg } from '../art/accessories';
import { type SaveState, maxHp, mastery, bossDamage, levelCost, saveState, wears, charmSlots, toggleCharm, rankTitle, landsCleared, amuletSlots, wornCharms, wornAmulets, hasAmulet, toggleAmulet, pendingSlots, pickSlot } from '../game/state';
import { layer, closeLayer, esc } from './overlay';
import { weaponName } from './forge';

const DIRS = [{ name: 'Front', f: 0 }, { name: 'Right', f: 4 }, { name: 'Back', f: 2 }, { name: 'Left', f: 6 }];

/** gear that is drawn in the world and can be hidden: [label when shown, label when hidden] */
const SHOWABLE: Record<string, [string, string]> = {
  'pack-mule': ['leave at camp', 'bring along'], satchel: ['hide', 'show'], 'try-shield': ['hide', 'show'],
  // the Blueprint Path's pets
  'pet-memo': ['leave at camp', 'bring along'], 'pet-quill': ['leave at camp', 'bring along'], 'pet-brick': ['leave at camp', 'bring along'],
};

export function openCharacter(s: SaveState, heroCanvas: () => HTMLCanvasElement, applyLook: () => void): Promise<void> {
  return new Promise(resolve => {
    const region = regionById(s.region ?? 'python-core') ?? regions[0];
    const campIds = regions[0].quests.map(q => q.id); // Crown of Mastery = all Python Core camps
    let slot: Slot = 'head';
    let dir = 0;
    let hover: string | null = null;
    // Hearthwood: you are an animal; the wardrobe is your animal and your scarf
    const fw = s.path === 'forest';
    let fslot: 'animal' | 'scarf' = 'animal';
    // Pythonborne: the Weapon slot picks the look of your swing (game/weapons.ts)
    let weaponMode = false;
    const SCARVES = CHEST.filter(c => c.path === 'forest');

    const el = layer(`<div class="panel char">
      <div class="row" style="justify-content:space-between;align-items:baseline">
        <div><div class="title">Character</div><div class="subtitle" style="margin-bottom:6px">${esc(rankTitle(landsCleared(s), s.path))} · walking ${s.path === 'forest' ? 'Hearthwood, on the way to software engineer' : s.path === 'llm' ? 'the Neon Path of the AI engineer' : s.path === 'sd' ? 'the Blueprint Path of the system designer' : s.path === 'angular' ? 'the Angular Path of the Full-Stack' : 'the Python Path of the Full-Stack'}</div></div>
        <button class="btn close"><span class="kbd">Esc</span>Close</button>
      </div>
      <div class="char-grid">
        <div class="char-col">
          <div class="char-stage"><canvas class="char-preview" width="192" height="192"></canvas></div>
          <div class="row" style="justify-content:center;gap:6px;margin-top:8px">
            <button class="btn rot" data-d="-1"><span class="kbd">←</span></button>
            <span class="meta dirName" style="min-width:48px;text-align:center"></span>
            <button class="btn rot" data-d="1"><span class="kbd">→</span></button>
          </div>
          <div class="sect"><h4>Appearance</h4><div class="slots" data-group="Body"></div></div>
          <div class="sect"><h4>Equipment</h4><div class="slots" data-group="Gear"></div></div>
          <div class="sect"><h4>Presets</h4><div class="presets" style="display:flex;flex-wrap:wrap;gap:4px"></div></div>
        </div>
        <div class="char-col">
          <div class="sect"><h4 class="slotTitle"></h4><div class="tiles"></div></div>
          <div class="desc"></div>
        </div>
        <div class="char-col stats"></div>
      </div>
    </div>`);

    const $ = <T extends HTMLElement>(q: string) => el.querySelector(q) as T;
    const pv = $<HTMLCanvasElement>('.char-preview');
    const pctx = pv.getContext('2d')!;
    pctx.imageSmoothingEnabled = false;
    let walk = 0;
    const timer = window.setInterval(() => { walk ^= 1; drawPreview(); }, 420);

    function drawPreview() {
      pctx.clearRect(0, 0, 192, 192);
      // pedestal
      pctx.fillStyle = 'rgba(0,0,0,.45)';
      pctx.beginPath(); pctx.ellipse(96, 180, 62, 9, 0, 0, Math.PI * 2); pctx.fill();
      const f = DIRS[dir].f + walk;
      // the classic 16 px hero (Pythonborne) fills the stage; Hearthwood's animals use the whole 24 px frame
      if (fw) pctx.drawImage(heroCanvas(), f * HF, 0, HF, HF, 0, 0, 192, 192);
      else pctx.drawImage(heroCanvas(), f * HF + (HF - 16) / 2, HF - 16, 16, 16, 16, 16, 160, 160);
      $('.dirName').textContent = DIRS[dir].name;
    }

    function renderSlots() {
      if (fw) {
        const crit = CRITTERS.find(c => c.id === (s.critter ?? 'fox')) ?? CRITTERS[0];
        const scarf = SCARVES.find(c => c.id === currentLook(s).chest) ?? SCARVES[0];
        el.querySelector<HTMLElement>('.slots[data-group="Body"]')!.innerHTML = `
          <button class="btn slot ${fslot === 'animal' ? 'active' : ''}" data-fslot="animal"><img src="${critterPortrait(crit.id, scarfColour(s), 1)}" width="32" height="32" alt="" style="image-rendering:pixelated"><span><small>Animal</small><br>${esc(crit.name)}</span></button>
          <button class="btn slot ${fslot === 'scarf' ? 'active' : ''}" data-fslot="scarf"><img src="${critterPortrait(crit.id, scarf.pal?.c ?? '#c8584a', 1)}" width="32" height="32" alt="" style="image-rendering:pixelated"><span><small>Scarf</small><br>${esc(scarf.name)}</span></button>`;
        el.querySelector<HTMLElement>('.slots[data-group="Gear"]')!.closest('.sect')!.setAttribute('hidden', '');
        $('.presets').closest('.sect')!.setAttribute('hidden', '');
        el.querySelectorAll<HTMLButtonElement>('[data-fslot]').forEach(b => b.onclick = () => { fslot = b.dataset.fslot as 'animal' | 'scarf'; renderAll(); });
        return;
      }
      const look = currentLook(s);
      for (const host of el.querySelectorAll<HTMLElement>('.slots')) host.innerHTML = SLOTS.filter(sl => sl.group === host.dataset.group).map(sl => {
        const item = sl.items.find(i => i.id === look[sl.slot]) ?? sl.items[0];
        return `<button class="btn slot ${sl.slot === slot ? 'active' : ''}" data-slot="${sl.slot}">
          <img src="${previewItem(sl.slot, item, look, 2)}" width="32" height="32" alt="">
          <span><small>${sl.label}</small><br>${esc(item.name)}</span></button>`;
      }).join('');
      const wpn = wielded(s);
      el.querySelector<HTMLElement>('.slots[data-group="Gear"]')!.insertAdjacentHTML('beforeend', `<button class="btn slot ${weaponMode ? 'active' : ''}" data-wslot="1">
          <img src="${weaponIcon(wpn, 2)}" width="32" height="32" alt="" style="image-rendering:pixelated">
          <span><small>Weapon</small><br>${esc(wpn.name)}</span></button>`);
      if (weaponMode) el.querySelectorAll('.slots .slot').forEach(b => { if (!(b as HTMLElement).dataset.wslot) b.classList.remove('active'); });
      el.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach(b => b.onclick = () => { slot = b.dataset.slot as Slot; weaponMode = false; renderAll(); });
      el.querySelector<HTMLButtonElement>('[data-wslot]')!.onclick = () => { weaponMode = true; renderAll(); };
      $('.presets').innerHTML = PRESETS.map((p, i) => `<button class="btn" data-preset="${i}" style="padding:3px 7px;font-size:12px">${esc(p.name)}</button>`).join('');
      el.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b => b.onclick = () => {
        const p = PRESETS[+b.dataset.preset!];
        s.look = { ...currentLook(s), base: 'custom', skin: p.skin, hair: p.hair, hairColor: p.hairColor };
        applyLook(); saveState(s); renderAll();
      });
    }

    function renderTiles() {
      if (!fw && weaponMode) {
        $('.slotTitle').textContent = 'Weapon';
        const cur = wielded(s).id;
        const list = pathWeapons();
        $('.tiles').innerHTML = list.map(w => { const open = weaponUnlocked(s, w); return `<button class="btn tile ${w.id === cur ? 'on' : ''} ${open ? '' : 'locked'}" data-weapon="${w.id}"><img src="${weaponIcon(w, 4)}" width="64" height="64" alt="" style="image-rendering:pixelated;${open ? '' : 'filter:brightness(.25) grayscale(1)'}"><span>${open ? esc(w.name) : '???'}</span></button>`; }).join('');
        const desc = (id: string | null) => {
          const w = list.find(x => x.id === (id ?? cur)) ?? list[0];
          const open = weaponUnlocked(s, w);
          $('.desc').innerHTML = `<div class="name gold">${open ? esc(w.name) : 'Locked'}</div><div style="line-height:1.5;margin-top:4px">${open ? esc(w.desc) : `Unlock: ${esc(w.unlock?.hint ?? '')}`}</div>
            <div class="meta" style="margin-top:6px">${open ? (w.magic ? 'Magical: your swing casts instead of cutting.' : 'Changes how your swing looks (Space). Damage is the same: knowledge is your real weapon.') : ''}</div>`;
        };
        el.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach(b => {
          const id = b.dataset.weapon!;
          b.onmouseenter = () => desc(id); b.onmouseleave = () => desc(null);
          b.onclick = () => { const w = list.find(x => x.id === id)!; if (!weaponUnlocked(s, w)) return; s.look = { ...currentLook(s), weapon: id }; saveState(s); renderAll(); };
        });
        desc(null);
        return;
      }
      if (fw) {
        $('.slotTitle').textContent = fslot === 'animal' ? 'Animal' : 'Scarf';
        const items = fslot === 'animal'
          ? CRITTERS.map(c => ({ id: c.id, name: c.name, open: true, img: critterPortrait(c.id, scarfColour(s), 2), on: (s.critter ?? 'fox') === c.id }))
          : SCARVES.map(c => ({ id: c.id, name: c.name, open: isUnlocked(s, c), img: critterPortrait(s.critter ?? 'fox', c.pal?.c ?? '#c8584a', 2), on: currentLook(s).chest === c.id }));
        $('.tiles').innerHTML = items.map(it => `<button class="btn tile ${it.on ? 'on' : ''} ${it.open ? '' : 'locked'}" data-fitem="${it.id}"><img src="${it.img}" width="48" height="48" alt="" style="image-rendering:pixelated;${it.open ? '' : 'filter:brightness(.3) grayscale(1)'}"><span>${it.open ? esc(it.name) : '???'}</span></button>`).join('');
        const desc = (id: string | null) => {
          const c = fslot === 'animal' ? CRITTERS.find(x => x.id === (id ?? s.critter ?? 'fox')) : undefined;
          const sc = fslot === 'scarf' ? SCARVES.find(x => x.id === (id ?? currentLook(s).chest)) ?? SCARVES[0] : undefined;
          $('.desc').innerHTML = c ? `<div class="name gold">${esc(c.name)}</div><div style="line-height:1.5;margin-top:4px">${esc(c.desc)}</div>`
            : sc ? `<div class="name gold">${isUnlocked(s, sc) ? esc(sc.name) : 'Locked'}</div><div style="line-height:1.5;margin-top:4px">${isUnlocked(s, sc) ? esc(sc.desc) : `Unlock: ${esc(sc.unlock?.hint ?? '')}`}</div>` : '';
        };
        el.querySelectorAll<HTMLButtonElement>('[data-fitem]').forEach(b => {
          const id = b.dataset.fitem!;
          b.onmouseenter = () => desc(id); b.onmouseleave = () => desc(null);
          b.onclick = () => {
            if (fslot === 'animal') s.critter = id;
            else { const sc = SCARVES.find(x => x.id === id)!; if (!isUnlocked(s, sc)) return; s.look = { ...currentLook(s), chest: id }; }
            applyLook(); saveState(s); renderAll();
          };
        });
        desc(null);
        return;
      }
      const look = currentLook(s);
      const sl = SLOTS.find(x => x.slot === slot)!;
      $('.slotTitle').textContent = sl.label;
      // looks travel between paths, but another path's locked items stay out of sight
      const here = (s.path ?? 'python');
      $('.tiles').innerHTML = sl.items.filter(it => (it.path ?? 'python') === here || !it.unlock || isUnlocked(s, it, campIds)).map(it => {
        const open = isUnlocked(s, it, campIds);
        const on = look[slot] === it.id;
        return `<button class="btn tile ${on ? 'on' : ''} ${open ? '' : 'locked'}" data-item="${it.id}" ${open ? '' : 'aria-disabled="true"'}>
          <img src="${previewItem(slot, it, look, 4)}" width="64" height="64" alt="" style="${open ? '' : 'filter:brightness(.25) grayscale(1)'}">
          <span>${open ? esc(it.name) : '???'}</span></button>`;
      }).join('');
      el.querySelectorAll<HTMLButtonElement>('[data-item]').forEach(b => {
        const it = sl.items.find(i => i.id === b.dataset.item)!;
        b.onmouseenter = () => { hover = it.id; renderDesc(); };
        b.onfocus = () => { hover = it.id; renderDesc(); };
        b.onmouseleave = () => { hover = null; renderDesc(); };
        b.onclick = () => {
          if (!isUnlocked(s, it, campIds)) return;
          // picking any wardrobe piece switches back to the Custom Hero it belongs to
          s.look = { ...currentLook(s), [slot]: it.id, ...(slot !== 'base' ? { base: 'custom' } : {}) };
          applyLook();
          saveState(s);
          renderAll();
        };
      });
      renderDesc();
    }

    function renderDesc() {
      if (fw || weaponMode) return;
      const look = currentLook(s);
      const sl = SLOTS.find(x => x.slot === slot)!;
      const it = sl.items.find(i => i.id === (hover ?? look[slot])) ?? sl.items[0];
      const open = isUnlocked(s, it, campIds);
      $('.desc').innerHTML = `<div class="name gold">${open ? esc(it.name) : 'Locked'}</div>
        <div style="line-height:1.5;margin-top:4px">${open ? esc(it.desc) : `Unlock: ${esc(it.unlock?.hint ?? '')}`}</div>
        <div class="meta" style="margin-top:6px">${slot === 'base' ? `${sl.items.filter(i => isUnlocked(s, i, campIds)).length} of ${sl.items.filter(i => (i.path ?? 'python') === (s.path ?? 'python') || !i.unlock || isUnlocked(s, i, campIds)).length} heroes available. Some only join you after you fell a boss.` : look.base !== 'custom' ? 'Choosing this switches you back to the Custom Hero.' : sl.group === 'Body' ? 'Your look. Helmets cover the hair.' : ''}</div>`;
    }

    function renderStats() {
      const acc = s.stats.answered ? Math.round((100 * s.stats.correct) / s.stats.answered) : 0;
      const row = (k: string, v: string | number, cls = '') => `<div class="srow"><span>${k}</span><b class="${cls}">${v}</b></div>`;
      const gear = gearList().filter(g => s.gear?.[g.id]);
      $('.stats').innerHTML = `
        <div class="sect"><h4>Attributes</h4>
          ${row('Level', s.level)}${row('Vigor', s.vigor)}${row('Strength', s.strength)}
          ${row('Embers', s.embers, 'gold')}${row('Next level', levelCost(s.level))}
        </div>
        <div class="sect"><h4>Combat</h4>
          ${row(cosy() ? 'Energy' : 'HP', `${Math.max(0, s.hp)} / ${maxHp(s)}`)}${row(cosy() ? 'Cordials' : 'Flasks', `${s.flasks} / ${s.maxFlasks}`)}
          ${row('Weapon', esc(weaponName(s.weapon)))}${row('Boss damage', bossDamage(s, region.id))}
          ${row(cosy() ? 'Ask a friend' : 'Skip Flasks', `I ${s.skip[1]} · II ${s.skip[2]} · III ${s.skip[3]}`)}
        </div>
        <div class="sect"><h4>Knowledge</h4>
          ${row(`${esc(region.stat)} mastery`, `${mastery(s, region.id)} / ${region.quests.length}`)}
          ${row('Accuracy', `${acc}%`)}${row('Answers', `${s.stats.correct} / ${s.stats.answered}`)}
          ${row('Tome pages', s.tome.length)}${row('Deaths', s.stats.deaths)}
        </div>
        <div class="sect"><h4>Gear</h4>
          ${gear.map(g => `<div class="srow" title="${esc(g.lore)}"><span>${esc(g.name)}${SHOWABLE[g.id] ? ` <button class="btn gear-vis" data-vis="${g.id}" style="padding:1px 6px;font-size:11px;margin-left:4px">${s.hiddenGear?.[g.id] ? SHOWABLE[g.id][1] : SHOWABLE[g.id][0]}</button>` : ''}</span><small style="text-align:right">${esc(g.effect)}</small></div>`).join('')}
          <div class="meta" style="margin-top:4px">Hidden gear still works; it just isn't drawn.</div>
        </div>
        <div class="sect"><h4>Accessory slots</h4>
          <div class="meta" style="line-height:1.5">You start with 1 charm and 1 amulet. Each great enemy you fell grants one more slot of either kind. When every slot is full, putting a new one on takes off the oldest.</div>
          ${pendingSlots(s).length ? `<div class="row" style="margin-top:6px"><span class="gold">${pendingSlots(s).length} slot${pendingSlots(s).length > 1 ? 's' : ''} to choose:</span><button class="btn" data-slot="charm">+1 charm</button><button class="btn" data-slot="amulet">+1 amulet</button></div>` : ''}
        </div>
        ${keyItemsFor(s.path).some(k => s.keyItems?.[k.id]) ? `<div class="sect"><h4>Key items</h4>
          ${keyItemsFor(s.path).filter(k => s.keyItems?.[k.id]).map(k => `<div class="item acc-row" title="${esc(k.lore)}">${keyItemImg(k.id, 32)}<span><b class="gold">${esc(k.name)}</b><br><small>${esc(k.use)}</small></span></div>`).join('')}
          <div class="meta" style="margin-top:4px">Summoning wakes when the co-op update reaches the server.</div></div>` : ''}
        <div class="sect"><h4>Charms <small class="muted">· wearing ${wornCharms(s).length} of ${charmSlots(s)} · ${CHARMS.filter(c => s.charms?.[c.id]).length} found</small></h4>
          ${CHARMS.filter(c => s.charms?.[c.id]).map(c => `<button class="btn charm acc-row ${wears(s, c.id) ? 'primary' : ''}" data-charm="${c.id}" title="${esc(c.lore)}">${accessoryImg(c.id, 32)}<span><b>${esc(c.name)}</b>${wears(s, c.id) ? ' · worn' : ''}<br><small>${esc(c.effect)}</small></span></button>`).join('') || '<div class="meta">None yet. Wanderers in every land may give you one, if you help them in time.</div>'}
        </div>`;
      $('.stats').insertAdjacentHTML('beforeend', `<div class="sect"><h4>Amulets <small class="muted">· wearing ${wornAmulets(s).length} of ${amuletSlots(s)} · ${AMULETS.filter(a => s.amulets?.[a.id]).length} found</small></h4>
          ${AMULETS.filter(a => s.amulets?.[a.id]).map(a => `<button class="btn charm acc-row ${hasAmulet(s, a.id) ? 'primary' : ''}" data-amulet="${a.id}" title="${esc(a.lore)}">${accessoryImg(a.id, 32)}<span><b>${esc(a.name)}</b>${hasAmulet(s, a.id) ? ' · worn' : ''}<br><small>${esc(a.effect)}</small></span></button>`).join('') || '<div class="meta">None yet. Amulets trade one strength for another. Some monsters, shrines and strange places keep them.</div>'}
        </div>`);
      const st = $('.stats');
      st.querySelectorAll<HTMLButtonElement>('[data-vis]').forEach(b => b.onclick = () => {
        s.hiddenGear = { ...(s.hiddenGear ?? {}), [b.dataset.vis!]: !s.hiddenGear?.[b.dataset.vis!] };
        saveState(s); applyLook(); drawPreview(); renderStats();
      });
      st.querySelectorAll<HTMLButtonElement>('[data-charm]').forEach(b => b.onclick = () => { toggleCharm(s, b.dataset.charm!); saveState(s); renderStats(); });
      st.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach(b => b.onclick = () => { pickSlot(s, b.dataset.slot as 'charm' | 'amulet'); saveState(s); renderStats(); });
      st.querySelectorAll<HTMLButtonElement>('[data-amulet]').forEach(b => b.onclick = () => {
        toggleAmulet(s, b.dataset.amulet!);
        saveState(s); renderStats();
      });
    }

    function renderAll() { renderSlots(); renderTiles(); renderStats(); drawPreview(); }

    const close = () => { window.clearInterval(timer); window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'c') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowLeft') { dir = (dir + 3) % 4; drawPreview(); }
      else if (e.key === 'ArrowRight') { dir = (dir + 1) % 4; drawPreview(); }
    };
    window.addEventListener('keydown', onKey, true);
    $('.close').onclick = close;
    el.querySelectorAll<HTMLButtonElement>('.rot').forEach(b => b.onclick = () => { dir = (dir + 4 + +b.dataset.d!) % 4; drawPreview(); });
    renderAll();
  });
}
