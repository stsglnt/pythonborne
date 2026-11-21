// Amulets: one worn at a time, separate from charms. Every amulet trades something away.
// Where each one drops is part of its lore line, so players who read can hunt for them.

export interface Amulet {
  id: string;
  name: string;
  /** the trade, stated plainly */
  effect: string;
  lore: string;
  /** shown in the journal as a hint before it is found */
  hint: string;
}

export const AMULETS: Amulet[] = [
  { id: 'glass', name: 'Glass Fang', effect: 'You deal double damage. You also take double damage.',
    lore: 'Sharp enough to cut a bug in half. Brittle enough to break on the first one you miss.',
    hint: 'Held by the beast that guards exceptions in the purple lake of the first land.' },
  { id: 'wager', name: 'Gambler\'s Die', effect: 'Before each answer, choose Heavy (×2 dealt, ×2 taken) or Guarded (×0.5 dealt, ×0.5 taken). A Heavy miss haunts you sooner.',
    lore: 'Roll it when you are sure. The ones who were sure and wrong remember it longest.',
    hint: 'A hoarder in the first land keeps it among its treasures.' },
  { id: 'veil', name: 'Veil of Recall', effect: 'Answer choices stay hidden for 6 seconds: recall the answer first. Hits during the veil deal ×1.5.',
    lore: 'Woven by a warden who forgot how to look things up, and never needed to again.',
    hint: 'A warden of the city below keeps it.' },
  { id: 'haste', name: 'Racing Sand', effect: 'Every fight is against the clock, at half the time (never under 20 s). Correct answers deal ×1.75.',
    lore: 'Sand from an hourglass that was dropped, and never stopped falling faster.',
    hint: 'Earn a gold medal at any shrine.' },
  { id: 'mirror', name: 'Mirror of Errors', effect: 'Every question you miss returns at the end of the fight. Answer it right the second time for ×2 damage and 10 HP.',
    lore: 'It shows you only what you got wrong. That turns out to be the useful part.',
    hint: 'Lay ten phantoms to rest.' },
  { id: 'chord', name: 'Rising Chord', effect: 'Each correct answer in a row adds +25% damage (up to ×2). Missing during a streak of 3+ hurts ×1.5.',
    lore: 'One note, then another, then a chord you cannot stop.',
    hint: 'The camp that teaches REST in the poison of the third land.' },
  { id: 'pact', name: 'Blood Pact', effect: 'You cannot drink flasks in battle. You deal ×1.5 damage and earn ×1.5 embers.',
    lore: 'Signed in a vault, by a chest that wanted more than gold.',
    hint: 'Defeat a Fanged Coffer: a chest that bites.' },
  { id: 'thread', name: 'Thin Thread', effect: 'Your maximum HP is halved. You earn double embers.',
    lore: 'Every service runs on it. Nobody remembers it is there until it snaps.',
    hint: 'The camp that teaches operations in the poison of the fourth land.' },
  { id: 'tortoise', name: 'Tortoise Shell', effect: 'You deal half damage and take half damage. Fights last longer: more practice, less dying.',
    lore: 'Left beside your body by something slow and patient. It has watched you fall enough times.',
    hint: 'Fall in battle five times.' },
];
export const amuletById = (id: string | null | undefined) => AMULETS.find(a => a.id === id);

/** camps whose first clear drops an amulet */
export const CAMP_AMULETS: Record<string, string> = { 'pc-exc': 'glass', 'ws-rest': 'chord', 'fa-ops': 'thread' };
/** bosses whose first defeat drops an amulet */
export const BOSS_AMULETS: Record<string, string> = { 'pc-hoarder': 'wager' };

/** How an amulet changes a fight. Everything multiplies, so effects stay easy to reason about. */
export interface AmuletMods { deal: number; take: number; clock: number; forceTimer: boolean; flasks: boolean; embers: number }
export function amuletMods(ids: string[]): AmuletMods {
  const m: AmuletMods = { deal: 1, take: 1, clock: 1, forceTimer: false, flasks: true, embers: 1 };
  for (const id of ids) switch (id) {
    case 'glass': m.deal *= 2; m.take *= 2; break;
    case 'haste': m.clock *= 0.5; m.forceTimer = true; m.deal *= 1.75; break;
    case 'pact': m.flasks = false; m.deal *= 1.5; m.embers *= 1.5; break;
    case 'thread': m.embers *= 2; break;
    case 'tortoise': m.deal *= 0.5; m.take *= 0.5; break;
  }
  return m;
}
