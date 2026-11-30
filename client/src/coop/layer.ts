// Co-op inside the world scene: the flames around the campfire, the other player's blue ghost,
// summon requests, the tether, and switching the phantom into the host's world and back.
import Phaser from 'phaser';
import type { World } from '../world/World';
import { coop, type Msg, type FlameInfo } from './client';
import { composeHero, currentLook, heroCanvas } from '../game/look';
import { HF, HERO_ORIGIN_Y } from '../art/hero';
import { LAYER_ORDER } from '../game/gear';
import { type SaveState, saveState, saving, maxHp } from '../game/state';
import { game } from '../game/service';
import { platform } from '../platform';
import { landName, loadPath, pathOfRegion } from '../content';
import { itemName } from '../content/keyitems';
import { isBlocked } from '../world/map';
import { esc, toast, banner, dialog, layer, closeLayer } from '../ui/overlay';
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
export function worldOf(s: SaveState, at?: { x: number; y: number }): Record<string, unknown> {
  return { ...Object.fromEntries(WORLD_KEYS.map(k => [k, (s as any)[k]])), ...(at ? { at: { x: Math.round(at.x), y: Math.round(at.y) } } : {}) };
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

interface Spot { area: string; x: number; y: number }
/** where you planted your flame and raised your mirror (kept across lands and scene restarts) */
const spots: { flame?: Spot; mirror?: Spot } = {};

/** a standing hand mirror: gold frame, blue glass, a little stand */
function makeMirrorTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('coop-mirror')) return;
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) {
    const d = ((x - 7.5) / 4.6) ** 2 + ((y - 5.5) / 5.6) ** 2;
    if (d < 1) px(x, y, d > 0.62 ? '#d8a940' : d > 0.5 ? '#8a6420' : y < 5 && x < 8 ? '#bfe4ff' : '#4f8fd8');
  }
  px(5, 2, '#ffffff'); px(6, 2, '#ffffff'); px(5, 3, '#ffffff');
  g.fillStyle = '#8a6420'; g.fillRect(7, 11, 2, 3);
  g.fillStyle = '#d8a940'; g.fillRect(5, 14, 6, 1);
  g.fillStyle = '#2b2733'; g.fillRect(4, 15, 8, 1);
  scene.textures.addCanvas('coop-mirror', c);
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
    makeMirrorTexture(w);
    const on = (t: string, fn: (m: Msg) => void) => this.offs.push(coop.on(t, fn));
    on('flames', () => this.drawFlames());
    on('planted', () => this.drawMyFlame());
    on('extinguished', () => {
      const f = this.myFlame;
      if (f) { this.w.tweens.add({ targets: f, alpha: 0, scale: 0.2, duration: 500, onComplete: () => this.drawMyFlame() }); this.w.floatText(f.x, f.y - 14, 'flame out', '#9a93a8'); }
      else this.drawMyFlame();
      toast(`Your ${itemName('pyre')} went out.`);
    });
    on('summon_req', m => this.request(m));
    on('summon_cancel', () => this.closeCard());
    on('summon_fail', m => toast(({ declined: 'They declined your summons.', timeout: 'No answer came.', gone: 'They are no longer available.', no_pyre: 'They don\'t carry the summoning item yet, so they can\'t be called.', unreached: 'They haven\'t reached this land in their own world yet.' } as Record<string, string>)[m.reason] ?? 'The summons failed.', 3500));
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
    // the server sends the fight again when you reconnect mid-fight: don't open a second battle screen
    on('enc', m => { if (coop.session?.role === 'phantom' && !this.inFight) void this.phantomFight(m); });
    w.events.once('shutdown', () => this.destroy());
    on('online', () => this.refreshButton());
    on('online_changed', () => this.refreshButton());
    on('session', () => this.refreshButton());
    on('ended', () => this.refreshButton());
    this.drawMyFlame();
    this.drawFlames();
    if (coop.session) this.enterSession();
    // stay online across lands: tell the others where you are now
    if (!this.ghost && coop.available) {
      if (coop.online && coop.status === 'off') void coop.setOnline(true, this.presenceInfo());
      else coop.updatePresence(this.presenceInfo());
    }
    w.time.delayedCall(0, () => this.refreshButton());
  }

  destroy() {
    this.offs.forEach(f => f()); this.offs = [];
    this.fog?.remove(); this.hud?.remove(); this.card?.remove();
    document.querySelectorAll('.coop-bubble').forEach(b => b.remove());
  }

  get area() { return this.w.region.id; }
  get ghost() { return this.w.ghost; }

  // ---------- the co-op panel (menu, ☰ Co-op button, campfire) ----------
  /** one line for the menu button */
  line(): string {
    if (coop.session) return `with ${coop.session.peer.handle}`;
    const bits = [coop.online ? `online · ${coop.onlineList.length} other${coop.onlineList.length === 1 ? '' : 's'}` : 'offline'];
    if (coop.planted || (coop as any).lastPlant) bits.push('flame lit');
    if (coop.mirror) bits.push('mirror raised');
    return bits.join(' · ');
  }

  presenceInfo() {
    const s = this.w.s;
    return { ...profileOf(s), area: this.area, max_hp: maxHp(s), pyre: !!s.keyItems?.pyre };
  }

  /** the bottom-right Co-op button shows whether you're online */
  refreshButton() {
    const b = document.querySelector('#zoomctl .coop-quick') as HTMLElement | null;
    if (!b) return;
    b.innerHTML = `<span style="color:${coop.session ? '#8fc8ff' : coop.online ? '#6cbf55' : '#7a7386'}">●</span> Co-op${coop.online ? ` <small>${coop.onlineList.length}</small>` : ''}`;
  }

  async menu(): Promise<void> {
    const s = this.w.s;
    const w = this.w;
    return new Promise<void>(resolve => {
      const el = layer(`<div class="panel" style="width:min(720px,94vw)"><div class="cp"></div></div>`);
      const body = el.querySelector('.cp') as HTMLElement;
      const offs: (() => void)[] = [];
      let closed = false;
      const close = () => { if (closed) return; closed = true; offs.forEach(f => f()); window.removeEventListener('keydown', onKey, true); closeLayer(el); this.refreshButton(); resolve(); };
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
      window.addEventListener('keydown', onKey, true);
      for (const t of ['online', 'flames', 'planted', 'extinguished', 'session', 'ended', 'socket', 'online_changed', 'summon_fail', 'chat_state']) offs.push(coop.on(t, () => render()));
      const land = w.region.name;
      const STATUS: Record<string, string> = { idle: 'exploring', flame: 'flame lit', mirror: 'looking for help', summoning: 'summoning…', session: 'in co-op' };
      const render = () => {
        const planted = coop.planted === this.area || !!(coop as any).lastPlant;
        const mirror = coop.mirror === this.area;
        const ses = coop.session;
        const hasPyre = !!s.keyItems?.pyre, hasMirror = !!s.keyItems?.mirror;
        const can = coop.available;
        const row = (inner: string) => `<div class="item" style="gap:10px">${inner}</div>`;
        let html = `<div class="title">Co-op</div><div class="subtitle">${esc(land)}${ses ? ` · with <b class="coop-blue">${esc(ses.peer.handle)}</b> (${ses.role === 'host' ? 'your phantom' : 'your host'})` : ''}</div>`;
        if (!can) html += `<p style="line-height:1.6">Co-op needs the online game: sign in with Google at <b>pythonborne.pages.dev</b>.</p>`;
        else {
          // status
          html += `<div class="sect"><h4>Status</h4><div class="list">${row(`<span>${coop.online ? '<b style="color:#6cbf55">● Online</b> · other online players can see you and call you' : '<b class="muted">● Offline</b> · nobody sees you; you see nobody'}</span><button class="btn tiny" data-a="online">${coop.online ? 'Go offline' : 'Go online'}</button>`)}
            ${row(`<span>Free text with your partner <small class="muted">(both must allow; quick-chat always works)</small></span><button class="btn tiny" data-a="chat">${coop.chatMine ? 'On' : 'Off'}</button>`)}</div></div>`;
          if (ses) {
            html += `<div class="sect"><h4>Session</h4><div class="list">${row(`<span>${ses.role === 'host' ? `${esc(ses.peer.handle)} fights at your side until ${esc(land)}'s great enemy falls.` : `You are a phantom in ${esc(ses.peer.handle)}'s world.`}</span><button class="btn tiny" data-a="leave">${ses.role === 'host' ? 'Dismiss' : 'Go home'}</button>`)}</div></div>`;
          } else {
            // items
            html += `<div class="sect"><h4>Your items</h4><div class="list">`;
            html += row(hasPyre ? `<span><b class="gold">${esc(itemName('pyre'))}</b> · ${planted ? `your flame burns at ${esc(land)}'s campfire. Anyone with a mirror here can summon you. A solo fight or leaving the land puts it out.` : 'plant a flame in this land to be summonable here.'}</span><button class="btn tiny" data-a="pyre">${planted ? 'Put out' : 'Plant here'}</button>`
              : `<span class="muted">${esc(itemName('pyre'))} · the wizard at the first camp carries it.</span>`);
            html += row(hasMirror ? `<span><b class="coop-blue">${esc(itemName('mirror'))}</b> · ${mirror ? 'raised: flames planted in this land are listed below (and glow by the campfire).' : 'raise it to see who has planted a flame in this land.'}</span><button class="btn tiny" data-a="mirror">${mirror ? 'Lower' : 'Raise'}</button>`
              : `<span class="muted">${esc(itemName('mirror'))} · the same wizard carries it too.</span>`);
            html += `</div></div>`;
            if (mirror) {
              html += `<div class="sect"><h4>Flames in ${esc(land)}</h4><div class="list">${coop.flames.length ? coop.flames.map(f => row(`<span><b>${esc(f.handle)}</b> <small>level ${f.level}</small></span><button class="btn tiny primary" data-sum="${esc(f.id)}">Summon</button>`)).join('') : row('<span class="muted">No flames here yet. Players who plant one here while you look will show up.</span>')}</div></div>`;
            }
          }
          // who's online
          if (coop.online) {
            const list = coop.onlineList;
            html += `<div class="sect"><h4>Online now (${list.length})</h4><div class="list" style="max-height:240px;overflow:auto">${list.length ? list.map(p => {
              const here = p.area === this.area;
              const callable = !ses && hasMirror && p.pyre && p.status !== 'session' && p.status !== 'summoning';
              const where = landName(p.area) ?? p.area;
              return row(`<span><b>${esc(p.handle)}</b> <small>level ${p.level}</small> · ${esc(where)}${here ? ' <small class="coop-blue">(here)</small>' : ''} · <span class="muted">${esc(STATUS[p.status] ?? p.status)}${p.status === 'flame' && p.flame ? ` in ${esc(landName(p.flame) ?? p.flame)}` : ''}</span></span>
                ${callable ? `<button class="btn tiny" data-call="${esc(p.id)}" title="Call them into your world in ${esc(land)} (they must have reached it)">Call here</button>` : ''}`);
            }).join('') : row('<span class="muted">Nobody else is online right now.</span>')}</div>
            ${!hasMirror ? `<p class="meta">Calling someone into your world needs the ${esc(itemName('mirror'))}; being called needs the ${esc(itemName('pyre'))}.</p>` : ''}</div>`;
          }
        }
        html += `<div class="row" style="margin-top:12px"><button class="btn primary" data-a="close"><span class="kbd">Esc</span>Close</button></div>`;
        body.innerHTML = html;
        body.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a!));
        body.querySelectorAll<HTMLButtonElement>('[data-sum]').forEach(b => b.onclick = () => { const f = coop.flames.find(x => x.id === b.dataset.sum); if (f) this.summon(f); b.disabled = true; });
        body.querySelectorAll<HTMLButtonElement>('[data-call]').forEach(b => b.onclick = () => {
          const p = coop.onlineList.find(x => x.id === b.dataset.call); if (!p) return;
          coop.call(p.id, { world: worldOf(s, w.player) });
          toast(`You call ${p.handle} into your world… (up to 30 s)`, 4000);
          b.disabled = true;
        });
      };
      const act = async (a: string) => {
        if (a === 'close') return close();
        if (a === 'online') {
          const ok = await coop.setOnline(!coop.online, this.presenceInfo());
          if (!ok) toast('Could not reach the server.');
        } else if (a === 'chat') {
          if (!(await coop.connect())) { toast('Could not reach the server.'); return; }
          coop.setChat(!coop.chatMine);
        } else if (a === 'leave') coop.leave();
        else if (a === 'pyre') {
          if (coop.planted === this.area || (coop as any).lastPlant) coop.extinguish();
          else {
            if (coop.mirror) coop.lowerMirror();
            if (!(await coop.plant(this.area, { ...profileOf(s), max_hp: maxHp(s) }))) toast('Could not reach the server.');
            else { close(); spots.flame = this.spotHere(); window.setTimeout(() => this.drawMyFlame('flame'), 150); toast('The flame catches. You can be summoned while you stay idle in this land.', 3500); return; }
          }
        } else if (a === 'mirror') {
          if (coop.mirror) coop.lowerMirror();
          else {
            if (coop.planted || (coop as any).lastPlant) coop.extinguish();
            if (!(await coop.raiseMirror(this.area))) toast('Could not reach the server.');
            else { close(); spots.mirror = this.spotHere(); window.setTimeout(() => { this.drawMyFlame('mirror'); this.drawFlames(); }, 150); toast('The mirror stands. Flames planted in this land will gather around it.', 3500); return; }
          }
        }
        if (closed) return;
        render(); this.drawMyFlame(); this.drawFlames(); this.refreshButton();
      };
      render();
    });
  }

  // ---------- flames by the campfire ----------
  /** a free tile next to the player, in front of them if possible */
  private spotHere(): Spot {
    const w = this.w;
    const px = Math.floor(w.player.x / TS), py = Math.floor((w.player.y + 4) / TS);
    const d = ({ down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] } as Record<string, number[]>)[w.facing] ?? [0, 1];
    for (const [dx, dy] of [d, [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) {
      const x = px + dx, y = py + dy;
      if (!isBlocked(w.grid, x, y)) return { area: this.area, x, y };
    }
    return { area: this.area, x: px, y: py };
  }

  /** a little ceremony so you see that something happened */
  private plantFx(x: number, y: number, color: number, text: string) {
    const w = this.w;
    for (let i = 0; i < 18; i++) {
      const p = w.add.circle(x, y, 1.2 + Math.random(), i % 3 ? color : 0xffd45a, 0.95).setDepth(y + 2).setBlendMode(Phaser.BlendModes.ADD);
      const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 14;
      w.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y - 6 - Math.random() * 18 + Math.sin(a) * 4, alpha: 0, scale: 0.3, duration: 700 + Math.random() * 500, ease: 'Cubic.out', onComplete: () => p.destroy() });
    }
    const ring = w.add.circle(x, y + 2, 4, color, 0).setStrokeStyle(1.5, color, 0.9).setDepth(y - 1);
    w.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 650, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    w.cameras.main.shake(120, 0.002);
    w.floatText(x, y - 16, text, '#9fd0ff');
  }

  private ownSprites: Phaser.GameObjects.GameObject[] = [];
  private ownIts: unknown[] = [];
  /** your own planted flame and raised mirror, standing where you put them */
  private drawMyFlame(fresh?: 'flame' | 'mirror') {
    const w = this.w;
    this.ownSprites.forEach(o => o.destroy()); this.ownSprites = [];
    for (const it of this.ownIts) { const i = w.interactables.indexOf(it as any); if (i >= 0) w.interactables.splice(i, 1); }
    this.ownIts = [];
    this.myFlame = undefined;
    if (this.ghost) return;
    const put = (sp: Spot, key: string, glowColor: number, label: () => string, act: () => void, which: 'flame' | 'mirror') => {
      const x = sp.x * TS + 8, y = sp.y * TS + 8;
      const glow = w.add.circle(x, y - 2, 10, glowColor, 0.2).setDepth(y - 1).setBlendMode(Phaser.BlendModes.ADD);
      w.tweens.add({ targets: glow, alpha: 0.06, scale: 1.35, duration: 1300, yoyo: true, repeat: -1 });
      const spr = key === 'coop-flame' ? w.add.sprite(x, y, key, '0').play('coop-flame') : w.add.sprite(x, y, key);
      spr.setDepth(y);
      this.ownSprites.push(glow, spr);
      if (fresh === which) {
        spr.setScale(0.1); w.tweens.add({ targets: spr, scale: 1, duration: 450, ease: 'Back.out' });
        this.plantFx(x, y, glowColor, which === 'flame' ? `${itemName('pyre')} lit` : `${itemName('mirror')} raised`);
      }
      const it = { kind: 'sign' as const, x: sp.x, y: sp.y, radius: 1.2, label, act };
      w.interactables.push(it); this.ownIts.push(it);
      if (which === 'flame') this.myFlame = spr;
    };
    if (spots.flame?.area === this.area && (coop.planted === this.area || (coop as any).lastPlant))
      put(spots.flame, 'coop-flame', 0x4aa0ff, () => `Your ${itemName('pyre')} (put it out)`, () => { coop.extinguish(); this.drawMyFlame(); }, 'flame');
    if (spots.mirror?.area === this.area && coop.mirror === this.area)
      put(spots.mirror, 'coop-mirror', 0x8fc8ff, () => `Your ${itemName('mirror')} · ${coop.flames.length} flame${coop.flames.length === 1 ? '' : 's'} (lower it)`, () => { coop.lowerMirror(); this.drawMyFlame(); this.drawFlames(); }, 'mirror');
  }

  /** other players' flames, in a ring around your mirror */
  private drawFlames() {
    this.flameSprites.forEach(o => o.destroy()); this.flameSprites = [];
    const its = this.w.interactables;
    for (const it of this.flameIts) { const i = its.indexOf(it as any); if (i >= 0) its.splice(i, 1); }
    this.flameIts = [];
    if (coop.mirror !== this.area || this.ghost) return;
    const c = spots.mirror?.area === this.area ? spots.mirror : { x: this.w.camp.x, y: this.w.camp.y + 1 };
    const taken = new Set<string>([`${c.x},${c.y}`]);
    const n = Math.min(8, coop.flames.length);
    coop.flames.slice(0, 8).forEach((f: FlameInfo, i: number) => {
      const a = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
      let tx = c.x + Math.round(Math.cos(a) * 2.5), ty = c.y + Math.round(Math.sin(a) * 2);
      for (let r = 0; r < 12 && (isBlocked(this.w.grid, tx, ty) || taken.has(`${tx},${ty}`)); r++) { tx += r % 2 ? 1 : -r; ty += r % 3 ? 0 : 1; }
      taken.add(`${tx},${ty}`);
      const x = tx * TS + 8, y = ty * TS + 8;
      const spr = this.w.add.sprite(x, y, 'coop-flame', '0').play('coop-flame').setDepth(y).setAlpha(0.9).setScale(0.1);
      this.w.tweens.add({ targets: spr, scale: 1, duration: 400, delay: i * 90, ease: 'Back.out' });
      const glow = this.w.add.circle(x, y - 2, 9, 0x4aa0ff, 0.18).setDepth(y - 1).setBlendMode(Phaser.BlendModes.ADD);
      this.w.tweens.add({ targets: glow, alpha: 0.05, scale: 1.3, duration: 1200, yoyo: true, repeat: -1 });
      const label = this.w.add.text(x, y - 14, f.handle, { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '7px', color: '#9fd0ff', resolution: 4 }).setOrigin(0.5, 1).setDepth(19000);
      this.flameSprites.push(spr, glow, label);
      const it = { kind: 'sign' as const, x: tx, y: ty, radius: 1.3, label: () => `Summon ${f.handle} (level ${f.level})`, act: () => this.summon(f) };
      its.push(it); this.flameIts.push(it);
    });
  }

  private summon(f: FlameInfo) {
    coop.summon(f.id, { ...profileOf(this.w.s), world: worldOf(this.w.s, this.w.player) });
    toast(`You reach into ${f.handle}'s flame… (up to 30 s)`, 4000);
  }

  // ---------- being summoned ----------
  private request(m: Msg) {
    this.closeCard();
    let left = m.seconds ?? 30;
    const card = document.createElement('div');
    card.className = 'coop-card';
    const land = landName(m.area) ?? m.area;
    card.innerHTML = `<div class="title">You are being summoned</div>
      <p><b class="gold">${esc(m.handle)}</b> (level ${m.level}) ${m.via === 'call' ? 'calls you from the online list' : 'reaches into your flame'}: come into their world and fight through <b>${esc(land)}</b>.</p>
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
      const at = m.world?.at as { x: number; y: number } | undefined;
      if (at) guest.pos = { x: Math.round(at.x / TS - 0.5) + 1, y: Math.round(at.y / TS - 0.5) };
      this.w.registry.set('state', guest);
      // you arrive next to your host (or at the campfire if the host didn't say where they stand),
      // once the host's path is loaded (usually it already is: every path preloads in the background)
      void loadPath(pathOfRegion(m.area)).then(() => this.w.scene.restart({ region: m.area, ...(at ? {} : { spawn: 'camp' }), observer: true, ghost: true }));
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
    const peerName = esc(coop.session?.peer.handle ?? 'your partner');
    if (coop.chatMine) {
      box.innerHTML = `<input class="hudin" maxlength="300" ${coop.chatOn ? 'placeholder="Type, Enter to send"' : `disabled placeholder="Waiting for ${peerName} to allow free text"`} style="width:220px;background:#0f0d14;border:1px solid #8fc8ff55;color:#e6f2ff;padding:2px 6px;font:12px Inter,system-ui,sans-serif">`;
      const input = box.querySelector('input') as HTMLInputElement;
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { const t = input.value.trim(); if (t) coop.send({ t: 'chat', text: t }); input.value = ''; input.blur(); }
        if (e.key === 'Escape') input.blur();
      });
    } else box.innerHTML = `${coop.chatPeer ? `<span class="meta">${peerName} wants to type freely</span> ` : ''}<button class="btn tiny allow">Allow free text</button>`;
    box.querySelector<HTMLButtonElement>('.allow')?.addEventListener('click', () => coop.setChat(true));
  }

  private setHud(text?: string) {
    const el = this.hud?.querySelector('.what') as HTMLElement | null;
    if (el) el.innerHTML = text ?? '';
  }

  private makePeer(look: Record<string, unknown> & { gear?: string[] }) {
    this.removePeer();
    const w = this.w;
    const c = heroCanvas();
    const layers = LAYER_ORDER.filter(l => look.gear?.includes(l.id) && w.canvases['gear-' + l.id])
      .map(l => ({ canvas: w.canvases['gear-' + l.id], behindSide: l.behindSide, offhand: l.offhand }));
    try { composeHero(c, { ...currentLook(w.s), ...(look as any) }, layers, { gear: look.gear ?? [] }); } catch { composeHero(c, currentLook(w.s), []); }
    if (w.textures.exists('peer-hero')) { ['down', 'up', 'right', 'left'].forEach(d => w.anims.remove('peer-walk-' + d)); w.textures.remove('peer-hero'); }
    const tex = w.textures.addCanvas('peer-hero', c)!;
    for (let i = 0; i < 16; i++) tex.add(String(i), 0, i * HF, 0, HF, HF);
    for (const [dir, a, b] of [['down', 0, 1], ['up', 2, 3], ['right', 4, 5], ['left', 6, 7]] as const)
      w.anims.create({ key: 'peer-walk-' + dir, frames: [a, b, a + 8, b + 8].map(f => ({ key: 'peer-hero', frame: String(f) })), frameRate: 8, repeat: -1 });
    const at = coop.session?.role === 'phantom' ? (coop.session.world?.at as { x: number; y: number } | undefined) : undefined;
    const cx = at?.x ?? w.camp.x * TS + 8, cy = at?.y ?? (w.camp.y - 1) * TS + 8;
    this.target = { x: cx, y: cy, f: 'down', m: false };
    // a white phantom: pale blue, see-through, with a soft glow underneath
    this.peer = w.add.sprite(cx, cy, 'peer-hero', '0').setOrigin(0.5, HERO_ORIGIN_Y).setTint(0xb8dcff, 0xb8dcff, 0x7fb8ff, 0x7fb8ff).setAlpha(0.8).setVisible(false);
    this.peer.setBlendMode(Phaser.BlendModes.SCREEN);
    this.peerGlow = w.add.circle(cx, cy + 2, 9, 0x5aa8ff, 0.22).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    w.tweens.add({ targets: this.peerGlow, alpha: 0.08, scale: 1.25, duration: 1100, yoyo: true, repeat: -1 });
    this.peerLabel = w.add.text(cx, cy - 18, coop.session?.peer.handle ?? '', { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '7px', color: '#9fd0ff', resolution: 4 }).setOrigin(0.5, 1).setDepth(19000).setVisible(false);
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
      this.peerLabel?.setPosition(this.peer.x, this.peer.y - 17).setVisible(this.peer.visible);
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
