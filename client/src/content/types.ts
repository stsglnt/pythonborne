// Content model. Everything the game teaches lives in src/content/<region>/.
// To add a region: create a folder like python-core, export a Region, and add it to src/content/index.ts.

/** Multiple choice. `code` is optional and shown above the options. */
/** Matrix level of a question. Skip Flasks of level N can skip questions of level <= N. Defaults to 'entry'. */
export type Level = 'entry' | 'specialist' | 'expert';
export const LEVEL_RANK: Record<Level, number> = { entry: 1, specialist: 2, expert: 3 };

export interface McqQuestion {
  id: string;
  type: 'mcq';
  level?: Level;
  q: string;
  code?: string;
  options: string[];
  /** index into options */
  answer: number;
  explain: string;
  /** two wrong reasons written for THIS question, shown with `explain` in the "why is it right?" prompt after a miss.
   *  They must sound right for this question (same topic, same terms) but be false. */
  why?: [string, string];
  /** 'hard' questions are used in boss phase 2 (predict output, spot the bug...) */
  tier?: 'normal' | 'hard';
}

/** Put the lines in the right order. `lines` is the correct order; the game shuffles them. */
export interface OrderQuestion {
  id: string;
  type: 'order';
  level?: Level;
  q: string;
  lines: string[];
  explain: string;
  /** see McqQuestion.why */
  why?: [string, string];
  tier?: 'normal' | 'hard';
}

/**
 * Write the answer yourself. 'py': your code runs in the browser (Pyodide), then `check` (asserts).
 * 'sql': runs in SQLite; your result (or `probe` after your statement) must match the solution's.
 * 'text': a short line of code or a command, compared ignoring case, spaces and quote style.
 */
export interface WriteQuestion {
  id: string;
  type: 'write';
  level?: Level;
  mode: 'py' | 'sql' | 'text' | 'js';
  q: string;
  starter?: string;
  check?: string;
  setup?: string;
  probe?: string;
  ordered?: boolean;
  accept?: string[];
  solution: string;
  /** other correct ways to write it, shown now and then after a correct answer */
  alts?: { label: string; code: string }[];
  explain: string;
  tier?: 'normal' | 'hard';
}

export type Question = McqQuestion | OrderQuestion | WriteQuestion;

/** A Forge challenge: write Python that passes the tests (run in-browser with Pyodide). */
export interface ForgeChallenge {
  id: string;
  /** 'js' challenges run in a Web Worker (the Angular path); the default is Python (Pyodide) */
  lang?: 'py' | 'js';
  title: string;
  prompt: string;
  starter: string;
  /** Python code with asserts, executed after the user's code. */
  tests: string;
  hint: string;
  solution: string;
}

export interface Quest {
  id: string;
  /** Enemy name shown on the map */
  enemy: string;
  /** What the quest covers, shown before the fight */
  topic: string;
  /** Matrix items covered */
  covers: string[];
  /** Map position in tiles */
  x: number;
  y: number;
  sprite: 'snake' | 'slime' | 'imp' | 'golem' | 'wizard';
  /** Hearthwood: the camp is a small forest creature drawn from a monster sheet (art/monsters.ts id) instead of `sprite` */
  critter?: string;
  questions: Question[];
  /** What to learn before fighting (shown before battle, used in the study prompt) */
  study?: string[];
  /** harder, write-it-yourself questions for players who rush in */
  write?: WriteQuestion[];
  /** answered against the clock (set by content/index.ts; the camp sits in a poison lake) */
  timed?: boolean;
  /** Extra, deeper questions for the survival arena */
  deep?: Question[];
}

export interface Boss {
  id: string;
  name: string;
  title: string;
  x: number;
  y: number;
  hp: number;
  /** Damage dealt to the player per wrong answer at 0 mastery */
  hit: number;
  /** Quest ids whose questions form phase 1 */
  pools: string[];
  /** Phase 2 questions (hard) */
  hard: Question[];
  /** boss art: serpent, hoarder, or a generated boss (see makeBoss in art/sprites.ts) */
  sprite: string;
  /** Field bosses are optional and smaller */
  field?: boolean;
  /** hidden bosses sit in a secret grove; the map generator places them */
  hidden?: boolean;
  intro: string;
}

export interface Forge {
  id: string;
  name: string;
  x: number;
  y: number;
  challenges: ForgeChallenge[];
}

export interface Region {
  id: string;
  name: string;
  subtitle: string;
  /** Mastery stat name for this region */
  stat: string;
  quests: Quest[];
  bosses: Boss[];
  forges: Forge[];
  /** biome / tile palette index (python-core mixes 0-3) */
  theme?: number;
  /** map generator style */
  style?: 'wild' | 'castle' | 'cavern';
  /** battle arena scene for camps and the boss */
  scene?: string;
  /** what the region teaches, used in the study prompt */
  subject?: string;
  /** entry text shown when you arrive */
  tagline?: string;
}
