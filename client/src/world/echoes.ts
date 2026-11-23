// Echoes on the map: now and then a faint figure walks past. It is a few seconds of another player's walk
// through this same land, recorded earlier and replayed here. Not live, not touchable, no name.
// It also records your own walks (signed in only) so other players can meet your echo.
import Phaser from 'phaser';
import type { World } from './World';
import { platform, type EchoRec } from '../platform';
import { composeHero, currentLook, DEFAULT_LOOK, heroCanvas, HEAD, CHEST, LEGS, SKIN, HAIR, HAIR_COLOR, type Cosmetic, type Look } from '../game/look';
import { HF, HERO_ORIGIN_Y } from '../art/hero';
import { LAYER_ORDER } from '../game/gear';
import { isOpen } from '../ui/overlay';
import { MAP_W, MAP_H, isBlocked } from './map';
import type { CityEcho } from '../city/platformer';
import { RUN_EVERY, WALK_EVERY, WALK_MAX, finishWalk, idleTail, nearIndex, sampleAt, synthWalk, type Pt } from '../game/echo';

const TS = 16;
const MAX_ON_SCREEN = 2;
const FIRST_AFTER: [number, number] = [20_000, 40_000];   // ms after arriving in a land
const BETWEEN: [number, number] = [90_000, 150_000];      // ms between two echoes
const UPLOAD_GAP = 120_000;                               // at most one upload every 2 minutes
const ALPHA = 0.55;
const VANISH_PX = 26;                                     // walk up to one and it fades away
const IDLE_CUT = 15;                                      // samples standing still (3 s) end a recording
const LONGEST = 30_000;                                   // ms an echo stays at most

/** survives scene restarts (travelling between lands) */
let lastUpload = 0;
const fetched = new Map<string, EchoRec[]>();

interface Ghost { rec: EchoRec; t: number; spr: Phaser.GameObjects.Sprite; tex: string; fade: number; leaving: boolean; life: number }

const rnd = ([a, b]: [number, number]) => a + Math.random() * (b - a);

export class EchoLayer {
  private ghosts: Ghost[] = [];
  private pool: EchoRec[] = [];
  private used = new Set<EchoRec>();
  private nextAt: number;
  private rec: Pt[] = [];
  private sinceSample = 0;
  private area: string;

  constructor(private w: World) {
    this.area = w.region.id;
    this.nextAt = w.time.now + rnd(FIRST_AFTER);
    w.events.once('shutdown', () => { this.flush(); this.ghosts.forEach(g => g.spr.destroy()); this.ghosts = []; });
    if (w.observer) return;
    const p = platform();
    const have = fetched.get(this.area);
    if (have) this.pool = have;
    else if (p.echoes) void p.echoes(this.area, 'walk').then(list => {
      const ok = list.filter(r => Array.isArray(r.points) && r.points.length >= 10);
      fetched.set(this.area, ok);
      this.pool = ok;
    });
  }

  /** hidden ways, decoys and the hidden grove: echoes never walk there, and your walks there are never recorded */
  private hiddenAt(px: number, py: number): boolean {
    const tx = px / TS - 0.5, ty = (py + 4) / TS - 0.5;
    const m = this.w.wmap;
    if (m.lift && Math.hypot(tx - m.lift.x, ty - m.lift.y) < 3) return true;
    if (m.decoys.some(d => Math.hypot(tx - d.x, ty - d.y) < 2)) return true;
    const g = m.grove;
    if (g && tx >= g.x - 1 && tx <= g.x + g.w && ty >= g.y - 1 && ty <= g.y + g.h) return true;
    return false;
  }

  update(dt: number) {
    const w = this.w;
    const paused = w.busy || isOpen();
    this.record(dt, paused);
    for (const g of [...this.ghosts]) this.step(g, paused ? 0 : dt);
    if (!paused && !w.observer && this.ghosts.length < MAX_ON_SCREEN && w.time.now >= this.nextAt) this.spawn();
  }

  // ---------- recording your own walk ----------
  private canRecord(): boolean {
    const w = this.w, p = platform();
    return p.kind === 'api' && !!p.addEcho && !w.observer && !w.ghost && !w.flying;
  }

  private record(dt: number, paused: boolean) {
    const w = this.w;
    if (!this.canRecord()) return;
    if (paused || this.hiddenAt(w.player.x, w.player.y)) { this.flush(); return; }
    this.sinceSample += dt;
    if (this.sinceSample < WALK_EVERY) return;
    this.sinceSample -= WALK_EVERY;
    if (this.sinceSample > WALK_EVERY) this.sinceSample = 0; // a long frame: don't catch up with a burst
    this.rec.push([Math.round(w.player.x), Math.round(w.player.y)]);
    if (idleTail(this.rec) >= IDLE_CUT || this.rec.length >= WALK_MAX) this.flush();
  }

  /** end the current recording; upload it if it is a real walk and we haven't uploaded lately */
  private flush() {
    const pts = this.rec;
    this.rec = []; this.sinceSample = 0;
    if (pts.length < 10 || !this.canRecord()) return;
    const walk = finishWalk(pts);
    if (!walk || Date.now() - lastUpload < UPLOAD_GAP) return;
    lastUpload = Date.now();
    void platform().addEcho?.(this.area, { kind: 'walk', every: WALK_EVERY, points: walk, look: echoLook(this.w) });
  }

  // ---------- replaying other players' walks ----------
  private spawn() {
    const w = this.w;
    this.nextAt = w.time.now + rnd(BETWEEN);
    const px = w.player.x, py = w.player.y;
    // a recording that passes near you, starting a little way off so it walks into view
    const fresh = Phaser.Utils.Array.Shuffle(this.pool.filter(r => !this.used.has(r)));
    let rec: EchoRec | undefined, from = -1;
    for (const r of fresh) {
      const i = nearIndex(r.points, px, py, 70, 190);
      if (i >= 0 && !this.hiddenAt(r.points[i][0], r.points[i][1])) { rec = r; from = i; break; }
    }
    if (!rec && !this.pool.length) {
      // nobody else has walked this land yet: an older echo, walking off somewhere from near you
      const start = { x: Math.round(px / TS - 0.5) + Phaser.Math.Between(-4, 4), y: Math.round((py + 4) / TS - 0.5) + Phaser.Math.Between(-4, 4) };
      const pts = synthWalk((x, y) => isBlocked(w.grid, x, y), MAP_W, MAP_H, start, Math.random);
      if (pts && Math.hypot(pts[0][0] - px, pts[0][1] - py) > 50) { rec = { kind: 'walk', every: WALK_EVERY, points: pts, look: strangerLook(currentLook(w.s)) }; from = 0; }
    }
    if (!rec) { this.nextAt = w.time.now + 20_000; return; } // nothing nearby this time: look again soon
    this.used.add(rec);
    if (this.used.size >= this.pool.length) this.used.clear();
    // never meet a copy of yourself: an echo dressed exactly like you gets other clothes
    if (sameLook(rec.look, currentLook(w.s))) rec.look = strangerLook(currentLook(w.s));
    const tex = this.texture(rec.look);
    const p = rec.points[from];
    const spr = w.add.sprite(p[0], p[1], tex, '0').setOrigin(0.5, HERO_ORIGIN_Y).setAlpha(0);
    this.ghosts.push({ rec, t: from * rec.every, spr, tex, fade: 0, leaving: false, life: 0 });
  }

  private step(g: Ghost, dt: number) {
    const w = this.w;
    g.t += dt; g.life += dt;
    const s = sampleAt(g.rec.points, g.rec.every, g.t);
    g.spr.setPosition(s.x, s.y).setDepth(s.y);
    const moving = Math.hypot(s.dx, s.dy) > 0.5;
    const dir = Math.abs(s.dx) > Math.abs(s.dy) ? (s.dx > 0 ? 'right' : 'left') : (s.dy > 0 ? 'down' : 'up');
    if (moving) g.spr.anims.play(g.tex + '-walk-' + dir, true);
    else if (g.spr.anims.isPlaying) g.spr.anims.stop();
    const near = Math.hypot(s.x - w.player.x, s.y - w.player.y) < VANISH_PX;
    if (s.done || near || g.life > LONGEST) g.leaving = true;
    const hidden = this.hiddenAt(s.x, s.y) || w.fogged(Math.floor(s.x / TS), Math.floor(s.y / TS));
    const speed = dt / (near ? 350 : 700);
    g.fade = g.leaving ? g.fade - speed : Math.min(1, g.fade + speed);
    g.spr.setAlpha(hidden ? 0 : ALPHA * Math.max(0, g.fade));
    if (g.leaving && g.fade <= 0) { g.spr.destroy(); this.ghosts = this.ghosts.filter(x => x !== g); }
  }

  /** a hero strip in the walker's own look, made once per look */
  private texture(look: Record<string, unknown>): string {
    const w = this.w;
    const id = 'echo-' + hash(JSON.stringify(look));
    if (w.textures.exists(id)) return id;
    const tex = w.textures.addCanvas(id, paleStrip(heroStrip(w, look)))!;
    for (let i = 0; i < 16; i++) tex.add(String(i), 0, i * HF, 0, HF, HF);
    for (const [dir, a, b] of [['down', 0, 1], ['up', 2, 3], ['right', 4, 5], ['left', 6, 7]] as const)
      w.anims.create({ key: id + '-walk-' + dir, frames: [a, b, a + 8, b + 8].map(f => ({ key: id, frame: String(f) })), frameRate: 8, repeat: -1 });
    return id;
  }
}

/** the 16-frame hero strip for someone else's look (their gear layers included, when this game has drawn them) */
export function heroStrip(w: World, look: Record<string, unknown>): HTMLCanvasElement {
  const c = heroCanvas();
  const gear = Array.isArray(look.gear) ? (look.gear as string[]) : [];
  const layers = LAYER_ORDER.filter(l => gear.includes(l.id) && w.canvases['gear-' + l.id]).map(l => ({ canvas: w.canvases['gear-' + l.id], behindSide: l.behindSide, offhand: l.offhand }));
  try { composeHero(c, { ...DEFAULT_LOOK, ...(look as Partial<Look>) }, layers, { gear }); } catch { composeHero(c, DEFAULT_LOOK, []); }
  return c;
}

/** the same strip washed pale blue, keeping a little of the outfit underneath: how an echo looks */
export function paleStrip(hero: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = hero.width; c.height = hero.height;
  const x = c.getContext('2d')!; x.drawImage(hero, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(190,220,255,.62)'; x.fillRect(0, 0, c.width, c.height);
  return c;
}

/** your look, as echoes carry it */
export function echoLook(w: World): Record<string, unknown> {
  const s = w.s;
  return { ...currentLook(s), gear: LAYER_ORDER.filter(l => s.gear[l.id] && !s.hiddenGear?.[l.id]).map(l => l.id) };
}

/** the hidden city's hooks: other players' runs to replay, and where your own run goes when you leave */
export function cityEchoes(w: World, area: string): { echoes?: () => Promise<CityEcho[]>; recorded?: (points: number[][]) => void } {
  const p = platform();
  if (w.observer || w.ghost) return {};
  return {
    echoes: p.echoes ? async () => (await p.echoes!(area, 'run'))
      .filter(r => Array.isArray(r.points)).map(r => ({ hero: paleStrip(heroStrip(w, sameLook(r.look ?? {}, currentLook(w.s)) ? strangerLook(currentLook(w.s)) : r.look ?? {})), every: r.every, points: r.points })) : undefined,
    recorded: p.kind === 'api' && p.addEcho ? points => { void p.addEcho!(area, { kind: 'run', every: RUN_EVERY, points, look: echoLook(w) }); } : undefined,
  };
}

const LOOK_KEYS = ['base', 'head', 'chest', 'legs', 'shield', 'skin', 'hair', 'hairColor'] as const;
function sameLook(look: Record<string, unknown>, mine: Look): boolean {
  const l = { ...DEFAULT_LOOK, ...(look as Partial<Look>) };
  return LOOK_KEYS.every(k => l[k] === mine[k]);
}
/** a random outfit from always-available pieces that differs from yours in hair colour, chest and legs */
export function strangerLook(mine: Look): Record<string, unknown> {
  const pick = (list: Cosmetic[], not: string) => {
    const ok = list.filter(c => !c.unlock && !c.legacy && !c.path && c.id !== not);
    return ok[Math.floor(Math.random() * ok.length)]?.id ?? not;
  };
  return {
    base: 'custom', head: pick(HEAD, mine.head), chest: pick(CHEST, mine.chest), legs: pick(LEGS, mine.legs), shield: 'none',
    skin: pick(SKIN, ''), hair: pick(HAIR, ''), hairColor: pick(HAIR_COLOR, mine.hairColor),
  };
}

function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
