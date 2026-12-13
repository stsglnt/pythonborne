import { studyButtonHtml, wireStudyButtons } from '../ui/studyLink';
import { makeGlidecar } from '../art/bosses-ai';
import { makeGoose, FOREST_FACES } from '../art/bosses-forest';
import { HELP, HELP_OTHER, NAP_LINE, COME_BACK_LINE, starText, type HelpSpec } from '../content/forest/helping';
import { makeBurrowDoor, makeNote, makeShyChest, makeTeapot, decorIcon, decorName, makeHeartBadge, makeFlowerRing, makeStarRow, makeMuddle } from '../art/decor';
import { DECOR_BY_ID } from '../game/decor';
import type { BattleOpts } from '../ui/battle';
import { WEAPONS, wielded, unlockedWeaponIds, pathWeapons, weaponUnlocked, weaponIcon, type WeaponArt } from '../game/weapons';
import { drawCritterStrip, critterPortrait, CRITTERS } from '../art/critters';
import Phaser from 'phaser';
import { regions, questionById, regionById, regionOfQuestion, setActivePath, activePath, pathOfRegion, firstRegionId, MANIFEST, loadPath, allPathsLoaded, gameOf, cosy, type PathId } from '../content';
import type { Quest, Boss, Forge, Question, Region } from '../content/types';
import * as A from '../art/sprites';
import { makeCar, makePetStrip, petCanvas, PET_IDS, CAR_TIERS, PETS, type PetId } from '../art/pets';
import { toDataUrl } from '../art/pixel';
import { game, describeReward, type Reward } from '../game/service';
import { keyItemsFor } from '../content/keyitems';
import { heraldFor } from '../content/heralds';
import { rematchEmbers } from '../game/rules';
import { MOUNTS, mountLine } from '../game/mounts';
import { TREE_LINES, TREE_LAST, TREE_HINTS } from '../content/treelines';
import { keyItemImg } from '../art/accessories';

/** the Cradle's first camp: Iterath, who gives the co-op items */
/** the first camp of each path holds a wizard who gives the two co-op items */
const WIZARDS: Record<string, { camp: string; name: string; staff: string; now: string; late: string }> = {
  python: { camp: 'pc-zen', name: 'Iterath, the Wandering Interpreter', staff: 'lowers the serpent staff',
    now: '"Good. You read before you speak. Most do not. Take these. One lets another wanderer find you; the other lets you find them. Two minds debugging one problem see further than one."',
    late: '"You answered me well, long ago. I forgot to give you these. No one should walk these lands alone if they do not wish to."' },
  angular: { camp: 'js-vars', name: 'Vesper, the Lamplit Interpreter', staff: 'sets down a cane topped with a tiny gas flame',
    now: '"Hm. You check what a name is bound to before you call it. That is rare in this Ward. Take these, hunter: a lantern so others can find you, a glass so you can find them. The night is long, and bugs hunt in pairs."',
    late: '"I owed you these from our first meeting. The Ward is kinder with two lanterns lit."' },
  llm: { camp: 'nr-tokens', name: 'Lumen, the Street Interpreter', staff: 'lowers a cane with a cyan light at its tip',
    now: '"You know what the machine actually reads. Few in this city do. Take these, Tracer: a beacon so others can find you, a lens so you can find them. Two people checking one answer catch twice the lies."',
    late: '"I owed you these since the night we met. The rain is easier with company."' },
};
WIZARDS.forest = { camp: 'hh-basics', name: 'Wren, the Lamplighter Hare', staff: 'holds up a little lantern on a willow stick',
  now: '"You helped Pip without a single grumble. That is the whole secret of Hearthwood, you know. Here: a candle for your window, so friends can find you, and a dewdrop to look through, so you can find them. Everything is easier with company."',
  late: '"I have been carrying these for you since you arrived. Friends were always meant to find each other here."' };
WIZARDS.sd = { camp: 'sd-sql', name: 'Tolliver, the Draughtsman', staff: 'rolls up a blueprint and tucks it under his arm',
  now: '"You read the schema before you touched the data. Good. Take these: a lamp for your window so others can find you, and a spyglass so you can find them. Two people at one whiteboard argue better designs."',
  late: '"I meant to give you these the day we met. No one should draw a whole system alone."' };
const wizardFor = (path: string | undefined) => WIZARDS[path === 'angular' || path === 'llm' || path === 'forest' || path === 'sd' ? path : 'python'];
/** the texture key of a camp's creature: Hearthwood camps are little forest animals from the monster sheets */
/** flavour for calling a felled camp foe back for a rematch */
const UNDERWORLD_LINE: Record<string, string> = {
  python: 'Its body is cold and grey. Below the roots its shade still waits, ready to fight again.',
  angular: 'The corpse is ash-grey under the lamps. Beneath the cobbles, its shade still hungers.',
  llm: 'Its signal has flatlined. Deep in the dead grid, a copy of it still runs.',
  sd: 'Its gears have stopped. Down in the old blueprints, a copy of it is still drawn.',
};
/** the line and question every felled foe shows before a rematch */
const underworldHtml = (name: string) => `<p style="line-height:1.6;margin-top:10px"><i>${esc(UNDERWORLD_LINE[activePath()] ?? UNDERWORLD_LINE.python)}</i><br><b>Descend to the underworld and face ${esc(name.replace(/^The /, 'the '))} again?</b></p>`;
const DESCEND = [{ label: 'Descend', value: 'fight', primary: true, key: 'Enter' }, { label: 'Let it rest', value: 'leave', key: 'Esc' }];
/** walking speed on poison tiles */
const POISON_SLOW = 0.75;
const campSprite = (q: Quest) => (q.critter ? 'c-' + q.critter : q.sprite);
const WIZARD_CAMP_IDS = Object.values(WIZARDS).map(w => w.camp);
import { territories, territoryAt } from './map';
import { buildMap, MAP_W, MAP_H, GATE, GATES, PROVING, isBlocked, key, biomeOf, BIOME_INFO, type WorldMap, type ChestDef } from './map';
import { funFacts, breaks, tomePools, type Tip } from '../content/tips';
import { highlight } from '../ui/overlay';
import { GEAR, LAYER_ORDER, checkGear, makeGearStrip, gearList, gearTex, type GearDef } from '../game/gear';
import { composeHero, currentLook, heroCanvas, TOWER_COSMETICS } from '../game/look';
import { HF, HERO_ORIGIN_Y } from '../art/hero';
import { openCharacter } from '../ui/character';
import { studyPrompt } from '../content/prompt';
import { Fauna } from './fauna';
import {
  type SaveState, MAIN_BOSSES, pathMainBosses, switchPath, freshState, draughtCamp, hasDraught, CAMPFIRE, campfireOf, rankTitle, landsCleared, saving, maxHp, saveState, wears, charmSlots, amuletSlots, wornAmulets, hasAmulet, toggleAmulet, wearIfFree, pendingSlots, pickSlot, mastery, bossDamage, bossHit, duePhantoms, freshFirst, emberNow, tendEmber, EMBER_MAX,
  QUEST_ENEMY_HITS, QUEST_QUESTIONS, QUEST_HIT, PHANTOM_HIT,
} from '../game/state';
import { isOpen, dialog, esc, toast, banner, shuffle, layer, closeLayer } from '../ui/overlay';
import { runBattle } from '../ui/battle';
import { coop } from '../coop/client';
import { CoopLayer } from '../coop/layer';
import { EchoLayer, cityEchoes } from './echoes';
import { campQuestions, bossPlan } from '../game/difficulty';
import { MINIGAMES, playMini, medalFor, MEDALS, pathGames, type MiniGame } from '../minigames';
import { NPCS, CHARMS, charmById, type Npc } from '../content/npcs';
import { amuletById, AMULETS, CAMP_AMULETS, BOSS_AMULETS } from '../content/amulets';
import { accessoryImg } from '../art/accessories';
import { publishEntry, fetchBoard } from '../game/leaderboard';
import type { Ghost } from '../ui/duel';
import { sheetImage, sheetPortrait, scarfColour } from '../game/look';
import { ETERNAL_CITY, OLD_WARD } from '../city/themes';
import { lazy } from '../lazy';
import { OW_QS, OW_HARD, OW_WARDENS, OW_BOSS } from '../content/angular/oldward';
import { secretFor, SECRET_PLACES } from '../content';
import type { SecretPlace } from '../content/secrets';
import { LEGACY_QS, LEGACY_HARD, LEGACY_WRITES, WARDENS, ELDERHORN } from '../content/legacy';
import type { SceneKind, SpriteArt } from '../ui/arena';
import { mountTouch, syncTouch, stick, isTouch } from '../ui/touch';
import { openCampfire, help } from '../ui/campfire';
import { openForge, weaponName } from '../ui/forge';

const TS = 16;
type Interactable = {
  kind: 'quest' | 'boss' | 'fog' | 'forge' | 'campfire' | 'sealed' | 'sign';
  x: number; y: number; radius: number;
  label: () => string;
  act: () => void;
  auto?: boolean;
  data?: any;
};

type Fx = { chance: number; colors: number[]; w: number; h: number; dx: [number, number]; dy: [number, number]; alpha: number; hold: number; ms: number };
/** ambient particles per biome (0-3 python-core, 4+ the later regions) */
const PARTICLES: Record<number, Fx> = {
  1: { chance: 0.4, colors: [0xd0803a, 0xc06a20], w: 2, h: 1, dx: [30, 20], dy: [26, 0], alpha: 0.9, hold: 1200, ms: 2400 },
  2: { chance: 1, colors: [0xe04a2a, 0xe04a2a, 0xf0c040], w: 1, h: 1, dx: [-8, 16], dy: [-44, 20], alpha: 0.9, hold: 1200, ms: 2400 },
  3: { chance: 1, colors: [0x9a9aa8], w: 1, h: 1, dx: [-8, 16], dy: [-44, 20], alpha: 0.9, hold: 1200, ms: 2400 },
  4: { chance: 0.8, colors: [0x9ab8ff, 0xd0e0ff, 0x6a8aff], w: 1, h: 1, dx: [-6, 12], dy: [-30, 14], alpha: 1, hold: 1400, ms: 2800 },
  5: { chance: 0.6, colors: [0xf8e070, 0xffd040], w: 1, h: 1, dx: [-6, 12], dy: [-24, 10], alpha: 1, hold: 1200, ms: 2600 },
  6: { chance: 1, colors: [0x8aa0c0, 0xa0b8d8], w: 1, h: 3, dx: [-14, 4], dy: [40, 20], alpha: 0.7, hold: 300, ms: 700 },
  7: { chance: 0.5, colors: [0x6aa08a, 0x4a7a6a], w: 1, h: 2, dx: [0, 1], dy: [30, 10], alpha: 0.8, hold: 600, ms: 1600 },
  8: { chance: 1, colors: [0xffffff, 0xe0f0ff], w: 1, h: 1, dx: [-10, 20], dy: [40, 20], alpha: 1, hold: 1400, ms: 3000 },
  9: { chance: 1, colors: [0xf08030, 0xffb040, 0xe04a2a], w: 1, h: 1, dx: [-8, 16], dy: [-50, 20], alpha: 1, hold: 900, ms: 2000 },
  10: { chance: 0.7, colors: [0xf0a0c0, 0xffd0e0], w: 2, h: 1, dx: [10, 30], dy: [20, 20], alpha: 0.9, hold: 1400, ms: 3000 },
  11: { chance: 0.5, colors: [0xf8e8a0, 0xffffff], w: 1, h: 1, dx: [-3, 6], dy: [-6, 12], alpha: 1, hold: 300, ms: 1200 },
  // the Neon Path: rain in the Rainline, cold motes in the Vaults, gold dust on the Ziggurat
  20: { chance: 1, colors: [0xa0c8ff, 0xc0b0ff], w: 1, h: 3, dx: [-12, 4], dy: [44, 20], alpha: 0.6, hold: 300, ms: 700 },
  21: { chance: 0.6, colors: [0x6af0ff, 0xd0f8ff], w: 1, h: 1, dx: [-4, 8], dy: [-20, 10], alpha: 0.9, hold: 1400, ms: 2800 },
  22: { chance: 0.6, colors: [0xffc860, 0xfff0c0], w: 1, h: 1, dx: [-6, 12], dy: [-24, 10], alpha: 1, hold: 1200, ms: 2600 },
  // Hearthwood: drifting leaves in the Hollow, fireflies over the meadow, glowing spores below, white petals on the wind
  23: { chance: 0.35, colors: [0x8cc468, 0xe8c860, 0xf4a0b4], w: 2, h: 1, dx: [20, 16], dy: [22, 6], alpha: 0.9, hold: 1400, ms: 2800 },
  24: { chance: 0.7, colors: [0xfff0a0, 0xf8e070], w: 1, h: 1, dx: [-10, 20], dy: [-16, 12], alpha: 1, hold: 1600, ms: 3000 },
  25: { chance: 0.6, colors: [0xffd890, 0xc0f0a0], w: 1, h: 1, dx: [-4, 8], dy: [-20, 10], alpha: 0.9, hold: 1400, ms: 2800 },
  26: { chance: 0.5, colors: [0xffffff, 0xdcecfa], w: 2, h: 1, dx: [30, 20], dy: [8, 10], alpha: 0.9, hold: 1200, ms: 2400 },
};
/** camp monsters in later regions take on their land's colours */
const REGION_TINT: Record<number, number> = { 4: 0xb8c8ff, 5: 0xffe8a0, 6: 0xc0d0e8, 7: 0xa0d0b8, 8: 0xd8f0ff, 9: 0xffb890, 10: 0xffd0e0, 11: 0xe8e0c0,
  12: 0xe8d0b0, 13: 0xf0e8d0, 14: 0xf0c8d0, 15: 0xc0d0ff, 16: 0xb8e8e0, 17: 0xd0d8e0, 18: 0xc8f0b8, 19: 0xffc0b0,
  20: 0xd0b0ff, 21: 0xa8f0ff, 22: 0xffe0a0, 23: 0xffffff, 24: 0xffffff, 25: 0xffffff, 26: 0xffffff, 27: 0xf0d8b0 };

/** A stone stele with a carved map, 16x32, two frames: unread (gold glow) and read (dim). */
function makeStele(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  const g = c.getContext('2d')!;
  for (const f of [0, 1]) {
    const ox = f * 16;
    const fill = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(ox + x, y, w, h); };
    fill(2, 28, 12, 4, '#3a3a44'); fill(3, 27, 10, 1, '#5a5a66');            // plinth
    fill(4, 6, 8, 21, '#5a5c68'); fill(4, 6, 2, 21, '#7a7c8a'); fill(11, 6, 1, 21, '#3a3c48'); // shaft
    fill(5, 3, 6, 3, '#5a5c68'); fill(6, 1, 4, 2, '#6a6c78'); fill(7, 0, 2, 1, '#7a7c8a'); // capstone
    // the carved map: a little parchment with roads and a marked spot
    const lit = f === 0;
    fill(5, 10, 6, 8, lit ? '#e8c878' : '#8a7a58');
    fill(5, 10, 6, 1, lit ? '#fff0b0' : '#a08e68');
    g.fillStyle = lit ? '#7a4a18' : '#4a3a28';
    g.fillRect(ox + 6, 12, 3, 1); g.fillRect(ox + 8, 13, 1, 3); g.fillRect(ox + 6, 15, 2, 1);
    g.fillStyle = lit ? '#c02020' : '#6a3a2a'; g.fillRect(ox + 9, 16, 1, 1);
    // runes below
    g.fillStyle = lit ? 'rgba(255,220,140,.9)' : 'rgba(140,140,160,.6)';
    for (const y of [20, 23]) { g.fillRect(ox + 6, y, 1, 2); g.fillRect(ox + 8, y, 2, 1); g.fillRect(ox + 9, y + 1, 1, 1); }
  }
  return c;
}

const fogBases = new Map<string, HTMLCanvasElement>();
function fogBase(w: number, h: number, regionId: string): HTMLCanvasElement {
  const k = `${regionId}:${w}x${h}`;
  let c = fogBases.get(k);
  if (!c) { c = makeMapFog(w, h, [...regionId].reduce((a, ch) => a + ch.charCodeAt(0), 0), pathOfRegion(regionId) === 'forest'); fogBases.set(k, c); }
  return c;
}

/** Soft, dark cloud for an unmapped section: layered blobs with feathered edges. */
function makeMapFog(w: number, h: number, seed: number, mist = false): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  let s = 1234 + seed * 999;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // Hearthwood hides unexplored places under soft morning mist instead of dark cloud
  g.fillStyle = mist ? '#eef0ea' : '#0e0c14'; g.fillRect(24, 24, w - 48, h - 48);
  for (let i = 0; i < 260; i++) {
    const x = rand() * w, y = rand() * h, r = 20 + rand() * 60;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const tone = mist ? (rand() < 0.5 ? '246,244,236' : '226,234,228') : rand() < 0.5 ? '30,26,40' : '46,40,56';
    grad.addColorStop(0, `rgba(${tone},0.9)`); grad.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}

/** short "What is printed?" snippets a boss can attack with (reading the output is the dodge) */
function codeReadsFor(pool: Question[], exclude: Question[]): import('../content/types').McqQuestion[] {
  const skip = new Set(exclude.map(q => q.id));
  const ok = (q: Question): q is import('../content/types').McqQuestion => q.type === 'mcq' && !!q.code && !skip.has(q.id)
    && q.code.split('\n').length <= 7 && q.options.length >= 3 && q.options.every(o => o.length <= 40);
  const own = pool.filter(ok);
  if (own.length >= 8) return own;
  // lands without much code to read borrow Python snippets: old topics coming back, mixed in
  const py = regions.slice(0, 2).flatMap(r => r.quests.flatMap(q => [...q.questions, ...(q.deep ?? [])])).filter(ok);
  return [...own, ...py];
}

/** the "Where to today?" picker shows once per page load (scene restarts after a path switch don't ask again) */
let startPicked = false;
// small badges on the game and path cards
const PILL = 'display:inline-block;padding:1px 7px;border-radius:9px;font-size:11px;font-weight:600;letter-spacing:.02em;margin-right:4px;';
const MATRIX_PILL = PILL + 'background:rgba(111,200,120,.16);color:#8fdc98;border:1px solid rgba(111,200,120,.5);';
const EXPERIMENTAL_PILL = PILL + 'background:rgba(240,170,70,.14);color:#f0b45a;border:1px solid rgba(240,170,70,.5);';
const EXPERIMENTAL_PILL_LIGHT = PILL + 'background:#fbe9c8;color:#8a5a14;border:1px solid #e2b866;';
const LAST_PILL = PILL + 'background:#e8c170;color:#1a1208;';

export class World extends Phaser.Scene {
  s!: SaveState;
  cloud = false;
  grid!: number[][];
  biome!: number[][];
  currentBiome = -1;
  spores = 0;
  fauna?: Fauna;
  wmap!: WorldMap;
  ground!: Phaser.Tilemaps.TilemapLayer;
  chestSprites = new Map<string, Phaser.GameObjects.Sprite>();
  swingCooldown = 0;
  pressed = new Set<string>();
  player!: Phaser.Physics.Arcade.Sprite;
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  interactables: Interactable[] = [];
  campSprites = new Map<string, Phaser.GameObjects.Sprite>();
  poisonWarned = false;
  bannerSprites = new Map<string, Phaser.GameObjects.Image>();
  bossSprites = new Map<string, Phaser.GameObjects.Image>();
  fog?: Phaser.GameObjects.Sprite;
  dropSprite?: Phaser.GameObjects.Image;
  phantomSprites: { sprite: Phaser.GameObjects.Image; ids: string[] }[] = [];
  facing = 'down';
  busy = false;
  autoCooldown = 0;
  portraits: Record<string, string> = {};
  canvases: Record<string, HTMLCanvasElement> = {};

  region!: Region;
  observer = false;
  /** a phantom in someone else's world: like observer (nothing saved, nothing touched) but at walking speed */
  ghost = false;
  coopLayer!: CoopLayer;
  echoes?: EchoLayer;
  riding = false;
  shrineStones = new Map<string, Phaser.GameObjects.Image>();
  npcObjs: Phaser.GameObjects.GameObject[] = [];
  extraLabels: { x: number; y: number; text: string; color: string }[] = [];
  flying = false;
  dragon?: Phaser.GameObjects.Sprite;
  dragonShadow?: Phaser.GameObjects.Ellipse;
  canopy?: Phaser.Tilemaps.TilemapLayer;
  horse?: Phaser.GameObjects.Sprite;
  mule?: Phaser.GameObjects.Sprite;
  muleTrail: { x: number; y: number }[] = [];
  /** the Blueprint Path's pets, trotting behind you */
  pets: { id: PetId; spr: Phaser.GameObjects.Sprite }[] = [];

  constructor() { super('world'); }

  /** save keys for things broken on the map; python-core keeps plain "x,y" so old saves still work */
  bk(x: number, y: number) { return this.region.id === 'python-core' ? key(x, y) : `${this.region.id}:${key(x, y)}`; }
  ownKey(k: string): [number, number] | null {
    const core = this.region.id === 'python-core';
    if (core) return k.includes(':') ? null : (k.split(',').map(Number) as [number, number]);
    const pre = this.region.id + ':';
    return k.startsWith(pre) ? (k.slice(pre.length).split(',').map(Number) as [number, number]) : null;
  }

  create(data?: { region?: string; spawn?: 'east' | 'west' | 'camp' | 'root'; observer?: boolean; ghost?: boolean; pathOpening?: boolean; coopReturn?: { reason: string; embers: number; summary?: unknown } }) {
    // dev builds only: a handle for play-testing from the console (stripped from the production build)
    if (import.meta.env.DEV) (window as unknown as { __world?: World }).__world = this;
    this.s = this.registry.get('state');
    this.knownWeapons = new Set(unlockedWeaponIds(this.s));
    this.ghost = !!data?.ghost && !!coop.session;
    // the lands of the path you walk (a phantom sees its host's path)
    setActivePath(this.ghost ? pathOfRegion(data?.region) : (this.s.path ?? 'python'));
    this.s.visited ??= { [firstRegionId()]: true };
    this.observer = !!data?.observer || this.ghost;
    saving.off = this.observer;
    this.region = regionById(data?.region ?? this.s.region ?? firstRegionId()) ?? regions[0];
    // a save pointing at a land of another path (or a removed one) starts at this path's first land
    if (!this.ghost && !regions.includes(this.region)) this.region = regions[0];
    if (!this.observer) { this.s.region = this.region.id; this.s.visited[this.region.id] = true; }
    if (data?.spawn === 'west') this.s.pos = { x: GATES[1].x + 2, y: GATES[1].y };
    else if (data?.spawn === 'east') this.s.pos = { x: GATES[0].x - 2, y: GATES[0].y };
    else if (data?.spawn === 'camp') this.s.pos = { x: this.camp.x, y: this.camp.y - 1 };
    this.riding = false; this.flying = false; this.dragon = undefined; this.dragonShadow = undefined; this.canopy = undefined; this.horse = undefined; this.mule = undefined; this.muleTrail = [];
    this.interactables = [];
    this.campSprites.clear(); this.bannerSprites.clear(); this.bossSprites.clear();
    this.phantomSprites = []; this.fog = undefined; this.dropSprite = undefined; this.busy = false;
    this.chestSprites.clear();
    this.gateObjs = [];
    this.emberGlow = undefined;
    this.liftPlaced = false; this.liftSparks = undefined; this.decoysDrawn = false;
    this.labels = [];
    this.cloud = this.registry.get('cloud');
    this.makeTextures();
    this.wmap = buildMap(this.region);
    // arriving through the roots: you climb out of this land's hidden way, and it stays open behind you
    if (data?.spawn === 'root' && this.wmap.lift) {
      const lf = this.wmap.lift;
      if (!this.observer && !this.s.broken.includes(this.bk(lf.x, lf.y))) this.s.broken.push(this.bk(lf.x, lf.y));
    }
    this.grid = this.wmap.grid;
    // apply what the player already broke
    for (const k of this.s.broken) {
      const own = this.ownKey(k); if (!own) continue;
      const [x, y] = own;
      const t = this.grid[y]?.[x];
      if (t === A.T.ROCK_CRACKED) this.grid[y][x] = A.T.RUBBLE;
      else if (t === A.T.TREE_DEAD || t === A.T.TREE || t === A.T.TREE2) this.grid[y][x] = A.T.STUMP;
    }
    const lf = this.wmap.lift;
    if (lf && this.s.broken.includes(this.bk(lf.x, lf.y))) this.grid[lf.y][lf.x] = A.T.STONE;
    for (const k of this.s.cutBushes) {
      const own = this.ownKey(k); if (!own) continue;
      const [x, y] = own;
      if (this.grid[y]?.[x] === A.T.BUSH) this.grid[y][x] = A.T.GRASS2;
    }

    // render data: each tile is offset into its biome's tile strip
    this.biome = this.grid.map((row, y) => row.map((_, x) => biomeOf(this.region, x, y)));
    const render = this.grid.map((row, y) => row.map((t, x) => this.tileFor(t, x, y)));
    const map = this.make.tilemap({ data: render, tileWidth: TS, tileHeight: TS });
    const tiles = map.addTilesetImage('tiles', 'tiles', TS, TS, 0, 0)!;
    const ground = map.createLayer(0, tiles, 0, 0)!;
    this.ground = ground;
    ground.setCollision(A.BIOMES.flatMap((_, b) => A.BLOCKED.map(t => t + b * A.TILE_COUNT)));

    if (!this.anims.exists('fire')) this.anims.create({ key: 'fire', frames: [{ key: 'campfire', frame: '0' }, { key: 'campfire', frame: '1' }], frameRate: 4, repeat: -1 });
    if (!this.anims.exists('slash')) this.anims.create({ key: 'slash', frames: [0, 1, 2].map(i => ({ key: 'slash', frame: String(i) })), frameRate: 24 });
    if (!this.anims.exists('fog')) this.anims.create({ key: 'fog', frames: [{ key: 'fog', frame: '0' }, { key: 'fog', frame: '1' }], frameRate: 3, repeat: -1 });
    for (const [dir, a, b] of [['down', 0, 1], ['up', 2, 3], ['right', 4, 5], ['left', 6, 7]] as const)
      if (!this.anims.exists('walk-' + dir)) this.anims.create({ key: 'walk-' + dir, frames: [a, b, a + 8, b + 8].map(f => ({ key: 'hero', frame: String(f) })), frameRate: 8, repeat: -1 });

    this.placeWorld();

    if (data?.spawn === 'root' && this.wmap.lift) {
      // step out next to the hidden way
      const lf = this.wmap.lift;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]
        .map(([dx, dy]) => ({ x: lf.x + dx, y: lf.y + dy })).find(p => !isBlocked(this.grid, p.x, p.y));
      if (near) this.s.pos = near;
    }
    const start = isBlocked(this.grid, this.s.pos.x, this.s.pos.y) ? { x: this.camp.x, y: this.camp.y - 1 } : this.s.pos;
    this.player = this.physics.add.sprite(start.x * TS + 8, start.y * TS + 8, 'hero', '0');
    this.player.setSize(10, 7).setCollideWorldBounds(true);
    this.liftHero(0);
    this.physics.world.setBounds(0, 0, MAP_W * TS, MAP_H * TS);
    this.physics.add.collider(this.player, ground);
    if (this.observer && !this.ghost) (this.player.body as Phaser.Physics.Arcade.Body).checkCollision.none = true;
    this.makeCompanions();
    this.makeCanopy();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W * TS, MAP_H * TS);
    cam.startFollow(this.player, true, 0.15, 0.15);
    cam.setRoundPixels(true);
    this.fitZoom();
    // the scale manager outlives the scene: drop this listener on restart or it piles up
    const onResize = () => this.fitZoom();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => this.scale.off('resize', onResize));

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,E,UP,DOWN,LEFT,RIGHT,ENTER,ESC,SPACE,C', false) as any;

    checkGear(this.s); // grants the starting cape and anything already earned
    this.updateLook();
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => { if (!isOpen()) this.setZoom(this.zoomLevel * (dy > 0 ? 0.88 : 1.12)); });
    const zoomKeys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isOpen() || this.busy) return;
      if (e.key === '+' || e.key === '=') this.setZoom(this.zoomLevel * 1.25);
      else if (e.key === '-' || e.key === '_') this.setZoom(this.zoomLevel / 1.25);
      else if (e.key.toLowerCase() === 'm') this.toggleMap();
      else if (e.key.toLowerCase() === 'l') this.toggleLabels();
      else if (e.key.toLowerCase() === 'p') this.coliseum();
    };
    window.addEventListener('keydown', zoomKeys);
    // action keys as flags, so very quick taps are never missed
    const actionKeys = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented || isOpen() || this.busy) return;
      const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
      if (['e', 'enter', 'space', 'c', 'escape', 'h', 'f'].includes(k)) { this.pressed.add(k); if (k === 'space') e.preventDefault(); }
    };
    window.addEventListener('keydown', actionKeys);
    this.events.once('shutdown', () => { window.removeEventListener('keydown', zoomKeys); window.removeEventListener('keydown', actionKeys); });
    this.zoomControls();
    mountTouch({ onPinch: f => { if (!isOpen() && !this.busy) this.setZoom(this.zoomLevel * f); } });
    this.buildHud();
    this.observerUi();
    this.spawnPhantoms();
    this.coopLayer = new CoopLayer(this);
    this.echoes = new EchoLayer(this);
    if (data?.coopReturn) { const r = data.coopReturn; this.time.delayedCall(600, () => this.guard(() => this.coopLayer.returned(r))); }
    this.time.addEvent({ delay: 30000, loop: true, callback: () => { if (!this.busy && !isOpen()) this.spawnPhantoms(); } });
    this.time.addEvent({ delay: 2200, loop: true, callback: () => this.wanderPhantoms() });

    if (this.ghost) { /* the co-op layer shows "<host>'s world" */ }
    else if (this.observer) this.areaTitle('Observer', this.region.name);
    else if (!this.s.seenIntro) { startPicked = true; this.intro(); }
    else if (!startPicked && !data?.pathOpening && !data?.coopReturn) { startPicked = true; this.time.delayedCall(250, () => this.startPick()); }
    else if (data?.pathOpening && (this.s.path ?? 'python') === 'angular') this.time.delayedCall(300, () => this.guard(() => this.angularOpening()));
    else if (data?.pathOpening && this.s.path === 'forest') this.time.delayedCall(300, () => this.guard(() => this.forestOpening()));
    else if (data?.pathOpening && this.s.path === 'llm') this.time.delayedCall(300, () => this.guard(() => this.llmOpening()));
    else if (data?.pathOpening && this.s.path === 'sd') this.time.delayedCall(300, () => this.guard(() => this.sdOpening()));
    else if (this.region.id !== 'python-core' && data?.spawn) this.areaTitle(this.region.name, this.region.tagline ?? '');
  }

  // ---------- textures ----------
  makeTextures() {
    const add = (key: string, c: HTMLCanvasElement, frameW?: number) => {
      if (this.textures.exists(key)) { this.canvases[key] = this.textures.get(key).getSourceImage() as HTMLCanvasElement; return; }
      this.canvases[key] = c;
      const tex = this.textures.addCanvas(key, c)!;
      if (frameW) for (let i = 0; i < c.width / frameW; i++) tex.add(String(i), 0, i * frameW, 0, frameW, c.height);
    };
    add('tiles', A.makeTileset());
    add('hero', heroCanvas(), HF);
    for (const k of Object.keys(A.ENEMIES) as (keyof typeof A.ENEMIES)[]) add('enemy-' + k, A.makeEnemy(k));
    // Hearthwood's camp creatures: the first frame of a monster sheet, at 16 px
    for (const r of regions) for (const q of r.quests) if (q.critter && !this.textures.exists('enemy-c-' + q.critter)) {
      const img = sheetImage('mon:' + q.critter); if (!img) continue;
      const c = document.createElement('canvas'); c.width = 16; c.height = 16;
      const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 16, 16, 0, 0, 16, 16);
      add('enemy-c-' + q.critter, c);
    }
    add('campfire', A.makeCampfire(), 16);
    add('anvil', A.makeAnvil());
    add('phantom', A.makePhantom());
    add('note', makeNote());
    add('burrow-door', makeBurrowDoor());
    add('help-heart', makeHeartBadge());
    add('help-flowers', makeFlowerRing());
    add('help-muddle', makeMuddle());
    for (const n of [1, 2, 3]) add('help-stars-' + n, makeStarRow(n));
    add('drop', A.makeEmbersDrop());
    add('banner', A.makeBanner());
    add('sign', A.makeSign());
    add('fog', A.makeFog(), 16);
    add('sealed', A.makeSealedGate());
    add('boss-serpent', A.makeSerpentBoss());
    add('boss-hoarder', A.makeHoarderBoss());
    for (const r of regions) for (const b of r.bosses) if (!this.textures.exists('boss-' + b.sprite) && !['serpent', 'hoarder'].includes(b.sprite)) add('boss-' + b.sprite, A.makeBoss(b.sprite));
    add('horse', A.makeHorse(), 24);
    // the Blueprint Path: its car (three tiers) and the pets small bosses leave behind
    for (const t of [0, 1, 2]) add('car-' + t, makeCar(t), 24);
    for (const id of PET_IDS) add(id, makePetStrip(id), 16);
    add('dragon', A.makeDragonMount(), 32);
    add('shrine', A.makeShrine(), 16);
    add('bubble', A.makeBubble());
    add('lift', A.makeLift());
    add('hidden-way', A.makeHiddenWay());
    for (const sp of SECRET_PLACES) if (!this.textures.exists('boss-' + sp.boss.sprite)) add('boss-' + sp.boss.sprite, A.makeBoss(sp.boss.sprite));
    if (!this.textures.exists('boss-spirit-stag')) add('boss-spirit-stag', A.makeBoss('spirit-stag'));
    add('waygate', A.makeWayGate());
    add('chest', A.makeChest(), 16);
    add('stele', makeStele(), 16);
    add('grounds', A.makeProvingGrounds());
    add('animals', A.makeAnimals(), 16);
    add('slash', A.makeSlash(), 16);
    for (const g of GEAR) { const c = makeGearStrip(g.id); if (c) add('gear-' + g.id, c, HF); const n = makeGearStrip(g.id, 'angular'); if (n) add('gear-ng-' + g.id, n, HF); }
    if (!this.textures.exists('dragon-ng')) add('dragon-ng', A.makeDragonMount(true), 32);
    if (!this.textures.exists('dragon-ai')) add('dragon-ai', makeGlidecar(), 32);
    if (!this.textures.exists('dragon-fw')) add('dragon-fw', makeGoose(), 32);
    const p = (key: string, w: number, scale: number) => toDataUrl(this.canvases[key], 0, 0, w, w, scale);
    this.portraits = {
      hero: p('hero', HF, 3),
      snake: p('enemy-snake', 16, 6), imp: p('enemy-imp', 16, 6), golem: p('enemy-golem', 16, 6), slime: p('enemy-slime', 16, 6), wizard: p('enemy-wizard', 16, 6),
      phantom: p('phantom', 16, 6), serpent: p('boss-serpent', 48, 3), hoarder: p('boss-hoarder', 48, 3),
      mimic: toDataUrl(this.canvases['chest'], 32, 0, 16, 16, 6),
    };
  }

  tileFor(t: number, x: number, y: number) {
    // the boss arena keeps its own stone; everything else takes the biome's colours
    return t + (this.biome[y]?.[x] ?? 0) * A.TILE_COUNT;
  }

  sceneFor(x: number, y: number): SceneKind {
    if (this.region.scene) return this.region.scene as SceneKind;
    return (['forest', 'autumn', 'rot', 'mist'] as const)[this.biome[y]?.[x] ?? 0];
  }

  biomeTick(dt: number) {
    const b = this.biome[this.s.pos.y]?.[this.s.pos.x] ?? 0;
    if (b !== this.currentBiome) {
      const first = this.currentBiome === -1;
      this.currentBiome = b;
      const tint = document.getElementById('biomeTint');
      if (tint) tint.className = 'b' + b;
      if (!first && b < 4) this.areaTitle(BIOME_INFO[b].name, BIOME_INFO[b].sub);
    }
    // drifting spores / ash in the harsh lands that are on screen
    this.spores -= dt;
    if (this.spores > 0) return;
    this.spores = 70;
    const v = this.cameras.main.worldView;
    for (let i = 0; i < 2; i++) {
      const x = v.x + Math.random() * v.width, y = v.y + Math.random() * v.height;
      const bb = this.biome[Math.floor(y / TS)]?.[Math.floor(x / TS)] ?? 0;
      const fx = PARTICLES[bb];
      if (!fx || Math.random() > fx.chance) continue;
      const col = fx.colors[Math.floor(Math.random() * fx.colors.length)];
      const p = this.add.rectangle(x, y, fx.w, fx.h, col).setDepth(15000).setAlpha(0);
      const drift = { x: x + fx.dx[0] + Math.random() * fx.dx[1], y: y + fx.dy[0] + Math.random() * fx.dy[1] };
      this.tweens.add({ targets: p, alpha: { from: 0, to: fx.alpha }, duration: 500, yoyo: true, hold: fx.hold });
      this.tweens.add({ targets: p, ...drift, duration: fx.ms, onComplete: () => p.destroy() });
    }
  }

  syncMapMarker() { if (this.mapMarker && this.player) this.mapMarker.setPosition(this.player.x, this.player.y); }

  areaTitle(name: string, sub: string) {
    document.getElementById('areaTitle')?.remove();
    const el = document.createElement('div');
    el.id = 'areaTitle';
    el.innerHTML = `<div class="at-name">${esc(name)}</div><div class="at-sub">${esc(sub)}</div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  art(key: string, size = 16) { return { img: this.canvases[key], sx: 0, sy: 0, w: size, h: size }; }
  heroArt() {
    // Pythonborne's classic hero is 16 px inside the 24 px frame: crop it so the arena draws it at the old size (and the sword lines up)
    if (this.s.path !== 'forest') return [{ img: this.canvases['hero'], sx: 2 * HF + (HF - 16) / 2, sy: HF - 16, w: 16, h: 16 }];
    return [{ img: this.canvases['hero'], sx: 2 * HF, sy: 0, w: HF, h: HF }];
  }

  /** Re-draws the hero sprite strip with the current look + gear (map, arena and previews all use it). */
  updateLook() {
    if (this.player) this.syncMule();
    const layers = LAYER_ORDER.filter(l => this.s.gear[l.id] && !this.s.hiddenGear?.[l.id] && this.canvases[gearTex(l.id)])
      .map(l => ({ canvas: this.canvases[gearTex(l.id)], behindSide: l.behindSide, offhand: l.offhand }));
    if (this.s.path === 'forest') drawCritterStrip(this.canvases['hero'], this.s.critter ?? 'fox', scarfColour(this.s));
    else composeHero(this.canvases['hero'], currentLook(this.s), layers, { gear: Object.keys(this.s.gear ?? {}).filter(id => this.s.gear[id] && !this.s.hiddenGear?.[id]), path: this.s.path ?? 'python' });
    (this.textures.get('hero') as Phaser.Textures.CanvasTexture).refresh();
  }

  openCharacterScreen() {
    this.guard(() => openCharacter(this.s, () => this.canvases['hero'], () => this.updateLook()));
  }

  /** weapon arts already announced this session (game/weapons.ts) */
  knownWeapons = new Set<string>();
  /** a new weapon art became yours (a boss fell, the forge reached +3, the finale): say so, once */
  async announceWeapons() {
    if (cosy() || this.observer) return;
    const fresh = pathWeapons().filter(w => weaponUnlocked(this.s, w) && !this.knownWeapons.has(w.id));
    for (const w of fresh) {
      this.knownWeapons.add(w.id);
      const take = await dialog(`<div style="text-align:center"><img src="${weaponIcon(w, 5)}" width="80" height="80" alt="" style="image-rendering:pixelated"></div>
        <div class="title" style="text-align:center">New weapon: ${esc(w.name)}</div>
        <p style="line-height:1.6;text-align:center">${esc(w.desc)}</p>
        <p class="meta" style="text-align:center">${w.magic ? 'A magical weapon: your swing becomes a spell.' : 'Your swing changes with it.'} Switch weapons any time in the Character screen (C).</p>`,
        [{ label: 'Wield it', value: 'wield', primary: true, key: 'Enter' }, { label: 'Keep my weapon', value: 'keep', key: 'Escape' }]);
      if (take === 'wield') { this.s.look = { ...currentLook(this.s), weapon: w.id }; saveState(this.s); }
    }
  }

  async awardGear() {
    const earned = checkGear(this.s);
    if (!earned.length) { await this.announceWeapons(); return; }
    if (earned.some(g => g.id === 'py-hat')) this.s.look = { ...currentLook(this.s), head: 'py-hat' };
    this.updateLook();
    saveState(this.s, true);
    this.keyBar();
    for (const g of earned) await this.showGear(g);
    await this.announceWeapons();
  }

  gearPreview(id?: string): string {
    const [c, ctx] = (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 96; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; return [c, x] as const; })();
    if (id && (PET_IDS as string[]).includes(id)) ctx.drawImage(petCanvas(id as PetId), 0, 0, 16, 16, 0, 0, 96, 96);
    else if (id === 'steed' && activePath() === 'sd') ctx.drawImage(makeCar(this.carTier()), 0, 0, 24, 24, 0, 0, 96, 96);
    else ctx.drawImage(this.canvases['hero'], 0, 0, HF, HF, 0, 0, 96, 96);
    return c.toDataURL();
  }

  async showGear(g: GearDef) {
    await dialog(`<div class="subtitle" style="margin-bottom:2px">${activePath() === 'sd' ? 'The Blueprint Path' : activePath() === 'llm' ? 'The Neon Path' : cosy() ? 'Satchel of the Engineer' : 'Path of the Full-Stack'} · new gear</div>
      <div class="row" style="gap:18px;align-items:center;flex-wrap:nowrap">
        <img src="${this.gearPreview(g.id)}" width="96" height="96" style="image-rendering:pixelated;flex:none" alt="">
        <div><div class="title">${esc(g.name)}</div>
        <p style="line-height:1.55;margin:6px 0">${esc(g.lore)}</p>
        <p class="gold" style="margin:0">${esc(g.effect)}</p></div>
      </div>`, [{ label: 'Equip', value: 'ok', primary: true, key: 'Enter' }]);
  }

  fitZoom() {
    const { width, height } = this.scale;
    const z = Phaser.Math.Clamp(Math.floor(Math.min(width / (TS * 18), height / (TS * 11))), 2, 5);
    this.setZoom(this.zoomLevel || z);
  }

  // ---------- world objects ----------
  placeWorld() {
    const region = this.region;
    const at = (x: number, y: number) => ({ x: x * TS + 8, y: y * TS + 8 });

    // campfire
    const cf = at(this.camp.x, this.camp.y);
    this.add.sprite(cf.x, cf.y, 'campfire', '0').play('fire').setDepth(cf.y);
    this.drawEmber(cf.x, cf.y);
    this.interactables.push({ kind: 'campfire', x: this.camp.x, y: this.camp.y, radius: 1.7, label: () => cosy() ? 'Rest at the hearth' : 'Rest at the campfire', act: () => this.rest() });
    this.placeHerald();
    if (cosy()) this.placeBurrowDoor();

    for (const q of region.quests) {
      const p = at(q.x, q.y);
      const spr = this.add.sprite(p.x, p.y, 'enemy-' + campSprite(q)).setDepth(p.y);
      if (region.id !== 'python-core' && !q.critter) spr.setTint(REGION_TINT[region.theme ?? 0] ?? 0xffffff);
      this.tweens.add({ targets: spr, y: p.y - 1.5, duration: 700 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.campSprites.set(q.id, spr);
      this.interactables.push({ kind: 'quest', x: q.x, y: q.y, radius: 1.7, data: q,
        label: () => `${q.enemy} · ${q.topic}${this.s.quests[q.id]?.cleared ? (cosy() ? ` (helped${this.s.helpStars?.[q.id] ? ' ' + starText(this.s.helpStars[q.id]) : ''})` : ' (felled)') : ''}`,
        act: () => this.startQuest(q) });
    }
    this.refreshBanners();

    this.placeExtras();
    this.placeLift();
    // saves that beat the first camp before Iterath carried gifts get them now
    if (region.id === regions[0].id && !this.observer && this.s.quests[wizardFor(this.s.path).camp]?.cleared && !(this.s.keyItems?.pyre && this.s.keyItems?.mirror))
      this.time.delayedCall(1800, () => this.guard(() => this.wizardGifts(true)));
    this.placeSteles();
    this.buildMapFog();

    for (const f of region.forges) {
      const p = at(f.x, f.y);
      this.add.image(p.x, p.y, 'anvil').setDepth(p.y);
      this.interactables.push({ kind: 'forge', x: f.x, y: f.y, radius: 1.7, label: () => `${f.name} · write real ${f.challenges.every(c => c.lang === 'js') ? 'JavaScript' : 'Python'}`, act: () => this.forge(f) });
    }

    for (const b of region.bosses) {
      const p = at(b.x, b.y);
      const img = this.add.image(p.x, p.y - 8, 'boss-' + b.sprite).setDepth(p.y + 8);
      this.tweens.add({ targets: img, scaleY: 1.04, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.bossSprites.set(b.id, img);
      if (b.field) {
        this.interactables.push({ kind: 'boss', x: b.x, y: b.y, radius: 2.6, data: b, label: () => `${b.name}, ${b.title} (field boss)`, act: () => this.startBoss(b) });
      } else {
        const g = at(GATE.x, GATE.y);
        this.fog = this.add.sprite(g.x, g.y, 'fog', '0').play('fog').setDepth(g.y + 1).setAlpha(0.9);
        this.interactables.push({ kind: 'fog', x: GATE.x, y: GATE.y, radius: 0.9, auto: true, data: b, label: () => 'Fog wall', act: () => this.startBoss(b) });
      }
      if (this.s.bosses[b.id]?.defeated) this.markBossDefeated(b);
    }

    this.placeGates();

    // welcome sign near camp
    const sp = at(this.camp.x - 2, this.camp.y - 1);
    this.add.image(sp.x, sp.y, 'sign').setDepth(sp.y);
    this.interactables.push({ kind: 'sign', x: this.camp.x - 2, y: this.camp.y - 1, radius: 1.5, label: () => 'Read the sign',
      act: () => {
        const el = layer(`<div class="panel" style="max-width:640px"><div class="sign-body"></div></div>`);
        const close = () => { window.removeEventListener('keydown', k, true); closeLayer(el); };
        const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
        window.addEventListener('keydown', k, true);
        help(el.querySelector('.sign-body') as HTMLElement, close, this.s);
      } });

    // Proving Grounds: survival arenas, one per topic
    const pg = at(PROVING.x, PROVING.y);
    this.add.image(pg.x, pg.y - 6, 'grounds').setDepth(pg.y + 4);
    // the coliseum is a building now: walk around it, talk at its gate
    const wall = this.add.zone(pg.x, pg.y - 6, 50, 30);
    this.physics.add.existing(wall, true);
    this.time.delayedCall(0, () => { if (!this.observer && this.player) this.physics.add.collider(this.player, wall); });
    this.interactables.push({ kind: 'sign', x: PROVING.x, y: PROVING.y + 1, radius: 2.4, label: () => 'The Coliseum · duels and the Proving Tower', act: () => this.provingGrounds() });

    this.refreshDrop();
    for (const c of this.wmap.chests) this.placeChest(c);
    // Lantern of Coverage: hollow trees glitter
    if (this.s.gear['lantern']) for (const k of this.wmap.secret) {
      const [x, y] = k.split(',').map(Number);
      if (this.s.broken.includes(this.bk(x, y))) continue;
      const g = this.add.rectangle(x * TS + 6 + Math.random() * 4, y * TS + 4 + Math.random() * 6, 1, 1, 0xfff4a0).setDepth(y * TS + 20);
      this.tweens.add({ targets: g, alpha: { from: 0.1, to: 1 }, duration: 500 + Math.random() * 500, yoyo: true, repeat: -1 });
    }
    this.buildLabels();
    // poison lakes bubble
    const poison: [number, number][] = [];
    this.grid.forEach((row, y) => row.forEach((t, x) => { if (t === A.T.POISON) poison.push([x, y]); }));
    if (poison.length) this.time.addEvent({ delay: 260, loop: true, callback: () => {
      const v = this.cameras.main.worldView;
      const vis = poison.filter(([x, y]) => x * TS >= v.x - TS && x * TS <= v.right && y * TS >= v.y - TS && y * TS <= v.bottom);
      if (!vis.length) return;
      const [x, y] = vis[Math.floor(Math.random() * vis.length)];
      const b = this.add.circle(x * TS + 3 + Math.random() * 10, y * TS + 4 + Math.random() * 9, 1.2, 0xd870c0).setDepth(y * TS + 1).setStrokeStyle(0.6, 0x3e1438);
      this.tweens.add({ targets: b, y: b.y - 3, scale: 1.6, duration: 700, onComplete: () => { b.setFillStyle(0xffb0f0); this.tweens.add({ targets: b, alpha: 0, scale: 2.2, duration: 160, onComplete: () => b.destroy() }); } });
    } });
    const avoid = [...region.quests, ...region.bosses, ...region.forges, this.camp, PROVING, GATE, ...GATES, ...this.wmap.chests];
    this.fauna = new Fauna(this, this.grid, this.biome, avoid);
  }

  /** index-neighbour regions; the east gate opens once this region's great enemy falls */
  gateInfo(dir: number) {
    const i = regions.indexOf(this.region);
    const target = regions[i + dir];
    const main = this.region.bosses.find(b => !b.field);
    const open = !!target && (dir < 0 || this.observer || !main || !!this.s.bosses[main.id]?.defeated);
    return { target, main, open };
  }

  get camp() { return campfireOf(this.region?.id ?? 'python-core'); }
  gateObjs: Phaser.GameObjects.GameObject[] = [];
  placeGates() {
    // placeGates runs again when a boss falls: clear the old (sealed) gate first, or its invisible
    // blocker and its "sealed" prompt would keep you out of the newly opened gate
    for (const o of this.gateObjs) o.destroy();
    this.gateObjs = [];
    this.interactables = this.interactables.filter(i => i.data !== 'gate');
    const at = (x: number, y: number) => ({ x: x * TS + 8, y: y * TS + 8 });
    for (const g of GATES) {
      const p = at(g.x, g.y);
      const { target, main, open } = this.gateInfo(g.dir);
      if (open && target) {
        const img = this.add.image(p.x, p.y, 'waygate').setDepth(p.y);
        this.gateObjs.push(img);
        this.tweens.add({ targets: img, alpha: 0.7, duration: 900, yoyo: true, repeat: -1 });
        this.interactables.push({ kind: 'sign', data: 'gate', x: g.x, y: g.y, radius: 1.6, label: () => `${g.dir > 0 ? 'East' : 'West'}: travel to ${target.name}`,
          act: () => this.travel(target.id, g.dir > 0 ? 'west' : 'east') });
        continue;
      }
      this.gateObjs.push(this.add.image(p.x, p.y, 'sealed').setDepth(p.y));
      const blocker = this.physics.add.staticImage(p.x, p.y, 'sealed').setVisible(false);
      this.gateObjs.push(blocker);
      this.time.delayedCall(0, () => { if (!this.observer && blocker.active) this.gateObjs.push(this.physics.add.collider(this.player, blocker) as unknown as Phaser.GameObjects.GameObject); });
      const ng = activePath() === 'angular', ai = activePath() === 'llm', fw = activePath() === 'forest';
      const title = target ? target.name : g.dir < 0 ? (fw ? 'The Edge of the Wood' : ai ? 'The Flooded Underpass' : ng ? 'The Ward\'s Last Lamp' : 'The Cradle\'s Edge') : (fw ? 'The Road Beyond the Hills' : ai ? 'The Last Skyway' : ng ? 'The Waking Moon' : 'The Throne of the Full Stack');
      const text = target && main
        ? `<p>Fell <b class="gold">${esc(main.name)}</b> and this gate will open onto ${esc(target.name)}.</p>`
        : g.dir < 0 ? (fw ? '<p>Beyond the last tree there is only the big wide world. It will still be there when you are ready.</p>' : ai ? '<p>The underpass is flooded to the ceiling. Every Tracer\'s first night began on this side of it.</p>' : ng ? '<p>Beyond the last lamp there is only the night every hunter wakes from.</p>' : '<p>Nothing lies west of where every Pythonista begins.</p>')
        : '<p>You stand at the edge of everything this world teaches. Beyond is real work: build something.</p>';
      this.interactables.push({ kind: 'sealed', data: 'gate', x: g.x, y: g.y, radius: 1.7, label: () => `Sealed: ${title}`,
        act: () => { dialog(`<div class="title">${esc(title)}</div><div class="subtitle">The way is sealed.</div>${text}`, [{ label: 'Leave', value: 'ok', primary: true, key: 'Enter' }]); } });
    }
  }

  travel(regionId: string, spawn: 'east' | 'west' | 'camp' | 'root') {
    if (this.ghost) return;
    // leaving the land ends co-op here: the flame goes out, a summoned phantom goes home
    if (coop.session?.role === 'host') coop.leave();
    coop.extinguish(); coop.lowerMirror();
    if (!this.observer) saveState(this.s, true);
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.busy = true;
    this.time.delayedCall(360, () => this.scene.restart({ region: regionId, spawn, observer: this.observer }));
  }

  // ---------- companions: steed & pack mule ----------
  makeCompanions() {
    for (const [dir, a, b] of [['down', 0, 1], ['up', 2, 3], ['right', 4, 5], ['left', 6, 7]] as const)
      if (!this.anims.exists('horse-' + dir)) this.anims.create({ key: 'horse-' + dir, frames: [{ key: 'horse', frame: String(a) }, { key: 'horse', frame: String(b) }], frameRate: 9, repeat: -1 });
    this.syncMule();
  }
  /** the mule follows you unless you left it at camp (Character screen) */
  syncMule() {
    const want = !!this.s.gear['pack-mule'] && !this.s.hiddenGear?.['pack-mule'];
    if (want && !this.mule && this.player) { this.mule = this.add.sprite(this.player.x - 12, this.player.y, 'animals', '8'); if (activePath() === 'angular') this.mule.setTint(0x8a8296); else if (activePath() === 'llm') this.mule.setTint(0x8af0ff); else if (activePath() === 'forest') this.mule.setTint(0xb8d890); this.muleTrail = []; }
    if (!want && this.mule) { this.mule.destroy(); this.mule = undefined; this.muleTrail = []; }
    // pets (Blueprint Path): every pet you won follows you, unless you left it at camp
    const pets = PET_IDS.filter(id => !!this.s.gear[id] && !this.s.hiddenGear?.[id] && activePath() === 'sd');
    for (const p of this.pets.filter(p => !pets.includes(p.id))) p.spr.destroy();
    this.pets = this.pets.filter(p => pets.includes(p.id));
    for (const id of pets) if (!this.pets.some(p => p.id === id) && this.player) this.pets.push({ id, spr: this.add.sprite(this.player.x - 10, this.player.y + 4, id, '0') });
  }
  /** the car's tier: one step better for every great enemy of this path you have felled (Blueprint Path) */
  carTier() { return Math.max(0, Math.min(2, pathMainBosses().filter(id => this.s.bosses[id]?.defeated).length - 1)); }

  /**
   * The hero frame has the feet on its bottom row; the sprite's position is a point just above
   * the feet, where the 10x7 collision box starts. `lift` raises the picture (riding, flying)
   * without moving the box.
   */
  liftHero(lift: number) {
    this.player.setOrigin(0.5, HERO_ORIGIN_Y + lift / HF).setOffset(HF / 2 - 5, HF * HERO_ORIGIN_Y + 1 + lift);
  }

  toggleRide() {
    const m = MOUNTS[activePath()].ride, def = gearList().find(g => g.id === 'steed')!;
    if (!this.s.gear['steed']) { toast(m.none, 4200); return; }
    this.riding = !this.riding;
    if (this.riding) {
      const car = activePath() === 'sd';
      this.horse = this.add.sprite(this.player.x, this.player.y, car ? 'car-' + this.carTier() : 'horse', '0');
      if (activePath() === 'angular') this.horse.setTint(0x6a6278); else if (activePath() === 'llm') this.horse.setTint(0x9ae8ff);
      this.liftHero(6);
      toast(`${mountLine(m.start, car ? CAR_TIERS[this.carTier()].name : def.name)} (${isTouch ? m.icon : 'H'} to ${m.stop})`, 2000);
    } else {
      this.horse?.destroy(); this.horse = undefined;
      this.liftHero(0);
    }
    this.keyBar();
  }

  companionTick(moving: boolean) {
    if (this.dragon) {
      const bob = Math.round(Math.sin(this.time.now / 260));
      this.dragon.setPosition(this.player.x, this.player.y - 14 + bob).setDepth(15000);
      this.player.setDepth(15001);
      this.dragonShadow?.setPosition(this.player.x, this.player.y + 6).setDepth(this.player.y - 1);
      const f = { down: 0, up: 2, right: 4, left: 6 }[this.facing]! + (Math.floor(this.time.now / (moving ? 140 : 260)) % 2);
      this.dragon.setFrame(String(f));
    }
    if (this.horse) {
      this.horse.setPosition(this.player.x, this.player.y - 6 + 3).setDepth(this.player.depth + 0.5); // in front of the rider's legs
      const base = { down: 0, up: 2, right: 4, left: 6 }[this.facing]!;
      if (this.horse.texture.key.startsWith('car-')) this.horse.setFrame(String(base + (moving ? Math.floor(this.time.now / 120) % 2 : 0)));
      else if (moving) this.horse.anims.play('horse-' + this.facing, true);
      else { this.horse.anims.stop(); this.horse.setFrame(String(base)); }
    }
    // pets: each follows a little further back along your trail
    if (this.pets.length) {
      if (!this.mule) {
        const last = this.muleTrail[this.muleTrail.length - 1];
        if (!last || Math.hypot(last.x - this.player.x, last.y - this.player.y) > 2) this.muleTrail.push({ x: this.player.x, y: this.player.y });
      }
      const keep = 10 + (this.pets.length + 1) * 8;
      while (this.muleTrail.length > keep + (this.mule ? 10 : 0)) this.muleTrail.shift();
      this.pets.forEach((p, i) => {
        const t = this.muleTrail[Math.max(0, this.muleTrail.length - 1 - (i + 1) * 8 - (this.mule ? 8 : 0))];
        if (!t) return;
        p.spr.setFlipX(t.x > p.spr.x + 0.5 ? false : t.x < p.spr.x - 0.5 ? true : p.spr.flipX);
        p.spr.setPosition(t.x, t.y + 2);
        p.spr.setFrame(Math.floor(this.time.now / 220 + i) % 2 ? '1' : '0');
        p.spr.setDepth(p.spr.y);
      });
    }
    if (this.mule) {
      const last = this.muleTrail[this.muleTrail.length - 1];
      if (!last || Math.hypot(last.x - this.player.x, last.y - this.player.y) > 2) this.muleTrail.push({ x: this.player.x, y: this.player.y });
      if (this.muleTrail.length > 10) {
        const t = this.pets.length ? this.muleTrail[this.muleTrail.length - 11] : this.muleTrail.shift()!;
        this.mule.setFlipX(t.x > this.mule.x);
        this.mule.setPosition(t.x, t.y);
        this.mule.setFrame(Math.floor(this.time.now / 200) % 2 ? '9' : '8');
      }
      this.mule.setDepth(this.mule.y);
    }
  }

  // ---------- shrines (mini-games) and wanderers (NPC quests) ----------
  sheetTex(key: string, id: string): boolean {
    if (this.textures.exists(key)) return true;
    const img = sheetImage(id);
    if (!img) return false;
    this.textures.addSpriteSheet(key, img, { frameWidth: 16, frameHeight: 16 });
    return true;
  }

  placeExtras() {
    this.shrineStones.clear(); this.extraLabels = [];
    const spots = [...this.wmap.extras].sort((a, b) => Math.hypot(a.x - this.camp.x, a.y - this.camp.y) - Math.hypot(b.x - this.camp.x, b.y - this.camp.y));
    const npc = NPCS.find(n => n.region === this.region.id);
    const games = MINIGAMES.filter(g => g.region === this.region.id);
    const npcSpot = npc ? spots.shift() : undefined;
    games.forEach((g, i) => { const sp = spots[i]; if (sp) this.placeShrine(g, sp); });
    if (npc && npcSpot) { this.npcSpot = npcSpot; this.placeNpc(npc); }
  }
  npcSpot?: { x: number; y: number };

  placeShrine(g: MiniGame, sp: { x: number; y: number }) {
    const px = sp.x * TS + 8, py = sp.y * TS + 8;
    const medal = this.s.minis[g.id]?.medal ?? 0;
    const stone = this.add.image(px - 6, py - 2, 'shrine', String(medal)).setDepth(py - 2);
    this.shrineStones.set(g.id, stone);
    const glow = this.add.circle(px - 6, py - 6, 9, [0xb07ad8, 0xe0a070, 0xe0e4f0, 0xffe060][medal], 0.18).setDepth(py - 3);
    this.tweens.add({ targets: glow, alpha: 0.05, duration: 1200, yoyo: true, repeat: -1 });
    const key = 'mon-' + g.host;
    if (this.sheetTex(key, 'mon:' + g.host)) {
      if (!this.anims.exists(key + '-idle')) this.anims.create({ key: key + '-idle', frames: [0, 4, 8, 12].map(f => ({ key, frame: f })), frameRate: 5, repeat: -1 });
      const host = this.add.sprite(px + 7, py - 1, key, 0).setDepth(py).play(key + '-idle');
      this.tweens.add({ targets: host, y: py - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.interactables.push({ kind: 'sign', x: sp.x, y: sp.y, radius: 1.7, label: () => `${g.hostName} · ${g.shrine}${medal || this.s.minis[g.id]?.medal ? ` (${MEDALS[this.s.minis[g.id]?.medal ?? 0]})` : ''}`, act: () => this.openShrine(g) });
    this.extraLabels.push({ x: sp.x, y: sp.y, text: `✦ ${g.shrine}`, color: '#e0a0ff' });
  }

  openShrine(g: MiniGame) {
    this.guard(async () => {
      const s = this.s;
      const rec = s.minis[g.id] ?? { best: 0, medal: 0 };
      const res = await playMini(g, { best: rec.best, hostImg: sheetPortrait('mon:' + g.host, 5) });
      if (!res.runs) return;
      const medal = Math.max(rec.medal, medalFor(g, Math.max(0, res.best)));
      const won = medal > rec.medal ? describeReward(await game.claim(s, { reason: 'shrine-medals', ref: g.id, from: rec.medal, to: medal })) : '';
      const practice = (await game.claim(s, { reason: 'shrine-practice', ref: g.id, runs: res.runs })).embers ?? 0;
      s.minis[g.id] = { best: Math.max(rec.best, res.best), medal };
      saveState(s, true);
      this.shrineStones.get(g.id)?.setFrame(String(medal));
      if (won) await banner(`${MEDALS[medal].toUpperCase()} MEDAL`, 'felled', `${g.name} · ${won}`, 3500);
      else toast(`+${practice} embers for practice`);
      if (medal === 3) await this.grantAmulet('haste');
      if (pathGames().every(x => (s.minis[x.id]?.medal ?? 0) >= 3) && medal === 3 && rec.medal < 3) toast(activePath() === 'forest' ? 'Gold at every shrine of Hearthwood! The Golden Acorn Scarf is yours. Press C to wear it.' : activePath() === 'llm' ? 'Gold at every shrine of the city! The Gilded Tracer\'s Coat is yours. Press C to wear it.' : activePath() === 'angular' ? 'Gold at every shrine of the city! The Gilded Hunter\'s Coat is yours. Press C to wear it.' : 'Gold at every shrine! A golden raccoon has joined the heroes in your wardrobe. Press C.', 6000);
      const npc = NPCS.find(n => n.mini === g.id);
      if (npc && medal >= 1 && rec.medal < 1 && s.npcs[npc.id] === 'met') toast(`${npc.name.split(',')[0]} would want to hear about this.`, 4000);
      this.refreshNpc();
    });
  }

  mainBossDown() { const b = this.region.bosses.find(b => !b.field); return !!b && !!this.s.bosses[b.id]?.defeated; }

  npcStatus(n: Npc): 'unmet' | 'met' | 'done' | 'dead' | 'looted' {
    const st = this.s.npcs[n.id];
    if (st === 'done' || st === 'dead' || st === 'looted') return st;
    if (n.fragile && this.mainBossDown()) { this.s.npcs[n.id] = 'dead'; return 'dead'; }
    return st ?? 'unmet';
  }

  npcReady(n: Npc) { return (this.s.minis[n.mini]?.medal ?? 0) >= 1 && !!this.s.quests[n.camp]?.cleared; }

  placeNpc(n: Npc) {
    this.npcObjs.forEach(o => o.destroy()); this.npcObjs = [];
    this.interactables = this.interactables.filter(i => i.data !== n);
    const sp = this.npcSpot!;
    const px = sp.x * TS + 8, py = sp.y * TS + 8;
    const st = this.npcStatus(n);
    const key = 'npc-' + n.sprite;
    if (!this.sheetTex(key, n.sprite)) return;
    const spr = this.add.sprite(px, py, key, 0).setDepth(py);
    this.npcObjs.push(spr);
    if (st === 'dead' || st === 'looted') {
      spr.setAngle(90).setTint(0x8a8090).setAlpha(0.85);
      this.npcObjs.push(this.add.ellipse(px, py + 5, 18, 6, 0x6a1010, 0.6).setDepth(py - 1));
    } else {
      // look around now and then
      this.npcObjs.push(this.time.addEvent({ delay: 2600, loop: true, callback: () => spr.setFrame([0, 0, 2, 3, 1][Math.floor(Math.random() * 5)]) }) as unknown as Phaser.GameObjects.GameObject);
    }
    const label = st === 'dead' || st === 'looted' ? `Remains of ${n.name.split(',')[0]}` : n.name;
    this.interactables.push({ kind: 'sign', x: sp.x, y: sp.y, radius: 1.6, data: n, label: () => st === 'dead' ? `${label} (search)` : st === 'looted' ? label : `Talk to ${n.name}`, act: () => this.talkNpc(n) });
    this.extraLabels = this.extraLabels.filter(l => !(l.x === sp.x && l.y === sp.y));
    this.extraLabels.push({ x: sp.x, y: sp.y, text: label, color: st === 'dead' || st === 'looted' ? '#9a93a8' : '#9ad8ff' });
  }

  /** Three blows fell a wanderer. They drop embers, never what they meant to give you. */
  npcHits = new Map<string, number>();
  hitNpc(n: Npc) {
    const hits = (this.npcHits.get(n.id) ?? 0) + 1;
    this.npcHits.set(n.id, hits);
    const spr = this.npcObjs.find(o => o instanceof Phaser.GameObjects.Sprite) as Phaser.GameObjects.Sprite | undefined;
    if (spr) {
      spr.setTint(0xff6060);
      this.tweens.add({ targets: spr, x: spr.x + (this.facing === 'left' ? -3 : this.facing === 'right' ? 3 : 0), y: spr.y + (this.facing === 'up' ? -3 : this.facing === 'down' ? 3 : 0), duration: 70, yoyo: true, onComplete: () => spr.clearTint() });
    }
    this.cameras.main.shake(90, 0.003);
    const short = n.name.split(',')[0];
    if (hits === 1) { toast(`${short}: “What... what are you doing?”`, 2200); return; }
    if (hits === 2) { toast(`${short}: “Please... I have done nothing to you.”`, 2200); return; }
    this.npcHits.delete(n.id);
    this.guard(async () => {
      const s = this.s;
      const embers = (await game.claim(s, { reason: 'npc-loot', ref: n.id, killed: true })).embers ?? 0;
      saveState(s, true);
      this.placeNpc(n);
      this.refreshNpc();
      const face = sheetPortrait(n.sprite, 5);
      const sad = [
        'I only wanted someone to listen.',
        'I waited so long for someone to come.',
        'I thought... you were the one who would help.',
        'Tell them... I tried.',
      ][[...n.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4];
      await dialog(`<div class="npc-talk">${face ? `<img class="npc-face dead" src="${face}" alt="">` : ''}<div>
          <div class="title">${esc(short)}</div>
          <p class="npc-line">“Why...?”</p>
          <p class="npc-line">“${esc(sad)}”</p>
          <p class="meta">${esc(short)} falls still. You take ${embers} embers. Whatever they meant to give you is gone with them.</p></div></div>`,
        [{ label: 'Leave', value: 'ok', primary: true, key: 'Enter' }]);
      this.updateHud();
    });
  }

  refreshNpc() {
    const n = NPCS.find(n => n.region === this.region.id);
    if (n && this.npcSpot) { this.placeNpc(n); this.labels.forEach(l => l.destroy()); this.labels = []; this.buildLabels(); }
  }

  talkNpc(n: Npc) {
    this.guard(async () => {
      const s = this.s, st = this.npcStatus(n);
      let lines: string[], extra = '';
      if (st === 'dead') {
        lines = n.lines.dead.length ? n.lines.dead : [`${n.name} is gone.`];
        await game.claim(s, { reason: 'npc-loot', ref: n.id, killed: false });
        extra = '<p class="meta">You take what is left: 200 embers. Whatever they meant to give you is lost.</p>';
      } else if (st === 'looted') {
        lines = n.lines.dead.length ? [n.lines.dead[0]] : ['Nothing remains.'];
      } else if (st === 'unmet') {
        lines = n.lines.intro; s.npcs[n.id] = 'met';
      } else if (st === 'done') {
        lines = n.lines.after;
      } else if (this.npcReady(n)) {
        lines = n.lines.reward;
        const c = charmById(n.charm)!;
        await game.unlock(s, { kind: 'charm', id: c.id, source: 'npc:' + n.id }); s.npcs[n.id] = 'done';
        wearIfFree(s, 'charm', c.id);
        extra = `<div class="item acc-row" style="margin-top:12px">${accessoryImg(c.id, 40)}<span><b class="gold">${esc(c.name)}</b><br><small>${esc(c.effect)}</small></span></div>
          <p class="meta">${wears(s, c.id) ? 'Worn. ' : ''}Change charms in the character screen (C).</p>`;
      } else {
        const mini = (s.minis[n.mini]?.medal ?? 0) >= 1, camp = !!s.quests[n.camp]?.cleared;
        lines = mini ? n.lines.miniDone : camp ? n.lines.campDone : n.lines.waiting;
      }
      saveState(s, true);
      const face = sheetPortrait(n.sprite, 5);
      const dead = st === 'dead' || st === 'looted';
      await dialog(`<div class="npc-talk">${face ? `<img class="npc-face ${dead ? 'dead' : ''}" src="${face}" alt="">` : ''}<div>
          <div class="title">${esc(dead ? `Remains of ${n.name.split(',')[0]}` : n.name)}</div>
          ${lines.map(l => `<p class="npc-line">${dead ? esc(l) : `“${esc(l)}”`}</p>`).join('')}${extra}</div></div>`,
        [{ label: 'Leave', value: 'ok', primary: true, key: 'Enter' }]);
      this.updateHud();
      this.refreshNpc();
    });
  }

  // ---------- map steles and the fog over the map ----------
  // Every section of a land is under cloud until you read its stele (zoomed in or out). Only a circle
  // around where you stand right now shows through; walk away and the fog closes behind you.
  mapFog?: Phaser.GameObjects.RenderTexture;
  mapMarker?: Phaser.GameObjects.Arc;
  steleIcons: Phaser.GameObjects.Image[] = [];
  fogAt = '';
  static SIGHT = 100; // px radius you can see around you while a section is unmapped
  mapRevealed(sec: number) { return sec < 0 || !!this.s.maps?.[`${this.region.id}:${sec}`] || this.observer; }
  /** is this tile hidden on the map? */
  fogged(tx: number, ty: number) {
    if (this.mapRevealed(territoryAt(this.region.id, tx, ty))) return false;
    if (!this.player) return true;
    return Math.hypot(tx * TS + 8 - this.player.x, ty * TS + 8 - this.player.y) > World.SIGHT * 0.8;
  }

  buildMapFog() {
    this.mapFog?.destroy();
    if (!this.textures.exists('fogsight')) {
      const B = World.SIGHT, c = document.createElement('canvas'); c.width = c.height = B * 2;
      const g = c.getContext('2d')!, gr = g.createRadialGradient(B, B, B * 0.3, B, B, B);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, B * 2, B * 2);
      this.textures.addCanvas('fogsight', c);
    }
    this.buildFogTexture();
    this.mapFog = this.add.renderTexture(0, 0, MAP_W * TS, MAP_H * TS).setOrigin(0, 0).setDepth(19000);
    this.fogAt = '';
    this.redrawMapFog();
    // where you are, so you can find yourself on a dark map
    this.mapMarker = this.add.circle(this.player?.x ?? 0, this.player?.y ?? 0, 5, 0xffe08a, 1).setStrokeStyle(2, 0x3a2a10).setDepth(19500).setVisible(false);
    this.tweens.add({ targets: this.mapMarker, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });
    this.applyLabels();
  }

  redrawMapFog() {
    const rt = this.mapFog; if (!rt) return;
    rt.clear();
    rt.draw('mapfog-all', -24, -24);
    if (this.player) rt.erase('fogsight', this.player.x - World.SIGHT, this.player.y - World.SIGHT);
  }

  /** One seamless cloud over the whole land, with every mapped territory cut out along its wavy border. */
  buildFogTexture() {
    const w = MAP_W * TS + 48, h = MAP_H * TS + 48;
    const base = fogBase(w, h, this.region.id);
    const tex = this.textures.exists('mapfog-all') ? this.textures.get('mapfog-all') as Phaser.Textures.CanvasTexture : this.textures.createCanvas('mapfog-all', w, h)!;
    const g = tex.getContext();
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.drawImage(base, 0, 0);
    const terr = territories(this.region.id);
    const open = terr.list.filter(tt => this.mapRevealed(tt.id)).map(tt => tt.id);
    if (open.length) {
      // tile-sized mask of the mapped territories, blown up and blurred for a soft, ragged edge
      const m = document.createElement('canvas'); m.width = MAP_W; m.height = MAP_H;
      const mg = m.getContext('2d')!; mg.fillStyle = '#000';
      for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (open.includes(terr.grid[y][x])) mg.fillRect(x, y, 1, 1);
      g.globalCompositeOperation = 'destination-out';
      g.filter = 'blur(10px)';
      g.imageSmoothingEnabled = true;
      g.drawImage(m, 24, 24, MAP_W * TS, MAP_H * TS);
      g.filter = 'none';
      g.globalCompositeOperation = 'source-over';
    }
    tex.refresh();
  }

  steleSeen(sec: number) { return !!this.s.seenSteles?.[`${this.region.id}:${sec}`] || this.observer; }
  /** a stele you pass close to (within sight) goes on your map for good, even through the fog */
  spotSteles() {
    if (!this.player) return;
    for (const p of this.wmap.pillars ?? []) {
      if (this.steleSeen(p.sec)) continue;
      if (Math.hypot(p.x * TS + 8 - this.player.x, p.y * TS + 8 - this.player.y) > World.SIGHT * 0.85) continue;
      this.s.seenSteles = { ...(this.s.seenSteles ?? {}), [`${this.region.id}:${p.sec}`]: true };
      if (!this.mapRevealed(p.sec)) toast('You spot a map stele. It is marked on your map now.', 2500);
      this.applyLabels();
    }
  }

  /** keep the clear circle on the player (only matters while the map is zoomed out) */
  fogFollow() {
    if (!this.mapFog || !this.player) return;
    const at = `${Math.round(this.player.x / 12)},${Math.round(this.player.y / 12)}`;
    if (at === this.fogAt) return;
    this.fogAt = at;
    this.spotSteles();
    this.redrawMapFog();
    this.applyLabels();
  }

  // One stele per land stands open (the one in the campfire's section). The other two are watched by a
  // guardian: an easy fight, but you have to win it to earn that map.
  static GUARDIANS = ['LanternGreen', 'Cyclope', 'KappaGreen', 'Bamboo', 'Octopus2', 'LanternRed', 'SpiderYellow', 'Mouse', 'Racoon'];
  homeTerritory() { return territoryAt(this.region.id, this.camp.x, this.camp.y); }
  terrName(sec: number) { return territories(this.region.id).list[sec]?.name ?? 'reaches'; }
  steleGuarded(sec: number) { return sec !== this.homeTerritory() && !this.mapRevealed(sec); }
  guardianFor(sec: number) {
    const n = regions.findIndex(r => r.id === this.region.id) * 3 + sec;
    const sheet = World.GUARDIANS[n % World.GUARDIANS.length];
    const title = this.terrName(sec).replace(/(^|[ -])([a-z])/g, (_, a, b) => a + b.toUpperCase());
    return { sheet, name: `Keeper of the ${title}` };
  }

  placeSteles() {
    this.steleIcons = [];
    for (const p of this.wmap.pillars ?? []) {
      const px = p.x * TS + 8, py = p.y * TS + 8;
      const read = () => this.mapRevealed(p.sec);
      // shown on the zoomed-out map even through fog, so you know where to go
      const icon = this.add.image(px, py - 8, 'stele', '0').setDepth(19600).setVisible(false).setData('sec', p.sec);
      this.steleIcons.push(icon);
      const img = this.add.image(px, py - 8, 'stele', read() ? '1' : '0').setDepth(py);
      const glow = this.add.circle(px, py - 12, 10, 0xffd27a, read() ? 0 : 0.16).setDepth(py - 1).setBlendMode(Phaser.BlendModes.ADD);
      if (!read()) this.tweens.add({ targets: glow, alpha: 0.04, scale: 1.3, duration: 1300, yoyo: true, repeat: -1 });
      // the guardian stands in front of the stele until beaten
      let keeper: Phaser.GameObjects.Sprite | undefined;
      if (this.steleGuarded(p.sec)) {
        const gd = this.guardianFor(p.sec), key = 'mon-' + gd.sheet;
        if (this.sheetTex(key, 'mon:' + gd.sheet)) {
          if (!this.anims.exists(key + '-idle')) this.anims.create({ key: key + '-idle', frames: [0, 4, 8, 12].map(f => ({ key, frame: f })), frameRate: 5, repeat: -1 });
          keeper = this.add.sprite(px + 12, py + 2, key, 0).setDepth(py + 2).play(key + '-idle');
        }
      }
      this.interactables.push({ kind: 'sign', x: p.x, y: p.y, radius: 1.6,
        label: () => read() ? (p.sec === this.homeTerritory() ? 'A map stele (already read)' : `A map stele (already read) · ${cosy() ? 'chat with' : 'face'} its keeper again`) : this.steleGuarded(p.sec) ? `${this.guardianFor(p.sec).name} guards this stele` : 'Read the map stele',
        act: () => this.readStele(p.sec, img, glow, keeper) });
    }
  }

  /** a short, easy fight: entry-level questions from this land, 3 hearts, soft hits */
  async fightKeeper(sec: number, again = false): Promise<boolean> {
    const gd = this.guardianFor(sec);
    const help = this.helpOpts('keeper', gd.name);
    const choice = await dialog(help ? `<div class="title">${esc(gd.name)}</div>
      <p style="line-height:1.6">${again ? 'The stele keeper remembers your first chat fondly and would love another: three things you know about this realm.' : 'The stele keeper would like a little chat before you read the map: three things you know about this realm.'}</p>
      <p class="meta">3 right answers · each slip costs ${Math.round(15 * 0.6)} energy (you have ${this.s.hp})${again ? ' · half embers' : ''}.</p>` : `<div class="title">${esc(gd.name)}</div>
      <p style="line-height:1.6">${again ? 'It guarded this stele once, and you earned the map from it.' : 'It will not let you read the stele until you prove you know a little of this land.'}</p>
      <p class="meta">3 hits to win · each wrong answer costs 15 HP (you have ${this.s.hp})${again ? ' · half embers' : ''}.</p>${again ? underworldHtml(`the ${gd.name}`) : ''}`,
      again && !help ? DESCEND : [{ label: help ? 'Have a chat' : 'Fight for the map', value: 'fight', primary: true, key: 'Enter' }, { label: 'Not now', value: 'leave', key: 'Esc' }]);
    if (choice !== 'fight') return false;
    const easy = this.region.quests.flatMap(q => q.questions)
      .filter(q => q.type === 'mcq' && !q.code && (!q.level || q.level === 'entry') && q.tier !== 'hard');
    const pool = freshFirst(this.s, shuffle(easy.length >= 5 ? easy : this.region.quests.flatMap(q => q.questions))).slice(0, 6);
    const res = await runBattle({
      help, kind: 'quest', name: gd.name, subtitle: help ? 'Keeper of a map stele' : 'Guardian of a map stele', scene: this.sceneFor(Math.floor(this.player.x / TS), Math.floor(this.player.y / TS)),
      foeArt: this.spriteFromSheet('mon:' + gd.sheet), heroArt: this.heroArt(),
      questions: pool, enemyHp: 3, dmgPerCorrect: 1, enemyHit: 15, embersPerCorrect: again ? rematchEmbers(10) : 10, state: this.s, hearts: true, coopTag: 'guardian',
    });
    if (res.outcome === 'lose') { await this.die(); saveState(this.s, true); return false; }
    if (res.outcome !== 'win') { toast(help ? `${gd.name} would like to chat another time.` : again ? `${gd.name} fades back into the dark.` : `${gd.name} still stands by the stele.`); return false; }
    return true;
  }

  readStele(sec: number, img: Phaser.GameObjects.Image, glow: Phaser.GameObjects.Arc, keeper?: Phaser.GameObjects.Sprite) {
    if (this.mapRevealed(sec) && sec !== this.homeTerritory()) {
      this.guard(async () => {
        const name = this.guardianFor(sec).name;
        if (await this.fightKeeper(sec, true)) toast(cosy() ? `${name} loved the chat.` : `${name} falls again.`);
        saveState(this.s, true);
        this.spawnPhantoms();
      });
      return;
    }
    if (this.mapRevealed(sec)) { toast(`This stele shows the ${this.terrName(sec)} of ${this.region.name}. You already carry it.`); return; }
    this.guard(async () => {
      if (this.steleGuarded(sec)) {
        if (!(await this.fightKeeper(sec))) return;
        if (keeper) await new Promise<void>(res => this.tweens.add({ targets: keeper, alpha: 0, y: keeper.y - 10, duration: 600, onComplete: () => { keeper.destroy(); res(); } }));
        await banner('GUARDIAN FELLED', 'felled', 'The stele is yours to read', 1800);
      }
      this.s.maps = { ...(this.s.maps ?? {}), [`${this.region.id}:${sec}`]: true };
      saveState(this.s, true);
      img.setFrame('1'); this.tweens.killTweensOf(glow); glow.setAlpha(0);
      // pull back to the whole map and watch the fog lift from this section
      const before = this.zoomLevel;
      this.setZoom(this.minZoom());
      // a copy of the section's cloud sits on top while the real fog is redrawn without it, then fades
      const old = this.textures.get('mapfog-all').getSourceImage() as HTMLCanvasElement;
      const copy = document.createElement('canvas'); copy.width = old.width; copy.height = old.height; copy.getContext('2d')!.drawImage(old, 0, 0);
      if (this.textures.exists('mapfog-veil')) this.textures.remove('mapfog-veil');
      this.textures.addCanvas('mapfog-veil', copy);
      const veil = this.add.image(-24, -24, 'mapfog-veil').setOrigin(0, 0).setDepth(19001);
      this.buildFogTexture();
      this.redrawMapFog();
      this.applyLabels();
      await new Promise<void>(res => this.tweens.add({ targets: veil, alpha: 0, duration: 1600, delay: 300, ease: 'Sine.inOut', onComplete: () => { veil.destroy(); res(); } }));
      const left = territories(this.region.id).list.filter(tt => !this.mapRevealed(tt.id)).length;
      await banner('MAP FRAGMENT', 'felled', `The ${this.terrName(sec)} of ${this.region.name}${left ? ` · ${left} part${left > 1 ? 's' : ''} still in fog` : ' · this land is fully mapped'}`, 2600);
      this.setZoom(before);
    });
  }

  // ---------- the hidden lift and the Eternal City ----------
  liftPlaced = false;
  liftSparks?: Phaser.Time.TimerEvent;
  /** While the lift tree still stands, it sheds slow blue sparks so a curious player can spot it. */
  decoysDrawn = false;
  liftHint() {
    // decoys shimmer exactly like the hidden way, until they are cut
    if (!this.decoysDrawn) {
      this.decoysDrawn = true;
      for (const d of this.wmap.decoys) if (!this.s.broken.includes(this.bk(d.x, d.y))) this.shimmer(d.x, d.y);
    }
    const lf = this.wmap.lift;
    if (!lf || this.liftSparks || this.s.broken.includes(this.bk(lf.x, lf.y))) return;
    this.liftSparks = this.shimmer(lf.x, lf.y);
  }

  /** the faint glow and rising sparks of a tree that might be hiding something (until it is cut) */
  shimmer(tx: number, ty: number): Phaser.Time.TimerEvent {
    const cx = tx * TS + 8, cy = ty * TS + 6;
    const sp = secretFor(this.region.id);
    const hue = sp?.hint ?? 0x6fc3ff;
    const glow = this.add.circle(cx, cy, 8, sp ? hue : 0x2a6ab0, 0.22).setDepth(cy + 1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.06, scale: 1.25, duration: 1600, yoyo: true, repeat: -1 });
    const ev: Phaser.Time.TimerEvent = this.time.addEvent({ delay: 150, loop: true, callback: () => {
      if (this.s.broken.includes(this.bk(tx, ty))) { glow.destroy(); ev.remove(); return; }
      const v = this.cameras.main.worldView;
      if (cx < v.x - 20 || cx > v.right + 20 || cy < v.y - 20 || cy > v.bottom + 20) return;
      const x = cx - 7 + Math.random() * 14, y = cy - 4 + Math.random() * 10;
      const col = sp ? [hue, hue, 0xffffff][Math.floor(Math.random() * 3)] : [0x9ad8ff, 0x6fc3ff, 0xdff4ff][Math.floor(Math.random() * 3)];
      const sz = Math.random() < 0.3 ? 2 : 1;
      const p = this.add.rectangle(x, y, sz, sz, col).setDepth(15000).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: p, alpha: { from: 0, to: 0.95 }, duration: 350, yoyo: true, hold: 500 });
      this.tweens.add({ targets: p, y: y - 10 - Math.random() * 8, x: x + (Math.random() - 0.5) * 6, duration: 1300, onComplete: () => p.destroy() });
    } });
    return ev;
  }

  /** a shimmering decoy was cut: it falls, and has something to say about it */
  decoyCut(tx: number, ty: number) {
    this.breakTile(tx, ty, A.T.STUMP, 0x2f5a2c, true);
    const decoys = this.wmap.decoys;
    const cut = decoys.filter(d => this.s.broken.includes(this.bk(d.x, d.y))).length;
    const lf = this.wmap.lift;
    const liftOpen = !lf || this.s.broken.includes(this.bk(lf.x, lf.y));
    let line: string;
    if (cut >= decoys.length && !liftOpen) line = TREE_LAST;
    else if (cut % 3 === 0) line = TREE_HINTS[Math.floor(cut / 3 - 1) % TREE_HINTS.length];
    else {
      // each land hears the lines in its own order
      let h = 0; for (const c of this.region.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      line = TREE_LINES[(h + cut * 7) % TREE_LINES.length];
    }
    const x = tx * TS + 8, y = ty * TS - 4;
    const bubble = this.add.text(x, y, line, { fontFamily: 'Inter, system-ui, sans-serif', fontSize: '5px', color: '#f0e6d0', backgroundColor: '#15131ce6', padding: { x: 3, y: 2 }, wordWrap: { width: 110 }, resolution: 4, align: 'center' })
      .setOrigin(0.5, 1).setDepth(19500).setAlpha(0);
    this.tweens.add({ targets: bubble, alpha: 1, y: y - 4, duration: 200 });
    this.time.delayedCall(4200, () => this.tweens.add({ targets: bubble, alpha: 0, duration: 400, onComplete: () => bubble.destroy() }));
    saveState(this.s);
  }

  placeLift() {
    this.liftHint();
    const lf = this.wmap.lift;
    if (!lf || this.liftPlaced || !this.s.broken.includes(this.bk(lf.x, lf.y))) return;
    this.liftPlaced = true;
    const px = lf.x * TS + 8, py = lf.y * TS + 8;
    const sp = secretFor(this.region.id);
    this.add.image(px, py, sp || activePath() === 'angular' ? 'hidden-way' : 'lift').setDepth(py - 8);
    const glow = this.add.circle(px, py, 10, sp?.hint ?? (activePath() === 'angular' ? 0xff8a40 : 0x9ad8ff), 0.2).setDepth(py - 9);
    this.tweens.add({ targets: glow, alpha: 0.05, scale: 1.4, duration: 1100, yoyo: true, repeat: -1 });
    if (sp) { const core = this.add.circle(px, py + 0.5, 3.5, sp.hint, 0.55).setDepth(py - 7).setBlendMode(Phaser.BlendModes.ADD); this.tweens.add({ targets: core, alpha: 0.2, duration: 800, yoyo: true, repeat: -1 }); }
    this.interactables.push({ kind: 'sign', x: lf.x, y: lf.y, radius: 1.3, label: () => (sp ? 'Go down' : activePath() === 'angular' ? 'Climb down the grate' : 'Step onto the lift') + (this.s.roots && this.visitedOthers().length ? ' · or follow the roots' : ''), act: () => this.rideLift() });
  }

  spriteFromSheet(id: string, size = 16): SpriteArt {
    const img = sheetImage(id);
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
    if (img) g.drawImage(img, 0, 0, 16, 16, 0, 0, size, size);
    return { img: c, sx: 0, sy: 0, w: size, h: size };
  }

  rideLift() {
    const sp = secretFor(this.region.id);
    if (this.s.roots && !this.observer) {
      this.guard(async () => {
        const ng = activePath() === 'angular';
        const c = await dialog(`<div class="title">${sp ? esc(sp.door) : ng ? 'The rusted grate' : 'The old lift'}</div><p style="line-height:1.6">${sp ? esc(sp.doorLine) : ng ? 'Iron rungs lead down into the warm dark of the Old Ward.' : 'The lift creaks, waiting to go down to the Eternal City.'}</p><p style="line-height:1.6">Pale roots twist through the stone beside it: <b style="color:#8fe0a0">the Rootway</b>, back to any land you have walked.</p>`,
          [{ label: sp ? 'Go down' : ng ? 'Climb down' : 'Step onto the lift', value: 'down', primary: true, key: 'Enter' }, ...(this.visitedOthers().length ? [{ label: 'Follow the Rootway', value: 'roots', key: 'R' }] : []), { label: 'Leave', value: 'leave', key: 'Esc' }]);
        if (c === 'roots') { const to = await this.rootwayPick(); if (to) this.travel(to, 'root'); }
        else if (c === 'down') window.setTimeout(() => this.descend(), 60);
      });
      return;
    }
    this.descend();
  }

  /** the Rootway: quick travel under the hidden ways, between lands you have already walked */
  visitedOthers(): Region[] { return regions.filter(r => r.id !== this.region.id && this.s.visited?.[r.id]); }
  async rootwayPick(): Promise<string | null> {
    const others = this.visitedOthers();
    if (!others.length) { await dialog('<div class="title">The Rootway</div><p style="line-height:1.6">The roots only know the lands you have walked. You have not walked any other yet.</p>', [{ label: 'Leave', value: 'ok', primary: true, key: 'Enter' }]); return null; }
    const pick = await dialog(`<div class="title">The Rootway</div><div class="subtitle">The roots remember every land you have walked. Which way do you follow them?</div>
      <p class="meta">You climb out of that land's own hidden way. A land you have not walked yet stays closed to them: find its door first.</p><div class="rootway"></div>`,
      [...others.map(r => ({ label: `${esc(r.name)} <small>· ${esc(r.subject ?? '')}</small>`, value: r.id })),
        { label: 'Stay', value: 'stay', key: 'Esc' }]);
    return pick && pick !== 'stay' ? pick : null;
  }

  /** found the roots for the first time */
  async findRoots(where: string) {
    const first = !this.s.roots;
    this.s.roots = true;
    saveState(this.s, true);
    if (first) await banner('THE ROOTWAY', 'felled', `${where}: roots that remember every land you walk`, 3200);
  }

  descend() {
    const sp = secretFor(this.region.id);
    if (sp) { this.guard(() => this.enterSecret(sp)); return; }
    this.guard(async () => {
      const s = this.s, C = this.city();
      if (this.riding) this.toggleRide();
      if (this.flying) this.toggleFly();
      const { runCity, playDescent } = await lazy.city();
      await playDescent(this.canvases['hero'], C.theme);
      this.hostBusy(true, `${C.theme.title} (its wardens will pull you in)`);
      const res = await runCity({
        hero: this.canvases['hero'],
        wardenImg: id => sheetImage('mon:' + (C.wardens.find(w => w.id === id)?.sheet ?? 'Spirit')),
        monsterImg: id => sheetImage('mon:' + id),
        beaten: s.legacy.wardens,
        warden: id => this.fightWarden(id),
        chestOpened: !!s.legacy.chest,
        openChest: () => {
          void game.claim(s, { reason: 'legacy-chest', ref: 'eternal-city' });
          saveState(s, true);
          return C.chestLine;
        },
        ...cityEchoes(this, C.theme.backdrop === 'oldward' ? 'city:oldward' : 'city:eternal'),
      }, C.theme);
      this.hostBusy(false);
      const lf = this.wmap.lift!;
      this.player.setPosition((lf.x + 1) * TS + 8, lf.y * TS + 8);
      if (res === 'died') { await this.die({ x: lf.x + 1, y: lf.y }); return; }
      if (res === 'roots') {
        // the root door at the far end of the hidden city: reaching it is the city's prize (no final fight),
        // and it leads to the next land, and only there
        const first = !s.bosses[C.boss.id]?.defeated;
        await game.claim(s, { reason: 'legacy-boss', ref: C.boss.id, first });
        saveState(s, true);
        if (first) {
          await banner('THE FAR END', 'felled', `${C.theme.title} crossed · +800 embers · Skip Flask III · +1 flask · ${C.reward}`, 4000);
          toast(`New look unlocked: ${C.reward}. Press C to wear it.`, 5000);
        }
        await this.findRoots(C.rootWhere);
        const next = this.nextLand();
        if (next) {
          const c = await dialog(`<div class="title">The root door</div><p style="line-height:1.6">The roots behind the door run one way only: up into <b class="gold">${esc(next.name)}</b>.</p><p class="meta">Once you have walked a land, its campfire and the roots let you come back any time.</p>`,
            [{ label: `Follow them to ${next.name}`, value: 'go', primary: true, key: 'Enter' }, { label: 'Stay', value: 'stay', key: 'Esc' }]);
          if (c === 'go') { this.travel(next.id, 'root'); return; }
        }
      }
      saveState(s, true);
    });
  }

  /** the hidden city under the first land of the path being played */
  city() {
    if (activePath() === 'angular') return {
      theme: OLD_WARD, wardens: OW_WARDENS, boss: OW_BOSS, qs: OW_QS, hard: OW_HARD, writes: [] as typeof LEGACY_WRITES, scene: 'oldward' as SceneKind, art: 'boss-ng-ashbeast',
      chestLine: 'The scorched chest gives way: 300 embers, a Skip Flask II and a Ward. Above you, a bell rope snaps…',
      rootWhere: 'At the far end of the Old Ward', wardenFade: 'The embers around you settle a little.', reward: 'Halo of the Waning Moon',
    };
    return {
      theme: ETERNAL_CITY, wardens: WARDENS, boss: ELDERHORN, qs: LEGACY_QS, hard: LEGACY_HARD, writes: LEGACY_WRITES, scene: 'eternal' as SceneKind, art: 'boss-spirit-stag',
      chestLine: 'The chest creaks open: 300 embers, a Skip Flask II and a Ward. Above you, something unlatches…',
      rootWhere: 'At the far end of the Eternal City', wardenFade: 'The false stars burn a little brighter.', reward: 'Ancestral Antlers',
    };
  }

  async fightWarden(id: string): Promise<string> {
    const C = this.city();
    const w = C.wardens.find(w => w.id === id)!, again = !!this.s.legacy.wardens[id];
    const choice = await dialog(`<div class="title">${esc(w.name)}</div><p style="line-height:1.6">${esc(w.intro)}</p><p class="meta">${QUEST_ENEMY_HITS - 1} hits to win · each wrong answer costs ${cosy() ? Math.round(QUEST_HIT * 0.6) : QUEST_HIT} HP (you have ${this.s.hp})${again ? ' · half embers' : ''}.</p>${again ? underworldHtml(`the ${w.name}`) : ''}`,
      again ? DESCEND : [{ label: 'Fight', value: 'fight', primary: true, key: 'Enter' }, { label: 'Leave it be', value: 'leave', key: 'Esc' }]);
    if (choice !== 'fight') return 'fled';
    const res = await runBattle({
      kind: 'quest', name: w.name, subtitle: C.theme.title, scene: C.scene, foeArt: this.spriteFromSheet('mon:' + w.sheet), heroArt: this.heroArt(),
      questions: freshFirst(this.s, shuffle(C.qs)).slice(0, 7), enemyHp: QUEST_ENEMY_HITS - 1, dmgPerCorrect: 1, enemyHit: QUEST_HIT, embersPerCorrect: again ? rematchEmbers(15) : 15, state: this.s, hearts: true, coopTag: 'warden',
    });
    if (res.outcome === 'win' && again) { await banner('FELLED AGAIN', 'felled', `${w.name} sinks back into the underworld`, 2200); return 'win'; }
    if (res.outcome === 'win') {
      this.s.legacy.wardens[id] = true; saveState(this.s, true);
      await banner('WARDEN FELLED', 'felled', `${w.name} fades. ${C.wardenFade}`, 3000);
      await this.grantAmulet('veil');
      return 'win';
    }
    return res.outcome === 'lose' ? 'lose' : 'fled';
  }

  // ---------- the herald by the campfire ----------
  placeHerald() {
    const h = heraldFor(this.region.id);
    if (!h) return;
    const c = this.camp;
    const taken = (x: number, y: number) => this.interactables.some(i => Math.abs(i.x - x) < 1.2 && Math.abs(i.y - y) < 1.2);
    const spot = [[2, -1], [-2, -1], [2, 1], [-2, 1], [3, 0], [-3, 0], [0, -2], [1, -2], [-1, -2], [3, -2], [-3, 2]]
      .map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy })).find(p => !isBlocked(this.grid, p.x, p.y) && !taken(p.x, p.y));
    if (!spot) return;
    const key = 'npc-' + h.sprite;
    if (!this.sheetTex(key, h.sprite)) return;
    const px = spot.x * TS + 8, py = spot.y * TS + 8;
    const spr = this.add.sprite(px, py, key, 0).setDepth(py);
    this.time.addEvent({ delay: 3100, loop: true, callback: () => spr.setFrame([0, 0, 2, 3, 1][Math.floor(Math.random() * 5)]) });
    const heard = () => !!this.s.heralds?.[this.region.id];
    const it: Interactable = { kind: 'sign', x: spot.x, y: spot.y, radius: 1.6, label: () => `Talk to ${h.name}`, act: () => this.talkHerald() };
    // the first time you come near, they speak on their own
    if (!heard() && !this.observer) {
      const greet: Interactable = { kind: 'sign', x: spot.x, y: spot.y, radius: 3.2, auto: true, label: () => `Talk to ${h.name}`, act: () => { this.interactables = this.interactables.filter(i => i !== greet); this.talkHerald(); } };
      this.interactables.push(greet);
    }
    this.interactables.push(it);
    this.extraLabels.push({ x: spot.x, y: spot.y, text: h.name.split(',')[0], color: '#e8c170' });
  }

  talkHerald() {
    const h = heraldFor(this.region.id);
    if (!h) return;
    this.guard(async () => {
      for (let i = 0; i < h.lines.length; i++) {
        const last = i === h.lines.length - 1;
        const r = await dialog(`<div class="title">${esc(h.name)}</div><div class="subtitle">${esc(this.region.name)}${this.region.subject ? ` · ${esc(this.region.subject)}` : ''}</div><p style="line-height:1.7;font-style:italic">${esc(h.lines[i])}</p>`,
          [{ label: last ? 'Thank you' : 'Go on', value: 'next', primary: true, key: 'Enter' }, ...(last ? [] : [{ label: 'Enough', value: 'stop' as const, key: 'Esc' }])]);
        if (r !== 'next') break;
      }
      if (!this.observer) { this.s.heralds = { ...(this.s.heralds ?? {}), [this.region.id]: true }; saveState(this.s, true); }
    });
  }

  /** tell a summoned phantom what the host is doing alone (a trial run, the city's platforms) */
  hostBusy(on: boolean, what = '') { if (coop.session?.role === 'host') coop.send({ t: 'busy', on, what }); }

  // ---------- Iterath's gifts: the two co-op items ----------
  async wizardGifts(late: boolean) {
    const s = this.s;
    if (s.keyItems?.pyre && s.keyItems?.mirror) return;
    const wz = wizardFor(s.path);
    await game.unlock(s, { kind: 'key', id: 'pyre', source: 'camp:' + wz.camp });
    await game.unlock(s, { kind: 'key', id: 'mirror', source: 'camp:' + wz.camp });
    saveState(s, true);
    const face = this.portraits.wizard;
    const items = keyItemsFor(s.path).map(k => `<div class="item acc-row" style="margin-top:8px">${keyItemImg(k.id, 40)}<span><b class="gold">${esc(k.name)}</b><br><small>${esc(k.use)}</small></span></div>`).join('');
    await dialog(`<div style="display:flex;gap:12px;align-items:center;margin-bottom:6px"><img src="${face}" width="72" height="72" style="image-rendering:pixelated" alt=""><div>
        <div class="title" style="margin:0">${esc(wz.name)}</div>
        <div class="subtitle" style="margin:0">${late ? 'left something by the campfire for you' : esc(wz.staff)}</div></div></div>
      <p style="line-height:1.6;font-style:italic">${late ? esc(wz.late) : esc(wz.now)}</p>
      ${items}
      <p class="meta">Both are key items: see them on the Character screen (C). Summoning wakes up with the co-op update.</p>`,
      [{ label: 'Take them', value: 'ok', primary: true, key: 'Enter' }]);
  }

  // ---------- the hidden places beyond the Cradle ----------
  /** the land the hidden way leads on to: the next one on this path (none after the last) */
  nextLand(): Region | undefined { return regions[regions.indexOf(this.region) + 1]; }

  /**
   * The hidden way: a trial with no lanterns and no saving (every run starts at the beginning).
   * At its far end waits a treasure (the first time) and a door to the next land, and only that one.
   */
  async enterSecret(sp: SecretPlace) {
    const s = this.s;
    if (this.riding) this.toggleRide();
    if (this.flying) this.toggleFly();
    s.secrets = s.secrets ?? {};
    const crossed = !!s.secrets[sp.region]?.trial;
    const next = this.nextLand();
    const H = cosy();
    const end = crossed
      ? (next ? `The door to <b class="gold">${esc(next.name)}</b> still stands at the far end.` : 'Nothing new waits at the far end now, only the view.')
      : (H ? `Something sweet-smelling waits at the far end${next ? ', and a little door behind it' : ''}.` : `Something glints at the far end, where the last one through left it.${next ? ' Behind it, a door.' : ''}`);
    const go = await dialog(`<div class="title">${esc(sp.trial.name)}</div><p style="line-height:1.6;font-style:italic">${esc(sp.trial.line)}</p>
      <p style="line-height:1.6">${end}</p>
      <p class="meta">${H ? 'No resting spots on the way: each time you start again from the beginning.' : 'Nothing down there keeps your place: every run starts again from the beginning.'}</p>`,
      [{ label: H ? 'Hop in' : 'Go down', value: 'trial', primary: true, key: 'Enter' }, { label: 'Leave', value: 'leave', key: 'Esc' }]);
    if (go !== 'trial') return;
    this.hostBusy(true, sp.trial.name);
    const out = await (await lazy.trials()).runTrial(sp, this.canvases['hero'], { treasure: !crossed, door: !!next });
    this.hostBusy(false);
    if (out.coins) await game.claim(s, { reason: 'trial-pickups', ref: sp.region, coins: out.coins });
    if (out.result !== 'won') {
      saveState(s, true); this.updateHud();
      if (out.result === 'failed') toast(`${H ? 'Bumped back out.' : 'Thrown back out.'}${out.coins ? ` You kept ${out.coins * 3} embers.` : ''} Next time you start from the beginning again.`, 4000);
      return;
    }
    const first = !crossed;
    await game.claim(s, { reason: 'trial-crossed', ref: sp.region, first });
    // the treasure at the end: what the spirit used to guard (embers, a Skip Flask II, its look, and in Hearthwood a keepsake)
    const prize = first ? await game.claim(s, { reason: 'secret-boss', ref: sp.boss.id, first: true }) : undefined;
    saveState(s, true); this.updateHud();
    const pick = out.coins ? ` · ${out.coins} ${out.coins === 1 ? 'pickup' : 'pickups'}, +${out.coins * 3} embers` : '';
    await banner(first ? (H ? 'A TREASURE AT THE END' : 'TREASURE AT THE END') : 'TRIAL CROSSED', 'felled',
      first ? `${sp.trial.name} · +750 embers · ${H ? 'Ask a friend II' : 'Skip Flask II'} · ${sp.reward.name}${pick}` : `${sp.trial.name}${pick}`, 3400);
    if (first) toast(`New look unlocked: ${sp.reward.name}. Press C to try it on.${prize?.decor?.length ? ' A keepsake for the Burrow, too.' : ''}`, 5000);
    if (first) await this.announceWeapons();
    if (!s.roots) await this.findRoots(sp.trial.name);
    if (!next) {
      await dialog(`<div class="title">The far end</div><p style="line-height:1.6">${H ? 'The path ends in a quiet clearing above everything. There is no door here: this is the last realm.' : 'The trial ends at the edge of the world. There is no door here: this is the last land.'}</p>`,
        [{ label: 'Climb back up', value: 'ok', primary: true, key: 'Enter' }]);
      return;
    }
    const c = await dialog(`<div class="title">A door at the far end</div><p style="line-height:1.6">${H ? 'Behind the treasure, a little door stands open. Warm air comes through it' : 'Behind the last ledge, pale roots have split the stone into a door. Cold air comes through it'}, and with it the sound of <b class="gold">${esc(next.name)}</b>.</p>
      <p class="meta">It leads there and nowhere else. Once you have walked a land, its campfire and the roots let you come back any time.</p>`,
      [{ label: `Go through to ${next.name}`, value: 'go', primary: true, key: 'Enter' }, { label: 'Climb back up', value: 'stay', key: 'Esc' }]);
    if (c === 'go') this.travel(next.id, 'root');
  }

  // ---------- hidden grove ----------
  groveOpen() { const gr = this.wmap.grove; return !gr || this.s.broken.includes(this.bk(gr.door.x, gr.door.y)); }

  makeCanopy() {
    const gr = this.wmap.grove;
    if (!gr || this.groveOpen() || this.observer) return;
    const tiles = this.ground.tilemap.getTileset('tiles')!;
    const layer = this.ground.tilemap.createBlankLayer('canopy', tiles)!;
    for (let y = gr.y + 1; y < gr.y + gr.h - 1; y++) for (let x = gr.x + 1; x < gr.x + gr.w - 1; x++)
      layer.putTileAt(this.tileFor((x + y) % 3 ? A.T.TREE : A.T.TREE2, x, y), x, y);
    layer.setDepth(14000);
    this.canopy = layer;
  }

  openGrove(fresh: boolean) {
    if (this.canopy) {
      const c = this.canopy; this.canopy = undefined;
      this.tweens.add({ targets: c, alpha: 0, duration: 900, onComplete: () => c.destroy() });
    }
    this.labels.forEach(l => l.destroy()); this.labels = []; this.buildLabels();
    if (fresh) {
      saveState(this.s, true);
      const hb = this.region.bosses.find(b => b.hidden);
      this.areaTitle('A Hidden Grove', hb ? `Something old sleeps here: ${hb.name}` : 'Chests no map has ever shown');
    }
  }

  // ---------- Ashwing: flight ----------
  toggleFly() {
    const m = MOUNTS[activePath()].fly, def = gearList().find(g => g.id === 'dragon')!;
    if (!this.s.gear['dragon']) { toast(m.none, 4200); return; }
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!this.flying) {
      if (this.riding) this.toggleRide();
      this.flying = true;
      body.checkCollision.none = true;
      this.dragonShadow = this.add.ellipse(this.player.x, this.player.y + 6, 22, 7, 0x000000, 0.28);
      this.dragon = this.add.sprite(this.player.x, this.player.y - 14, activePath() === 'angular' ? 'dragon-ng' : activePath() === 'llm' ? 'dragon-ai' : activePath() === 'forest' ? 'dragon-fw' : 'dragon', '0');
      this.liftHero(20);
      this.cameras.main.shake(120, 0.003);
      toast(`${mountLine(m.start, def.name)} (${isTouch ? m.icon : 'F'} to ${m.stop})`, 2200);
    } else {
      const tx = Math.floor(this.player.x / TS), ty = Math.floor((this.player.y + 5) / TS);
      const blocked = [[-4, 0], [4, 0]].some(([dx]) => isBlocked(this.grid, Math.floor((this.player.x + dx) / TS), ty)) || isBlocked(this.grid, tx, ty);
      if (blocked) { toast('Nowhere to land here. Find open ground.'); return; }
      this.flying = false;
      body.checkCollision.none = this.observer;
      this.dragon?.destroy(); this.dragon = undefined;
      this.dragonShadow?.destroy(); this.dragonShadow = undefined;
      this.liftHero(0);
    }
    this.keyBar();
  }

  // ---------- observer mode (admin) ----------
  observerUi() {
    document.getElementById('obsctl')?.remove();
    if (!this.registry.get('admin') || this.ghost) return;
    const el = document.createElement('div');
    el.id = 'obsctl';
    el.innerHTML = this.observer
      ? `<select class="btn">${regions.map(r => `<option value="${r.id}" ${r.id === this.region.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select><button class="btn primary" data-o="exit">Exit observer</button>`
      : `<button class="btn" data-o="enter" title="Admin only: fly over every region without saving">Observer</button>`;
    document.body.appendChild(el);
    el.querySelector<HTMLSelectElement>('select')?.addEventListener('change', e => {
      const id = (e.target as HTMLSelectElement).value;
      this.scene.restart({ region: id, spawn: 'camp', observer: true });
    });
    el.querySelector<HTMLButtonElement>('[data-o]')!.onclick = () => {
      if (isOpen() || (this.busy && !this.observer)) return;
      if (!this.observer) {
        this.registry.set('obsBackup', { pos: { ...this.s.pos }, region: this.s.region });
        saveState(this.s, true);
        this.scene.restart({ region: this.region.id, observer: true });
      } else {
        const b = this.registry.get('obsBackup') as { pos: { x: number; y: number }; region: string } | undefined;
        if (b) { this.s.pos = b.pos; this.s.region = b.region; }
        saving.off = false;
        this.scene.restart({ region: this.s.region });
      }
    };
  }

  // ---------- zoom & map labels ----------
  labels: Phaser.GameObjects.Text[] = [];
  zoomLevel = 0;
  zoomBeforeMap = 0;
  buildLabels() {
    const r = this.region;
    const groveOpen = this.groveOpen();
    const mk = (x: number, y: number, text: string, color = '#f0e6d0') => {
      const t = this.add.text(x * TS + 8, y * TS - 4, text, { fontFamily: 'Georgia, serif', fontSize: '28px', color, stroke: '#000', strokeThickness: 6 })
        .setOrigin(0.5, 1).setDepth(20000).setVisible(false);
      this.labels.push(t);
    };
    for (const q of r.quests) mk(q.x, q.y, `${q.enemy}\n${q.topic}`);
    for (const b of r.bosses) if (!b.hidden || groveOpen) mk(b.x, b.y - 2, b.name, '#ff8a70');
    for (const f of r.forges) mk(f.x, f.y, f.name, '#a0d8ff');
    for (const l of this.extraLabels) mk(l.x, l.y, l.text, l.color);
    if (wears(this.s, 'eye') && this.wmap.grove && !groveOpen) mk(this.wmap.grove.x + 5, this.wmap.grove.y + 4, '◈ Hidden grove', '#9ad8ff');
    mk(this.camp.x, this.camp.y, 'Campfire', '#f8c060');
    mk(PROVING.x, PROVING.y - 2, 'The Coliseum', '#f8e070');
    for (const g of GATES) {
      const { target, open } = this.gateInfo(g.dir);
      if (target) mk(g.x, g.y, `${open ? '' : 'Sealed: '}${target.name}`, open ? '#9ad8ff' : '#b08ad8');
    }
    const t = this.add.text((MAP_W * TS) / 2, 40, this.region.name, { fontFamily: 'Georgia, serif', fontSize: '56px', color: '#e8c170', stroke: '#000', strokeThickness: 10 })
      .setOrigin(0.5, 0).setDepth(20000).setVisible(false).setData('title', true);
    this.labels.push(t);
    this.applyLabels();
  }

  /** map labels (monster names and topics) can be switched off; the choice is remembered in this browser */
  labelsOn = (() => { try { return localStorage.getItem('pythonborne.labels') === 'on'; } catch { return false; } })(); // off until the player turns them on
  toggleLabels() {
    this.labelsOn = !this.labelsOn;
    try { localStorage.setItem('pythonborne.labels', this.labelsOn ? 'on' : 'off'); } catch { /* storage unavailable */ }
    this.applyLabels();
    toast(this.labelsOn ? 'Map labels shown' : 'Map labels hidden (press L to show them again)', 1800);
    const b = document.querySelector<HTMLButtonElement>('#zoomctl [data-z=labels]');
    if (b) b.classList.toggle('off', !this.labelsOn);
  }
  applyLabels() {
    const zoomedOut = this.zoomLevel < 1.9;
    if (zoomedOut && this.player && this.mapFog && this.fogAt !== `${Math.round(this.player.x / 12)},${Math.round(this.player.y / 12)}`) { this.fogAt = `${Math.round(this.player.x / 12)},${Math.round(this.player.y / 12)}`; this.redrawMapFog(); }
    for (const t of this.labels) {
      const fogged = !t.getData('title') && this.fogged(Math.floor(t.x / TS), Math.floor((t.y + 6) / TS));
      t.setVisible(zoomedOut && !fogged && (this.labelsOn || !!t.getData('title'))); t.setScale(0.5 / (this.zoomLevel || 1));
    }
    this.mapFog?.setVisible(true); // the fog is there zoomed in too: you only see around you until you read the stele
    for (const ic of this.steleIcons) ic.setVisible(this.steleSeen(ic.getData('sec')) && !this.mapRevealed(ic.getData('sec'))).setScale(zoomedOut ? Math.max(1, 1.6 / (this.zoomLevel || 1)) : 1);
    if (this.mapMarker) { this.mapMarker.setVisible(zoomedOut); this.mapMarker.setScale(2 / (this.zoomLevel || 1)); }
  }

  minZoom() { const { width, height } = this.scale; return Math.min(width / (MAP_W * TS), height / (MAP_H * TS)); }
  setZoom(z: number) {
    const cam = this.cameras.main;
    this.zoomLevel = Phaser.Math.Clamp(z, this.minZoom(), 6);
    cam.setZoom(this.zoomLevel);
    const { width, height } = this.scale;
    const overview = width / this.zoomLevel >= MAP_W * TS - 1 || height / this.zoomLevel >= MAP_H * TS - 1;
    if (overview) { cam.removeBounds(); cam.stopFollow(); cam.centerOn((MAP_W * TS) / 2, (MAP_H * TS) / 2); }
    else if (this.player) { cam.setBounds(0, 0, MAP_W * TS, MAP_H * TS); cam.startFollow(this.player, true, 0.15, 0.15); }
    this.applyLabels();
  }
  toggleMap() {
    if (this.zoomLevel > this.minZoom() + 0.01) { this.zoomBeforeMap = this.zoomLevel; this.setZoom(this.minZoom()); }
    else this.setZoom(this.zoomBeforeMap || 3);
  }
  zoomControls() {
    document.getElementById('zoomctl')?.remove();
    const z = document.createElement('div');
    z.id = 'zoomctl';
    z.innerHTML = `<button class="btn coop-quick" data-z="coop" title="Co-op: go online, plant your flame, raise your mirror"></button><button class="btn" data-z="menu" title="Menu (Esc)">☰ Menu</button><button class="btn" data-z="in" title="Zoom in (+ or mouse wheel)">+</button><button class="btn" data-z="out" title="Zoom out (-)">−</button><button class="btn ${this.labelsOn ? '' : 'off'}" data-z="labels" title="${cosy() ? 'Show or hide names on the map (L)' : 'Show or hide monster names on the map (L)'}">Labels</button><button class="btn col-quick" data-z="coliseum" title="${cosy() ? 'The Village Fair: friendly matches and the board (P)' : 'The Coliseum: duels and the leaderboard (P)'}">${cosy() ? '🎪 Village Fair' : '⚔ Coliseum'}</button>`;
    document.body.appendChild(z);
    z.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.onclick = () => {
      if (isOpen()) return;
      if (b.dataset.z === 'in') this.setZoom(this.zoomLevel * 1.25);
      else if (b.dataset.z === 'out') this.setZoom(this.zoomLevel / 1.25);
      else if (b.dataset.z === 'labels') this.toggleLabels();
      else if (b.dataset.z === 'coliseum') this.coliseum();
      else if (b.dataset.z === 'menu') this.openMenu();
      else if (b.dataset.z === 'coop') this.guard(() => this.coopLayer.menu());
      else this.toggleMap();
    });
  }

  // ---------- chests ----------
  placeChest(c: ChestDef) {
    if (this.chestSprites.has(c.id)) return;
    if (c.hidden && !this.s.broken.includes(this.bk(c.x, c.y))) return;
    const opened = !!this.s.chests[c.id];
    const spr = this.add.sprite(c.x * TS + 8, c.y * TS + 8, 'chest', opened ? '1' : '0').setDepth(c.y * TS + 8);
    this.chestSprites.set(c.id, spr);
    const body = this.physics.add.staticImage(c.x * TS + 8, c.y * TS + 10, 'chest', '0').setVisible(false);
    (body.body as Phaser.Physics.Arcade.StaticBody).setSize(12, 9);
    this.time.delayedCall(0, () => this.physics.add.collider(this.player, body));
    this.interactables.push({ kind: 'sign', x: c.x, y: c.y, radius: 1.3, data: c,
      label: () => !this.s.chests[c.id] ? 'Open the chest' : c.content !== 'mimic' ? 'An empty chest' : cosy() ? 'The shy chest · chat again' : 'The dead Fanged Coffer · face it again',
      act: () => { if (!this.s.chests[c.id] || c.content === 'mimic') this.openChest(c); } });
  }

  openChest(c: ChestDef) {
    const spr = this.chestSprites.get(c.id)!;
    if (c.content === 'mimic') return this.mimicFight(c, spr);
    const kind = c.content;
    this.guard(async () => {
      spr.setFrame('1');
      await game.claim(this.s, { reason: 'chest', ref: c.id, refill: kind === 'break' });
      const tip = this.drawTip(kind);
      saveState(this.s, true);
      await this.showTip(tip, kind);
    });
  }

  drawTip(kind: 'python' | 'tech' | 'fun' | 'break'): Tip {
    const T = tomePools();
    const pool = { python: T.code, tech: T.craft, fun: funFacts, break: breaks }[kind];
    const fresh = pool.filter(t => !this.s.tome.includes(t.id));
    const tip = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    if (kind !== 'break' && !this.s.tome.includes(tip.id)) this.s.tome.push(tip.id);
    return tip;
  }

  async showTip(tip: Tip, kind: 'python' | 'tech' | 'fun' | 'break' | 'page') {
    const head = {
      python: [tomePools().codeChest, tip.source ?? ''],
      page: ['A torn page', tip.source ?? ''],
      tech: [tomePools().craftChest, tip.source ?? tomePools().craftName],
      fun: ['A curious note', 'Nothing to do with code'],
      break: ['A quiet hearth', 'You feel rested. HP and flasks restored.'],
    }[kind];
    await dialog(`<div class="subtitle" style="margin-bottom:2px">${esc(head[0])}${head[1] ? ' · ' + esc(head[1]) : ''}</div>
      <div class="title">${esc(tip.title)}</div>
      <p style="line-height:1.6;font-size:16px">${esc(tip.text).replace(/\n/g, '<br>')}</p>
      ${tip.code ? `<pre class="code">${highlight(tip.code)}</pre>` : ''}
      ${kind !== 'break' ? `<p class="meta">Added to your Tome (read it any time at the campfire).${kind === 'page' ? '' : ' +20 embers'}</p>` : ''}`,
      [{ label: kind === 'break' ? "I'm back" : 'Continue', value: 'ok', primary: true, key: 'Enter' }]);
  }

  /** A Fanged Coffer: a chest with teeth. It bites at once, and there is no running from it. */
  mimicFight(c: ChestDef, spr: Phaser.GameObjects.Sprite) {
    this.guard(async () => {
      const help = this.helpOpts('chest', 'The shy chest');
      const again = !!this.s.chests[c.id];
      if (again) {
        const choice = await dialog(help ? '<div class="title">The shy chest</div><p style="line-height:1.6">It is empty now, but it remembers you and is not shy any more. It would like to play the question game again.</p><p class="meta">3 right answers · half embers · no breaks.</p>'
          : `<div class="title">Fanged Coffer</div><p class="meta">2 hits to win · each wrong answer costs 15 HP (you have ${this.s.hp}) · there is no running from it · half embers.</p>${underworldHtml('the Fanged Coffer')}`,
          help ? [{ label: 'Play again', value: 'fight', primary: true, key: 'Enter' }, { label: 'Not now', value: 'leave', key: 'Esc' }] : DESCEND);
        if (choice !== 'fight') return;
      }
      if (!help) {
        spr.setFrame('2');
        this.tweens.add({ targets: spr, x: spr.x + 1.5, duration: 50, yoyo: true, repeat: 5 });
        await new Promise(r => setTimeout(r, 350));
      } else if (!again) {
        this.tweens.add({ targets: spr, scaleY: 0.92, duration: 120, yoyo: true, repeat: 2 });
        await dialog('<div class="title">A shy chest</div><p style="line-height:1.6">The chest blushes and stays shut. It would like to ask you a few questions before it opens.</p><p class="meta">3 right answers open it. Slips cost a little energy, and there are no breaks.</p>',
          [{ label: 'Answer its questions', value: 'ok', primary: true, key: 'Enter' }]);
      }
      // plenty of questions: the fight only ends when it or you fall
      const pool = shuffle(this.region.quests.flatMap(q => q.questions));
      const res = await runBattle({
        kind: 'mimic', name: help ? 'The Shy Chest' : 'Fanged Coffer', subtitle: help ? 'It wants a chat before it opens' : 'The chest bites back',
        scene: help ? this.sceneFor(Math.floor(spr.x / TS), Math.floor(spr.y / TS)) : 'vault',
        foeArt: help ? { img: makeShyChest(this.canvases['chest']), sx: 0, sy: 0, w: 16, h: 16 } : { img: this.canvases['chest'], sx: 32, sy: 0, w: 16, h: 16 }, heroArt: this.heroArt(),
        questions: pool, enemyHp: help ? 3 : 2, dmgPerCorrect: 1, enemyHit: 15, embersPerCorrect: again ? rematchEmbers(15) : 15, state: this.s, hearts: true, noRetreat: true, coopTag: 'mimic', help,
      });
      if (again) {
        spr.setFrame('1');
        if (res.outcome === 'win') toast(help ? 'The shy chest wriggles happily.' : 'The Fanged Coffer snaps shut for good. Again.');
        else await this.die();
      } else if (res.outcome === 'win') {
        spr.setFrame('1');
        const got = await game.claim(this.s, { reason: 'mimic', ref: c.id });
        if (help) await this.helpFinish('chest', 'The shy chest', 'The chest opens!', [`${describeReward(got)} found`], got);
        else await banner('ENEMY FELLED', 'felled', `Fanged Coffer · ${describeReward(got)} found`);
        await this.grantAmulet('pact');
      } else {
        await this.die();
      }
      saveState(this.s, true);
      this.spawnPhantoms();
    });
  }


  // ---------- sword ----------
  swing() {
    if (this.swingCooldown > 0) return;
    this.swingCooldown = 320;
    const dir = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] }[this.facing as 'right']!;
    const ang = { right: 0, down: 90, left: 180, up: -90 }[this.facing as 'right']!;
    const sx = this.player.x + dir[0] * 10, sy = this.player.y + 2 + dir[1] * 10;
    if (cosy()) this.tendFx(sx, sy);
    else this.swingFx(wielded(this.s), sx, sy, dir, ang);
    this.tweens.add({ targets: this.player, x: this.player.x + dir[0] * 2, y: this.player.y + dir[1] * 2, duration: 60, yoyo: true });

    const px = this.player.x / TS - 0.5, py = (this.player.y + 4) / TS - 0.5;
    const tx = Math.round(px + dir[0] * 0.9), ty = Math.round(py + dir[1] * 0.9);
    // wildlife: two blows and it falls (a few embers for your trouble)
    // Hearthwood's animals are friends, not prey: the swing passes them by
    const struck = cosy() ? undefined : this.fauna?.strike(sx, sy, this.time.now);
    if (struck === 'killed') { void game.claim(this.s, { reason: 'wildlife', ref: this.region.id }); saveState(this.s); this.updateHud(); toast('+3 embers'); return; }
    if (struck === 'hit') return;
    // chests can be opened with the sword too
    for (const c of this.wmap.chests) {
      if (c.x === tx && c.y === ty && this.chestSprites.has(c.id) && !this.s.chests[c.id]) { this.openChest(c); return; }
    }
    // a wanderer standing in the way of the blade
    const n = NPCS.find(nn => nn.region === this.region.id);
    if (n && this.npcSpot && Math.abs(this.npcSpot.x - tx) <= 0 && Math.abs(this.npcSpot.y - ty) <= 0 && !['dead', 'looted'].includes(this.npcStatus(n))) {
      // Hearthwood: the blade never touches a neighbour; they just step back and laugh
      if (cosy()) { toast(`${n.name.split(',')[0]} hops out of the way. "Careful with that, little one!"`, 2600); return; }
      this.hitNpc(n); return;
    }
    const t = this.grid[ty]?.[tx];
    const k = key(tx, ty);
    if (t === A.T.BUSH) {
      this.breakTile(tx, ty, A.T.GRASS2, 0x4c8040, false);
      this.s.cutBushes.push(this.bk(tx, ty));
      this.bushDrop();
    } else if (this.wmap.lift && tx === this.wmap.lift.x && ty === this.wmap.lift.y && (t === A.T.TREE || t === A.T.TREE2 || t === A.T.ROCK)) {
      this.breakTile(tx, ty, A.T.STONE, 0x2f5a2c, true);
      this.placeLift();
      const sp = secretFor(this.region.id);
      if (sp) this.areaTitle(sp.door, sp.doorLine); else if (activePath() === 'angular') this.areaTitle('A rusted grate', 'Warm air rises through it. Far below, something is still burning.'); else this.areaTitle('A hidden lift', 'It hums. Far below, something is waiting.');
    } else if ((t === A.T.TREE || t === A.T.TREE2) && this.wmap.decoys.some(d => d.x === tx && d.y === ty)) {
      this.decoyCut(tx, ty);
    } else if (this.wmap.grove && tx === this.wmap.grove.door.x && ty === this.wmap.grove.door.y && t === A.T.TREE) {
      this.breakTile(tx, ty, A.T.STUMP, 0x2f5a2c, true);
      this.openGrove(true);
    } else if (t === A.T.TREE_DEAD || ((t === A.T.TREE || t === A.T.TREE2) && this.wmap.secret.has(k))) {
      this.breakTile(tx, ty, A.T.STUMP, t === A.T.TREE_DEAD ? 0x6b5a3a : 0x2f5a2c, true);
      this.giveLoot(tx, ty, t !== A.T.TREE_DEAD);
    } else if (t === A.T.ROCK_CRACKED) {
      this.breakTile(tx, ty, A.T.RUBBLE, 0x8a8478, true);
      this.giveLoot(tx, ty, false);
    } else if (t !== undefined && A.BLOCKED.includes(t as any)) {
      // clink: sparks, nothing breaks
      for (let i = 0; i < 4; i++) {
        const sp = this.add.rectangle(sx + dir[0] * 4, sy + dir[1] * 4, 1, 1, 0xfff0a0).setDepth(9999);
        this.tweens.add({ targets: sp, x: sp.x + Phaser.Math.Between(-6, 6), y: sp.y + Phaser.Math.Between(-6, 6), alpha: 0, duration: 220, onComplete: () => sp.destroy() });
      }
    }
  }

  /** the look of a swing, by weapon art (game/weapons.ts): arcs, chops, twin cuts, thrusts and spells */
  /** Hearthwood's Space is "tend": a little swish of leaves in your scarf colour, no blade */
  tendFx(sx: number, sy: number) {
    const scarf = Phaser.Display.Color.HexStringToColor(scarfColour(this.s)).color;
    const depth = this.player.y + 20;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = this.add.ellipse(sx, sy, 4, 2, i % 2 ? scarf : 0x8cc06a).setDepth(depth).setAngle(a * 57);
      this.tweens.add({ targets: leaf, x: sx + Math.cos(a) * 10, y: sy + Math.sin(a) * 6 - 4, angle: leaf.angle + 120, alpha: 0, duration: 420 + i * 20, onComplete: () => leaf.destroy() });
    }
  }

  swingFx(w: WeaponArt, sx: number, sy: number, dir: number[], ang: number) {
    const [main, hi, spark] = w.colors;
    const depth = this.player.y + 20;
    const ADD = Phaser.BlendModes.ADD;
    const sparks = (x: number, y: number, n: number, col: number, spread = 24, rise = 8, size = 1.5) => {
      for (let i = 0; i < n; i++) {
        const p = this.add.rectangle(x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread, size, size, col).setDepth(depth + 1).setBlendMode(ADD);
        this.tweens.add({ targets: p, y: p.y - rise - Math.random() * 8, x: p.x + (Math.random() - 0.5) * 6, alpha: 0, duration: 380 + Math.random() * 300, onComplete: () => p.destroy() });
      }
    };
    const arc = (x: number, y: number, scale: number, tint: number, glow = 0, delay = 0, angle = ang) => {
      const sl = this.add.sprite(x, y, 'slash', '0').setAngle(angle).setDepth(depth).setScale(scale).setVisible(delay === 0);
      if (tint !== 0xffffff) sl.setTintFill(tint);
      if (glow) try { (sl as any).preFX?.addGlow(glow, 4, 0, false, 0.1, 12); } catch { /* canvas renderer: no glow */ }
      const go = () => { sl.setVisible(true); sl.play('slash'); sl.once('animationcomplete', () => this.tweens.add({ targets: sl, alpha: 0, duration: 80, onComplete: () => sl.destroy() })); };
      if (delay) this.time.delayedCall(delay, go); else go();
      return sl;
    };
    if (w.kind === 'arc') {
      const big = w.id === 'golden' || w.id === 'ai-katana';
      const sl = arc(sx + (big ? dir[0] * 3 : 0), sy + (big ? dir[1] * 3 : 0), big ? 2 : w.id === 'steel' ? 1 : 1.4, w.id === 'steel' ? 0xffffff : main, w.id === 'steel' ? 0 : main);
      if (w.id !== 'steel') {
        const halo = this.add.sprite(sl.x, sl.y, 'slash', '0').setAngle(ang).setScale(sl.scale * 1.2).setTint(hi).setAlpha(0.45).setBlendMode(ADD).setDepth(depth - 1);
        halo.play('slash'); halo.once('animationcomplete', () => this.tweens.add({ targets: halo, alpha: 0, scale: halo.scale * 1.15, duration: 160, onComplete: () => halo.destroy() }));
        sparks(sl.x, sl.y, big ? 8 : 5, spark);
      }
    } else if (w.kind === 'heavy') {
      // one big overhead chop: the arc comes down across the facing, then the ground throws sparks
      const sl = arc(sx + dir[0] * 4, sy + dir[1] * 4, 2.2, main, main, 0, ang + 90);
      this.cameras.main.shake(90, 0.004);
      this.time.delayedCall(140, () => { sparks(sl.x, sl.y + 4, 12, spark, 18, 14, 2); });
    } else if (w.kind === 'twin') {
      // two quick cuts, crossing
      arc(sx - dir[1] * 3, sy - dir[0] * 3, 1.2, main, main, 0, ang - 25);
      arc(sx + dir[1] * 3, sy + dir[0] * 3, 1.2, hi, hi, 110, ang + 25);
      sparks(sx, sy, 4, spark, 14);
    } else if (w.kind === 'thrust') {
      // a straight lunge: a long thin streak shooting forward, with a trail of shards
      const len = 26, bar = this.add.rectangle(this.player.x + dir[0] * 6, this.player.y + 2 + dir[1] * 6, dir[0] ? 4 : 2, dir[1] ? 4 : 2, main).setDepth(depth).setBlendMode(ADD);
      this.tweens.add({ targets: bar, x: bar.x + dir[0] * len, y: bar.y + dir[1] * len, scaleX: dir[0] ? 6 : 1, scaleY: dir[1] ? 6 : 1, alpha: 0.2, duration: 160, onComplete: () => bar.destroy() });
      for (let i = 0; i < 6; i++) this.time.delayedCall(i * 22, () => sparks(this.player.x + dir[0] * (8 + i * 4), this.player.y + 2 + dir[1] * (8 + i * 4), 1, i % 2 ? spark : hi, 4, 4, 2));
    } else if (w.kind === 'arcane') {
      // a magic circle: a ring of runes blooms where you point, and motes spiral up out of it
      const cx = sx + dir[0] * 4, cy = sy + dir[1] * 4;
      const ring = this.add.circle(cx, cy, 3).setStrokeStyle(1.5, main, 1).setDepth(depth).setBlendMode(ADD);
      const inner = this.add.circle(cx, cy, 2).setStrokeStyle(1, hi, 0.9).setDepth(depth).setBlendMode(ADD);
      this.tweens.add({ targets: ring, radius: 13, alpha: 0, duration: 420, ease: 'Cubic.out', onComplete: () => ring.destroy() });
      this.tweens.add({ targets: inner, radius: 8, alpha: 0, duration: 360, ease: 'Cubic.out', onComplete: () => inner.destroy() });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, rune = this.add.rectangle(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 2, 2, i % 2 ? hi : spark).setDepth(depth + 1).setBlendMode(ADD);
        this.tweens.add({ targets: rune, x: cx + Math.cos(a + 1.2) * 12, y: cy + Math.sin(a + 1.2) * 12 - 6, alpha: 0, angle: 180, duration: 520, ease: 'Sine.out', onComplete: () => rune.destroy() });
      }
      const flash = this.add.circle(cx, cy, 6, hi, 0.5).setDepth(depth).setBlendMode(ADD);
      this.tweens.add({ targets: flash, alpha: 0, scale: 0.3, duration: 220, onComplete: () => flash.destroy() });
    } else if (w.kind === 'lightning') {
      // a short bolt strikes down in front of you, zig-zagging out of the sky
      const tx = sx + dir[0] * 8, ty = sy + dir[1] * 8;
      const g = this.add.graphics().setDepth(depth + 2).setBlendMode(ADD);
      const bolt = (col: number, width: number, jitter: number) => {
        g.lineStyle(width, col, 1); g.beginPath(); g.moveTo(tx + (Math.random() - 0.5) * 6, ty - 34);
        for (let k = 1; k <= 5; k++) g.lineTo(tx + (Math.random() - 0.5) * jitter, ty - 34 + (34 * k) / 5);
        g.strokePath();
      };
      bolt(main, 3, 10); bolt(hi, 1, 6);
      this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
      const boom = this.add.circle(tx, ty, 4, hi, 0.8).setDepth(depth + 1).setBlendMode(ADD);
      this.tweens.add({ targets: boom, scale: 3, alpha: 0, duration: 300, onComplete: () => boom.destroy() });
      sparks(tx, ty, 8, spark, 10, 6);
      this.cameras.main.flash(60, 200, 200, 255, false);
    } else if (w.kind === 'crescent') {
      // a wide crescent that sweeps all the way round you, trailing wisps
      for (let k = 0; k < 3; k++) arc(this.player.x + Math.cos(((ang + k * 70 - 70) * Math.PI) / 180) * 9, this.player.y + 2 + Math.sin(((ang + k * 70 - 70) * Math.PI) / 180) * 9, 1.5, k === 1 ? hi : main, main, k * 60, ang + k * 70 - 70);
      this.time.delayedCall(120, () => sparks(this.player.x, this.player.y, 8, spark, 30, 10));
    }
  }

  breakTile(x: number, y: number, to: number, color: number, permanent: boolean) {
    this.ground.putTileAt(this.tileFor(to, x, y), x, y);
    this.grid[y][x] = to;
    if (permanent && !this.s.broken.includes(this.bk(x, y))) this.s.broken.push(this.bk(x, y));
    const cx = x * TS + 8, cy = y * TS + 8;
    for (let i = 0; i < 9; i++) {
      const d = this.add.rectangle(cx, cy, 2, 2, color).setDepth(9999);
      this.tweens.add({ targets: d, x: cx + Phaser.Math.Between(-12, 12), y: cy + Phaser.Math.Between(-12, 8), alpha: 0, duration: 380 + Math.random() * 200, ease: 'Quad.out', onComplete: () => d.destroy() });
    }
    this.cameras.main.shake(80, 0.002);
    if (cosy() && to === A.T.STUMP) {
      // Hearthwood: the tree is stacked as firewood beside its stump, so nothing goes to waste
      for (let i = 0; i < 5; i++) {
        const lg = this.add.rectangle(cx + Phaser.Math.Between(-6, 6), cy - 14, 4, 3, 0xd8b480).setStrokeStyle(1, 0x5a3e24).setDepth(9999);
        const [lx, ly] = [[2, 11], [6, 11], [10, 11], [4, 7], [8, 7]][i];
        this.tweens.add({ targets: lg, x: x * TS + lx + 2.5, y: y * TS + ly + 2.5, delay: i * 70, duration: 260, ease: 'Bounce.out', onComplete: () => lg.destroy() });
      }
      this.floatText(cx, cy - 8, 'firewood for the hearth', '#c89a50');
    }
  }

  floatText(x: number, y: number, text: string, color = '#e8c170') {
    const t = this.add.text(x, y, text, { fontFamily: 'monospace', fontSize: '8px', color, stroke: '#000', strokeThickness: 2 })
      .setOrigin(0.5).setDepth(10000).setResolution(this.cameras.main.zoom * 2);
    this.tweens.add({ targets: t, y: y - 14, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  giveLoot(x: number, y: number, secretTree: boolean) {
    const loot = this.wmap.loot[key(x, y)] ?? { kind: 'none' };
    const cx = x * TS + 8, cy = y * TS;
    if (secretTree) toast('The tree was hollow…');
    if (loot.kind === 'embers') { void game.claim(this.s, { reason: 'map-loot', ref: key(x, y), embers: loot.n }); this.floatText(cx, cy, `+${loot.n}`); }
    else if (loot.kind === 'flask') {
      void game.claim(this.s, { reason: 'map-loot', ref: key(x, y), skip: loot.level });
      const name = ['', 'I', 'II', 'III'][loot.level];
      const what = ['', 'entry', 'entry & specialist', 'any'][loot.level];
      this.floatText(cx, cy, `Skip Flask ${name}`, ['', '#6ab0f0', '#b07ad8', '#f0c040'][loot.level]);
      toast(`Skip Flask ${name} found. It skips ${what} questions (they count as a hit).`, 4000);
    } else if (loot.kind === 'chest') {
      const c = this.wmap.chests.find(c => c.id === loot.id);
      if (c) { this.time.delayedCall(10, () => this.placeChest(c)); toast('Something was hidden inside!'); }
    }
    saveState(this.s);
    this.updateHud();
  }

  async bushDrop() {
    const cx = this.player.x, cy = this.player.y - 10;
    const got = await game.claim(this.s, { reason: 'bush', ref: this.region.id });
    if (got.embers) this.floatText(cx, cy, `+${got.embers}`);
    else if (got.skip) { this.floatText(cx, cy, 'Skip Flask I', '#6ab0f0'); toast('Skip Flask I found in the bush.'); }
    else if (Math.random() < 0.04 / 0.92) {
      // a torn page of the tome (client-side collection of tips)
      const fresh = tomePools().code.filter(t => !this.s.tome.includes(t.id));
      if (fresh.length) {
        const tip = fresh[Math.floor(Math.random() * fresh.length)];
        this.s.tome.push(tip.id);
        this.guard(() => this.showTip(tip, 'page'));
      }
    }
    saveState(this.s);
    this.updateHud();
  }

  /** Hearthwood: signs on the map of who you have helped (heart, flowers, stars) and who still needs you (?) */
  helpMarks = new Map<string, Phaser.GameObjects.GameObject[]>();
  markHelp(id: string, x: number, y: number, helped: boolean, tall = 16) {
    this.helpMarks.get(id)?.forEach(o => o.destroy());
    const out: Phaser.GameObjects.GameObject[] = [];
    const top = y - tall / 2 - 7;
    if (helped) {
      out.push(this.add.image(x, y + tall / 2 - 2, 'help-flowers').setDepth(y - 1));
      const heart = this.add.image(x, top, 'help-heart').setDepth(y + 40);
      this.tweens.add({ targets: heart, y: top - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      out.push(heart);
      const stars = this.s.helpStars?.[id];
      if (stars) out.push(this.add.image(x, y + tall / 2 + 5, 'help-stars-' + stars).setDepth(y + 40));
    } else {
      const q = this.add.image(x + 7, top + 2, 'help-muddle').setDepth(y + 40).setAlpha(0.9);
      this.tweens.add({ targets: q, angle: { from: -6, to: 6 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      out.push(q);
    }
    this.helpMarks.set(id, out);
  }

  refreshBanners() {
    if (cosy()) {
      for (const q of this.region.quests) {
        const helped = !!this.s.quests[q.id]?.cleared;
        this.markHelp(q.id, q.x * TS + 8, q.y * TS + 8, helped);
        // a helped neighbour is happy: little hops instead of a worried sway
        const spr = this.campSprites.get(q.id);
        if (helped && spr && !spr.getData('happy')) {
          spr.setData('happy', true);
          this.tweens.killTweensOf(spr);
          spr.y = q.y * TS + 8;
          this.tweens.add({ targets: spr, y: spr.y - 4, duration: 180, yoyo: true, repeat: 1, repeatDelay: 60, hold: 0, loop: -1, loopDelay: 1800 + Math.random() * 1500, ease: 'Quad.out' });
        }
      }
      return;
    }
    for (const q of this.region.quests) {
      if (this.s.quests[q.id]?.cleared && !this.bannerSprites.has(q.id)) {
        const b = this.add.image(q.x * TS + 8 + 12, q.y * TS + 8 - 6, 'banner').setDepth(q.y * TS);
        this.bannerSprites.set(q.id, b);
        const spr = this.campSprites.get(q.id);
        if (spr) this.layFallen(spr, q.y * TS + 8);
      }
    }
  }

  /** a felled foe stays where it fell: grey, still, lying on its side */
  layFallen(spr: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image, y: number) {
    if (spr.getData('fallen')) return;
    spr.setData('fallen', true);
    this.tweens.killTweensOf(spr);
    if (spr instanceof Phaser.GameObjects.Sprite) spr.anims.stop();
    spr.setScale(1).setTint(0x8a8690).setAlpha(0.8).setAngle(90).setY(y + 3).setDepth(y - 2);
  }

  markBossDefeated(b: Boss) {
    void publishEntry(this.s);
    if (cosy()) {
      // Hearthwood: a befriended grump stays, happy, with a heart and their stars; talking to them is just a chat
      const img = this.bossSprites.get(b.id);
      this.interactables = this.interactables.filter(i => i.data !== b);
      if (img) {
        this.markHelp(b.id, img.x, img.y + 8, true, 40);
        this.interactables.push({ kind: 'sign', x: b.x, y: b.y, radius: 2.6, data: b,
          label: () => `${b.name}, your friend${this.s.helpStars?.[b.id] ? ' ' + starText(this.s.helpStars[b.id]) : ''}`,
          act: () => this.startBoss(b) });
      }
      if (!b.field && this.fog) { this.fog.destroy(); this.fog = undefined; }
      return;
    }
    // the slain boss stays where it fell, grey and on its side
    const img = this.bossSprites.get(b.id);
    this.interactables = this.interactables.filter(i => i.data !== b);
    if (img) {
      this.layFallen(img, img.y + 8);
      this.interactables.push({ kind: 'sign', x: b.x, y: b.y, radius: 2.2, data: b,
        label: () => `${b.name} lies slain · face it again`, act: () => this.startBoss(b) });
    }
    if (!b.field && this.fog) { this.fog.destroy(); this.fog = undefined; }
  }

  refreshDrop() {
    this.dropSprite?.destroy();
    this.dropSprite = undefined;
    if (this.s.drop && (this.s.drop.region ?? 'python-core') === this.region.id) {
      const d = this.s.drop;
      this.dropSprite = this.add.image(d.x * TS + 8, d.y * TS + 8, 'drop').setDepth(d.y * TS);
      this.tweens.add({ targets: this.dropSprite, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
    }
  }

  // ---------- phantoms ----------
  originOf(qid: string): { x: number; y: number } {
    const r = this.region;
    for (const q of r.quests) if ([...q.questions, ...(q.deep ?? [])].some(x => x.id === qid)) return q;
    for (const b of r.bosses) if (b.hard.some(x => x.id === qid)) return b.field ? b : { x: GATE.x, y: GATE.y + 2 };
    return this.camp;
  }

  spawnPhantoms() {
    this.phantomSprites.forEach(p => p.sprite.destroy());
    this.phantomSprites = [];
    const due = this.observer ? [] : duePhantoms(this.s).filter(id => (regionOfQuestion(id) ?? 'python-core') === this.region.id);
    const groups = new Map<string, string[]>();
    for (const id of due) {
      // a question that no longer exists is forgotten (only judged once every path's content is here)
      if (!questionById(id)) { if (allPathsLoaded()) delete this.s.phantoms[id]; continue; }
      const o = this.originOf(id);
      const key = o.x + ',' + o.y;
      groups.set(key, [...(groups.get(key) ?? []), id]);
    }
    for (const [key, ids] of groups) {
      const [ox, oy] = key.split(',').map(Number);
      for (let i = 0; i < ids.length; i += 6) {
        const chunk = ids.slice(i, i + 6);
        let px = ox, py = oy + 2;
        for (let t = 0; t < 30; t++) {
          const cx = ox + Phaser.Math.Between(-3, 3), cy = oy + Phaser.Math.Between(-3, 3);
          if (!isBlocked(this.grid, cx, cy) && (cx !== ox || cy !== oy)) { px = cx; py = cy; break; }
        }
        const spr = this.add.image(px * TS + 8, py * TS + 8, cosy() ? 'note' : 'phantom').setAlpha(cosy() ? 0.95 : 0.75).setDepth(py * TS + 8);
        if (cosy()) this.tweens.add({ targets: spr, y: spr.y - 3, angle: 8, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        else this.tweens.add({ targets: spr, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 });
        this.phantomSprites.push({ sprite: spr, ids: chunk });
      }
    }
    this.updateHud();
  }

  wanderPhantoms() {
    if (this.busy || isOpen()) return;
    for (const p of this.phantomSprites) {
      const tx = Math.floor(p.sprite.x / TS) + Phaser.Math.Between(-1, 1);
      const ty = Math.floor(p.sprite.y / TS) + Phaser.Math.Between(-1, 1);
      if (isBlocked(this.grid, tx, ty)) continue;
      this.tweens.add({ targets: p.sprite, x: tx * TS + 8, y: ty * TS + 8, duration: 1600, ease: 'Sine.inOut' });
    }
  }

  // ---------- HUD ----------
  hudEl!: HTMLDivElement;
  promptEl!: HTMLDivElement;
  buildHud() {
    ['hud', 'prompt', 'help', 'biomeTint'].forEach(id => document.getElementById(id)?.remove());
    const tint = document.createElement('div'); tint.id = 'biomeTint'; document.body.appendChild(tint);
    this.currentBiome = -1;
    this.hudEl = document.createElement('div'); this.hudEl.id = 'hud'; document.body.appendChild(this.hudEl);
    this.promptEl = document.createElement('div'); this.promptEl.id = 'prompt'; document.body.appendChild(this.promptEl);
    // on phones the prompt itself is a button
    this.promptEl.addEventListener('pointerdown', e => { if (!isTouch) return; e.preventDefault(); this.pressed.add(this.flying ? 'f' : 'e'); });
    const h = document.createElement('div'); h.id = 'help';
    document.body.appendChild(h);
    this.keyBar();
    this.updateHud();
  }
  /** the keys in the corner; redrawn when you earn, mount or leave something to ride or fly */
  keyBar() {
    const h = document.getElementById('help');
    if (!h) return;
    const { ride, fly } = MOUNTS[activePath()];
    const keys = `${this.s.gear['steed'] && !this.flying ? ` · H: ${this.riding ? ride.stop : ride.go}` : ''}${this.s.gear['dragon'] ? ` · F: ${this.flying ? fly.stop : fly.go}` : ''}`;
    h.innerHTML = `<span class="keys">WASD: move · Space: ${cosy() ? 'tend' : 'sword'} · E: interact · C: character${keys} · M / wheel: map · L: labels · P: ${cosy() ? 'fair' : 'coliseum'} · Esc: menu<br></span><span style="color:#e8c170">${esc(this.region.name)}</span>`;
  }

  updateHud() {
    const s = this.s, max = maxHp(s), r = this.region;
    if (this.ghost) { this.hudEl.innerHTML = `<div class="line"><span class="coop-blue">Phantom</span><span>${esc(r.name)} · ${esc(coop.session?.peer.handle ?? 'host')}'s world</span></div><div class="line" style="color:#9a93a8">${this.s.hp} HP · your host leads; their fights pull you in</div>`; return; }
    if (this.observer) { this.hudEl.innerHTML = `<div class="line"><span class="gold">Observer</span><span>${esc(r.name)}</span></div><div class="line" style="color:#9a93a8">No saving, no fights, walls don't stop you.</div>`; return; }
    const phantoms = this.phantomSprites.reduce((n, p) => n + p.ids.length, 0);
    this.hudEl.innerHTML = `
      <div class="bar hp"><i style="width:${Math.max(0, (100 * s.hp) / max)}%"></i></div>
      <div class="line"><span class="gold" title="Your rank on the Path">${esc(rankTitle(landsCleared(s), s.path))}</span></div>
      <div class="line"><span>${Math.max(0, s.hp)}/${max} ${cosy() ? 'energy' : 'HP'}</span><span>Lv ${s.level}</span><span class="embers">◆ ${s.embers}</span><span>${cosy() ? 'Cordials' : 'Flasks'} ${s.flasks}</span></div>
      <div class="line" style="color:#9a93a8;margin-top:2px"><span>${esc(r.stat)} mastery ${mastery(s, r.id)}/${r.quests.length}</span><span>${weaponName(s.weapon)}</span>${s.skip[1] + s.skip[2] + s.skip[3] ? `<span>Skip ${s.skip[1]}/${s.skip[2]}/${s.skip[3]}</span>` : ''}${phantoms ? `<span style="color:#b8b0f0">${phantoms} phantoms</span>` : ''}</div>
      ${s.drop && (s.drop.region ?? 'python-core') === r.id ? `<div class="line" style="color:#f09a30;margin-top:2px">Your lost embers (${s.drop.embers}) await where you fell.</div>` : ''}`;
  }

  // ---------- loop ----------
  update(_t: number, dt: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const k = this.keys;
    syncTouch(!(this.busy || isOpen()), this.s.gear as Record<string, boolean>, MOUNTS[activePath()]);
    this.syncMapMarker();
    this.fogFollow();
    this.coopLayer?.update(dt);
    this.echoes?.update(dt);
    if (this.busy || isOpen()) {
      body.setVelocity(0, 0);
      this.player.anims.stop();
      this.promptEl.style.display = 'none';
      return;
    }
    const hit = (key: string) => { const h = this.pressed.has(key); this.pressed.delete(key); return h; };
    if (hit('escape')) { this.openMenu(); return; }
    if (hit('c') && !this.observer) { this.openCharacterScreen(); return; }
    if (hit('h') && !this.observer && !this.flying) this.toggleRide();
    if (hit('f') && !this.observer) this.toggleFly();
    this.swingCooldown -= dt;
    if (hit('space') && !this.riding && !this.flying && !this.observer) this.swing();
    // poison mire drags at your feet (not while flying)
    const onPoison = !this.flying && !this.observer && this.grid[Math.round((this.player.y + 4) / TS - 0.5)]?.[Math.round(this.player.x / TS - 0.5)] === A.T.POISON;
    if (onPoison && !this.poisonWarned) { this.poisonWarned = true; toast('The poison mire clings to your feet.', 2200); }
    const speed = this.observer && !this.ghost ? 240 : this.flying ? 270 : 85 * (this.riding ? (activePath() === 'sd' ? CAR_TIERS[this.carTier()].speed : 1.9) : 1) * (this.s.gear['messenger-boots'] ? 1.2 : 1) * (wears(this.s, 'petal') ? 1.15 : 1) * (onPoison ? POISON_SLOW : 1);
    let vx = 0, vy = 0;
    if (k.A.isDown || k.LEFT.isDown) vx -= 1;
    if (k.D.isDown || k.RIGHT.isDown) vx += 1;
    if (k.W.isDown || k.UP.isDown) vy -= 1;
    if (k.S.isDown || k.DOWN.isDown) vy += 1;
    if (!vx && !vy && (stick.x || stick.y)) { vx = stick.x; vy = stick.y; }
    const len = Math.hypot(vx, vy) || 1;
    body.setVelocity((vx / len) * speed, (vy / len) * speed);
    if (vx || vy) {
      this.facing = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
      this.player.anims.play('walk-' + this.facing, true);
    } else {
      this.player.anims.stop();
      this.player.setFrame({ down: '0', up: '2', right: '4', left: '6' }[this.facing]!);
    }
    this.player.setDepth(this.player.y);
    this.companionTick(!!(vx || vy));

    const px = this.player.x / TS - 0.5, py = (this.player.y + 4) / TS - 0.5;
    this.s.pos = { x: Math.round(px), y: Math.round(py) };
    this.biomeTick(dt);
    this.fauna?.update(this.time.now, this.player);
    if (this.flying) {
      this.promptEl.style.display = 'block';
      this.promptEl.innerHTML = `<span class="kbd">F</span>Land`;
      this.pressed.delete('e'); this.pressed.delete('enter');
      return;
    }
    if (this.ghost) { this.promptEl.style.display = 'none'; this.pressed.delete('e'); this.pressed.delete('enter'); return; }
    if (this.observer) {
      this.promptEl.style.display = 'none';
      const go = hit('e') || hit('enter');
      for (const it of this.interactables) {
        if (!/^(East|West): travel/.test(it.label()) || Math.hypot(px - it.x, py - it.y) >= it.radius) continue;
        this.promptEl.style.display = 'block'; this.promptEl.innerHTML = `<span class="kbd">E</span>${esc(it.label())}`;
        if (go) it.act();
      }
      return;
    }

    // recover dropped embers
    if (this.s.drop && (this.s.drop.region ?? 'python-core') === this.region.id && Math.hypot(px - this.s.drop.x, py - this.s.drop.y) < 0.8) {
      void game.recoverDrop(this.s).then(n => {
        this.refreshDrop(); this.updateHud(); saveState(this.s, true);
        toast(`Embers recovered: ${n}`);
      });
    }
    // phantom ambush
    this.autoCooldown -= dt;
    for (const p of this.phantomSprites) {
      if (Math.hypot(px - (p.sprite.x / TS - 0.5), py - (p.sprite.y / TS - 0.5)) < 0.7 && this.autoCooldown <= 0) {
        this.autoCooldown = 1500;
        this.phantomFight(p);
        return;
      }
    }

    // things that act on their own when you come close (a herald's first greeting)
    const autoIt = this.autoCooldown <= 0 ? this.interactables.find(it => it.auto && Math.hypot(px - it.x, py - it.y) < it.radius) : undefined;
    if (autoIt) { this.autoCooldown = 1500; autoIt.act(); return; }
    let near: Interactable | null = null, best = Infinity;
    for (const it of this.interactables) {
      const d = Math.hypot(px - it.x, py - it.y);
      if (d < it.radius && d < best) { best = d; near = it; }
    }
    if (near?.auto && this.autoCooldown <= 0) { this.autoCooldown = 1500; near.act(); return; }
    if (near) {
      this.promptEl.style.display = 'block';
      this.promptEl.innerHTML = `<span class="kbd">E</span>${esc(near.label())}`;
      const e = hit('e'), en = hit('enter');
      if (e || en) near.act();
    } else { this.promptEl.style.display = 'none'; this.pressed.delete('e'); this.pressed.delete('enter'); }
  }

  async guard(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try { await fn(); } finally {
      this.busy = false;
      this.updateHud();
      // drop key states so a held key doesn't trigger again
      this.input.keyboard?.resetKeys();
      this.pressed.clear();
      this.autoCooldown = 800;
    }
  }

  openHelp() {
    this.guard(() => new Promise(res => {
      const el = layer(`<div class="panel" style="max-width:640px"><div class="hb"></div></div>`);
      const close = () => { window.removeEventListener('keydown', k, true); closeLayer(el); res(); };
      const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
      window.addEventListener('keydown', k, true);
      help(el.querySelector('.hb') as HTMLElement, close, this.s);
    }));
  }

  /**
   * The game picker: Pythonborne (the dark, hard souls-like with its three paths) or Hearthwood (the
   * cosy forest). Two games in one engine, each with its own saves. At a new game and from any fire.
   */
  /** every time the game is opened: choose what to play (or open the Study Quest tracker); the last one played is marked */
  startPick() {
    this.guard(async () => {
      startPicked = true;
      const cur = (this.s.path ?? 'python') as PathId;
      const to = await this.choosePath('start');
      if (to && to !== cur) await this.walkPath(to, !this.s.paths?.[to]);
    });
  }

  /** "Level 4 · The Starlit Athenaeum" for a path you have played, or '' */
  pathProgress(id: string): string {
    const st = (id === (this.s.path ?? 'python') ? this.s : this.s.paths?.[id]) as { level?: number; region?: string; seenIntro?: boolean } | undefined;
    if (!st) return '';
    const land = MANIFEST[id as PathId]?.find(r => r.id === st.region)?.name;
    return [st.level ? `Level ${st.level}` : '', land ?? ''].filter(Boolean).join(' · ');
  }

  async choosePath(mode: 'new' | 'switch' | 'start' = 'new'): Promise<PathId | null> {
    const cur = (this.s.path ?? 'python') as PathId;
    for (;;) {
      const game = await this.chooseGame(mode);
      if (!game) return null;
      if (game === 'hearthwood') return mode === 'switch' && cur === 'forest' ? null : 'forest';
      // (in 'start' mode the chosen game may be the one you were already playing: that just carries on)
      const p = await this.choosePythonbornePath(mode);
      if (p) return p;
      // Esc on the path list goes back to the game picker
    }
  }

  chooseGame(mode: 'new' | 'switch' | 'start'): Promise<'pythonborne' | 'hearthwood' | null> {
    return new Promise(resolve => {
      const cur = gameOf(this.s.path ?? 'python');
      const asleep = (g: string) => g === 'hearthwood' ? !!this.s.paths?.forest : ['python', 'angular', 'llm'].some(p => p !== (this.s.path ?? 'python') && this.s.paths?.[p]);
      const tag = (g: 'pythonborne' | 'hearthwood') => mode === 'new' ? 'Begin'
        : mode === 'start' ? (g === cur ? `<span style="${LAST_PILL}">▶ Last played</span>${this.pathProgress(this.s.path ?? 'python') ? ' ' + esc(this.pathProgress(this.s.path ?? 'python')) : ''}` : asleep(g) ? 'Resume where you left it' : 'Begin fresh')
        : g === cur ? (g === 'pythonborne' ? 'Choose another path' : 'You are here') : asleep(g) ? 'Resume where you left it' : 'Begin fresh';
      const el = layer(`<div class="panel game-pick" style="width:min(900px,96vw)">
        <div class="title" style="text-align:center">${mode === 'new' ? 'Which tale will you walk?' : mode === 'start' ? 'Where to today?' : 'Visit the other tale'}</div>
        <div class="subtitle" style="text-align:center">${mode === 'start' ? 'Pick up where you left off, try another tale, or open the Study Quest tracker. Each game keeps its own progress.' : 'Two games, one journey of learning. Each keeps its own progress, and you can cross between them from the menu (Esc) or at any fire.'}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:10px">
          <button class="btn" data-g="pythonborne" style="text-align:left;white-space:normal;padding:0;overflow:hidden;background:#0e0b12;border-color:#5a4630;color:#e8e2d4">
            <div style="height:120px;background:radial-gradient(circle at 70% 30%, #e8c170 0 10px, rgba(232,193,112,.25) 11px 26px, transparent 27px), linear-gradient(#140c10, #3a1a14 70%, #6a2a18);position:relative">
              <div style="position:absolute;bottom:0;left:0;right:0;height:46px;background:repeating-linear-gradient(90deg, #0a0608 0 14px, transparent 14px 22px), linear-gradient(transparent, #0a0608);clip-path:polygon(0 60%,8% 30%,14% 55%,22% 10%,30% 50%,40% 25%,50% 60%,58% 20%,66% 45%,76% 15%,86% 50%,94% 30%,100% 55%,100% 100%,0 100%)"></div></div>
            <div style="padding:14px 16px">
              <div style="font-family:Cinzel,Georgia,serif;font-size:24px;color:#e8c170;letter-spacing:.08em"><span class="kbd">1</span>PYTHONBORNE</div>
              <div class="meta" style="color:#9a93a8;margin:4px 0 8px">Dark, hard and unforgiving</div>
              <div style="font-size:13px;line-height:1.55;color:#e8e2d4">A souls-like of fog, bosses and dropped embers. Four paths: Python full-stack, Angular full-stack, the Neon Path of AI engineering and the Blueprint Path of system design. You are meant to fall, and to rise better.</div>
              <div style="margin-top:8px;font-size:12px;line-height:1.5"><span style="${MATRIX_PILL}">✓ Skills matrix</span> Python and Angular paths <span style="${EXPERIMENTAL_PILL}">⚗ Experimental</span> Neon and Blueprint paths</div>
              <div class="meta" style="margin-top:10px;color:#e8c170">${tag('pythonborne')}</div></div>
          </button>
          <button class="btn" data-g="hearthwood" style="text-align:left;white-space:normal;padding:0;overflow:hidden;background:#fcf8ee;border-color:#cdbb94;color:#3a2e24;border-radius:14px">
            <div style="height:120px;background:radial-gradient(circle at 22% 34%, #fff6c8 0 12px, rgba(255,240,180,.35) 13px 28px, transparent 29px), linear-gradient(#cfe6ec, #f6f0dc);position:relative">
              <div style="position:absolute;bottom:0;left:0;right:0;height:60px;background:radial-gradient(circle at 15% 70%, #6a9a4a 0 22px, transparent 23px), radial-gradient(circle at 38% 60%, #8cc06a 0 28px, transparent 29px), radial-gradient(circle at 64% 72%, #5e8a40 0 24px, transparent 25px), radial-gradient(circle at 88% 62%, #8cc06a 0 26px, transparent 27px), linear-gradient(transparent 70%, #a8c88a 70%)"></div>
              <div style="position:absolute;bottom:14px;left:47%;width:10px;height:10px;border-radius:50%;background:#f4a0b4;box-shadow:30px -6px 0 #f6e070, -60px 4px 0 #ffffff, 90px 2px 0 #f4a0b4"></div></div>
            <div style="padding:14px 16px">
              <div style="font-family:'Patrick Hand',Georgia,serif;font-size:30px;color:#4e6a26"><span class="kbd">2</span>Hearthwood</div>
              <div class="meta" style="color:#806e5a;margin:4px 0 8px">A cosy forest tale, gentle and light</div>
              <div style="font-size:13px;line-height:1.55">Walk as a little forest animal through four realms and become a software engineer: Python, React and Angular, databases and queues, Docker and Kubernetes, LLMs and AI tools. Help muddled creatures, befriend grumps, play shrine games, and find notes on code and on life. Nobody gets hurt here.</div>
              <div style="margin-top:8px;font-size:12px;line-height:1.5"><span style="${EXPERIMENTAL_PILL_LIGHT}">⚗ Experimental</span> a question may now and then miss the mark</div>
              <div class="meta" style="margin-top:10px;color:#5e7a2e">${tag('hearthwood')}</div></div>
          </button>
        </div>
        <div class="row" style="margin-top:14px;justify-content:${mode === 'switch' ? 'space-between' : 'center'}">${mode === 'switch' ? '<button class="btn stay"><span class="kbd">Esc</span>Stay here</button>' : ''}${studyButtonHtml()}</div></div>`);
      wireStudyButtons(el);
      const done = (v: 'pythonborne' | 'hearthwood' | null) => { window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(v); };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === '1') { e.preventDefault(); done('pythonborne'); }
        else if (e.key === '2') { e.preventDefault(); done('hearthwood'); }
        else if (e.key === 'Escape' && mode === 'switch') { e.preventDefault(); done(null); }
        else if (e.key === 'Enter' && mode === 'start') { e.preventDefault(); done(cur); }
      };
      window.addEventListener('keydown', onKey, true);
      el.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.onclick = () => done(b.dataset.g as 'pythonborne' | 'hearthwood'));
      el.querySelector<HTMLButtonElement>('.stay')?.addEventListener('click', () => done(null));
    });
  }

  /** Pythonborne's path picker (Python, Angular, Neon) */
  choosePythonbornePath(mode: 'new' | 'switch' | 'start' = 'new'): Promise<PathId | null> {
    return new Promise(resolve => {
      const cur = this.s.path ?? 'python';
      const asleep = (id: string) => !!this.s.paths?.[id];
      const paths = [
        { id: 'python', name: 'The Python Path', sub: 'Full-stack, from an Angular developer\'s side of the road', text: 'Python from the first line to specialist depth, then FastAPI, SQL and NoSQL, testing, design, Docker and the cloud. Nine lands, one stack.', ready: true },
        { id: 'angular', name: 'The Angular Path', sub: 'Full-stack, from a Pythonista\'s side of the road', text: 'JavaScript to the bone, TypeScript, HTML and CSS, Angular, signals and RxJS, the network, testing and architecture. Eight lands of a lamplit, gothic city.', ready: true },
        { id: 'llm', name: 'The Neon Path', experimental: true, sub: 'Becoming an AI engineer', text: 'How LLMs think and lie, prompting and coding with AI, context and retrieval, tools, agents and evals, then the machine itself and running it in production. Three districts of a rain-soaked neon city.', ready: true },
        { id: 'sd', name: 'The Blueprint Path', experimental: true, sub: 'System design and infrastructure', text: 'Databases, caches, queues, the network, the cloud and what breaks. Small bosses are decisions where every answer has a price; great bosses are whole systems you build and defend. Win pets, build a car. The first land, the Cellar, is open.', ready: true },
      ];
      const state = (id: string) => mode === 'new' ? 'Begin'
        : mode === 'start' ? (id === cur ? `<span style="${LAST_PILL}">▶ Last played</span>` : asleep(id) ? 'Resume where you left it' : 'Begin fresh')
        : id === cur ? 'You walk this path' : asleep(id) ? 'Resume where you left it' : 'Begin fresh';
      const badge = (p: { experimental?: boolean }) => p.experimental
        ? `<span style="${EXPERIMENTAL_PILL}">⚗ Experimental</span> <span class="meta">a question may now and then miss the mark</span>`
        : `<span style="${MATRIX_PILL}">✓ Skills matrix</span> <span class="meta">topics follow a real developer skills matrix</span>`;
      const el = layer(`<div class="panel" style="width:min(860px,95vw)">
        <div class="title">${mode === 'new' ? 'Choose your path' : mode === 'start' ? 'Which path today?' : 'Walk another path'}</div>
        <div class="subtitle">${mode === 'new' ? 'Every path is a full world of lands and enemies.' : 'Each path keeps its own progress: level, embers, gear and lands. Nothing carries over; only your looks travel with you.'} You can switch paths later at any campfire.</div>
        <div class="paths" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:14px">
          ${paths.map((p, i) => {
            const on = p.ready && !(mode === 'switch' && p.id === cur);
            const progress = mode !== 'new' ? this.pathProgress(p.id) : '';
            return `<button class="btn path-card ${on ? 'primary' : ''}" data-p="${p.id}" ${on ? '' : 'disabled'} style="display:block;text-align:left;padding:14px;white-space:normal;line-height:1.5;${p.ready ? '' : 'opacity:.5'}">
            <div style="font-size:17px">${on ? `<span class="kbd">${i + 1}</span>` : ''}${esc(p.name)}</div>
            <div class="meta" style="margin:4px 0 8px">${esc(p.sub)}</div>
            <div style="font-size:13px">${esc(p.text)}</div>
            <div style="margin-top:8px;font-size:12px;line-height:1.5">${badge(p)}</div>
            <div class="meta" style="margin-top:10px">${p.ready ? `<span class="gold">${state(p.id)}</span>${progress ? ` · ${esc(progress)}` : ''}` : 'Coming soon'}</div>
          </button>`; }).join('')}
        </div>
        <div class="row" style="margin-top:14px"><button class="btn stay"><span class="kbd">Esc</span>Back</button></div></div>`);
      const done = (v: PathId | null) => { window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(v); };
      const onKey = (e: KeyboardEvent) => {
        const i = +e.key - 1;
        if (paths[i]?.ready && !(mode === 'switch' && paths[i].id === cur)) { e.preventDefault(); done(paths[i].id as PathId); }
        else if (e.key === 'Escape') { e.preventDefault(); done(null); }
        else if (e.key === 'Enter' && mode === 'new') { e.preventDefault(); done('python'); }
        else if (e.key === 'Enter' && mode === 'start' && cur !== 'forest') { e.preventDefault(); done(cur as PathId); }
      };
      window.addEventListener('keydown', onKey, true);
      el.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.onclick = () => { if (!b.disabled) done(b.dataset.p as PathId); });
      el.querySelector<HTMLButtonElement>('.stay')?.addEventListener('click', () => done(null));
    });
  }

  /** make sure a path's content is here before walking into it (usually already preloaded in the background) */
  async loadPathContent(p: PathId): Promise<boolean> {
    const slow = window.setTimeout(() => toast('Gathering that world…', 4000), 250);
    try { await loadPath(p); return true; }
    catch { toast('Could not load that world. Check your connection and try again.', 4000); return false; }
    finally { window.clearTimeout(slow); }
  }

  /** leave this path's world (its progress goes to sleep) and wake another */
  async walkPath(to: PathId, opening = false) {
    if (coop.session) { toast('Finish your co-op session first.'); return; }
    if (!(await this.loadPathContent(to))) return;
    coop.extinguish(); coop.lowerMirror();
    if (!this.observer) saveState(this.s, true);
    const next = switchPath(this.s, to);
    for (const k of Object.keys(this.s)) delete (this.s as unknown as Record<string, unknown>)[k];
    Object.assign(this.s, next);
    setActivePath(to);
    saveState(this.s, true);
    this.scene.restart({ region: this.s.region ?? MANIFEST[to][0].id, spawn: this.s.quests && Object.keys(this.s.quests).length ? undefined : 'camp', pathOpening: opening || undefined });
  }

  /** the first night on the Angular path */
  async angularOpening() {
    const r = regions[0];
    await dialog(`<div class="title">${esc(r.name)}</div>
      <div class="subtitle">Your rank: ${esc(rankTitle(0, 'angular'))}</div>
      <p style="line-height:1.6">The gas lamps are lit, but nobody is in the streets. Behind shuttered windows, things that used to be functions mutter about scope and <b>this</b>. Each camp you clear earns you gear; every great enemy you fell raises your rank.</p>
      <p style="line-height:1.6">At the top of the Ward, past the iron gate, <b class="gold">${esc(r.bosses.find(b => !b.field && !b.hidden)?.name ?? 'something')}</b> waits. Hunters who rush it rarely come back.</p>
      <p class="meta">${isTouch ? 'Drag on the left half to move · ⚔ sword · E interact · ☰ menu.' : 'WASD / arrows to move · E to interact · Esc for the menu.'} The figure by the lamp-fire will tell you what this place teaches.</p>`,
      [{ label: 'Rise, hunter', value: 'go', primary: true, key: 'Enter' }]);
  }

  /** Hearthwood's first morning: pick your animal, then wake up in the Hollow */
  async forestOpening() {
    if (!this.s.critter) { this.s.critter = await this.pickCritter(); saveState(this.s, true); this.updateLook(); }
    const r = regions[0];
    await dialog(`<div style="text-align:center"><img src="${critterPortrait(this.s.critter ?? 'fox', scarfColour(this.s), 4)}" style="image-rendering:pixelated" alt=""></div>
      <div class="title" style="text-align:center">${esc(r.name)}</div>
      <div class="subtitle" style="text-align:center">You are a ${esc(rankTitle(0, 'forest'))}</div>
      <p style="line-height:1.7">The kettle is singing in the great oak, the leaves are turning gold, and all around the Hollow little creatures are muddled about their work. Help them one by one: each one you help teaches you something a software engineer needs, and every grump you befriend gives you something to carry.</p>
      <p style="line-height:1.7">Nobody gets hurt here. If you run out of puff you just take a nap by the hearth. Go at your own pace, take breaks, and open the chests: some hold notes on code, some hold notes on life.</p>
      <p class="meta">${isTouch ? 'Drag on the left half to move · E to talk · ☰ menu.' : 'WASD / arrows to move · E to talk and interact · Esc for the menu.'} Old Tom by the hearth knows everyone. The Skills Map in the menu shows what you will learn.</p>`,
      [{ label: 'Off you go', value: 'go', primary: true, key: 'Enter' }]);
  }

  /** choose your Hearthwood animal */
  pickCritter(): Promise<string> {
    return new Promise(resolve => {
      const scarf = scarfColour(this.s);
      const el = layer(`<div class="panel" style="width:min(760px,95vw)">
        <div class="title">Who are you?</div>
        <div class="subtitle">Choose the animal you will walk Hearthwood as. You can change it later in the Character screen.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:10px">
          ${CRITTERS.map((c, i) => `<button class="btn" data-c="${c.id}" style="text-align:center;white-space:normal;padding:10px">
            <img src="${critterPortrait(c.id, scarf, 3)}" style="image-rendering:pixelated;display:block;margin:0 auto" alt="">
            <div style="font-family:var(--font-title);font-size:20px"><span class="kbd">${i + 1}</span>${esc(c.name)}</div>
            <div class="meta" style="line-height:1.4">${esc(c.desc)}</div></button>`).join('')}
        </div></div>`);
      const done = (id: string) => { window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(id); };
      const onKey = (e: KeyboardEvent) => { const c = CRITTERS[+e.key - 1]; if (c) { e.preventDefault(); done(c.id); } };
      window.addEventListener('keydown', onKey, true);
      el.querySelectorAll<HTMLButtonElement>('[data-c]').forEach(b => b.onclick = () => done(b.dataset.c!));
    });
  }

  /** the first morning on the Blueprint Path */
  async sdOpening() {
    const r = regions[0];
    await dialog(`<div class="title">${esc(r.name)}</div>
      <div class="subtitle">Your rank: ${esc(rankTitle(0, 'sd'))}</div>
      <p style="line-height:1.6">Ironvale runs on brass, steam and ledgers. Under the city lie the vaults where every record is kept, and the things that guard them. You are an apprentice <b>draughtsman</b>: you will learn what every part of a system is for, and how it breaks.</p>
      <p style="line-height:1.6">The creatures of each land teach one part each. Its small bosses are decisions: more than one answer can be good, and every answer has a price. Beat them and they leave you a pet. At the bottom waits <b class="gold">${esc(r.bosses.find(b => !b.field && !b.hidden)?.name ?? 'something')}</b>, fought on a design board. Beat it and you build a car.</p>
      <p class="meta">${isTouch ? 'Drag on the left half to move · ⚔ sword · E interact · ☰ menu.' : 'WASD / arrows to move · E to interact · Esc for the menu.'}</p>`,
      [{ label: 'Down into the Cellar', value: 'go', primary: true, key: 'Enter' }]);
  }

  /** the first night on the Neon Path */
  async llmOpening() {
    const r = regions[0];
    await dialog(`<div class="title">${esc(r.name)}</div>
      <div class="subtitle">Your rank: ${esc(rankTitle(0, 'llm'))}</div>
      <p style="line-height:1.6">It has rained for eleven years. Neon bleeds into the puddles, glidecars hiss overhead, and among the people on the street walk sims: synthetic minds that answer anything, instantly, beautifully, and not always truly. You are a <b>Tracer</b>. Your job is to tell the difference.</p>
      <p style="line-height:1.6">Each camp you clear earns you gear; every great enemy you fell raises your rank. On the roof of the tallest tower, <b class="gold">${esc(r.bosses.find(b => !b.field && !b.hidden)?.name ?? 'something')}</b> is waiting. Tracers who go up unprepared come down the fast way.</p>
      <p class="meta">${isTouch ? 'Drag on the left half to move · ⚔ sword · E interact · ☰ menu.' : 'WASD / arrows to move · E to interact · Esc for the menu.'} The figure in the trenchcoat by the fire will tell you what this place teaches.</p>`,
      [{ label: 'Step into the rain', value: 'go', primary: true, key: 'Enter' }]);
  }

  intro() {
    this.guard(async () => {
      const path = await this.choosePath('new');
      if (path && path !== (this.s.path ?? 'python')) {
        // a brand-new save on another path: start it there
        if (!(await this.loadPathContent(path))) return;
        const look = this.s.look;
        const fresh = freshState(path);
        for (const k of Object.keys(this.s)) delete (this.s as unknown as Record<string, unknown>)[k];
        Object.assign(this.s, fresh, { look, seenIntro: true });
        setActivePath(path);
        saveState(this.s, true);
        this.scene.restart({ region: regions[0].id, spawn: 'camp', pathOpening: true });
        return;
      }
      await (await lazy.cinematic()).playOpening(this.canvases['hero']);
      await dialog(`<div class="title">The Cradle of Syntax</div>
        <div class="subtitle">Your rank: Frontend Wanderer</div>
        <p style="line-height:1.6">Beyond the trees, creatures guard fragments of Python: lists, scopes, dunders, tracebacks. Each camp you clear earns you backend gear; every great enemy you fell raises your rank. In the north, behind a wall of fog, <b class="gold">Ouroboros, the Endless Loop</b> waits.</p>
        <p style="line-height:1.6">Nothing stops you from walking straight to it. Few survive that walk unprepared.</p>
        <p class="meta">${isTouch ? 'Drag on the left half to move · ⚔ sword · E interact · ☰ help.' : 'WASD / arrows to move · E to interact · Esc for the menu.'} The sign by the fire explains everything.</p>`,
        [{ label: 'Rise', value: 'go', primary: true, key: 'Enter' }]);
      this.s.seenIntro = true;
      saveState(this.s);
    });
  }

  // ---------- actions ----------
  rest() {
    this.guard(async () => {
      const { compass, wellRested } = await game.rest(this.s, this.camp);
      if (compass) toast('The Architect\'s Compass: +1 Skip Flask II');
      if (wellRested) toast('You slept in your cosy burrow and woke up well rested: +10% embers for the next 20 right answers.', 4500);
      for (const k of this.s.cutBushes) {
        const own = this.ownKey(k); if (!own) continue;
        const [x, y] = own;
        this.ground.putTileAt(this.tileFor(A.T.BUSH, x, y), x, y); this.grid[y][x] = A.T.BUSH;
      }
      this.s.cutBushes = [];
      saveState(this.s, true);
      this.updateHud();
      const a = await openCampfire(this.s, this.cloud, ns => {
        Object.assign(this.s, ns);
        saveState(this.s, true);
      }, () => openCharacter(this.s, () => this.canvases['hero'], () => this.updateLook()));
      this.menuAction(a);
      this.spawnPhantoms();
    });
  }

  /** the game menu (Esc / ☰ Menu): everything that doesn't need a campfire */
  openMenu() {
    if (this.ghost) { this.guard(() => this.coopLayer.menu()); return; }
    this.guard(async () => {
      const a = await openCampfire(this.s, this.cloud, ns => {
        Object.assign(this.s, ns);
        saveState(this.s, true);
      }, () => openCharacter(this.s, () => this.canvases['hero'], () => this.updateLook()), 'menu', this.coopLayer.line());
      this.menuAction(a);
    });
  }

  menuAction(a: string) {
    const later = (fn: () => void) => window.setTimeout(fn, 60);
    if (a === 'omen') later(() => this.omenFight());
    else if (a === 'coop') later(() => this.guard(() => this.coopLayer.menu()));
    else if (a === 'menu') later(() => this.openMenu());
    else if (a === 'map') later(() => this.toggleMap());
    else if (a === 'coliseum') later(() => this.coliseum());
    else if (a === 'paths') later(() => this.guard(async () => { const to = await this.choosePath('switch'); if (to) await this.walkPath(to, !this.s.paths?.[to]); }));
    else if (a === 'reset' || a === 'import') this.scene.restart({ region: this.s.region ?? firstRegionId(), spawn: 'camp' });
    // after the campfire's guard has finished, so its cleanup can't clear the busy flag travel sets for the fade
    else if (a.startsWith('travel:')) later(() => this.travel(a.slice(7), 'camp'));
  }

  forge(f: Forge) {
    this.guard(async () => {
      await openForge(f, this.s);
      saveState(this.s);
      await this.announceWeapons();
    });
  }

  // ---------- Hearthwood: helping instead of fighting ----------
  /** help-session options for a camp, grump, spirit or other encounter (undefined in Pythonborne) */
  helpOpts(key: string, name: string, sprite?: string): BattleOpts['help'] {
    if (!cosy()) return undefined;
    const spec: HelpSpec | undefined = HELP[key] ?? HELP_OTHER[key];
    if (!spec) return undefined;
    return { spec, who: this.who(name), face: sprite ? FOREST_FACES[sprite] : undefined };
  }
  /** "Pip, the Muddled Mouse" -> "Pip" */
  who(name: string) { return name.split(',')[0]; }

  /** the finish card after a help: who feels better, stars, embers, the burrow gift */
  async helpFinish(key: string, name: string, title: string, lines: string[], got: Reward, stars?: Reward) {
    const spec = HELP[key];
    const gifts = [...(got.decor ?? []), ...(stars?.decor ?? [])];
    const giftHtml = gifts.map(id => `<div class="item"><span><img src="${decorIcon(id, 2)}" alt="" style="width:32px;height:32px;image-rendering:pixelated;vertical-align:middle"> ${esc(this.who(name))} gives you ${DECOR_BY_ID[id]?.gold ? 'the golden' : 'a'} <b>${esc(decorName(id).replace(/^Golden /, ''))}</b> for your burrow</span></div>`).join('');
    await dialog(`<div style="text-align:center;font-size:40px;margin-bottom:2px">♥</div><div class="title">${esc(title)}</div>
      ${spec ? `<p style="line-height:1.6;font-style:italic">${esc(spec.finish)}</p>` : ''}
      ${stars?.stars ? `<div class="stars" style="font-size:26px;text-align:center">${starText(stars.stars)}</div><p class="meta" style="text-align:center">${stars.stars === 3 ? 'Not a single slip!' : stars.stars === 2 ? 'Only a slip or two. Help again without a slip for ★★★ and a golden gift.' : 'Help again with fewer slips for more stars (★★★ gives a golden gift).'}</p>` : ''}
      <div class="list">${lines.map(l => `<div class="item"><span>${l}</span></div>`).join('')}${giftHtml}</div>
      ${gifts.length ? '<p class="meta">Open the round green door next to the hearth in Thimblewick Hollow to put it in your burrow.</p>' : ''}`,
      [{ label: 'Lovely', value: 'ok', primary: true, key: 'Enter' }]);
  }

  /** the round green door next to the Hollow's hearth */
  placeBurrowDoor() {
    if (this.region.id !== 'hw-hollow') return;
    const c = this.camp;
    const spot = [[c.x + 2, c.y - 1], [c.x - 2, c.y - 1], [c.x + 2, c.y + 1], [c.x - 2, c.y + 1], [c.x + 3, c.y], [c.x - 3, c.y]].find(([x, y]) => !isBlocked(this.grid, x, y));
    if (!spot) return;
    const [x, y] = spot;
    this.add.image(x * TS + 8, y * TS + 8, 'burrow-door').setDepth(y * TS + 8);
    this.interactables.push({ kind: 'sign', x, y, radius: 1.5, label: () => 'Your burrow', act: () => this.guard(async () => { await (await lazy.burrow()).openBurrow(this.s); saveState(this.s, true); }) });
  }

  startQuest(q: Quest) {
    this.guard(async () => {
      const prog = this.s.quests[q.id];
      const study = q.study?.length ? q.study : q.covers;
      const help = this.helpOpts(q.id, q.enemy);
      const stars = this.s.helpStars?.[q.id];
      const pending = dialog(`
        <div class="title">${esc(q.enemy)}</div>
        <div class="subtitle">${esc(q.topic)}</div>
        ${help ? `<p style="line-height:1.6">${esc(help.who)} ${esc(help.spec.trouble)}. Will you help?</p>` : ''}
        <div class="sect" style="margin-top:4px"><h4>Good to learn before ${help ? 'you help' : 'this fight'}</h4>
          <ul class="study">${study.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <details class="prompt-box"><summary>Study prompt <small>(click to show)</small></summary>
          <textarea class="editor prompt-text" readonly>${esc(studyPrompt(q, this.region))}</textarea>
        </details>
        <div class="row" style="margin-top:8px"><button class="btn copy-prompt">Copy study prompt</button><span class="meta copied"></span></div>
        ${help
          ? `<p class="meta" style="margin-top:12px">${QUEST_QUESTIONS} questions · ${QUEST_ENEMY_HITS} right answers finish the job · each slip costs ${Math.round(QUEST_HIT * 0.6)} energy (you have ${this.s.hp}).
        ${prog?.cleared ? `<br><span class="ok">Helped</span>${stars ? ` · <span class="stars">${starText(stars)}</span>` : ''} · helping again gives half embers${stars !== 3 ? '; no slips gives ★★★ and a golden gift' : ''}.` : ''}</p>`
          : `<p class="meta" style="margin-top:12px">${QUEST_QUESTIONS} questions · land ${QUEST_ENEMY_HITS} hits to win · each wrong answer costs ${cosy() ? Math.round(QUEST_HIT * 0.6) : QUEST_HIT} HP (you have ${this.s.hp}).
        ${prog?.cleared ? `<br><span class="ok">Felled</span> · best ${prog.best}/${QUEST_QUESTIONS} · replays give half embers.` : ''}
</p>
        ${prog?.cleared ? underworldHtml(q.enemy) : ''}`}`,
        help ? [{ label: `Help ${esc(help.who.replace(/^The /, 'the '))}`, value: 'fight', primary: true, key: 'Enter' }, { label: 'Not now', value: 'leave', key: 'Esc' }]
          : prog?.cleared ? DESCEND
          : [{ label: 'Fight', value: 'fight', primary: true, key: 'Enter' }, { label: 'Leave', value: 'leave', key: 'Esc' }]);
      this.wireCopy(studyPrompt(q, this.region));
      const choice = await pending;
      if (choice !== 'fight') return;
      const cleared = !!prog?.cleared;
      const res = await runBattle({
        kind: 'quest', name: q.enemy, subtitle: q.timed ? `${q.topic} · poison lake` : q.topic, scene: this.sceneFor(q.x, q.y), foeArt: this.art('enemy-' + campSprite(q)), heroArt: this.heroArt(), poison: !!q.timed,
        questions: campQuestions(this.s, this.region, q, QUEST_QUESTIONS), enemyHp: QUEST_ENEMY_HITS, dmgPerCorrect: 1, enemyHit: QUEST_HIT,
        embersPerCorrect: cleared ? rematchEmbers(10) : 10, state: this.s, hearts: true, coop: { kind: 'quest', ref: q.id }, help,
      });
      const p = this.s.quests[q.id] ?? { cleared: false, best: 0, attempts: 0 };
      p.attempts++;
      p.best = Math.max(p.best, res.correct);
      this.s.quests[q.id] = p;
      const starred = help && res.outcome === 'win' && res.slips !== undefined ? await game.claim(this.s, { reason: 'help-stars', ref: q.id, slips: res.slips }) : undefined;
      if (res.outcome === 'win') {
        if (!p.cleared) {
          const got = await game.claim(this.s, { reason: 'camp-cleared', ref: q.id });
          const item = (Object.keys(got.items ?? {})[0] ?? 'ward') as 'fifty' | 'ward' | 'scroll';
          if (help) await this.helpFinish(q.id, q.enemy, `${help.who} feels much better!`, [`<span class="gold">+100 embers</span>`, `${({ fifty: 'Old Tom\'s hint', ward: 'Lucky clover', scroll: 'Notebook page' })[item]} found`, `${esc(this.region.stat)} ${mastery(this.s, this.region.id)}/${this.region.quests.length}`], got, starred);
          else await banner('ENEMY FELLED', 'felled', `${q.enemy} · +100 embers · ${({ fifty: '50/50 Potion', ward: 'Ward', scroll: 'Hint Scroll' })[item]} found · ${this.region.stat} mastery ${mastery(this.s, this.region.id)}/${this.region.quests.length}`);
          this.refreshBanners();
          await this.awardGear();
          if (CAMP_AMULETS[q.id]) await this.grantAmulet(CAMP_AMULETS[q.id]);
          if (WIZARD_CAMP_IDS.includes(q.id)) await this.wizardGifts(false);
          if (draughtCamp(this.region.id) === q.id) {
            const main = this.region.bosses.find(bb => MAIN_BOSSES.includes(bb.id));
            await dialog(`<div style="text-align:center;font-size:44px;margin-bottom:4px">⏳</div><div class="title">Draught of Unhurried Thought</div>
              <p style="line-height:1.6;font-style:italic">A small flask of still water. When you drink it, the sand stops falling.</p>
              <p style="line-height:1.6" class="gold">No clock at all when you face ${esc(main?.name ?? 'this land\'s great enemy')}: every question, and every wind-up you read, waits for you.</p>`,
              [{ label: 'Take it', value: 'ok', primary: true, key: 'Enter' }]);
          }
          if (this.region.id === 'python-core' && this.region.quests.every(qq => this.s.quests[qq.id]?.cleared)) toast('New look unlocked: Crown of Mastery. Press C to try it on.', 5000);
        } else {
          if (Math.random() < 0.2) { const it = (['fifty', 'ward', 'scroll'] as const)[Math.floor(Math.random() * 3)]; this.s.items[it]++; toast('You found an item.'); }
          if (help && starred?.decor?.length) await this.helpFinish(q.id, q.enemy, `${help.who} is so happy to see you!`, [`${res.correct}/${res.total} right`], {}, starred);
          else toast(help ? `${help.who} is happy to see you again. ${res.correct}/${res.total} right${starred?.stars ? ' · ' + starText(starred.stars) : ''}.` : `${q.enemy} falls again. ${res.correct}/${res.total} correct.`);
        }
      } else if (res.outcome === 'exhausted') {
        toast(help ? `${help.who} still needs a little help. ${res.correct} right; it takes ${QUEST_ENEMY_HITS}.` : `${q.enemy} retreats into the brush. ${res.correct} hits; you needed ${QUEST_ENEMY_HITS}.`, 4000);
      } else if (res.outcome === 'lose') {
        await this.die();
        if (help) toast(`${help.who}: ${COME_BACK_LINE}`, 3500);
      }
      if (help) this.refreshBanners(); // stars can go up on a second help
      saveState(this.s, true);
      this.spawnPhantoms();
    });
  }

  wireCopy(text: string) {
    const btn = document.querySelector<HTMLButtonElement>('#ui .copy-prompt');
    const note = document.querySelector<HTMLElement>('#ui .copied');
    const ta = document.querySelector<HTMLTextAreaElement>('#ui .prompt-text');
    ta?.addEventListener('keydown', e => e.stopPropagation());
    if (!btn) return;
    btn.onclick = async () => {
      try { await navigator.clipboard.writeText(text); if (note) note.textContent = 'Copied. Paste it into a new chat with any AI assistant.'; }
      catch {
        const d = btn.closest('.panel')?.querySelector('details') as HTMLDetailsElement | null;
        if (d) d.open = true;
        ta?.focus(); ta?.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { /* ignore */ }
        if (note) note.textContent = ok ? 'Copied. Paste it into a new chat with any AI assistant.' : 'Selected. Press Ctrl/Cmd+C to copy.';
      }
    };
  }

  provingGrounds() {
    this.guard(() => this.provingTower(true));
  }

  /** the Proving Tower picker (also reachable from the Coliseum menu) */
  async provingTower(withDuel = false) {
      const r = this.region;
      const pick = await new Promise<Quest | 'duel' | null>(res => {
        const el = layer(`<div class="panel" style="width:min(720px,94vw)">
          <div class="title">Proving Grounds</div>
          ${withDuel ? `<button class="btn primary duel-go" style="width:100%;margin:6px 0 10px;justify-content:space-between"><span><b>⚔ The Duel Pit</b><br><small>Race a rival knight: a shrine game for a head start, then first to 5 right answers wins</small></span><span class="gold">${this.s.duels?.wins ?? 0} won</span></button>` : ''}
          <div class="subtitle">The Proving Tower: one topic, one monster per floor. Each has ${QUEST_ENEMY_HITS} hearts and hits harder the higher you climb; you heal a little between floors. Every question is on a calm clock (45s, 60s with code, 80s to order lines; Racing Sand can halve it, down to 20s); if it runs out, the monster strikes and the clock starts again. Practice only: dying here costs nothing, and HP and flasks are restored afterwards. Climb past floor 3 and things are sometimes left on the floor: armour and garb found nowhere else, and from floor 6 a charm or amulet you don't have yet.</div>
          <div class="list">${r.quests.map((q, i) => `<button class="btn item" data-i="${i}" style="width:100%"><span><b>${esc(q.topic)}</b><br><small>${q.questions.length + (q.deep?.length ?? 0)} questions</small></span><span style="white-space:nowrap">Record: <b class="gold">${this.s.arena[q.id] ?? 0}</b></span></button>`).join('')}</div>
          <div class="row" style="margin-top:14px"><button class="btn leave"><span class="kbd">Esc</span>Leave</button></div></div>`);
        const done = (v: Quest | 'duel' | null) => { window.removeEventListener('keydown', k, true); closeLayer(el); res(v); };
        const dg = el.querySelector('.duel-go') as HTMLButtonElement | null;
        if (dg) dg.onclick = () => done('duel');
        const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); done(null); } };
        window.addEventListener('keydown', k, true);
        el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => done(r.quests[+b.dataset.i!]));
        (el.querySelector('.leave') as HTMLButtonElement).onclick = () => done(null);
      });
      if (pick === 'duel') await this.duel();
      else if (pick) await this.survival(pick);
  }

  /** the Coliseum (duels + leaderboard), open from anywhere outside a fight */
  coliseum() {
    if (this.observer) { toast('Not in observer mode.'); return; }
    this.guard(async () => { await (await lazy.coliseum()).openColiseum(this.s, { duel: () => this.duel(), tower: () => this.provingTower() }); saveState(this.s, true); });
  }

  async duel() {
    const s = this.s;
    const seen = regions.filter(r => s.visited?.[r.id]);
    const areas = seen.map(r => ({ id: r.id, name: r.name, index: regions.indexOf(r), pool: r.quests.flatMap(q => q.questions) }));
    // other players' ghosts, from the leaderboard (only those with a duel record)
    const board = await Promise.race([fetchBoard(), new Promise<null>(r => setTimeout(() => r(null), 4000))]);
    const ghosts: Ghost[] = (board?.rows ?? []).filter(r => !r.me && r.duelPace > 0)
      .map(r => ({ id: r.id, handle: r.handle, pace: r.duelPace, acc: r.duelAcc, golds: r.golds, title: rankTitle(r.lands, s.path), reach: r.furthest + 1 }));
    const out = await (await lazy.duel()).openDuelPit({ state: s, hero: this.canvases['hero'], areas, ghosts });
    s.duels = s.duels ?? { wins: 0, losses: 0, beaten: {} };
    if (out.answered) { s.duels.answered = (s.duels.answered ?? 0) + out.answered; s.duels.correct = (s.duels.correct ?? 0) + (out.correct ?? 0); s.duels.secs = (s.duels.secs ?? 0) + (out.you ?? 0); }
    if (!out.rival || out.result === 'left') { saveState(s, true); return; }
    if (out.result === 'win') {
      const first = !s.duels.beaten[out.rival.id];
      await game.claim(s, { reason: 'duel-won', ref: out.rival.id, reward: out.rival.reward, first });
      saveState(s, true);
      void publishEntry(s);
      await banner(cosy() ? 'YOU WON!' : 'DUEL WON', 'felled', `${out.rival.name} ${cosy() ? 'shakes your paw' : 'yields'} · +${out.rival.reward} embers${first && out.rival.id === 'recur' ? ' · Skip Flask II' : ''} · your time ${out.you?.toFixed(1)} s`, 3200);
    } else {
      s.duels.losses++;
      saveState(s, true);
      await banner(cosy() ? 'SO CLOSE, WELL PLAYED!' : 'DUEL LOST', 'died', `${out.rival.name} was faster · ${out.them?.toFixed(1)} s against your ${out.you?.toFixed(1)} s`, 3000);
    }
  }

  async survival(q: Quest) {
    const s = this.s;
    const hpBefore = s.hp, flasksBefore = s.flasks;
    s.hp = maxHp(s); s.flasks = s.maxFlasks;
    const sprites: (keyof typeof A.ENEMIES)[] = ['snake', 'slime', 'imp', 'golem'];
    const help = this.helpOpts('bake', q.enemy);
    const names = help ? ['Seed Cake', 'Blackberry Pie', 'Honey Loaf', 'Acorn Biscuits', 'Pumpkin Pasties', 'Hazelnut Buns', 'Apple Crumble', 'Clover Scones', 'Plum Tart', 'Great Oak Gateau']
      : [q.enemy, 'Off-by-One Imp', 'Null Slime', 'Mutable Golem', 'Recursion Serpent', 'Stack Wraith', 'Syntax Slime', 'Shadowed Name', 'Race Condition', 'Legacy Golem'];
    const start = Math.max(0, sprites.indexOf(q.sprite)); // camps with their own monster art start on the first sprite
    const foes = names.map((name, i) => ({ name, art: this.art('enemy-' + sprites[(start + i) % sprites.length]) }));
    const pool = [...q.questions, ...(q.deep ?? [])];
    const res = await runBattle({
      kind: 'quest', name: q.enemy, subtitle: help ? `The Endless Bake-off · ${q.topic}` : `Survival · ${q.topic}`, scene: help ? 'meadow' : 'colosseum', foeArt: foes[0].art, heroArt: this.heroArt(),
      questions: shuffle(pool), enemyHp: QUEST_ENEMY_HITS, dmgPerCorrect: 1, enemyHit: QUEST_HIT, embersPerCorrect: 5, state: s, hearts: true, solo: true, help,
      survival: { foes, pool, record: s.arena[q.id] ?? 0 },
    });
    s.hp = hpBefore; s.flasks = flasksBefore;
    const prev = s.arena[q.id] ?? 0;
    const record = res.slain > prev;
    if (record) s.arena[q.id] = res.slain;
    saveState(s, true);
    const acc = res.total ? Math.round((100 * res.correct) / res.total) : 0;
    if (record && res.slain > 0) await banner('NEW RECORD', 'felled', `${help ? 'Bake' : 'Floor'} ${res.slain + 1} reached · ${q.topic}`);
    await dialog((help ? `<div class="title">The oven needs a rest</div><div class="subtitle">${esc(q.topic)}</div>
      <div class="list">
        <div class="item"><span>Bakes finished</span><b class="gold">${res.slain}</b></div>
        <div class="item"><span>Best ever</span><b>${Math.max(prev, res.slain)} bakes</b></div>` : `<div class="title">Run over</div><div class="subtitle">${esc(q.topic)}</div>
      <div class="list">
        <div class="item"><span>Floor reached</span><b class="gold">${res.slain + 1}</b></div>
        <div class="item"><span>Floors cleared</span><b>${res.slain}</b></div>
        <div class="item"><span>Record</span><b>floor ${Math.max(prev, res.slain) + 1}</b></div>`) + `
        <div class="item"><span>Answers</span><b>${res.correct}/${res.total} (${acc}%)</b></div>
        <div class="item"><span>Embers earned</span><b class="gold">+${res.embers}</b></div>
      </div><p class="meta" style="margin-top:10px">${help ? 'Practice bakes: energy and cordials restored. Questions you missed will drift back as forgotten notes.' : 'Practice run: HP and flasks restored. Questions you missed will come back as phantoms.'}</p>`,
      [{ label: 'Continue', value: 'ok', primary: true, key: 'Enter' }]);
    await this.towerDrop(res.slain);
    this.spawnPhantoms();
  }

  /** after a Proving Tower run: the higher you climbed, the likelier something was left on the floor */
  async towerDrop(slain: number) {
    const s = this.s;
    if (slain < 3 || this.observer) return;
    const chance = Math.min(0.9, 0.2 + 0.08 * slain);
    if (Math.random() > chance) return;
    s.towerDrops = s.towerDrops ?? {};
    type Drop = { w: number; kind: 'cos' | 'charm' | 'amulet'; id: string };
    const pool: Drop[] = [
      ...TOWER_COSMETICS.filter(t => !s.towerDrops![t.c.id]).map(t => ({ w: 3, kind: 'cos' as const, id: t.c.id })),
      ...(slain >= 5 ? CHARMS.filter(c => !s.charms[c.id]).map(c => ({ w: 1, kind: 'charm' as const, id: c.id })) : []),
      ...(slain >= 5 ? AMULETS.filter(a => !s.amulets[a.id]).map(a => ({ w: 1, kind: 'amulet' as const, id: a.id })) : []),
    ];
    if (!pool.length) {
      // everything found: a consolation for the climb
      const flask = !!(await game.claim(s, { reason: 'tower-consolation', ref: 'tower', slain })).skip;
      saveState(s, true);
      await banner('LEFT ON THE FLOOR', 'felled', flask ? 'A Skip Flask I, half-buried in the sand' : `${10 * slain} embers, scattered in the sand`, 2600);
      return;
    }
    let r = Math.random() * pool.reduce((a, d) => a + d.w, 0);
    const d = pool.find(x => (r -= x.w) < 0) ?? pool[0];
    if (d.kind === 'amulet') { await banner('LEFT ON THE FLOOR', 'felled', 'Something glints between the bones of the last floor', 2200); await this.grantAmulet(d.id); return; }
    if (d.kind === 'charm') {
      const c = charmById(d.id)!;
      await game.unlock(s, { kind: 'charm', id: c.id, source: 'tower' });
      const worn = wearIfFree(s, 'charm', c.id);
      saveState(s, true); this.updateHud();
      await dialog(`<div style="text-align:center;margin-bottom:6px">${accessoryImg(c.id, 64)}</div><div class="title">Charm: ${esc(c.name)}</div>
        <p style="line-height:1.6;font-style:italic">${esc(c.lore)}</p><p style="line-height:1.6" class="gold">${esc(c.effect)}</p>
        <p class="meta">Left on a high floor of the Proving Tower. ${worn ? 'You put it on.' : 'Your charm slots are full: swap it on the Character screen (C).'}</p>`,
        [{ label: 'Continue', value: 'ok', primary: true, key: 'Enter' }]);
      return;
    }
    const t = TOWER_COSMETICS.find(x => x.c.id === d.id)!;
    s.towerDrops[t.c.id] = true;
    saveState(s, true);
    const slotName = { head: 'head', chest: 'body', legs: 'legs' }[t.slot];
    const wear = await dialog(`<div class="title">${esc(t.c.name)}</div><div class="subtitle">Found in the Proving Tower · ${slotName}</div>
      <p style="line-height:1.6;font-style:italic">${esc(t.c.desc)}</p><p class="meta">A new look for your wanderer. Change it any time on the Character screen (C).</p>`,
      [{ label: 'Wear it now', value: 'wear', primary: true, key: 'Enter' }, { label: 'Keep it for later', value: 'keep' }]);
    if (wear === 'wear') { s.look = { ...currentLook(s), [t.slot]: t.c.id, base: 'custom' }; saveState(s, true); this.updateLook(); }
  }

  /** the Blueprint Path: small bosses are decision duels, the big boss is fought on the design board */
  async startDesignBoss(b: Boss) {
    const region = this.region;
    const hit = bossHit(this.s, region.id, b.hit);
    const pets = PET_IDS.filter(id => this.s.gear[id]);
    const duel = !!b.duel, again = !!this.s.bosses[b.id]?.defeated;
    const choice = await dialog(`
      <div class="title">${esc(b.name)}</div>
      <div class="subtitle">${esc(b.title)}</div>
      <p style="line-height:1.6">${esc(b.intro)}</p>
      <div class="list">
        ${duel ? `<div class="item"><span>The fight</span><b>a decision duel: ${b.duel!.rounds.length} rounds</b></div>
        <div class="item"><span>Each round</span><b>pick a solution, then fix its downside</b></div>`
        : `<div class="item"><span>The fight</span><b>the design board: 5 phases</b></div>
        <div class="item"><span>Pets at your side</span><b>${pets.length ? pets.map(p => esc(PETS[p].name)).join(', ') : 'none yet'}</b></div>`}
        <div class="item"><span>Damage you take per mistake</span><b>${hit}</b></div>
        <div class="item"><span>Mistakes you can survive</span><b>${Math.max(0, Math.ceil(this.s.hp / hit) - 1)}</b></div>
        <div class="item"><span>${esc(region.stat)} mastery</span><b>${mastery(this.s, region.id)}/${region.quests.length}</b></div>
      </div>
      <p class="meta" style="margin-top:10px">${duel ? 'More than one answer can be good. Every answer has a price, and it will strike you with yours.' : `Build a system it cannot break. ${pets.length < 3 ? 'The small bosses of this land leave pets that fight beside you here. ' : ''}Abandoning counts as death.`}${again ? ' Rematches give half embers.' : ''}</p>${again ? underworldHtml(b.name) : ''}`,
      again ? DESCEND : [{ label: b.field ? 'Fight' : 'Pass through the fog', value: 'fight', primary: true, key: 'Enter' }, { label: 'Turn back', value: 'leave', key: 'Esc' }]);
    if (choice !== 'fight') {
      if (!b.field && !again) this.player.setPosition(GATE.x * TS + 8, (GATE.y + 2) * TS + 8);
      return;
    }
    const rec = this.s.bosses[b.id] ?? { defeated: false, attempts: 0 };
    rec.attempts++;
    this.s.bosses[b.id] = rec;
    coop.soloFight();
    const df = await lazy.designfight();
    const common = { boss: b, state: this.s, hit, again, foeArt: this.canvases['boss-' + b.sprite] };
    const outcome = b.duel ? await df.runDuel({ ...common, spec: b.duel }) : await df.runDesign({ ...common, spec: b.design!, pets: pets.filter(id => !this.s.hiddenGear?.[id]) });
    await this.afterBoss(b, outcome, undefined, again);
    saveState(this.s, true);
    this.spawnPhantoms();
  }

  startBoss(b: Boss) {
    if (b.duel || b.design) { this.guard(() => this.startDesignBoss(b)); return; }
    this.guard(async () => {
      const region = this.region;
      const m = mastery(this.s, region.id), again = !!this.s.bosses[b.id]?.defeated;
      const dmg = bossDamage(this.s, region.id), hit = bossHit(this.s, region.id, b.hit);
      const hitsNeeded = Math.ceil(b.hp / dmg);
      const help = this.helpOpts(b.id, b.name, b.sprite);
      const choice = help ? await dialog(`
        <div class="title">${esc(b.name)}</div>
        <div class="subtitle">${esc(b.title)}</div>
        <p style="line-height:1.6">${esc(b.intro)}</p>
        ${again ? `<p style="line-height:1.6"><i>You sit down together and think back to the day you met.</i> Would you like to do it all once more?</p>` : ''}
        <p style="line-height:1.6"><b>The project:</b> ${esc(b.name)} ${esc(help.spec.trouble)}.</p>
        <div class="list">
          <div class="item"><span>Right answers to finish (fewer with 3 in a row)</span><b>~${hitsNeeded}</b></div>
          <div class="item"><span>Energy a slip costs</span><b>${hit}</b></div>
          <div class="item"><span>Slips before you need a nap</span><b>${Math.max(0, Math.ceil(this.s.hp / hit) - 1)}</b></div>
          <div class="item"><span>${esc(region.stat)}</span><b>${m}/${region.quests.length}</b></div>
          ${MAIN_BOSSES.includes(b.id) ? `<div class="item"><span>The kettle</span><b>${hasDraught(this.s, region.id) ? '<span class="ok">no kettle: take your time</span>' : '25 s before it boils (more with code)'}</b></div>` : ''}
          ${this.s.helpStars?.[b.id] ? `<div class="item"><span>Best help</span><b class="stars">${starText(this.s.helpStars[b.id])}</b></div>` : ''}
        </div>
        <p class="meta" style="margin-top:10px">Halfway through comes the tricky part: predict the output, spot the bug, order the lines. Taking a break counts as a nap, and the work falls apart overnight.${again ? ' Helping again gives half embers; fewer slips can still earn more stars.' : ''}</p>`,
        [{ label: `Help ${esc(b.name)}${again ? ' again' : ''}`, value: 'fight', primary: true, key: 'Enter' }, { label: 'Not now', value: 'leave', key: 'Esc' }]) : await dialog(`
        <div class="title">${esc(b.name)}</div>
        <div class="subtitle">${esc(b.title)}</div>
        <p style="line-height:1.6">${esc(b.intro)}</p>
        <div class="list">
          <div class="item"><span>Your damage per hit</span><b>${dmg}</b></div>
          <div class="item"><span>Hits needed (fewer with 3-in-a-row criticals)</span><b>~${hitsNeeded}</b></div>
          <div class="item"><span>Damage you take per wrong answer</span><b>${hit}</b></div>
          <div class="item"><span>Wrong answers you can survive</span><b>${Math.max(0, Math.ceil(this.s.hp / hit) - 1)}</b></div>
          <div class="item"><span>${esc(region.stat)} mastery</span><b>${m}/${region.quests.length}</b></div>
          ${MAIN_BOSSES.includes(b.id) ? `<div class="item"><span>Clock</span><b>${hasDraught(this.s, region.id) ? '<span class="ok">none: the Draught of Unhurried Thought</span>' : '25 s per question (more with code)'}</b></div>` : ''}
        </div>
        ${MAIN_BOSSES.includes(b.id) && !hasDraught(this.s, region.id) ? '<p class="meta">One camp of this land guards a Draught of Unhurried Thought. Carry it here and the clock stops for this fight.</p>' : ''}
        <p class="meta" style="margin-top:10px">Phase II starts at half health: predict the output, spot the bug, order the lines. Abandoning counts as death.${again ? ' Rematches give half embers.' : ''}</p>${again ? underworldHtml(b.name) : ''}`,
        again ? DESCEND : [{ label: b.field ? 'Fight' : 'Pass through the fog', value: 'fight', primary: true, key: 'Enter' }, { label: 'Turn back', value: 'leave', key: 'Esc' }]);
      if (choice !== 'fight') {
        if (!b.field && !again) this.player.setPosition(GATE.x * TS + 8, (GATE.y + 2) * TS + 8);
        return;
      }
      const rec = this.s.bosses[b.id] ?? { defeated: false, attempts: 0 };
      rec.attempts++;
      this.s.bosses[b.id] = rec;
      const plan = bossPlan(this.s, region, b);
      const scene: SceneKind = b.hidden ? 'rot' : b.field ? 'vault' : ((region.scene as SceneKind) ?? 'colosseum');
      const res = await runBattle({
        kind: 'boss', name: b.name, subtitle: b.title, scene, foeArt: this.art('boss-' + b.sprite, 48), heroArt: this.heroArt(),
        questions: plan.pool, phase2: plan.hard, phase2Text: region.id === 'python-core' ? `${b.name} coils tighter. The questions grow cruel.` : `${b.name} reveals its true form. The questions grow cruel.`,
        enemyHp: b.hp, dmgPerCorrect: dmg, enemyHit: Math.round(hit * plan.hitMul), embersPerCorrect: again ? rematchEmbers(20) : 20, state: this.s, coop: { kind: 'boss', ref: b.id },
        codeReads: codeReadsFor(region.quests.flatMap(q => [...q.questions, ...(q.deep ?? [])]), [...plan.pool, ...plan.hard]),
        ...(MAIN_BOSSES.includes(b.id) ? (hasDraught(this.s, region.id) ? { noClock: true } : { bossClock: true }) : {}),
        help, ...(help ? { phase2Text: `The tricky part: ${help.spec.kind2 === 'cook' ? 'now it all has to come together' : 'now the hard bit'}.` } : {}),
      });
      await this.afterBoss(b, res.outcome, help ? res.slips : undefined, again);
      saveState(this.s, true);
      this.spawnPhantoms();
    });
  }

  /** everything after a boss fight, solo or co-op */
  async afterBoss(b: Boss, outcome: string, slips?: number, again = false) {
    const region = this.region;
    if (again && outcome === 'win') {
      // a rematch: nothing one-off is given twice (Hearthwood friends can still give more stars)
      if (cosy()) {
        const starred = slips !== undefined ? await game.claim(this.s, { reason: 'help-stars', ref: b.id, slips }) : undefined;
        await this.helpFinish(b.id, b.name, `${b.name} is glad you came back!`, [], {}, starred);
        this.markBossDefeated(b);
      } else await banner('FELLED AGAIN', 'felled', `${b.name} sinks back into the underworld`, 2600);
    } else if (outcome === 'win') {
      const starred = cosy() && slips !== undefined ? await game.claim(this.s, { reason: 'help-stars', ref: b.id, slips }) : undefined;
      const got = await game.claim(this.s, { reason: 'boss-defeated', ref: b.id, field: !!b.field });
      const bonus = got.embers ?? 0;
      if (cosy()) await this.helpFinish(b.id, b.name, got.none ? `${b.name} is glad you came back!` : 'A new friend!', got.none ? [] : [`<b>${esc(b.name)}</b> is your friend now`, `<span class="gold">+${bonus} embers</span> · +1 cordial · hints and clovers`], got, starred);
      else await banner(b.field ? 'ENEMY FELLED' : 'GREAT ENEMY FELLED', 'felled', `${b.name} · +${bonus} embers · +1 flask · items found`, 3500);
      if (!b.field && !b.hidden) await banner('NEW RANK', 'felled', `You are now ${rankTitle(landsCleared(this.s), this.s.path)}`, 3000);
      this.markBossDefeated(b);
      await this.awardGear();
      if (BOSS_AMULETS[b.id]) await this.grantAmulet(BOSS_AMULETS[b.id]);
      await this.offerSlot();
      // the Blueprint Path is still being built (only the Cellar so far): no finale yet
      if (!b.field && !b.hidden && !this.s.finale && activePath() !== 'sd' && landsCleared(this.s) >= pathMainBosses().length) await this.finale();
      if (b.id === 'pc-hoarder') toast('New look unlocked: Ember Plate. Press C to try it on.', 5000);
      if (b.duel && PETS[b.duel.pet as PetId]) {
        const pet = PETS[b.duel.pet as PetId];
        await dialog(`<div class="title">${esc(pet.name)}</div><div class="subtitle">A pet joins you</div>
          <p style="line-height:1.6">Something small crawls out of what is left of ${esc(b.name)} and decides you are its person. ${esc(pet.power)}</p>
          <p class="meta">It follows you around the map. Leave it at camp on the Character screen (C) if you like.</p>`, [{ label: 'Welcome aboard', value: 'ok', primary: true, key: 'Enter' }]);
        this.syncMule();
      }
      if (b.id === 'pc-wyrm') await dialog(`<div class="title">Ashwing</div><div class="subtitle">The wyrm yields</div>
        <p style="line-height:1.6">Pyrrhax lowers its head. From the embers of the fight a young dragon uncurls and lets you climb onto its back.</p>
        <p style="line-height:1.6">Press <span class="kbd">F</span> to fly. Ashwing is three times faster than walking and flies over trees, water and walls. Press <span class="kbd">F</span> again to land on open ground.</p>`,
        [{ label: 'Take to the sky', value: 'ok', primary: true, key: 'Enter' }]);
      if (b.id === 'js-leech') await dialog(`<div class="title">Lampwing</div><div class="subtitle">The chain breaks</div>
        <p style="line-height:1.6">The Leech bursts like an overfull queue. Beneath it, the pale thing it kept chained to the main pipe unfolds its wings: a moth-grey beast with eyes like gas lamps. It lowers its head for you.</p>
        <p style="line-height:1.6">Press <span class="kbd">F</span> to fly. Lampwing is three times faster than walking and flies over roofs, water and walls. Press <span class="kbd">F</span> again to land on open ground.</p>`,
        [{ label: 'Take to the sky', value: 'ok', primary: true, key: 'Enter' }]);
      if (!b.field) {
        const next = this.gateInfo(1).target;
        const steed = b.design ? `<p style="line-height:1.6">Behind the fallen Reaper, under a tarpaulin, stands a car. You build the rest of it from what is left of the vault: <b class="gold">the ${esc(CAR_TIERS[this.carTier()].name)}</b>. ${esc(CAR_TIERS[this.carTier()].desc)} Press <span class="kbd">H</span> to drive. Every great enemy of this path you fell makes it better.</p>` : b.id === 'pc-ouroboros' ? '<p style="line-height:1.6">A spectral steed steps out of the fading loop: <b class="gold">Yieldmane</b>. Press <span class="kbd">H</span> to ride.</p>' : b.id === 'js-boss' ? '<p style="line-height:1.6">The vicar\'s carriage stands abandoned at the foot of the tower, and its black horse turns to you: <b class="gold">Hollowhoof</b>. Press <span class="kbd">H</span> to ride.</p>' : '';
        const title = b.id === 'pc-ouroboros' ? 'The Loop is Broken' : cosy() ? `${b.name} smiles at last` : `${b.name} has fallen`;
        await dialog(`<div class="title">${esc(title)}</div><p style="line-height:1.6">You've proven your command of ${esc(region.subject ?? region.name)}.</p>${steed}
          <p class="meta">${next ? `The eastern gate now opens onto <b>${esc(next.name)}</b>.` : (activePath() === 'forest' ? 'You have made friends in every corner of Hearthwood. Forgotten notes will still drift by to see if you remember.' : activePath() === 'llm' ? 'You have traced every district of the city. Phantoms will keep testing you.' : activePath() === 'sd' ? 'The rest of Ironvale is still being drawn: the next lands of the Blueprint Path are on their way. Phantoms will keep testing you.' : activePath() === 'angular' ? 'You have hunted through the whole city. Phantoms will keep testing you.' : 'You have walked the whole Path of the Full-Stack. Phantoms will keep testing you.')}${cosy() ? ' Read the forgotten notes that drift back to keep it all fresh.' : ' Keep fighting phantoms to keep this region fresh.'}</p>`, [{ label: 'Continue', value: 'ok', primary: true, key: 'Enter' }]);
        this.placeGates(); this.refreshNpc();
        const npc = NPCS.find(n => n.region === region.id);
        if (npc && this.s.npcs[npc.id] === 'dead') toast('Somewhere in this land, a voice has gone quiet.', 5000);
      }
    } else if (outcome === 'lose') {
      await this.die(b.field || again ? undefined : { x: GATE.x, y: GATE.y + 1 });
    } else if (outcome === 'exhausted') {
      toast(cosy() ? `${b.name} needs a rest from the project. You've seen every question. Come back after a little more learning.` : `${b.name} withdraws. You've seen every question it had. Come back stronger.`, 4000);
    }
    saveState(this.s, true);
    this.spawnPhantoms();
  }

  phantomFight(p: { sprite: Phaser.GameObjects.Image; ids: string[] }) {
    this.guard(async () => {
      const qs = p.ids.map(id => questionById(id)!).filter(Boolean);
      if (!qs.length) { this.spawnPhantoms(); return; }
      const help = this.helpOpts('note', 'Forgotten note');
      await dialog(help ? `<div class="title">A forgotten note</div><p style="line-height:1.6">A paper note drifts down at your feet: something you got wrong before. ${qs.length} question${qs.length > 1 ? 's' : ''}.</p>
        <p class="meta">Answer right and it flutters away (it comes back later until you know it well). Slips cost ${Math.round(PHANTOM_HIT * 0.6)} energy.</p>`
        : `<div class="title">A phantom rises</div><p style="line-height:1.6">Something you got wrong before has come back. ${qs.length} question${qs.length > 1 ? 's' : ''}.</p>
        <p class="meta">Answer right and it moves on (it'll return later until it rests). Wrong answers cost ${PHANTOM_HIT} HP.</p>`,
        [{ label: help ? 'Read it' : 'Face it', value: 'go', primary: true, key: 'Enter' }]);
      const res = await runBattle({
        kind: 'phantom', name: help ? 'Forgotten note' : 'Phantom', subtitle: help ? 'Something you missed before' : 'An echo of a past mistake', scene: this.region.scene ? (this.region.scene as SceneKind) : this.currentBiome === 2 ? 'rot' : 'mist', foeArt: this.art(help ? 'note' : 'phantom'), heroArt: this.heroArt(),
        questions: shuffle(qs), enemyHp: qs.length, dmgPerCorrect: 1, enemyHit: wears(this.s, 'frost') ? PHANTOM_HIT / 2 : PHANTOM_HIT, embersPerCorrect: 15, state: this.s, hearts: true, coopTag: 'phantom', help,
      });
      if (res.outcome === 'lose') await this.die();
      else if (res.correct === res.total && res.total) toast(help ? 'The note folds itself up and flutters away.' : 'The phantom fades.');
      if ((this.s.stats.rested ?? 0) >= 10) await this.grantAmulet('mirror');
      saveState(this.s, true);
      this.spawnPhantoms();
    });
  }

  async die(at?: { x: number; y: number }) {
    const s = this.s;
    const { dropped, lostForever } = await game.die(s, at ?? { ...s.pos }, this.region.id, this.camp);
    if (lostForever) toast(`Your earlier lost embers (${lostForever}) are gone forever.`, 4000);
    await banner('FLAME EXTINGUISHED', 'died', dropped ? `${dropped} embers lie where you fell` : '', 3000);
    this.player.setPosition(s.pos.x * TS + 8, s.pos.y * TS + 8);
    this.refreshDrop();
    saveState(s, true);
    if (s.stats.deaths >= 5) await this.grantAmulet('tortoise');
  }

  // ---------- the daily ember ----------
  emberGlow?: Phaser.GameObjects.Arc;
  teapot?: Phaser.GameObjects.Image;
  drawEmber(x: number, y: number) {
    const { level, doneToday } = emberNow(this.s);
    this.emberGlow?.destroy();
    if (cosy()) { // Hearthwood: a teapot by the hearth that fills with each day of morning tea
      this.teapot?.destroy();
      const key = `teapot-${level}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, makeTeapot(level, EMBER_MAX));
      this.teapot = this.add.image(x + 12, y + 2, key).setDepth(y + 2);
      return;
    }
    if (!level && !doneToday) return;
    const g = this.add.circle(x, y - 2, 8 + level * 2.2, doneToday ? 0xffa040 : 0xc06a30, 0.06 + level * 0.025).setDepth(y - 1);
    this.tweens.add({ targets: g, alpha: g.alpha * 0.55, scale: 1.12, duration: 900, yoyo: true, repeat: -1 });
    this.emberGlow = g;
  }

  /** One short fight a day: due phantoms first, then the cleared topics you stumble on most, mixed across lands. */
  omenQuestions(): Question[] {
    const s = this.s;
    const out: Question[] = [];
    for (const id of shuffle(duePhantoms(s))) { const q = questionById(id); if (q && out.length < 2) out.push(q); }
    const seen = regions.filter(r => s.visited?.[r.id]);
    const missesIn = (q: Quest) => q.questions.reduce((n, x) => n + (s.phantoms[x.id]?.misses ?? 0), 0);
    let camps = seen.flatMap(r => r.quests.filter(q => s.quests[q.id]?.cleared));
    if (!camps.length) camps = this.region.quests.slice(0, 3);
    // weakest first, with a little randomness so the same camp doesn't come up every day
    const ranked = camps.map(q => ({ q, w: missesIn(q) + Math.random() * 1.5 - (s.quests[q.id]?.best ?? 0) * 0.1 })).sort((a, b) => b.w - a.w);
    for (const { q } of ranked) {
      if (out.length >= 3) break;
      const pick = freshFirst(s, shuffle(q.questions.filter(x => x.type !== 'write' && !out.some(o => o.id === x.id))))[0];
      if (pick) out.push(pick);
    }
    return shuffle(out);
  }

  omenFight() {
    this.guard(async () => {
      const s = this.s;
      const now = emberNow(s);
      const help = this.helpOpts('tea', 'Morning tea');
      if (now.doneToday) { toast(help ? 'You\'ve had your morning tea. Come back tomorrow for another pot.' : 'The ember is tended for today. Come back tomorrow.'); return; }
      const qs = this.omenQuestions();
      if (!qs.length) return;
      const res = await runBattle({
        kind: 'phantom', name: help ? 'Morning Tea' : 'The Omen', subtitle: help ? 'Three questions over a cup of tea' : 'Old lessons, come back to test you', scene: help ? (this.region.scene as SceneKind) ?? 'hollow' : 'mist',
        foeArt: help ? { img: makeTeapot(now.level, EMBER_MAX), sx: 0, sy: 0, w: 16, h: 16 } : this.art('phantom'), heroArt: this.heroArt(),
        questions: qs, enemyHp: qs.length, dmgPerCorrect: 1, enemyHit: 15, embersPerCorrect: 10, state: s, hearts: true, solo: true, help,
      });
      if (res.outcome === 'lose') { await this.die(); saveState(s, true); return; }
      if (res.outcome === 'fled') { toast(help ? 'The tea goes cold. The teapot waits for you.' : 'The omen fades unanswered. The ember waits.'); return; }
      const level = tendEmber(s);
      const bonus = (await game.claim(s, { reason: 'ember-tended', ref: 'campfire', level })).embers ?? 0;
      saveState(s, true);
      await banner('EMBER TENDED', 'felled', help ? `Teapot ${level}/${EMBER_MAX} · +${bonus} embers · one extra cordial until you next rest` : `Ember ${level}/${EMBER_MAX} · +${bonus} embers · one extra flask until you next rest`, 3500);
      this.drawEmber(this.camp.x * TS + 8, this.camp.y * TS + 8);
      this.updateHud();
    });
  }

  /** after a great enemy falls: one more charm slot or one more amulet slot, your choice */
  async offerSlot() {
    const s = this.s;
    while (pendingSlots(s).length) {
      const v = await dialog(`<div class="title">A new slot</div>
        <p style="line-height:1.6">With this great enemy gone, you can carry one more accessory. Choose what it holds.</p>
        <div class="list"><div class="item"><span>Charms worn at most</span><b>${charmSlots(s)} → ${charmSlots(s) + 1}?</b></div><div class="item"><span>Amulets worn at most</span><b>${amuletSlots(s)} → ${amuletSlots(s) + 1}?</b></div></div>
        <p class="meta">This choice is permanent.</p>`,
        [{ label: '+1 charm slot', value: 'charm', primary: true }, { label: '+1 amulet slot', value: 'amulet' }]);
      if (v !== 'charm' && v !== 'amulet') break;
      pickSlot(s, v);
      saveState(s, true);
      toast(v === 'charm' ? `You can now wear ${charmSlots(s)} charms.` : `You can now wear ${amuletSlots(s)} amulets.`, 3000);
    }
  }

  // ---------- the ending ----------
  async finale() {
    const s = this.s;
    s.finale = true;
    await game.unlock(s, { kind: 'gear', id: 'golden-sword', source: 'finale' });
    await game.unlock(s, { kind: 'gear', id: 'fullstack-armor', source: 'finale' });
    if (activePath() === 'forest') s.look = { ...currentLook(s), chest: 'fw-jumper' };
    else s.look = activePath() === 'llm'
      ? { ...currentLook(s), base: 'custom', head: 'ai-tracer-helm', chest: 'ai-duster', legs: 'ai-boots' }
      : activePath() === 'angular'
      ? { ...currentLook(s), base: 'custom', head: 'ng-hunter-helm', chest: 'ng-garb', legs: 'ng-boots' }
      : { ...currentLook(s), base: 'custom', head: 'fullstack-helm', chest: 'fullstack', legs: 'fullstack-greaves' };
    this.updateLook();
    saveState(s, true);
    const days = Math.max(1, Math.ceil((Date.now() - (s.startedAt ?? Date.now())) / 86400000));
    await (await lazy.cinematic()).playFinale(this.canvases['hero'], { days, deaths: s.stats.deaths, answered: s.stats.answered, lands: landsCleared(s), path: activePath() });
    toast(`The ${gearList().find(g => g.id === 'golden-sword')!.name} is yours: swing it (Space).`, 5000);
    this.knownWeapons.add('golden');
  }

  // ---------- amulets ----------
  async grantAmulet(id: string) {
    const s = this.s, a = amuletById(id);
    if (!a || s.amulets[id] || this.observer) return;
    await game.unlock(s, { kind: 'amulet', id, source: 'drop' });
    saveState(s, true);
    const wear = await dialog(`<div style="text-align:center;margin-bottom:6px">${accessoryImg(a.id, 64)}</div><div class="title">Amulet: ${esc(a.name)}</div>
      <p style="line-height:1.6;font-style:italic">${esc(a.lore)}</p>
      <p style="line-height:1.6" class="gold">${esc(a.effect)}</p>
      <p class="meta">You can wear ${amuletSlots(s)} amulet${amuletSlots(s) > 1 ? 's' : ''} right now, besides your charms; every great enemy you fell grants one more charm or amulet slot. Swap them on the Character screen (C).</p>`,
      [{ label: wornAmulets(s).length >= amuletSlots(s) ? 'Wear it (takes off your oldest amulet)' : 'Wear it', value: 'wear', primary: true, key: 'Enter' }, { label: 'Keep it for later', value: 'keep' }]);
    if (wear === 'wear') this.wearAmulet(id);
  }
  wearAmulet(id: string) {
    if (!hasAmulet(this.s, id)) toggleAmulet(this.s, id);
    saveState(this.s);
    this.updateHud();
  }

}
