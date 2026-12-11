// The Coliseum: the leaderboard and the Duel Pit under one roof, reachable from anywhere (P or the
// Coliseum button), not only from a campfire or the Proving Grounds.
import { MANIFEST, PATH_IDS, activePath, cosy, type PathId } from '../content';
import { type SaveState, saveState, rankTitle } from '../game/state';
import { fetchBoard, publishEntry, removeEntry, cleanHandle, myId, defaultHandle, type Row } from '../game/leaderboard';
import { layer, closeLayer, esc } from './overlay';

/** Draws the leaderboard into `body`; `back` is called by its Back button. */
export function renderBoard(body: HTMLElement, s: SaveState, back: () => void) {
  body.dataset.view = 'board';
  let path: PathId = activePath();
  const lands = () => MANIFEST[path];
  const fmtDate = (t: number) => t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '?';
  const ago = (t: number) => {
    if (!t) return '';
    const d = Math.floor((Date.now() - t) / 86400000);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : d < 365 ? (Math.round(d / 30) === 1 ? 'a month ago' : `${Math.round(d / 30)} months ago`) : (Math.round(d / 365) === 1 ? 'a year ago' : `${Math.round(d / 365)} years ago`);
  };
  const pace = (r: Row) => {
    if (!r.lands || !r.lastAt) return '';
    const d = Math.max(0, Math.round((r.lastAt - r.startedAt) / 86400000));
    return d === 0 ? 'within a day of starting' : `${d} day${d > 1 ? 's' : ''} after starting`;
  };
  const row = (r: Row, i: number) => {
    const land = r.furthest >= 0 ? lands()[r.furthest]?.name ?? '' : '';
    const ng = path === 'angular';
    const feats = [r.wyrm ? `<span title="${ng ? 'Felled the Main-Thread Leech (and won Lampwing)' : 'Felled the hidden wyrm (and won a dragon)'}">${ng ? '🦇' : '🐉'}</span>` : '', r.elderhorn ? `<span title="${ng ? 'Crossed the Old Ward to its root door' : 'Crossed the Eternal City to its root door'}">${ng ? '🔥' : '🦌'}</span>` : '', r.golds ? `<span title="Gold shrine medals">🥇${r.golds}</span>` : '', r.duelWins ? `<span title="Duels won">⚔${r.duelWins}</span>` : ''].filter(Boolean).join(' ');
    return `<div class="item lb-row ${r.me ? 'lb-me' : ''}">
      <span class="lb-rank">${i + 1}</span>
      <span style="flex:1"><b>${esc(r.handle)}</b>${r.me ? ' <small class="gold">(you)</small>' : ''} <small class="lb-title">${esc(rankTitle(r.lands, path))}</small><br>
        <small>${r.lands ? `Cleared ${r.lands}/${lands().length} lands · furthest: ${esc(land)}${pace(r) ? ` · ${pace(r)}` : ''}` : 'Still walking the first land'}</small></span>
      <span style="text-align:right">${feats}<br><small class="muted" title="${esc(fmtDate(r.startedAt))}">started ${esc(fmtDate(r.startedAt))}<br>${esc(ago(r.startedAt))}</small></span>
    </div>`;
  };
  const render = (state: 'loading' | 'off' | 'ok', rows: Row[] = [], note = '') => {
    const mine = s.leaderboard ?? { on: false, handle: '' };
    body.innerHTML = `<div class="title">Leaderboard</div>
      <div class="subtitle">How far other wanderers have come: lands cleared and when they began. Not time played. Anyone can look; you appear only if you choose to. Each path has its own board.</div>
      <div class="row lb-paths" style="gap:6px;margin-top:8px">${PATH_IDS.map(p => `<button class="btn ${p === path ? 'primary' : ''}" data-path="${p}" style="padding:3px 10px;font-size:12px">${p === 'angular' ? 'The Angular Path' : p === 'llm' ? 'The Neon Path' : p === 'sd' ? 'The Blueprint Path' : p === 'forest' ? 'Hearthwood' : 'The Python Path'}</button>`).join('')}</div>
      <div class="sect" style="margin:10px 0">
        <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" class="lb-on" ${mine.on ? 'checked' : ''}> <span>Show my progress on the leaderboard</span></label>
        <div class="row" style="margin-top:6px;gap:6px"><span class="meta">Name shown:</span><input class="lb-handle" maxlength="24" value="${esc(mine.handle)}" placeholder="${esc(handleHint)}" style="flex:1;min-width:0;background:#14101a;color:#f0e6d0;border:1px solid var(--line);padding:5px 8px;font:inherit"><button class="btn lb-save">Save</button></div>
        <div class="meta lb-note" style="margin-top:4px">${esc(note)}</div>
      </div>
      <div class="list">${state === 'loading' ? '<div class="meta">Reading the board…</div>' : state === 'off' ? '<div class="meta">The leaderboard can\'t be reached from here (it works in the published game while signed in).</div>' : rows.length ? rows.map(row).join('') : '<div class="meta">Nobody is on the board yet. Be the first.</div>'}</div>
      <div class="row" style="margin-top:14px"><button class="btn back"><span class="kbd">Esc</span>Back</button></div>`;
    (body.querySelector('.back') as HTMLButtonElement).onclick = back;
    body.querySelectorAll<HTMLButtonElement>('[data-path]').forEach(b => b.onclick = () => { path = b.dataset.path as PathId; load(); });
    const box = body.querySelector('.lb-on') as HTMLInputElement, hInput = body.querySelector('.lb-handle') as HTMLInputElement;
    hInput.addEventListener('keydown', e => e.stopPropagation());
    const apply = async (msg: string) => {
      s.leaderboard = { on: box.checked, handle: cleanHandle(hInput.value) };
      saveState(s, true);
      let out = msg;
      if (s.leaderboard.on) {
        const r = await publishEntry(s);
        if (r === 'denied') { out = 'Your account can\'t post to this board (only people in the game owner\'s organization can). You can still look.'; s.leaderboard.on = false; saveState(s, true); }
        else if (r === 'unavailable') out = 'Saved. The board can\'t be reached right now; your entry will be posted next time.';
      } else await removeEntry();
      load(out);
    };
    box.onchange = () => apply(box.checked ? 'You are on the board.' : 'You have been taken off the board.');
    (body.querySelector('.lb-save') as HTMLButtonElement).onclick = () => apply('Name saved.');
  };
  let handleHint = 'your name on the board';
  const load = async (note = '') => {
    render('loading', [], note);
    const id = await myId();
    if (id) handleHint = defaultHandle(id);
    const b = await fetchBoard(path);
    if (!body.isConnected || body.dataset.view !== 'board') return;
    if (!b) render('off', [], note); else render('ok', b.rows, note);
  };
  load();
}

export function openColiseum(s: SaveState, actions: { duel: () => Promise<void>; tower: () => Promise<void> }): Promise<void> {
  return new Promise(resolve => {
    const el = layer(`<div class="panel coliseum" style="width:min(860px,95vw)"><div class="col-body"></div></div>`);
    const body = el.querySelector('.col-body') as HTMLElement;
    const close = () => { window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(); };
    const onKey = (e: KeyboardEvent) => {
      if (el.style.display === 'none') return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (body.dataset.view === 'hub') close(); else hub(); }
    };
    window.addEventListener('keydown', onKey, true);
    function hub() {
      body.dataset.view = 'hub';
      const d = s.duels ?? { wins: 0, losses: 0, beaten: {} };
      const fair = cosy();
      body.innerHTML = `<div class="col-banner"><span>${fair ? 'THE VILLAGE FAIR' : 'THE COLISEUM'}</span><small>${fair ? 'Stalls, bunting and friendly games' : 'Where wanderers measure themselves'}</small></div>
        <div class="col-arches">${Array.from({ length: 7 }, () => '<i></i>').join('')}</div>
        <div class="col-tiles">
          <button class="btn col-tile" data-go="duel"><span class="col-ico">${fair ? '🎪' : '⚔'}</span><b>${fair ? 'Friendly match' : 'The Duel Pit'}</b><small>${fair ? 'A quiz race against a friend at the fair or another player\'s ghost. A shrine game buys a head start; first to 5 right answers wins.' : 'Race a rival knight or another wanderer\'s ghost. A shrine game buys a head start; first to 5 right answers wins.'}</small><span class="gold">${d.wins} won · ${d.losses} lost</span></button>
          <button class="btn col-tile" data-go="tower"><span class="col-ico">${fair ? '🥧' : '🗼'}</span><b>${fair ? 'The Endless Bake-off' : 'The Proving Tower'}</b><small>${fair ? 'Pick a topic of this realm and finish one bake after another. Practice, so a tired oven costs nothing; long runs sometimes leave a little gift behind.' : 'Pick a topic of this land and climb floor by floor. Practice, so death costs nothing; high floors sometimes leave gear, a charm or an amulet behind.'}</small><span class="gold">${fair ? `best ${Math.max(0, ...Object.values(s.arena ?? {}))} bakes` : `best floor ${Math.max(0, ...Object.values(s.arena ?? {})) + 1}`}</span></button>
          <button class="btn col-tile" data-go="board"><span class="col-ico">${fair ? '📜' : '🏛'}</span><b>${fair ? 'The Fair Board' : 'Hall of Wanderers'}</b><small>${fair ? 'The leaderboard: realms explored, friends made, and when each player began.' : 'The leaderboard: lands cleared, ranks, feats and when each wanderer began.'}</small><span class="gold">${s.leaderboard?.on ? 'you are listed' : 'you are not listed'}</span></button>
        </div>
        <div class="row" style="margin-top:14px"><button class="btn leave"><span class="kbd">Esc</span>${fair ? 'Leave the fair' : 'Leave the Coliseum'}</button></div>`;
      (body.querySelector('.leave') as HTMLButtonElement).onclick = close;
      (body.querySelector('[data-go=board]') as HTMLButtonElement).onclick = () => renderBoard(body, s, hub);
      (body.querySelector('[data-go=tower]') as HTMLButtonElement).onclick = async () => {
        el.style.display = 'none';
        await actions.tower();
        el.style.display = '';
        hub();
      };
      (body.querySelector('[data-go=duel]') as HTMLButtonElement).onclick = async () => {
        el.style.display = 'none';
        await actions.duel();
        el.style.display = '';
        hub();
      };
    }
    hub();
  });
}
