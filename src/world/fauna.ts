import Phaser from 'phaser';
import { rng } from '../art/pixel';
import { isBlocked } from './map';

const TS = 16;
type Kind = 'sheep' | 'deer' | 'crow' | 'rat';
const FRAMES: Record<Kind, [number, number]> = { sheep: [0, 1], deer: [2, 3], crow: [4, 5], rat: [6, 7] };
/** which animals live in which biome (0 meadow, 1 autumn, 2 rot, 3 ash) and how many */
const SPAWN: { biome: number; kind: Kind; count: number }[] = [
  { biome: 0, kind: 'sheep', count: 6 },
  { biome: 1, kind: 'deer', count: 3 },
  { biome: 2, kind: 'rat', count: 4 },
  { biome: 3, kind: 'crow', count: 4 },
  { biome: 4, kind: 'crow', count: 3 },
  { biome: 5, kind: 'sheep', count: 4 },
  { biome: 6, kind: 'crow', count: 4 },
  { biome: 7, kind: 'rat', count: 5 },
  { biome: 8, kind: 'deer', count: 4 },
  { biome: 9, kind: 'rat', count: 4 },
  { biome: 10, kind: 'deer', count: 4 },
  { biome: 11, kind: 'crow', count: 3 },
];
const SOUNDS: Record<Kind, string[]> = { sheep: ['baa', 'baaa', 'mehh'], deer: ['…'], crow: ['caw', 'caw!'], rat: ['skree', 'sss'] };

interface Animal { kind: Kind; sprite: Phaser.GameObjects.Sprite; home: { x: number; y: number }; busyUntil: number; biome: number; hits?: number; dead?: boolean }

/** Decorative wildlife: wanders around its home, grazes, and scatters when the player comes close. */
export class Fauna {
  animals: Animal[] = [];
  constructor(private scene: Phaser.Scene, private grid: number[][], private biome: number[][], avoid: { x: number; y: number }[]) {
    const r = rng(4242);
    const spots: Record<number, [number, number][]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, []]));
    for (let y = 2; y < grid.length - 2; y++) for (let x = 2; x < grid[0].length - 2; x++) {
      if (isBlocked(grid, x, y)) continue;
      if ([3, 4, 9, 10].includes(grid[y][x])) continue; // not on paths or the boss arena floor
      if (avoid.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < 4)) continue;
      spots[biome[y][x]]?.push([x, y]);
    }
    for (const sp of SPAWN) {
      const list = spots[sp.biome];
      for (let i = 0; i < sp.count && list.length; i++) {
        const [x, y] = list.splice(Math.floor(r() * list.length), 1)[0];
        const s = scene.add.sprite(x * TS + 8, y * TS + 8, 'animals', String(FRAMES[sp.kind][0])).setDepth(y * TS + 8);
        if (r() < 0.5) s.setFlipX(true);
        this.animals.push({ kind: sp.kind, sprite: s, home: { x, y }, busyUntil: 0, biome: sp.biome });
      }
    }
  }

  /** a sword swing centred at (x, y): two hits fell an animal. Returns what happened, if anything. */
  strike(x: number, y: number, now: number): 'hit' | 'killed' | null {
    let best: Animal | null = null, bd = 15;
    for (const a of this.animals) {
      if (a.dead || a.sprite.alpha < 0.5) continue;
      const d = Math.hypot(a.sprite.x - x, a.sprite.y - y);
      if (d < bd) { bd = d; best = a; }
    }
    if (!best) return null;
    const a = best, s = a.sprite;
    this.scene.tweens.killTweensOf(s);
    a.hits = (a.hits ?? 0) + 1;
    const cry = { sheep: 'BAAA!', deer: '!', crow: 'CAW!', rat: 'SKREE!' }[a.kind];
    const t = this.scene.add.text(s.x, s.y - 10, cry, { fontFamily: 'Georgia, serif', fontSize: '24px', fontStyle: 'italic', color: '#ffb0a0', stroke: '#000', strokeThickness: 5 })
      .setOrigin(0.5, 1).setScale(0.25).setDepth(16000);
    this.scene.tweens.add({ targets: t, y: t.y - 8, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    s.setTint(0xff6060);
    if (a.hits < 2) {
      // stunned for a moment, so a second blow can land
      const kx = Math.sign(s.x - x) * 4, ky = Math.sign(s.y - y) * 4;
      this.scene.tweens.add({ targets: s, x: s.x + kx, y: s.y + ky, duration: 90, yoyo: true, onComplete: () => s.clearTint() });
      a.busyUntil = now + 1300;
      return 'hit';
    }
    a.dead = true;
    this.scene.tweens.add({ targets: s, angle: s.flipX ? -90 : 90, y: s.y + 3, duration: 220, ease: 'Quad.out' });
    this.scene.tweens.add({ targets: s, alpha: 0, delay: 900, duration: 700, onComplete: () => s.setVisible(false) });
    return 'killed';
  }

  update(now: number, player: { x: number; y: number }) {
    for (const a of this.animals) {
      if (a.dead) continue;
      const s = a.sprite;
      const dx = s.x - player.x, dy = s.y - player.y;
      const near = Math.hypot(dx, dy) < TS * 2.2;
      if (near && now > a.busyUntil - 600 && s.alpha > 0.5) { this.flee(a, dx, dy, now); continue; }
      if (now < a.busyUntil) continue;
      const roll = Math.random();
      if (roll < 0.45) this.wander(a, now);
      else if (roll < 0.6) this.graze(a, now);
      else a.busyUntil = now + 800 + Math.random() * 2200;
      if (Math.random() < 0.04 && Math.hypot(dx, dy) < TS * 8) this.say(a);
    }
  }

  private walkable(a: Animal, x: number, y: number) {
    return !isBlocked(this.grid, x, y) && this.biome[y]?.[x] === a.biome && Math.abs(x - a.home.x) <= 5 && Math.abs(y - a.home.y) <= 5;
  }

  private moveTo(a: Animal, tx: number, ty: number, ms: number, now: number) {
    const s = a.sprite;
    const [f0, f1] = FRAMES[a.kind];
    s.setFlipX(tx * TS + 8 < s.x);
    let step = 0;
    const timer = this.scene.time.addEvent({ delay: a.kind === 'rat' ? 90 : 180, loop: true, callback: () => s.setFrame(String(step++ % 2 ? f1 : f0)) });
    this.scene.tweens.add({ targets: s, x: tx * TS + 8, y: ty * TS + 8, duration: ms, ease: 'Sine.inOut',
      onUpdate: () => s.setDepth(s.y), onComplete: () => { timer.remove(); s.setFrame(String(f0)); } });
    a.busyUntil = now + ms + 300;
  }

  private wander(a: Animal, now: number) {
    const s = a.sprite;
    const cx = Math.round((s.x - 8) / TS), cy = Math.round((s.y - 8) / TS);
    for (let t = 0; t < 6; t++) {
      const tx = cx + Phaser.Math.Between(-2, 2), ty = cy + Phaser.Math.Between(-1, 1);
      if ((tx !== cx || ty !== cy) && this.walkable(a, tx, ty)) {
        const dist = Math.hypot(tx - cx, ty - cy);
        this.moveTo(a, tx, ty, dist * (a.kind === 'sheep' ? 900 : a.kind === 'rat' ? 350 : 650), now);
        return;
      }
    }
    a.busyUntil = now + 1000;
  }

  private graze(a: Animal, now: number) {
    // a little head bob / peck
    const s = a.sprite;
    if (a.kind === 'crow') {
      this.scene.tweens.add({ targets: s, angle: s.flipX ? -14 : 14, duration: 120, yoyo: true, repeat: 2 });
    } else {
      this.scene.tweens.add({ targets: s, y: s.y + 1, duration: 260, yoyo: true, repeat: 2 });
    }
    a.busyUntil = now + 1600;
  }

  private flee(a: Animal, dx: number, dy: number, now: number) {
    const s = a.sprite;
    this.scene.tweens.killTweensOf(s);
    if (a.kind === 'crow') {
      // take off, fly away, land back home a while later
      s.setFrame(String(FRAMES.crow[1])).setFlipX(dx < 0);
      this.say(a);
      this.scene.tweens.add({ targets: s, x: s.x + Math.sign(dx || 1) * 90, y: s.y - 70, alpha: 0, duration: 1100, ease: 'Quad.in',
        onComplete: () => this.scene.time.delayedCall(4000 + Math.random() * 4000, () => {
          s.setPosition(a.home.x * TS + 8, a.home.y * TS + 8).setFrame(String(FRAMES.crow[0])).setAlpha(0);
          this.scene.tweens.add({ targets: s, alpha: 1, duration: 600 });
        }) });
      a.busyUntil = now + 9000;
      return;
    }
    const cx = Math.round((s.x - 8) / TS), cy = Math.round((s.y - 8) / TS);
    const ux = Math.sign(dx) || (Math.random() < 0.5 ? 1 : -1), uy = Math.sign(dy);
    for (const [ox, oy] of [[ux * 2, uy * 2], [ux * 2, 0], [0, uy * 2 || 2], [ux, uy], [-ux, uy * 2]]) {
      const tx = cx + ox, ty = cy + oy;
      if (this.walkable(a, tx, ty)) { if (Math.random() < 0.35) this.say(a); this.moveTo(a, tx, ty, a.kind === 'rat' ? 280 : 420, now); return; }
    }
    a.busyUntil = now + 500;
  }

  private say(a: Animal) {
    const opts = SOUNDS[a.kind];
    const s = a.sprite;
    const t = this.scene.add.text(s.x, s.y - 10, opts[Math.floor(Math.random() * opts.length)], {
      fontFamily: 'Georgia, serif', fontSize: '24px', fontStyle: 'italic', color: '#f0e6d0', stroke: '#000', strokeThickness: 5,
    }).setOrigin(0.5, 1).setScale(0.25).setDepth(16000);
    this.scene.tweens.add({ targets: t, y: t.y - 8, alpha: 0, duration: 1400, delay: 400, onComplete: () => t.destroy() });
  }
}
