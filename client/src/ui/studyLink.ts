// The "Study Quest" button: opens the study tracker (/tracker) for everyone, from anywhere in the game.
// Lives in a small bar in the bottom-left corner (the owner's Admin button sits next to it), and is also offered
// on the sign-in screen, the game picker and the menu. Before leaving, the game is saved (local and cloud).
import { flushSave, type SaveState } from '../game/state';
import { isOpen } from './overlay';

export const TRACKER_URL = '/tracker/';
let getState: (() => SaveState) | null = null;
let leaving = false;

const STYLE = `
#cornerbar { position:fixed; left:14px; bottom:max(14px, env(safe-area-inset-bottom)); z-index:5; display:flex; gap:8px; align-items:center; }
#cornerbar.hide { display:none; }
#cornerbar .btn { padding:6px 12px; font-size:13px; background:rgba(20,16,26,.85); }
#studybtn { border-color:#f2c14e; color:#f2c14e; }
`;

/** the game save to write before leaving (set once the save is loaded) */
export function trackerSaveFrom(fn: () => SaveState) { getState = fn; }

/** save the game, then go to the tracker in this tab */
export async function openTracker(btn?: HTMLElement | null) {
  if (leaving) return;
  leaving = true;
  if (btn) btn.textContent = 'Saving…';
  try { if (getState) await flushSave(getState()); } catch { /* the local copy is already written */ }
  location.href = TRACKER_URL;
}

/** the shared bottom-left bar (created once) */
export function cornerBar(): HTMLDivElement {
  let bar = document.getElementById('cornerbar') as HTMLDivElement | null;
  if (bar) return bar;
  const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
  bar = document.createElement('div');
  bar.id = 'cornerbar';
  document.body.appendChild(bar);
  return bar;
}

/** the corner button, for every player; out of the way while a fight, dialog or mini-game is open */
export function mountStudyButton() {
  if (document.getElementById('studybtn')) return;
  const b = document.createElement('button');
  b.id = 'studybtn'; b.className = 'btn'; b.textContent = '📜 Study Quest'; b.title = 'Open the Study Quest tracker (your game is saved first)';
  b.onclick = () => void openTracker(b);
  cornerBar().prepend(b);
  window.setInterval(() => cornerBar().classList.toggle('hide', isOpen()), 400);
}

/** the same link as a plain button inside a panel (game picker, sign-in screen, menu) */
export const studyButtonHtml = (label = '📜 Study Quest tracker') =>
  `<button class="btn study-link" data-study style="border-color:#f2c14e;color:#f2c14e">${label}</button>`;

/** wire every [data-study] button inside `root` */
export function wireStudyButtons(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-study]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); void openTracker(b); }));
}
