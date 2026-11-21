import Phaser from 'phaser';
import { loadCharacters } from './game/look';
import { World } from './world/World';
import { initOverlay } from './ui/overlay';
import { loadState, saveState } from './game/state';
import { admin } from './game/admin';

async function boot() {
  initOverlay();
  const [{ state, cloud }] = await Promise.all([loadState(), loadCharacters()]);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0b0a0f',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [],
  });
  game.registry.set('state', state);
  game.registry.set('cloud', cloud);
  admin.on = await isAdmin();
  game.registry.set('admin', admin.on);
  game.scene.add('world', World, true);
  // save position periodically and when leaving
  setInterval(() => saveState(state), 15000);
  window.addEventListener('beforeunload', () => saveState(state, true));
  (window as any).__pb = { game, state, minis: (await import('./minigames')).MINIGAMES };
}

/** Observer mode and the testing one-shot are for the artifact's owner (or local dev), so players can't peek ahead. */
async function isAdmin(): Promise<boolean> {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return true;
  const w = window as any;
  if (!w.claude?.use) return false;
  try {
    const user = await Promise.race([w.claude.use('user'), new Promise(r => setTimeout(() => r(null), 4000))]) as any;
    return !!(user && (await user.isOwner?.()));
  } catch { return false; }
}

boot();
