// Ornamental grass along the foot of the page: ink blades and seed heads that lean in
// a slow wind. Runs only while it is on screen; one still frame under reduced motion.
interface Blade { x: number; h: number; lean: number; w: number; head: number; tone: number; ph: number }

export function mountGrass(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let blades: Blade[] = [], raf = 0, visible = false, W = 0, H = 0, tones: string[] = [], last = 0;

  const plant = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = getComputedStyle(canvas);
    tones = ['--color-moss', '--color-primary', '--seed', '--color-moss-soft'].map((k) => s.getPropertyValue(k).trim());
    let seed = 1826; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    blades = [];
    for (let x = -30; x < W + 30;) {            // clumps, the way switchgrass is planted
      const size = 0.45 + rnd() * 0.55, n = Math.round(12 + size * 20), spread = 12 + size * 20;
      for (let i = 0; i < n; i++) {
        const o = (rnd() + rnd() - 1);
        const r = rnd();
        blades.push({ x: x + o * spread, h: H * size * (0.45 + rnd() * 0.5), lean: o * 46 * size + (rnd() - 0.5) * 14,
          w: 0.6 + rnd() * 0.9, head: rnd() < 0.3 ? 1 : 0, tone: r < 0.5 ? 0 : r < 0.74 ? 3 : r < 0.9 ? 1 : 2, ph: rnd() * 6 });
      }
      x += spread * (1.5 + rnd() * 2.4);
    }
  };
  const draw = (t: number) => {
    c.clearRect(0, 0, W, H); c.lineCap = 'round';
    for (const b of blades) {
      const gust = Math.sin(t * 0.00055 - b.x * 0.0052) * 0.6 + Math.sin(t * 0.0013 + b.ph) * 0.22;
      const tx = b.x + b.lean + gust * b.h * 0.15, ty = H - b.h + Math.abs(gust) * b.h * 0.02;
      const cx = b.x + b.lean * 0.12, cy = H - b.h * 0.62;
      c.strokeStyle = tones[b.tone]; c.lineWidth = b.w; c.globalAlpha = 0.85;
      c.beginPath(); c.moveTo(b.x, H + 2); c.quadraticCurveTo(cx, cy, tx, ty); c.stroke();
      if (!b.head) continue;
      const a = Math.atan2(ty - cy, tx - cx); c.lineWidth = 0.7;
      c.strokeStyle = tones[2];
      for (let i = 0; i < 15; i++) {              // seed head: short paired strokes along the tip
        const d = i * 2.4, x = tx - Math.cos(a) * d, y = ty - Math.sin(a) * d, l = 3 + Math.sin((i / 14) * Math.PI) * 4;
        c.beginPath(); c.moveTo(x + Math.cos(a + 0.38) * l, y + Math.sin(a + 0.38) * l); c.lineTo(x, y);
        c.lineTo(x + Math.cos(a - 0.38) * l, y + Math.sin(a - 0.38) * l); c.stroke();
      }
    }
    c.globalAlpha = 1;
  };
  const loop = (t: number) => {
    raf = 0;
    if (t - last > 30) { draw(t); last = t; }
    if (visible && !still.matches) raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(canvas);
  new ResizeObserver(() => { plant(); draw(last); }).observe(canvas);
  new MutationObserver(() => { plant(); draw(last); }).observe(document.documentElement, { attributeFilter: ['class'] });
}
