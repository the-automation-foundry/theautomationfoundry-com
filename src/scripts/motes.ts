// Slow motes of dust in the light behind the portrait. They hold still with reduced motion,
// and stop whenever the portrait is off screen.
export function mountMotes() {
  const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-motes]');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.75, t: Math.random() * 6.28 }));
  let frame = 0, last = 0, w = 0, h = 0;
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    const [near, far] = ['190,98,46', '47,96,121'];
    motes.forEach((m, i) => {
      ctx.fillStyle = `rgba(${i % 4 ? far : near},${(0.12 + 0.3 * m.z * (0.6 + 0.4 * Math.sin(m.t))).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, 0.8 + m.z * 2.1, 0, 6.29);
      ctx.fill();
    });
  };
  const step = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const m of motes) {
      m.t += dt * 0.7;
      m.y = (m.y - dt * 0.012 * m.z + 1) % 1;
      m.x = (m.x + dt * 0.006 * Math.sin(m.t * 0.6) + 1) % 1;
    }
    draw();
    frame = requestAnimationFrame(step);
  };
  new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }).observe(canvas);
  if (still) return;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(step); }
  }).observe(canvas);
}
