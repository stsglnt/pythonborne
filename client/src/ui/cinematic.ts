// The opening: a short story in five painted scenes, told before the first step.
// Each scene fades in, its words appear line by line, and it moves on by itself (a tap or Enter
// moves to the next scene sooner). It ends on the title, then hands over to the game.
import { layer, closeLayer } from './overlay';
import { HF } from '../art/hero';
import { regions } from '../content';

const VW = 480, VH = 270;

interface Scene { lines: string[]; dur: number; draw: (g: CanvasRenderingContext2D, t: number, k: number) => void }

export function playOpening(hero: HTMLCanvasElement): Promise<void> {
  return new Promise(resolve => {
    const el = layer(`<div class="cine-root">
      <canvas class="cine-canvas"></canvas>
      <div class="cine-text"></div>
      <div class="cine-hint meta">tap or press Enter for the next scene</div>
    </div>`, 'cine-layer');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const textEl = el.querySelector('.cine-text') as HTMLElement;

    const stars = Array.from({ length: 140 }, () => ({ x: Math.random() * VW, y: Math.random() * VH * 0.7, p: Math.random() * 6, s: Math.random() < 0.12 ? 2 : 1 }));
    const motes = Array.from({ length: 60 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, v: 6 + Math.random() * 14, p: Math.random() * 6 }));
    const sky = (top: string, bottom: string) => { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); };
    const starfield = (t: number, a = 1) => { for (const s of stars) { g.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.2 + s.p))); g.fillStyle = '#dfe8ff'; g.fillRect(s.x, s.y, s.s, s.s); } g.globalAlpha = 1; };
    const towers = (x0: number, n: number, col: string, lit: string | null, t: number, seed: number) => {
      for (let i = 0; i < n; i++) {
        const w = 10 + ((i * 37 + seed) % 14), h = 40 + ((i * 53 + seed) % 90), x = x0 + i * 22;
        g.fillStyle = col; g.fillRect(x, VH - 40 - h, w, h + 40);
        g.beginPath(); g.moveTo(x - 1, VH - 40 - h); g.lineTo(x + w / 2, VH - 58 - h); g.lineTo(x + w + 1, VH - 40 - h); g.fill();
        if (lit) for (let y = VH - 34 - h; y < VH - 46; y += 9) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i + y); g.fillStyle = lit; g.fillRect(x + 3, y, 2, 3); g.fillRect(x + w - 5, y + 4, 2, 3); }
        g.globalAlpha = 1;
      }
    };

    const scenes: Scene[] = [
      { dur: 9, lines: ['Once, the realm of the Web was two kingdoms.', 'Frontend raised its bright towers of markup and motion.', 'Behind them, unseen, the Backend kept the deep machinery turning.'],
        draw: (gg, t) => {
          sky('#05060f', '#1a1430'); starfield(t);
          towers(10, 10, '#1c2a4a', '#ffd27a', t, 3);          // the bright kingdom
          towers(250, 10, '#0c0f1a', '#3a5a7a', t * 0.3, 11);   // the hidden one
          gg.fillStyle = '#090a12'; gg.fillRect(0, VH - 40, VW, 40);
          gg.fillStyle = 'rgba(255,210,122,.08)'; gg.fillRect(0, VH - 160, 240, 120);
        } },
      { dur: 9, lines: ['Then the Thinking Engines awoke.', 'They wrote, they reasoned, they built in a night', 'what the old guilds had built in a year.'],
        draw: (gg, t, k) => {
          sky('#04040a', '#120a1e'); starfield(t, 1 - k * 0.6);
          const cx = VW / 2, cy = VH * 0.52 - k * 20, r = 30 + k * 18;
          // rays sweeping out from the rising engine
          for (let i = 0; i < 18; i++) {
            const a = i / 18 * Math.PI * 2 + t * 0.25;
            gg.globalAlpha = 0.07 + 0.05 * Math.sin(t * 3 + i); gg.fillStyle = '#9ad8ff';
            gg.beginPath(); gg.moveTo(cx, cy); gg.lineTo(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400); gg.lineTo(cx + Math.cos(a + 0.08) * 400, cy + Math.sin(a + 0.08) * 400); gg.fill();
          }
          gg.globalAlpha = 1;
          const gr = gg.createRadialGradient(cx, cy, 2, cx, cy, r * 2.4); gr.addColorStop(0, 'rgba(220,245,255,1)'); gr.addColorStop(0.25, 'rgba(120,200,255,.8)'); gr.addColorStop(1, 'rgba(60,120,255,0)');
          gg.fillStyle = gr; gg.beginPath(); gg.arc(cx, cy, r * 2.4, 0, 7); gg.fill();
          // the eye
          gg.fillStyle = '#0a1830'; gg.beginPath(); gg.ellipse(cx, cy, r * 0.55, r * 0.22 + Math.abs(Math.sin(t * 0.8)) * r * 0.1, 0, 0, 7); gg.fill();
          gg.fillStyle = '#e8f8ff'; gg.beginPath(); gg.arc(cx + Math.sin(t) * 4, cy, r * 0.12, 0, 7); gg.fill();
          // the old towers crumble
          gg.fillStyle = '#0a0a12'; for (let i = 0; i < 14; i++) { const h = 30 + ((i * 41) % 60) - k * (10 + (i % 4) * 8); gg.fillRect(i * 36, VH - h, 20, h); }
        } },
      { dur: 10, lines: ['And the call went out to the Frontend artisans:', 'tend the servers, speak with the databases,', 'descend into the deep halls of Python.', 'Duties far beyond anything they had trained for.'],
        draw: (gg, t) => {
          sky('#070812', '#2a1828'); starfield(t, 0.6);
          // far lands: dark peaks and towers lit with strange fires
          gg.fillStyle = '#151226';
          gg.beginPath(); gg.moveTo(0, VH - 70); for (let x = 0; x <= VW; x += 30) gg.lineTo(x, VH - 90 - Math.abs(Math.sin(x * 0.03)) * 50); gg.lineTo(VW, VH); gg.lineTo(0, VH); gg.fill();
          for (const [x, c] of [[120, '#ff7a40'], [260, '#7ae070'], [380, '#9a70e0']] as [number, string][]) { gg.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2 + x); gg.fillStyle = c; gg.beginPath(); gg.arc(x, VH - 120, 6, 0, 7); gg.fill(); gg.globalAlpha = 1; }
          // a cliff in front, and you on it
          gg.fillStyle = '#0a0810'; gg.beginPath(); gg.moveTo(0, VH); gg.lineTo(0, VH - 60); gg.lineTo(150, VH - 66); gg.lineTo(190, VH - 40); gg.lineTo(210, VH); gg.fill();
          gg.drawImage(hero, 2 * HF, 0, HF, HF, 122, VH - 66 - 24, 24, 24); // seen from behind, looking out
          // the cape stirs
          gg.fillStyle = '#a02828'; gg.fillRect(126 + Math.sin(t * 3) * 1.5, VH - 74, 2, 6);
        } },
      { dur: 11, lines: ['None are born Full-Stack. They are made, land by land.', 'Nine lands lie ahead, and each is guarded', 'by those who would test what you truly know.'],
        draw: (gg, t, k) => {
          sky('#06060e', '#141a30'); starfield(t, 0.8);
          // the path of the nine lands
          const pts = regions.map((_, i) => ({ x: 34 + i * 50, y: VH * 0.55 + (i % 2 ? -22 : 22) }));
          gg.strokeStyle = 'rgba(232,193,112,.35)'; gg.lineWidth = 2; gg.setLineDash([4, 5]);
          gg.beginPath(); pts.forEach((p, i) => i ? gg.lineTo(p.x, p.y) : gg.moveTo(p.x, p.y)); gg.stroke(); gg.setLineDash([]);
          const shown = Math.floor(k * (pts.length + 2));
          pts.forEach((p, i) => {
            if (i > shown) return;
            const pulse = 0.6 + 0.4 * Math.sin(t * 3 + i);
            gg.globalAlpha = 0.25 * pulse; gg.fillStyle = '#e8c170'; gg.beginPath(); gg.arc(p.x, p.y, 12, 0, 7); gg.fill();
            gg.globalAlpha = 1; gg.fillStyle = i === 0 ? '#ffe08a' : '#c8a060'; gg.beginPath(); gg.arc(p.x, p.y, 4, 0, 7); gg.fill();
            gg.fillStyle = 'rgba(240,230,208,.85)'; gg.font = '600 7px Inter, sans-serif'; gg.textAlign = 'center';
            const name = regions[i].name.replace(/^The /, '');
            gg.fillText(name.length > 22 ? name.slice(0, 21) + '…' : name, p.x, p.y + (i % 2 ? -12 : 18));
          });
          // the throne at the end
          gg.globalAlpha = Math.max(0, k * 1.4 - 0.4); gg.fillStyle = '#e8c170'; gg.font = '700 10px Cinzel, Georgia, serif'; gg.textAlign = 'center';
          gg.fillText('FULL-STACK', VW - 60, VH * 0.2); gg.globalAlpha = 1;
        } },
      { dur: 9, lines: ['You wake beside a dying fire,', 'still wearing your Frontend Cape.', 'The path begins here.'],
        draw: (gg, t) => {
          sky('#05070e', '#101a14'); starfield(t, 0.7);
          gg.fillStyle = '#0c140e'; gg.fillRect(0, VH - 70, VW, 70);
          for (let i = 0; i < 12; i++) { gg.fillStyle = '#0a120c'; gg.beginPath(); gg.arc(i * 44 + 10, VH - 70, 22 + (i % 3) * 6, Math.PI, 0); gg.fill(); }
          // the fire
          const fx = VW / 2 + 30, fy = VH - 52;
          const gr = gg.createRadialGradient(fx, fy, 2, fx, fy, 70); gr.addColorStop(0, 'rgba(255,170,80,.45)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
          gg.fillStyle = gr; gg.beginPath(); gg.arc(fx, fy, 70, 0, 7); gg.fill();
          for (let i = 0; i < 6; i++) { const h = 6 + Math.sin(t * 9 + i) * 3 + (i % 3) * 3; gg.fillStyle = i % 2 ? '#ff8a30' : '#ffd060'; gg.fillRect(fx - 7 + i * 2.4, fy - h, 2, h); }
          gg.fillStyle = '#3a2414'; gg.fillRect(fx - 9, fy, 18, 3);
          // you, rising
          const rise = Math.min(1, t / 4);
          gg.drawImage(hero, 0, 0, HF, HF, fx - 60, fy - 22 + (1 - rise) * 10, 24, 24);
          for (const m of motes) { const y = (m.y - t * m.v) % VH; const yy = y < 0 ? y + VH : y; gg.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + m.p); gg.fillStyle = '#ffb060'; gg.fillRect((m.x * 0.3) + fx - 70, yy * 0.5 + VH * 0.3, 1, 1); }
          gg.globalAlpha = 1;
        } },
    ];

    let si = 0, t0 = performance.now(), raf = 0, done = false, titleT = -1;
    let shownLines = 0;
    const showText = () => {
      const sc = scenes[si];
      textEl.innerHTML = sc.lines.map((l, i) => `<div class="cine-line ${i < shownLines ? 'on' : ''}">${l}</div>`).join('');
    };
    const next = () => {
      if (titleT >= 0) return finish();
      si++; t0 = performance.now(); shownLines = 0;
      if (si >= scenes.length) { titleT = 0; t0 = performance.now(); textEl.innerHTML = ''; return; }
      showText();
    };
    function frame(now: number) {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(r.width * dpr)) { canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); }
            g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
      // the picture sits above a dark band that holds the words
      const band = Math.min(canvas.height * 0.26, 150 * dpr);
      const sc2 = Math.max(canvas.width / VW, (canvas.height - band) / VH);
      g.setTransform(sc2, 0, 0, sc2, (canvas.width - VW * sc2) / 2, Math.min(0, (canvas.height - band) - VH * sc2));
      g.imageSmoothingEnabled = false;
      const t = (now - t0) / 1000;
      if (titleT >= 0) {
        // the title card
        sky('#040408', '#0e0a14'); starfield(t, 0.8);
        const a = Math.min(1, t / 1.6);
        g.globalAlpha = a; g.fillStyle = '#e8c170'; g.font = '700 46px Cinzel, Georgia, serif'; g.textAlign = 'center';
        g.fillText('PYTHONBORNE', VW / 2, VH * 0.45);
        g.globalAlpha = Math.max(0, Math.min(1, (t - 1.2) / 1.2)); g.fillStyle = '#cfd8f0'; g.font = 'italic 12px Georgia, serif';
        g.fillText('Every great enemy is a lesson. Every death, a step.', VW / 2, VH * 0.45 + 28);
        g.globalAlpha = Math.max(0, Math.min(1, (t - 2.4) / 1)); g.fillStyle = '#9a8a70'; g.font = '600 10px Inter, sans-serif';
        g.fillText('press Enter or tap to rise', VW / 2, VH * 0.8);
        g.globalAlpha = 1;
      } else {
        const s = scenes[si], k = Math.min(1, t / s.dur);
        s.draw(g, t, k);
        // fade in and out of each scene
        const fade = Math.max(0, 1 - t / 1.2) + Math.max(0, (t - (s.dur - 1)) / 1);
        if (fade > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`; g.fillRect(0, 0, VW, VH); }
        // the words appear one line at a time
        const want = Math.min(s.lines.length, Math.floor((t - 0.8) / 1.6) + 1);
        if (want > shownLines) { shownLines = want; showText(); }
        if (t >= s.dur) next();
      }
      if (!done) raf = requestAnimationFrame(frame);
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); next(); } };
    window.addEventListener('keydown', onKey, true);
    el.addEventListener('pointerdown', () => next());
    function finish() {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      el.classList.add('cine-out');
      window.setTimeout(() => { closeLayer(el); resolve(); }, 600);
    }
    showText();
    raf = requestAnimationFrame(frame);
  });
}

// ---------- the ending: the last great enemy falls ----------
export interface FinaleStats { days: number; deaths: number; answered: number; lands: number; path?: 'python' | 'angular' | 'llm' | 'forest' | 'sd' }

/** Congratulations: the storm breaks, the hero is given the full-stack attire and the golden blade, and is sent off to build. */
export function playFinale(hero: HTMLCanvasElement, st: FinaleStats): Promise<void> {
  const ng = st.path === 'angular', ai = st.path === 'llm', fw = st.path === 'forest';
  return new Promise(resolve => {
    const el = layer(`<div class="cine-root">
      <canvas class="cine-canvas"></canvas>
      <div class="cine-text"></div>
      <div class="cine-hint meta">tap or press Enter for the next scene</div>
    </div>`, 'cine-layer');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const textEl = el.querySelector('.cine-text') as HTMLElement;
    const sky = (top: string, bottom: string) => { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); };
    const confetti = Array.from({ length: 120 }, () => ({ x: Math.random() * VW, y: -Math.random() * VH, v: 14 + Math.random() * 26, w: Math.random() * 6, c: ['#c0392b', '#d8b040', '#3a6ea8', '#f8e070', '#ffffff'][Math.floor(Math.random() * 5)] }));
    const motes = Array.from({ length: 80 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, v: 8 + Math.random() * 18, p: Math.random() * 6 }));
    const hill = (col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, VH); g.quadraticCurveTo(VW / 2, VH * 0.55, VW, VH); g.fill(); };
    /** the golden blade, held point-up at (x, y), scale s */
    const blade = (x: number, y: number, s: number, glow: number) => {
      g.save();
      g.globalAlpha = 0.25 + glow * 0.35; g.fillStyle = '#ffe070';
      for (let r = 3; r > 0; r--) { g.globalAlpha = (0.12 + glow * 0.12) * r; g.fillRect(x - (2 + r * 2) * s, y - (26 + r) * s, (4 + r * 4) * s, (26 + r * 2) * s); }
      g.globalAlpha = 1;
      g.fillStyle = '#151018'; g.fillRect(x - 2 * s, y - 27 * s, 4 * s, 24 * s);
      g.fillStyle = '#f8e070'; g.fillRect(x - 1 * s, y - 26 * s, 2 * s, 22 * s);
      g.fillStyle = '#fffbe0'; g.fillRect(x - 1 * s, y - 26 * s, 1 * s, 22 * s);
      g.fillStyle = '#b08a30'; g.fillRect(x - 5 * s, y - 4 * s, 10 * s, 2 * s);
      g.fillStyle = '#7a4a2a'; g.fillRect(x - 1 * s, y - 2 * s, 2 * s, 5 * s);
      g.fillStyle = '#e03040'; g.fillRect(x - 1 * s, y + 3 * s, 2 * s, 2 * s);
      g.restore();
    };
    const rays = (x: number, y: number, t: number, a: number) => {
      g.save(); g.translate(x, y); g.rotate(t * 0.15);
      for (let i = 0; i < 14; i++) { g.rotate((Math.PI * 2) / 14); g.globalAlpha = a * (0.10 + 0.06 * Math.sin(t * 2 + i)); g.fillStyle = '#ffe9a0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-8, -300); g.lineTo(8, -300); g.fill(); }
      g.restore(); g.globalAlpha = 1;
    };
    const scenes: Scene[] = [
      { dur: 8, lines: fw ? ['The wind settles on the Heights.', 'Captain Nimbus smiles, Bramwell stops grumbling, and every lantern in the meadow is lit.', 'There is nobody left in Hearthwood who needs your help today.'] : ai ? ['The white room goes dark.', 'Paragon closes its eyes, and for the first time in eleven years, the rain stops.', 'There are no great enemies left in the city.'] : ng ? ['The clock strikes, and stops.', 'The Astral Architect folds back into the stars, and the red moon pales to silver.', 'There are no great enemies left in the city.'] : ['The storm breaks.', 'Nimbrax scatters into a thousand harmless packets, and the sky goes quiet.', 'There are no great enemies left.'],
        draw: (gg, t, k) => {
          sky(k < 0.5 ? '#14142a' : '#2a2a50', k < 0.5 ? '#2a2440' : '#e8a070');
          // clouds pulling apart
          for (let i = 0; i < 9; i++) { const dir = i % 2 ? 1 : -1, x = VW / 2 + dir * (30 + i * 18 + k * 220); gg.globalAlpha = 1 - k * 0.7; gg.fillStyle = '#3a3a52'; gg.beginPath(); gg.ellipse(x, 60 + (i * 23) % 70, 46, 18, 0, 0, Math.PI * 2); gg.fill(); }
          gg.globalAlpha = 1;
          // packets falling like snow
          for (const m of motes) { const y = (m.y + t * m.v) % VH; gg.fillStyle = ['#6aa0ff', '#6ad08a', '#ff8a5a'][Math.floor(m.p) % 3]; gg.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + m.p); gg.fillRect(m.x, y, 2, 2); }
          gg.globalAlpha = 1;
          // the first light
          gg.fillStyle = '#ffe9a0'; gg.globalAlpha = k; gg.beginPath(); gg.arc(VW / 2, VH * 0.72, 30 + k * 10, 0, Math.PI * 2); gg.fill(); gg.globalAlpha = 1;
          hill('#141020');
          gg.drawImage(hero, 2 * HF, 0, HF, HF, VW / 2 - 12, VH * 0.62 - 18, 24, 24);
        } },
      { dur: 10, lines: fw ? ['From every corner of the wood, your friends bring gifts:', 'a jumper knitted from four wools, oak brown, meadow gold, mushroom red and sky blue.', 'And a golden acorn wand, grown from the very first acorn of the great oak.'] : ai ? ['From the neon, the city sends its marks:', 'a long dark duster wet with rain, every pocket holding an eval.', 'And a blade of cyan light that ends every sequence it touches.'] : ng ? ['From the dawn, the city sends its marks:', 'browser crimson over server grey, the garb of a hunter who knows both ends of the wire.', 'And a blade of pale moonlight, tempered in every question you answered under the red moon.'] : ['From the light, the old kingdoms send their marks:', 'frontend red, backend gold, database blue, the attire of one who walks both.', 'And a blade of gold, forged from every question you answered and every death you rose from.'],
        draw: (gg, t, k) => {
          sky('#3a2a50', '#f0b070');
          rays(VW / 2, VH * 0.42, t, Math.min(1, t / 2));
          hill('#2a1e30');
          const lift = Math.min(1, Math.max(0, (t - 4) / 2));
          gg.drawImage(hero, 0, 0, HF, HF, VW / 2 - 24, VH * 0.6 - 40, 48, 48);
          blade(VW / 2 + 26, VH * 0.6 - 20 - lift * 26, 2, 0.5 + 0.5 * Math.sin(t * 4));
          // sparks swirling in
          for (let i = 0; i < 26; i++) { const a = t * 1.5 + i, r = 70 * (1 - k) + 18; gg.globalAlpha = 0.7; gg.fillStyle = i % 3 === 0 ? '#c0392b' : i % 3 === 1 ? '#d8b040' : '#3a6ea8'; gg.fillRect(VW / 2 + Math.cos(a) * r, VH * 0.6 - 30 + Math.sin(a) * r * 0.6, 2, 2); }
          gg.globalAlpha = 1;
        } },
      { dur: 9, lines: fw ? ['Python and React, databases and windmills, owls that guess and robins that build.', 'It was never one skill. It was learning, a little each day, and helping whoever was next to you.', 'You did all of that.'] : ai ? ['The people and the machines were never two cities.', 'One asks, one answers, and someone has to check the answer.', 'You learned to do all three. The rain is over.'] : ng ? ['The server and the browser were never two cities.', 'They were one, joined by a single wire, waiting for a hunter who could cross it.', 'You crossed it. The night is over.'] : ['Frontend and Backend were never two realms.', 'They were one country, waiting for someone who could walk the whole road.', 'You walked it.'],
        draw: (gg, t, k) => {
          sky('#1a2a5a', '#f0c890');
          // two kingdoms with a bridge of light between them
          for (let i = 0; i < 6; i++) { gg.fillStyle = '#2a3a6a'; gg.fillRect(20 + i * 22, VH - 150 + (i * 31) % 50, 14, 200); gg.fillStyle = '#5a3a2a'; gg.fillRect(VW - 34 - i * 22, VH - 140 + (i * 29) % 50, 14, 200); }
          const span = Math.min(1, t / 4);
          gg.fillStyle = '#ffe9a0'; gg.globalAlpha = 0.9; gg.fillRect(150, VH - 110, (VW - 300) * span, 4); gg.globalAlpha = 1;
          gg.drawImage(hero, 3 * HF, 0, HF, HF, 150 + (VW - 300) * span * 0.5 - 12, VH - 134, 24, 24);
          hill('#141020');
          for (const m of motes) { const y = (m.y - t * m.v) % VH; gg.globalAlpha = 0.4 + 0.4 * Math.sin(t * 3 + m.p); gg.fillStyle = '#ffd890'; gg.fillRect(m.x, y < 0 ? y + VH : y, 1, 1); }
          gg.globalAlpha = 1; void k;
        } },
    ];
    let si = 0, t0 = performance.now(), raf = 0, done = false, titleT = -1, shownLines = 0;
    const showText = () => { textEl.innerHTML = scenes[si].lines.map((l, i) => `<div class="cine-line ${i < shownLines ? 'on' : ''}">${l}</div>`).join(''); };
    const next = () => {
      if (titleT >= 0) { if ((performance.now() - t0) / 1000 > 2) finish(); return; }
      si++; t0 = performance.now(); shownLines = 0;
      if (si >= scenes.length) { titleT = 0; t0 = performance.now(); textEl.innerHTML = ''; return; }
      showText();
    };
    function frame(now: number) {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(r.width * dpr)) { canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
      const band = titleT >= 0 ? 0 : Math.min(canvas.height * 0.26, 150 * dpr);
      const sc2 = Math.max(canvas.width / VW, (canvas.height - band) / VH);
      g.setTransform(sc2, 0, 0, sc2, (canvas.width - VW * sc2) / 2, Math.min(0, (canvas.height - band) - VH * sc2) + (titleT >= 0 ? (canvas.height - VH * sc2) / 2 : 0));
      g.imageSmoothingEnabled = false;
      const t = (now - t0) / 1000;
      if (titleT >= 0) {
        sky('#120a18', '#3a1e1a');
        rays(VW / 2, VH * 0.3, t, 0.8);
        for (const c of confetti) { const y = ((c.y + t * c.v) % (VH + 20)) - 10; g.fillStyle = c.c; g.fillRect(c.x + Math.sin(t * 2 + c.w) * 6, y, 2, 3); }
        const a = Math.min(1, t / 1.4);
        g.globalAlpha = a; g.textAlign = 'center';
        g.fillStyle = '#e8c170'; g.font = '700 13px Cinzel, Georgia, serif'; g.fillText(fw ? 'WELL DONE, LITTLE ONE' : ai ? 'THE RAIN IS OVER, TRACER' : ng ? 'THE NIGHT IS OVER, HUNTER' : 'CONGRATULATIONS, WANDERER', VW / 2, VH * 0.2);
        g.shadowColor = '#ffb040'; g.shadowBlur = 14;
        g.fillStyle = '#fff0b0'; g.font = '700 40px Cinzel, Georgia, serif'; g.fillText(fw ? 'YOU ARE A SOFTWARE ENGINEER' : ai ? 'YOU ARE AN AI ENGINEER' : 'YOU ARE FULL STACK', VW / 2, VH * 0.38);
        g.shadowBlur = 0;
        g.globalAlpha = Math.max(0, Math.min(1, (t - 1.2) / 1.2));
        g.fillStyle = '#f0e6d0'; g.font = 'italic 16px Georgia, serif'; g.fillText('Now go build something.', VW / 2, VH * 0.5);
        g.globalAlpha = Math.max(0, Math.min(1, (t - 2.2) / 1.2));
        g.fillStyle = '#c8b898'; g.font = '600 10px Inter, sans-serif';
        g.fillText(`${st.lands} lands cleared · ${st.answered} questions answered · ${st.deaths} deaths · ${st.days} day${st.days === 1 ? '' : 's'} on the road`, VW / 2, VH * 0.6);
        g.drawImage(hero, 0, 0, HF, HF, VW / 2 - 24, VH * 0.64, 48, 48);
        blade(VW / 2 + 22, VH * 0.64 + 34, 1.2, 0.5 + 0.5 * Math.sin(t * 4));
        g.globalAlpha = Math.max(0, Math.min(1, (t - 3) / 1)); g.fillStyle = '#9a8a70'; g.fillText('press Enter or tap to return to the world', VW / 2, VH * 0.96);
        g.globalAlpha = 1;
      } else {
        const s = scenes[si], k = Math.min(1, t / s.dur);
        s.draw(g, t, k);
        const fade = Math.max(0, 1 - t / 1.2) + Math.max(0, (t - (s.dur - 1)) / 1);
        if (fade > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`; g.fillRect(0, 0, VW, VH); }
        const want = Math.min(s.lines.length, Math.floor((t - 0.8) / 1.6) + 1);
        if (want > shownLines) { shownLines = want; showText(); }
        if (t >= s.dur) next();
      }
      if (!done) raf = requestAnimationFrame(frame);
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); next(); } };
    window.addEventListener('keydown', onKey, true);
    el.addEventListener('pointerdown', () => next());
    function finish() {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      el.classList.add('cine-out');
      window.setTimeout(() => { closeLayer(el); resolve(); }, 600);
    }
    showText();
    raf = requestAnimationFrame(frame);
  });
}
