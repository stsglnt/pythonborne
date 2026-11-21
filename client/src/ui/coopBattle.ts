// A shared fight (Lock-in & debate, docs/coop-spec.md 6.2). The server runs it; this screen only
// shows what the server sends and passes on what you pick. Correct answers arrive only with the result.
import { coop, type Msg } from '../coop/client';
import { game } from '../game/service';
import { type SaveState, recordWrong } from '../game/state';
import { layer, closeLayer, esc, richText, highlight } from './overlay';
import { Arena, type SceneKind, type SpriteArt } from './arena';

export interface CoopBattleOpts {
  name: string;
  subtitle: string;
  scene: SceneKind;
  foeArt: SpriteArt;
  heroArt: SpriteArt[];
  state: SaveState;
  /** the host's own world gets progress (embers, review phantoms, stats) for every phase */
  host: boolean;
  embersPerCorrect: number;
  boss: boolean;
}
export interface CoopBattleResult { outcome: 'win' | 'lose' | 'fled' | 'exhausted' | 'refused' | 'ended'; correct: number; total: number; hp: number }

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function runCoopBattle(o: CoopBattleOpts, enc?: Msg): Promise<CoopBattleResult> {
  return new Promise(resolve => {
    const s = o.state;
    const me = o.host ? 'host' : 'phantom', them = o.host ? 'phantom' : 'host';
    const peerName = coop.session?.peer.handle ?? (o.host ? 'Phantom' : 'Host');
    let el: HTMLElement | null = null, arena: Arena | null = null;
    let enemy = 0, enemyMax = 1, hp: Record<string, number> = {}, n = 0;
    let q: { id: string; q: string; options: string[]; code?: string } | null = null;
    let state: 'wait' | 'asking' | 'debate' | 'result' = 'wait';
    let picks: Record<string, number> = {}, mine: number | null = null, peerLocked = false, readySent = false, peerReady = false;
    let result: Msg | null = null;
    let deadline = 0, span = 60, total = 0, correct = 0, peerAlive = true;
    const chat: string[] = [];
    const offs: (() => void)[] = [];
    const listen = (t: string, fn: (m: Msg) => void) => offs.push(coop.on(t, fn));

    function open(m: Msg) {
      enemy = m.enemy_hp; enemyMax = m.enemy_max; hp = m.hp;
      el = layer(`<div class="stage-hud">
          <div class="hero-hud">
            <div class="name">You <span class="meta">${o.host ? 'host' : 'phantom'}</span></div>
            <div class="bar hp"><i class="lag"></i><i class="fill"></i></div>
            <div class="meta hpText"></div>
            <div class="meta peerText"></div>
          </div>
          <div class="foe-hud ${o.boss ? 'boss' : 'small'}">
            <div class="name"><span class="foeName">${esc(o.name)}</span> <span class="meta">${esc(o.subtitle)} · co-op</span></div>
            <div class="bar boss"><i class="lag"></i><i class="fill"></i></div>
            <div class="meta foeText"></div>
          </div>
        </div>
        <div class="panel qpanel coop-q">
          <div class="row" style="justify-content:space-between;gap:8px">
            <div class="meta lockline"></div>
            <div class="meta status"></div>
          </div>
          <div class="qtimer"><i></i><span></span></div>
          <div class="qbox"></div>
          <div class="coop-chat">
            <div class="chatlog meta"></div>
            <div class="presets">${coop.presets.map((p, i) => `<button class="btn tiny" data-preset="${i}">${esc(p)}</button>`).join('')}</div>
            <div class="row" style="margin-top:6px">${o.host ? `<button class="btn tiny flee">${o.boss ? 'Abandon <small>(counts as death)</small>' : 'Retreat'}</button>` : '<button class="btn tiny leaveBtn">Go home <small>(leave the session)</small></button>'}</div>
          </div>
        </div>`, 'battle-root');
      const qpanel = el.querySelector('.qpanel') as HTMLElement;
      const hud = el.querySelector('.stage-hud') as HTMLElement;
      const stageRect = (): DOMRect | null => {
        const r = qpanel.getBoundingClientRect();
        const W = window.innerWidth, H = window.innerHeight;
        const rect = r.left > W * 0.35 ? new DOMRect(0, 0, r.left - 8, H) : new DOMRect(0, 0, W, Math.max(120, r.top - 8));
        Object.assign(hud.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.width + 'px', height: rect.height + 'px' });
        return rect;
      };
      arena = new Arena(el, o.scene, o.foeArt, o.heroArt, o.boss, stageRect);
      document.body.classList.add('battle-open');
      el.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b => b.onclick = () => coop.send({ t: 'quick', preset: +b.dataset.preset! }));
      const fl = el.querySelector<HTMLButtonElement>('.flee');
      if (fl) fl.onclick = () => coop.send({ t: 'flee', n });
      const lv = el.querySelector<HTMLButtonElement>('.leaveBtn');
      if (lv) lv.onclick = () => coop.leave();
      render();
    }

    const $ = (sel: string) => el!.querySelector(sel) as HTMLElement;

    function bars() {
      if (!el) return;
      const myHp = hp[me] ?? 0, myMax = hp[me + '_max'] || 1;
      el.querySelectorAll<HTMLElement>('.bar.hp i').forEach(i => (i.style.width = Math.max(0, myHp / myMax) * 100 + '%'));
      $('.hpText').textContent = `${Math.max(0, myHp)} / ${myMax} HP`;
      $('.peerText').innerHTML = peerAlive ? `<span class="coop-blue">${esc(peerName)}</span>: ${Math.max(0, hp[them] ?? 0)} / ${hp[them + '_max'] ?? '?'} HP` : `<span class="muted">${esc(peerName)} has left</span>`;
      el.querySelectorAll<HTMLElement>('.bar.boss i').forEach(i => (i.style.width = Math.max(0, enemy / enemyMax) * 100 + '%'));
      $('.foeText').textContent = `${enemy} / ${enemyMax}`;
      $('.status').textContent = `${correct}/${total} right`;
      $('.chatlog').innerHTML = chat.slice(-3).map(c => `<div>${c}</div>`).join('');
    }

    function lockline(): string {
      if (state === 'asking') {
        const mineTxt = mine === null ? 'Pick your answer. It stays hidden until you both lock in.' : `You locked in <b>${LETTERS[mine]}</b>.`;
        const peerTxt = !peerAlive ? '' : peerLocked ? ` <span class="coop-blue">${esc(peerName)} has locked in.</span>` : ` <span class="muted">${esc(peerName)} is thinking…</span>`;
        return mineTxt + peerTxt;
      }
      if (state === 'debate') return `<span class="gold">You disagree.</span> Talk it over: either of you can change. When time runs out (or you're both ready), <b>the host's pick counts</b>.`;
      if (state === 'result') return readySent ? (peerReady || !peerAlive ? '' : `<span class="muted">Waiting for ${esc(peerName)}…</span>`) : 'Read the answer, then go on.';
      return 'Waiting for the fight to begin…';
    }

    function render() {
      if (!el) return;
      $('.lockline').innerHTML = lockline();
      const box = $('.qbox');
      if (!q) { box.innerHTML = ''; bars(); return; }
      let html = `<div style="margin-top:14px;font-size:16px;line-height:1.5">${richText(q.q)}</div>`;
      if (q.code) html += `<pre class="code">${highlight(q.code)}</pre>`;
      html += `<div class="opts">${q.options.map((opt, i) => {
        const cls: string[] = ['btn', 'opt'];
        const tags: string[] = [];
        if (state === 'result' && result) {
          if (i === result.answer) cls.push('correct');
          else if (i === result.final) cls.push('wrong');
        }
        const myPick = state === 'asking' ? mine : picks[me];
        if (myPick === i) { cls.push('picked'); tags.push('you'); }
        if ((state === 'debate' || state === 'result') && picks[them] === i) tags.push(esc(peerName));
        const disabled = state === 'result' || state === 'wait' || (state === 'asking' && mine !== null);
        return `<button class="${cls.join(' ')}" data-i="${i}" ${disabled ? 'disabled' : ''}><span class="kbd">${i + 1}</span><span>${richText(opt)}</span>${tags.length ? `<span class="coop-tags">${tags.map(t => `<i>${t}</i>`).join('')}</span>` : ''}</button>`;
      }).join('')}</div>`;
      if (state === 'debate') html += `<div class="row" style="margin-top:10px"><button class="btn primary readyBtn" ${readySent ? 'disabled' : ''}><span class="kbd">Enter</span>${readySent ? 'Ready ✓' : 'Ready'}</button>${peerReady ? `<span class="meta coop-blue">${esc(peerName)} is ready</span>` : ''}</div>`;
      if (state === 'result' && result) {
        const ownRight = result.own?.[me];
        const verdict = result.correct
          ? `<span class="verdict-ok">${result.resonance ? 'Resonance!' : 'Hit!'}</span> −${result.dealt}${result.resonance ? ' <span class="gold">(you agreed: ×1.5)</span>' : ''}`
          : `<span class="verdict-bad">Wrong.</span> The enemy strikes you both.`;
        const reward = !o.host && ownRight ? ` <span class="gold">+${o.boss ? 20 : 10} embers for your own right answer</span>` : '';
        html += `<div class="explain">${verdict}${reward}<div style="margin-top:6px">${richText(result.explain ?? '')}</div></div>
          <div class="row" style="margin-top:10px"><button class="btn primary nextBtn" ${readySent ? 'disabled' : ''}><span class="kbd">Enter</span>${readySent ? 'Waiting…' : 'Next'}</button></div>`;
      }
      box.innerHTML = html;
      box.querySelectorAll<HTMLButtonElement>('.opt').forEach(b => b.onclick = () => pick(+b.dataset.i!));
      box.querySelector<HTMLButtonElement>('.readyBtn')?.addEventListener('click', ready);
      box.querySelector<HTMLButtonElement>('.nextBtn')?.addEventListener('click', ready);
      bars();
    }

    function pick(i: number) {
      if (!q || i < 0 || i >= q.options.length) return;
      if (state === 'asking' && mine === null) { mine = i; coop.send({ t: 'answer', n, option: i }); render(); }
      else if (state === 'debate' && picks[me] !== i && !readySent) { picks[me] = i; coop.send({ t: 'answer', n, option: i }); render(); }
    }
    function ready() {
      if ((state === 'debate' || state === 'result') && !readySent) { readySent = true; coop.send({ t: 'ready', n }); render(); }
    }

    const tick = window.setInterval(() => {
      if (!el) return;
      const t = el.querySelector('.qtimer') as HTMLElement;
      const left = Math.max(0, (deadline - performance.now()) / 1000);
      const show = state === 'asking' || state === 'debate';
      t.style.visibility = show ? 'visible' : 'hidden';
      if (show) {
        (t.querySelector('i') as HTMLElement).style.width = Math.min(100, (left / (span || 1)) * 100) + '%';
        (t.querySelector('span') as HTMLElement).textContent = `${Math.ceil(left)}s${state === 'debate' ? ' to debate' : ''}`;
      }
    }, 200);

    const onKey = (e: KeyboardEvent) => {
      if (!el) return;
      if (/^[1-6]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); ready(); }
      else if (e.key === 'Escape') e.preventDefault();
    };
    window.addEventListener('keydown', onKey, true);

    listen('enc', m => { if (!el) open(m); });
    listen('phase', m => {
      if (!el) return;
      n = m.n; q = m.q; state = 'asking'; picks = {}; mine = null; peerLocked = false; readySent = false; peerReady = false; result = null;
      enemy = m.enemy_hp; enemyMax = m.enemy_max; hp = m.hp; deadline = performance.now() + m.seconds * 1000; span = m.seconds;
      if (m.phase2) chat.push(`<span class="gold">${esc(o.name)} reveals its true form. The questions grow cruel.</span>`);
      render();
      (el.querySelector('.qpanel') as HTMLElement).scrollTop = 0;
    });
    listen('peer_locked', m => { if (m.n === n) { peerLocked = true; render(); } });
    listen('debate', m => {
      if (m.n !== n) return;
      picks = { ...m.picks };
      if (state !== 'debate') { state = 'debate'; readySent = false; peerReady = false; span = m.seconds ?? 30; deadline = performance.now() + span * 1000; }
      if (m.changed === them) chat.push(`<span class="coop-blue">${esc(peerName)}</span> changed to <b>${LETTERS[picks[them]]}</b>`);
      render();
    });
    listen('peer_ready', m => { if (m.n === n && m.role === them) { peerReady = true; render(); } });
    listen('result', m => {
      if (m.n !== n || !q) return;
      result = m; picks = { ...m.picks }; state = 'result'; readySent = false; peerReady = false;
      total++; if (m.correct) correct++;
      const was = hp[me] ?? 0;
      enemy = m.enemy_hp; enemyMax = m.enemy_max; hp = m.hp;
      if (m.correct) arena?.attack(m.dealt, !!m.resonance);
      else arena?.hurt(Math.max(0, was - (hp[me] ?? 0)));
      if (o.host) {
        void game.answer(s, { questionId: q.id, correct: !!m.correct, embers: m.correct ? o.embersPerCorrect : 0 });
        if (!m.correct) recordWrong(s, q.id);
        s.hp = Math.max(0, hp.host ?? s.hp);
      } else s.hp = Math.max(0, hp.phantom ?? s.hp);
      render();
    });
    listen('quick', m => { chat.push(`${m.role === me ? 'You' : `<span class="coop-blue">${esc(peerName)}</span>`}: ${esc(coop.presets[m.preset] ?? '')}`); bars(); });
    listen('peer_gone', () => { peerAlive = false; chat.push(`<span class="muted">${esc(peerName)} fell and was sent home. You fight on alone; the enemy shrinks back to its solo size.</span>`); render(); });
    listen('peer_lost', m => { chat.push(`<span class="muted">${esc(peerName)} lost connection (${m.seconds}s to come back).</span>`); bars(); });
    listen('peer_back', () => { chat.push(`<span class="coop-blue">${esc(peerName)} is back.</span>`); bars(); });
    listen('error', m => { if (!el && m.code === 'encounter') done('refused'); });
    listen('enc_end', m => {
      hp = m.hp; done(m.outcome);
    });
    // the session can end under you (phantom fell or left, host left): leave the fight
    listen('ended', () => { if (!o.host || !el) done('ended'); });

    let finished = false;
    async function done(outcome: CoopBattleResult['outcome']) {
      if (finished) return;
      finished = true;
      offs.forEach(f => f());
      window.clearInterval(tick);
      window.removeEventListener('keydown', onKey, true);
      if (el && arena) {
        (el.querySelector('.qpanel') as HTMLElement).style.opacity = '0';
        if (outcome === 'win') await arena.defeat();
        else if (outcome === 'lose') await arena.fall();
        arena.destroy();
        closeLayer(el);
        document.body.classList.remove('battle-open');
      }
      resolve({ outcome, correct, total, hp: Math.max(0, hp[me] ?? s.hp) });
    }

    if (enc) open(enc);
  });
}
