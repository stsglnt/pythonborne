// Co-op inside the world scene: the flames around the campfire, the other player's blue ghost,
// summon requests, the tether, and switching the phantom into the host's world and back.
import Phaser from 'phaser';
import type { World } from '../world/World';
import { coop, type Msg, type FlameInfo } from './client';
import { composeHero, currentLook } from '../game/look';
import { LAYER_ORDER } from '../game/gear';
import { type SaveState, saveState, saving, maxHp } from '../game/state';
import { game } from '../game/service';
import { platform } from '../platform';
import { regionById } from '../content';
import { esc, toast, banner, dialog } from '../ui/overlay';
import { runCoopBattle, muted } from '../ui/coopBattle';
import type { SceneKind, SpriteArt } from '../ui/arena';

const TS = 16;
const TETHER_TILES = 30;
const TETHER_GRACE = 5000;
/** the host's world, as the phantom needs it to draw the same map */
const WORLD_KEYS = ['quests', 'bosses', 'broken', 'cutBushes', 'maps', 'npcs', 'chests', 'secrets', 'legacy', 'visited'] as const;

export function profileOf(s: SaveState) {
  const gear = LAYER_ORDER.filter(l => s.gear[l.id] && !s.hiddenGear?.[l.id]).map(l => l.id);
  return { handle: s.leaderboard?.handle || 'Wanderer', look: { ...currentLook(s), gear }, level: s.level };
}
export function worldOf(s: SaveState): Record<string, unknown> {
  return Object.fromEntries(WORLD_KEYS.map(k => [k, (s as any)[k]]));
}

/** a little flame of `__init__`: gold heart, blue tongues; two frames */
function makeFlameTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('coop-flame')) return;
  const c = document.createElement('canvas'); c.width = 32; c.height = 16;
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    const shape = f ? [[7, 3], [6, 4], [8, 4], [5, 6], [9, 5], [10, 7]] : [[8, 3], [7, 4], [9, 4], [10, 6], [5, 5], [4, 7]];
    for (let y = 5; y < 15; y++) for (let x = 4; x < 12; x++) {
      const dx = x - 7.5, dy = y - 11;
      if (dx * dx / 9 + dy * dy / 16 < 1) px(ox + x, y, '#3a7bd5');
    }
    for (const [x, y] of shape) px(ox + x, y, '#7fc4ff');
    for (let y = 9; y < 14; y++) for (let x = 6; x < 10; x++) if ((x - 7.5) ** 2 / 2.5 + (y - 11.5) ** 2 / 4 < 1) px(ox + x, y, '#ffd45a');
    px(ox + 7, 12, '#fff3c0'); px(ox + 8, 12, '#fff3c0');
    g.fillStyle = '#2b2733'; g.fillRect(ox + 5, 14, 6, 2); // the little brazier
  }
  const tex = scene.textures.addCanvas('coop-flame', c)!;
  tex.add('0', 0, 0, 0, 16, 16); tex.add('1', 0, 16, 0, 16, 16);
  if (!scene.anims.exists('coop-flame')) scene.anims.create({ key: 'coop-flame', frames: [{ key: 'coop-flame', frame: '0' }, { key: 'coop-flame', frame: '1' }], frameRate: 5, repeat: -1 });
}

export class CoopLayer {
  private offs: (() => void)[] = [];
  private flameSprites: Phaser.GameObjects.GameObject[] = [];
  private flameIts: unknown[] = [];
  private myFlame?: Phaser.GameObjects.Sprite;
  peer?: Phaser.GameObjects.Sprite;
  private peerLabel?: Phaser.GameObjects.Text;
  private peerGlow?: Phaser.GameObjects.Arc;
  private target = { x: 0, y: 0, f: 'down', m: false };
  private sendAcc = 0;
  private away = 0;
  private fog?: HTMLDivElement;
  private hud?: HTMLDivElement;
  private card?: HTMLDivElement;
  private inFight = false;

  constructor(private w: World) {
    makeFlameTexture(w);
    const on = (t: string, fn: (m: Msg) => void) => this.offs.push(coop.on(t, fn));
    on('flames', () => this.drawFlames());
    on('planted', () => this.drawMyFlame());
    on('extinguished', () => { this.drawMyFlame(); toast('Your flame of __init__ went out.'); });
    on('summon_req', m => this.request(m));
    on('summon_cancel', () => this.closeCard());
    on('summon_fail', m => toast(({ declined: 'They declined your summons.', timeout: 'No answer: the flame flickered and stayed where it was.', gone: 'That flame is no longer there.' } as Record<string, string>)[m.reason] ?? 'The summons failed.', 3500));
    on('error', m => { if (m.code !== 'encounter') toast(m.text, 3500); });
    on('session', m => this.sessionStarted(m));
    on('ended', m => this.ended(m));
    on('peer_pos', m => { this.target = { x: m.x, y: m.y, f: m.f, m: m.m }; if (this.peer && !this.peer.visible) { this.peer.setVisible(true).setPosition(m.x, m.y); } });
    on('quick', m => this.bubble(m.role === coop.session?.role ? this.w.player : this.peer, coop.presets[m.preset] ?? ''));
    on('chat', m => { if (!this.inFight && !(m.role !== coop.session?.role && muted.on)) this.bubble(m.role === coop.session?.role ? this.w.player : this.peer, m.text); });
    on('chat_state', () => this.renderHudChat());
    on('host_busy', m => this.setHud(m.on ? `Your host is busy: ${esc(m.what || 'a fight of their own')}` : undefined));
    on('peer_lost', m => toast(`${coop.session?.peer.handle ?? 'Your partner'} lost connection. Waiting ${m.seconds}s…`, 4000));
    on('peer_back', () => toast(`${coop.session?.peer.handle ?? 'Your partner'} is back.`));
    on('peer_gone', () => { this.removePeer(); toast(`${coop.session?.peer.handle ?? 'Your phantom'} fell and was sent home.`, 4000); });
    on('enc', m => { if (coop.session?.role === 'phantom') void this.phantomFight(m); });
    w.events.once('shutdown', () => this.destroy());
    this.drawMyFlame();
    this.drawFlames();
    if (coop.session) this.enterSession();
  }

  destroy() {
    this.offs.forEach(f => f()); this.offs = [];
    this.fog?.remove(); this.hud?.remove(); this.card?.remove();
    document.querySelectorAll('.coop-bubble').forEach(b => b.remove());
  }

  get area() { return this.w.region.id; }
  get ghost() { return this.w.ghost; }

  // ---------- campfire menu ----------
  /** called from the campfire: plant or put out the Pyre, raise or lower the Mirror */
  async menu(): Promise<void> {
    const s = this.w.s;
    if (!coop.available) {
      await dialog(`<div class="title">The flames won't catch</div><p style="line-height:1.6">Co-op needs the online game: sign in with Google at <b>pythonborne.pages.dev</b>.</p>`, [{ label: 'OK', value: 'ok', primary: true, key: 'Enter' }]);
      return;
    }
    const planted = coop.planted === this.area || !!(coop as any).lastPlant;
    const mirror = coop.mirror === this.area;
    const land = this.w.region.name;
    const pick = await dialog(`<div class="title">Pyre &amp; Mirror</div>
      <p style="line-height:1.6">${planted ? `Your <b class="gold">flame of __init__</b> burns here. Players at this campfire who raise their mirror can summon you into their world. A solo fight, or leaving ${esc(land)}, puts it out.` : 'Plant the <b class="gold">Pyre of __init__</b> to be summoned into other players\' worlds. You will help them through this land and earn embers for your own right answers.'}</p>
      <p style="line-height:1.6">${mirror ? 'Your <b class="coop-blue">Mirror of the REPL</b> is raised: flames planted here show around the campfire. Walk up to one to summon its owner.' : 'Raise the <b class="coop-blue">Mirror of the REPL</b> to see who has planted a flame here, and summon them to fight with you until this land\'s great enemy falls.'}</p>
      <p class="meta">Quick-chat presets always work. Free text only works when both of you allow it (you can mute or report from the fight screen). Fights mix Lock-in, split information, elimination charges and code quests; if the host falls, the phantom can revive them.</p>`,
      [
        { label: planted ? 'Put out the flame' : 'Plant the Pyre of __init__', value: 'pyre', primary: !planted && !mirror },
        { label: mirror ? 'Lower the mirror' : 'Raise the Mirror of the REPL', value: 'mirror', primary: !mirror && !planted },
        { label: coop.chatMine ? 'Free text with strangers: on' : 'Free text with strangers: off', value: 'chat' },
        { label: 'Back', value: 'back', key: 'Esc' },
      ]);
    if (pick === 'chat') {
      if (!(await coop.connect())) { toast('Could not reach the server.'); return; }
      coop.setChat(!coop.chatMine);
      toast(coop.chatMine ? 'Free text on: when your partner allows it too, you can type to each other.' : 'Free text off: quick-chat presets only.', 3500);
      return this.menu();
    }
    if (pick === 'pyre') {
      if (planted) coop.extinguish();
      else {
        if (mirror) coop.lowerMirror();
        const ok = await coop.plant(this.area, { ...profileOf(s), max_hp: maxHp(s) });
        if (!ok) toast('Could not reach the server.');
        else toast('The flame catches. You can be summoned while you stay idle in this land.', 4000);
      }
    } else if (pick === 'mirror') {
      if (mirror) coop.lowerMirror();
      else {
        if (planted) coop.extinguish();
        if (!(await coop.raiseMirror(this.area))) toast('Could not reach the server.');
        else toast('The mirror shows the flames planted here.', 3000);
      }
    }
    this.drawMyFlame();
    this.drawFlames();
  }

  // ---------- flames by the campfire ----------
  private drawMyFlame() {
    this.myFlame?.destroy(); this.myFlame = undefined;
    if (coop.planted !== this.area || this.ghost) return;
    const c = this.w.camp;
    this.myFlame = this.w.add.sprite((c.x - 1) * TS + 8, (c.y + 1) * TS + 6, 'coop-flame', '0').play('coop-flame').setDepth((c.y + 1) * TS + 6);
  }

  private drawFlames() {
    this.flameSprites.forEach(o => o.destroy()); this.flameSprites = [];
    const its = this.w.interactables;
    for (const it of this.flameIts) { const i = its.indexOf(it as any); if (i >= 0) its.splice(i, 1); }
    this.flameIts = [];
    if (coop.mirror !== this.area || this.ghost) return;
    const c = this.w.camp;
    coop.flames.slice(0, 8).forEach((f: FlameInfo, i: number) => {
      const a = (i / Math.max(1, Math.min(8, coop.flames.length))) * Math.PI * 2 - Math.PI / 2;
      const tx = c.x + Math.round(Math.cos(a) * 3), ty = c.y + Math.round(Math.sin(a) * 2.5) + 1;
      const x = tx * TS + 8, y = ty * TS + 8;
      const spr = this.w.add.sprite(x, y, 'coop-flame', '0').play('coop-flame').setDepth(y).setAlpha(0.9);
      const glow = this.w.add.circle(x, y - 2, 9, 0x4aa0ff, 0.18).setDepth(y - 1).setBlendMode(Phaser.BlendModes.ADD);
      this.w.tweens.add({ targets: glow, alpha: 0.05, scale: 1.3, duration: 1200, yoyo: true, repeat: -1 });
      const label = this.w.add.text(x, y - 14, f.handle, { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '7px', color: '#9fd0ff', resolution: 4 }).setOrigin(0.5, 1).setDepth(19000);
      this.flameSprites.push(spr, glow, label);
      const it = { kind: 'sign' as const, x: tx, y: ty, radius: 1.3, label: () => `Summon ${f.handle} (level ${f.level})`, act: () => this.summon(f) };
      its.push(it); this.flameIts.push(it);
    });
  }

  private summon(f: FlameInfo) {
    coop.summon(f.id, { ...profileOf(this.w.s), world: worldOf(this.w.s) });
    toast(`You reach into ${f.handle}'s flame… (up to 30 s)`, 4000);
  }

  // ---------- being summoned ----------
  private request(m: Msg) {
    this.closeCard();
    let left = m.seconds ?? 30;
    const card = document.createElement('div');
    card.className = 'coop-card';
    const land = regionById(m.area)?.name ?? m.area;
    card.innerHTML = `<div class="title">You are being summoned</div>
      <p><b class="gold">${esc(m.handle)}</b> (level ${m.level}) calls you into their world, to fight through <b>${esc(land)}</b>.</p>
      <p class="meta">Your own world is saved and waits for you. You earn embers for your own right answers.</p>
      <div class="row"><button class="btn primary yes">Answer the call</button><button class="btn no">Decline</button><span class="meta left"></span></div>`;
    document.body.appendChild(card);
    this.card = card;
    const tick = window.setInterval(() => { left--; (card.querySelector('.left') as HTMLElement).textContent = `${Math.max(0, left)}s`; if (left <= 0) this.closeCard(); }, 1000);
    const answer = (yes: boolean) => { window.clearInterval(tick); coop.reply(m.from, yes); this.closeCard(); };
    (card.querySelector('.yes') as HTMLButtonElement).onclick = () => {
      if (this.w.busy) { toast('Finish what you are doing first.'); return; }
      answer(true);
    };
    (card.querySelector('.no') as HTMLButtonElement).onclick = () => answer(false);
    card.dataset.tick = String(tick);
  }
  private closeCard() { if (this.card) { window.clearInterval(+(this.card.dataset.tick ?? 0)); this.card.remove(); this.card = undefined; } }

  // ---------- sessions ----------
  private sessionStarted(m: Msg) {
    this.closeCard();
    if (m.role === 'phantom' && !this.ghost) {
      // step out of your own world: save it, then load the host's land as a ghost
      const home = this.w.s;
      saveState(home, true);
      this.w.registry.set('homeState', home);
      const guest: SaveState = JSON.parse(JSON.stringify(home));
      for (const k of WORLD_KEYS) if (m.world?.[k] !== undefined) (guest as any)[k] = m.world[k];
      guest.region = m.area; guest.hp = m.phantom_hp; guest.drop = null; guest.phantoms = {};
      this.w.registry.set('state', guest);
      this.w.scene.restart({ region: m.area, spawn: 'camp', observer: true, ghost: true });
      return;
    }
    if (m.role === 'host') void banner('PHANTOM SUMMONED', 'felled', `${m.peer.handle} has come to help`, 2200);
    this.enterSession();
  }

  private enterSession() {
    const ses = coop.session!;
    this.makePeer(ses.peer.look as any);
    this.drawFlames(); this.drawMyFlame();
    this.hud?.remove();
    const hud = document.createElement('div'); hud.className = 'coop-hud';
    hud.innerHTML = `<span>${ses.role === 'host' ? 'Phantom' : 'Host'}: <b class="coop-blue">${esc(ses.peer.handle)}</b></span><span class="what meta"></span>
      <select class="say"><option value="">Say…</option>${coop.presets.map((p, i) => `<option value="${i}">${esc(p)}</option>`).join('')}</select>
      <span class="hudchat"></span>
      <button class="btn tiny leave">${ses.role === 'host' ? 'Dismiss' : 'Go home'}</button>`;
    document.body.appendChild(hud);
    this.hud = hud;
    const say = hud.querySelector('.say') as HTMLSelectElement;
    say.onchange = () => { if (say.value) coop.send({ t: 'quick', preset: +say.value }); say.value = ''; say.blur(); };
    (hud.querySelector('.leave') as HTMLButtonElement).onclick = () => coop.leave();
    this.renderHudChat();
    if (ses.role === 'phantom') {
      this.fog = document.createElement('div'); this.fog.className = 'coop-fog'; this.fog.innerHTML = '<div class="warn">You are drifting from your host\'s world</div>';
      document.body.appendChild(this.fog);
      this.areaTitle();
    }
  }

  private areaTitle() {
    const ses = coop.session!;
    this.w.areaTitle(`${ses.peer.handle}'s world`, 'You are a phantom here. Your host leads; every fight they start pulls you in.');
  }

  private renderHudChat() {
    const box = this.hud?.querySelector('.hudchat') as HTMLElement | null;
    if (!box) return;
    if (coop.chatOn) {
      box.innerHTML = '<input class="hudin" maxlength="300" placeholder="Type, Enter to send" style="width:180px;background:#0f0d14;border:1px solid #8fc8ff55;color:#e6f2ff;padding:2px 6px;font:12px Inter,system-ui,sans-serif">';
      const input = box.querySelector('input') as HTMLInputElement;
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { const t = input.value.trim(); if (t) coop.send({ t: 'chat', text: t }); input.value = ''; input.blur(); }
        if (e.key === 'Escape') input.blur();
      });
    } else box.innerHTML = coop.chatMine ? '<span class="meta">free text: waiting for partner</span>' : '<button class="btn tiny allow">Allow free text</button>';
    box.querySelector<HTMLButtonElement>('.allow')?.addEventListener('click', () => coop.setChat(true));
  }

  private setHud(text?: string) {
    const el = this.hud?.querySelector('.what') as HTMLElement | null;
    if (el) el.innerHTML = text ?? '';
  }

  private makePeer(look: Record<string, unknown> & { gear?: string[] }) {
    this.removePeer();
    const w = this.w;
    const c = document.createElement('canvas'); c.width = 256; c.height = 16;
    const layers = LAYER_ORDER.filter(l => look.gear?.includes(l.id) && w.canvases['gear-' + l.id])
      .map(l => ({ canvas: w.canvases['gear-' + l.id], behindSide: l.behindSide }));
    try { composeHero(c, { ...currentLook(w.s), ...(look as any) }, layers); } catch { composeHero(c, currentLook(w.s), []); }
    if (w.textures.exists('peer-hero')) { ['down', 'up', 'right', 'left'].forEach(d => w.anims.remove('peer-walk-' + d)); w.textures.remove('peer-hero'); }
    const tex = w.textures.addCanvas('peer-hero', c)!;
    for (let i = 0; i < 16; i++) tex.add(String(i), 0, i * 16, 0, 16, 16);
    for (const [dir, a, b] of [['down', 0, 1], ['up', 2, 3], ['right', 4, 5], ['left', 6, 7]] as const)
      w.anims.create({ key: 'peer-walk-' + dir, frames: [a, b, a + 8, b + 8].map(f => ({ key: 'peer-hero', frame: String(f) })), frameRate: 8, repeat: -1 });
    const cx = w.camp.x * TS + 8, cy = (w.camp.y - 1) * TS + 8;
    this.target = { x: cx, y: cy, f: 'down', m: false };
    // a white phantom: pale blue, see-through, with a soft glow underneath
    this.peer = w.add.sprite(cx, cy, 'peer-hero', '0').setTint(0xb8dcff, 0xb8dcff, 0x7fb8ff, 0x7fb8ff).setAlpha(0.8).setVisible(false);
    this.peer.setBlendMode(Phaser.BlendModes.SCREEN);
    this.peerGlow = w.add.circle(cx, cy + 2, 9, 0x5aa8ff, 0.22).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    w.tweens.add({ targets: this.peerGlow, alpha: 0.08, scale: 1.25, duration: 1100, yoyo: true, repeat: -1 });
    this.peerLabel = w.add.text(cx, cy - 10, coop.session?.peer.handle ?? '', { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '7px', color: '#9fd0ff', resolution: 4 }).setOrigin(0.5, 1).setDepth(19000).setVisible(false);
  }

  private removePeer() { this.peerGlow?.destroy(); this.peerGlow = undefined; this.peer?.destroy(); this.peer = undefined; this.peerLabel?.destroy(); this.peerLabel = undefined; }

  private async ended(m: Msg) {
    const text: Record<string, string> = {
      victory: 'The great enemy has fallen. Well fought together.', host_died: 'The host has fallen.', phantom_died: 'The phantom fell and went home.',
      host_left: 'The host dismissed the phantom.', phantom_left: 'The phantom went home.', disconnected: 'The connection was lost.',
    };
    const wasPhantom = this.ghost;
    this.removePeer(); this.hud?.remove(); this.hud = undefined; this.fog?.remove(); this.fog = undefined;
    coop.endedSession();
    if (m.reason === 'victory') this.w.s.stats.pair = true;
    if (wasPhantom) {
      await new Promise(r => window.setTimeout(r, this.inFight ? 2500 : 300));
      const home: SaveState | undefined = this.w.registry.get('homeState');
      if (!home) return;
      if (m.reason === 'victory') home.stats.pair = true;
      this.w.registry.set('homeState', null);
      this.w.registry.set('state', home);
      saving.off = false;
      this.w.scene.restart({ region: home.region ?? 'python-core', coopReturn: { reason: m.reason, embers: m.embers, summary: m.summary } });
      return;
    }
    await banner(m.reason === 'victory' ? 'PAIR PROGRAMMING' : 'PHANTOM DEPARTED', 'felled', text[m.reason] ?? 'The session has ended.', 2600);
    saveState(this.w.s, true);
    if (m.summary) await this.summary(m.summary, 'host', text[m.reason] ?? '');
  }

  /** the end-of-session screen, for both players */
  async summary(sm: any, role: 'host' | 'phantom', why: string) {
    const right = sm.right ?? {};
    await dialog(`<div class="title">${sm.won && why.includes('great enemy') ? 'Pair Programming' : 'Session over'}</div>
      <div class="subtitle">${esc(sm.host)} (host) &amp; ${esc(sm.phantom)} (phantom) · ${sm.minutes} min</div>
      <p style="line-height:1.6">${esc(why)}</p>
      <div class="list">
        <div class="item"><span>Fights</span><b>${sm.won} won of ${sm.fights}</b></div>
        <div class="item"><span>Questions</span><b>${sm.answered}</b></div>
        <div class="item"><span>Right answers: ${esc(sm.host)}</span><b>${right.host ?? 0}</b></div>
        <div class="item"><span>Right answers: ${esc(sm.phantom)}</span><b>${right.phantom ?? 0}</b></div>
        ${sm.revives ? `<div class="item"><span>Revives</span><b>${sm.revives}</b></div>` : ''}
        <div class="item"><span>Embers earned by the phantom</span><b class="gold">${sm.embers}</b></div>
      </div>
      <p class="meta">${role === 'host' ? 'All progress in this land stays in your world.' : 'Your embers are added to your own save. Quests and bosses stay in your host\'s world.'}</p>`,
      [{ label: 'Continue', value: 'ok', primary: true, key: 'Enter' }]);
  }

  /** back home after being a phantom: collect what you earned (the server hands each reward out once) */
  async returned(r: { reason: string; embers: number; summary?: any }) {
    const text: Record<string, string> = { victory: 'You helped fell the great enemy.', host_died: 'Your host fell.', phantom_died: 'You fell in their world.', host_left: 'Your host dismissed you.', phantom_left: 'You went home.', disconnected: 'The connection was lost.' };
    const got = (await platform().claimCoop?.()) ?? 0;
    if (got > 0) await game.claim(this.w.s, { reason: 'coop-reward', ref: 'session', embers: got });
    saveState(this.w.s, true);
    this.w.updateHud();
    await banner('RETURNED HOME', 'felled', `${text[r.reason] ?? ''}${got ? ` · +${got} embers` : ''}`, 3000);
    if (r.summary) await this.summary(r.summary, 'phantom', text[r.reason] ?? '');
  }

  // ---------- the phantom is pulled into the host's fight ----------
  /** the host's game sends the enemy's picture; draw it onto a canvas for the arena */
  private foeFromMsg(m: Msg): SpriteArt | null {
    const a = m.art;
    if (!a?.data || !/^data:image\/png;base64,/.test(a.data)) return null;
    const c = document.createElement('canvas'); c.width = a.w || 16; c.height = a.h || 16;
    const img = new Image();
    img.onload = () => { const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0); };
    img.src = a.data;
    return { img: c, sx: 0, sy: 0, w: c.width, h: c.height };
  }

  private async phantomFight(m: Msg) {
    const w = this.w, region = w.region;
    const q = region.quests.find(x => x.id === m.ref), b = region.bosses.find(x => x.id === m.ref);
    w.busy = true; this.inFight = true;
    try {
      await runCoopBattle({
        name: m.name, subtitle: m.subtitle || b?.title || q?.topic || '', boss: !!m.boss,
        scene: (m.scene as SceneKind) || (b ? ((region.scene as SceneKind) ?? 'colosseum') : q ? w.sceneFor(q.x, q.y) : 'mist'),
        foeArt: this.foeFromMsg(m) ?? (b ? w.art('boss-' + b.sprite, 48) : w.art('enemy-' + (q?.sprite ?? 'slime'))),
        heroArt: w.heroArt(), state: w.s, host: false, embersPerCorrect: 0,
      }, m);
    } finally { w.busy = false; this.inFight = false; }
  }

  // ---------- every frame ----------
  update(dt: number) {
    const ses = coop.session;
    if (!ses) return;
    const p = this.w.player;
    // send my position ~10 times a second
    this.sendAcc += dt;
    if (this.sendAcc >= 100) {
      this.sendAcc = 0;
      const body = p.body as Phaser.Physics.Arcade.Body;
      coop.send({ t: 'pos', x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, f: this.w.facing, m: !!(body.velocity.x || body.velocity.y) });
    }
    // the other player glides toward their last reported position
    if (this.peer) {
      const t = this.target, k = Math.min(1, dt / 90);
      this.peer.x += (t.x - this.peer.x) * k; this.peer.y += (t.y - this.peer.y) * k;
      this.peer.setDepth(this.peer.y);
      if (t.m) this.peer.anims.play('peer-walk-' + t.f, true);
      else { this.peer.anims.stop(); this.peer.setFrame(({ down: '0', up: '2', right: '4', left: '6' } as Record<string, string>)[t.f] ?? '0'); }
      this.peerLabel?.setPosition(this.peer.x, this.peer.y - 9).setVisible(this.peer.visible);
      this.peerGlow?.setPosition(this.peer.x, this.peer.y + 3).setDepth(this.peer.y - 1).setVisible(this.peer.visible);
    }
    // the tether: a phantom that strays too far fades back to its host
    if (ses.role === 'phantom' && this.peer?.visible && !this.inFight) {
      const d = Math.hypot(p.x - this.target.x, p.y - this.target.y) / TS;
      if (d > TETHER_TILES) {
        this.away += dt;
        this.fog?.classList.add('on');
        if (this.away > TETHER_GRACE) {
          this.away = 0;
          p.setPosition(this.target.x + 12, this.target.y + 4);
          this.w.cameras.main.flash(400, 140, 190, 255);
        }
      } else { this.away = 0; this.fog?.classList.remove('on'); }
    }
  }

  private bubble(target: Phaser.GameObjects.Sprite | undefined, text: string) {
    if (!target || !text) return;
    const el = document.createElement('div'); el.className = 'coop-bubble'; el.textContent = text;
    document.body.appendChild(el);
    const cam = this.w.cameras.main;
    const place = () => {
      const x = (target.x - cam.worldView.x) * cam.zoom, y = (target.y - 12 - cam.worldView.y) * cam.zoom;
      el.style.left = x + 'px'; el.style.top = y + 'px';
    };
    place();
    const iv = window.setInterval(place, 50);
    window.setTimeout(() => { window.clearInterval(iv); el.remove(); }, 2600);
  }
}
