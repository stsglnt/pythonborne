// The seam between the game (Phaser scenes, UI) and its rules.
// Scenes never change embers, items, progress or stats directly: they call `game`.
// Today `game` is a LocalGameService (rules run in the browser and save to localStorage).
// In phase 3 it becomes a RemoteGameService that calls the FastAPI server (see docs/API.md),
// and the scenes don't change.
import type { SaveState } from './state';
import * as R from './rules';
export type { Claim, Reward } from './rules';

export interface GameService {
  /** earn something: a camp cleared, a boss felled, a chest opened… */
  claim(s: SaveState, c: R.Claim): Promise<R.Reward>;
  /** one question answered in a fight */
  answer(s: SaveState, a: { questionId: string; correct: boolean; embers: number }): Promise<void>;
  die(s: SaveState, at: { x: number; y: number }, region: string, camp: { x: number; y: number }): Promise<{ dropped: number; lostForever: number }>;
  recoverDrop(s: SaveState): Promise<number>;
  rest(s: SaveState, camp: { x: number; y: number }): Promise<{ compass: boolean; wellRested?: boolean }>;
  levelUp(s: SaveState, stat: 'vigor' | 'strength'): Promise<boolean>;
  drinkFlask(s: SaveState, heal: number): Promise<boolean>;
  useItem(s: SaveState, kind: R.ItemKind): Promise<boolean>;
  useSkip(s: SaveState, tier: R.SkipTier): Promise<boolean>;
  unlock(s: SaveState, u: R.Unlock): Promise<boolean>;
}

/**
 * Runs the rules in the browser. Every method mutates the save synchronously before it
 * returns, so callers that can't await (inside a running fight) still see the new values at once.
 */
export class LocalGameService implements GameService {
  constructor(private rng: R.Rng = Math.random) {}
  async claim(s: SaveState, c: R.Claim) { return R.claim(s, c, this.rng); }
  async answer(s: SaveState, a: { questionId: string; correct: boolean; embers: number }) { R.recordAnswer(s, a.correct, a.embers); }
  async die(s: SaveState, at: { x: number; y: number }, region: string, camp: { x: number; y: number }) { return R.die(s, at, region, camp); }
  async recoverDrop(s: SaveState) { return R.recoverDrop(s); }
  async rest(s: SaveState, camp: { x: number; y: number }) { return R.rest(s, camp); }
  async levelUp(s: SaveState, stat: 'vigor' | 'strength') { return R.levelUp(s, stat); }
  async drinkFlask(s: SaveState, heal: number) { return R.drinkFlask(s, heal); }
  async useItem(s: SaveState, kind: R.ItemKind) { return R.useItem(s, kind); }
  async useSkip(s: SaveState, tier: R.SkipTier) { return R.useSkip(s, tier); }
  async unlock(s: SaveState, u: R.Unlock) { return R.unlock(s, u); }
}

export const game: GameService = new LocalGameService();

/** "+100 embers · a Ward · Skip Flask II" for banners */
export function describeReward(r: R.Reward): string {
  const parts: string[] = [];
  if (r.embers) parts.push(`+${r.embers} embers`);
  const roman = ['', 'I', 'II', 'III'];
  for (const [t, n] of Object.entries(r.skip ?? {})) if (n) parts.push(n === 1 ? `Skip Flask ${roman[+t]}` : `${n} Skip Flasks ${roman[+t]}`);
  const names: Record<string, [string, string]> = { fifty: ['a 50/50 Potion', '50/50 Potions'], ward: ['a Ward', 'Wards'], scroll: ['a Hint Scroll', 'Hint Scrolls'] };
  for (const [k, n] of Object.entries(r.items ?? {})) if (n) parts.push(n === 1 ? names[k][0] : `${n} ${names[k][1]}`);
  if (r.maxFlasks) parts.push(`+${r.maxFlasks} flask`);
  return parts.join(' · ');
}
