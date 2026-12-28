// Tests for the ship gate, both ways: it must fail on a draft-shaped build for
// exactly the known reasons, and pass on a filled one. Run: npm run test:gate
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkSite } from './check-ship.mjs';

const page = ({ body, og = '<meta property="og:image" content="https://example.test/images/og.png">', title = 'T', desc = 'D' }) =>
  `<!doctype html><html lang="en"><head><title>${title}</title><meta name="description" content="${desc}">${og}</head><body>${body}</body></html>`;

function build(files) {
  const dist = mkdtempSync(join(tmpdir(), 'check-ship-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dist, path)), { recursive: true });
    writeFileSync(join(dist, path), content);
  }
  return dist;
}

const counts = (failures) => failures.reduce((acc, f) => ({ ...acc, [f.code]: (acc[f.code] || 0) + 1 }), {});

const DRAFT_HOME = page({
  og: '<meta property="og:image" content="/images/og-default.png">',
  body: `<h1>Offer</h1>
    <a href="#book" class="btn-accent text-[var(--x)]">Book a fit call · $250, one hour</a>
    <p>[Vignette: one]</p><p>[Vignette: two]</p><p>[Vignette: three]</p>
    <p>[Testimonial 1 · name, role] &nbsp; [Testimonial 2 · name, role] &nbsp; [Testimonial 3 · name, role]</p>
    <p><a href="/writing">Read how I think</a></p>
    <p>[The turn: one moment.]</p><p>[One closing line.]</p>
    <section id="book"><a href="#book">Book a fit call</a></section>
    <script>const a = [1, 2, 3]; const b = x["key name"];</script>`,
});

const FILLED_HOME = page({
  body: `<h1>Offer</h1>
    <a data-booking href="https://cal.example.test/fit-call">Book a fit call · $250, one hour</a>
    <p>A vignette with no brackets.</p>
    <section id="contact"><a href="#contact">Say hi</a><a href="/contact/success/">ok</a></section>
    <a data-booking href="https://cal.example.test/fit-call">Book a fit call</a>`,
});

const other = (h1) => page({ body: `<h1>${h1}</h1>` });

test('fails on a draft-shaped build for exactly the known reasons', () => {
  const dist = build({
    'index.html': DRAFT_HOME,
    'writing/index.html': other('Writing'),
    'contact/success/index.html': other('Thanks'),
    'about/index.html': other('About'),
    'contact/index.html': other('Contact'),
    'projects/index.html': other('Projects'),
    'projects/workflow-automation-platform/index.html': other('A'),
    'projects/data-pipeline-dashboard/index.html': other('B'),
  });
  const { failures } = checkSite({ dist });
  assert.deepEqual(counts(failures), {
    'template-route': 5,
    'bracket-slot': 8,
    'empty-writing-link': 1,
    'no-social-image': 1,
    'booking-not-live': 2,
  });
});

test('passes on a filled build', () => {
  const dist = build({
    'index.html': FILLED_HOME,
    'images/og.png': 'png',
    'writing/index.html': other('Writing'),
    'contact/success/index.html': other('Thanks'),
  });
  const { failures } = checkSite({ dist });
  assert.deepEqual(failures, []);
});

test('a /writing link is fine once a post is published', () => {
  const dist = build({
    'index.html': FILLED_HOME.replace('<p>A vignette', '<a href="/writing">Read how I think</a><p>A vignette'),
    'images/og.png': 'png',
    'writing/index.html': other('Writing'),
    'writing/first-post/index.html': other('First post'),
    'contact/success/index.html': other('Thanks'),
  });
  assert.deepEqual(checkSite({ dist }).failures, []);
});

test('a page with no booking link fails as operator-owned, and --site-only skips it', () => {
  const files = { 'index.html': page({ body: '<h1>Home</h1>' }), 'images/og.png': 'png' };
  const full = checkSite({ dist: build(files) }).failures;
  assert.deepEqual(full.map((f) => [f.group, f.code]), [['operator', 'no-booking-link']]);
  assert.deepEqual(checkSite({ dist: build(files), siteOnly: true }).failures, []);
});

test('catches broken links, missing anchors, missing head tags and preview marks', () => {
  const dist = build({
    'index.html': page({
      title: '',
      desc: '',
      body: `<h1>One</h1><h1>Two</h1><a href="/nope/">x</a><a href="#missing">y</a><img src="/a.png">
        <p data-operator-mark>Yours to write</p><a data-booking href="https://cal.example.test/x">Book a fit call</a>`,
    }),
    'images/og.png': 'png',
  });
  const got = counts(checkSite({ dist }).failures);
  assert.deepEqual(got, {
    'operator-mark': 1,
    'broken-link': 1,
    'broken-anchor': 1,
    'no-title': 1,
    'no-description': 1,
    'a11y-h1': 1,
    'a11y-alt': 1,
  });
});

test('operator sections unchanged from the baseline are listed by name', () => {
  const dist = build({ 'index.html': FILLED_HOME, 'images/og.png': 'png', 'contact/success/index.html': other('Thanks') });
  const dir = mkdtempSync(join(tmpdir(), 'check-ship-content-'));
  const baseline = { section3: { heading: 'a' }, section4: { heading: 'b' }, section8: { heading: 'c' } };
  writeFileSync(join(dir, 'baseline.json'), JSON.stringify(baseline));
  // Same words, different key order and spacing (what an editor save can do): still unchanged.
  writeFileSync(join(dir, 'same.json'), JSON.stringify({ section8: { heading: ' c ' }, section4: { heading: 'b' }, section3: { heading: 'a' } }));
  writeFileSync(join(dir, 'rewritten.json'), JSON.stringify({ section3: { heading: 'x' }, section4: { heading: 'y' }, section8: { heading: 'z' } }));
  const same = checkSite({ dist, contentPath: join(dir, 'same.json'), baselinePath: join(dir, 'baseline.json') }).failures;
  assert.deepEqual(same.map((f) => [f.group, f.code]), [
    ['operator', 'unwritten-section3'],
    ['operator', 'unwritten-section4'],
    ['operator', 'unwritten-section8'],
  ]);
  const rewritten = checkSite({ dist, contentPath: join(dir, 'rewritten.json'), baselinePath: join(dir, 'baseline.json') }).failures;
  assert.deepEqual(rewritten, []);
});
