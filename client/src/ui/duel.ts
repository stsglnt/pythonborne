// The Duel Pit: a race against a rival knight (a bot, until there are more players).
//  Round 1, the warm-up: both of you play the same shrine mini-game; each medal of difference is
//    a 4-second head start in round 2.
//  Round 2, the race: answer questions against the clock. Every right answer lands a strike on your
//    rival; every wrong one stuns you for 7 seconds, which counts toward your time. First to five
//    strikes wins. The rival answers at its own pace and makes its own mistakes.
import type { Question, McqQuestion } from '../content/types';
import { HF } from '../art/hero';
import { layer, closeLayer, esc, richText, highlight, shuffle } from './overlay';
import { MINIGAMES, playMini, medalFor, MEDALS, pathGames } from '../minigames';
import { sheetImage, sheetPortrait } from '../game/look';
import { recordWrong, markAsked, freshFirst } from '../game/state';
import type { SaveState } from '../game/state';
import { cosy } from '../content';

export interface Rival {
  id: string; name: string; title: string; sheet: string;
  /** seconds to answer one question */
  pace: [number, number];
  accuracy: number;
  /** chance of each warm-up medal (none, bronze, silver, gold) */
  medals: [number, number, number, number];
  reward: number;
}

export const RIVALS: Rival[] = [
  { id: 'lint', name: 'Squire Lint', title: 'Fusses over every line', sheet: 'Villager2', pace: [10, 16], accuracy: 0.62, medals: [0.35, 0.45, 0.17, 0.03], reward: 120 },
  { id: 'pep', name: 'Dame Pep Eight', title: 'Style is a weapon', sheet: 'Knight', pace: [7, 12], accuracy: 0.76, medals: [0.15, 0.35, 0.35, 0.15], reward: 240 },
  { id: 'recur', name: 'The Recursive Knight', title: 'Calls itself until you fall', sheet: 'KnightGold', pace: [4.5, 8], accuracy: 0.88, medals: [0.03, 0.17, 0.4, 0.4], reward: 400 },
];

/** Hearthwood: the same rivals as friendly neighbours at the Village Fair (same pace and rewards) */
const COSY_RIVALS: Record<string, { name: string; title: string; sheet: string }> = {
  lint: { name: 'Tilly Thimble', title: 'Checks every stitch twice', sheet: 'Villager2' },
  pep: { name: 'Old Pepperpot', title: 'Very fond of neat handwriting', sheet: 'OldMan2' },
  recur: { name: 'Professor Bramble', title: 'Answers before you finish asking', sheet: 'Monk' },
};
/** the rivals as this game shows them */
const rivals = (): Rival[] => cosy() ? RIVALS.map(r => ({ ...r, ...COSY_RIVALS[r.id] })) : RIVALS;
const pitName = () => cosy() ? 'Friendly match' : 'The Duel Pit';

const STRIKES = 5, STUN = 7, HEADSTART_PER_MEDAL = 4;

export interface DuelSetup {
  state: SaveState;
  /** other players' ghosts to choose from (may be empty) */
  ghosts?: Ghost[];
  hero: HTMLCanvasElement;
  /** the lands the player has opened: a duel is fought on one of them, with only its questions and its shrine games */
  areas: DuelArea[];
}
export interface DuelArea { id: string; name: string; index: number; pool: Question[] }

export type DuelOutcome = { result: 'win' | 'lose' | 'left'; area?: string; rival?: Rival; you?: number; them?: number; answered?: number; correct?: number; ghost?: boolean };

/** Another player's ghost: it races at the pace and accuracy their own duels recorded. */
export interface Ghost { id: string; handle: string; pace: number; acc: number; golds: number; title: string; /** index of the furthest land they have opened */ reach: number }
const GHOST_SHEETS = ['NinjaBlue', 'Samurai', 'Monk', 'Hunter', 'NinjaRed', 'SorcererBlack', 'Inspector', 'MaskFrog', 'Noble', 'Shaman'];
export function ghostRival(g: Ghost): Rival {
  const h = [...g.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const gold = Math.min(1, g.golds / 12);
  return {
    id: 'ghost:' + g.id, name: g.handle, title: `${g.title} · a wanderer's ghost`, sheet: GHOST_SHEETS[h % GHOST_SHEETS.length],
    pace: [Math.max(2.5, g.pace * 0.8), Math.max(4, g.pace * 1.25)], accuracy: Math.max(0.3, Math.min(0.97, g.acc)),
    medals: [0.3 - gold * 0.25, 0.35 - gold * 0.15, 0.25 + gold * 0.1, 0.1 + gold * 0.3], reward: 200,
  };
}

/** Pick a rival, play the warm-up, then race. */
export async function openDuelPit(o: DuelSetup): Promise<DuelOutcome> {
  const pick = await chooseRival(o.state, o.ghosts ?? [], o.areas);
  if (!pick) return { result: 'left' };
  const { rival, area } = pick;
  // round 1: the warm-up, a shrine game of the chosen land
  const games = MINIGAMES.filter(g => g.region === area.id);
  const game = shuffle(games.length ? games : pathGames())[0];
  await notice(`<div class="title">Round 1 · Warm-up</div>
    <p style="line-height:1.6"><b>${esc(rival.name)}</b> and you both play <b>${esc(game.name)}</b>. You get <b>one run</b>. Each medal you finish ahead becomes a <b>${HEADSTART_PER_MEDAL}-second head start</b> in the race (and each medal behind, a head start for your rival).</p>`, 'To the shrine');
  const res = await playMini(game, { best: 0, hostImg: sheetPortrait(rival.sheet, 5), once: true });
  const mine = res.runs ? medalFor(game, Math.max(0, res.best)) : 0;
  const theirs = pickMedal(rival.medals);
  const head = (mine - theirs) * HEADSTART_PER_MEDAL; // > 0: you start first
  await notice(`<div class="title">Warm-up result</div>
    <div class="list"><div class="item"><span>You</span><b>${mine ? MEDALS[mine] : 'No medal'}</b></div><div class="item"><span>${esc(rival.name)}</span><b>${theirs ? MEDALS[theirs] : 'No medal'}</b></div></div>
    <p style="line-height:1.6">${head > 0 ? `You start the race <b>${head} seconds</b> ahead.` : head < 0 ? `${esc(rival.name)} starts <b>${-head} seconds</b> ahead.` : 'Nobody gets a head start.'}</p>
    <p class="meta">${cosy() ? `Round 2: first to ${STRIKES} right answers wins. A slip makes you pause for ${STUN} seconds.` : `Round 2: first to land ${STRIKES} strikes wins. A wrong answer stuns you for ${STUN} seconds.`}</p>`, 'Begin the race');
  // round 2: the race
  const qs = freshFirst(o.state, shuffle(area.pool.filter((q): q is McqQuestion => q.type === 'mcq'))).slice(0, 40);
  return { ...(await race(o, rival, qs, head)), area: area.id };
}

function pickMedal(p: number[]): number { let r = Math.random(); for (let i = 0; i < p.length; i++) { r -= p[i]; if (r <= 0) return i; } return 0; }

function notice(html: string, label: string): Promise<void> {
  return new Promise(res => {
    const el = layer(`<div class="panel" style="width:min(560px,94vw)">${html}<div class="row" style="margin-top:12px"><button class="btn primary go"><span class="kbd">Enter</span>${esc(label)}</button></div></div>`);
    const done = () => { window.removeEventListener('keydown', k, true); closeLayer(el); res(); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); done(); } };
    window.addEventListener('keydown', k, true);
    (el.querySelector('.go') as HTMLButtonElement).onclick = done;
  });
}

function chooseRival(s: SaveState, ghosts: Ghost[], areas: DuelArea[]): Promise<{ rival: Rival; area: DuelArea } | null> {
  return new Promise(res => {
    const rec = s.duels ?? { wins: 0, losses: 0, beaten: {} };
    // the newest land opened is the default arena
    let area = areas[areas.length - 1];
    const el = layer(`<div class="panel" style="width:min(680px,94vw)"><div class="duel-choose"></div></div>`);
    const root = el.querySelector('.duel-choose') as HTMLElement;
    const done = (v: { rival: Rival; area: DuelArea } | null) => { window.removeEventListener('keydown', k, true); closeLayer(el); res(v); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); done(null); } };
    window.addEventListener('keydown', k, true);
    const render = () => {
      // a ghost can only duel on lands its player has reached
      const ghostRivals = ghosts.filter(g => g.reach >= area.index).map(ghostRival);
      root.innerHTML = `
      <div class="title">${pitName()}</div>
      <div class="subtitle">${cosy() ? 'A quiz race at the fair.' : 'A race, not a brawl.'} Round 1: the same shrine game for both of you; medals buy a head start. Round 2: first to ${STRIKES} right answers wins; ${cosy() ? `a slip makes you pause for ${STUN} s` : `a wrong answer stuns you for ${STUN} s`}. Practice only: nothing is lost if you lose.</div>
      <div class="meta" style="margin:4px 0 6px">Your record: <b>${rec.wins}</b> won · <b>${rec.losses}</b> lost</div>
      <h3 class="gold" style="font-family:Cinzel,serif;margin:10px 0 6px">Choose the land</h3>
      <div class="meta" style="margin-bottom:6px">Both of you answer only this land's questions, and the warm-up is one of its shrine games.</div>
      <div class="duel-areas">${areas.map((a, i) => `<button class="btn duel-area${a.id === area.id ? ' on' : ''}" data-a="${i}">${esc(a.name)}<br><small>${a.pool.filter(q => q.type === 'mcq').length} questions</small></button>`).join('')}</div>
      <h3 class="gold" style="font-family:Cinzel,serif;margin:14px 0 6px">${cosy() ? 'Friends at the fair' : 'Knights of the Pit'}</h3>
      <div class="list">${rivals().map((r, i) => `<button class="btn item duel-pick" data-i="${i}" style="width:100%">
        <img src="${sheetPortrait(r.sheet, 3)}" width="48" height="48" style="image-rendering:pixelated;flex:none" alt="">
        <span style="flex:1;text-align:left"><b>${esc(r.name)}</b>${rec.beaten?.[r.id] ? ' <small class="ok">beaten</small>' : ''}<br><small>${esc(r.title)} · answers in ${r.pace[0]}–${r.pace[1]} s, right ${Math.round(r.accuracy * 100)}% of the time</small></span>
        <span class="gold" style="white-space:nowrap">${r.reward} embers</span></button>`).join('')}</div>
      <h3 class="gold" style="font-family:Cinzel,serif;margin:14px 0 6px">Wanderers' ghosts</h3>
      <div class="meta" style="margin-bottom:6px">Real players from the leaderboard who have reached ${esc(area.name)}. Their ghost races at the pace and accuracy their own duels recorded. Live duels against someone online are not here yet.</div>
      <div class="list">${ghostRivals.length ? ghostRivals.map((r, i) => `<button class="btn item duel-pick" data-g="${i}" style="width:100%">
        <img src="${sheetPortrait(r.sheet, 3)}" width="48" height="48" style="image-rendering:pixelated;flex:none;opacity:.8;filter:drop-shadow(0 0 4px #9ad8ff)" alt="">
        <span style="flex:1;text-align:left"><b>${esc(r.name)}</b>${rec.beaten?.[r.id] ? ' <small class="ok">beaten</small>' : ''}<br><small>${esc(r.title)} · about ${Math.round((r.pace[0] + r.pace[1]) / 2)} s per answer, right ${Math.round(r.accuracy * 100)}%</small></span>
        <span class="gold" style="white-space:nowrap">${r.reward} embers</span></button>`).join('') : `<div class="meta">No ghosts for this land yet. Players appear here once they are on the leaderboard, have reached it and have fought a few duels.</div>`}</div>
      <div class="row" style="margin-top:12px"><button class="btn leave"><span class="kbd">Esc</span>Leave</button></div>`;
      root.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => b.onclick = () => { area = areas[+b.dataset.a!]; render(); });
      root.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => done({ rival: rivals()[+b.dataset.i!], area }));
      root.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.onclick = () => done({ rival: ghostRivals[+b.dataset.g!], area }));
      (root.querySelector('.leave') as HTMLButtonElement).onclick = () => done(null);
    };
    render();
  });
}

// ---------- round 2: the race, with its own little arena ----------
type Fx = { t0: number; dur: number; draw: (g: CanvasRenderingContext2D, t: number) => void };

function race(o: DuelSetup, rival: Rival, qs: McqQuestion[], head: number): Promise<DuelOutcome> {
  return new Promise(resolve => {
    const s = o.state;
    const el = layer(`<div class="duel-root">
      <canvas class="duel-canvas"></canvas>
      <div class="duel-top">
        <div class="duel-side"><b>You</b><div class="duel-pips you"></div><div class="duel-time you"></div></div>
        <div class="duel-mid"><div class="duel-title">${pitName()}</div><div class="duel-status meta"></div></div>
        <div class="duel-side right"><b>${esc(rival.name)}</b><div class="duel-pips them"></div><div class="duel-time them"></div></div>
      </div>
      <div class="panel duel-q"><div class="qbox"></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn forfeit"><span class="kbd">Esc</span>Forfeit</button></div></div>
    </div>`, 'duel-layer');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const qbox = el.querySelector('.qbox') as HTMLElement;
    const status = el.querySelector('.duel-status') as HTMLElement;
    const W = 320, H = 180;

    // race state
    const me = { strikes: 0, stun: 0, frozen: Math.max(0, -head), time: 0, hit: 0, lunge: 0, answered: 0, correct: 0 };
    const foe = { strikes: 0, stun: 0, frozen: Math.max(0, head), time: 0, hit: 0, lunge: 0, next: 0 };
    let qi = 0, current: McqQuestion | null = null, order: number[] = [], locked = false;
    let countdown = 3.2, over = false, done = false, t = 0;
    const fx: Fx[] = [];
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; c: string }[] = [];
    const scheduleFoe = () => { foe.next = rival.pace[0] + Math.random() * (rival.pace[1] - rival.pace[0]); };
    scheduleFoe();

    const rivalImg = sheetImage(rival.sheet);
    const HX = 92, FX = 228, GY = 138;

    function pips() {
      (el.querySelector('.duel-pips.you') as HTMLElement).innerHTML = Array.from({ length: STRIKES }, (_, i) => `<i class="${i < me.strikes ? 'on' : ''}"></i>`).join('');
      (el.querySelector('.duel-pips.them') as HTMLElement).innerHTML = Array.from({ length: STRIKES }, (_, i) => `<i class="${i < foe.strikes ? 'on' : ''}"></i>`).join('');
      (el.querySelector('.duel-time.you') as HTMLElement).textContent = `${me.time.toFixed(1)} s${me.stun > 0 ? ` · ${cosy() ? 'pausing' : 'stunned'} ${Math.ceil(me.stun)}` : me.frozen > 0 && countdown <= 0 ? ` · waits ${Math.ceil(me.frozen)}` : ''}`;
      (el.querySelector('.duel-time.them') as HTMLElement).textContent = `${foe.time.toFixed(1)} s${foe.stun > 0 ? ` · ${cosy() ? 'pausing' : 'stunned'} ${Math.ceil(foe.stun)}` : foe.frozen > 0 && countdown <= 0 ? ` · waits ${Math.ceil(foe.frozen)}` : ''}`;
    }

    function nextQuestion() {
      current = qs[qi++ % qs.length];
      markAsked(o.state, current.id);
      order = shuffle(current.options.map((_, i) => i));
      locked = false;
      qbox.innerHTML = `<div style="font-size:15px;line-height:1.5">${richText(current.q)}</div>
        ${current.code ? `<pre class="code">${highlight(current.code)}</pre>` : ''}
        <div class="opts">${order.map((oi, n) => `<button class="btn opt" data-oi="${oi}"><span class="kbd">${n + 1}</span><span>${richText(current!.options[oi])}</span></button>`).join('')}</div>`;
      qbox.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => b.onclick = () => answer(+b.dataset.oi!));
      refreshLock();
    }
    function refreshLock() {
      const blocked = countdown > 0 || me.frozen > 0 || me.stun > 0 || over;
      qbox.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => { if (!b.classList.contains('correct') && !b.classList.contains('wrong')) b.disabled = blocked; });
      qbox.classList.toggle('duel-blocked', blocked);
    }

    function answer(oi: number) {
      if (!current || locked || over || countdown > 0 || me.frozen > 0 || me.stun > 0) return;
      locked = true;
      const ok = oi === current.answer;
      me.answered++; if (ok) me.correct++;
      qbox.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => { const i = +b.dataset.oi!; if (i === current!.answer) b.classList.add('correct'); else if (i === oi) b.classList.add('wrong'); b.disabled = true; });
      if (ok) { me.strikes++; strike('me'); }
      else { me.stun = STUN; recordWrong(s, current.id); stunFx('me'); }
      pips();
      if (me.strikes >= STRIKES) return end('win');
      window.setTimeout(() => { if (!over) nextQuestion(); }, ok ? 450 : 900);
    }

    // ---- visuals ----
    function strike(who: 'me' | 'foe') {
      const from = who === 'me' ? HX : FX, to = who === 'me' ? FX : HX;
      const col = who === 'me' ? '#9ad8ff' : '#ff9a50';
      (who === 'me' ? me : foe).lunge = 1;
      fx.push({ t0: t, dur: 0.38, draw: (gg, k) => {
        // a glowing bolt with a trail, arcing between the fighters
        const x = from + (to - from) * k, y = GY - 22 - Math.sin(k * Math.PI) * 26;
        for (let i = 0; i < 6; i++) { const kk = Math.max(0, k - i * 0.04); const tx = from + (to - from) * kk, ty = GY - 22 - Math.sin(kk * Math.PI) * 26; gg.globalAlpha = 0.5 - i * 0.08; gg.fillStyle = col; gg.fillRect(tx - 2, ty - 2, 4, 4); }
        gg.globalAlpha = 1; gg.fillStyle = '#ffffff'; gg.fillRect(x - 2, y - 2, 4, 4); gg.fillStyle = col; gg.fillRect(x - 3, y - 1, 6, 2); gg.fillRect(x - 1, y - 3, 2, 6);
      } });
      window.setTimeout(() => {
        (who === 'me' ? foe : me).hit = 1;
        for (let i = 0; i < 18; i++) sparks.push({ x: to, y: GY - 22, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 80, life: 0.6, c: Math.random() < 0.5 ? col : '#ffffff' });
        fx.push({ t0: t, dur: 0.25, draw: (gg, k) => { gg.globalAlpha = 0.6 * (1 - k); gg.strokeStyle = '#ffffff'; gg.lineWidth = 2; gg.beginPath(); gg.arc(to, GY - 22, 6 + k * 22, 0, 7); gg.stroke(); gg.globalAlpha = 1; } });
      }, 380);
    }
    function stunFx(who: 'me' | 'foe') {
      const x = who === 'me' ? HX : FX;
      fx.push({ t0: t, dur: 0.9, draw: (gg, k) => { gg.globalAlpha = 1 - k; gg.fillStyle = '#ff6050'; gg.font = '700 10px Inter, sans-serif'; gg.textAlign = 'center'; gg.fillText(cosy() ? `PAUSE +${STUN}s` : `STUNNED +${STUN}s`, x, GY - 52 - k * 12); gg.globalAlpha = 1; } });
    }

    function drawArena(ext: number) {
      const L = -ext, R = W + ext, WW = W + 2 * ext;
      // night sky above the rim of the coliseum
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0c0612'); sky.addColorStop(0.5, '#2a1420'); sky.addColorStop(1, '#3a2018');
      g.fillStyle = sky; g.fillRect(L, 0, WW, H);
      g.fillStyle = 'rgba(255,240,220,.6)'; for (let i = 0; i < 40; i++) g.fillRect(L + (i * 53) % WW, (i * 29) % 34, 1, 1);
      // the far curve of the coliseum: three tiers of arches, curving down at the sides
      const tier = (y: number, h: number, step: number, col: string, hole: string) => {
        for (let x = L - step; x < R + step; x += step) {
          const curve = Math.pow((x - W / 2) / (WW / 2), 2) * 10;
          const yy = y + curve;
          g.fillStyle = col; g.fillRect(x, yy, step, h);
          g.fillStyle = hole; g.fillRect(x + step * 0.22, yy + h * 0.28, step * 0.56, h * 0.72);
          g.beginPath(); g.arc(x + step / 2, yy + h * 0.28, step * 0.28, Math.PI, 0); g.fill();
        }
      };
      tier(22, 16, 16, '#4a3428', '#150a0a');
      tier(38, 18, 20, '#563c2c', '#1a0c0a');
      tier(56, 20, 26, '#624432', '#200e0a');
      // banners hanging between arches
      for (const [x, c] of [[60, '#a02828'], [W - 60, '#28508a'], [W / 2, '#c8a040']] as [number, string][]) {
        const sway = Math.sin(t * 2 + x) * 1;
        g.fillStyle = c; g.fillRect(x - 5 + sway, 24, 10, 22); g.beginPath(); g.moveTo(x - 5 + sway, 46); g.lineTo(x + sway, 50); g.lineTo(x + 5 + sway, 46); g.fill();
      }
      // the crowd in the lowest stand, bobbing and cheering
      g.fillStyle = '#2a1812'; g.fillRect(L, 78, WW, 26);
      for (let i = 0; i < Math.ceil(WW / 7); i++) {
        const x = L + i * 7 + 2, cheer = (me.hit > 0.3 || foe.hit > 0.3) ? Math.abs(Math.sin(t * 12 + i)) * 2 : 0;
        const y = 82 + (i % 3) * 5 + Math.sin(t * 3 + i * 1.7) * 0.8 - cheer;
        g.fillStyle = ['#3e261c', '#4a2e22', '#36201a'][i % 3]; g.fillRect(x, y, 5, 6); g.fillRect(x + 1, y - 3, 3, 3);
      }
      // the arena wall with torches
      g.fillStyle = '#5a3a26'; g.fillRect(L, 104, WW, 8); g.fillStyle = '#7a5434'; g.fillRect(L, 104, WW, 2);
      for (let x = 24 - Math.ceil(ext / 92) * 92; x < R; x += 92) {
        const f = Math.sin(t * 14 + x) * 1.2;
        g.fillStyle = '#2a1a10'; g.fillRect(x - 1, 94, 2, 10);
        g.fillStyle = '#ff8a30'; g.fillRect(x - 2, 89 + f * 0.3, 4, 5); g.fillStyle = '#ffe070'; g.fillRect(x - 1, 90, 2, 3);
        g.globalAlpha = 0.14; g.fillStyle = '#ff9a40'; g.beginPath(); g.arc(x, 92, 14 + f, 0, 7); g.fill(); g.globalAlpha = 1;
      }
      // sand floor
      const fl = g.createLinearGradient(0, 112, 0, H); fl.addColorStop(0, '#7a5a34'); fl.addColorStop(1, '#4a321a');
      g.fillStyle = fl; g.fillRect(L, 112, WW, H - 112);
      g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 80; i++) g.fillRect(L + (i * 37) % WW, 114 + (i * 13) % (H - 116), 2, 1);
      g.strokeStyle = 'rgba(255,220,160,.14)'; g.lineWidth = 1; g.beginPath(); g.ellipse(W / 2, GY, 120, 16, 0, 0, 7); g.stroke();
      g.beginPath(); g.ellipse(W / 2, GY, 40, 6, 0, 0, 7); g.stroke();
    }

    function drawFighter(x: number, who: 'me' | 'foe') {
      const st = who === 'me' ? me : foe;
      const dir = who === 'me' ? 1 : -1;
      const ox = st.lunge * 10 * dir - st.hit * 6 * dir + (st.hit > 0 ? (Math.random() - 0.5) * 3 : 0);
      const bob = Math.sin(t * 4 + (who === 'me' ? 0 : 1.5)) * 1;
      g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, GY + 1, 14, 3, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      const size = 48, dx = Math.round(x + ox - size / 2), dy = Math.round(GY - size + bob);
      if (who === 'me') {
        const fr = 4 + (Math.floor(t * 4) % 2);
        g.drawImage(o.hero, fr * HF, 0, HF, HF, dx, dy, size, size);
      } else if (rivalImg) {
        g.drawImage(rivalImg, 2 * 16, (Math.floor(t * 4) % 2) * 16, 16, 16, dx, dy, size, size);
      }
      if (st.hit > 0) { g.globalAlpha = st.hit * 0.6; g.fillStyle = '#ffffff'; g.fillRect(dx + 8, dy + 4, size - 16, size - 6); g.globalAlpha = 1; }
      // stun: stars circling the head
      if (st.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; g.fillStyle = '#ffe070'; g.fillRect(Math.round(x + Math.cos(a) * 9), Math.round(dy - 2 + Math.sin(a) * 3), 2, 2); }
      // waiting out the rival's head start
      if (st.frozen > 0 && countdown <= 0) { g.globalAlpha = 0.5; g.fillStyle = '#9ad8ff'; g.font = '700 9px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(`${Math.ceil(st.frozen)}`, x, dy - 4); g.globalAlpha = 1; }
      // the rival thinking
      if (who === 'foe' && !over && countdown <= 0 && foe.frozen <= 0 && foe.stun <= 0) { g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) if (Math.floor(t * 3) % 4 > i) g.fillRect(x - 5 + i * 4, dy - 6, 2, 2); }
    }

    function draw() {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(r.width * dpr)) { canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); }
      // fit the height; a wider screen just shows more of the coliseum to either side
      const sc = Math.min(canvas.height / H, canvas.width / W * 1.6);
      const ext = Math.max(0, (canvas.width / sc - W) / 2);
      g.setTransform(sc, 0, 0, sc, (canvas.width - W * sc) / 2, canvas.height - H * sc);
      g.imageSmoothingEnabled = false;
      drawArena(ext);
      drawFighter(HX, 'me'); drawFighter(FX, 'foe');
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], k = (t - f.t0) / f.dur; if (k >= 1) { fx.splice(i, 1); continue; } f.draw(g, k); }
      for (const p of sparks) { g.globalAlpha = Math.max(0, p.life / 0.6); g.fillStyle = p.c; g.fillRect(p.x, p.y, 2, 2); }
      g.globalAlpha = 1;
      if (countdown > 0) {
        const n = Math.ceil(countdown - 0.2);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-ext, 0, W + 2 * ext, H);
        g.fillStyle = '#e8c170'; g.font = '700 40px Cinzel, Georgia, serif'; g.textAlign = 'center';
        g.fillText(n > 0 ? String(n) : 'DUEL!', W / 2, 80);
      }
    }

    // ---- loop ----
    let last = performance.now(), raf = 0;
    function step(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!document.hidden && !done) {
        t += dt;
        if (countdown > 0) { countdown -= dt; if (countdown <= 0) { status.textContent = head ? (head > 0 ? 'Your head start is running…' : `${rival.name}'s head start is running…`) : 'Go!'; refreshLock(); } }
        else if (!over) {
          for (const st of [me, foe]) {
            if (st.frozen > 0) { st.frozen = Math.max(0, st.frozen - dt); }
            else { st.time += dt; if (st.stun > 0) st.stun = Math.max(0, st.stun - dt); }
          }
          // the rival works on its question
          if (foe.frozen <= 0 && foe.stun <= 0) {
            foe.next -= dt;
            if (foe.next <= 0) {
              if (Math.random() < rival.accuracy) { foe.strikes++; strike('foe'); }
              else { foe.stun = STUN; stunFx('foe'); }
              scheduleFoe(); pips();
              if (foe.strikes >= STRIKES) end('lose');
            }
          }
          if (me.frozen <= 0 && foe.frozen <= 0 && /head start/.test(status.textContent ?? '')) status.textContent = 'Race!';
          refreshLock();
          pips();
        }
        me.lunge = Math.max(0, me.lunge - dt * 4); foe.lunge = Math.max(0, foe.lunge - dt * 4);
        me.hit = Math.max(0, me.hit - dt * 3); foe.hit = Math.max(0, foe.hit - dt * 3);
        for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
        for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
      }
      draw();
      if (!done) raf = requestAnimationFrame(step);
    }

    function end(result: 'win' | 'lose' | 'left') {
      if (over) return;
      over = true; refreshLock();
      const loser = result === 'win' ? foe : me;
      window.setTimeout(() => {
        if (result !== 'left') fx.push({ t0: t, dur: 1.2, draw: (gg, k) => {
          gg.globalAlpha = Math.min(1, k * 2); gg.fillStyle = result === 'win' ? '#e8c170' : '#ff7060';
          gg.font = '700 26px Cinzel, Georgia, serif'; gg.textAlign = 'center';
          gg.fillText(result === 'win' ? 'VICTORY' : 'DEFEATED', W / 2, 70); gg.globalAlpha = 1;
        } });
        loser.hit = 1;
      }, 450);
      const finish = () => {
        done = true; cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey, true);
        closeLayer(el);
        resolve({ result, rival, you: me.time, them: foe.time, answered: me.answered, correct: me.correct, ghost: rival.id.startsWith('ghost:') });
      };
      window.setTimeout(finish, result === 'left' ? 0 : 2400);
    }

    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!over) end('left'); return; }
      if (/^[1-9]$/.test(k)) { e.preventDefault(); e.stopPropagation(); const oi = order[+k - 1]; if (oi !== undefined) answer(oi); }
    };
    window.addEventListener('keydown', onKey, true);
    (el.querySelector('.forfeit') as HTMLButtonElement).onclick = () => { if (!over) end('left'); };

    pips();
    nextQuestion();
    status.textContent = head > 0 ? `You start ${head} s ahead` : head < 0 ? `${rival.name} starts ${-head} s ahead` : 'Even start';
    raf = requestAnimationFrame(step);
  });
}
