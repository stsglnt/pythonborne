import { mountAdminButton, openAdmin } from './ui/admin';
import Phaser from 'phaser';
import { loadCharacters } from './game/look';
import { World } from './world/World';
import { initOverlay } from './ui/overlay';
import { loadState, saveState } from './game/state';
import { setActivePath, loadPath } from './content';
import { admin } from './game/admin';
import { apiMode, currentSession, signInWithGoogle, initPlatform, startGuestPings } from './platform';
import { dialog } from './ui/overlay';
import { bootStatus, bootPause, bootDone } from './ui/boot';
import { mountStudyButton, openTracker, trackerSaveFrom } from './ui/studyLink';
import { MINIGAMES } from './minigames';
import { preloadOnIdle } from './lazy';

/** saves the game right before a reload (set once the save is loaded) */
let saveNow = () => {};

async function boot() {
  initOverlay();
  mountStudyButton(); // the Study Quest tracker, for everyone, from the very first screen
  let session = null;
  if (apiMode) {
    bootStatus('Checking your sign-in');
    session = await currentSession();
    if (!session) {
      bootPause();
      const go = await dialog(`<div class="title" style="text-align:center">Pythonborne</div>
        <p style="line-height:1.6;text-align:center">Sign in to keep your progress on any device and to appear on the leaderboard if you want to.</p>`,
        [{ label: 'Sign in with Google', value: 'google', primary: true, key: 'Enter' }, { label: 'Play without signing in (this browser only)', value: 'local' }, { label: '📜 Study Quest tracker', value: 'study' }]);
      if (go === 'study') { await openTracker(); return; }
      if (go === 'google') { bootStatus('Off to Google sign-in'); await signInWithGoogle(); return; }
    }
  }
  // with a session these steps call the API server, which may be asleep
  bootStatus(session ? 'Waking the server' : 'Kindling the bonfire', !!session);
  const p = await initPlatform(session);
  if (session) bootStatus('Fetching your save', true);
  const [{ state, cloud }] = await Promise.all([loadState(), loadCharacters()]);
  bootStatus(session ? 'Fetching your save' : 'Kindling the bonfire', !!session);
  await loadPath(state.path ?? 'python');
  setActivePath(state.path ?? 'python');
  trackerSaveFrom(() => state);
  saveNow = () => saveState(state, true);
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
  admin.on = p.isAdmin;
  game.registry.set('admin', admin.on);
  game.scene.add('world', World, true);
  mountAdminButton();
  startGuestPings();
  if (import.meta.env.DEV) (window as any).__admin = { mountAdminButton, openAdmin };
  game.events.once(Phaser.Core.Events.POST_RENDER, () => { bootDone(); preloadOnIdle(); });
  // save position periodically and when leaving
  setInterval(() => saveState(state), 15000);
  window.addEventListener('beforeunload', () => saveState(state, true));
  (window as any).__pb = { game, state, minis: MINIGAMES };
}

// A deploy replaced the game's files while this page was open: a part loaded on demand (src/lazy.ts) is no
// longer on the server. Save and reload quietly to pick up the new version (at most once a minute, so a
// real network problem never turns into a reload loop).
window.addEventListener('vite:preloadError', e => {
  const last = Number(sessionStorage.getItem('pb-stale-reload') ?? 0);
  if (Date.now() - last < 60_000) return; // let the error surface instead
  e.preventDefault();
  sessionStorage.setItem('pb-stale-reload', String(Date.now()));
  try { saveNow(); } catch { /* reload anyway */ }
  location.reload();
});

// installable app (PWA): the service worker lives in public/sw.js; only on the real site or `vite preview`
if (import.meta.env.PROD && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* not allowed here (e.g. an embedded copy) */ }); });
}

boot().catch(err => {
  console.error(err);
  bootStatus('The bonfire would not light. Please reload the page');
});
