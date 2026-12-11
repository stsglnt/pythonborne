// Parts of the game most players don't need in the first minute. Each one is a separate file, loaded the first
// time it is used. Once the world is running, preloadOnIdle() fetches them one by one in the background while
// the browser is idle, so by the time you walk into the Duel Pit or down the lift it is already there.
// (A module is only ever downloaded once: calling a loader again returns the same module.)
import { loadAllPaths } from './content';

export const lazy = {
  /** every path's questions (the one you play is loaded at start; see loadPath() in content/index.ts) */
  content: () => loadAllPaths(),
  city: () => import('./city/platformer'),
  trials: () => import('./secrets/trials'),
  duel: () => import('./ui/duel'),
  coliseum: () => import('./ui/coliseum'),
  cinematic: () => import('./ui/cinematic'),
  burrow: () => import('./ui/burrow'),
  /** the Blueprint Path's decision duels and design board */
  designfight: () => import('./ui/designfight'),
  /** the code editor (CodeMirror) used by forges, write-it-yourself questions and co-op code quests */
  editor: () => import('./ui/editor'),
};

let started = false;
/** fetch every lazy part in the background, one at a time, only while the browser has nothing better to do */
export function preloadOnIdle(): void {
  if (started) return;
  started = true;
  const queue = Object.values(lazy);
  const idle: (cb: () => void) => void = 'requestIdleCallback' in window
    ? cb => (window as any).requestIdleCallback(cb, { timeout: 4000 })
    : cb => window.setTimeout(cb, 300); // Safari has no requestIdleCallback
  const next = () => {
    const load = queue.shift();
    if (!load) return;
    idle(() => { load().catch(() => { /* offline or a newer deploy: it loads (or reloads the page) when used */ }).finally(next); });
  };
  // give the world a few seconds to settle first
  window.setTimeout(next, 3000);
}
