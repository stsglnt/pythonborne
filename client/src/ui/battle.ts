import { type Question, type McqQuestion, type OrderQuestion, type WriteQuestion, type MultiQuestion, LEVEL_RANK } from '../content/types';
import { game } from '../game/service';
import { grade } from './grader';
import { codeEditor, isTyping, completionOpen } from './code';
import { type SaveState, maxHp, recordWrong, phantomCorrect, markAsked, freshFirst, wears, hasAmulet, wornAmulets } from '../game/state';
import { amuletMods } from '../content/amulets';
import { cosy } from '../content';
import { admin } from '../game/admin';
import { layer, closeLayer, esc, richText, highlight, shuffle, toast } from './overlay';
import { Arena, type SceneKind, type SpriteArt } from './arena';
import { coop } from '../coop/client';
import { runCoopBattle } from './coopBattle';
import { TaskStage, type Face } from './taskstage';
import { HELP_ITEMS, RIGHT_LINES, BRILLIANT_LINES, SLIP_LINES, TIMEOUT_LINE, TOOL_FOR, pick, type HelpSpec } from '../content/forest/helping';

export interface BattleOpts {
  kind: 'quest' | 'boss' | 'phantom' | 'mimic';
  name: string;
  subtitle: string;
  scene: SceneKind;
  foeArt: SpriteArt;
  heroArt: SpriteArt[];
  questions: Question[];
  phase2?: Question[];
  phase2Text?: string;
  /** enemy HP; quests use hearts (1 per correct) */
  enemyHp: number;
  dmgPerCorrect: number;
  enemyHit: number;
  embersPerCorrect: number;
  state: SaveState;
  /** quest: show hearts instead of a bar */
  hearts?: boolean;
  /** Survival arena: endless waves of monsters (each with enemyHp), questions recycle. */
  survival?: { foes: { name: string; art: SpriteArt }[]; pool: Question[]; record?: number };
  /** every question is answered against the clock; when it runs out the enemy strikes and the clock restarts */
  timer?: boolean;
  /** great enemies: a generous clock (25 s and up) */
  bossClock?: boolean;
  /** no clock at all, whatever amulets say (the Draught of Unhurried Thought); boss wind-ups wait too */
  noClock?: boolean;
  /** bosses only: short "What is printed?" snippets; reading one right is how you dodge an attack */
  codeReads?: McqQuestion[];
  /** fought standing in poison: you lose HP while you think (paused while you read the answer) */
  poison?: boolean;
  /** no retreat: win or die */
  noRetreat?: boolean;
  /** co-op: camps and bosses the server knows by id (it picks the questions); everything else is shared by question ids */
  coop?: { kind: 'quest' | 'boss'; ref: string };
  /** co-op: what sort of enemy this is (guardian, phantom, mimic, warden, spirit…); decides the co-op mechanic */
  coopTag?: string;
  /** never shared, even with a phantom at your side (daily omen, Proving Tower) */
  solo?: boolean;
  /** Hearthwood: a help session instead of a fight (same numbers and flow; new words and pictures) */
  help?: { spec: HelpSpec; who: string; face?: Face };
}

/** the energy leaves in a help session's corner (10 leaves, one per tenth of your energy) */
export function leafRow(hp: number, max: number): string {
  const n = Math.max(0, Math.ceil((hp / max) * 10));
  return Array.from({ length: 10 }, (_, i) => `<i class="leaf ${i < n ? 'on' : ''}"></i>`).join('');
}

/** the "why?" prompt after a miss: wrong reasons should sound like they could belong to this question,
 *  so pick the explanations from this fight that share the most words with it (not random ones) */
const STOP = new Set('the a an of to in is it and or for on with as by be are that this what which when how does do not you your from at its'.split(' '));
const words = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9_]+/g, ' ').split(' ').filter(w => w.length > 2 && !STOP.has(w)));
export function whyDecoys(q: Question, explain: string, pool: string[]): string[] {
  // best: wrong reasons written for this very question
  if (q.type !== 'write' && q.why?.length === 2 && q.why.every(w => w && w !== explain)) return [...q.why];
  const qtext = q.q + ' ' + (q.type === 'mcq' ? q.options.join(' ') + ' ' + (q.code ?? '') : q.type === 'multi' ? q.options.join(' ') : q.type === 'order' ? q.lines.join(' ') : '');
  const qw = words(qtext + ' ' + explain);
  const rw = words(explain);
  // a near-copy of the right explanation (some questions have near-duplicates) would be just as right: skip it
  const tooClose = (e: string) => { const ew = words(e); let both = 0; for (const w of ew) if (rw.has(w)) both++; return both / Math.max(1, Math.min(ew.size, rw.size)) > 0.6; };
  const scored = pool.filter(e => e !== explain && !tooClose(e)).map(e => {
    const ew = words(e);
    let n = 0; for (const w of ew) if (qw.has(w)) n++;
    return { e, n: n / Math.sqrt(ew.size + 1) + Math.random() * 0.15 };
  }).sort((a, b) => b.n - a.n);
  return shuffle(scored.slice(0, 5)).slice(0, 2).map(x => x.e);
}

/** seconds per point of poison damage: slower for questions that take longer to answer */
export function poisonEvery(q: Question): number {
  if (q.type === 'write') return 12;
  if (q.type === 'order' || q.type === 'multi') return 7;
  return 5;
}

/** seconds per question: enough to read and think, not enough to look it up */
export function timeFor(q: Question): number {
  if (q.type === 'write') return 150;
  if (q.type === 'order') return 60;
  if (q.type === 'multi') return 50;
  return q.code ? 45 : 30;
}
/** great enemies: the hard part is the questions, not the clock */
export function bossTimeFor(q: Question): number {
  if (q.type === 'write') return 150;
  if (q.type === 'order') return 45;
  if (q.type === 'multi') return 40;
  return q.code ? 35 : 25;
}
/** amulets (Racing Sand) may shorten clocks, but never below this */
export const MIN_CLOCK = 20;
/** the Proving Tower is practice: a calmer clock (amulets can still shorten it, down to MIN_CLOCK) */
export function towerTimeFor(q: Question): number {
  if (q.type === 'write') return 150;
  if (q.type === 'order') return 80;
  if (q.type === 'multi') return 70;
  return q.code ? 60 : 45;
}

export interface BattleResult {
  outcome: 'win' | 'lose' | 'fled' | 'exhausted';
  correct: number;
  total: number;
  embers: number;
  /** survival: monsters slain */
  slain: number;
  /** wrong answers, time-outs and missed catches (Hearthwood stars) */
  slips?: number;
}

/** with a phantom at your side, every fight in this land is fought together (the server runs it) */
function shared(o: BattleOpts): boolean {
  const ses = coop.session;
  return !!ses && ses.role === 'host' && coop.status === 'on' && !o.solo && !o.survival && ses.area === (o.state.region ?? 'python-core');
}

function artData(a: SpriteArt): { data: string; w: number; h: number } | null {
  try {
    const c = document.createElement('canvas'); c.width = a.w; c.height = a.h;
    c.getContext('2d')!.drawImage(a.img, a.sx, a.sy, a.w, a.h, 0, 0, a.w, a.h);
    return { data: c.toDataURL(), w: a.w, h: a.h };
  } catch { return null; }
}

async function runShared(o: BattleOpts): Promise<BattleResult | null> {
  const boss = o.kind === 'boss';
  const p = runCoopBattle({ name: o.name, subtitle: o.subtitle, scene: o.scene, foeArt: o.foeArt, heroArt: o.heroArt, state: o.state,
    host: true, embersPerCorrect: o.embersPerCorrect, boss, review: o.kind === 'phantom', help: o.help });
  const look = { art: artData(o.foeArt), scene: o.scene, subtitle: o.subtitle };
  const common = { hp: o.state.hp, max: maxHp(o.state), dmg: o.dmgPerCorrect, hit: o.enemyHit, ...look };
  if (o.coop) coop.send({ t: 'enc_start', kind: o.coop.kind, ref: o.coop.ref, ...common });
  else coop.send({
    t: 'enc_start', kind: 'custom', ref: o.coopTag ?? o.kind, name: o.name, tag: o.coopTag ?? o.kind, hearts: !!o.hearts, enemy_hp: o.enemyHp,
    qids: o.questions.map(q => q.id), hard: (o.phase2 ?? []).map(q => q.id), ...common,
  });
  const r = await p;
  if (r.outcome === 'refused') return null;
  o.state.hp = Math.max(0, r.hp);
  const outcome = r.outcome === 'ended' ? (o.noRetreat || boss ? 'lose' : 'fled') : r.outcome;
  return { outcome: outcome as BattleResult['outcome'], correct: r.correct, total: r.total, embers: 0, slain: 0 };
}

export async function runBattle(o: BattleOpts): Promise<BattleResult> {
  // a question another enemy asked recently waits its turn: fresh ones first (phantoms are reviews, so they keep theirs)
  if (o.kind !== 'phantom') {
    o = { ...o, questions: freshFirst(o.state, o.questions) };
    if (o.phase2) o.phase2 = freshFirst(o.state, o.phase2);
  }
  if (shared(o)) {
    const r = await runShared(o);
    if (r) return r;
  }
  // a solo fight: your flame of __init__ goes out (you are not idle), and a phantom with you just watches
  coop.soloFight();
  if (coop.session?.role === 'host') coop.send({ t: 'busy', on: true, what: o.name });
  return runSolo(o);
}

function runSolo(o: BattleOpts): Promise<BattleResult> {
  return new Promise<BattleResult>(resolve => {
    const s = o.state;
    const max = maxHp(s);
    let enemy = o.enemyHp;
    let queue = [...o.questions];
    let phase2 = o.phase2 ? [...o.phase2] : null;
    let inPhase2 = false;
    let correct = 0, total = 0, streak = 0, earned = 0, slain = 0, slips = 0;
    const H = o.help;
    const it = (k: keyof typeof HELP_ITEMS, fight: string) => H ? HELP_ITEMS[k].name : fight;
    const sv = o.survival;
    const hitNow = () => o.enemyHit + (sv ? Math.min(20, slain * 2) : 0);
    const am = amuletMods(wornAmulets(s));
    const wager = hasAmulet(s, 'wager'), veil = hasAmulet(s, 'veil'), chord = hasAmulet(s, 'chord'), mirror = hasAmulet(s, 'mirror');
    let stance: 'heavy' | 'guard' = 'guard';
    let veilUntil = 0, veilLifted = false;
    const mirrorQueue: Question[] = [], mirrored = new Set<string>();
    let altShown = false;
    let whyPending = false;
    let reading: { q: McqQuestion; order: number[]; left: number; done: boolean } | null = null;
    let sinceRead = 0;
    const readPool = o.codeReads ? shuffle(o.codeReads) : [];
    // explanations from the same fight, used as wrong choices in the "why?" prompt
    const explainPool = [...new Set([...o.questions, ...(o.phase2 ?? []), ...(o.survival?.pool ?? [])].map(q => q.explain).filter(Boolean))];
    /** damage dealt: in heart fights a multiplier of 1.5 or more takes two hearts, never less than one */
    const deal = (base: number, mul: number) => o.hearts ? (mul >= 1.5 ? 2 : 1) : Math.max(1, Math.round(base * mul));
    // Hearthwood is a gentler game: every blow lands at 60%
    const gentle = cosy() ? 0.6 : 1;
    const take = (h: number, mul: number) => Math.max(1, Math.round(h * mul * gentle));
    let ward = !!s.gear?.['replica-amulet'];
    const critAt = s.gear?.['fastapi-staff'] ? 2 : 3;
    let shieldUp = !!s.gear?.['try-shield'];
    const emberBonus = (s.gear?.['py-hat'] ? 1.1 : 1) * (wears(s, 'seal') ? 1.15 : 1) * am.embers;
    let firstWrong = true;
    const MAX_SKIPS = 2;
    let skipsUsed = 0;
    let current: Question | null = null;
    let answered = false;
    // per-question UI state
    let optOrder: number[] = [];
    let removed = new Set<number>();
    let picked: number[] = [];
    let linePool: number[] = [];
    /** pick all that apply: the options ticked so far */
    let ticked = new Set<number>();
    // clock
    const timed = !o.noClock && !!(o.timer || o.survival || o.bossClock || am.forceTimer);
    let tMax = 0, tLeft = 0, paused = false, towerOpen = false, lastTick = performance.now();
    let grading = false;
    let poisonAcc = 0;

    const el = layer(`<div class="stage-hud${H ? ' help' : ''}">
        <div class="hero-hud">
          <div class="name">${H ? 'You · energy' : 'You'}</div>
          ${H ? '<div class="leaves"></div>' : '<div class="bar hp"><i class="lag"></i><i class="fill"></i></div>'}
          <div class="meta hpText"></div>
        </div>
        <div class="foe-hud ${o.hearts ? 'small' : 'boss'}">
          <div class="name"><span class="foeName">${esc(sv ? `${H ? 'Bake' : 'Floor'} 1 · ${sv.foes[0].name}` : o.name)}</span> <span class="meta">${esc(o.subtitle)}</span></div>
          ${H ? (o.hearts ? '<div class="meter-steps foeHearts"></div>' : '<div class="bar meter"><i class="fill"></i></div>') : o.hearts ? '<div class="hearts foeHearts"></div>' : '<div class="bar boss"><i class="lag"></i><i class="fill"></i></div>'}
          <div class="meta foeText"></div>
        </div>
      </div>
      <div class="panel qpanel">
        <div class="row" style="justify-content:space-between;gap:8px">
          <div class="items"></div>
          <div class="meta status"></div>
        </div>
        ${timed ? '<div class="qtimer"><i></i><span></span></div>' : ''}
        <div class="qbox"></div>
      </div>`, 'battle-root');
    const qpanel = el.querySelector('.qpanel') as HTMLElement;
    const hud = el.querySelector('.stage-hud') as HTMLElement;
    // the stage is the part of the screen the question panel doesn't cover
    const stageRect = (): DOMRect | null => {
      const r = qpanel.getBoundingClientRect();
      const W = window.innerWidth, H = window.innerHeight;
      const rect = r.left > W * 0.35 ? new DOMRect(0, 0, r.left - 8, H) : new DOMRect(0, 0, W, Math.max(120, r.top - 8));
      Object.assign(hud.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.width + 'px', height: rect.height + 'px' });
      return rect;
    };
    const arena = new Arena(el, o.scene, o.foeArt, o.heroArt, o.kind === 'boss', stageRect);
    arena.poison = !!o.poison;
    if (H) arena.help = { stage: new TaskStage(H.spec), tool: TOOL_FOR[H.spec.kind], face: H.face, overall: 0 };

    const $ = <T extends HTMLElement>(sel: string) => el.querySelector(sel) as T;
    const qbox = $('.qbox');

    function renderBars() {
      if (H) return renderHelpBars();
      const hpPct = Math.max(0, s.hp / max) * 100;
      el.querySelectorAll<HTMLElement>('.bar.hp i').forEach(i => (i.style.width = hpPct + '%'));
      $('.hpText').innerHTML = `${Math.max(0, s.hp)} / ${max} HP${ward ? ' · Ward active' : ''}${o.poison ? ` · <span class="poisoned">☠ poisoned: −1 HP every ${current ? poisonEvery(current) : 5}s while you think</span>` : ''}`;
      if (o.hearts) {
        const left = Math.max(0, Math.ceil(enemy));
        $('.foeHearts').textContent = '♥'.repeat(left) + '♡'.repeat(Math.max(0, o.enemyHp - left));
        $('.foeText').textContent = sv ? `${slain} slain · next hit ${hitNow()} dmg` : o.noRetreat ? 'until one of you falls' : `${queue.length + mirrorQueue.length + (current && !answered ? 1 : 0)} questions left`;
      } else {
        const pct = Math.max(0, enemy / o.enemyHp) * 100;
        el.querySelectorAll<HTMLElement>('.bar.boss i').forEach(i => (i.style.width = pct + '%'));
        $('.foeText').textContent = inPhase2 ? 'Phase II' : '';
      }
      $('.status').innerHTML = `${correct}/${total} correct${streak >= 2 ? ` · <span class="gold">streak ${streak}</span>` : ''} · <span class="gold">+${earned} embers</span>`;
      renderItems();
      renderClock();
    }

    /** Hearthwood: energy leaves, the task meter (it fills, never drains) */
    function renderHelpBars() {
      const spec = H!.spec;
      const overall = Math.max(0, Math.min(1, 1 - enemy / o.enemyHp));
      // grumps: phase 1 fills the first job, the tricky part fills the second
      const job = phase2 || inPhase2 ? (inPhase2 ? (overall - 0.5) / 0.5 : overall / 0.5) : overall;
      if (arena.help) { arena.help.overall = overall; arena.help.stage.set(job); }
      $('.leaves').innerHTML = leafRow(s.hp, max);
      $('.hpText').innerHTML = `${Math.max(0, s.hp)} / ${max} energy${ward ? ' · lucky clover' : ''}${s.wellRested ? ' · <span class="gold">well rested</span>' : ''}`;
      if (o.hearts) {
        const doneN = Math.min(o.enemyHp, Math.max(0, o.enemyHp - Math.ceil(enemy)));
        $('.foeHearts').innerHTML = Array.from({ length: o.enemyHp }, (_, i) => `<i class="step ${i < doneN ? 'on' : ''}"></i>`).join('');
        $('.foeText').textContent = sv ? `${slain} baked` : `${spec.meter} ${doneN}/${o.enemyHp}`;
      } else {
        el.querySelectorAll<HTMLElement>('.bar.meter i').forEach(i => (i.style.width = overall * 100 + '%'));
        $('.foeText').textContent = `${spec.meter} ${Math.round(overall * 100)}%${inPhase2 ? ' · the tricky part' : ''}`;
      }
      $('.status').innerHTML = `${correct}/${total} right${slips ? ` · ${slips} slip${slips > 1 ? 's' : ''}` : ''}${streak >= 2 ? ` · <span class="gold">${streak} in a row</span>` : ''} · <span class="gold">+${earned} embers</span>`;
      renderItems();
      renderClock();
    }

    /** lowest Skip Flask level that covers the current question, or 0 */
    function skipLevel(): 1 | 2 | 3 | 0 {
      if (!current || skipsUsed >= MAX_SKIPS) return 0;
      const need = LEVEL_RANK[current.level ?? 'entry'];
      for (const l of [1, 2, 3] as const) if (l >= need && s.skip[l] > 0) return l;
      return 0;
    }

    function renderItems() {
      const its = s.items;
      const isMcq = current?.type === 'mcq';
      const isOrder = current?.type === 'order';
      // during a boss wind-up `current` is the question already answered: 50/50, scroll and skip must not reach it
      const done = answered || !!reading;
      const b = (key: string, label: string, n: number, enabled: boolean, act: string, title: string) =>
        `<button class="btn" data-act="${act}" title="${title}" ${!enabled || n <= 0 ? 'disabled' : ''}><span class="kbd">${key}</span>${label} ×${n}</button>`;
      $('.items').innerHTML =
        b('F', it('flask', 'Flask'), s.flasks, s.hp > 0 && s.hp < max && am.flasks, 'flask', H ? HELP_ITEMS.flask.title : am.flasks ? 'Heal 40% HP' : 'The Blood Pact forbids it') +
        b('X', it('fifty', '50/50'), its.fifty, !done && isMcq && removed.size === 0, 'fifty', H ? HELP_ITEMS.fifty.title : 'Remove two wrong answers') +
        b('G', it('ward', 'Ward'), its.ward, !ward, 'ward', H ? HELP_ITEMS.ward.title : 'Your next wrong answer deals no damage') +
        b('R', it('scroll', 'Scroll'), its.scroll, !done && isOrder, 'scroll', H ? HELP_ITEMS.scroll.title : 'Place the next correct line') +
        (() => {
          const l = skipLevel();
          const total = s.skip[1] + s.skip[2] + s.skip[3];
          if (!total) return '';
          const roman = ['', 'I', 'II', 'III'][l || 1];
          const out = skipsUsed >= MAX_SKIPS;
          const nm = H ? HELP_ITEMS.skip.name : 'Skip Flask';
          const tip = H ? (out ? `No more friends to ask this time (${MAX_SKIPS} at most)` : `${HELP_ITEMS.skip.title} (${MAX_SKIPS - skipsUsed} of ${MAX_SKIPS} left this time)`) : out ? `No more skips in this fight (${MAX_SKIPS} at most)` : `Skip this question: it counts as a hit, but earns no embers (${MAX_SKIPS - skipsUsed} of ${MAX_SKIPS} left this fight)`;
          return `<button class="btn" data-act="skip" title="${tip}" ${!done && !grading && l ? '' : 'disabled'}><span class="kbd">K</span>${out ? `${nm} · ${MAX_SKIPS}/${MAX_SKIPS} used` : `${nm} ${roman} ×${l ? s.skip[l] : 0}`}</button>`;
        })() +
        (wager ? `<span class="stance"><button class="btn ${stance === 'heavy' ? 'primary' : ''}" data-act="heavy" ${answered ? 'disabled' : ''} title="×2 dealt, ×2 taken"><span class="kbd">H</span>Heavy</button><button class="btn ${stance === 'guard' ? 'primary' : ''}" data-act="guard" ${answered ? 'disabled' : ''} title="×0.5 dealt, ×0.5 taken"><span class="kbd">J</span>Guarded</button></span>` : '') +
        (admin.on ? `<button class="btn" data-act="oneshot" title="Owner-only testing tool: defeats the current enemy" ${answered || reading ? 'disabled' : ''} style="border-color:#c070ff;color:#e0b0ff">⚡ One-shot (testing only)</button>` : '') +
        (o.noRetreat ? `<span class="meta">${H ? 'No breaks: finish it, or nap' : 'No escape: win or die'}</span>` : `<button class="btn" data-act="flee"><span class="kbd">Esc</span>${H ? 'Take a break' : o.kind === 'boss' ? 'Abandon' : 'Retreat'}</button>`);
      el.querySelectorAll<HTMLButtonElement>('.items button').forEach(btn => btn.onclick = () => useItem(btn.dataset.act!));
    }

    function useItem(act: string) {
      if (reading && (act === 'fifty' || act === 'scroll' || act === 'skip')) return;
      if (act === 'flask' && s.flasks > 0 && s.hp > 0 && s.hp < max && am.flasks) { // no flask once the killing blow has landed
        void game.drinkFlask(s, wears(s, 'flask') ? 0.6 : 0.4);
        arena.heal();
      } else if (act === 'fifty' && s.items.fifty > 0 && current?.type === 'mcq' && !answered && removed.size === 0) {
        void game.useItem(s, 'fifty');
        const q = current;
        const wrong = shuffle(optOrder.filter(i => i !== q.answer)).slice(0, 2);
        wrong.forEach(i => removed.add(i));
        renderQuestion(false);
      } else if (act === 'ward' && s.items.ward > 0 && !ward) {
        void game.useItem(s, 'ward'); ward = true; toast(H ? 'You tuck a lucky clover behind your ear.' : 'A ward shimmers around you.'); arena.heal();
      } else if (act === 'scroll' && s.items.scroll > 0 && current?.type === 'order' && !answered) {
        const next = picked.length;
        if (picked.every((v, i) => v === i) && next < current.lines.length) {
          void game.useItem(s, 'scroll');
          picked.push(next); linePool = linePool.filter(i => i !== next);
          renderQuestion(false);
        } else toast(H ? 'The notebook only helps when your placed lines are all correct.' : 'The scroll only works when your placed lines are all correct.');
      } else if (act === 'skip' && !answered && !grading && current) {
        const l = skipLevel();
        if (!l) return;
        void game.useSkip(s, l); skipsUsed++;
        skipQuestion();
        return;
      } else if ((act === 'heavy' || act === 'guard') && wager && !answered) {
        stance = act;
      } else if (act === 'oneshot' && admin.on && !answered && !reading && current) {
        oneShot();
        return;
      } else if (act === 'flee' && !o.noRetreat) {
        if (o.kind === 'boss') {
          if (!confirmInline(H ? 'A break now means the project falls apart overnight, and you nap by the hearth.' : 'Abandoning a boss fight counts as death. You will drop your unspent embers.')) return;
          finish('lose');
        } else finish('fled');
        return;
      }
      renderBars();
    }

    let confirmArmed = 0;
    function confirmInline(msg: string): boolean {
      if (Date.now() - confirmArmed < 4000) return true;
      confirmArmed = Date.now();
      toast(msg + ' Press again to confirm.', 4000);
      return false;
    }

    function nextQuestion(): Question | null {
      if (phase2 && !inPhase2 && enemy <= o.enemyHp * 0.5) {
        inPhase2 = true;
        toast(o.phase2Text ?? (H ? 'The tricky part!' : 'The enemy grows desperate…'), 3500);
        arena.enterPhase2();
        if (arena.help && H?.spec.kind2) arena.help.tool = TOOL_FOR[H.spec.kind2];
      }
      if (inPhase2 && phase2 && phase2.length) return phase2.shift()!;
      if (sv && !queue.length) queue = freshFirst(s, shuffle(sv.pool)).filter(q => q.id !== current?.id);
      if (!queue.length && mirrorQueue.length) {
        const m = mirrorQueue.shift()!;
        mirrored.add(m.id);
        toast(H ? 'A forgotten note flutters back: one you missed.' : 'The Mirror of Errors shows you a question you missed.', 2200);
        return m;
      }
      return queue.shift() ?? null;
    }

    function renderQuestion(fresh = true) {
      const q = current!;
      if (fresh) {
        markAsked(s, q.id);
        tMax = tLeft = Math.max(MIN_CLOCK, Math.round((sv ? towerTimeFor(q) : o.bossClock ? bossTimeFor(q) : timeFor(q)) * am.clock)) + (wears(s, 'hourglass') ? 5 : 0); lastTick = performance.now();
        veilUntil = veil && q.type === 'mcq' ? performance.now() + 6000 : 0; veilLifted = false;
        answered = false; removed = new Set(); picked = []; ticked = new Set();
        if (q.type === 'mcq' || q.type === 'multi') optOrder = shuffle(q.options.map((_, i) => i));
        else if (q.type === 'order') linePool = shuffle(q.lines.map((_, i) => i));
      }
      let html = `<div style="margin-top:14px;font-size:16px;line-height:1.5">${richText(q.q)}</div>`;
      if (q.type === 'write') {
        const draft = (qbox.querySelector('textarea.write') as HTMLTextAreaElement | null)?.value;
        const lang = q.mode === 'sql' ? 'SQL' : q.mode === 'py' ? 'Python' : q.mode === 'js' ? 'JavaScript' : 'one line';
        html += `<div class="meta" style="margin-top:6px">Write it yourself (${lang}). ${q.mode === 'text' ? 'Spaces, case and quote style don\'t matter.' : 'Your code is run and checked.'}</div>
          <textarea class="write code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="${q.mode === 'text' ? 3 : 8}">${esc(fresh ? (q.starter ?? '') : (draft ?? q.starter ?? ''))}</textarea>
          <div class="row" style="margin-top:10px"><button class="btn primary submitWrite"><span class="kbd">Ctrl+Enter</span>${H ? 'Help' : 'Strike'}</button><span class="meta gradeNote"></span></div>`;
      } else if (q.type === 'mcq') {
        if (q.code) html += `<pre class="code">${highlight(q.code)}</pre>`;
        if (veilUntil && performance.now() < veilUntil) {
          html += `<div class="veil"><div>The veil is down. Recall the answer before you see the choices.</div><div class="veil-n">${Math.ceil((veilUntil - performance.now()) / 1000)}</div><button class="btn liftVeil"><span class="kbd">V</span>Lift it early (no bonus)</button></div>`;
        } else if (q.flow) {
          // spot the broken part: the options drawn as a chain of boxes, in the diagram's own order
          const at = q.flow.map(f => q.options.indexOf(f));
          html += `${/broken part/i.test(q.q) ? "" : `<div class="meta">Tap the broken part.</div>`}<div class="flow">${at.map((oi, n) =>
            `${n ? '<span class="flow-arrow">→</span>' : ''}<button class="btn opt flow-box ${removed.has(oi) ? 'removed' : ''}" data-oi="${oi}"><span class="kbd">${n + 1}</span><span>${richText(q.options[oi])}</span></button>`).join('')}</div>`;
        } else html += `<div class="opts">${optOrder.map((oi, n) =>
          `<button class="btn opt ${removed.has(oi) ? 'removed' : ''}" data-oi="${oi}"><span class="kbd">${n + 1}</span><span>${richText(q.options[oi])}</span></button>`).join('')}</div>`;
      } else if (q.type === 'multi') {
        html += `<div class="meta">More than one can be right. Tick every one that applies, then strike.</div>
          <div class="opts multi">${optOrder.map((oi, n) =>
          `<button class="btn opt tick ${ticked.has(oi) ? 'on' : ''}" data-tick="${oi}" aria-pressed="${ticked.has(oi)}"><span class="kbd">${n + 1}</span><span class="box">${ticked.has(oi) ? '☑' : '☐'}</span><span>${richText(q.options[oi])}</span></button>`).join('')}</div>
          <div class="row" style="margin-top:10px"><button class="btn primary submitMulti" ${ticked.size ? '' : 'disabled'}><span class="kbd">Enter</span>${H ? 'Help' : 'Strike'}</button><span class="meta">${ticked.size} ticked</span></div>`;
      } else if (q.type === 'order') {
        html += `<div class="meta">Click lines in order. Click a placed line to put it back.</div>
          <div class="order-picked">${picked.map(i => `<button class="btn order-line" data-back="${i}">${esc(q.lines[i])}</button>`).join('') || '<span class="muted">…</span>'}</div>
          <div class="order-pool">${linePool.map(i => `<button class="btn order-line" data-pick="${i}">${esc(q.lines[i])}</button>`).join('')}</div>
          <div class="row" style="margin-top:10px"><button class="btn primary submitOrder" ${linePool.length ? 'disabled' : ''}><span class="kbd">Enter</span>${H ? 'Help' : 'Strike'}</button></div>`;
      }
      qbox.innerHTML = html;
      if (q.type === 'write') {
        const ta = qbox.querySelector('textarea.write') as HTMLTextAreaElement;
        ta.addEventListener('keydown', e => {
          e.stopPropagation();
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); answerWrite(); }
          else if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart; ta.setRangeText('    ', a, ta.selectionEnd, 'end'); }
        });
        ($('.submitWrite') as HTMLButtonElement).onclick = () => answerWrite();
        if (q.mode !== 'text') codeEditor(ta, { lang: q.mode, onSubmit: () => void answerWrite(), minHeight: 180 });
        if (fresh) setTimeout(() => ta.focus(), 50);
      } else if (q.type === 'mcq') {
        qbox.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => b.onclick = () => answerMcq(+b.dataset.oi!));
        const lv = qbox.querySelector<HTMLButtonElement>('.liftVeil');
        if (lv) lv.onclick = liftVeil;
      } else if (q.type === 'multi') {
        qbox.querySelectorAll<HTMLButtonElement>('[data-tick]').forEach(b => b.onclick = () => toggleTick(+b.dataset.tick!));
        ($('.submitMulti') as HTMLButtonElement).onclick = () => answerMulti();
      } else if (q.type === 'order') {
        qbox.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => {
          const i = +b.dataset.pick!; picked.push(i); linePool = linePool.filter(x => x !== i); renderQuestion(false);
        });
        qbox.querySelectorAll<HTMLButtonElement>('[data-back]').forEach(b => b.onclick = () => {
          const i = +b.dataset.back!; picked = picked.filter(x => x !== i); linePool.push(i); renderQuestion(false);
        });
        ($('.submitOrder') as HTMLButtonElement).onclick = () => { if (!linePool.length) answerOrder(); };
      }
      renderBars();
    }

    function liftVeil() {
      if (!veilUntil || performance.now() >= veilUntil || answered) return;
      veilUntil = 0; veilLifted = true;
      renderQuestion(false);
    }
    function answerMcq(oi: number) {
      if (answered || !current || current.type !== 'mcq' || removed.has(oi)) return;
      if (veilUntil && performance.now() < veilUntil) return;
      const q = current as McqQuestion;
      const ok = oi === q.answer;
      qbox.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => {
        const i = +b.dataset.oi!;
        if (i === q.answer) b.classList.add('correct');
        else if (i === oi) b.classList.add('wrong');
        b.disabled = true;
      });
      resolveAnswer(ok, q.explain);
    }

    function toggleTick(oi: number) {
      if (answered || current?.type !== 'multi') return;
      if (ticked.has(oi)) ticked.delete(oi); else ticked.add(oi);
      renderQuestion(false);
    }
    /** the reasons for every option of a pick-all-that-apply question, right ones first */
    function multiNotes(q: MultiQuestion, mine: Set<number>): string {
      const rows = optOrder.map(oi => {
        const right = q.answers.includes(oi);
        const mark = right === mine.has(oi) ? '<span class="verdict-ok">✓</span>' : '<span class="verdict-bad">✗</span>';
        return `<div class="note-row">${mark} <b>${right ? 'Belongs' : 'Leave out'}:</b> ${richText(q.options[oi])} <span class="muted">· ${richText(q.notes[oi] ?? '')}</span></div>`;
      });
      return `<div class="multi-notes">${rows.join('')}</div>`;
    }
    function answerMulti() {
      if (answered || !current || current.type !== 'multi' || !ticked.size) return;
      const q = current as MultiQuestion;
      const ok = q.answers.length === ticked.size && q.answers.every(i => ticked.has(i));
      qbox.querySelectorAll<HTMLButtonElement>('[data-tick]').forEach(b => {
        const i = +b.dataset.tick!;
        const right = q.answers.includes(i);
        if (right) b.classList.add('correct'); else if (ticked.has(i)) b.classList.add('wrong');
        b.disabled = true;
      });
      ($('.submitMulti') as HTMLButtonElement).disabled = true;
      resolveAnswer(ok, q.explain, multiNotes(q, ticked));
    }

    async function answerWrite() {
      if (answered || grading || !current || current.type !== 'write') return;
      const q = current as WriteQuestion;
      const ta = qbox.querySelector('textarea.write') as HTMLTextAreaElement;
      const code = ta.value;
      if (!code.trim()) return;
      grading = true;
      ta.readOnly = true;
      ($('.submitWrite') as HTMLButtonElement).disabled = true;
      const note = $('.gradeNote');
      if (q.mode === 'py' || q.mode === 'sql') note.textContent = ' Running your code… (the first run loads Python, give it a few seconds)';
      const g = await grade(q, code);
      grading = false;
      lastTick = performance.now();
      if (finishing || current !== q || answered) return;
      const sol = `<div class="meta" style="margin-top:8px">${g.ok ? 'One way to write it:' : 'A working answer:'}</div><pre class="code">${highlight(q.solution)}</pre>`;
      if (g.unavailable) {
        // the runtime could not load (offline?): count it as skipped rather than punish the player
        toast('The Python runtime could not load, so this one counts as skipped.', 4000);
        answered = true; total++; enemy -= o.dmgPerCorrect;
        arena.skip(o.hearts ? null : o.dmgPerCorrect);
        const done = enemy <= 0;
        qbox.insertAdjacentHTML('beforeend', `<div class="explain"><span class="gold">Skipped.</span><div style="margin-top:6px">${richText(q.explain)}</div>${sol}</div>
          <div class="row" style="margin-top:12px"><button class="btn primary cont"><span class="kbd">Enter</span>${done ? (sv ? 'Next floor' : 'Finish it') : 'Continue'}</button></div>`);
        ($('.cont') as HTMLButtonElement).onclick = advance;
        renderBars();
        return;
      }
      const why = !g.ok && g.detail ? `<pre class="code" style="color:#f0a0a0">${esc(g.detail)}</pre>` : '';
      // now and then (once per fight at most), show how someone else would write it
      let alt = '';
      if (g.ok && q.alts?.length && !altShown && Math.random() < 0.5) {
        altShown = true;
        const a = q.alts[Math.floor(Math.random() * q.alts.length)];
        alt = `<div class="alt"><div class="meta">Another knight wrote it like this <span class="muted">· ${esc(a.label)}</span></div><pre class="code">${highlight(a.code)}</pre></div>`;
      }
      resolveAnswer(g.ok, q.explain, why + sol + alt);
    }

    function answerOrder() {
      if (answered || !current || current.type !== 'order') return;
      const q = current as OrderQuestion;
      const ok = picked.every((v, i) => v === i);
      let extra = '';
      if (!ok) extra = `<pre class="code">${highlight(q.lines.join('\n'))}</pre>`;
      qbox.querySelectorAll<HTMLButtonElement>('.order-line').forEach(b => (b.disabled = true));
      resolveAnswer(ok, q.explain, extra);
    }

    /** the multiplier on damage you deal for this answer, from amulets and stance */
    function dealMul(q: Question): number {
      let m = am.deal;
      if (wager) m *= stance === 'heavy' ? 2 : 0.5;
      if (chord) m *= Math.min(2, 1 + 0.25 * (streak - 1));
      if (veil && q.type === 'mcq' && !veilLifted) m *= 1.5;
      if (mirror && mirrored.has(q.id)) m *= 2;
      return m;
    }
    function takeMul(): number {
      let m = am.take;
      if (wager) m *= stance === 'heavy' ? 2 : 0.5;
      if (chord && streak >= 3) m *= 1.5;
      return m;
    }

    function resolveAnswer(ok: boolean, explain: string, extra = '') {
      answered = true; total++;
      const q = current!;
      let line = '';
      let tookHit = 0;
      if (ok) {
        correct++; streak++;
        let mul = dealMul(q);
        let crit = false;
        if (!o.hearts && streak >= critAt) { mul *= 1.5; crit = true; }
        const dmg = deal(o.dmgPerCorrect, mul);
        enemy -= dmg;
        const gain = Math.round((o.embersPerCorrect + (o.hearts && streak >= 3 ? 5 : 0)) * emberBonus);
        earned += gain; void game.answer(s, { questionId: q.id, correct: true, embers: gain });
        if (o.kind === 'phantom') phantomCorrect(s, q.id);
        if (wears(s, 'coal')) s.hp = Math.min(max, s.hp + 4);
        let note = '';
        if (mirror && mirrored.has(q.id)) { s.hp = Math.min(max, s.hp + 10); note = ' <span class="gold">The mirror clears: +10 HP.</span>'; }
        else if (veil && q.type === 'mcq' && !veilLifted) note = ' <span class="gold">Recalled through the veil.</span>';
        else if (wager && stance === 'heavy') note = ' <span class="gold">Heavy strike!</span>';
        arena.attack(o.hearts ? null : dmg, crit || (!!H && streak >= 3));
        line = H
          ? `<span class="verdict-ok">${crit || streak >= 3 ? pick(BRILLIANT_LINES) : pick(RIGHT_LINES)}</span> <span class="gold">+${gain} embers</span>${note}`
          : `<span class="verdict-ok">${crit ? 'Critical hit!' : 'Hit!'}</span> ${o.hearts ? (dmg > 1 ? `−${dmg} ♥` : '') : `−${dmg}`} <span class="gold">+${gain} embers</span>${note}`;
      } else {
        void game.answer(s, { questionId: q.id, correct: false, embers: 0 });
        const heavyMiss = wager && stance === 'heavy';
        const mul = takeMul();
        streak = 0; slips++;
        const oops = H ? `<span class="verdict-bad">${pick(SLIP_LINES)}</span>` : '<span class="verdict-bad">Wrong.</span>';
        recordWrong(s, q.id);
        if (heavyMiss) s.phantoms[q.id].due = Date.now(); // a confident mistake comes back first
        if (mirror && !mirrored.has(q.id) && q.type !== 'write') mirrorQueue.push(q);
        if (ward) { ward = false; arena.block(); line = `${oops} ${H ? 'Your lucky clover catches it: no energy lost.' : 'Your ward absorbs the blow.'}`; }
        else if (shieldUp) { shieldUp = false; arena.block(); line = `${oops} ${H ? 'Something lucky catches it (once per help).' : 'Your Try/Except Shield catches the blow (once per battle).'}`; }
        else if (wears(s, 'bell') && Math.random() < 0.15) { arena.block(); line = `${oops} ${H ? 'A little bell rings: no energy lost.' : 'The Bell of Non-Blocking rings: no damage.'}`; }
        else {
          let h = take(hitNow(), mul);
          if (wears(s, 'ring') && firstWrong) h = Math.round(h / 2);
          s.hp -= h; tookHit = h;
          arena.hurt(h);
          line = H
            ? `${oops} −${h} energy. <span class="muted">${heavyMiss ? 'That one will come back first as a forgotten note.' : 'That one will come back as a forgotten note.'}</span>`
            : `<span class="verdict-bad">Wrong.</span> You take ${h} damage.${heavyMiss ? ' <span class="muted">A heavy miss: this phantom will find you soon.</span>' : ' <span class="muted">This one will return as a phantom.</span>'}`;
        }
        if (H?.spec.grumble) line += ` <span class="muted">${esc(H.who)}: "${esc(H.spec.grumble)}"</span>`;
        firstWrong = false;
      }
      // after a miss on a choice or order question: one tap to say why the right answer is right
      if (!ok && q.type !== 'write' && q.type !== 'multi' && s.hp > 0) {
        const others = whyDecoys(q, explain, explainPool);
        if (others.length === 2) return askWhy(line, explain, extra, others, tookHit);
      }
      showExplain(line, explain, extra);
    }

    function contLabel(): string {
      const done = enemy <= 0 || s.hp <= 0;
      return done ? (enemy <= 0 ? (sv && s.hp > 0 ? (H ? 'Next bake' : 'Next wave') : H ? 'Finish up' : 'Finish it') : '…') : 'Continue';
    }
    function showExplain(line: string, explain: string, extra: string) {
      qbox.insertAdjacentHTML('beforeend', `<div class="explain">${line}<div style="margin-top:6px">${richText(explain)}</div>${extra}</div>
        <div class="row" style="margin-top:12px"><button class="btn primary cont"><span class="kbd">Enter</span>${contLabel()}</button></div>`);
      ($('.cont') as HTMLButtonElement).onclick = advance;
      ($('.cont') as HTMLButtonElement).focus();
      renderBars();
    }

    let whyPick: ((i: number) => void) | null = null;
    function askWhy(line: string, explain: string, extra: string, others: string[], tookHit: number) {
      whyPending = true;
      const choices = shuffle([explain, ...others]);
      const box = document.createElement('div');
      box.className = 'explain why';
      box.innerHTML = `${line}<div class="why-q">Why is the right answer right? Pick the explanation that fits${tookHit ? (H ? ' (get it right and you get some energy back)' : ' (get it right and you recover half that damage)') : ''}.</div>
        <div class="opts">${choices.map((c, i) => `<button class="btn opt" data-why="${i}"><span class="kbd">${i + 1}</span><span>${richText(c)}</span></button>`).join('')}</div>`;
      qbox.appendChild(box);
      box.scrollIntoView({ block: 'nearest' });
      whyPick = (i: number) => {
        if (!whyPending || !choices[i]) return;
        whyPending = false; whyPick = null;
        const good = choices[i] === explain;
        box.querySelectorAll<HTMLButtonElement>('[data-why]').forEach(b => {
          const c = choices[+b.dataset.why!];
          if (c === explain) b.classList.add('correct'); else if (+b.dataset.why! === i) b.classList.add('wrong');
          b.disabled = true;
        });
        let res = '';
        if (good) {
          const back = Math.floor(tookHit / 2);
          if (back > 0) { s.hp = Math.min(max, s.hp + back); arena.heal(); }
          res = H ? `<span class="verdict-ok">You see it now.</span>${back > 0 ? ` +${back} energy` : ''}` : `<span class="verdict-ok">You understand the blow.</span>${back > 0 ? ` +${back} HP` : ''}`;
        } else res = '<span class="verdict-bad">Not that one.</span> Here is why:';
        box.insertAdjacentHTML('beforeend', `<div style="margin-top:8px">${res}</div>${good ? '' : `<div style="margin-top:6px">${richText(explain)}</div>`}${extra}
          <div class="row" style="margin-top:12px"><button class="btn primary cont"><span class="kbd">Enter</span>${contLabel()}</button></div>`);
        ($('.cont') as HTMLButtonElement).onclick = advance;
        ($('.cont') as HTMLButtonElement).focus();
        renderBars();
      };
      box.querySelectorAll<HTMLButtonElement>('[data-why]').forEach(b => b.onclick = () => whyPick?.(+b.dataset.why!));
      renderBars();
    }

    // ---------- a boss winds up: read the code to dodge ----------
    const DIRS = ['←', '↑', '→', '↓'];
    const READ_SECS = 30;
    function startRead(q: McqQuestion) {
      sinceRead = 0;
      const order = shuffle(q.options.map((_, i) => i)).slice(0, 4);
      if (!order.includes(q.answer)) order[0] = q.answer;
      reading = { q, order: shuffle(order), left: o.noClock ? Infinity : READ_SECS, done: false };
      answered = false;
      qbox.innerHTML = (H
        ? `<div class="readwarn">Oops! ${esc(H.spec.catchIt ?? 'something tips over')}! Catch it!</div>
        <div class="meta">Read the code on it. Pick what it prints to catch it in time.</div>`
        : `<div class="readwarn">⚠ ${esc(o.name.split(' · ')[0])} winds up an attack!</div>
        <div class="meta">Read the code. What it prints is where you dodge.</div>`) + `
        <pre class="code">${highlight(q.code ?? '')}</pre>
        <div class="dodge">${reading.order.map((oi, n) => `<button class="btn dodge-${n}" data-dodge="${n}"><span class="arrow">${DIRS[n]}</span><span>${richText(q.options[oi])}</span></button>`).join('')}</div>
        ${o.noClock ? `<div class="meta">${H ? 'Take as long as you need.' : 'The Draught holds time still: take as long as you need.'}</div>` : '<div class="readclock"><i></i></div>'}`;
      qbox.querySelectorAll<HTMLButtonElement>('[data-dodge]').forEach(b => b.onclick = () => dodge(+b.dataset.dodge!));
      arena.float('!', 0, 0, '#ffd27a', true, true);
      renderBars();
    }
    function dodge(n: number) {
      const r = reading;
      if (!r || r.done) return;
      r.done = true;
      const ok = n >= 0 && r.order[n] === r.q.answer;
      void game.answer(s, { questionId: r.q.id, correct: ok, embers: 0 });
      qbox.querySelectorAll<HTMLButtonElement>('[data-dodge]').forEach(b => {
        const oi = r.order[+b.dataset.dodge!];
        if (oi === r.q.answer) b.classList.add('correct'); else if (+b.dataset.dodge! === n) b.classList.add('wrong');
        b.disabled = true;
      });
      let line: string;
      if (ok) {
        const dmg = deal(o.dmgPerCorrect, 0.5 * am.deal);
        enemy -= dmg;
        arena.block();
        window.setTimeout(() => arena.attack(dmg, false), 350);
        line = H ? '<span class="verdict-ok">Caught it!</span> And that counts as a step too.' : `<span class="verdict-ok">You dodge ${DIRS[n]} and riposte!</span> −${dmg}`;
      } else {
        recordWrong(s, r.q.id);
        const h = take(hitNow(), am.take);
        s.hp -= h; slips++;
        arena.hurt(h);
        line = H ? `<span class="verdict-bad">${n < 0 ? 'Too slow.' : 'Missed it.'}</span> It breaks on the floor: −${h} energy.` : `<span class="verdict-bad">${n < 0 ? 'Too slow to read it.' : 'Wrong way.'}</span> The blow lands for ${h}.`;
      }
      answered = true;
      showExplain(line, r.q.explain, '');
    }
    /** owner-only testing tool: the enemy (or the current tower floor) falls at once */
    function oneShot() {
      answered = true;
      const dmg = Math.max(1, Math.ceil(enemy));
      enemy = 0;
      arena.attack(o.hearts ? null : dmg, true);
      showExplain('<span class="verdict-ok">⚡ One-shot.</span> <span class="muted">Testing only (owner account).</span>', '', '');
    }

    function skipQuestion() {
      const q = current!;
      answered = true; total++;
      enemy -= o.dmgPerCorrect;
      let extra = '';
      if (q.type === 'write') {
        extra = `<pre class="code">${highlight(q.solution)}</pre>`;
        (qbox.querySelector('textarea.write') as HTMLTextAreaElement | null)?.setAttribute('readonly', '');
      } else if (q.type === 'mcq') {
        qbox.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => { if (+b.dataset.oi! === q.answer) b.classList.add('correct'); b.disabled = true; });
      } else if (q.type === 'multi') {
        qbox.querySelectorAll<HTMLButtonElement>('[data-tick]').forEach(b => { if (q.answers.includes(+b.dataset.tick!)) b.classList.add('correct'); b.disabled = true; });
        extra = multiNotes(q, new Set(q.answers));
      } else {
        qbox.querySelectorAll<HTMLButtonElement>('.order-line').forEach(b => (b.disabled = true));
        extra = `<pre class="code">${highlight(q.lines.join('\n'))}</pre>`;
      }
      arena.skip(o.hearts ? null : o.dmgPerCorrect);
      const done = enemy <= 0;
      qbox.insertAdjacentHTML('beforeend', `<div class="explain"><span class="gold">${H ? 'A friend helps you with this one.' : 'You drink a Skip Flask.'}</span> ${H ? 'It counts as a step (no embers).' : 'The question counts as a hit (no embers).'} Read the answer anyway:<div style="margin-top:6px">${richText(q.explain)}</div>${extra}</div>
        <div class="row" style="margin-top:12px"><button class="btn primary cont"><span class="kbd">Enter</span>${done ? (sv ? (H ? 'Next bake' : 'Next wave') : H ? 'Finish up' : 'Finish it') : 'Continue'}</button></div>`);
      ($('.cont') as HTMLButtonElement).onclick = advance;
      ($('.cont') as HTMLButtonElement).focus();
      renderBars();
    }

    function renderClock() {
      if (!timed) return;
      const bar = el.querySelector<HTMLElement>('.qtimer');
      if (!bar) return;
      const pct = tMax ? Math.max(0, tLeft / tMax) * 100 : 0;
      (bar.querySelector('i') as HTMLElement).style.width = pct + '%';
      (bar.querySelector('span') as HTMLElement).textContent = answered ? '' : `${H ? 'kettle · ' : ''}${Math.ceil(Math.max(0, tLeft))}s`;
      bar.classList.toggle('low', !answered && tLeft <= 6);
      bar.classList.toggle('idle', answered || paused);
    }
    const clock = window.setInterval(() => {
      const now = performance.now(), dt = (now - lastTick) / 1000;
      lastTick = now;
      if (finishing || paused || document.hidden) return;
      if (reading && !reading.done) {
        reading.left -= dt;
        const bar = qbox.querySelector<HTMLElement>('.readclock i');
        if (bar) bar.style.width = Math.max(0, reading.left / READ_SECS) * 100 + '%';
        if (reading.left <= 0) dodge(-1);
        return;
      }
      if (veilUntil && !answered) {
        if (now >= veilUntil) { veilUntil = 0; renderQuestion(false); }
        else { const n = qbox.querySelector('.veil-n'); if (n) n.textContent = String(Math.ceil((veilUntil - now) / 1000)); }
      }
      if (o.poison && !answered && !grading && current && !towerOpen) {
        poisonAcc += dt;
        if (poisonAcc >= poisonEvery(current)) {
          poisonAcc = 0;
          s.hp -= 1;
          arena.poisonTick(1);
          el.querySelector('.hero-hud')?.classList.add('poison-tick');
          window.setTimeout(() => el.querySelector('.hero-hud')?.classList.remove('poison-tick'), 300);
          renderBars();
          if (s.hp <= 0) { paused = true; toast(H ? 'You\'re worn out.' : 'The poison takes you.', 2000); window.setTimeout(() => finish('lose'), 900); return; }
        }
      }
      if (!timed || answered || grading || !current) return;
      tLeft -= dt;
      if (tLeft <= 0) timeout();
      renderClock();
    }, 100);

    function timeout() {
      streak = 0;
      if (H) slips++;
      let msg: string;
      if (ward) { ward = false; arena.block(); msg = H ? `${TIMEOUT_LINE} Your lucky clover catches it.` : 'Too slow! Your ward absorbs the blow.'; }
      else {
        const h = take(hitNow(), takeMul());
        s.hp -= h;
        arena.hurt(h);
        msg = H ? `${TIMEOUT_LINE} −${h} energy.` : `Too slow! ${o.name.split(' · ')[0]} strikes for ${h}.`;
      }
      arena.float(H ? 'THE KETTLE!' : 'TOO SLOW', 0, 0, H ? '#c07a30' : '#ff7060', true, true);
      toast(msg, 1800);
      renderBars();
      if (s.hp <= 0) { paused = true; window.setTimeout(() => finish('lose'), 900); return; }
      tLeft = tMax; // the clock starts again on the same question
    }

    /** Between waves: a tower like an arcade ladder; you climb one floor. */
    function thumb(arts: SpriteArt[], size = 44): string {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
      for (const a of arts) g.drawImage(a.img, a.sx, a.sy, a.w, a.h, 0, 0, size, size);
      return c.toDataURL();
    }
    const heroThumb = thumb(o.heroArt.map(a => ({ ...a, sx: 0 }))); // front-facing frame
    function showTower(floor: number): Promise<void> {
      return new Promise(res => {
        towerOpen = true; paused = true;
        const foes = sv!.foes, rec = sv!.record ?? 0;
        const top = floor + 3, H = 68;
        const floors: string[] = [];
        for (let f = top; f >= 1; f--) {
          const foe = foes[(f - 1) % foes.length];
          const cls = f < floor ? 'done' : f === floor ? 'now' : '';
          const champ = f % 5 === 0;
          floors.push(`<div class="tfloor ${cls} ${champ ? 'champ' : ''}" style="height:${H}px">
            <span class="tnum">${f}</span>
            <img src="${thumb([foe.art], 40)}" alt="">
            <span class="tname">${esc(foe.name)}${champ ? ` <small>${H ? 'showstopper' : 'champion'}</small>` : ''}</span>
            ${f < floor ? '<span class="tmark">✓</span>' : ''}${rec && f === rec + 1 ? '<span class="trec">★ beat your record</span>' : ''}
          </div>`);
        }
        const t = document.createElement('div');
        t.className = 'tower';
        t.innerHTML = `<div class="ttitle">${H ? 'THE ENDLESS BAKE-OFF' : 'THE PROVING TOWER'}</div>
          <div class="twin"><div class="tcol">${floors.join('')}<img class="thero" src="${heroThumb}" alt=""></div></div>
          <div class="tsub">${H ? 'Bake' : 'Floor'} ${floor} · ${esc(foes[(floor - 1) % foes.length].name)}</div>
          <div class="meta tskip">tap or press Enter</div>`;
        el.appendChild(t);
        const col = t.querySelector<HTMLElement>('.tcol')!, hero = t.querySelector<HTMLElement>('.thero')!;
        const yOf = (f: number) => (top - f) * H; // top of floor f inside the column
        const winH = 3 * H;
        const center = (f: number) => -(yOf(f) - winH / 2 + H / 2);
        // start one floor below, then climb
        const from = floor - 1;
        col.style.transform = `translateY(${center(Math.max(1, from))}px)`;
        hero.style.top = (from >= 1 ? yOf(from) : yOf(1) + H) + H / 2 - 22 + 'px';
        requestAnimationFrame(() => requestAnimationFrame(() => {
          col.style.transition = 'transform 1.1s cubic-bezier(.5,0,.3,1) .35s';
          hero.style.transition = 'top 1.1s cubic-bezier(.5,0,.3,1) .35s';
          col.style.transform = `translateY(${center(floor)}px)`;
          hero.style.top = yOf(floor) + H / 2 - 22 + 'px';
        }));
        let done = false;
        const close = () => {
          if (done) return; done = true;
          t.classList.add('out');
          window.setTimeout(() => { t.remove(); towerOpen = false; paused = false; lastTick = performance.now(); res(); }, 250);
        };
        t.onclick = close;
        (t as any)._close = close;
        window.setTimeout(close, 2600);
      });
    }
    const closeTower = () => { el.querySelector<any>('.tower')?._close?.(); };

    function nextWave() {
      slain++;
      const foe = sv!.foes[slain % sv!.foes.length];
      enemy = o.enemyHp;
      s.hp = Math.min(max, s.hp + 10);
      arena.setFoe(foe.art);
      $('.foeName').textContent = `${H ? 'Bake' : 'Floor'} ${slain + 1} · ${foe.name}`;
      if (arena.help) arena.help.stage = new TaskStage(H!.spec);
    }

    function advance() {
      if (!answered || towerOpen || whyPending) return;
      if (reading) { reading = null; if (s.hp <= 0) return finish('lose'); if (enemy <= 0) return finish('win'); return proceed(true); }
      if (s.hp <= 0) return finish('lose');
      if (enemy <= 0) {
        if (!sv) return finish('win');
        nextWave();
        qpanel.style.opacity = '0';
        showTower(slain + 1).then(() => { qpanel.style.opacity = ''; proceed(); });
        return;
      }
      proceed();
    }
    function proceed(afterRead = false) {
      sinceRead++;
      if (!afterRead && readPool.length && o.kind === 'boss' && sinceRead >= 3 && (sinceRead >= 5 || Math.random() < 0.5)) {
        startRead(readPool.shift()!);
        return;
      }
      current = nextQuestion();
      if (!current) return finish('exhausted');
      renderQuestion(true);
    }

    function onKey(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      // typing code: letters and digits are code, not hotkeys (Escape still flees, unless it closes the completion list)
      if (isTyping(e) && !answered && (k !== 'escape' || completionOpen())) return;
      if (grading) return;
      if (towerOpen) { if (k === 'enter' || k === ' ' || k === 'escape') { e.preventDefault(); closeTower(); } return; }
      if (reading && !reading.done) {
        const map: Record<string, number> = { arrowleft: 0, arrowup: 1, arrowright: 2, arrowdown: 3, '1': 0, '2': 1, '3': 2, '4': 3, a: 0, w: 1, d: 2, s: 3 };
        if (k in map) { e.preventDefault(); dodge(map[k]); }
        return;
      }
      if (whyPending) { if (/^[1-3]$/.test(k)) { e.preventDefault(); whyPick?.(+k - 1); } return; }
      if (k === 'escape') { e.preventDefault(); useItem('flee'); return; }
      if (k === 'h' && wager) { useItem('heavy'); return; }
      if (k === 'j' && wager) { useItem('guard'); return; }
      if (k === 'v' && veil) { liftVeil(); return; }
      if (k === 'f') return useItem('flask');
      if (k === 'x') return useItem('fifty');
      if (k === 'g') return useItem('ward');
      if (k === 'r') return useItem('scroll');
      if (k === 'k') return useItem('skip');
      if (answered && (k === 'enter' || k === ' ')) { e.preventDefault(); advance(); return; }
      if (!answered && current?.type === 'mcq' && /^[1-9]$/.test(k)) {
        // a diagram is numbered in its own order, left to right
        const oi = current.flow ? current.options.indexOf(current.flow[+k - 1] ?? '\u0000') : optOrder[+k - 1];
        if (oi !== undefined && oi >= 0) answerMcq(oi);
      }
      if (!answered && current?.type === 'multi') {
        if (/^[1-9]$/.test(k)) { const oi = optOrder[+k - 1]; if (oi !== undefined) toggleTick(oi); }
        else if (k === 'enter' && ticked.size) { e.preventDefault(); answerMulti(); }
      }
      if (!answered && current?.type === 'order' && k === 'enter' && !linePool.length) { e.preventDefault(); answerOrder(); }
    }
    window.addEventListener('keydown', onKey, true);

    let finishing = false;
    async function finish(outcome: BattleResult['outcome']) {
      if (finishing) return;
      // retreating after the blow that killed you is still a death
      if (outcome === 'fled' && s.hp <= 0) outcome = 'lose';
      finishing = true;
      window.clearInterval(clock);
      window.removeEventListener('keydown', onKey, true);
      qpanel.style.opacity = '0';
      if (outcome === 'win') await arena.defeat();
      else if (outcome === 'lose') await arena.fall();
      arena.destroy();
      closeLayer(el);
      if (coop.session?.role === 'host') coop.send({ t: 'busy', on: false });
      resolve({ outcome, correct, total, embers: earned, slain, slips });
    }

    current = nextQuestion();
    if (!current) finish('exhausted');
    else renderQuestion(true);
    qpanel.scrollTop = 0;
    if (sv) { qpanel.style.opacity = '0'; showTower(1).then(() => { qpanel.style.opacity = ''; tLeft = tMax; renderClock(); }); }
  });
}
