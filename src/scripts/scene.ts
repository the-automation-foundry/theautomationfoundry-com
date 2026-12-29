// Scroll-linked motion for the drawn scenes. Each [data-track] element gets --p, its progress from
// 0 to 1, and the stylesheet decides what moves. With reduced motion nothing here runs, and the
// stylesheet's resting state is the finished picture.
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function mountScenes() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tracks = [...document.querySelectorAll<HTMLElement>('[data-track]')].map((el) => ({ el, now: -1 }));
  if (!tracks.length) return;
  document.documentElement.classList.add('scenes-live');
  let frame = 0;
  const target = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    // pin: progress while the element is stuck. enter: progress from first sight to centered.
    if (el.dataset.track === 'pin') return clamp((64 - r.top) / Math.max(1, r.height - innerHeight + 64));
    const from = innerHeight * 0.92, to = Math.min(innerHeight * 0.5 - r.height * 0.5, innerHeight * 0.2);
    return clamp((from - r.top) / Math.max(1, from - to));
  };
  const step = () => {
    frame = 0;
    let moving = false;
    for (const t of tracks) {
      const goal = target(t.el);
      const next = t.now < 0 ? goal : t.now + (goal - t.now) * 0.16;   // ease toward the scroll position
      const settled = Math.abs(goal - next) < 0.0008;
      const value = settled ? goal : next;
      if (value !== t.now) t.el.style.setProperty('--p', value.toFixed(4));
      t.now = value;
      moving ||= !settled;
    }
    if (moving) frame = requestAnimationFrame(step);
  };
  const wake = () => { frame ||= requestAnimationFrame(step); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  wake();
}

/** The bridge stage. `.building` pins it; --p on [data-build] runs 0 to 1 as the bridge goes up.
    Without this (reduced motion, short windows) the finished bridge shows with the steps below it. */
export function mountBuild() {
  const el = document.querySelector<HTMLElement>('[data-build]');
  const stage = el?.firstElementChild as HTMLElement | null;
  if (!el || !stage || innerHeight < 600 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('building');
  let now = -1, frame = 0;
  const target = () => {
    const top = parseFloat(getComputedStyle(stage).top) || 0, run = el.offsetHeight - stage.offsetHeight;
    const from = top + innerHeight * 0.3;                          // start just before the stage pins, finish just before it lets go
    return clamp((from - el.getBoundingClientRect().top) / (from - top + run * 0.93));
  };
  const step = () => {
    frame = 0;
    const goal = target();
    const next = now < 0 || Math.abs(goal - now) < 0.0008 ? goal : now + (goal - now) * 0.14;
    if (next !== now) { now = next; el.style.setProperty('--p', next.toFixed(4)); }
    if (now !== goal) frame = requestAnimationFrame(step);
  };
  const wake = () => { frame ||= requestAnimationFrame(step); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  wake();
}
