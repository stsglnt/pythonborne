// What you ride (H) and fly (F) on each path, and every word the game uses for it: the key bar, the toasts,
// the phone buttons, the help screen and the leaderboard badges. The gear itself is in gear.ts
// (ids `steed` and `dragon` on every path).
import type { PathId } from '../content/manifest';

export interface MountText {
  /** phone button and leaderboard badge */
  icon: string;
  /** what H / F does on foot, and while you use it (key bar, "H: drive") */
  go: string;
  stop: string;
  /** shown when you set off; `{name}` is the mount's name */
  start: string;
  /** shown when you press the key before earning it: a riddle that the key will do something once a foe falls.
   *  Never say what it is, what is missing or how to get it */
  none: string;
}
export interface Mounts {
  ride: MountText;
  fly: MountText & { /** leaderboard badge */ feat: string };
  /** leaderboard badge for crossing the hidden city (or the path's own last hidden place) */
  city: { icon: string; feat: string };
}

export const MOUNTS: Record<PathId, Mounts> = {
  python: {
    ride: { icon: '🐎', go: 'ride', stop: 'dismount', start: '{name} answers your call.', none: 'You whistle. Far away something lifts its head, then waits. It will only come to whoever breaks a great enemy.' },
    fly: { icon: '🐉', go: 'fly', stop: 'land', start: '{name} takes to the sky.', none: 'The treetops stir, though there is no wind. Something up there bows only to whoever beats what hides in the woods.', feat: 'Felled the hidden wyrm (and won a dragon)' },
    city: { icon: '🦌', feat: 'Crossed the Eternal City to its root door' },
  },
  angular: {
    ride: { icon: '🐎', go: 'ride', stop: 'dismount', start: '{name} answers your call.', none: 'Your call runs down the wet cobbles and something stamps in reply. It will not stir while the first great enemy still stands.' },
    fly: { icon: '🦇', go: 'fly', stop: 'land', start: '{name} takes to the sky.', none: 'A chain rattles somewhere below the streets, then goes quiet. Whatever holds the other end must fall first.', feat: 'Felled the Main-Thread Leech (and won Lampwing)' },
    city: { icon: '🔥', feat: 'Crossed the Old Ward to its root door' },
  },
  llm: {
    ride: { icon: '🏍️', go: 'ride', stop: 'get off', start: 'The {name} hums to life.', none: 'A light blinks twice in the dark, then goes out. It is waiting for someone who has brought down a great enemy.' },
    fly: { icon: '🛸', go: 'fly', stop: 'land', start: 'The {name} lifts off into the rain.', none: 'Something hums above the rain and moves on. They say it answers to whoever beats what no map shows.', feat: 'Felled the Jagged One (and won the Glidecar)' },
    city: { icon: '🎐', feat: 'Found Elegy, the Synth Who Dreamed' },
  },
  forest: {
    ride: { icon: '🐴', go: 'ride', stop: 'hop off', start: '{name} trots up to you.', none: 'You whistle. In the long grass, two ears turn your way. Perhaps the grumpiest soul in the Hollow knows whose they are.' },
    fly: { icon: '🪿', go: 'fly', stop: 'land', start: '{name}, honks and takes to the sky.', none: 'A wide shadow slides over the grass and is gone. The tallest sunflower looks as if it knows more.', feat: 'Found the Open Door (and met Goosey)' },
    city: { icon: '☁️', feat: 'Found the Long View' },
  },
  sd: {
    ride: { icon: '🚗', go: 'drive', stop: 'get out', start: 'The {name} coughs into life.', none: 'Under a dust sheet, something ticks once and stops. A great enemy is sitting on the missing parts.' },
    fly: { icon: '🎈', go: 'fly', stop: 'land', start: '{name} casts off.', none: 'A rope creaks high above the chimneys. Whatever is moored up there is not ready for you yet.', feat: 'Won the Airship' },
    city: { icon: '🏛️', feat: 'Crossed the hidden city' },
  },
};

export const mountLine = (text: string, name: string) => text.replace('{name}', name);
