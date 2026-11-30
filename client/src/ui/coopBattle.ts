// A shared fight (docs/implementation-specs/001-coop-phantom-summoning.md section 6). The server runs it; this screen shows what the server sends
// to *you* and passes on what you do. Correct answers arrive only with the result.
// Mechanics: lock (Lock-in & debate), split (one sees the question, the other the options), elim (shadow question
// and elimination charges), code (host writes and runs code, phantom watches), revive (phantom saves the host).
import { coop, type Msg } from '../coop/client';
import { game } from '../game/service';
import { codeEditor, isTyping } from './code';
import { type SaveState, recordWrong, phantomCorrect } from '../game/state';
import { questionById } from '../content';
import type { WriteQuestion } from '../content/types';
import { grade } from './grader';
import { layer, closeLayer, esc, richText, highlight } from './overlay';
import { Arena, type SceneKind, type SpriteArt } from './arena';
import { cosy } from '../content';
import { HELP, HELP_OTHER, TOOL_FOR, keepCosy, type HelpSpec } from '../content/forest/helping';
import { TaskStage, type Face } from './taskstage';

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
  /** a review phantom: right answers move it toward rest, as in solo */
  review?: boolean;
  /** Hearthwood: helping together (the guest works it out from the encounter's id) */
  help?: { spec: HelpSpec; who: string; face?: Face };
}
export interface CoopBattleResult { outcome: 'win' | 'lose' | 'fled' | 'exhausted' | 'refused' | 'ended'; correct: number; total: number; hp: number }

const L = ['A', 'B', 'C', 'D', 'E', 'F'];

/** muting lasts for this browser session */
export const muted = { on: false };

export function runCoopBattle(o: CoopBattleOpts, enc?: Msg): Promise<CoopBattleResult> {
  return new Promise(resolve => {
    const s = o.state;
    const me = o.host ? 'host' : 'phantom', them = o.host ? 'phantom' : 'host';
    const peerName = coop.session?.peer.handle ?? (o.host ? 'Phantom' : 'Host');
    let el: HTMLElement | null = null, arena: Arena | null = null;
    let enemy = 0, enemyMax = 1, hp: Record<string, number> = {}, n = 0, charges = 0;
    let ph: Msg | null = null; // the current phase as the server sent it to me
    let shadow: Msg | null = null, shadowPicked: number | null = null, shadowWait = false;
    let state: 'wait' | 'asking' | 'debate' | 'result' = 'wait';
    let picks: Record<string, number> = {}, mine: number | null = null, peerLocked = false, readySent = false, peerReady = false;
    let struck = new Set<number>();
    let result: Msg | null = null;
    let deadline = 0, span = 60, total = 0, correct = 0, peerAlive = true;
    let mirror = { text: '', output: '' }, running = false, editorTimer = 0;
    let banner = '';
    let stopCosy: (() => void) | null = null;
    const chat: string[] = [];
    const offs: (() => void)[] = [];
    const listen = (t: string, fn: (m: Msg) => void) => offs.push(coop.on(t, fn));
    const peer = `<span class="coop-blue">${esc(peerName)}</span>`;

    function open(m: Msg) {
      enemy = m.enemy_hp; enemyMax = m.enemy_max; hp = m.hp; charges = m.charges ?? 0;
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
          <div class="meta mechline"></div>
          <div class="row" style="justify-content:space-between;gap:8px">
            <div class="meta lockline"></div>
            <div class="meta status"></div>
          </div>
          <div class="qtimer"><i></i><span></span></div>
          <div class="qbox"></div>
          <div class="coop-chat">
            <div class="chatlog meta"></div>
            <div class="presets">${coop.presets.map((p, i) => `<button class="btn tiny" data-preset="${i}">${esc(p)}</button>`).join('')}</div>
            <div class="freetext"></div>
            <div class="row" style="margin-top:6px;gap:6px">
              ${o.host ? `<button class="btn tiny flee">${o.boss ? 'Abandon <small>(counts as death)</small>' : 'Retreat'}</button>` : '<button class="btn tiny leaveBtn">Go home <small>(leave the session)</small></button>'}
              <button class="btn tiny muteBtn"></button>
              <button class="btn tiny reportBtn">Report</button>
            </div>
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
      if (cosy()) {
        // Hearthwood: the same shared engine, shown as helping together
        const spec = o.help?.spec ?? HELP[String(enc?.ref ?? m.ref ?? '')] ?? HELP_OTHER.note;
        arena.help = { stage: new TaskStage(spec), tool: TOOL_FOR[spec.kind], face: o.help?.face, overall: 0 };
        stopCosy = keepCosy(el);
      }
      document.body.classList.add('battle-open');
      el.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b => b.onclick = () => coop.send({ t: 'quick', preset: +b.dataset.preset! }));
      const fl = el.querySelector<HTMLButtonElement>('.flee');
      if (fl) fl.onclick = () => coop.send({ t: 'flee', n });
      const lv = el.querySelector<HTMLButtonElement>('.leaveBtn');
      if (lv) lv.onclick = () => coop.leave();
      (el.querySelector('.muteBtn') as HTMLButtonElement).onclick = () => { muted.on = !muted.on; renderChat(); };
      (el.querySelector('.reportBtn') as HTMLButtonElement).onclick = () => {
        const why = window.prompt(`Report ${peerName}? Say briefly what happened (the last chat lines are attached).`);
        if (why !== null) coop.send({ t: 'report', reason: why });
      };
      renderFreeText();
      render();
    }

    const $ = (sel: string) => el!.querySelector(sel) as HTMLElement;

    function renderFreeText() {
      if (!el) return;
      const box = $('.freetext');
      if (!coop.chatMine) {
        box.innerHTML = `<div class="meta" style="margin-top:6px">${coop.chatPeer ? `${peer} wants to type freely. ` : 'Free text is off. '}<button class="btn tiny allowChat">Allow free text</button></div>`;
        box.querySelector<HTMLButtonElement>('.allowChat')?.addEventListener('click', () => coop.setChat(true));
        return;
      }
      box.innerHTML = `<form class="row chatform" style="margin-top:6px;gap:6px"><input class="chatin" maxlength="300" ${coop.chatOn ? 'placeholder="Type to your partner, Enter to send"' : `disabled placeholder="Waiting for ${esc(peerName)} to allow free text"`} style="flex:1;min-width:0;background:#0f0d14;border:1px solid var(--line);color:#f0e6d0;padding:4px 8px;font:13px Inter,system-ui,sans-serif"></form>`;
      const form = box.querySelector('form') as HTMLFormElement;
      const input = form.querySelector('input') as HTMLInputElement;
      input.addEventListener('keydown', e => e.stopPropagation());
      form.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (t) coop.send({ t: 'chat', text: t }); input.value = ''; };
    }

    function renderChat() {
      if (!el) return;
      $('.chatlog').innerHTML = chat.slice(-4).map(c => `<div>${c}</div>`).join('');
      $('.muteBtn').textContent = muted.on ? `Unmute ${peerName}` : `Mute ${peerName}`;
    }

    function bars() {
      if (!el) return;
      const myHp = hp[me] ?? 0, myMax = hp[me + '_max'] || 1;
      el.querySelectorAll<HTMLElement>('.bar.hp i').forEach(i => (i.style.width = Math.max(0, myHp / myMax) * 100 + '%'));
      $('.hpText').textContent = `${Math.max(0, myHp)} / ${myMax} HP`;
      $('.peerText').innerHTML = peerAlive ? `${peer}: ${Math.max(0, hp[them] ?? 0)} / ${hp[them + '_max'] ?? '?'} HP` : `<span class="muted">${esc(peerName)} has left</span>`;
      el.querySelectorAll<HTMLElement>('.bar.boss i').forEach(i => (i.style.width = Math.max(0, enemy / enemyMax) * 100 + '%'));
      $('.foeText').textContent = `${enemy} / ${enemyMax}`;
      $('.status').innerHTML = `${correct}/${total} right · charges <b class="coop-blue">${'◆'.repeat(charges)}${'◇'.repeat(Math.max(0, 3 - charges))}</b>`;
      renderChat();
    }

    const mech = () => (shadow || shadowWait ? 'elim' : ph?.mech ?? 'lock');
    const answerer = () => ph?.answerer ?? 'host';
    const solo = () => !peerAlive;
    /** may I click an option right now? */
    function canPick(): boolean {
      if (!ph?.q?.options || state === 'result' || state === 'wait') return false;
      if (ph.view === 'question' || ph.view === 'watch') return false;
      if (state === 'debate') return !readySent;
      if (mech() === 'lock' && !solo()) return mine === null;
      return answerer() === me && mine === null;
    }

    function mechline(): string {
      const m = mech();
      if (banner) return banner;
      if (shadow) return `<b class="coop-blue">Elimination</b> · a shadow question for you alone. Get it right to earn a charge that strikes a wrong option from ${peer}'s question. Their clock waits.`;
      if (shadowWait) return `<b class="coop-blue">Elimination</b> · ${peer} is answering a shadow question. Your clock waits; a right answer gives them a charge to strike one of your wrong options.`;
      if (!ph) return '';
      if (ph.revive) return `<b class="verdict-bad">Revive ${ph.revive[0]}/${ph.revive[1]}</b> · ${o.host ? `you have fallen. ${peer} must answer ${ph.revive[1]} in a row to bring you back.` : `your host has fallen. Answer ${ph.revive[1]} in a row to bring them back. One miss and they die.`}`;
      if (m === 'split') return ph.view === 'question'
        ? `<b class="coop-blue">Split information</b> · you see the question, ${peer} sees the options. Describe it to them; they answer.`
        : `<b class="coop-blue">Split information</b> · you hold the options, ${peer} holds the question. Ask them to describe it, then answer.`;
      if (m === 'elim') return o.host ? `<b class="coop-blue">Elimination</b> · your question.${charges ? ` ${peer} can strike a wrong option (${charges} charge${charges > 1 ? 's' : ''}).` : ''}`
        : `<b class="coop-blue">Elimination</b> · ${peer} answers this one.${charges ? ' Spend a charge to strike a wrong option.' : ''}`;
      if (m === 'code') return `<b class="coop-blue">Code quest</b> · ${o.host ? `you write and run it; ${peer} watches your editor live.` : `${peer} writes and runs it. You see their editor; help them in chat.`}`;
      return solo() ? '' : `<b class="coop-blue">Lock-in</b> · answer privately; disagree and you get 30 s to argue it out.`;
    }

    function lockline(): string {
      if (shadow) return shadowPicked === null ? 'Pick an answer.' : 'Locked in.';
      if (shadowWait) return '';
      if (state === 'asking' && ph) {
        const m = mech();
        if (m === 'lock' && !solo()) {
          const mineTxt = mine === null ? 'Pick your answer. It stays hidden until you both lock in.' : `You locked in <b>${L[mine]}</b>.`;
          return mineTxt + (peerLocked ? ` ${peer} has locked in.` : ` <span class="muted">${esc(peerName)} is thinking…</span>`);
        }
        if (m === 'code') return o.host ? '' : `<span class="muted">${esc(peerName)} is coding…</span>`;
        return answerer() === me ? (mine === null ? 'Your answer counts.' : `You answered <b>${L[mine]}</b>.`) : `<span class="muted">${esc(peerName)} answers this one.</span>`;
      }
      if (state === 'debate') return `<span class="gold">You disagree.</span> Talk it over: either of you can change. When time runs out (or you're both ready), <b>the host's pick counts</b>.`;
      if (state === 'result') return readySent ? (peerReady || solo() ? '' : `<span class="muted">Waiting for ${esc(peerName)}…</span>`) : 'Read the answer, then go on.';
      return 'Waiting…';
    }

    function optionsHtml(options: string[], marks: { answer?: number; final?: number }, enabled: boolean): string {
      return `<div class="opts">${options.map((opt, i) => {
        const cls = ['btn', 'opt'];
        const tags: string[] = [];
        if (marks.answer !== undefined) { if (i === marks.answer) cls.push('correct'); else if (i === marks.final) cls.push('wrong'); }
        if (struck.has(i)) cls.push('removed');
        const myPick = state === 'debate' || state === 'result' ? picks[me] : mine;
        if (myPick === i) { cls.push('picked'); tags.push('you'); }
        if ((state === 'debate' || state === 'result') && picks[them] === i) tags.push(esc(peerName));
        return `<button class="${cls.join(' ')}" data-i="${i}" ${enabled && !struck.has(i) ? '' : 'disabled'}><span class="kbd">${i + 1}</span><span>${richText(opt)}</span>${tags.length ? `<span class="coop-tags">${tags.map(t => `<i>${t}</i>`).join('')}</span>` : ''}</button>`;
      }).join('')}</div>`;
    }

    function render() {
      if (arena?.help) { const k = Math.max(0, Math.min(1, 1 - enemy / Math.max(1, enemyMax))); arena.help.overall = k; arena.help.stage.set(k); }
      if (!el) return;
      $('.mechline').innerHTML = mechline();
      $('.lockline').innerHTML = lockline();
      const box = $('.qbox');
      let html = '';
      if (shadow) {
        html = `<div style="margin-top:14px;font-size:16px;line-height:1.5">${richText(shadow.q.q)}</div>${shadow.q.code ? `<pre class="code">${highlight(shadow.q.code)}</pre>` : ''}
          <div class="opts">${shadow.q.options.map((opt: string, i: number) => `<button class="btn opt ${shadowPicked === i ? 'picked' : ''}" data-s="${i}" ${shadowPicked === null ? '' : 'disabled'}><span class="kbd">${i + 1}</span><span>${richText(opt)}</span></button>`).join('')}</div>`;
      } else if (shadowWait) {
        html = `<div class="explain" style="margin-top:14px">⏳ ${peer} is answering a shadow question…</div>`;
      } else if (ph && ph.mech === 'code') {
        html = codeHtml();
      } else if (ph) {
        const q = ph.q ?? {};
        const done = state === 'result' && result;
        const text = done ? result!.q : q.q;
        const code = done ? result!.code : q.code;
        const options: string[] | undefined = done ? result!.options : q.options;
        if (text) html += `<div style="margin-top:14px;font-size:16px;line-height:1.5">${richText(text)}</div>`;
        else html += `<div class="explain" style="margin-top:14px">🔒 ${peer} holds the question. Ask them to describe it.</div>`;
        if (code) html += `<pre class="code">${highlight(code)}</pre>`;
        if (options) html += optionsHtml(options, done ? { answer: result!.answer, final: result!.final } : {}, canPick());
        else html += `<div class="explain">🔒 ${peer} holds the ${q.n_options ?? 4} options and answers. Describe the question so they can pick.</div>`;
        if (ph.view === 'watch' && mech() === 'elim' && !o.host && state === 'asking')
          html += `<div class="row" style="margin-top:10px"><button class="btn charge" ${charges > 0 ? '' : 'disabled'}><span class="kbd">X</span>Strike a wrong option (${charges} charge${charges === 1 ? '' : 's'})</button></div>`;
      }
      if (state === 'debate') html += `<div class="row" style="margin-top:10px"><button class="btn primary readyBtn" ${readySent ? 'disabled' : ''}><span class="kbd">Enter</span>${readySent ? 'Ready ✓' : 'Ready'}</button>${peerReady ? `<span class="meta coop-blue">${esc(peerName)} is ready</span>` : ''}</div>`;
      if (state === 'result' && result) html += resultHtml();
      box.innerHTML = html;
      box.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => pick(+b.dataset.i!));
      box.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => pickShadow(+b.dataset.s!));
      box.querySelector<HTMLButtonElement>('.readyBtn')?.addEventListener('click', ready);
      box.querySelector<HTMLButtonElement>('.nextBtn')?.addEventListener('click', ready);
      box.querySelector<HTMLButtonElement>('.charge')?.addEventListener('click', useCharge);
      wireCode(box);
      bars();
    }

    function resultHtml(): string {
      const r = result!;
      const own = r.own?.[me];
      let verdict: string;
      if (r.mech === 'revive') verdict = r.correct ? `<span class="verdict-ok">Right.</span> ${r.revive_left > 0 ? `${r.revive_left} more to go.` : 'The host rises!'}` : `<span class="verdict-bad">Wrong.</span> The revive fails.`;
      else if (r.correct) verdict = `<span class="verdict-ok">${r.resonance ? 'Resonance!' : 'Hit!'}</span> −${r.dealt}${r.resonance ? ' <span class="gold">(you agreed: ×1.5)</span>' : ''}`;
      else verdict = `<span class="verdict-bad">Wrong.</span> The enemy strikes ${solo() ? 'you' : 'you both'}.`;
      const reward = !o.host && own ? ` <span class="gold">+${o.boss ? 20 : 10} embers for your own right answer</span>` : '';
      const out = r.mech === 'code' ? `<pre class="code" style="max-height:140px;overflow:auto">${esc(r.output ?? '')}</pre>${solutionHtml()}` : `<div style="margin-top:6px">${richText(r.explain ?? '')}</div>`;
      return `<div class="explain">${verdict}${reward}${out}</div>
        <div class="row" style="margin-top:10px"><button class="btn primary nextBtn" ${readySent ? 'disabled' : ''}><span class="kbd">Enter</span>${readySent ? 'Waiting…' : 'Next'}</button></div>`;
    }

    // ----- code quests -----
    function writeQ(): WriteQuestion | null {
      const w = ph?.write; if (!w) return null;
      const q = questionById(w.id);
      return q && q.type === 'write' ? (q as WriteQuestion) : null;
    }
    function solutionHtml(): string {
      const q = writeQ();
      return q ? `<div class="meta" style="margin-top:8px">One way to write it:</div><pre class="code">${highlight(q.solution)}</pre><div style="margin-top:6px">${richText(q.explain)}</div>` : '';
    }
    function codeHtml(): string {
      const w = ph!.write;
      let html = `<div style="margin-top:14px;font-size:16px;line-height:1.5">${richText(w.q)}</div>`;
      if (state === 'result') return html;
      if (o.host) {
        const draft = (el?.querySelector('textarea.write') as HTMLTextAreaElement | null)?.value ?? mirror.text;
        html += `<textarea class="write code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="8" ${running ? 'readonly' : ''}>${esc(draft || w.starter || '')}</textarea>
          <div class="row" style="margin-top:10px"><button class="btn primary runCode" ${running ? 'disabled' : ''}><span class="kbd">Ctrl+Enter</span>${running ? 'Running…' : 'Run & strike'}</button><span class="meta">${running && (w.mode ?? 'py') === 'py' ? 'The first run loads Python, give it a few seconds.' : ''}</span></div>`;
      } else {
        html += `<div class="meta" style="margin-top:6px">${esc(peerName)}'s editor (read-only, live):</div><pre class="code mirror" style="min-height:120px">${esc(mirror.text || w.starter || '')}</pre>${mirror.output ? `<pre class="code">${esc(mirror.output)}</pre>` : ''}`;
      }
      return html;
    }
    function wireCode(box: HTMLElement) {
      const ta = box.querySelector<HTMLTextAreaElement>('textarea.write');
      if (!ta) return;
      const push = () => { window.clearTimeout(editorTimer); editorTimer = window.setTimeout(() => { mirror.text = ta.value; coop.send({ t: 'editor', n, text: ta.value }); }, 200); };
      ta.addEventListener('input', push);
      ta.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void runCode(); }
        else if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart; ta.setRangeText('    ', a, ta.selectionEnd, 'end'); push(); }
      });
      box.querySelector<HTMLButtonElement>('.runCode')?.addEventListener('click', () => void runCode());
      const mode = ph?.write?.mode ?? 'py';
      if (mode !== 'text') codeEditor(ta, { lang: mode, onSubmit: () => void runCode(), minHeight: 180 });
    }
    async function runCode() {
      const ta = el?.querySelector<HTMLTextAreaElement>('textarea.write');
      const q = writeQ();
      if (!ta || !q || running || state !== 'asking') return;
      const code = ta.value;
      if (!code.trim()) return;
      mirror.text = code; running = true; render();
      coop.send({ t: 'editor', n, text: code, output: 'Running…' });
      const at = n;
      const g = await grade(q, code);
      running = false;
      if (at !== n) return;
      const output = g.unavailable ? 'The Python runtime could not load, so this one counts as passed.' : g.detail || (g.ok ? 'All checks pass.' : 'Not quite.');
      coop.send({ t: 'editor', n, text: code, output });
      coop.send({ t: 'code_result', n, ok: g.ok || !!g.unavailable, output });
    }

    // ----- actions -----
    function pick(i: number) {
      if (!canPick()) return;
      if (state === 'debate') { if (picks[me] !== i) { picks[me] = i; coop.send({ t: 'answer', n, option: i }); render(); } return; }
      mine = i; coop.send({ t: 'answer', n, option: i }); render();
    }
    function pickShadow(i: number) {
      if (!shadow || shadowPicked !== null) return;
      shadowPicked = i; coop.send({ t: 'answer', n: shadow.n, option: i }); render();
    }
    function useCharge() { if (charges > 0 && !o.host) coop.send({ t: 'use_charge', n }); }
    function ready() {
      if ((state === 'debate' || state === 'result') && !readySent) { readySent = true; coop.send({ t: 'ready', n }); render(); }
    }

    const tick = window.setInterval(() => {
      if (!el) return;
      const t = el.querySelector('.qtimer') as HTMLElement;
      const left = Math.max(0, (deadline - performance.now()) / 1000);
      const show = state === 'asking' || state === 'debate' || !!shadow || shadowWait;
      t.style.visibility = show ? 'visible' : 'hidden';
      if (show) {
        (t.querySelector('i') as HTMLElement).style.width = Math.min(100, (left / (span || 1)) * 100) + '%';
        (t.querySelector('span') as HTMLElement).textContent = `${Math.ceil(left)}s${state === 'debate' ? ' to debate' : shadowWait ? ' (shadow)' : ''}`;
      }
    }, 200);

    const onKey = (e: KeyboardEvent) => {
      if (!el) return;
      if (isTyping(e)) return;
      if (/^[1-6]$/.test(e.key)) { e.preventDefault(); if (shadow) pickShadow(+e.key - 1); else pick(+e.key - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); ready(); }
      else if (e.key.toLowerCase() === 'x') { e.preventDefault(); useCharge(); }
      else if (e.key === 'Escape') e.preventDefault();
    };
    window.addEventListener('keydown', onKey, true);

    const line = (html: string) => { chat.push(html); renderChat(); };
    const startClock = (seconds: number) => { span = seconds; deadline = performance.now() + seconds * 1000; };
    const fresh = () => { picks = {}; mine = null; peerLocked = false; readySent = false; peerReady = false; result = null; struck = new Set(); banner = ''; };

    listen('enc', m => { if (!el) open(m); });
    listen('shadow_wait', m => { if (!el) return; n = m.n; fresh(); shadowWait = true; shadow = null; ph = null; state = 'wait'; startClock(m.seconds); render(); });
    listen('shadow', m => { if (!el) return; n = m.n; fresh(); shadow = m; shadowPicked = null; ph = null; state = 'wait'; startClock(m.seconds); render(); });
    listen('shadow_result', m => { charges = m.charges; line(m.correct ? '<span class="verdict-ok">Shadow answered right:</span> +1 charge.' : `<span class="verdict-bad">Shadow missed.</span> It was ${L[m.answer]}.`); });
    listen('shadow_done', m => { charges = m.charges; line(m.correct ? `${peer} earned a charge.` : `${peer} missed the shadow question.`); });
    listen('phase', m => {
      if (!el) return;
      ph = m; n = m.n; shadow = null; shadowWait = false; fresh();
      state = 'asking';
      enemy = m.enemy_hp; enemyMax = m.enemy_max; hp = m.hp; charges = m.charges ?? charges;
      mirror = { text: m.write?.starter ?? '', output: '' }; running = false;
      startClock(m.seconds);
      if (m.phase2) line(`<span class="gold">${esc(o.name)} reveals its true form. From now on every question is split.</span>`);
      render();
      (el.querySelector('.qpanel') as HTMLElement).scrollTop = 0;
    });
    listen('peer_locked', m => { if (m.n === n) { peerLocked = true; render(); } });
    listen('debate', m => {
      if (m.n !== n) return;
      picks = { ...m.picks };
      if (state !== 'debate') { state = 'debate'; readySent = false; peerReady = false; startClock(m.seconds ?? 30); }
      if (m.changed === them) line(`${peer} changed to <b>${L[picks[them]]}</b>`);
      render();
    });
    listen('peer_ready', m => { if (m.n === n && m.role === them) { peerReady = true; render(); } });
    listen('struck', m => { if (m.n !== n) return; struck.add(m.option); charges = m.charges; line(`<span class="coop-blue">A charge strikes out ${L[m.option]}.</span>`); render(); });
    listen('editor', m => { if (m.n !== n || o.host) return; mirror = { text: m.text, output: m.output }; render(); });
    listen('result', m => {
      if (m.n !== n) return;
      result = m; picks = { ...m.picks }; state = 'result'; readySent = false; peerReady = false; charges = m.charges ?? charges;
      total++; if (m.correct) correct++;
      const was = hp[me] ?? 0;
      enemy = m.enemy_hp; enemyMax = m.enemy_max; hp = m.hp;
      if (m.mech !== 'revive') {
        if (m.correct) arena?.attack(m.dealt, !!m.resonance);
        else arena?.hurt(Math.max(0, was - (hp[me] ?? 0)));
      }
      if (o.host && m.mech !== 'revive') {
        const qid = ph?.q?.id ?? ph?.write?.id;
        if (qid) {
          void game.answer(s, { questionId: qid, correct: !!m.correct, embers: m.correct ? o.embersPerCorrect : 0 });
          if (!m.correct) recordWrong(s, qid);
          else if (o.review) phantomCorrect(s, qid);
        }
      }
      s.hp = Math.max(0, (o.host ? hp.host : hp.phantom) ?? s.hp);
      render();
    });
    listen('revive', () => { banner = o.host ? `<b class="verdict-bad">You have fallen.</b> ${peer} can still bring you back…` : '<b class="verdict-bad">Your host has fallen!</b> Answer 3 in a row to bring them back.'; line(banner); render(); });
    listen('revived', m => { hp = m.hp; banner = ''; line('<span class="verdict-ok">The host rises again!</span>'); arena?.heal(); render(); });
    listen('revive_failed', () => line('<span class="verdict-bad">The revive failed.</span>'));
    listen('quick', m => { if (m.role !== me && muted.on) return; line(`${m.role === me ? 'You' : peer}: ${esc(coop.presets[m.preset] ?? '')}`); });
    listen('chat', m => { if (m.role !== me && muted.on) return; line(`${m.role === me ? 'You' : peer}: ${esc(m.text)}`); });
    listen('chat_state', () => renderFreeText());
    listen('reported', () => line('<span class="muted">Report sent. Thank you.</span>'));
    listen('peer_gone', () => { peerAlive = false; line(`<span class="muted">${esc(peerName)} fell and was sent home. You fight on alone; the enemy shrinks back to its solo size.</span>`); render(); });
    listen('peer_lost', m => line(`<span class="muted">${esc(peerName)} lost connection (${m.seconds}s to come back).</span>`));
    listen('peer_back', () => line(`${peer} is back.`));
    listen('error', m => { if (!el && m.code === 'encounter') done('refused'); else if (m.code === 'chat') line(`<span class="muted">${esc(m.text)}</span>`); });
    listen('enc_end', m => { hp = m.hp; done(m.outcome); });
    // the session can end under you (phantom fell or left, host left, connection lost): the server has stopped
    // the fight, so leave it (the host too: no enc_end will come)
    listen('ended', () => done('ended'));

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
        stopCosy?.();
        closeLayer(el);
        document.body.classList.remove('battle-open');
      }
      resolve({ outcome, correct, total, hp: Math.max(0, hp[me] ?? s.hp) });
    }

    if (enc) open(enc);
  });
}
