// The Blueprint Path's boss fights (docs/implementation-specs/006-blueprint-path.md):
//   runDuel:   a small boss is a decision duel. Pick a solution card (rated best / fine / poor), then the boss
//              strikes with that choice's downside and you pick the fix.
//   runDesign: a big boss is fought on the design board: requirements, estimates, build, chaos, trade-offs.
//              Pets won from small bosses fight at your side.
// Both change only HP inside the fight (like ui/battle.ts) and earn embers through `game.answer`; the World
// claims the boss and its rewards afterwards (afterBoss).
import type { Boss, DuelSpec, DesignSpec, MultiQuestion, Mitigation, BoardComponent } from '../content/types';
import { type SaveState, maxHp } from '../game/state';
import { game } from '../game/service';
import { rematchEmbers } from '../game/rules';
import { layer, closeLayer, esc, richText, shuffle, toast } from './overlay';
import { petCanvas, PETS, type PetId } from '../art/pets';

export type FightOutcome = 'win' | 'lose' | 'fled' | 'exhausted';
interface Common { boss: Boss; state: SaveState; hit: number; foeArt: HTMLCanvasElement; /** a rematch with a felled boss: half embers */ again?: boolean }

/** the frame both fights share: portrait, two health bars, pets, a stage, flask and abandon */
function shell(o: Common, petIds: PetId[] = []) {
  const s = o.state, max = maxHp(s);
  let enemy = o.boss.hp;
  const el = layer(`<div class="panel df">
    <div class="row" style="gap:12px;align-items:center">
      <canvas class="foe" width="48" height="48" style="width:72px;height:72px;image-rendering:pixelated"></canvas>
      <div><div class="title">${esc(o.boss.name)}</div><div class="subtitle">${esc(o.boss.title)}</div></div>
    </div>
    <div class="bars">
      <div><div class="lbl"><span>You</span><span class="hpT"></span></div><div class="bar hp"><i class="fill"></i></div></div>
      <div><div class="lbl"><span>${esc(o.boss.name)}</span><span class="foeT"></span></div><div class="bar boss"><i class="fill"></i></div></div>
    </div>
    <div class="pets"></div>
    <div class="stage"></div>
    <div class="row foot" style="margin-top:14px;gap:8px;justify-content:space-between">
      <button class="btn flask"><span class="kbd">F</span>Flask ×<span class="fl"></span></button>
      <button class="btn quit"><span class="kbd">Esc</span>Abandon</button>
    </div>
  </div>`);
  const fc = el.querySelector<HTMLCanvasElement>('canvas.foe')!.getContext('2d')!;
  fc.imageSmoothingEnabled = false; fc.drawImage(o.foeArt, 0, 0);
  const stage = el.querySelector<HTMLElement>('.stage')!;
  const used = new Set<PetId>();
  const render = () => {
    el.querySelector<HTMLElement>('.bar.hp i')!.style.width = Math.max(0, s.hp / max) * 100 + '%';
    el.querySelector<HTMLElement>('.bar.boss i')!.style.width = Math.max(0, enemy / o.boss.hp) * 100 + '%';
    el.querySelector<HTMLElement>('.hpT')!.textContent = `${Math.max(0, s.hp)} / ${max} HP`;
    el.querySelector<HTMLElement>('.foeT')!.textContent = `${Math.max(0, Math.ceil(enemy))} / ${o.boss.hp}`;
    el.querySelector<HTMLElement>('.fl')!.textContent = String(s.flasks);
    el.querySelector<HTMLButtonElement>('.flask')!.disabled = !(s.flasks > 0 && s.hp > 0 && s.hp < max);
    const pets = el.querySelector<HTMLElement>('.pets')!;
    if (!petIds.length) { pets.innerHTML = ''; return; }
    pets.innerHTML = petIds.map(p => `<span class="pet ${used.has(p) ? 'used' : ''}" title="${esc(PETS[p].power)}" data-pet="${p}"></span>`).join('');
    pets.querySelectorAll<HTMLElement>('[data-pet]').forEach(n => {
      const id = n.dataset.pet as PetId;
      n.appendChild(petCanvas(id));
      n.insertAdjacentHTML('beforeend', `<span><b>${esc(PETS[id].name)}</b> · ${esc(PETS[id].short)}</span>`);
    });
  };
  render();
  let quitArmed = 0, quit: (() => void) | null = null;
  const quitP = new Promise<'quit'>(res => { quit = () => res('quit'); });
  const tryQuit = () => {
    if (Date.now() - quitArmed < 4000) { quit!(); return; }
    quitArmed = Date.now();
    toast('Abandoning a boss fight counts as death. You will drop your unspent embers. Press again to confirm.', 4000);
  };
  const flask = () => { if (s.flasks > 0 && s.hp > 0 && s.hp < max) { void game.drinkFlask(s, 0.4); render(); } };
  el.querySelector<HTMLButtonElement>('.quit')!.onclick = tryQuit;
  el.querySelector<HTMLButtonElement>('.flask')!.onclick = flask;
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT' && e.key !== 'Escape' && e.key !== 'Enter') return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { e.preventDefault(); tryQuit(); return; }
    if (k === 'f') { flask(); return; }
    const btns = [...stage.querySelectorAll<HTMLButtonElement>('[data-v]:not(:disabled)')].filter(b => !b.classList.contains('primary') && !b.classList.contains('removed') && /^\d+$/.test(b.dataset.v!));
    if (/^[1-9]$/.test(k) && btns[+k - 1]) { e.preventDefault(); btns[+k - 1].click(); return; }
    if (k === 'enter' || k === ' ') { const p = stage.querySelector<HTMLButtonElement>('.primary[data-v]:not(:disabled)'); if (p) { e.preventDefault(); p.click(); } }
  };
  window.addEventListener('keydown', onKey, true);

  return {
    el, stage, used, render,
    get enemy() { return enemy; },
    /** you deal damage */
    deal(n: number) { enemy = Math.max(0, enemy - n); render(); },
    /** you take a hit (a pet may block it) */
    hurt(n: number) { s.hp -= n; render(); },
    /** show html in the stage; resolve with the data-v of the first button clicked (or 'quit') */
    ask(html: string, wire?: (stage: HTMLElement) => void): Promise<string> {
      stage.innerHTML = html;
      wire?.(stage);
      stage.scrollIntoView({ block: 'nearest' });
      return Promise.race([quitP, new Promise<string>(res => {
        stage.querySelectorAll<HTMLButtonElement>('[data-v]').forEach(b => b.addEventListener('click', () => res(b.dataset.v!)));
      })]);
    },
    close() { window.removeEventListener('keydown', onKey, true); closeLayer(el); },
  };
}
type Shell = ReturnType<typeof shell>;

const cont = (label = 'Continue') => `<div class="row" style="margin-top:12px"><button class="btn primary" data-v="next"><span class="kbd">Enter</span>${label}</button></div>`;
const optBtns = (texts: string[], removed = new Set<number>()) => `<div class="opts">${texts.map((t, i) =>
  `<button class="btn opt ${removed.has(i) ? 'removed' : ''}" data-v="${i}"><span class="kbd">${i + 1}</span><span>${richText(t)}</span></button>`).join('')}</div>`;

/** ask for the fix of a blow: returns whether the first (right) fix was picked; Quill may strike out a wrong one */
async function askFix(sh: Shell, head: string, fixes: Mitigation[], quill?: () => boolean): Promise<{ ok: boolean; why: string; right: Mitigation } | null> {
  const order = shuffle(fixes.map((_, i) => i));
  const removed = new Set<number>();
  for (;;) {
    const canQuill = quill && !removed.size;
    const v = await sh.ask(`${head}<div class="meta" style="margin-top:8px">Pick the fix.</div>${optBtns(order.map(i => fixes[i].text), removed)}
      ${canQuill ? '<div class="row" style="margin-top:8px"><button class="btn" data-v="quill">Quill: strike out a wrong fix</button></div>' : ''}`);
    if (v === 'quit') return null;
    if (v === 'quill') {
      if (quill!()) { const w = order.findIndex((i, n) => i !== 0 && !removed.has(n)); if (w >= 0) removed.add(w); }
      continue;
    }
    const picked = fixes[order[+v]];
    return { ok: order[+v] === 0, why: picked.why, right: fixes[0] };
  }
}

// ---------- the decision duel ----------

export async function runDuel(o: Common & { spec: DuelSpec }): Promise<FightOutcome> {
  const sh = shell(o);
  const s = o.state, B = o.boss.hp, E = (n: number) => (o.again ? rematchEmbers(n) : n);
  const dmg = { best: 0.3 * B, fine: 0.15 * B, poor: 0, fix: 0.15 * B };
  const lessons: string[] = [];
  const over = (): FightOutcome | null => (s.hp <= 0 ? 'lose' : sh.enemy <= 0 ? 'win' : null);
  let result: FightOutcome = 'exhausted', quitted = false;
  try {
    outer: for (let pass = 0; pass < 2; pass++) {
      const rounds = pass ? shuffle(o.spec.rounds) : o.spec.rounds;
      for (const [n, r] of rounds.entries()) {
        const cards = shuffle(r.cards);
        const v = await sh.ask(`<div class="meta">Round ${n + 1 + pass * rounds.length}${pass ? ' · it comes back for more' : ''}</div>
          <div class="scenario">${richText(r.scenario)}</div>
          <div class="meta">Pick a solution. More than one can be good; every one has a price.</div>
          <div class="cards">${cards.map((c, i) => `<button class="btn card" data-v="${i}"><span class="kbd">${i + 1}</span>${richText(c.text)}</button>`).join('')}</div>`);
        if (v === 'quit') { quitted = true; result = 'lose'; break outer; }
        const c = cards[+v];
        const qid = `${o.boss.id}.${r.id}`;
        let line: string;
        if (c.fit === 'poor') {
          sh.hurt(o.hit);
          void game.answer(s, { questionId: qid, correct: false, embers: 0 });
          line = `<span class="verdict-bad">A poor fit.</span> ${esc(o.boss.name)} laughs and strikes for ${o.hit}.`;
        } else {
          const d = Math.round(dmg[c.fit]);
          sh.deal(d);
          const emb = E(c.fit === 'best' ? 40 : 20);
          void game.answer(s, { questionId: qid, correct: true, embers: emb });
          line = c.fit === 'best' ? `<span class="verdict-ok">A strong choice!</span> −${d} <span class="gold">+${emb} embers</span>` : `<span class="gold">It works, partly.</span> A glancing blow: −${d} <span class="gold">+${emb} embers</span>`;
        }
        const others = cards.filter(x => x !== c).map(x => `<div class="note-row"><span class="fit-${x.fit}">${x.fit}</span> · ${richText(x.text)} <span class="muted">· ${richText(x.why)}</span></div>`).join('');
        let end = over();
        let w = await sh.ask(`<div class="scenario">${richText(r.scenario)}</div>
          <div class="explain">${line}<div style="margin-top:6px"><b class="fit-${c.fit}">${c.fit === 'best' ? 'Best fit' : c.fit === 'fine' ? 'Fine, with a gap' : 'Poor fit'}:</b> ${richText(c.why)}</div>
          <details style="margin-top:8px"><summary class="meta">The other cards</summary><div class="multi-notes">${others}</div></details></div>
          ${cont(end ? 'Finish it' : 'Brace yourself')}`);
        if (w === 'quit') { quitted = true; result = 'lose'; break outer; }
        if (end) { result = end; break outer; }
        // the counterattack: every choice has a price
        const f = await askFix(sh, `<div class="strike"><b>${esc(o.boss.name)} counterattacks: ${esc(c.strike.name)}</b><div style="margin-top:4px">${richText(c.strike.text)}</div></div>`, c.strike.fixes);
        if (!f) { quitted = true; result = 'lose'; break outer; }
        let line2: string;
        if (f.ok) {
          const d = Math.round(dmg.fix); sh.deal(d);
          void game.answer(s, { questionId: `${qid}.${c.strike.id}`, correct: true, embers: E(20) });
          line2 = `<span class="verdict-ok">You turn the blow aside.</span> −${d} <span class="gold">+${E(20)} embers</span>`;
        } else {
          sh.hurt(o.hit);
          void game.answer(s, { questionId: `${qid}.${c.strike.id}`, correct: false, embers: 0 });
          line2 = `<span class="verdict-bad">The blow lands.</span> You take ${o.hit}. <span class="muted">${richText(f.why)}</span>`;
        }
        lessons.push(`<b>${richText(r.scenario.split('.')[0])}.</b> You chose: ${richText(c.text)}. It cost: ${esc(c.strike.name.toLowerCase())}. The fix: ${richText(f.right.text)}.`);
        end = over();
        w = await sh.ask(`<div class="explain">${line2}<div style="margin-top:6px"><b>The fix:</b> ${richText(f.right.text)} <span class="muted">· ${richText(f.right.why)}</span></div>
          <div style="margin-top:8px" class="gold">Post-mortem: ${richText(r.lesson)}</div></div>${cont(end ? 'Finish it' : 'Next round')}`);
        if (w === 'quit') { quitted = true; result = 'lose'; break outer; }
        if (end) { result = end; break outer; }
      }
    }
    if (!quitted) await summary(sh, result, lessons);
  } finally { sh.close(); }
  return result;
}

async function summary(sh: Shell, result: FightOutcome, lines: string[]) {
  const head = result === 'win' ? '<span class="verdict-ok">Victory.</span>' : result === 'lose' ? '<span class="verdict-bad">You fall.</span>' : '<span class="gold">It withdraws, still standing.</span> You have seen everything it had. Come back stronger.';
  await sh.ask(`<div class="explain">${head}<div class="meta" style="margin-top:8px">Post-mortem</div>
    <div class="multi-notes">${lines.map(l => `<div class="note-row">· ${l}</div>`).join('') || '<div class="note-row muted">Nothing went wrong.</div>'}</div></div>${cont()}`);
}

// ---------- the design board ----------

/** how many options of a pick-all question were wrong (missed right ones plus ticked wrong ones) */
const misses = (q: MultiQuestion, ticked: Set<number>) => q.options.reduce((n, _, i) => n + (q.answers.includes(i) !== ticked.has(i) ? 1 : 0), 0);

async function askMulti(sh: Shell, q: MultiQuestion, head: string, quill?: () => boolean): Promise<Set<number> | null> {
  const order = shuffle(q.options.map((_, i) => i));
  const ticked = new Set<number>(), removed = new Set<number>();
  for (;;) {
    const v = await sh.ask(`${head}<div style="margin-top:6px;line-height:1.5">${richText(q.q)}</div>
      <div class="opts multi">${order.map((oi, n) => `<button class="btn opt tick ${ticked.has(oi) ? 'on' : ''} ${removed.has(oi) ? 'removed' : ''}" data-v="${oi}"><span class="kbd">${n + 1}</span><span class="box">${ticked.has(oi) ? '☑' : '☐'}</span><span>${richText(q.options[oi])}</span></button>`).join('')}</div>
      <div class="row" style="margin-top:10px;gap:8px"><button class="btn primary" data-v="go" ${ticked.size ? '' : 'disabled'}><span class="kbd">Enter</span>Strike</button>
      ${quill && !removed.size ? '<button class="btn" data-v="quill">Quill: strike out a wrong option</button>' : ''}<span class="meta">${ticked.size} ticked</span></div>`);
    if (v === 'quit') return null;
    if (v === 'go') return ticked;
    if (v === 'quill') {
      if (quill!()) { const w = order.find(i => !q.answers.includes(i) && !ticked.has(i)); if (w !== undefined) removed.add(w); }
      continue;
    }
    const i = +v; if (ticked.has(i)) ticked.delete(i); else ticked.add(i);
  }
}
const multiReview = (q: MultiQuestion, ticked: Set<number>) => `<div class="multi-notes">${q.options.map((t, i) => {
  const right = q.answers.includes(i);
  return `<div class="note-row">${right === ticked.has(i) ? '<span class="verdict-ok">✓</span>' : '<span class="verdict-bad">✗</span>'} <b>${right ? 'Belongs' : 'Leave out'}:</b> ${richText(t)} <span class="muted">· ${richText(q.notes[i])}</span></div>`;
}).join('')}</div>`;
const POW = ['1', '10', '100', '1 thousand', '10 thousand', '100 thousand', '1 million', '10 million', '100 million', '1 billion', '10 billion', '100 billion', '1 trillion', '10 trillion', '100 trillion'];

export async function runDesign(o: Common & { spec: DesignSpec; pets: PetId[] }): Promise<FightOutcome> {
  const sp = o.spec, s = o.state, B = o.boss.hp, E = (n: number) => (o.again ? rematchEmbers(n) : n);
  const sh = shell(o, o.pets);
  const has = (p: PetId) => o.pets.includes(p);
  const half = Math.max(1, Math.round(o.hit / 2));
  const post: string[] = [];
  let result: FightOutcome = 'exhausted';
  /** Quill strikes out one wrong option, once per phase */
  let quillPhase = -1, phase = 0;
  const quill = has('pet-quill') ? () => { if (quillPhase === phase) { toast('Quill has already helped in this phase.'); return false; } quillPhase = phase; sh.used.add('pet-quill'); sh.render(); return true; } : undefined;
  /** pets chip in after every phase you won */
  const petsStrike = (): string => {
    if (!o.pets.length) return '';
    const d = 3 * o.pets.length;
    sh.deal(d);
    return `<div class="meta" style="margin-top:6px">${o.pets.map(p => esc(PETS[p].name)).join(', ')} ${o.pets.length > 1 ? 'pile in' : 'joins in'}: −${d}</div>`;
  };
  let memoReady = has('pet-memo');
  const blow = (n: number): string => {
    if (memoReady) { memoReady = false; sh.used.add('pet-memo'); sh.render(); return '<span class="gold">Memo leaps in front of the blow: no damage.</span>'; }
    sh.hurt(n); return `You take ${n}.`;
  };
  const dead = () => s.hp <= 0, felled = () => sh.enemy <= 0;
  /** score a pick-all question: exact = full, one off = half, worse = a blow */
  const scoreMulti = (q: MultiQuestion, t: Set<number>, full: number, qid: string): string => {
    const m = misses(q, t);
    void game.answer(s, { questionId: qid, correct: m === 0, embers: m === 0 ? E(40) : m === 1 ? E(15) : 0 });
    if (m === 0) { sh.deal(full); return `<span class="verdict-ok">Exactly right.</span> −${full} <span class="gold">+${E(40)} embers</span>${petsStrike()}`; }
    if (m === 1) { const d = Math.round(full / 2); sh.deal(d); return `<span class="gold">One off.</span> A glancing blow: −${d} <span class="gold">+${E(15)} embers</span>${petsStrike()}`; }
    return `<span class="verdict-bad">${m} off.</span> ${blow(o.hit)}`;
  };

  try {
    // the brief
    let v = await sh.ask(`<div class="scenario"><b>The system:</b> ${richText(sp.brief)}<ul style="margin:8px 0 0 18px;padding:0">${sp.facts.map(f => `<li>${richText(f)}</li>`).join('')}</ul></div>
      <p class="meta" style="line-height:1.5">Five phases: requirements, estimates, build, chaos, trade-offs. ${o.pets.length ? 'Your pets fight beside you.' : 'Small bosses of this land leave pets that would fight beside you.'} The boss falls if its bar is empty while you still stand.</p>${cont('Begin')}`);
    if (v === 'quit') throw 'quit';

    // 1. requirements
    phase = 1;
    const rq = await askMulti(sh, sp.requirements, '<div class="meta">Phase 1 of 5 · Requirements</div>', quill);
    if (!rq) throw 'quit';
    v = await sh.ask(`<div class="explain">${scoreMulti(sp.requirements, rq, Math.round(0.15 * B), sp.requirements.id)}${multiReview(sp.requirements, rq)}<div style="margin-top:6px">${richText(sp.requirements.explain)}</div></div>${cont(felled() ? 'Finish it' : dead() ? '…' : 'Next phase')}`);
    if (v === 'quit') throw 'quit';
    if (dead() || felled()) throw 'end';

    // 2. estimates: a powers-of-ten slider
    phase = 2;
    let estLine = '';
    for (const [n, t] of sp.estimates.entries()) {
      let val = 6;
      v = await sh.ask(`<div class="meta">Phase 2 of 5 · Estimates (${n + 1}/${sp.estimates.length})</div><div style="margin-top:6px;line-height:1.5">${richText(t.q)}</div>
        <input class="slider" type="range" min="0" max="${POW.length - 1}" step="1" value="${val}"><div class="sval">about ${POW[val]} ${esc(t.unit)}</div>
        <div class="meta" style="text-align:center">Drag to the right order of magnitude (← → keys work too).</div>${cont('Lock it in')}`, st => {
        const r = st.querySelector<HTMLInputElement>('.slider')!;
        r.oninput = () => { val = +r.value; st.querySelector<HTMLElement>('.sval')!.textContent = `about ${POW[val]} ${t.unit}`; };
        setTimeout(() => r.focus(), 30);
      });
      if (v === 'quit') throw 'quit';
      const off = Math.abs(val - t.exp);
      let line: string;
      void game.answer(s, { questionId: `${sp.requirements.id.split('.')[0]}.est-${t.id}`, correct: off === 0, embers: off === 0 ? E(25) : off === 1 ? E(10) : 0 });
      if (off === 0) { const d = Math.round(0.05 * B); sh.deal(d); line = `<span class="verdict-ok">Right order.</span> −${d} <span class="gold">+${E(25)} embers</span>`; }
      else if (off === 1) { const d = Math.round(0.02 * B); sh.deal(d); line = `<span class="gold">One order off.</span> −${d} <span class="gold">+${E(10)} embers</span>`; }
      else line = `<span class="verdict-bad">${off} orders off: a design built on that would be wrong.</span> ${blow(half)}`;
      if (n === sp.estimates.length - 1) estLine = petsStrike();
      v = await sh.ask(`<div class="explain">${line}<div style="margin-top:6px">About <b>${POW[t.exp]}</b> ${esc(t.unit)}. ${richText(t.explain)}</div>${estLine}</div>${cont(felled() ? 'Finish it' : dead() ? '…' : 'Continue')}`);
      if (v === 'quit') throw 'quit';
      if (dead() || felled()) throw 'end';
    }

    // 3. build
    phase = 3;
    const budget = sp.budget + (has('pet-brick') ? 3 : 0);
    if (has('pet-brick')) sh.used.add('pet-brick');
    const chosen = new Set<string>();
    const byId = new Map(sp.palette.map(c => [c.id, c]));
    const cost = () => [...chosen].reduce((n, id) => n + (byId.get(id)?.cost ?? 0), 0);
    const missing = () => sp.needs.filter(g => !g.ids.some(id => chosen.has(id))).map(g => g.label);
    const patched = new Set<string>(), saved = new Set<string>();
    const board = () => {
      const cols: [BoardComponent['layer'], string][] = [['edge', 'Edge'], ['app', 'App'], ['data', 'Data'], ['async', 'Async']];
      const all = [...chosen, ...patched];
      return `<div class="board">${cols.map(([l, name]) => `<div class="col"><h5>${name}</h5>${all.map(id => byId.get(id)!).filter(c => c?.layer === l)
        .map(c => `<div class="node ${patched.has(c.id) ? 'patched' : ''} ${saved.has(c.id) ? 'saved' : ''}">${esc(c.name)}</div>`).join('') || '<span class="muted" style="font-size:12px">·</span>'}</div>`).join('')}</div>`;
    };
    for (;;) {
      const left = budget - cost(), miss = missing();
      v = await sh.ask(`<div class="meta">Phase 3 of 5 · Build</div>
        <div class="row" style="justify-content:space-between;margin-top:6px"><span>Coins: <b class="gold">${left}</b> of ${budget}${has('pet-brick') ? ' <span class="muted">(Brick dug up 3)</span>' : ''}</span>
        <span class="meter">${Array.from({ length: budget }, (_, i) => `<i class="${i < cost() ? 'on' : ''}"></i>`).join('')}</span></div>
        ${board()}
        <div class="palette">${sp.palette.map(c => `<button class="btn comp ${chosen.has(c.id) ? 'on' : ''}" data-v="c:${c.id}" ${!chosen.has(c.id) && c.cost > left ? 'disabled' : ''}><span class="cost">${c.cost}¢</span><b>${esc(c.name)}</b><small>${esc(c.what)}</small></button>`).join('')}</div>
        <div class="row" style="margin-top:10px;gap:10px"><button class="btn primary" data-v="lock" ${miss.length ? 'disabled' : ''}><span class="kbd">Enter</span>Lock in the design</button>
        <span class="meta">${miss.length ? `Still needs ${miss.join(' and ')}.` : 'Every component costs coins. What never earns its keep will cost you later.'}</span></div>`);
      if (v === 'quit') throw 'quit';
      if (v === 'lock') break;
      const id = v.slice(2);
      if (chosen.has(id)) chosen.delete(id); else if ((byId.get(id)?.cost ?? 99) <= budget - cost()) chosen.add(id);
    }
    const d3 = Math.round(0.1 * B); sh.deal(d3);
    v = await sh.ask(`<div class="explain"><span class="verdict-ok">The design stands.</span> −${d3}${petsStrike()}<div style="margin-top:6px">${esc(o.boss.name)} circles it, looking for the weak joint.</div></div>${board()}${cont(felled() ? 'Finish it' : 'Let it attack')}`);
    if (v === 'quit') throw 'quit';
    if (felled()) throw 'end';

    // 4. chaos
    phase = 4;
    const inDesign = (id: string) => chosen.has(id) || patched.has(id);
    for (const ev of sp.chaos) {
      if (ev.requires && !ev.requires.some(inDesign)) continue;
      const holder = ev.survive.find(set => set.every(inDesign));
      let line: string;
      if (holder) {
        // every chosen set that answers the attack earns its keep, not only the first one
        const savers = [...new Set(ev.survive.filter(set => set.every(inDesign)).flat())];
        savers.forEach(id => saved.add(id));
        const d = Math.round(0.09 * B); sh.deal(d);
        void game.answer(s, { questionId: `${o.boss.id}.${ev.id}`, correct: true, embers: E(30) });
        line = `<span class="verdict-ok">It holds!</span> −${d} <span class="gold">+${E(30)} embers</span><div style="margin-top:6px"><b>Saved by ${savers.map(id => esc(byId.get(id)?.name ?? id)).join(' + ')}:</b> ${richText(ev.held)}</div>`;
      } else {
        const knowledge = !ev.survive.length;
        const f = await askFix(sh, `<div class="meta">Phase 4 of 5 · Chaos</div><div class="strike"><b>${esc(ev.name)}</b><div style="margin-top:4px">${richText(ev.text)}</div>
          <div class="meta" style="margin-top:4px">${knowledge ? 'Every design that chose this pays this price. Know the fix.' : 'Nothing in your design stops it. Emergency patch!'}</div></div>`, ev.fixes, quill);
        if (!f) throw 'quit';
        void game.answer(s, { questionId: `${o.boss.id}.${ev.id}`, correct: f.ok, embers: f.ok ? E(20) : 0 });
        if (f.ok) {
          if (ev.patch && byId.has(ev.patch)) patched.add(ev.patch);
          if (knowledge) { const d = Math.round(0.07 * B); sh.deal(d); line = `<span class="verdict-ok">Right fix.</span> −${d} <span class="gold">+${E(20)} embers</span>`; }
          else line = `<span class="gold">Patched in time.</span> ${blow(half)}${ev.patch ? ` <span class="muted">(${esc(byId.get(ev.patch)?.name ?? '')} is now on your board.)</span>` : ''}`;
        } else line = `<span class="verdict-bad">Wrong fix.</span> ${blow(o.hit)} <span class="muted">${richText(f.why)}</span>`;
        line += `<div style="margin-top:6px"><b>The fix:</b> ${richText(f.right.text)} <span class="muted">· ${richText(f.right.why)}</span></div>`;
        if (!f.ok || !knowledge) post.push(`<b>${esc(ev.name)}:</b> ${richText(f.right.text)}`);
      }
      v = await sh.ask(`<div class="meta">Phase 4 of 5 · Chaos</div><div class="strike" style="border-left-color:${holder ? 'var(--ok)' : 'var(--bad)'}"><b>${esc(ev.name)}</b><div style="margin-top:4px">${richText(ev.text)}</div></div>
        <div class="explain">${line}</div>${board()}${cont(felled() ? 'Finish it' : dead() ? '…' : 'Next attack')}`);
      if (v === 'quit') throw 'quit';
      if (dead() || felled()) throw 'end';
    }
    // the upkeep audit: what you paid for and never needed
    const needed = new Set(sp.needs.flatMap(g => g.ids.filter(id => chosen.has(id))));
    const idle = [...chosen].filter(id => !saved.has(id) && !needed.has(id));
    const upkeep = idle.filter(id => (byId.get(id)?.cost ?? 0) >= 2).length * 4;
    if (upkeep) sh.hurt(upkeep);
    v = await sh.ask(`<div class="meta">The audit</div><div class="explain">${idle.length
      ? `<span class="gold">Paid for nothing:</span> ${idle.map(id => esc(byId.get(id)!.name)).join(', ')}. Nothing in this fight needed ${idle.length > 1 ? 'them' : 'it'}.${upkeep ? ` Running ${idle.length > 1 ? 'them' : 'it'} costs you ${upkeep} HP of upkeep.` : ''}`
      : '<span class="verdict-ok">Lean.</span> Every component you paid for earned its keep.'}
      <div class="meta" style="margin-top:6px">Every component is something to pay for, patch, monitor and wake up for at 3 a.m.</div>${petsStrike()}</div>${cont(felled() ? 'Finish it' : dead() ? '…' : 'The final blow')}`);
    if (v === 'quit') throw 'quit';
    if (dead() || felled()) throw 'end';

    // 5. trade-offs
    phase = 5;
    const tq = await askMulti(sh, sp.tradeoffs, '<div class="meta">Phase 5 of 5 · Trade-offs</div>', quill);
    if (!tq) throw 'quit';
    v = await sh.ask(`<div class="explain">${scoreMulti(sp.tradeoffs, tq, Math.round(0.15 * B), sp.tradeoffs.id)}${multiReview(sp.tradeoffs, tq)}<div style="margin-top:6px">${richText(sp.tradeoffs.explain)}</div></div>${cont()}`);
    if (v === 'quit') throw 'quit';
    throw 'end';
  } catch (e) {
    if (e !== 'quit' && e !== 'end') { sh.close(); throw e; }
    result = e === 'quit' || s.hp <= 0 ? 'lose' : sh.enemy <= 0 ? 'win' : 'exhausted';
    if (e !== 'quit') await summary(sh, result, post);
    sh.close();
  }
  return result;
}
