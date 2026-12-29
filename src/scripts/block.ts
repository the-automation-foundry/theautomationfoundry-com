// The land block: a real piece of terrain drawn as an engraved block diagram.
// Raw WebGL2, no library. It rises once from a flat sheet, then draws a frame only
// when the light moves, so it costs nothing while the reader reads.
import terrain from '../data/terrain.json';

const EXAGGERATION = 5.5;
const PITCH = 0.74;             // radians above the horizon
const YAW = -0.46;
const RISE_MS = 2600;

const VERT = `#version 300 es
in vec4 a;                      // x, z (block units), height 0..1, wall 0/1 (2 = wall foot)
in vec4 b;                      // slope x, slope z, river distance, wall facing
uniform mat4 m; uniform highp float rise, amp, depth;
out vec3 p; out vec2 g; out float r, wall, face;
void main(){
  float y = a.w > 1.5 ? -depth : a.z * amp * rise;
  p = vec3(a.x, a.w > 1.5 ? -depth / amp : a.z, a.y);
  g = b.xy; r = b.z; wall = min(a.w, 1.0); face = b.w;
  gl_Position = m * vec4(a.x, y, a.y, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 p; in vec2 g; in float r, wall, face;
uniform vec3 paper, ink, line, wash, high, water; uniform vec2 sun; uniform float rise, dpr, range, lit, amp, depth;
out vec4 o;
float hash(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float contour(float v, float w){ float d=fwidth(v); float k=abs(fract(v-.5)-.5)/max(d,1e-5);
  return (1.-smoothstep(w-.5, w+.5, k)) * (1.-smoothstep(.32,.62,d)); }
void main(){
  float feet = p.y * range * 3.28084;
  if (wall > .5) {
    // Cut faces: strata following the surface levels, over an engraver's diagonal hatch.
    vec3 c = mix(paper, ink, face > .5 ? .10 : .035);
    vec2 s = gl_FragCoord.xy / dpr;
    float h = abs(fract((s.x + s.y) / (face > .5 ? 4.0 : 7.0)) - .5) * (face > .5 ? 4.0 : 7.0);
    c = mix(c, ink, (1.-smoothstep(.1,.9,h)) * (face > .5 ? .42 : .22));
    float wob = noise(vec2(p.x*5.+p.z*5., 3.)) * 26.;
    c = mix(c, ink, contour((feet + wob) / 105., .55*dpr) * .55);
    float foot = (p.y + depth/amp) / max(fwidth(p.y), 1e-6);
    c = mix(c, ink, 1.-smoothstep(1.*dpr, 2.*dpr, foot));
    o = vec4(c, 1.); return;
  }
  float n = noise(p.xz*3.1)*.6 + noise(p.xz*9.)*.28 + noise(p.xz*31.)*.12;
  float low = 1.-smoothstep(.12,.72,p.y + (n-.5)*.30);
  vec3 c = mix(paper, wash, low * (.62 + .5*n) * mix(.55,1.,rise));
  c = mix(c, high, smoothstep(.38,.92,p.y + (n-.5)*.25)*.85);

  // Relief as halftone: dots grow where the slope turns from the light.
  vec3 N = normalize(vec3(-g.x*rise, 1., -g.y*rise));
  vec3 L = normalize(vec3(sun.x, .82, sun.y));
  float turn = dot(N,L) - L.y;                       // 0 on flat ground
  float sh = clamp((-turn - .035) * 1.9, 0., 1.);
  vec2 q = mat2(.7071,-.7071,.7071,.7071) * gl_FragCoord.xy / (dpr*3.0);
  float rad = sqrt(sh) * .56;
  float dotm = 1.-smoothstep(rad-.17, rad+.17, length(fract(q)-.5));
  c = mix(c, line, dotm * smoothstep(0.,.05,sh) * .58);
  c = mix(c, mix(paper, c, .35), clamp(turn*1.6,0.,.6)*lit);

  c = mix(c, line, contour(feet/20., .40*dpr) * .55);
  c = mix(c, ink, contour(feet/100., .62*dpr) * .72);
  float aa = max(fwidth(r), 1e-4);
  c = mix(c, water, 1.-smoothstep(-aa, aa, r));
  o = vec4(c, 1.);
}`;

type V3 = [number, number, number];

function color(name: string, el: HTMLElement): V3 {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = getComputedStyle(el).getPropertyValue(name).trim();
  c.fillRect(0, 0, 1, 1);
  const d = c.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

async function load() {
  const res = await fetch('/terrain/block.bin');
  if (!res.ok) throw new Error(`terrain ${res.status}`);
  let buf = await res.arrayBuffer();
  const head = new Uint8Array(buf, 0, 2);
  if (head[0] === 0x1f && head[1] === 0x8b) {
    buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const { w, h } = terrain, n = w * h, u = new Uint8Array(buf);
  const q = new Int32Array(n);
  for (let i = 0; i < n; i++) q[i] = ((u[i] | (u[n + i] << 8)) << 16) >> 16;
  for (let i = w; i < n; i++) q[i] += q[i - w];
  for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) q[y * w + x] += q[y * w + x - 1];
  const span = (terrain.max - terrain.min) / terrain.quant;
  return { height: Float32Array.from(q, (v) => v / span), river: u.subarray(2 * n, 3 * n) };
}

function mesh(height: Float32Array, river: Uint8Array, amp: number) {
  const { w, h } = terrain, aspect = h / w;
  const at = (x: number, y: number) => height[y * w + x];
  const px = (x: number) => (x / (w - 1) - 0.5) * 2;
  const pz = (y: number) => (y / (h - 1) - 0.5) * 2 * aspect;
  const cell = 2 / (w - 1), out: number[] = [], idx: number[] = [];
  const v = (x: number, y: number, wall: number, face: number) => {
    const xa = Math.max(x - 1, 0), xb = Math.min(x + 1, w - 1), ya = Math.max(y - 1, 0), yb = Math.min(y + 1, h - 1);
    out.push(px(x), pz(y), at(x, y), wall,
      ((at(xb, y) - at(xa, y)) * amp) / ((xb - xa) * cell), ((at(x, yb) - at(x, ya)) * amp) / ((yb - ya) * cell),
      (river[y * w + x] - 128) / 10, face);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v(x, y, 0, 0);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = y * w + x; idx.push(i, i + w, i + 1, i + 1, i + w, i + w + 1);
  }
  const wall = (count: number, pt: (i: number) => [number, number], face: number) => {
    const base = out.length / 8;
    for (let i = 0; i < count; i++) { const [x, y] = pt(i); v(x, y, 1, face); v(x, y, 2, face); }
    for (let i = 0; i < count - 1; i++) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  };
  wall(w, (i) => [i, h - 1], 0);
  wall(h, (i) => [w - 1, i], 1);
  wall(h, (i) => [0, i], 1);
  return { verts: new Float32Array(out), idx: new Uint32Array(idx) };
}

/** Orthographic projection, scaled so the block fills the canvas width. */
function view(yaw: number, pitch: number, cw: number, ch: number, scale: number, lift: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), a = cw / ch;
  // prettier-ignore
  return new Float32Array([
    cy * scale, sy * sp * scale * a, sy * cp * 0.3, 0,
    0, cp * scale * a, -sp * 0.3, 0,
    sy * scale, -cy * sp * scale * a, -cy * cp * 0.3, 0,
    0, lift, 0, 1,
  ]);
}

export async function mountBlock(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const tag = root.querySelector<HTMLElement>('[data-marker]');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error('no webgl2');
  const { height, river } = await load();

  const widthM = terrain.cell * (terrain.w - 1);
  const amp = ((terrain.max - terrain.min) / widthM) * 2 * EXAGGERATION, depth = 0.17;
  const { verts, idx } = mesh(height, river, amp);

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  ['a', 'b'].forEach((name, i) => {
    const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, i * 16);
  });
  gl.enable(gl.DEPTH_TEST);
  const u = (name: string) => gl.getUniformLocation(prog, name);
  const U = Object.fromEntries(['m', 'rise', 'amp', 'depth', 'paper', 'ink', 'line', 'wash', 'high', 'water', 'sun', 'dpr', 'range', 'lit'].map((k) => [k, u(k)]));

  const paint = () => {
    for (const k of ['paper', 'ink', 'line', 'wash', 'high', 'water']) gl.uniform3fv(U[k], color(`--block-${k}`, root));
    gl.uniform1f(U.lit, document.documentElement.classList.contains('dark') ? 0.12 : 1);
  };
  gl.uniform1f(U.amp, amp); gl.uniform1f(U.depth, depth); gl.uniform1f(U.range, terrain.max - terrain.min);
  paint();

  const rest = { x: -0.62, y: -0.5, yaw: YAW };
  const now = { ...rest }, goal = { ...rest };
  let t0 = 0, slow = 0, frames = 0, prev = 0, frozen = still.matches, rise = still.matches ? 1 : 0, raf = 0, visible = true;
  const [mu, mv] = terrain.marker;
  const mh = height[Math.round(mv * (terrain.h - 1)) * terrain.w + Math.round(mu * (terrain.w - 1))];

  const draw = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const M = view(now.yaw, PITCH, cw, ch, 0.79, 0.0);
    gl.uniformMatrix4fv(U.m, false, M);
    gl.uniform1f(U.rise, rise); gl.uniform1f(U.dpr, dpr); gl.uniform2f(U.sun, now.x, now.y);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    if (tag) {
      const x = (mu - 0.5) * 2, z = ((mv - 0.5) * 2 * terrain.h) / terrain.w, y = mh * amp * rise;
      tag.style.left = `${((M[0] * x + M[4] * y + M[8] * z + M[12]) * 0.5 + 0.5) * 100}%`;
      tag.style.top = `${(0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) * 0.5) * 100}%`;
    }
  };
  const tick = (t: number) => {
    raf = 0;
    // No real GPU (or a very tired one): settle on the finished drawing and stop there.
    if (prev && frames < 12) { frames++; if (t - prev > 90 && ++slow >= 4) { frozen = true; rise = 1; Object.assign(now, rest); Object.assign(goal, rest); } }
    prev = t;
    if (rise < 1) { t0 ||= t; const k = Math.min((t - t0) / RISE_MS, 1); rise = 1 - Math.pow(1 - k, 4); if (k === 1) rise = 1; }
    let moving = rise < 1;
    for (const k of ['x', 'y', 'yaw'] as const) {
      const d = goal[k] - now[k];
      if (Math.abs(d) > 0.0008) { now[k] += d * 0.07; moving = true; }
    }
    draw();
    if (moving && visible) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && visible) { prev = 0; raf = requestAnimationFrame(tick); } };

  // The pointer carries the sun. The block itself turns only a few degrees.
  const hero = root.closest('section') ?? root;
  hero.addEventListener('pointermove', (e) => {
    const p = e as PointerEvent;
    if (frozen || p.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((p.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((p.clientY - r.top) / r.height) * 2 - 1));
    goal.x = nx * 1.0; goal.y = ny * 0.9; goal.yaw = YAW + nx * 0.07; wake();
  });
  hero.addEventListener('pointerleave', () => { Object.assign(goal, rest); wake(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
  new ResizeObserver(() => wake()).observe(canvas);
  new MutationObserver(() => { paint(); wake(); }).observe(document.documentElement, { attributeFilter: ['class'] });
  canvas.addEventListener('webglcontextlost', () => { visible = false; root.dispatchEvent(new Event('land-lost')); });
  draw(); root.classList.add('is-live'); wake();
}
