import type { Mounts } from '../game/mounts';
// Touch controls for phones and tablets: a floating joystick on the left half of the screen,
// action buttons on the right. Buttons fire the same keys the keyboard does, so every
// screen (world, dialogs, battle) keeps working unchanged.

export const isTouch = typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);

/** analog stick, -1..1 on each axis */
export const stick = { x: 0, y: 0 };

const press = (key: string) => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
};

let root: HTMLDivElement | null = null;

export function mountTouch(opts: { onPinch: (factor: number) => void }) {
  if (!isTouch) return;
  document.body.classList.add('touch');
  if (root) return;
  root = document.createElement('div');
  root.id = 'touch';
  root.innerHTML = `
    <div class="tzone"></div>
    <div class="tstick"><div class="tknob"></div></div>
    <div class="tbtns">
      <button class="tb big" data-k=" " aria-label="Sword">⚔</button>
      <button class="tb act" data-k="e" aria-label="Interact">E</button>
      <button class="tb sm" data-k="h" data-gear="steed" aria-label="Ride">🐎</button>
      <button class="tb sm" data-k="f" data-gear="dragon" aria-label="Fly">🐉</button>
      <button class="tb sm" data-k="c" aria-label="Character">👤</button>
      <button class="tb sm" data-k="Escape" aria-label="Menu">☰</button>
    </div>`;
  document.body.appendChild(root);

  // buttons
  root.querySelectorAll<HTMLButtonElement>('.tb').forEach(b => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); press(b.dataset.k!); });
    const off = () => b.classList.remove('on');
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });

  // floating joystick
  const zone = root.querySelector<HTMLDivElement>('.tzone')!;
  const base = root.querySelector<HTMLDivElement>('.tstick')!;
  const knob = root.querySelector<HTMLDivElement>('.tknob')!;
  const R = 46;
  let id: number | null = null, ox = 0, oy = 0;
  const reset = () => { id = null; stick.x = stick.y = 0; base.classList.remove('on'); knob.style.transform = 'translate(-50%,-50%)'; };
  zone.addEventListener('pointerdown', e => {
    if (id !== null) return;
    e.preventDefault();
    id = e.pointerId; ox = e.clientX; oy = e.clientY;
    try { zone.setPointerCapture(e.pointerId); } catch { /* synthetic or already released */ }
    base.style.left = ox + 'px'; base.style.top = oy + 'px';
    base.classList.add('on');
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const m = Math.min(1, d / R);
    stick.x = m < 0.25 ? 0 : dx / R; stick.y = m < 0.25 ? 0 : dy / R;
  });
  zone.addEventListener('pointerup', e => { if (e.pointerId === id) reset(); });
  zone.addEventListener('pointercancel', e => { if (e.pointerId === id) reset(); });

  // two-finger pinch anywhere outside the stick and buttons zooms the map
  const pts = new Map<number, { x: number; y: number }>();
  let lastD = 0;
  const canvasEl = () => document.querySelector('#game canvas') as HTMLCanvasElement | null;
  window.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || e.target !== canvasEl()) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; lastD = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  window.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastD && Math.abs(d - lastD) > 6) { opts.onPinch(d / lastD); lastD = d; }
    }
  });
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); lastD = 0; };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  // releasing focus (app switch) must not leave the hero walking
  window.addEventListener('blur', reset);
}

/** hide the controls while a dialog or battle is open; show mount buttons only once earned */
export function syncTouch(visible: boolean, gear: Record<string, boolean>, mounts: Mounts) {
  if (!root) return;
  root.classList.toggle('hidden', !visible);
  if (!visible && stick.x + stick.y !== 0) { stick.x = stick.y = 0; }
  root.querySelectorAll<HTMLButtonElement>('[data-gear]').forEach(b => {
    b.style.display = gear[b.dataset.gear!] ? '' : 'none';
    // a horse, a car, a hover-bike, a goose: the button shows what this path rides and flies
    const m = b.dataset.gear === 'steed' ? mounts.ride : mounts.fly;
    if (b.textContent !== m.icon) { b.textContent = m.icon; b.setAttribute('aria-label', m.go[0].toUpperCase() + m.go.slice(1)); }
  });
}
