// Hearthwood helps instead of fights. This file holds the words and the little "task" each
// neighbour, grump and glade spirit needs help with. The engine underneath (camps, bosses, phases,
// phantoms, co-op) is unchanged; only the fiction and the picture change.
// Spec: docs/implementation-specs/003-hearthwood-helping.md.

/** the kind of little job a help session shows on the stage (ui/taskstage.ts draws each one) */
export type TaskKind = 'untangle' | 'sort' | 'cook' | 'stack' | 'light' | 'deliver' | 'mend' | 'grow' | 'tidy' | 'calm';
export const TASK_KINDS: TaskKind[] = ['untangle', 'sort', 'cook', 'stack', 'light', 'deliver', 'mend', 'grow', 'tidy', 'calm'];

export interface HelpSpec {
  /** the job (phase 1 for grumps and spirits) */
  kind: TaskKind;
  /** grumps and spirits: the job in the tricky part */
  kind2?: TaskKind;
  /** the task meter's word: "Sorted 3/6" */
  meter: string;
  /** what's wrong, in a few words ("mixed up her pantry labels") */
  trouble: string;
  /** what happens when it's done (the finish line) */
  finish: string;
  /** grumps: what tips over when they knock something ("Oops! Catch it!") */
  catchIt?: string;
  /** grumps: the mutter on a slip */
  grumble?: string;
  /** grumps get three moods, spirits two */
  mood?: 'grump' | 'spirit';
}

const camp = (kind: TaskKind, meter: string, trouble: string, finish: string): HelpSpec => ({ kind, meter, trouble, finish });
const grump = (kind: TaskKind, kind2: TaskKind, meter: string, trouble: string, catchIt: string, finish: string, grumble: string): HelpSpec =>
  ({ kind, kind2, meter, trouble, catchIt, finish, grumble, mood: 'grump' });
const spirit = (meter: string, trouble: string, finish: string): HelpSpec => ({ kind: 'calm', kind2: 'calm', meter, trouble, finish, mood: 'spirit' });

/** every Hearthwood camp, grump and glade spirit, keyed by its quest / boss id */
export const HELP: Record<string, HelpSpec> = {
  // ---------- camps: neighbours in trouble ----------
  'hh-basics': camp('sort', 'Sorted', 'has mixed up all her pantry labels', 'Every jar has the right label again.'),
  'hh-funcs': camp('sort', 'Keys matched', 'can\'t find which key opens what', 'Every key hangs by its own lock.'),
  'hh-idioms': camp('tidy', 'Tidied', 'has a workshop that is a terrible mess', 'The workshop is spotless, every tool in its place.'),
  'hh-langs': camp('deliver', 'Sent', 'has postcards from far-away lands to deliver', 'The last postcard flies off with a bird.'),
  'hh-git': camp('untangle', 'Untangled', 'is all tangled up in garden string', 'A neat ball of string, and a very relieved hedgehog.'),
  'lm-react': camp('stack', 'Assembled', 'has a mobile of many paper parts to hang', 'The mobile turns, every part on its own string.'),
  'lm-hooks': camp('grow', 'Replanted', 'has lost track of what changed in the garden', 'The garden grows back exactly as it should.'),
  'lm-angular': camp('light', 'Lit', 'has lanterns for the fair that won\'t light', 'Every lantern glows green and gold.'),
  'lm-signals': camp('calm', 'Calmed', 'needs the ripples calmed before the boat race', 'The pond lies still as glass.'),
  'lm-tests': camp('mend', 'Planks checked', 'needs the bridge checked plank by plank', 'Every plank is checked. The bridge is safe.'),
  'rc-sql': camp('sort', 'Filed', 'has ledgers that are all out of order', 'The ledgers stand in neat rows.'),
  'rc-pg': camp('sort', 'Indexed', 'needs an index for his big book', 'Any page can be found in a blink now.'),
  'rc-cache': camp('tidy', 'Fresh', 'has a cold box full of old snacks', 'Only fresh snacks left, and nothing forgotten that matters.'),
  'rc-queues': camp('deliver', 'Ferried', 'has a pile of messages waiting for the ferry', 'Every message crossed the water, in order.'),
  'rc-design': camp('mend', 'Signs fixed', 'has tunnel signposts pointing the wrong way', 'Every signpost points the right way.'),
  'wh-docker': camp('stack', 'Packed', 'has crates to pack and stack', 'The crates stand packed and stacked, ready to travel.'),
  'wh-k8s': camp('mend', 'Turning', 'has windmills that stopped turning', 'All the windmills turn again.'),
  'wh-ops': camp('light', 'Forecast ready', 'needs the weather vanes read', 'The forecast is ready, and it is sunny.'),
  'wh-llm': camp('deliver', 'Letters finished', 'has half-finished letters to finish', 'Every letter is finished and sealed.'),
  'wh-ai': camp('mend', 'Tuned', 'has a robot friend that needs a tune-up', 'The robot whirrs, blinks and waves.'),
  // ---------- grumps: big projects ----------
  'hh-tangle': grump('untangle', 'tidy', 'Freed', 'rolled through every garden and is wearing half of them', 'a flowerpot rolls off his back', 'He unrolls, very relieved.', 'Hmph. Mind the spines.'),
  'hh-boss': grump('sort', 'cook', 'Pantry ready', 'must sort the great oak\'s pantry before winter', 'a jar of honey slides off the top shelf', 'He tastes the stew and almost smiles. Then he really smiles.', 'Hmph. That\'s not how my mother did it.'),
  'lm-flaky': grump('light', 'calm', 'Glowing', 'only glows sometimes, and it worries her', 'she blinks off and a jar tips', 'A steady glow, at last.', 'Oh dear, oh dear. Off again.'),
  'lm-boss': grump('light', 'mend', 'Fair lit', 'must relight every lantern of the fair', 'a paper lantern drifts loose', 'The fair lights up and the music starts.', 'Tsk. A lantern is not a toy.'),
  'rc-croak': grump('deliver', 'sort', 'Delivered', 'has a whole year of stuck mail', 'a mailbag tips toward the pond', 'An empty bag and a very happy croak.', 'Hrrrmph. Wrong burrow.'),
  'rc-boss': grump('sort', 'mend', 'Ledger rebuilt', 'must rebuild her ledger of every burrow', 'a ledger slides off her cap', 'She reads it, adjusts her glasses, and beams.', 'Hm. I remember it differently.'),
  'wh-hoot': grump('deliver', 'sort', 'Books finished', 'is reading three books at once and can\'t finish any', 'a book topples off the pile', 'He closes the books, very satisfied.', 'Hoo. That\'s not in any book.'),
  'wh-boss': grump('stack', 'mend', 'Fleet ready', 'must pack and launch the cloud-ships', 'a crate tips off the gangplank', 'The fleet sails, and she salutes you.', 'Steady, deckhand. Steady.'),
  // ---------- glade spirits: a quiet talk ----------
  'sx-fw-kettle': spirit('Candles lit', 'would like a quiet talk by the fire', 'Every candle burns, and the kettle sings softly.'),
  'sx-fw-door': spirit('Candles lit', 'would like a quiet talk at the threshold', 'Every candle burns, and the door stands open.'),
  'sx-fw-ledger': spirit('Candles lit', 'would like a quiet talk among the pages', 'Every candle burns over the open ledger.'),
  'sx-fw-lighthouse': spirit('Candles lit', 'would like a quiet talk under the long light', 'Every candle burns, and the light sweeps on.'),
};

/** the other Hearthwood encounters (section 7 of the spec) */
export const HELP_OTHER: Record<string, HelpSpec> = {
  note: camp('deliver', 'Notes read', 'a forgotten note drifted back', 'The note folds itself up and flutters away.'),
  chest: camp('calm', 'Coaxed open', 'is a shy chest that wants a chat first', 'The chest blushes and opens.'),
  keeper: camp('calm', 'Chatted', 'wants a chat before you read the map', 'The keeper smiles and steps aside.'),
  tea: camp('cook', 'Teapot', 'is sharing a pot of morning tea', 'The teapot is full and warm.'),
  bake: camp('cook', 'Baked', 'has one bake after another to finish', 'Out of the oven, golden brown.'),
  warden: camp('calm', 'Chatted', 'is an old guardian who wants a word', 'The guardian nods and steps aside.'),
};

/** which tool your animal holds for each job */
export type Tool = 'ladle' | 'can' | 'lantern' | 'broom' | 'wrench' | 'quill' | 'paws' | 'candle';
export const TOOL_FOR: Record<TaskKind, Tool> = {
  cook: 'ladle', grow: 'can', light: 'lantern', tidy: 'broom', mend: 'wrench', stack: 'wrench', sort: 'quill', deliver: 'quill', untangle: 'paws', calm: 'candle',
};
export const TOOL_NAME: Record<Tool, string> = {
  ladle: 'ladle', can: 'watering can', lantern: 'lantern', broom: 'broom', wrench: 'little wrench', quill: 'quill', paws: 'your paws', candle: 'candle',
};

// ---------- line pools ----------
export const RIGHT_LINES = ['That\'s it!', 'Lovely!', 'Just right.', 'One more step done.', 'Nicely done.', 'Yes, exactly.', 'That helps!', 'Perfect.'];
export const BRILLIANT_LINES = ['Brilliant idea!', 'What a clever thought!', 'Brilliant!'];
export const SLIP_LINES = [
  'Oops, not quite.', 'Close! Have another look.', 'Hmm, the crate wobbles.', 'A little spill. No harm done.',
  'Not that one. Let\'s look at it together.', 'Whoops, a slip.', 'Almost. Read it once more.', 'Oh! That tipped over a little.',
  'Not quite right. You\'ll get the next one.', 'A small slip. Breathe and try again.',
];
export const TIMEOUT_LINE = 'The kettle boiled over!';
export const NAP_LINE = 'You\'re worn out. Time for a little nap.';
export const COME_BACK_LINE = '"Come back when you\'ve rested!"';
export const pick = (pool: string[]) => pool[Math.floor(Math.random() * pool.length)];

/** items in Hearthwood words */
export const HELP_ITEMS = {
  flask: { name: 'Cordial', title: 'Elderflower cordial: get some energy back' },
  fifty: { name: 'Old Tom\'s hint', title: 'Two wrong answers fade away' },
  ward: { name: 'Lucky clover', title: 'Your next slip costs nothing' },
  scroll: { name: 'Notebook page', title: 'Your notebook shows the next line' },
  skip: { name: 'Ask a friend', title: 'A friend helps with this one: it counts, but earns no embers' },
} as const;

/** words that must never appear on a Hearthwood help screen (a test greps the help strings) */
export const FIGHT_WORDS = ['hit', 'damage', 'kill', 'fell', 'enemy', 'enemies', 'attack', 'die', 'death', 'blood', 'weapon', 'slay', 'strike', 'fight', 'foe', 'wound', 'blow'];

/** a help session's slips → the stars shown on the finish card */
export const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** co-op in Hearthwood: the shared screen says it the cosy way (helper, invite, tea, teamwork) */
const COOP_WORDS: [RegExp, string][] = [
  // chat presets (sent by number; each game shows its own words)
  [/^It's a trap$/, 'Let\'s think'], [/^Well played$/, 'Nice one!'], [/^Trust me$/, 'I\'m fairly sure'], [/^Not sure$/, 'I\'m not sure'],
  [/reveals its true form\./g, 'reaches the tricky part.'],
  [/A charge strikes out/g, 'A hint rubs out'],
  [/\bPhantoms\b/g, 'Helpers'], [/\bphantoms\b/g, 'helpers'], [/\bPhantom\b/g, 'Helper'], [/\bphantom\b/g, 'helper'],
  [/\bSummon/g, 'Invite'], [/\bsummon/g, 'invite'],
  [/\bThe host rises again!/g, 'Your friend brings you a cup of tea!'], [/\bThe host rises!/g, 'A cup of tea, and the host is up again!'],
  [/\byou have fallen\b/gi, 'you are worn out'], [/\bYour host has fallen!/g, 'Your host is worn out!'], [/\bhas fallen\b/g, 'is worn out'],
  [/\bThe revive failed\./g, 'The tea went cold.'], [/\bRevives\b/g, 'Cups of tea'], [/\bRevive\b/g, 'Tea'], [/\brevives\b/g, 'brings tea to'], [/\brevived\b/g, 'brought tea'], [/\brevive\b/g, 'bring tea'],
  [/\bHP\b/g, 'energy'], [/\bdamage\b/g, 'energy'],
  [/\bLock in\b/g, 'Agree'], [/\bLock-in\b/g, 'Agreeing'], [/\blocked in\b/g, 'agreed'],
  [/\b[Rr]esonance\b/g, 'Great teamwork'],
  [/\bcharges\b/g, 'hints'], [/\bcharge\b/g, 'hint'], [/\bCharges\b/g, 'Hints'],
  [/\bstrikes?\b/g, 'helps'], [/\bhits?\b/g, 'helps'],
  [/\benemy\b/g, 'neighbour'], [/\bfight\b/g, 'help'], [/\bFight\b/g, 'Help'],
  [/\bfelled\b/gi, 'befriended'], [/\bdefeated\b/g, 'helped'], [/\bdied\b/g, 'napped'], [/\bdies\b/g, 'naps'], [/\bfalls\b/g, 'naps'],
];
export function cosyWords(text: string): string {
  let t = text;
  for (const [re, to] of COOP_WORDS) t = t.replace(re, to);
  return t;
}
/** keep every text node under `root` in cosy words (for screens built from Pythonborne strings); returns a stop function */
export function keepCosy(root: HTMLElement): () => void {
  const fix = () => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) { const v = n.nodeValue ?? ''; const c = cosyWords(v); if (c !== v) n.nodeValue = c; }
    root.querySelectorAll<HTMLElement>('[title]').forEach(e => { const v = e.title; const c = cosyWords(v); if (c !== v) e.title = c; });
  };
  fix();
  const obs = new MutationObserver(fix);
  obs.observe(root, { childList: true, subtree: true, characterData: true });
  return () => obs.disconnect();
}
