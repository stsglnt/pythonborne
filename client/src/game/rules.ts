// The game's server-owned rules, in one place and free of Phaser and the DOM.
// Every change to progress, embers, items or stats goes through these functions (via GameService).
// In phase 3 the same rules move to the FastAPI server; these functions and their tests are the spec.
import type { SaveState } from './state';
import { maxHp, levelCost } from './state';
import { giftFor, goldOf, placedCount, starsFor, WELL_RESTED_ANSWERS, WELL_RESTED_MIN } from './decor';

export type ItemKind = 'fifty' | 'ward' | 'scroll';
export type SkipTier = 1 | 2 | 3;
/** what a claim gave the player (for banners and toasts) */
export interface Reward {
  embers?: number;
  skip?: Partial<Record<SkipTier, number>>;
  items?: Partial<Record<ItemKind, number>>;
  maxFlasks?: number;
  /** extra flasks until the next rest (can go above the maximum) */
  bonusFlask?: boolean;
  /** Hearthwood burrow pieces newly given (game/decor.ts) */
  decor?: string[];
  /** Hearthwood: stars for the help just finished */
  stars?: number;
  /** true when nothing was given, e.g. a reward that can only be claimed once */
  none?: boolean;
}

/**
 * Every way to earn something. `ref` names the thing (camp id, boss id, chest id…);
 * `ctx` carries the facts the reward depends on. On the server, those facts will be
 * checked against server-side state instead of trusted.
 */
export type Claim =
  | { reason: 'camp-cleared'; ref: string }
  | { reason: 'boss-defeated'; ref: string; field: boolean }
  | { reason: 'forge-cleared'; ref: string }
  | { reason: 'shrine-medals'; ref: string; from: number; to: number }
  | { reason: 'shrine-practice'; ref: string; runs: number }
  | { reason: 'npc-loot'; ref: string; killed: boolean }
  | { reason: 'chest'; ref: string; refill: boolean }
  | { reason: 'mimic'; ref: string }
  | { reason: 'map-loot'; ref: string; embers?: number; skip?: SkipTier }
  | { reason: 'bush'; ref: string }
  | { reason: 'wildlife'; ref: string }
  | { reason: 'legacy-chest'; ref: 'eternal-city' }
  | { reason: 'legacy-boss'; ref: string; first: boolean }
  | { reason: 'trial-pickups'; ref: string; coins: number }
  | { reason: 'trial-crossed'; ref: string; first: boolean }
  | { reason: 'secret-boss'; ref: string; first: boolean }
  | { reason: 'duel-won'; ref: string; reward: number; first: boolean }
  | { reason: 'tower-consolation'; ref: string; slain: number }
  | { reason: 'ember-tended'; ref: string; level: number }
  /** Hearthwood: a help finished with this many slips (stars; ★★★ gives the gold burrow gift once) */
  | { reason: 'help-stars'; ref: string; slips: number }
  /** embers earned as a phantom in someone else's world; the amount comes from the server */
  | { reason: 'coop-reward'; ref: string; embers: number };

export type Rng = () => number;

function apply(s: SaveState, r: Reward): Reward {
  if (r.embers) s.embers += r.embers;
  for (const [t, n] of Object.entries(r.skip ?? {})) s.skip[+t as SkipTier] += n ?? 0;
  for (const [k, n] of Object.entries(r.items ?? {})) s.items[k as ItemKind] += n ?? 0;
  if (r.maxFlasks) s.maxFlasks += r.maxFlasks;
  if (r.bonusFlask) s.flasks = Math.max(s.flasks, s.maxFlasks + 1);
  if (r.decor?.length) { s.decor = s.decor ?? {}; for (const d of r.decor) s.decor[d] = true; }
  return r;
}

/** Hearthwood: the burrow piece this camp, grump, spirit or shrine gives, if not owned yet */
function gift(s: SaveState, ref: string): string[] | undefined {
  const id = s.path === 'forest' ? giftFor(ref) : undefined;
  return id && !s.decor?.[id] ? [id] : undefined;
}

const ITEMS: ItemKind[] = ['fifty', 'ward', 'scroll'];
const NONE: Reward = { none: true };

/** A felled foe can always be called back and fought again. A rematch pays half the embers per right answer and
 *  never repeats a one-off reward (the claims below are idempotent). */
export const rematchEmbers = (base: number) => Math.ceil(base / 2);

/** Applies a claim to the save and returns what it gave. Rewards meant to be one-off are idempotent. */
export function claim(s: SaveState, c: Claim, rng: Rng = Math.random): Reward {
  switch (c.reason) {
    case 'camp-cleared': {
      const p = s.quests[c.ref] ?? { cleared: false, attempts: 0, best: 0 };
      if (p.cleared) return NONE;
      p.cleared = true; s.quests[c.ref] = p;
      return apply(s, { embers: 100, items: { [ITEMS[Math.floor(rng() * 3)]]: 1 }, decor: gift(s, c.ref) });
    }
    case 'boss-defeated': {
      const rec = s.bosses[c.ref] ?? { defeated: false, attempts: 0 };
      if (rec.defeated) return NONE;
      rec.defeated = true; rec.at = rec.at ?? Date.now(); s.bosses[c.ref] = rec;
      return apply(s, { embers: c.field ? 400 : 1000, maxFlasks: 1, items: { fifty: 2, ward: 2, scroll: 2 }, decor: gift(s, c.ref) });
    }
    case 'forge-cleared': {
      if (s.forges[c.ref]) return NONE;
      s.forges[c.ref] = true; s.weapon++;
      return apply(s, { embers: 150 });
    }
    case 'shrine-medals': {
      const r: Reward = { embers: 0, skip: {}, items: {} };
      // tiers already paid (as recorded in the save) are never paid again, whatever `from` says
      const rec = s.minis[c.ref] ?? { best: 0, medal: 0 };
      const from = Math.max(c.from, rec.medal);
      s.minis[c.ref] = { ...rec, medal: Math.max(rec.medal, Math.min(3, c.to)) };
      for (let m = from + 1; m <= Math.min(3, c.to); m++) {
        if (m === 1) { r.embers! += 150; r.items!.ward = (r.items!.ward ?? 0) + 1; }
        if (m === 2) { r.skip![2] = (r.skip![2] ?? 0) + 1; r.items!.fifty = (r.items!.fifty ?? 0) + 2; }
        if (m === 3) { r.skip![3] = (r.skip![3] ?? 0) + 1; r.items!.scroll = (r.items!.scroll ?? 0) + 2; }
      }
      if (c.to >= 1) r.decor = gift(s, c.ref); // Hearthwood: the shrine's plant (it grows with your medal)
      return apply(s, r);
    }
    case 'shrine-practice':
      return apply(s, { embers: 10 * Math.max(0, c.runs) });
    case 'npc-loot': {
      if (s.npcs[c.ref] === 'looted') return NONE;
      s.npcs[c.ref] = 'looted';
      return apply(s, { embers: c.killed ? 250 : 200 });
    }
    case 'chest': {
      if (s.chests[c.ref]) return NONE;
      s.chests[c.ref] = true;
      if (c.refill) { s.hp = maxHp(s); s.flasks = Math.max(s.flasks, s.maxFlasks); }
      return apply(s, { embers: 20 });
    }
    case 'mimic': {
      if (s.chests[c.ref]) return NONE;
      s.chests[c.ref] = true;
      return apply(s, { embers: 50, skip: { [rng() < 0.3 ? 2 : 1]: 1 } });
    }
    case 'map-loot':
      return apply(s, c.skip ? { skip: { [c.skip]: 1 } } : { embers: c.embers ?? 0 });
    case 'bush': {
      const r = rng();
      if (r < 0.06) return apply(s, { embers: 5 + Math.floor(rng() * 3) * 5 });
      if (r < 0.08) return apply(s, { skip: { 1: 1 } });
      return NONE;
    }
    case 'wildlife':
      return apply(s, { embers: 3 });
    case 'legacy-chest': {
      if (s.legacy.chest) return NONE;
      s.legacy.chest = true;
      return apply(s, { embers: 300, skip: { 2: 1 }, items: { ward: 1 } });
    }
    case 'legacy-boss': {
      const rec = s.bosses[c.ref] ?? { defeated: false, attempts: 0 };
      const first = !rec.defeated;
      rec.defeated = true; rec.at = rec.at ?? Date.now(); s.bosses[c.ref] = rec;
      return first ? apply(s, { embers: 800, skip: { 3: 1 }, maxFlasks: 1 }) : NONE;
    }
    case 'trial-pickups':
      return apply(s, { embers: 3 * Math.max(0, c.coins) });
    case 'trial-crossed': {
      s.secrets = s.secrets ?? {};
      const first = !s.secrets[c.ref]?.trial;
      s.secrets[c.ref] = { trial: true };
      return first ? apply(s, { embers: 150 }) : NONE;
    }
    case 'secret-boss': {
      const rec = s.bosses[c.ref] ?? { defeated: false, attempts: 0 };
      const first = !rec.defeated;
      rec.defeated = true; rec.at = rec.at ?? Date.now(); s.bosses[c.ref] = rec;
      return first ? apply(s, { embers: 600, skip: { 2: 1 }, decor: gift(s, c.ref) }) : NONE;
    }
    case 'help-stars': {
      const stars = starsFor(c.slips);
      s.helpStars = s.helpStars ?? {};
      const before = s.helpStars[c.ref] ?? 0;
      s.helpStars[c.ref] = Math.max(before, stars);
      const base = s.path === 'forest' ? giftFor(c.ref) : undefined;
      const gold = stars === 3 && base ? goldOf(base) : undefined;
      return apply(s, { stars, decor: gold && !s.decor?.[gold] ? [gold] : undefined });
    }
    case 'duel-won': {
      s.duels = s.duels ?? { wins: 0, losses: 0, beaten: {} };
      const first = !s.duels.beaten[c.ref];
      s.duels.wins++; s.duels.beaten[c.ref] = true;
      return apply(s, { embers: c.reward, ...(first && c.ref === 'recur' ? { skip: { 2: 1 } } : {}) });
    }
    case 'tower-consolation':
      return apply(s, c.slain >= 8 && rng() < 0.3 ? { skip: { 1: 1 } } : { embers: 10 * c.slain });
    case 'ember-tended':
      return apply(s, { embers: 20 * c.level, bonusFlask: true });
    case 'coop-reward':
      s.stats.coop = (s.stats.coop ?? 0) + 1;
      return apply(s, { embers: Math.max(0, Math.round(c.embers)) });
  }
}

/** One answered question: stats, and embers when it was right. */
export function recordAnswer(s: SaveState, correct: boolean, embers = 0) {
  s.stats.answered++;
  if (!correct) return;
  s.stats.correct++;
  // Hearthwood: "Well rested" after a night in a furnished burrow, +10% embers for a while
  if (s.wellRested && s.wellRested > 0) { embers = Math.round(Math.max(0, embers) * 1.1); s.wellRested--; }
  s.embers += Math.max(0, embers);
}

/** Death: carried embers drop where you fell (an older drop is lost), HP and flasks refill at the campfire. */
export function die(s: SaveState, spot: { x: number; y: number }, region: string, camp: { x: number; y: number }) {
  s.stats.deaths++;
  if (s.path === 'forest') {
    // Hearthwood is gentle: you only nap by the hearth, and your embers stay in your pocket
    s.hp = maxHp(s);
    s.flasks = s.maxFlasks;
    s.pos = { x: camp.x, y: camp.y - 1 };
    return { dropped: 0, lostForever: 0 };
  }
  const lost = s.drop?.embers ?? 0;
  s.drop = s.embers > 0 ? { x: spot.x, y: spot.y, embers: s.embers, region } : null;
  s.embers = 0;
  s.hp = maxHp(s);
  s.flasks = s.maxFlasks;
  s.pos = { x: camp.x, y: camp.y - 1 };
  return { dropped: s.drop?.embers ?? 0, lostForever: lost };
}

/** Walking over your bloodstain gives the embers back. */
export function recoverDrop(s: SaveState): number {
  const n = s.drop?.embers ?? 0;
  if (n) s.embers += n;
  s.drop = null;
  return n;
}

/** Resting at a campfire: full HP and flasks; the Architect's Compass tops up Skip Flasks II to 3.
 *  Hearthwood: resting with a furnished burrow (10+ pieces placed) makes you "Well rested". */
export function rest(s: SaveState, camp: { x: number; y: number }): { compass: boolean; wellRested?: boolean } {
  s.hp = maxHp(s);
  s.flasks = s.maxFlasks;
  s.pos = { x: camp.x, y: camp.y - 1 };
  const compass = !!s.gear['compass'] && s.skip[2] < 3;
  if (compass) s.skip[2]++;
  const wellRested = s.path === 'forest' && placedCount(s) >= WELL_RESTED_MIN;
  if (wellRested) s.wellRested = WELL_RESTED_ANSWERS;
  return { compass, wellRested: wellRested || undefined };
}

/** Spending embers on a level. Returns false when the player can't afford it. */
export function levelUp(s: SaveState, stat: 'vigor' | 'strength'): boolean {
  const cost = levelCost(s.level);
  if (s.embers < cost) return false;
  s.embers -= cost; s.level++;
  if (stat === 'vigor') s.vigor++; else s.strength++;
  s.hp = maxHp(s);
  return true;
}

/** Drinking a flask in battle. `heal` is the fraction of max HP restored. */
export function drinkFlask(s: SaveState, heal: number): boolean {
  if (s.flasks <= 0) return false;
  const max = maxHp(s);
  s.flasks--; s.hp = Math.min(max, s.hp + Math.round(max * heal));
  return true;
}

/** Using a consumable (50/50, ward, hint scroll). */
export function useItem(s: SaveState, kind: ItemKind): boolean {
  if (s.items[kind] <= 0) return false;
  s.items[kind]--;
  return true;
}

/** Using a Skip Flask of the given tier. */
export function useSkip(s: SaveState, tier: SkipTier): boolean {
  if (s.skip[tier] <= 0) return false;
  s.skip[tier]--;
  return true;
}

/** Charms, amulets and gear: owned once, never lost. `source` says where it came from (checked on the server later). */
export type Unlock = { kind: 'charm' | 'amulet' | 'gear' | 'key' | 'decor'; id: string; source: string };
export function unlock(s: SaveState, u: Unlock): boolean {
  const bag: Record<string, boolean> = u.kind === 'charm' ? s.charms : u.kind === 'amulet' ? s.amulets : u.kind === 'key' ? (s.keyItems = s.keyItems ?? {}) : u.kind === 'decor' ? (s.decor = s.decor ?? {}) : s.gear;
  if (bag[u.id]) return false;
  bag[u.id] = true;
  if (u.kind === 'gear' && u.id === 'satchel') s.maxFlasks++;
  if (u.kind === 'gear' && u.id === 'pack-mule') s.maxFlasks += 2;
  return true;
}
