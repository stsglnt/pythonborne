import { openTracker } from './studyLink';
import { regions, regionById } from '../content';
import { game } from '../game/service';
import { MINIGAMES, MEDALS, MEDAL_COLORS, pathGames } from '../minigames';
import { NPCS } from '../content/npcs';
import { type SaveState, maxHp, levelCost, mastery, saveState, exportSave, importSave, freshState, PHANTOM_DAYS, emberNow, EMBER_MAX } from '../game/state';
import { layer, closeLayer, esc, toast, highlight } from './overlay';
import { funFacts, allTips, tomePools } from '../content/tips';
import { gearList } from '../game/gear';
import { MOUNTS } from '../game/mounts';
import { activePath, cosy } from '../content';
import { FOREST_MATRIX } from '../content/forest/matrix';
import { weaponName } from './forge';

import { AMULETS } from '../content/amulets';
import { publishEntry } from '../game/leaderboard';
import { lazy } from '../lazy';
import { accessoryImg } from '../art/accessories';
export type CampfireAction = 'leave' | 'reset' | 'import' | 'omen' | 'coop' | 'menu' | 'map' | 'coliseum' | 'paths' | `travel:${string}`;

/**
 * mode 'campfire': what only a fire can do (rest, the daily ember, level up, fast travel, the Phantom Bell).
 * mode 'menu': everything else, open anywhere (Esc / ☰ Menu).
 */
export function openCampfire(s: SaveState, cloud: boolean, onReplace: (ns: SaveState) => void, openChar?: () => Promise<void>, mode: 'campfire' | 'menu' = 'campfire', coopLine = ''): Promise<CampfireAction> {
  return new Promise(resolve => {
    const el = layer(`<div class="panel" style="width:min(820px,94vw)"><div class="cf"></div></div>`);
    const body = el.querySelector('.cf') as HTMLElement;
    const close = (a: CampfireAction) => { window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(a); };
    const onKey = (e: KeyboardEvent) => {
      if (el.style.display === 'none') return; // character screen is open on top
      if (e.key === 'Escape') { e.preventDefault(); if (body.dataset.view === 'main') close('leave'); else main(); }
    };
    window.addEventListener('keydown', onKey, true);

    function main() {
      body.dataset.view = 'main';
      void publishEntry(s);
      const r = regionById(s.region ?? 'python-core') ?? regions[0];
      const visited = regions.filter(x => s.visited?.[x.id] && x.id !== r.id).length;
      const pending = Object.keys(s.phantoms).length;
      const fire = mode === 'campfire';
      body.innerHTML = `
        <div class="title">${fire ? (cosy() ? 'The Hearth' : 'Campfire') : 'Menu'}</div>
        <div class="subtitle">${fire ? `You rest. ${cosy() ? 'Energy and cordials are' : 'HP and flasks are'} restored. Progress saved${cloud ? ' to your account' : ' in this browser'}.` : `${esc(r.name)} · progress is saved${cloud ? ' to your account' : ' in this browser'} as you play.`}</div>
        <div class="grid2">
          <div class="list">
            <div class="item"><span>Level</span><b>${s.level}</b></div>
            <div class="item"><span>Embers</span><b class="gold">${s.embers}</b></div>
            <div class="item"><span>Vigor <small>(max HP ${maxHp(s)})</small></span><b>${s.vigor}</b></div>
            <div class="item"><span>Strength <small>(boss damage)</small></span><b>${s.strength}</b></div>
            <div class="item"><span>${esc(r.stat)} mastery <small>(quests cleared)</small></span><b>${mastery(s, r.id)} / ${r.quests.length}</b></div>
            <div class="item"><span>Weapon</span><b>${weaponName(s.weapon)}</b></div>
            <div class="item"><span>${cosy() ? 'Cordials' : 'Flasks'}</span><b>${s.maxFlasks}</b></div>
            <div class="item"><span>Items</span><span>50/50 ×${s.items.fifty} · Ward ×${s.items.ward} · Scroll ×${s.items.scroll}</span></div>
            <div class="item"><span>${cosy() ? 'Ask a friend' : 'Skip Flasks'} <small>(I entry · II specialist · III expert)</small></span><span>I ×${s.skip[1]} · II ×${s.skip[2]} · III ×${s.skip[3]}</span></div>
          </div>
          <div class="list">
            ${fire ? `
            ${(() => { const e = emberNow(s); return `<button class="btn ${e.doneToday ? '' : 'primary'}" data-go="ember">${e.doneToday ? 'Ember tended today ✓' : 'Tend the ember <small>(daily omen · 3 questions)</small>'} <small>· ember ${e.level}/${EMBER_MAX}${e.dimmed ? ` · dimmed by ${e.dimmed} while you were away` : ''}</small></button>`; })()}
            <button class="btn" data-go="level">Level up <small>(${levelCost(s.level)} embers)</small></button>
            <button class="btn" data-go="travel" ${visited ? '' : 'disabled'}>Fast travel <small>(${visited ? `${visited} other campfire${visited > 1 ? 's' : ''}` : 'no other campfires yet'})</small></button>
            <button class="btn" data-go="bell">Ring the Phantom Bell <small>(${pending} restless)</small></button>
            <button class="btn" data-go="paths">${cosy() ? 'Visit Pythonborne <small>(the dark, hard game · your Hearthwood progress waits here)</small>' : 'Walk another path <small>(Python · Angular · Neon · Blueprint · or Hearthwood, each with its own progress)</small>'}</button>
            <button class="btn" data-go="menu">Menu <small>(character, co-op, tome, progress, save… also Esc anywhere)</small></button>
            ` : `
            <button class="btn" data-go="char">Character <small>(stats, appearance, charms · C)</small></button>
            <button class="btn" data-go="path">${cosy() ? 'Satchel of the Engineer' : activePath() === 'sd' ? 'Gear of the Blueprint Path' : 'Path of the Full-Stack'} <small>(${gearList().filter(g => s.gear?.[g.id]).length}/${gearList().length} gear)</small></button>
            ${cosy() ? '<button class="btn" data-go="skills">Skills Map <small>(what a software engineer should know, and what you have learned)</small></button>' : ''}
            <button class="btn" data-go="progress">${cosy() ? 'Realm progress' : 'Matrix progress'}</button>
            <button class="btn" data-go="tome">Tome <small>(${s.tome.length} pages found)</small></button>
            <button class="btn" data-go="journal">Shrines, wanderers &amp; amulets</button>
            <button class="btn" data-go="board">Leaderboard <small>(${s.leaderboard?.on ? 'you are on it' : 'optional'})</small></button>
            <button class="btn" data-go="paths">${cosy() ? 'Switch game: Pythonborne <small>(dark and hard · your Hearthwood progress waits here)</small>' : 'Switch path or game <small>(Python · Angular · Neon · Blueprint · or the cosy Hearthwood)</small>'}</button>
            <button class="btn" data-go="study" style="border-color:#f2c14e">📜 Study Quest tracker <small>(topics, quizzes and reviews · your game is saved first)</small></button>
            <button class="btn" data-go="help">How to play</button>
            <button class="btn" data-go="reset">Start over…</button>
            `}
            <button class="btn primary" data-go="leave"><span class="kbd">Esc</span>${fire ? 'Leave the fire' : 'Close'}</button>
          </div>
        </div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-go]').forEach(b => b.onclick = () => {
        const g = b.dataset.go!;
        if (g === 'leave') close('leave');
        else if (g === 'coop') close('coop');
        else if (g === 'menu') close('menu');
        else if (g === 'paths') close('paths');
        else if (g === 'map') close('map');
        else if (g === 'coliseum') close('coliseum');
        else if (g === 'level') level();
        else if (g === 'progress') progress();
        else if (g === 'skills') skills();
        else if (g === 'travel') travel();
        else if (g === 'journal') journal();
        else if (g === 'board') board();
        else if (g === 'tome') tome();
        else if (g === 'path') path();
        else if (g === 'char' && openChar) { el.style.display = 'none'; openChar().then(() => { el.style.display = ''; main(); }); }
        else if (g === 'bell') bell();
        else if (g === 'ember') ember();
        else if (g === 'save') saveView();
        else if (g === 'help') help(body, main, s);
        else if (g === 'study') void openTracker(b);
        else if (g === 'reset') reset();
      });
    }

    function level() {
      body.dataset.view = 'level';
      const cost = levelCost(s.level);
      const can = s.embers >= cost;
      body.innerHTML = `<div class="title">Level up</div>
        <div class="subtitle">Level ${s.level} → ${s.level + 1} costs <span class="gold">${cost}</span> embers. You have <span class="gold">${s.embers}</span>.</div>
        <div class="list">
          <button class="btn" data-stat="vigor" ${can ? '' : 'disabled'}>Vigor ${s.vigor} → ${s.vigor + 1} <small>· max HP ${maxHp(s)} → ${maxHp(s) + 10}</small></button>
          <button class="btn" data-stat="strength" ${can ? '' : 'disabled'}>Strength ${s.strength} → ${s.strength + 1} <small>· +5% boss damage</small></button>
        </div>
        <p class="meta">Stats help, but knowledge helps more: each cleared quest adds +10% damage against this region's bosses and reduces the damage they deal by 5%.</p>
        <div class="row"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-stat]').forEach(b => b.onclick = () => {
        if (s.embers < cost) return;
        void game.levelUp(s, b.dataset.stat === 'vigor' ? 'vigor' : 'strength');
        saveState(s, true);
        toast(`Level ${s.level}`);
        level();
      });
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function board() {
      body.dataset.view = 'board';
      void lazy.coliseum().then(m => { if (body.dataset.view === 'board') m.renderBoard(body, s, main); });
    }

    function journal() {
      body.dataset.view = 'journal';
      const golds = pathGames().filter(g => (s.minis?.[g.id]?.medal ?? 0) >= 3).length;
      const rows = regions.filter(r => s.visited?.[r.id]).map(r => {
        const games = MINIGAMES.filter(g => g.region === r.id).map(g => {
          const m = s.minis?.[g.id];
          return `<div class="item"><span>${esc(g.shrine)}<br><small>${esc(g.name)}</small></span><span style="color:${MEDAL_COLORS[m?.medal ?? 0]}">${m?.medal ? MEDALS[m.medal] : '—'}<br><small class="muted">best ${m?.best ?? 0}</small></span></div>`;
        }).join('');
        const n = NPCS.find(n => n.region === r.id);
        const st = n ? s.npcs?.[n.id] : undefined;
        const who = n && st ? `<div class="item"><span>${esc(n.name)}</span><span>${st === 'done' ? '<span class="ok">Helped</span>' : st === 'met' ? '<span class="gold">Waiting for you</span>' : '<span class="muted">Lost</span>'}</span></div>` : '';
        return `<h3 class="gold" style="font-family:Cinzel,serif;margin:14px 0 6px">${esc(r.name)}</h3><div class="list">${games}${who}</div>`;
      }).join('');
      body.innerHTML = `<div class="title">Shrines, wanderers &amp; amulets</div>
        <div class="subtitle">${golds} of ${pathGames().length} shrines won with gold. Gold at every shrine calls a rare hero.</div>
        ${rows}
        <h3 class="gold" style="font-family:Cinzel,serif;margin:14px 0 6px">Amulets</h3>
        <div class="list">${AMULETS.map(a => s.amulets?.[a.id]
          ? `<div class="item acc-row">${accessoryImg(a.id, 28)}<span style="flex:1">${esc(a.name)}<br><small>${esc(a.effect)}</small></span><span class="ok">Found</span></div>`
          : `<div class="item"><span class="muted">???<br><small>${esc(a.hint)}</small></span><span class="muted">—</span></div>`).join('')}</div>
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function travel() {
      body.dataset.view = 'travel';
      body.innerHTML = `<div class="title">Fast travel</div>
        <div class="subtitle">Every campfire you've rested at is connected through the flame.</div>
        <div class="list">${regions.map(x => {
          const seen = !!s.visited?.[x.id], here = x.id === (s.region ?? 'python-core');
          return `<button class="btn item" data-r="${x.id}" ${seen && !here ? '' : 'disabled'} style="width:100%"><span><b>${seen ? esc(x.name) : '???'}</b><br><small>${seen ? esc(x.subtitle) : 'Not yet discovered'}</small></span>
            <span style="white-space:nowrap">${here ? '<span class="gold">You are here</span>' : seen ? `${mastery(s, x.id)}/${x.quests.length}` : ''}</span></button>`;
        }).join('')}</div>
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b => b.onclick = () => close(`travel:${b.dataset.r}`));
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function progress(rid = s.region ?? 'python-core') {
      body.dataset.view = 'progress';
      const r = regionById(rid) ?? regions[0];
      const qrows = r.quests.map(q => {
        const p = s.quests[q.id];
        return `<div class="item"><span><b>${esc(q.enemy)}</b> · ${esc(q.topic)}<br><small>${q.covers.map(esc).join(' · ')}</small></span>
          <span style="white-space:nowrap">${p?.cleared ? (cosy() ? '<span class="ok">Helped</span>' : '<span class="ok">Cleared</span>') : '<span class="muted">—</span>'}<br><small>${cosy() && s.helpStars?.[q.id] ? `<span class="stars">${'★'.repeat(s.helpStars[q.id]) + '☆'.repeat(3 - s.helpStars[q.id])}</span>` : `best ${p?.best ?? 0}/8`}</small></span></div>`;
      }).join('');
      const brows = r.bosses.map(b => `<div class="item"><span><b>${esc(b.name)}</b>, ${esc(b.title)} ${b.field ? '<small>(field boss)</small>' : ''}</span>
        <span>${s.bosses[b.id]?.defeated ? '<span class="ok">Felled</span>' : `<span class="muted">${s.bosses[b.id]?.attempts ?? 0} attempts</span>`}</span></div>`).join('');
      const frows = r.forges.flatMap(f => f.challenges).map(c => `<div class="item"><span>${esc(c.title)}</span><span>${s.forges[c.id] ? '<span class="ok">✓</span>' : '<span class="muted">—</span>'}</span></div>`).join('');
      const acc = s.stats.answered ? Math.round((100 * s.stats.correct) / s.stats.answered) : 0;
      const tabs = regions.map(x => `<button class="btn ${x.id === r.id ? 'primary' : ''}" data-tab="${x.id}" style="padding:3px 8px;font-size:12px">${esc(x.stat)} ${mastery(s, x.id)}/${x.quests.length}</button>`).join('');
      body.innerHTML = `<div class="title">${esc(r.name)}</div>
        <div class="subtitle">${esc(r.subtitle)} · ${s.stats.correct}/${s.stats.answered} answers correct overall (${acc}%) · ${s.stats.deaths} deaths</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px">${tabs}</div>
        <div class="list">${qrows}</div>
        <h3 class="gold" style="font-family:Cinzel,serif;margin:16px 0 8px">Bosses</h3><div class="list">${brows}</div>
        ${frows ? `<h3 class="gold" style="font-family:Cinzel,serif;margin:16px 0 8px">Forge</h3><div class="list">${frows}</div>` : ''}
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => b.onclick = () => progress(b.dataset.tab!));
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    /** Hearthwood's Skills Map: the matrix of what a software engineer should handle, with your progress */
    function skills() {
      body.dataset.view = 'skills';
      const camp = (id: string) => regions.flatMap(r => r.quests).find(q => q.id === id);
      const rows = FOREST_MATRIX.map(a => {
        const done = a.camps.filter(id => s.quests[id]?.cleared).length;
        const full = a.camps.length > 0 && done === a.camps.length;
        const where = a.camps.map(id => { const q = camp(id); return q ? `${s.quests[id]?.cleared ? '✓ ' : ''}${esc(q.enemy)}` : ''; }).filter(Boolean).join(' · ') || 'the hidden glades';
        return `<div class="sect" style="margin-bottom:10px">
          <h4 style="display:flex;justify-content:space-between;gap:8px"><span>${esc(a.name)}</span><small class="muted">${esc(a.weight)} · ${a.camps.length ? `${done}/${a.camps.length} camps${full ? ' ✓' : ''}` : 'bonus'}</small></h4>
          <ul style="margin:4px 0 6px 18px;padding:0;line-height:1.5">${a.items.map(i => `<li>${esc(i.skill)} <small class="muted">${i.level === 'entry' ? 'junior' : 'mid-level'}</small></li>`).join('')}</ul>
          <div class="meta">Learn it with: ${where}</div></div>`;
      }).join('');
      body.innerHTML = `<div class="title">Skills Map</div>
        <div class="subtitle">What a well-rounded software engineer is expected to handle in interviews and at work, built from what interviewers ask today. "Junior" items are the floor; "mid-level" items are where Hearthwood takes you.</div>
        <div style="max-height:60vh;overflow:auto;padding-right:4px">${rows}</div>
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function path() {
      body.dataset.view = 'path';
      body.innerHTML = `<div class="title">${activePath() === 'sd' ? 'Gear of the Blueprint Path' : 'Path of the Full-Stack'}</div>
        <div class="subtitle">${activePath() === 'forest' ? 'Curious sprout → software engineer (Python, React and Angular, databases and queues, DevOps, AI tools). Every grump you befriend gives you something to carry.' : activePath() === 'llm' ? 'Full-stack developer → AI engineer (LLMs, prompting, context, tools, agents, evals, production). Every district you master is something you wear.' : activePath() === 'sd' ? 'Developer → system designer (data stores, caching, queues, the network, the cloud, reliability). Small bosses leave pets; great bosses build your car.' : activePath() === 'angular' ? 'Backend developer (Python, APIs, SQL) → full-stack (JavaScript + TypeScript + Angular). Every land you master is something you wear.' : 'Frontend developer (Angular, TypeScript) → full-stack (Python + FastAPI + Angular). Every section you master is something you wear.'}</div>
        <div class="list">${gearList().map(g => {
          const have = !!s.gear?.[g.id];
          const future = false;
          return `<div class="item" style="${have ? '' : 'opacity:.6'}"><span><b class="${have ? 'gold' : ''}">${esc(g.name)}</b> <small>${esc(g.slot)}</small><br><small>${esc(g.effect)}</small></span>
            <span style="text-align:right;white-space:nowrap">${have ? '<span class="ok">Equipped</span>' : future ? '<span class="muted">Sealed land</span>' : '<span class="muted">Locked</span>'}<br><small>${esc(g.how)}</small></span></div>`;
        }).join('')}</div>
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function tome() {
      body.dataset.view = 'tome';
      const section = (title: string, pool: { id: string; title: string; source?: string }[]) => {
        const found = pool.filter(t => s.tome.includes(t.id));
        return `<h3 class="gold" style="font-family:Cinzel,serif;margin:14px 0 8px">${title} <small>${found.length}/${pool.length}</small></h3>
          <div class="list">${found.map(t => `<button class="btn item" data-tip="${t.id}" style="width:100%"><span>${esc(t.title)}</span><small>${esc(t.source ?? '')}</small></button>`).join('') || '<span class="muted">Nothing yet. Break things, open chests.</span>'}</div>`;
      };
      body.innerHTML = `<div class="title">Tome</div>
        <div class="subtitle">Everything you've found in chests and bushes.</div>
        ${section(tomePools().codeName, tomePools().code)}${section(tomePools().craftName, tomePools().craft)}${section('Curious notes', funFacts)}
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-tip]').forEach(b => b.onclick = () => page(b.dataset.tip!));
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function page(id: string) {
      body.dataset.view = 'page';
      const t = allTips[id];
      body.innerHTML = `<div class="subtitle" style="margin-bottom:2px">${esc(t.source ?? '')}</div><div class="title">${esc(t.title)}</div>
        <p style="line-height:1.6;font-size:16px">${esc(t.text)}</p>${t.code ? `<pre class="code">${highlight(t.code)}</pre>` : ''}
        <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.back') as HTMLButtonElement).onclick = tome;
    }

    function ember() {
      body.dataset.view = 'ember';
      const e = emberNow(s);
      const dots = Array.from({ length: EMBER_MAX }, (_, i) => `<span class="edot ${i < e.level ? 'on' : ''}"></span>`).join('');
      body.innerHTML = `<div class="title">The Ember</div>
        <div class="subtitle">Once a day the fire shows you an omen: three old lessons, chosen from what you have missed most and what is due to return.</div>
        <div class="embers-row">${dots}</div>
        <p class="meta" style="line-height:1.6">Each day you face it, the ember grows (up to ${EMBER_MAX}) and pays more embers. Miss a day and it dims by one; it never goes out. Facing it also gives you one extra flask until you next rest.</p>
        ${e.dimmed ? `<p class="meta">It dimmed by ${e.dimmed} while you were away. One omen and it grows again.</p>` : ''}
        <div class="row"><button class="btn primary face" ${e.doneToday ? 'disabled' : ''}>${e.doneToday ? 'Tended today. Come back tomorrow.' : 'Face the omen'}</button><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.face') as HTMLButtonElement).onclick = () => close('omen');
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function bell() {
      body.dataset.view = 'bell';
      const entries = Object.values(s.phantoms);
      const now = Date.now();
      const due = entries.filter(p => p.due <= now).length;
      body.innerHTML = `<div class="title">The Phantom Bell</div>
        <div class="subtitle">Every question you got wrong lingers as a phantom. It returns after ${PHANTOM_DAYS.join(', ')} days; answer it right each time and it rests for good.</div>
        <div class="list">
          <div class="item"><span>Restless phantoms</span><b>${entries.length}</b></div>
          <div class="item"><span>Wandering the land now</span><b>${due}</b></div>
        </div>
        <p class="meta">Ringing the bell calls all phantoms back now, even if they're not due. Useful before a boss.</p>
        <div class="row"><button class="btn primary ring" ${entries.length ? '' : 'disabled'}>Ring the bell</button><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.ring') as HTMLButtonElement).onclick = () => {
        for (const p of Object.values(s.phantoms)) p.due = Math.min(p.due, Date.now());
        saveState(s, true);
        toast('The bell tolls. Phantoms stir across the land.');
        close('leave');
      };
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function saveView() {
      body.dataset.view = 'save';
      const code = exportSave(s);
      body.innerHTML = `<div class="title">Save code</div>
        <div class="subtitle">${cloud ? 'Progress is saved to your account automatically. ' : 'Progress is saved in this browser. '}Copy this code to move your save to another device or to the local version.</div>
        <textarea class="editor code" style="min-height:90px" readonly>${code}</textarea>
        <div class="row" style="margin-top:8px"><button class="btn copy">Copy code</button></div>
        <div class="subtitle" style="margin-top:16px">Import a save code (replaces current progress):</div>
        <textarea class="editor imp" style="min-height:70px" placeholder="Paste a save code"></textarea>
        <div class="row" style="margin-top:8px"><button class="btn doimp">Import</button><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      body.querySelectorAll('textarea').forEach(t => t.addEventListener('keydown', e => e.stopPropagation()));
      (body.querySelector('.copy') as HTMLButtonElement).onclick = async () => {
        try { await navigator.clipboard.writeText(code); toast('Copied.'); }
        catch { (body.querySelector('textarea.code') as HTMLTextAreaElement).select(); toast('Select and copy manually.'); }
      };
      (body.querySelector('.doimp') as HTMLButtonElement).onclick = () => {
        const ns = importSave((body.querySelector('.imp') as HTMLTextAreaElement).value);
        if (!ns) { toast('That code is not valid.'); return; }
        onReplace(ns); toast('Save imported.'); close('import');
      };
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    function reset() {
      body.dataset.view = 'reset';
      body.innerHTML = `<div class="title">Start over?</div>
        <div class="subtitle">This erases all progress: level, embers, cleared quests, bosses, phantoms. Consider copying your save code first.</div>
        <div class="row"><button class="btn yes" style="border-color:var(--bad);color:var(--bad)">Erase and start over</button><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
      (body.querySelector('.yes') as HTMLButtonElement).onclick = () => {
        // start this path over; other paths' sleeping progress stays
        const path = s.path ?? 'python';
        onReplace({ ...freshState(path), seenIntro: path !== 'python', paths: s.paths, look: s.look });
        close('reset');
      };
      (body.querySelector('.back') as HTMLButtonElement).onclick = main;
    }

    main();
  });
}

export function help(body: HTMLElement, back: () => void, s: SaveState) {
  // H and F stay a riddle until you have earned what they call
  const { ride, fly } = MOUNTS[activePath()], mount = (id: string) => (s.gear[id] ? esc(gearList().find(g => g.id === id)!.name) : '');
  const steed = mount('steed'), wings = mount('dragon');
  body.dataset.view = 'help';
  body.innerHTML = `<div class="title">How to play</div>
    <div style="line-height:1.6">
      <p class="meta">The ready-made heroes in the character screen come from the free Ninja Adventure asset pack by Pixel-boy (CC0).</p>
      <p class="touch-only"><b>On a phone:</b> drag anywhere on the left half of the screen to move. ${cosy() ? 'The leaf button tends' : '⚔ swings the sword'}, <b>E</b> (or tapping the prompt) interacts, 👤 opens your character, ☰ the menu. More buttons appear as you earn them. Pinch or use + / − to zoom. Answers in battle are just tapped.</p>
      ${cosy() ? '<p><b>Move</b> with WASD or the arrow keys. <b>Interact</b> with E or Enter when a prompt appears. <b>Space</b> is <b>tend</b>: trim a bush, gather firewood from a marked tree. <b>C</b> opens your character: your animal, scarf and charms.</p>' : `<p><b>Move</b> with WASD or the arrow keys. <b>Interact</b> with E or Enter when a prompt appears. <b>Space</b> swings your sword. <b>C</b> opens your character: stats, appearance, charms and amulets.</p>`}
      <p><b>H</b> and <b>F</b>: ${steed ? `<b>H</b> to ${ride.go} (${steed}), again to ${ride.stop}.` : ''} ${wings ? `<b>F</b> to fly (${wings}), again over open ground to land.` : ''} ${steed && wings ? '' : steed || wings ? 'The other one is still silent.' : `two keys that seem to do nothing. ${cosy() ? 'Make the right friends and try them again.' : 'Fell the right enemies and try them again.'}`}</p>
      <p><b>Breaking things:</b> bushes always break (they grow back when you rest). Withered trees and cracked rocks always break and may hide loot. A few ordinary-looking trees are hollow too…</p>
      <p><b>Chests</b> hold ${activePath() === 'forest' ? 'pages of the Engineer\'s Pocketbook (short engineering notes) and Hearth Wisdom (gentle tips on looking after yourself)' : activePath() === 'llm' ? 'pages of the Tracer\'s Notebook (notes on working with LLMs), laws of the machine' : activePath() === 'angular' ? 'pages of the Lamplit Tome (JavaScript, TypeScript and Angular notes), lore of the web' : 'Python tips (from <i>Python Tricks</i>), backend lore'}, curious facts, or a reminder to take a break. Some aren't chests at all. Everything you read goes into your <b>Tome</b> (in the menu, Esc).</p>
      ${cosy() ? '<p><b>Ask a friend</b> (I / II / III) when you are stuck: entry / up to specialist / any level. It counts as a step but earns no embers. At most 2 per help.</p>' : `<p><b>Skip Flasks</b> (I / II / III) skip a question in battle: entry / up to specialist / any level. A skipped question counts as a hit but earns no embers. At most 2 skips per fight.</p>`}
      ${cosy() ? '<p><b>Neighbours in trouble</b> each need help with one little job: 8 questions on one cluster of topics, 6 right answers finish it. Every neighbour you help gives you a piece for your burrow, and helping without a slip earns ★★★ and a golden copy.</p>' : `<p><b>Enemy camps</b> are quests: 8 questions on one cluster of topics. Land 6 hits to clear it. Clearing a camp raises your mastery for the region, which makes its bosses weaker against you. Camps can be replayed for practice.</p>`}
      ${cosy() ? '<p><b>Grumps</b> have big projects and are open from the start. Go early and you will need to be very careful; help the neighbours first and you can afford slips. Halfway comes the tricky part: predict the output, spot the bug, order the lines. Three right in a row is a brilliant idea.</p>' : `<p><b>Bosses</b> are open from the start. Go in early and you'll need to be near-flawless. Clear the camps first and you can afford mistakes. Phase II switches to harder questions: predict the output, spot the bug, order the lines. Three correct answers in a row land a critical hit.</p>`}
      ${cosy() ? '<p><b>HP carries between fights.</b> Rest at the hearth to restore HP and flasks. If your HP runs out you simply take a nap and wake up by the hearth. Your embers stay in your pocket. Wrong answers sting less here than in Pythonborne, and there are no poison lakes.</p>' : `<p><b>HP carries between fights.</b> Rest at the campfire to restore HP and flasks. If you die, you drop your unspent embers where you fell. Walk back to that spot to recover them. Die again first, and they're gone.</p>`}
      ${cosy() ? '<p><b>Forgotten notes</b> are questions you got wrong. They drift back after 1, 3 and 7 days. Read them right each time and they rest for good.</p>' : `<p><b>Phantoms</b> are questions you got wrong. They come back after 1, 3 and 7 days. Defeat them each time and they rest for good.</p>`}
      <p><b>The Forge</b> asks you to write real ${activePath() === 'forest' ? 'Python or JavaScript' : activePath() === 'angular' ? 'JavaScript' : activePath() === 'llm' ? 'Python (tokenizers, retrieval, agent loops, attention)' : 'Python'} that passes tests. Each challenge you pass tempers your weapon (more boss damage).</p>
      ${activePath() === 'sd' ? '<p><b>The Blueprint Path</b> has no forges. Its camps mix choice questions with <b>pick all that apply</b> (tick every right one; each option explains itself), <b>trace</b> (order the stops of a request) and <b>spot</b> (tap the broken box of a diagram). Its small bosses are <b>decision duels</b>: pick a solution card (best, fine or poor, and more than one can be best), then the boss strikes with that choice\'s downside and you pick the fix. Each one leaves a <b>pet</b>. The great boss is fought on the <b>design board</b>: requirements, estimates (a powers-of-ten slider), building with a coin budget, chaos attacks and trade-offs. Pets fight beside you there, and the great boss gives you a <b>car</b> (H to drive).</p>' : ''}
      <p><b>Charms and amulets</b> are accessories. You start able to wear one of each; every great enemy you fell lets you choose one more charm or amulet slot. Amulets trade one strength for another (double damage both ways, half HP for double embers…); the journal hints where they are.</p>
      ${cosy() ? '<p><b>Oops! Catch it!</b> Now and then a grump knocks something over, with a few lines of code on it. Pick what the code prints to catch it in time (arrows, WASD, 1–4 or tap).</p>' : `<p><b>Bosses strike back:</b> sometimes a boss winds up and shows a few lines of code. What it prints is where you dodge (arrows, WASD, 1–4 or tap).</p>`}
      ${cosy() ? '<p><b>Morning tea</b> at the hearth: three questions over a cup of tea once a day, and the teapot fills a little more. Miss a day and it only cools.</p><p><b>Your burrow</b> is behind the round green door next to the Hollow\'s hearth. Put the pieces you collect in it. Fill 10 spots and rest at the hearth to wake up well rested (+10% embers for a while).</p>' : `<p><b>The ember</b> at the campfire: one short omen a day keeps it growing. Miss a day and it only dims.</p>`}
      <p><b>Battle keys:</b> 1–4 to answer, Enter to continue, F flask, X 50/50, G ward, R scroll, K skip flask, H / J heavy or guarded (with the Gambler's Die), V lift the veil, Esc retreat.</p>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
  (body.querySelector('.back') as HTMLButtonElement).onclick = back;
}
