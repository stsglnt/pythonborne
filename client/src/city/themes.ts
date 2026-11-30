// The looks and lines of the two hidden cities. Kept apart from the platformer itself so the world can
// read them without loading the city game (that file is loaded only when you go down; see src/lazy.ts).
import { LEVEL, OLD_WARD_LEVEL } from './level';

/** what makes one hidden city look and read differently from another; the mechanics stay the same */
export interface CityTheme {
  title: string;
  subtitle: string;
  level: string[];
  /** warden ids for the W and V marks, and their names */
  wardens: { W: string; V: string; names: Record<string, string> };
  sky: [string, string, string];
  star: string;
  roof: { top: string; body: string; edge: string; stud: string; window: string };
  ledge: { top: string; edge: string; leg: string };
  lantern: string;
  flame: [string, string, string];
  enemies: { s: string; b: string };
  mote: string;
  backdrop: 'eternal' | 'oldward';
  /** the trap over the chest, the lamp posts and the chest's glint */
  trap: { kind: 'hammer' | 'bell'; chain: string; body: string; top: string; band: string; glow: string; crack: string };
  post: string; unlit: string; glint: string;
  lines: { fall: string; hammer: string; scatter: string; burn: string; drag: string; leave: string; chest: string };
}
export const ETERNAL_CITY: CityTheme = {
  title: 'The Eternal City of Legacy', subtitle: 'Code that was never ported still lives down here, under a sky that is not a sky.',
  level: LEVEL,
  wardens: { W: 'warden-print', V: 'warden-div', names: { 'warden-print': 'Warden of the Old Print', 'warden-div': 'Warden of Floored Division' } },
  sky: ['#040714', '#0a1430', '#14204a'], star: '#cfe0ff',
  roof: { top: '#3a4466', body: '#1a2038', edge: '#5a6a98', stud: '#2a3252', window: '150,190,255' },
  ledge: { top: '#4a5684', edge: '#7a8ac0', leg: '#2a3252' },
  lantern: '#9ad8ff', flame: ['#2a6ad0', '#6ab0f0', '#d8f0ff'], enemies: { s: 'SkullBlue', b: 'BlueBat' }, mote: '#bfe4ff', backdrop: 'eternal',
  trap: { kind: 'hammer', chain: '#5a5a70', body: '#2a2a38', top: '#4a4a62', band: '#6a6a88', glow: '154,216,255', crack: '220,235,255' }, post: '#2a3252', unlit: '#3a4a6a', glint: '#9ad8ff',
  lines: { fall: 'You fell into the dark between the roofs.', hammer: 'The hammer of backward compatibility sends you flying.',
    scatter: 'The spirit scatters.', burn: 'The spirit flame burns you.', drag: 'A spirit drags you back.', leave: 'Press Leave again to ride the lift back up. Next time you start from the beginning.', chest: 'Open the old chest' },
};
/** the Old Ward under the Lamplit Ward: its own burned roofs under a blood moon */
export const OLD_WARD: CityTheme = {
  title: 'The Old Ward', subtitle: 'An AngularJS quarter that burned and was never rebuilt. Something still feeds on its scopes.',
  level: OLD_WARD_LEVEL,
  wardens: { W: 'warden-digest', V: 'warden-bind', names: { 'warden-digest': 'Warden of the Endless Digest', 'warden-bind': 'Warden of the Two-Way Bind' } },
  sky: ['#1a0608', '#4a1210', '#8a2a14'], star: '#ffb070',
  roof: { top: '#4a3230', body: '#22161a', edge: '#7a5048', stud: '#341e20', window: '255,150,60' },
  ledge: { top: '#5a3a30', edge: '#a0684a', leg: '#341e20' },
  lantern: '#ffb050', flame: ['#a02a10', '#ff7a20', '#ffe080'], enemies: { s: 'Skull', b: 'YellowsBat' }, mote: '#ffa050', backdrop: 'oldward',
  trap: { kind: 'bell', chain: '#4a3028', body: '#5a3a1e', top: '#a87a3a', band: '#d8a858', glow: '255,140,60', crack: '255,210,170' }, post: '#2a1a16', unlit: '#4a2a22', glint: '#ffb050',
  lines: { fall: 'You fell into the embers between the roofs.', hammer: 'The bell of the burned church knocks you clean off the roof.',
    scatter: 'The ash scatters.', burn: 'The fire takes you.', drag: 'A cinder-thing drags you back.', leave: 'Press Leave again to climb back up the grate. Next time you start from the beginning.', chest: 'Open the scorched chest' },
};

