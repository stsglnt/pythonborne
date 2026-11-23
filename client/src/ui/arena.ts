// Battle arena: a pixel-art, pseudo-3D scene drawn on a canvas behind the battle UI.
// Over-the-shoulder view: your knight (seen from behind) in the foreground, the enemy on a
// perspective floor. Also runs the hit / hurt / magic effects.

import { rng } from '../art/pixel';
import { HF } from '../art/hero';
import { TaskStage, drawTool, type Face } from './taskstage';
import type { Tool } from '../content/forest/helping';

export type SceneKind = 'forest' | 'autumn' | 'rot' | 'colosseum' | 'mist' | 'vault' | 'athenaeum' | 'golden' | 'storm' | 'depths' | 'frost' | 'forge' | 'bloomwood' | 'cloudreach' | 'eternal'
  | 'lamplit' | 'cathedral' | 'painted' | 'choir' | 'hamlet' | 'wharf' | 'clinic' | 'clocktower' | 'oldward'
  | 'rainline' | 'vaults' | 'ziggurat'
  | 'hollow' | 'meadow' | 'rootcellar' | 'heights';
export interface SpriteArt { img: HTMLCanvasElement; sx: number; sy: number; w: number; h: number }

interface Theme {
  sky: string[]; far: string; mid: string; floor: string; floorLine: string; floorFar: string;
  particle: 'fireflies' | 'embers' | 'wisps' | 'dust' | 'spores' | 'leaves' | 'motes' | 'gold' | 'rain' | 'stars' | 'snow' | 'petals'; props: 'trees' | 'braziers' | 'ruins' | 'torches';
  /** extra background silhouette */
  sil?: 'castle' | 'city' | 'cavern' | 'peaks' | 'volcano' | 'tree' | 'ruins';
  /** occasional lightning flash colour */
  lightning?: string;
  /** big moon/sun radius multiplier */
  bigMoon?: number;
  /** outdoor look: tree trunk / canopy colours, moon colour, grass tuft colours */
  tree?: [string, string, string]; moon?: string; tufts?: [string, string]; outdoor?: boolean;
}
const THEMES: Record<SceneKind, Theme> = {
  forest: { sky: ['#0f1a26', '#162636', '#1e3242', '#2a4250', '#355055'], far: '#1a2a34', mid: '#10201a', floor: '#3a5a2e', floorLine: '#2c4724', floorFar: '#24391f', particle: 'fireflies', props: 'trees', outdoor: true },
  autumn: { sky: ['#1e1410', '#2e1e14', '#4a2c18', '#6e4220', '#8a5a2a'], far: '#2e1e18', mid: '#3a1e10', floor: '#5a5228', floorLine: '#463e1e', floorFar: '#3a3418', particle: 'leaves', props: 'trees', outdoor: true,
    tree: ['#2a1a10', '#6e3414', '#a0521e'], moon: '#f0d090', tufts: ['#8a8240', '#5a5428'] },
  athenaeum: { sky: ['#060a1e', '#0c1430', '#141e48', '#1e2c62', '#2a3c7a'], far: '#141a3a', mid: '#0e1430', floor: '#3a3a62', floorLine: '#2c2c4e', floorFar: '#22223e', particle: 'motes', props: 'trees', outdoor: true,
    tree: ['#1e1e3a', '#3a5ab8', '#8aa8ff'], moon: '#e8eeff', tufts: ['#4a4c7a', '#2c2c4e'], sil: 'castle', bigMoon: 2.4 },
  golden: { sky: ['#4a3010', '#7a5218', '#a87a22', '#d4a442', '#f2d478'], far: '#6a5020', mid: '#5a4018', floor: '#8a7a3a', floorLine: '#6e6230', floorFar: '#5a5028', particle: 'gold', props: 'trees', outdoor: true,
    tree: ['#5a4018', '#c89828', '#f8d870'], moon: '#fff4c0', tufts: ['#a8964a', '#6e6230'], sil: 'city', bigMoon: 1.6 },
  storm: { sky: ['#0a0e10', '#12181c', '#1a2226', '#242e34', '#303c42'], far: '#161c20', mid: '#10161a', floor: '#3e4a44', floorLine: '#2c3632', floorFar: '#262e2a', particle: 'rain', props: 'braziers', outdoor: true,
    tree: ['#141a18', '#2a3a34', '#46605a'], moon: '#c8d8e0', tufts: ['#4e5c54', '#303a36'], sil: 'castle', lightning: '#d8f0ff' },
  oldward: { sky: ['#140406', '#2a0a0a', '#4a1410', '#7a2414', '#a83a18'], far: '#1e0a0a', mid: '#160606', floor: '#3a2a26', floorLine: '#2a1c1a', floorFar: '#2a1c1a', particle: 'embers', props: 'ruins', outdoor: false, sil: 'city', moon: '#f0d8c8', bigMoon: 2.2 },
  eternal: { sky: ['#02030c', '#050a1c', '#0a1430', '#122048', '#1c2e62'], far: '#0a1226', mid: '#070c1c', floor: '#1a2444', floorLine: '#121a32', floorFar: '#141c34', particle: 'motes', props: 'ruins', outdoor: false, sil: 'city', moon: '#cfe8ff' },
  depths: { sky: ['#03050c', '#060a16', '#0a1020', '#0e162c', '#141e38'], far: '#0c1222', mid: '#080c18', floor: '#1e2438', floorLine: '#141828', floorFar: '#141826', particle: 'stars', props: 'ruins', outdoor: false, sil: 'cavern' },
  frost: { sky: ['#5a6a82', '#7a8aa2', '#9aaac0', '#bccadc', '#dce6f0'], far: '#8a9ab0', mid: '#6a7a90', floor: '#d8e0ea', floorLine: '#bcc8d6', floorFar: '#aab6c6', particle: 'snow', props: 'trees', outdoor: true,
    tree: ['#3a4a4a', '#3a5a5a', '#e8f0f4'], moon: '#f4f8ff', tufts: ['#f0f4f8', '#bcc8d6'], sil: 'peaks' },
  forge: { sky: ['#140404', '#300a06', '#5a1808', '#8a2c0c', '#c04814'], far: '#2a0e08', mid: '#1e0a06', floor: '#3e3430', floorLine: '#2a2220', floorFar: '#2a2220', particle: 'embers', props: 'braziers', outdoor: true,
    tree: ['#1a100c', '#3a2014', '#6a3a22'], moon: '#ff8a40', tufts: ['#5a4038', '#2a1e1a'], sil: 'volcano' },
  bloomwood: { sky: ['#7a8aa8', '#9aa6c0', '#bcc2d2', '#dad6d4', '#eee6d6'], far: '#a0a8b8', mid: '#8a90a0', floor: '#c8c8b8', floorLine: '#aeae9c', floorFar: '#a4a494', particle: 'petals', props: 'trees', outdoor: true,
    tree: ['#8a7a5a', '#e0c050', '#fff0b0'], moon: '#fffaf0', tufts: ['#e2e2d4', '#aeae9c'], sil: 'tree' },
  cloudreach: { sky: ['#140c26', '#22163e', '#38225c', '#50347c', '#6e52a0'], far: '#2a1e44', mid: '#1e1634', floor: '#6a6070', floorLine: '#524a58', floorFar: '#4a4250', particle: 'wisps', props: 'ruins', outdoor: true,
    tree: ['#3a3048', '#5a4a6a', '#8a7aa0'], moon: '#e0d0ff', tufts: ['#7e7484', '#564e5c'], sil: 'ruins', lightning: '#c8a0ff' },
  // ---------- the Angular path: a gothic city under a pale (and later bloody) moon ----------
  lamplit: { sky: ['#06070c', '#0c0e16', '#141620', '#1e1e2a', '#2a2834'], far: '#121218', mid: '#0c0c12', floor: '#3c3a3e', floorLine: '#2e2c30', floorFar: '#28262a', particle: 'embers', props: 'torches', outdoor: true,
    tree: ['#141216', '#262328', '#4a4048'], moon: '#f0ead8', tufts: ['#4c4a4e', '#2e2c30'], sil: 'city', bigMoon: 2.2 },
  cathedral: { sky: ['#0a0a10', '#14141c', '#1e1e28', '#2a2a36', '#383646'], far: '#1a1a22', mid: '#121218', floor: '#4a4844', floorLine: '#3a3834', floorFar: '#34322e', particle: 'motes', props: 'braziers', outdoor: true,
    tree: ['#151a16', '#232a24', '#3e4a3e'], moon: '#fff4d8', tufts: ['#5c5a54', '#3a3834'], sil: 'castle', bigMoon: 1.8 },
  painted: { sky: ['#140a12', '#24121e', '#38202c', '#4e2e38', '#683e44'], far: '#26141e', mid: '#1c0e16', floor: '#4e3a40', floorLine: '#3c2c32', floorFar: '#34262a', particle: 'petals', props: 'torches', outdoor: true,
    tree: ['#1e140e', '#3a4a34', '#5e7050'], moon: '#f8d8c8', tufts: ['#62484e', '#3c2c32'], sil: 'city' },
  choir: { sky: ['#03040e', '#070a1e', '#0e1434', '#18204e', '#26306a'], far: '#0c1028', mid: '#080a1c', floor: '#2e3448', floorLine: '#22283a', floorFar: '#1e2232', particle: 'stars', props: 'ruins', outdoor: true,
    tree: ['#121626', '#1c2236', '#4a5a8a'], moon: '#dce6ff', tufts: ['#3c445c', '#22283a'], sil: 'castle', bigMoon: 3 },
  hamlet: { sky: ['#0a1214', '#121e20', '#1a2a2c', '#26383a', '#344a4a'], far: '#14201e', mid: '#0e1816', floor: '#4a524e', floorLine: '#3a423e', floorFar: '#323a36', particle: 'rain', props: 'torches', outdoor: true,
    tree: ['#1a2624', '#2a3a36', '#4a6a60'], moon: '#d8f0e8', tufts: ['#5c6660', '#3a423e'], sil: 'ruins', lightning: '#b8fff0' },
  wharf: { sky: ['#1a1c20', '#24272c', '#30343a', '#3e434a', '#4e545c'], far: '#2a2e34', mid: '#1e2226', floor: '#565a60', floorLine: '#46494e', floorFar: '#3e4146', particle: 'dust', props: 'torches', outdoor: true,
    tree: ['#1e2124', '#2e3236', '#4e5458'], moon: '#e8eef4', tufts: ['#686c72', '#46494e'], sil: 'city' },
  clinic: { sky: ['#060a06', '#0c140c', '#142014', '#1e2e1c', '#2a3e26'], far: '#101a10', mid: '#0a120a', floor: '#3e4a3a', floorLine: '#30392c', floorFar: '#2a3226', particle: 'wisps', props: 'braziers', outdoor: false, sil: 'castle', moon: '#d0ffc0' },
  clocktower: { sky: ['#140406', '#2a080c', '#481014', '#6a1a1c', '#8e2a24'], far: '#24080a', mid: '#1a0608', floor: '#3e2428', floorLine: '#2e1a1e', floorFar: '#28161a', particle: 'embers', props: 'braziers', outdoor: true,
    tree: ['#1a0a0e', '#2a1418', '#5a2a30'], moon: '#ff6a5a', tufts: ['#523036', '#2e1a1e'], sil: 'castle', bigMoon: 3.2, lightning: '#ffb0a0' },
  // ---------- the Neon Path: a rain-soaked city of neon, cold vaults and a golden ziggurat ----------
  rainline: { sky: ['#05030c', '#0e0620', '#1e0a34', '#3a0e4a', '#6a1a5a'], far: '#120a22', mid: '#0a0614', floor: '#24222e', floorLine: '#3a1a4a', floorFar: '#1a1622', particle: 'rain', props: 'torches', outdoor: true,
    tree: ['#10101a', '#1e2a34', '#2a6a7a'], moon: '#ff4ad0', tufts: ['#302e3c', '#18161f'], sil: 'city', bigMoon: 1.4, lightning: '#4af0ff' },
  vaults: { sky: ['#01060a', '#031018', '#061a24', '#0a2632', '#0e3442'], far: '#06141a', mid: '#040c10', floor: '#1e2a30', floorLine: '#2a4a56', floorFar: '#141e22', particle: 'motes', props: 'ruins', outdoor: false, sil: 'cavern', moon: '#6af0ff' },
  ziggurat: { sky: ['#140c02', '#2a1804', '#4a2a08', '#7a440e', '#b06a18'], far: '#2a1a08', mid: '#1e1206', floor: '#4a3e2a', floorLine: '#6a5430', floorFar: '#382e1e', particle: 'gold', props: 'braziers', outdoor: true,
    tree: ['#241c10', '#3a2e1a', '#c89a40'], moon: '#ffc860', tufts: ['#5e5036', '#382e1e'], sil: 'castle', bigMoon: 2.6 },
  // ---------- Hearthwood: a soft, storybook forest in daylight (cream skies, ink-green trees) ----------
  hollow: { sky: ['#cfe6ec', '#dcecea', '#e8f0e4', '#f2f2e2', '#f8f4e6'], far: '#b8d4b0', mid: '#a0c498', floor: '#a8c88a', floorLine: '#94b478', floorFar: '#b4d098', particle: 'leaves', props: 'trees', outdoor: true,
    tree: ['#7a5232', '#6a9a4a', '#a8d080'], moon: '#fff8e0', tufts: ['#8ab06a', '#6a9050'], sil: 'tree', bigMoon: 1.4 },
  meadow: { sky: ['#f4d8b0', '#f8e2bc', '#fae8c8', '#fbeed4', '#fcf4e2'], far: '#d8c890', mid: '#c4b878', floor: '#c8c070', floorLine: '#b0a85c', floorFar: '#d4cc84', particle: 'fireflies', props: 'trees', outdoor: true,
    tree: ['#7a5a3a', '#9ab45a', '#e8d070'], moon: '#fff4c8', tufts: ['#e0c860', '#a89a48'], sil: 'tree', bigMoon: 1.8 },
  rootcellar: { sky: ['#2a1e16', '#3a2a1e', '#4a3626', '#5a4430', '#6a523a'], far: '#4a3828', mid: '#3a2c20', floor: '#8a6a48', floorLine: '#74583a', floorFar: '#7a5e40', particle: 'motes', props: 'ruins', outdoor: false, sil: 'cavern', moon: '#ffd890' },
  heights: { sky: ['#a8c8e8', '#bcd6ee', '#d0e2f2', '#e2ecf6', '#f2f6fa'], far: '#b0c4d8', mid: '#9ab4c8', floor: '#b4cc96', floorLine: '#9cb47e', floorFar: '#c0d6a4', particle: 'petals', props: 'trees', outdoor: true,
    tree: ['#6a5a4a', '#7aa86a', '#c0e0a0'], moon: '#ffffff', tufts: ['#a8c48a', '#80a06a'], sil: 'peaks', bigMoon: 1.2 },
  // scarlet rot: red sky, crimson ground, withered trees, rising spores
  rot: { sky: ['#1a0606', '#3a0a0a', '#6a1410', '#9a2a14', '#c0461c'], far: '#2a0808', mid: '#3a0c0c', floor: '#5a1e1a', floorLine: '#3e1210', floorFar: '#3a1210', particle: 'spores', props: 'trees', outdoor: true,
    tree: ['#1e0a08', '#521010', '#8a2424'], moon: '#ff9a60', tufts: ['#86352a', '#4a1614'] },
  colosseum: { sky: ['#1a0a0e', '#2e0f14', '#4a1418', '#6e2418', '#8a3a1c'], far: '#2a2230', mid: '#3a3240', floor: '#5c5866', floorLine: '#46434f', floorFar: '#36333e', particle: 'embers', props: 'braziers' },
  mist: { sky: ['#0e0c1e', '#15122a', '#1e1a38', '#2a2548', '#3a3460'], far: '#1c1832', mid: '#151228', floor: '#2a2840', floorLine: '#221f36', floorFar: '#1c1a2e', particle: 'wisps', props: 'ruins' },
  vault: { sky: ['#0c0906', '#120e0a', '#1a140e', '#221a12', '#2a2016'], far: '#3a2a1a', mid: '#2a1e12', floor: '#4a3a26', floorLine: '#3a2c1c', floorFar: '#2e2416', particle: 'dust', props: 'torches' },
};

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; grav: number }
interface Effect { t0: number; dur: number; draw: (ctx: CanvasRenderingContext2D, t: number) => void }
interface Floater { x: number; y: number; text: string; color: string; t0: number; big: boolean }

export class Arena {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  theme: Theme;
  scale = 3;
  W = 0; H = 0;
  stage = { x: 0, y: 0, w: 0, h: 0 };
  bg?: HTMLCanvasElement;
  bgKey = '';
  particles: Particle[] = [];
  effects: Effect[] = [];
  floaters: Floater[] = [];
  raf = 0;
  start = performance.now();
  // enemy state
  foeFlashUntil = 0;
  foeKnock = 0;
  foeLunge = 0;
  swingAt = 0;
  foeAlpha = 1;
  foeIntro = 0;
  dying = false;
  shakeUntil = 0; shakeAmp = 0;
  overlay: { color: string; t0: number; dur: number } | null = null;
  phase2 = false;
  heroDown = false;
  foeWhite: HTMLCanvasElement;
  foeRed: HTMLCanvasElement;
  getStageRect: () => DOMRect | null;
  /** the fight takes place standing in a poison lake */
  poison = false;
  /** Hearthwood: a help session. The neighbour stands beside you, a little job sits between you, you hold a tool */
  help: { stage: TaskStage; tool: Tool; face?: Face; overall: number } | null = null;
  foeHop = 0; foeShiver = 0;

  constructor(host: HTMLElement, public scene: SceneKind, public foe: SpriteArt, public hero: SpriteArt[], public big: boolean, stageRect: () => DOMRect | null) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'arena';
    host.prepend(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.theme = THEMES[scene];
    this.getStageRect = stageRect;
    // silhouettes of the enemy for hit flashes and the phase II aura
    this.foeWhite = silhouette(foe, '#ffffff');
    this.foeRed = silhouette(foe, '#ff3020');
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    this.foeIntro = performance.now();
    this.flash('#ffffff', 350);
  }

  destroy() { cancelAnimationFrame(this.raf); this.canvas.remove(); }

  // ---------- layout ----------
  resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    this.scale = Math.max(2, Math.round(vh / 210));
    const W = Math.ceil(vw / this.scale), H = Math.ceil(vh / this.scale);
    if (W !== this.W || H !== this.H) {
      this.W = W; this.H = H;
      this.canvas.width = W; this.canvas.height = H;
      this.ctx.imageSmoothingEnabled = false;
    }
    const r = this.getStageRect();
    const s = this.scale;
    if (r) this.stage = { x: r.left / s, y: r.top / s, w: r.width / s, h: r.height / s };
    else this.stage = { x: 0, y: 0, w: W, h: H };
  }

  get horizon() { return Math.round(this.stage.y + this.stage.h * 0.42); }
  get vx() { return Math.round(this.stage.x + this.stage.w / 2); }
  foeScale() {
    const target = this.stage.h * (this.help ? (this.big ? 0.3 : 0.26) : this.big ? 0.42 : 0.3);
    return Math.max(1, Math.round(target / this.foe.h));
  }
  foePos() {
    const s = this.foeScale();
    const feet = this.horizon + (this.stage.y + this.stage.h - this.horizon) * (this.help ? 0.62 : this.big ? 0.5 : 0.4);
    const cx = this.help ? Math.round(this.stage.x + this.stage.w * (this.big ? 0.78 : 0.76)) : this.vx;
    return { x: cx - (this.foe.w * s) / 2, y: feet - this.foe.h * s, w: this.foe.w * s, h: this.foe.h * s, s, feet };
  }
  heroPos() {
    const k = Math.max(1, Math.round((this.stage.h * 0.3) / HF)); // whole-pixel scale for the hero frame
    const w = HF * k, s = w / 16; // s: one old 16 px hero pixel, used to place the sword
    return { x: Math.round(this.stage.x + this.stage.w * 0.24 - w / 2), y: Math.round(this.stage.y + this.stage.h - w - this.stage.h * 0.04), s, w };
  }

  // ---------- static background ----------
  buildBg() {
    const key = `${this.W}x${this.H}:${Math.round(this.stage.x)},${Math.round(this.stage.y)},${Math.round(this.stage.w)},${Math.round(this.stage.h)}:${this.phase2}:${this.poison}`;
    if (key === this.bgKey && this.bg) return;
    this.bgKey = key;
    const c = document.createElement('canvas');
    c.width = this.W; c.height = this.H;
    const g = c.getContext('2d')!;
    const th = this.theme, W = this.W, H = this.H, hy = this.horizon, vx = this.vx;
    const r = rng(this.scene.length * 97);
    // sky in stepped bands
    const sky = this.phase2 ? th.sky.map((c, i) => i >= 2 ? mix(c, '#8a1010', 0.35) : c) : th.sky;
    const bandH = Math.ceil(hy / sky.length);
    sky.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * bandH, W, bandH + 1); });
    // dithered band edges
    for (let i = 1; i < sky.length; i++) {
      g.fillStyle = sky[i];
      for (let x = 0; x < W; x += 2) g.fillRect(x + (i % 2), i * bandH - 1, 1, 1);
    }
    // stars / moon for outdoor scenes
    if (th.outdoor || this.scene === 'mist') {
      for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.7 ? '#d8e0f0' : '#6a7a90'; g.fillRect(Math.floor(r() * W), Math.floor(r() * hy * 0.6), 1, 1); }
      const mx = Math.round(vx + this.stage.w * 0.04), my = Math.round(this.stage.y + this.stage.h * 0.12);
      if (this.scene === 'rot') {
        // a huge swollen red sun low in the sky
        g.globalAlpha = 0.25; circle(g, mx, my + 16, 22, '#ff6a3a'); g.globalAlpha = 1;
        circle(g, mx, my + 16, 14, th.moon!);
      } else {
        const mr = Math.round(7 * (th.bigMoon ?? 1));
        circle(g, mx, my, mr, th.moon ?? (this.scene === 'mist' ? '#c8c0e8' : '#e8e4d0'));
        if (!th.bigMoon) circle(g, mx + 3, my - 2, 6, sky[0]);
        else { g.globalAlpha = 0.18; circle(g, mx, my, mr + 6, th.moon!); g.globalAlpha = 1; }
      }
    }
    // far silhouettes
    if (th.outdoor || this.scene === 'mist') {
      g.fillStyle = th.far;
      let y = hy - 18;
      for (let x = 0; x < W; x++) {
        y += (r() - 0.5) * 2.2; y = Math.max(hy - 34, Math.min(hy - 8, y));
        g.fillRect(x, Math.round(y), 1, hy - Math.round(y));
      }
      g.fillStyle = th.mid;
      for (let x = -4; x < W + 8; x += 5 + Math.floor(r() * 4)) {
        const rad = 4 + Math.floor(r() * 5);
        circle(g, x, hy - rad + 2, rad, th.mid);
        g.fillRect(x - 1, hy - 2, 2, 2);
      }
      if (this.scene === 'mist') {
        // broken columns
        for (let i = 0; i < 6; i++) {
          const x = Math.floor(r() * W), h = 10 + Math.floor(r() * 16);
          g.fillStyle = '#24203c'; g.fillRect(x, hy - h, 4, h);
          g.fillStyle = '#2e2a4a'; g.fillRect(x, hy - h, 1, h);
        }
      }
    } else if (this.scene === 'colosseum') {
      const wallH = Math.round(this.stage.h * 0.2);
      g.fillStyle = th.far; g.fillRect(0, hy - wallH, W, wallH);
      g.fillStyle = '#4e4656'; g.fillRect(0, hy - wallH, W, 2);
      for (let x = (vx % 14) - 14; x < W; x += 14) {
        g.fillStyle = '#1a141e';
        g.fillRect(x + 3, hy - wallH + 6, 8, wallH - 8);
        circle(g, x + 7, hy - wallH + 7, 4, '#1a141e');
        g.fillStyle = '#4e4656'; g.fillRect(x, hy - wallH + 2, 2, wallH - 2);
        // crowd heads
        for (let k = 0; k < 3; k++) { g.fillStyle = ['#6a5a70', '#8a6a5a', '#5a6a7a'][Math.floor(r() * 3)]; g.fillRect(x + 4 + k * 2, hy - wallH - 2 - Math.floor(r() * 2), 1, 2); }
      }
    } else {
      // vault: brick wall up to the horizon
      g.fillStyle = th.far; g.fillRect(0, 0, W, hy);
      g.fillStyle = th.mid;
      for (let y = 0; y < hy; y += 5) {
        g.fillRect(0, y, W, 1);
        for (let x = ((y / 5) % 2) * 5; x < W; x += 10) g.fillRect(x, y, 1, 5);
      }
      // gold piles along the wall
      for (let i = 0; i < 9; i++) {
        const x = Math.floor(r() * W), w = 10 + Math.floor(r() * 16);
        for (let k = 0; k < w; k++) {
          const h = Math.round(Math.sin((k / w) * Math.PI) * (4 + r() * 3));
          g.fillStyle = k % 3 ? '#c8a040' : '#e8c170'; g.fillRect(x + k, hy - h, 1, h);
        }
      }
    }
    if (th.sil) this.drawSil(g, th, r);
    // floor with perspective
    const floorBands = 7;
    for (let i = 0; i < floorBands; i++) {
      const t0 = i / floorBands, t1 = (i + 1) / floorBands;
      const y0 = hy + (H - hy) * t0 * t0, y1 = hy + (H - hy) * t1 * t1;
      g.fillStyle = mix(th.floorFar, th.floor, Math.min(1, t1 * 1.4));
      g.fillRect(0, Math.floor(y0), W, Math.ceil(y1 - y0) + 1);
    }
    // noise
    for (let i = 0; i < W * 2; i++) {
      const y = hy + Math.floor(Math.pow(r(), 0.7) * (H - hy));
      g.fillStyle = r() > 0.5 ? th.floorLine : mix(th.floor, '#ffffff', 0.08);
      g.fillRect(Math.floor(r() * W), y, 1, 1);
    }
    // grid lines (stone scenes) / grass tufts (forest)
    if (th.outdoor) {
      const tf = th.tufts ?? ['#4f7a3a', '#2c4724'];
      for (let i = 0; i < 120; i++) {
        const t = Math.pow(r(), 0.6), y = hy + t * (H - hy), x = Math.floor(r() * W);
        const h = 1 + Math.round(t * 3);
        g.fillStyle = r() > 0.5 ? tf[0] : tf[1];
        g.fillRect(x, Math.round(y) - h, 1, h); g.fillRect(x + 2, Math.round(y) - h + 1, 1, h - 1);
      }
    } else {
      g.fillStyle = th.floorLine;
      for (let i = 1; i < 9; i++) { const t = i / 9; const y = Math.round(hy + (H - hy) * t * t); g.fillRect(0, y, W, 1); }
      for (let k = -14; k <= 14; k++) line(g, vx + k * 3, hy, vx + k * Math.round(this.stage.w / 7), H, th.floorLine);
    }
    // arena circle under the enemy
    const fp = this.foePos();
    g.globalAlpha = 0.25; ellipse(g, Math.round(fp.x + fp.w / 2), Math.round(fp.feet), Math.round(fp.w * 0.9), Math.max(3, Math.round(fp.w * 0.18)), '#000000'); g.globalAlpha = 1;
    // horizon haze
    g.globalAlpha = 0.18; g.fillStyle = this.phase2 ? '#a02020' : th.sky[th.sky.length - 1]; g.fillRect(0, hy - 3, W, 6); g.globalAlpha = 1;
    // static side props (trees / ruins)
    if (th.props === 'trees') {
      for (const side of [-1, 1]) for (let d = 0; d < 3; d++) {
        const t = 0.15 + d * 0.32, y = hy + (H - hy) * t * t + 4, sc = 0.6 + t * 1.6;
        const x = vx + side * (this.stage.w * (0.38 + t * 0.35));
        const rad = Math.round(9 * sc);
        const [trunk, c1, c2] = th.tree ?? ['#2a1e14', '#13241c', '#1d3524'];
        g.fillStyle = trunk; g.fillRect(Math.round(x - sc), Math.round(y - rad), Math.max(2, Math.round(2 * sc)), rad);
        if (this.scene === 'rot' && d % 2 === 0) {
          // withered, leafless branches
          for (let k = 0; k < rad; k++) { g.fillRect(Math.round(x + k * 0.7), Math.round(y - rad - k), 1, 1); g.fillRect(Math.round(x - k * 0.6), Math.round(y - rad - k * 0.8), 1, 1); }
        } else {
          circle(g, Math.round(x), Math.round(y - rad - rad * 0.6), rad, c1);
          circle(g, Math.round(x - rad * 0.3), Math.round(y - rad - rad * 0.8), Math.round(rad * 0.6), c2);
        }
      }
    }
    if (this.poison) this.paintLake(g);
    this.bg = c;
  }

  /** a still purple lake covering the ground, with darker bands for depth and a sick green shore */
  paintLake(g: CanvasRenderingContext2D) {
    const W = this.W, H = this.H, hy = this.horizon;
    const top = hy + Math.round((H - hy) * 0.08);
    const bands = ['#2a1238', '#341646', '#3e1a52', '#48205e', '#3a1a4e'];
    for (let i = 0; i < bands.length; i++) {
      const y0 = Math.round(top + (H - top) * Math.pow(i / bands.length, 1.6));
      const y1 = Math.round(top + (H - top) * Math.pow((i + 1) / bands.length, 1.6));
      g.fillStyle = bands[i]; g.fillRect(0, y0, W, y1 - y0 + 1);
    }
    // shoreline: dead reeds and a green scum line at the far edge
    g.fillStyle = '#3a5a24'; g.fillRect(0, top - 1, W, 2);
    g.fillStyle = '#6a9a3a';
    const r = rng(77);
    for (let x = 0; x < W; x += 2 + Math.floor(r() * 4)) { const h = 1 + Math.floor(r() * 4); g.fillRect(x, top - h, 1, h); }
    // flat reflections
    g.fillStyle = 'rgba(200,150,255,.10)';
    for (let i = 0; i < 26; i++) { const y = Math.round(top + (H - top) * r()), w = 4 + Math.floor(r() * 18); g.fillRect(Math.floor(r() * W), y, w, 1); }
  }

  /** moving parts of the lake: ripples at everyone's feet, bubbles that pop, a low toxic mist */
  drawPoison(g: CanvasRenderingContext2D, time: number, front: boolean) {
    const W = this.W, H = this.H, hy = this.horizon;
    if (!front) {
      const fp = this.foePos(), hp = this.heroPos();
      for (const [cx, cy, rw] of [[this.vx, fp.feet, fp.w * 0.7], [hp.x + hp.w / 2, hp.y + hp.w * 0.96, hp.w * 0.55]] as [number, number, number][]) {
        for (let k = 0; k < 2; k++) {
          const ph = ((time * 0.6 + k * 0.5) % 1);
          g.globalAlpha = 0.45 * (1 - ph); g.strokeStyle = '#b07ae0'; g.lineWidth = 1;
          g.beginPath(); g.ellipse(Math.round(cx), Math.round(cy), rw * (0.6 + ph * 0.7), Math.max(2, rw * 0.16 * (0.6 + ph * 0.7)), 0, 0, Math.PI * 2); g.stroke();
        }
      }
      g.globalAlpha = 1;
      // bubbles rising and popping across the surface
      if (Math.random() < 0.5) {
        const y = hy + (H - hy) * (0.15 + Math.random() * 0.85);
        this.particles.push({ x: Math.random() * W, y, vx: 0, vy: -0.05 - Math.random() * 0.1, life: 0, max: 30 + Math.random() * 30, color: Math.random() < 0.5 ? '#c890f0' : '#9ae070', size: Math.random() < 0.3 ? 2 : 1, grav: 0 });
      }
      return;
    }
    // low mist in front of everything, drifting
    for (let i = 0; i < 5; i++) {
      const y = Math.round(H - (H - hy) * (0.15 + i * 0.16));
      const x = ((time * (6 + i * 2) + i * 70) % (W + 120)) - 120;
      g.globalAlpha = 0.07; g.fillStyle = i % 2 ? '#9ae070' : '#b07ae0';
      g.beginPath(); g.ellipse(Math.round(x), y, 70, 6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(Math.round(x + W * 0.5), y + 3, 60, 5, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 0.06; g.fillStyle = '#6a2a8a'; g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }

  drawSil(g: CanvasRenderingContext2D, th: Theme, r: () => number) {
    const W = this.W, hy = this.horizon, vx = this.vx, sh = this.stage.h;
    const fill = (col: string) => (g.fillStyle = col);
    if (th.sil === 'castle') {
      // towers and spires (academy / thunderspire)
      for (let i = 0; i < 9; i++) {
        const x = Math.round(vx + (i - 4) * this.stage.w * 0.12 + (r() - 0.5) * 10), w = 5 + Math.floor(r() * 6), h = Math.round(sh * (0.12 + r() * 0.2));
        fill(th.mid); g.fillRect(x, hy - h, w, h);
        for (let k = 0; k <= w / 2 + 2; k++) g.fillRect(x + k, hy - h - (w / 2 + 2 - k) * 1.6, w - k * 2, 1);
        fill(th.lightning ? '#2a3a40' : '#9ab8ff'); if (r() < 0.7) g.fillRect(x + Math.floor(w / 2), hy - h + 4, 1, 2);
      }
    } else if (th.sil === 'city') {
      for (let i = 0; i < 12; i++) {
        const x = Math.floor(r() * W), w = 8 + Math.floor(r() * 10), h = Math.round(sh * (0.06 + r() * 0.08));
        fill('#c8b888'); g.fillRect(x, hy - h, w, h);
        circle(g, x + Math.floor(w / 2), hy - h, Math.floor(w / 2), '#d8b048');
      }
      // the great golden tree behind the city
      fill('#b08830'); g.fillRect(vx + Math.round(this.stage.w * 0.25), hy - Math.round(sh * 0.4), 4, Math.round(sh * 0.4));
      g.globalAlpha = 0.6; circle(g, vx + Math.round(this.stage.w * 0.25) + 2, hy - Math.round(sh * 0.42), Math.round(sh * 0.16), '#f8d870'); g.globalAlpha = 1;
    } else if (th.sil === 'cavern') {
      // ceiling stalactites
      fill('#05070f');
      for (let x = 0; x < W; x += 3) { const h = 3 + Math.floor(r() * sh * 0.12); g.fillRect(x, 0, 3, h); }
      for (let i = 0; i < 6; i++) { const x = Math.floor(r() * W), h = 8 + Math.floor(r() * 18); fill('#1a2236'); g.fillRect(x, hy - h, 4, h); fill('#2a3450'); g.fillRect(x, hy - h, 1, h); }
    } else if (th.sil === 'peaks') {
      for (let i = 0; i < 6; i++) {
        const cx = Math.floor(r() * W), h = Math.round(sh * (0.15 + r() * 0.2)), w = h * 1.4;
        for (let y = 0; y < h; y++) { const half = (y / h) * w / 2; fill(y < h * 0.3 ? '#f4f8ff' : '#8a9ab0'); g.fillRect(Math.round(cx - half), hy - h + y, Math.round(half * 2), 1); }
      }
    } else if (th.sil === 'volcano') {
      const cx = vx + Math.round(this.stage.w * 0.2), h = Math.round(sh * 0.3), w = h * 2.2;
      for (let y = 0; y < h; y++) { const half = 6 + (y / h) * w / 2; fill('#1a0a06'); g.fillRect(Math.round(cx - half), hy - h + y, Math.round(half * 2), 1); }
      g.globalAlpha = 0.5; circle(g, cx, hy - h, 10, '#ff6a20'); g.globalAlpha = 1;
      fill('#ff8a30'); for (let i = 0; i < 6; i++) g.fillRect(cx - 3 + Math.floor(r() * 6), hy - h + Math.floor(r() * h * 0.6), 1, 3);
    } else if (th.sil === 'tree') {
      const tx = vx + Math.round(this.stage.w * 0.22), th2 = Math.round(sh * 0.5);
      fill('#8a7a5a'); g.fillRect(tx - 3, hy - th2, 7, th2);
      for (let k = 0; k < 7; k++) { g.globalAlpha = 0.55; circle(g, tx + Math.round((r() - 0.5) * 40), hy - th2 - Math.round(r() * 14), 10 + Math.floor(r() * 8), r() < 0.5 ? '#f0d060' : '#fff0b0'); }
      g.globalAlpha = 1;
    } else if (th.sil === 'ruins') {
      for (let i = 0; i < 8; i++) {
        const x = Math.floor(r() * W), y = Math.floor(hy * (0.2 + r() * 0.6)), h = 6 + Math.floor(r() * 14);
        fill('#3a3050'); g.fillRect(x, y, 4, h); fill('#5a4a70'); g.fillRect(x, y, 1, h); fill('#2a2040'); g.fillRect(x - 2, y + h, 8, 2);
      }
    }
  }

  // ---------- frame ----------
  loop(now: number) {
    this.raf = requestAnimationFrame(this.loop);
    this.resize();
    this.buildBg();
    const g = this.ctx, W = this.W, H = this.H;
    let ox = 0, oy = 0;
    if (now < this.shakeUntil) { ox = Math.round((Math.random() - 0.5) * this.shakeAmp); oy = Math.round((Math.random() - 0.5) * this.shakeAmp); }
    g.setTransform(1, 0, 0, 1, ox, oy);
    g.drawImage(this.bg!, 0, 0);
    const time = (now - this.start) / 1000;
    this.drawProps(g, time);
    this.ambient(time);
    if (this.poison) this.drawPoison(g, time, false);
    this.drawFoe(g, now, time);
    if (this.help) this.help.stage.draw(g, this.taskBox(), now);
    this.drawHero(g, now, time);
    if (this.poison) this.drawPoison(g, time, true);
    this.stepParticles(g);
    this.effects = this.effects.filter(e => {
      const t = (now - e.t0) / e.dur;
      if (t < 0) return true;
      if (t > 1) return false;
      e.draw(g, t);
      return true;
    });
    this.drawFloaters(g, now);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.overlay) {
      const t = (now - this.overlay.t0) / this.overlay.dur;
      if (t >= 1) this.overlay = null;
      else { g.globalAlpha = 0.55 * (1 - t); g.fillStyle = this.overlay.color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    }
    // vignette
    g.globalAlpha = 0.35; g.fillStyle = '#000';
    g.fillRect(0, 0, W, 2); g.fillRect(0, H - 2, W, 2); g.fillRect(0, 0, 2, H); g.fillRect(W - 2, 0, 2, H);
    g.globalAlpha = 1;
  }

  drawProps(g: CanvasRenderingContext2D, time: number) {
    const th = this.theme, hy = this.horizon, vx = this.vx, H = this.H;
    if (th.props !== 'braziers' && th.props !== 'torches') return;
    for (const side of [-1, 1]) for (let d = 0; d < 2; d++) {
      const t = 0.18 + d * 0.42, y = Math.round(hy + (H - hy) * t * t + 2), sc = 0.7 + t * 1.5;
      const x = Math.round(vx + side * this.stage.w * (0.34 + t * 0.32));
      const ph = Math.round((th.props === 'braziers' ? 16 : 22) * sc), pw = Math.max(2, Math.round(3 * sc));
      g.fillStyle = th.props === 'braziers' ? '#3a3442' : '#2a1e12';
      g.fillRect(x - Math.floor(pw / 2), y - ph, pw, ph);
      g.fillStyle = th.props === 'braziers' ? '#55505e' : '#4a3620';
      g.fillRect(x - Math.floor(pw / 2), y - ph, 1, ph);
      // bowl + flame
      const bw = Math.round(6 * sc);
      g.fillStyle = '#1e1a22'; g.fillRect(x - Math.floor(bw / 2), y - ph - 2, bw, 2);
      const fh = Math.round((4 + Math.sin(time * 9 + d * 2 + side) * 1.2 + Math.random() * 1.2) * sc);
      for (let i = 0; i < fh; i++) {
        const w = Math.max(1, Math.round((bw - 1) * (1 - i / fh)));
        g.fillStyle = i < fh * 0.35 ? '#e04a2a' : i < fh * 0.7 ? '#f09a30' : '#f8e070';
        g.fillRect(x - Math.floor(w / 2) + Math.round(Math.sin(time * 7 + i) * 0.6), y - ph - 3 - i, w, 1);
      }
      // glow
      g.globalAlpha = 0.07; circle(g, x, y - ph - 4, Math.round(10 * sc), '#f09a30'); g.globalAlpha = 1;
      if (Math.random() < 0.15) this.particles.push({ x, y: y - ph - 3 - fh, vx: (Math.random() - 0.5) * 0.2, vy: -0.3 - Math.random() * 0.3, life: 0, max: 50, color: '#f8b040', size: 1, grav: 0 });
    }
  }

  ambient(time: number) {
    const th = this.theme, W = this.W, H = this.H, hy = this.horizon;
    const p = th.particle;
    if (p === 'fireflies' && Math.random() < 0.08) this.particles.push({ x: Math.random() * W, y: hy + Math.random() * (H - hy) * 0.6, vx: (Math.random() - 0.5) * 0.15, vy: -0.05, life: 0, max: 160, color: '#d8f080', size: 1, grav: 0 });
    if (p === 'embers' && Math.random() < 0.3) this.particles.push({ x: Math.random() * W, y: H + 2, vx: (Math.random() - 0.5) * 0.3, vy: -0.4 - Math.random() * 0.6, life: 0, max: 220, color: Math.random() > 0.5 ? '#f09a30' : '#e04a2a', size: 1, grav: 0 });
    if (p === 'wisps' && Math.random() < 0.12) this.particles.push({ x: -4, y: hy + Math.random() * (H - hy), vx: 0.2 + Math.random() * 0.3, vy: 0, life: 0, max: 600, color: '#8a84c0', size: 2, grav: 0 });
    if (p === 'spores' && Math.random() < 0.35) this.particles.push({ x: Math.random() * W, y: H * (0.4 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 0.2, vy: -0.15 - Math.random() * 0.35, life: 0, max: 260, color: Math.random() < 0.7 ? '#e04a2a' : '#f0c040', size: Math.random() < 0.2 ? 2 : 1, grav: 0 });
    if (p === 'leaves' && Math.random() < 0.12) this.particles.push({ x: Math.random() * W, y: -2, vx: 0.2 + Math.random() * 0.3, vy: 0.25 + Math.random() * 0.25, life: 0, max: 500, color: Math.random() < 0.5 ? '#d0803a' : '#a0521e', size: 2, grav: 0 });
    if (p === 'motes' && Math.random() < 0.25) this.particles.push({ x: Math.random() * W, y: hy + Math.random() * (H - hy), vx: 0, vy: -0.1 - Math.random() * 0.2, life: 0, max: 200, color: Math.random() < 0.6 ? '#9ab8ff' : '#e0e8ff', size: 1, grav: 0 });
    if (p === 'gold' && Math.random() < 0.15) this.particles.push({ x: Math.random() * W, y: -2, vx: 0.15 + Math.random() * 0.2, vy: 0.2 + Math.random() * 0.2, life: 0, max: 600, color: Math.random() < 0.5 ? '#f8d870' : '#d8a830', size: Math.random() < 0.5 ? 2 : 1, grav: 0 });
    if (p === 'rain') for (let i = 0; i < 3; i++) this.particles.push({ x: Math.random() * W * 1.2, y: -4, vx: -0.8, vy: 4 + Math.random() * 2, life: 0, max: 80, color: '#7a9aa8', size: 1, grav: 0 });
    if (p === 'stars' && Math.random() < 0.2) this.particles.push({ x: Math.random() * W, y: Math.random() * hy, vx: 0, vy: 0, life: 0, max: 120, color: Math.random() < 0.5 ? '#a0c0ff' : '#ffffff', size: 1, grav: 0 });
    if (p === 'snow' && Math.random() < 0.6) this.particles.push({ x: Math.random() * W * 1.1, y: -2, vx: -0.15 + Math.random() * 0.1, vy: 0.3 + Math.random() * 0.4, life: 0, max: 700, color: '#ffffff', size: Math.random() < 0.3 ? 2 : 1, grav: 0 });
    if (p === 'petals' && Math.random() < 0.12) this.particles.push({ x: Math.random() * W, y: -2, vx: 0.2 + Math.random() * 0.2, vy: 0.25 + Math.random() * 0.2, life: 0, max: 600, color: Math.random() < 0.5 ? '#f0a0c0' : '#fff0b0', size: 2, grav: 0 });
    if (th.lightning && Math.random() < 0.004) { this.flash(th.lightning, 160); if (Math.random() < 0.5) setTimeout(() => this.flash(th.lightning!, 120), 180); }
    if (p === 'dust' && Math.random() < 0.08) this.particles.push({ x: Math.random() * W, y: Math.random() * H * 0.7, vx: 0.05, vy: 0.04, life: 0, max: 300, color: Math.random() > 0.8 ? '#f8e070' : '#8a7a62', size: 1, grav: 0 });
    void time;
  }

  /** where the little job sits: between you and the neighbour, on the ground */
  taskBox() {
    const hp = this.heroPos(), fp = this.foePos();
    const x0 = hp.x + hp.w * 0.9, x1 = fp.x - fp.w * 0.05;
    const h = Math.max(24, Math.round(this.stage.h * 0.3));
    const w = Math.max(30, x1 - x0);
    return { x: Math.round(x0), y: Math.round(fp.feet - h), w: Math.round(w), h };
  }

  drawFoe(g: CanvasRenderingContext2D, now: number, time: number) {
    const fp = this.foePos();
    let { x, y } = fp;
    const { w, h } = fp;
    if (this.help) {
      // a hop on each step, a shiver on a slip, a happy bounce at the end
      const hop = this.foeHop ? Math.sin(Math.min(1, (now - this.foeHop) / 380) * Math.PI) : 0;
      if (this.foeHop && now - this.foeHop > 380) this.foeHop = this.dying ? now : 0;
      y -= Math.round(hop * fp.s * 4);
      if (this.foeShiver && now - this.foeShiver < 400) x += Math.round(Math.sin((now - this.foeShiver) / 18) * fp.s * 0.6);
    }
    // intro: grows in from the distance
    const it = Math.min(1, (now - this.foeIntro) / 500);
    const introScale = 0.4 + 0.6 * easeOut(it);
    // lunge toward the camera when attacking
    const lunge = this.foeLunge ? Math.sin(Math.min(1, (now - this.foeLunge) / 260) * Math.PI) : 0;
    if (this.foeLunge && now - this.foeLunge > 260) this.foeLunge = 0;
    const sc = introScale * (1 + lunge * 0.25);
    const bob = this.dying ? 0 : Math.round(Math.sin(time * 2.6) * Math.max(1, fp.s * 0.6));
    const knock = this.foeKnock ? Math.round(Math.max(0, 1 - (now - this.foeKnock) / 200) * -4 * fp.s * 0.3) : 0;
    const dw = Math.round(w * sc), dh = Math.round(h * sc);
    const dx = Math.round(x + (w - dw) / 2), dy = Math.round(y + (h - dh) + bob + knock + lunge * 10);
    // shadow
    g.globalAlpha = 0.35 * this.foeAlpha; ellipse(g, Math.round(x + w / 2), Math.round(fp.feet), Math.round(dw * 0.4), Math.max(2, Math.round(dw * 0.09)), '#000'); g.globalAlpha = 1;
    g.globalAlpha = this.foeAlpha * it;
    if (this.phase2 && !this.dying) {
      // red aura
      g.globalAlpha = 0.35 + Math.sin(time * 5) * 0.15;
      const pad = Math.max(2, Math.round(dw * 0.04));
      g.drawImage(this.foeRed, 0, 0, this.foe.w, this.foe.h, dx - pad, dy - pad, dw + pad * 2, dh + pad * 2);
      g.globalAlpha = this.foeAlpha * it;
    }
    if (this.help?.stage.spec.mood === 'spirit') this.help.stage.drawMood(g, undefined, dx, dy, dw / 48, this.help.overall, now);
    if (this.help?.stage.spec.mood === 'spirit' && this.help.stage.mood(this.help.overall) < 2) g.globalAlpha = 0.7; // a dim spirit
    g.drawImage(this.foe.img, this.foe.sx, this.foe.sy, this.foe.w, this.foe.h, dx, dy, dw, dh);
    g.globalAlpha = 1;
    if (this.help) {
      const st = this.help.stage;
      if (st.spec.mood === 'grump') st.drawMood(g, this.help.face, dx, dy, dw / this.foe.w, this.help.overall, now);
      else if (!st.spec.mood) st.drawProps(g, dx, dy, dw, dh, this.help.overall);
      st.drawEmote(g, dx + dw / 2, dy, this.help.overall, now, Math.max(1, Math.round(fp.s / 2)));
      return;
    }
    if (now < this.foeFlashUntil) { g.globalAlpha = 0.85; g.drawImage(this.foeWhite, 0, 0, this.foe.w, this.foe.h, dx, dy, dw, dh); }
    g.globalAlpha = 1;
  }

  drawHero(g: CanvasRenderingContext2D, now: number, time: number) {
    const hp = this.heroPos();
    const bob = Math.round(Math.sin(time * 2) * 1);
    let y = hp.y + bob;
    if (this.heroDown) { g.globalAlpha = 0.6; y += hp.s * 4; }
    // shadow
    g.globalAlpha = 0.3; ellipse(g, hp.x + hp.w / 2, Math.round(hp.y + hp.w * 0.95), Math.round(hp.w * 0.4), Math.max(2, Math.round(hp.s * 1.2)), '#000'); g.globalAlpha = this.heroDown ? 0.6 : 1;
    for (const layer of this.hero) g.drawImage(layer.img, layer.sx, layer.sy, layer.w, layer.h, hp.x, y, hp.w, hp.w);
    const sw = this.swingAt ? Math.min(1, (now - this.swingAt) / 300) : 1;
    if (this.help) { // Hearthwood: a tool, used with a little lift (pour, stir, sweep, hold up)
      if (!this.heroDown) { const u = Math.max(1, Math.round(hp.w / 28)); drawTool(g, this.help.tool, hp.x + hp.w * 0.82, y + hp.w * 0.8, u, Math.sin(sw * Math.PI)); }
      else { g.font = `bold ${Math.max(6, Math.round(hp.s * 4))}px monospace`; g.textAlign = 'center'; g.fillStyle = '#6a7ab0'; g.fillText('z', hp.x + hp.w * 0.7, hp.y - (time * 6 % 8)); g.fillText('Z', hp.x + hp.w * 0.85, hp.y - 6 - (time * 6 % 8)); }
      g.globalAlpha = 1;
      return;
    }
    // sword in the right hand, raised while attacking
    const lift = Math.sin(sw * Math.PI);
    const s = hp.s, bx = hp.x + 13 * s + Math.round(lift * 4 * s), by = y + 8 * s - Math.round(lift * 5 * s);
    const lean = Math.round(lift * 3 * s);
    g.fillStyle = '#151018'; g.fillRect(bx - s, by - 9 * s, 3 * s, 9 * s); // blade outline
    for (let i = 0; i < 8; i++) { // blade leaning forward
      const ox = Math.round((lean * i) / 8);
      g.fillStyle = '#d8e0ec'; g.fillRect(bx + ox, by - (i + 1) * s, s, s);
      g.fillStyle = '#9aa6b8'; g.fillRect(bx + ox - Math.ceil(s / 2), by - (i + 1) * s, Math.ceil(s / 2), s);
    }
    g.fillStyle = '#e8c170'; g.fillRect(bx - s, by, 3 * s, s); // guard
    g.fillStyle = '#6b4a2e'; g.fillRect(bx, by + s, s, 2 * s); // grip
    g.globalAlpha = 1;
  }

  stepParticles(g: CanvasRenderingContext2D) {
    this.particles = this.particles.filter(p => {
      p.life++; p.x += p.vx; p.y += p.vy; p.vy += p.grav;
      if (p.life > p.max || p.y > this.H + 10 || p.x > this.W + 10) return false;
      const a = p.max - p.life < 20 ? (p.max - p.life) / 20 : 1;
      g.globalAlpha = a * (this.theme.particle === 'fireflies' && p.color === '#d8f080' ? (Math.sin(p.life / 6) * 0.5 + 0.5) : 1);
      g.fillStyle = p.color; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      return true;
    });
    g.globalAlpha = 1;
  }

  drawFloaters(g: CanvasRenderingContext2D, now: number) {
    this.floaters = this.floaters.filter(f => {
      const t = (now - f.t0) / 1100;
      if (t > 1) return false;
      g.font = `${f.big ? 'bold 10px' : 'bold 8px'} monospace`;
      g.textAlign = 'center';
      const y = Math.round(f.y - easeOut(t) * 14);
      g.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      g.fillStyle = '#000'; g.fillText(f.text, Math.round(f.x) + 1, y + 1);
      g.fillStyle = f.color; g.fillText(f.text, Math.round(f.x), y);
      g.globalAlpha = 1;
      return true;
    });
  }

  // ---------- helpers ----------
  foeCenter() { const fp = this.foePos(); return { x: fp.x + fp.w / 2, y: fp.y + fp.h * 0.5, r: fp.w * 0.5 }; }
  heroHand() { const hp = this.heroPos(); return { x: hp.x + hp.w * 0.8, y: hp.y + hp.w * 0.35 }; }
  shake(ms: number, amp: number) { this.shakeUntil = performance.now() + ms; this.shakeAmp = amp; }
  flash(color: string, ms: number) { this.overlay = { color, t0: performance.now(), dur: ms }; }
  burst(x: number, y: number, n: number, colors: string[], speed = 1.6, grav = 0.03) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * speed;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.3, life: 0, max: 30 + Math.random() * 25, color: colors[i % colors.length], size: Math.random() > 0.7 ? 2 : 1, grav });
    }
  }
  float(text: string, x: number, y: number, color: string, big = false, centered = false) {
    if (centered) { x = this.vx; y = this.stage.y + this.stage.h * 0.22; }
    this.floaters.push({ text, x, y, color, t0: performance.now(), big });
  }

  /** Swap in the next monster (survival waves): the old one bursts, the new one grows in. */
  setFoe(art: SpriteArt) {
    const fc = this.foeCenter();
    this.burst(fc.x, fc.y, 26, ['#f8e070', '#ffffff', '#e8c170'], 2);
    this.foe = art;
    this.foeWhite = silhouette(art, '#ffffff');
    this.foeRed = silhouette(art, '#ff3020');
    this.foeAlpha = 1; this.dying = false;
    this.foeIntro = performance.now();
    this.bgKey = ''; // shadow size depends on the foe
  }
  fx(dur: number, draw: Effect['draw'], delay = 0) { this.effects.push({ t0: performance.now() + delay, dur, draw }); }

  // ---------- public effects ----------
  attack(dmg: number | null, crit: boolean) {
    const fc = this.foeCenter();
    this.swingAt = performance.now();
    if (this.help) { // a step of the job: sparkles over it, the neighbour hops
      const b = this.taskBox();
      this.help.stage.step(); this.foeHop = performance.now();
      this.burst(b.x + b.w / 2, b.y + b.h / 2, crit ? 30 : 12, crit ? ['#f8d870', '#9ac070', '#e07a5a', '#ffffff'] : ['#f8d870', '#ffffff', '#9ac070'], crit ? 2 : 1.2, 0.02);
      this.float(crit ? '★' : '✓', fc.x, fc.y - fc.r * 0.9, crit ? '#e8a030' : '#5a9a3a', crit);
      return;
    }
    const style = crit ? 'crit' : Math.random() < 0.35 ? 'magic' : 'slash';
    const impact = () => {
      this.foeFlashUntil = performance.now() + 120;
      this.foeKnock = performance.now();
      if (dmg !== null) this.float(crit ? `${dmg}!` : `${dmg}`, fc.x, fc.y - fc.r * 0.6, crit ? '#f8e070' : '#ffffff', crit);
      else this.float('HIT', fc.x, fc.y - fc.r * 0.6, '#ffffff');
    };
    if (style === 'slash' || style === 'crit') {
      const col = crit ? ['#fff8d0', '#f8e070', '#e8a030'] : ['#ffffff', '#d8e4ff', '#8ab0e0'];
      const R = fc.r * (crit ? 1.3 : 1.05);
      const angle = Math.random() < 0.5 ? -1 : 1;
      this.fx(260, (g, t) => {
        const a0 = -2.2, a1 = a0 + 2.6 * easeOut(t);
        for (let k = 0; k < 3; k++) {
          const rr = R - k * 1.5;
          for (let a = Math.max(a0, a1 - 1.2); a < a1; a += 0.03) {
            const fade = (a - (a1 - 1.2)) / 1.2;
            g.globalAlpha = Math.max(0, fade) * (1 - t * 0.6);
            g.fillStyle = col[k];
            const px = fc.x + Math.cos(a) * rr * angle, py = fc.y + Math.sin(a) * rr * 0.75 + (a - a0) * 2;
            g.fillRect(Math.round(px), Math.round(py), crit ? 2 : 1, crit ? 2 : 1);
          }
        }
        g.globalAlpha = 1;
      });
      setTimeout(() => {
        impact();
        this.burst(fc.x, fc.y, crit ? 34 : 14, col, crit ? 2.4 : 1.6);
        if (crit) {
          this.shake(260, 4); this.flash('#fff0c0', 200);
          // second cross slash
          this.fx(200, (g, t) => {
            g.globalAlpha = 1 - t; g.fillStyle = '#fff8d0';
            const L = fc.r * 1.4 * easeOut(t);
            for (let i = -L; i < L; i++) g.fillRect(Math.round(fc.x + i), Math.round(fc.y + i * 0.7), 2, 1);
            g.globalAlpha = 1;
          });
        } else this.shake(120, 2);
      }, 160);
    } else {
      // magic: orb flies from the hero to the enemy, then bursts
      const from = this.heroHand();
      const col = ['#a0d8ff', '#6ab0f0', '#ffffff'];
      this.fx(320, (g, t) => {
        const e = easeIn(t);
        const x = from.x + (fc.x - from.x) * e, y = from.y + (fc.y - from.y) * e - Math.sin(t * Math.PI) * 14;
        circle(g, Math.round(x), Math.round(y), 3, '#6ab0f0'); circle(g, Math.round(x), Math.round(y), 1, '#ffffff');
        if (Math.random() < 0.9) this.particles.push({ x, y, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, life: 0, max: 16, color: col[Math.floor(Math.random() * 3)], size: 1, grav: 0 });
      });
      setTimeout(() => {
        impact();
        this.burst(fc.x, fc.y, 22, col, 2, 0);
        this.fx(260, (g, t) => { // expanding ring
          const rr = fc.r * 1.4 * easeOut(t);
          g.globalAlpha = 1 - t;
          for (let a = 0; a < Math.PI * 2; a += 0.08) { g.fillStyle = '#a0d8ff'; g.fillRect(Math.round(fc.x + Math.cos(a) * rr), Math.round(fc.y + Math.sin(a) * rr * 0.7), 1, 1); }
          g.globalAlpha = 1;
        });
        this.shake(140, 2);
      }, 320);
    }
  }

  /** a small poison tick on the hero: a green number, no lunge, no shake */
  /** Hearthwood: a slip. Something wobbles, a leaf of energy drifts off you. No claws, no red */
  slip(n: number) {
    const hp = this.heroPos();
    this.help?.stage.slip(); this.foeShiver = performance.now();
    this.shake(160, 1);
    for (let i = 0; i < 6; i++) this.particles.push({ x: hp.x + hp.w * (0.3 + Math.random() * 0.4), y: hp.y + hp.w * 0.3, vx: (Math.random() - 0.3) * 0.5, vy: -0.2 - Math.random() * 0.2, life: 0, max: 60, color: i % 2 ? '#6a9a4a' : '#9ac070', size: 2, grav: 0.015 });
    this.float(`oops −${n}`, hp.x + hp.w * 0.6, hp.y + hp.w * 0.1, '#d08040');
  }

  poisonTick(n: number) {
    const hp = this.heroPos();
    this.float(`−${n}`, hp.x + hp.w * 0.5, hp.y + hp.w * 0.1, '#9ae070');
  }

  hurt(dmg: number) {
    if (this.help) return this.slip(dmg);
    const hp = this.heroPos();
    this.foeLunge = performance.now();
    setTimeout(() => {
      this.shake(300, 5);
      this.flash('#a01010', 320);
      const cx = hp.x + hp.w * 0.55, cy = hp.y + hp.w * 0.3;
      // three claw marks
      this.fx(420, (g, t) => {
        g.globalAlpha = t < 0.6 ? 1 : (1 - t) / 0.4;
        const L = hp.w * 0.9 * easeOut(Math.min(1, t * 2.5));
        for (let k = -1; k <= 1; k++) {
          for (let i = 0; i < L; i++) {
            g.fillStyle = i % 3 ? '#e03030' : '#ffb0a0';
            g.fillRect(Math.round(cx - L / 2 + i + k * 6), Math.round(cy - L / 3 + i * 0.8 + k * 2), 2, 1);
          }
        }
        g.globalAlpha = 1;
      });
      this.burst(cx, cy, 12, ['#e03030', '#801818'], 1.4, 0.06);
      this.float(`-${dmg}`, cx, cy - 6, '#ff6050', true);
    }, 140);
  }

  block() {
    const hp = this.heroPos();
    if (this.help) { // a lucky clover: the slip costs nothing
      this.help.stage.slip(); this.foeShiver = performance.now();
      this.burst(hp.x + hp.w / 2, hp.y + hp.w * 0.4, 14, ['#6ac04a', '#a0e080', '#ffffff'], 1.2, 0);
      this.float('lucky!', hp.x + hp.w / 2, hp.y, '#5a9a3a');
      return;
    }
    this.foeLunge = performance.now();
    setTimeout(() => {
      const cx = hp.x + hp.w / 2, cy = hp.y + hp.w * 0.45;
      this.fx(500, (g, t) => {
        const rr = hp.w * 0.62;
        g.globalAlpha = (1 - t) * 0.9;
        for (let a = 0; a < Math.PI * 2; a += 0.05) { g.fillStyle = a % 0.3 < 0.1 ? '#ffffff' : '#6ab0f0'; g.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), 1, 1); }
        g.globalAlpha = 1;
      });
      this.shake(120, 2);
      this.float('BLOCK', cx, cy - hp.w * 0.5, '#a0d8ff');
    }, 140);
  }

  heal() {
    const hp = this.heroPos();
    for (let i = 0; i < 18; i++) this.particles.push({ x: hp.x + Math.random() * hp.w, y: hp.y + hp.w * (0.4 + Math.random() * 0.6), vx: 0, vy: -0.3 - Math.random() * 0.4, life: 0, max: 50, color: Math.random() > 0.5 ? '#f8b040' : '#ffe0a0', size: 1, grav: 0 });
    this.float(this.help ? '+energy' : '+HP', hp.x + hp.w / 2, hp.y, this.help ? '#5a9a3a' : '#f8c060');
  }

  skip(dmg: number | null) {
    const hp = this.heroPos();
    for (let i = 0; i < 16; i++) this.particles.push({ x: hp.x + Math.random() * hp.w, y: hp.y + hp.w * Math.random(), vx: 0, vy: -0.5 - Math.random() * 0.4, life: 0, max: 40, color: Math.random() > 0.5 ? '#6ab0f0' : '#d0f0ff', size: 1, grav: 0 });
    setTimeout(() => this.attack(dmg, false), 250);
  }

  enterPhase2() {
    if (this.help) { // the tricky part: a new job, no red sky
      this.help.stage.tricky();
      this.float('THE TRICKY PART', 0, 0, '#c07a30', true, true);
      return;
    }
    this.phase2 = true;
    this.shake(500, 4);
    this.flash('#c01818', 600);
    const fc = this.foeCenter();
    this.burst(fc.x, fc.y, 40, ['#e03030', '#f09a30', '#601010'], 2.2, 0);
  }

  defeat(): Promise<void> {
    if (this.help) { // the finish: the job completes, the neighbour bounces with a heart
      this.help.overall = 1; this.help.stage.finish();
      this.dying = true; this.foeHop = performance.now();
      const fc = this.foeCenter();
      this.burst(fc.x, fc.y - fc.r, 20, ['#f49aa8', '#e05a6a', '#ffffff'], 1.2, -0.005);
      this.float('♥', fc.x, fc.y - fc.r * 1.2, '#e05a6a', true);
      return new Promise(r => setTimeout(r, 2200));
    }
    this.dying = true;
    const fc = this.foeCenter();
    const fp = this.foePos();
    const t0 = performance.now();
    const step = () => {
      const t = (performance.now() - t0) / 900;
      this.foeAlpha = Math.max(0, 1 - t);
      for (let i = 0; i < 4; i++) this.particles.push({ x: fp.x + Math.random() * fp.w, y: fp.y + Math.random() * fp.h, vx: (Math.random() - 0.5) * 0.3, vy: -0.4 - Math.random() * 0.6, life: 0, max: 50, color: ['#f8e070', '#e8c170', '#ffffff', '#c89040'][i], size: 1, grav: 0 });
      if (t < 1) requestAnimationFrame(step);
    };
    this.flash('#fff0c0', 300);
    this.burst(fc.x, fc.y, 30, ['#f8e070', '#ffffff'], 2);
    step();
    return new Promise(r => setTimeout(r, 1000));
  }

  fall(): Promise<void> {
    this.heroDown = true;
    if (this.help) { this.flash('#3a4a7a', 900); return new Promise(r => setTimeout(r, 1400)); } // a little nap
    this.flash('#600000', 900);
    this.shake(400, 3);
    return new Promise(r => setTimeout(r, 900));
  }
}

// ---------- drawing primitives ----------
function silhouette(a: SpriteArt, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = a.w; c.height = a.h;
  const x = c.getContext('2d')!;
  x.drawImage(a.img, a.sx, a.sy, a.w, a.h, 0, 0, a.w, a.h);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, a.w, a.h);
  return c;
}
function circle(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  g.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
function ellipse(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string) {
  g.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
    g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
function line(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string) {
  g.fillStyle = color;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  while (n++ < 4000) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t;
