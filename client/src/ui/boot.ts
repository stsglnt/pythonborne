// The boot screen (#boot in index.html): a bonfire shown from the first paint until the world is drawn.
// The free API server sleeps when idle and can take up to a minute to wake, so slow steps explain why.

const el = () => document.getElementById('boot');
let noteTimer = 0;
let longTimer = 0;

function setNote(text: string) {
  const n = el()?.querySelector('.bt-note');
  if (n) n.textContent = text;
}

/** Show the boot screen with a message. `slow` adds the sleeping-server note if the step drags on. */
export function bootStatus(msg: string, slow = false) {
  const b = el();
  if (!b) return;
  b.classList.remove('hidden', 'gone');
  const m = b.querySelector('.bt-msg');
  // Hearthwood saves boot into a cosy screen (index.html); keep its words gentle too
  if (m) m.textContent = document.title === 'Hearthwood' ? msg.replace('Kindling the bonfire', 'Putting the kettle on') : msg;
  window.clearTimeout(noteTimer);
  window.clearTimeout(longTimer);
  setNote('');
  if (slow) {
    noteTimer = window.setTimeout(() => setNote('The server naps when no one is playing. Waking it can take up to a minute.'), 4000);
    longTimer = window.setTimeout(() => setNote('Still waking the server. Almost there; your save is safe.'), 30000);
  }
}

/** Hide it at once (e.g. to show the sign-in dialog); bootStatus brings it back. */
export function bootPause() {
  window.clearTimeout(noteTimer);
  window.clearTimeout(longTimer);
  el()?.classList.add('hidden');
}

/** Fade it out and remove it for good. */
export function bootDone() {
  window.clearTimeout(noteTimer);
  window.clearTimeout(longTimer);
  const b = el();
  if (!b) return;
  b.classList.add('gone');
  window.setTimeout(() => b.remove(), 600);
}
