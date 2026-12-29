#!/usr/bin/env node
// Ship gate for theautomationfoundry.com.
//
// Reads the built site (dist/) and fails when the home page is not fit to send
// to a prospect. Every check is mechanical: it passes or fails without anyone's
// judgment. Run it through `npm run check:ship` (build, then this script).
//
//   node scripts/check-ship.mjs [--dist <dir>] [--content <offer.json>]
//                               [--baseline <draft.json>] [--site-only]
//                               [--operator-ok] [--json]
//
//   --site-only    skip the offer checks (booking link). For a build of main
//                  before the offer page has shipped.
//   --operator-ok  exit 0 when the only failures left are operator-owned.
//
// Failures come in two groups:
//   build     things an agent or a code change fixes
//   operator  things only the operator can supply (their writing, the booking link)

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Routes the starter template shipped with. None may come back.
export const TEMPLATE_ROUTES = [
  'about/index.html',
  'contact/index.html',
  'projects/index.html',
  'projects/workflow-automation-platform/index.html',
  'projects/data-pipeline-dashboard/index.html',
];

// Sections of the offer page that are the operator's to write.
export const OPERATOR_SECTIONS = {
  section3: 'Section 3, "How I see it" (point of view and the options)',
  section4: 'Section 4, "How we\'d work together" (the ladder)',
  section8: 'Section 8, "About me"',
};

/** Stable form for comparing content: sorted keys, collapsed whitespace, null as empty. */
export function canonical(value) {
  const norm = (v) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string') return v.replace(/\s+/g, ' ').trim();
    if (Array.isArray(v)) return v.map(norm);
    if (typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, norm(v[k])]));
    return v;
  };
  return JSON.stringify(norm(value));
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** Text a visitor can read: no scripts, styles, comments or tags. */
export function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

/** Square-bracketed slots left in the copy, e.g. "[Vignette: ...]". */
export function bracketSlots(html) {
  return [...visibleText(html).matchAll(/\[[^\[\]]{2,}\]/g)].map((m) => m[0]);
}

export function anchors(html) {
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ');
  return [...body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((m) => {
    const attrs = m[1];
    const href = (attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find((v) => v !== undefined);
    return { href: href ?? null, attrs, inner: m[2], text: visibleText(m[2]).trim() };
  });
}

function ids(html) {
  return new Set([...html.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2]));
}

function meta(html, attr, name) {
  const re = new RegExp(`<meta\\b[^>]*\\b${attr}\\s*=\\s*["']${name}["'][^>]*>`, 'i');
  const tag = (html.match(re) || [])[0];
  if (!tag) return null;
  const c = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  return c ? (c[1] ?? c[2]) : '';
}

/** Does an internal path resolve to a file in the build? */
function resolves(dist, path) {
  const clean = decodeURIComponent(path.split('#')[0].split('?')[0]);
  const p = join(dist, clean);
  if (existsSync(p) && statSync(p).isFile()) return true;
  return existsSync(join(p, 'index.html'));
}

function isBookingLink(a) {
  return /\bdata-booking\b/i.test(a.attrs) || a.href === '#book' || /\bbook a (first hour|fit call)\b/i.test(a.text);
}

function publishedPosts(dist) {
  const dir = join(dist, 'writing');
  if (!existsSync(dir)) return 0;
  return walk(dir).filter((f) => f.endsWith('index.html') && relative(dir, f) !== 'index.html').length;
}

/**
 * Run every check against a built site.
 * @returns {{failures: {group: 'build'|'operator', code: string, message: string}[], notes: string[]}}
 */
export function checkSite({ dist, contentPath = null, baselinePath = null, siteOnly = false }) {
  const failures = [];
  const notes = [];
  const fail = (group, code, message) => failures.push({ group, code, message });

  const homePath = join(dist, 'index.html');
  if (!existsSync(homePath)) {
    fail('build', 'no-build', `No home page at ${homePath}. Run the build first.`);
    return { failures, notes };
  }
  const pages = walk(dist).filter((f) => f.endsWith('.html'));
  const home = readFileSync(homePath, 'utf8');

  // 1. Template routes.
  for (const route of TEMPLATE_ROUTES) {
    if (existsSync(join(dist, route))) fail('build', 'template-route', `Template route is built: /${route.replace(/index\.html$/, '')}`);
  }

  // 2. Bracketed slots, on every page.
  for (const page of pages) {
    for (const slot of bracketSlots(readFileSync(page, 'utf8'))) {
      fail('build', 'bracket-slot', `Bracketed slot on /${relative(dist, page)}: ${slot.slice(0, 90)}`);
    }
  }

  // 3. Preview-only operator marks must never be in a production build.
  for (const page of pages) {
    if (/\bdata-operator-mark\b/.test(readFileSync(page, 'utf8'))) {
      fail('build', 'operator-mark', `Preview-only operator mark is in the build: /${relative(dist, page)}`);
    }
  }

  // 4. Links. Internal links resolve, anchors exist, nothing points at an empty /writing.
  const posts = publishedPosts(dist);
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    const pageIds = ids(html);
    const where = `/${relative(dist, page)}`;
    for (const a of anchors(html)) {
      if (a.href === null || a.href === '') {
        fail('build', 'empty-link', `Link with no href on ${where}: "${a.text.slice(0, 60)}"`);
        continue;
      }
      if (isBookingLink(a)) continue; // judged by the booking check below
      if (/^(https?:|mailto:|tel:)/i.test(a.href)) continue;
      if (a.href.startsWith('#')) {
        if (a.href.length > 1 && !pageIds.has(a.href.slice(1))) fail('build', 'broken-anchor', `Anchor with no target on ${where}: ${a.href}`);
        continue;
      }
      if (/^\/writing\/?(#.*)?$/.test(a.href) && posts === 0) {
        fail('build', 'empty-writing-link', `Link to /writing on ${where} while it has 0 published posts: "${a.text.slice(0, 60)}"`);
        continue;
      }
      if (a.href.startsWith('/') && !resolves(dist, a.href)) fail('build', 'broken-link', `Internal link does not resolve on ${where}: ${a.href}`);
    }
  }

  // 5. Head: title, description, social image.
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    const where = `/${relative(dist, page)}`;
    const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
    if (!title || !title.trim()) fail('build', 'no-title', `No <title> on ${where}`);
    const desc = meta(html, 'name', 'description');
    if (!desc || !desc.trim()) fail('build', 'no-description', `No meta description on ${where}`);
  }
  const og = meta(home, 'property', 'og:image');
  if (!og) fail('build', 'no-social-image', 'Home page has no og:image');
  else {
    const path = og.replace(/^https?:\/\/[^/]+/i, '');
    if (!resolves(dist, path)) fail('build', 'no-social-image', `Social image is not in the build: ${og}`);
    else if (!/^https?:\/\//i.test(og)) fail('build', 'relative-social-image', `og:image must be an absolute URL: ${og}`);
  }

  // 6. Accessibility floor (static).
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    const where = `/${relative(dist, page)}`;
    if (!/<html\b[^>]*\blang\s*=/i.test(html)) fail('build', 'a11y-lang', `No lang on <html>: ${where}`);
    const h1 = (html.replace(/<!--[\s\S]*?-->/g, '').match(/<h1\b/gi) || []).length;
    if (h1 !== 1) fail('build', 'a11y-h1', `${h1} <h1> elements on ${where} (want exactly 1)`);
    for (const img of html.match(/<img\b[^>]*>/gi) || []) {
      if (!/\salt(?=[\s=>/])/i.test(img)) // a bare `alt` is an empty alt: decorative
        fail('build', 'a11y-alt', `Image with no alt on ${where}`);
    }
    for (const a of anchors(html)) {
      const named = a.text || /\baria-label\s*=\s*["'][^"']+/i.test(a.attrs) || /\b(aria-label|alt)\s*=\s*["'][^"']+|<title>[^<]+/i.test(a.inner);
      if (!named) fail('build', 'a11y-link-name', `Link with no accessible name on ${where}: ${a.href}`);
    }
  }

  // 7. The offer: the fit-call button points at a live booking URL.
  if (!siteOnly) {
    const booking = anchors(home).filter(isBookingLink);
    if (booking.length === 0) fail('operator', 'no-booking-link', 'Home page has no fit-call booking link (booking URL not set)');
    for (const a of booking) {
      if (!/^https:\/\/[^\s/]+\.[^\s/]+/i.test(a.href ?? '')) {
        fail('operator', 'booking-not-live', `Fit-call button does not point at a booking URL: href="${a.href}" ("${a.text.slice(0, 50)}")`);
      }
    }
  }

  // 8. Operator-owned sections: still word for word the agent's draft?
  if (contentPath && baselinePath) {
    if (!existsSync(contentPath)) {
      notes.push(`SKIPPED operator-section check: no content file at ${contentPath}`);
    } else if (!existsSync(baselinePath)) {
      notes.push(`SKIPPED operator-section check: no baseline at ${baselinePath}`);
    } else {
      const content = JSON.parse(readFileSync(contentPath, 'utf8'));
      const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
      for (const [key, label] of Object.entries(OPERATOR_SECTIONS)) {
        if (canonical(content[key]) === canonical(baseline[key])) {
          fail('operator', `unwritten-${key}`, `${label} is unchanged from draft 2: yours to rewrite`);
        }
      }
    }
  } else {
    notes.push('SKIPPED operator-section check: no content file and baseline given');
  }

  return { failures, notes };
}

function main() {
  const args = process.argv.slice(2);
  const flag = (name) => args.includes(name);
  const value = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);

  const dist = resolve(value('--dist', join(ROOT, 'dist')));
  const defaultContent = process.env.OFFER_CONTENT ? resolve(process.env.OFFER_CONTENT) : join(ROOT, 'src/content/offer.json');
  const contentPath = resolve(value('--content', defaultContent));
  const baselinePath = resolve(value('--baseline', join(ROOT, 'scripts/offer-draft2-baseline.json')));
  const { failures, notes } = checkSite({ dist, contentPath, baselinePath, siteOnly: flag('--site-only') });

  const build = failures.filter((f) => f.group === 'build');
  const operator = failures.filter((f) => f.group === 'operator');
  const counts = {};
  for (const f of failures) counts[f.code] = (counts[f.code] || 0) + 1;

  if (flag('--json')) {
    console.log(JSON.stringify({ dist, failures, notes, counts }, null, 2));
  } else {
    console.log(`check:ship on ${dist}`);
    for (const n of notes) console.log(`  note: ${n}`);
    console.log(`\nBuild failures: ${build.length}`);
    for (const f of build) console.log(`  FAIL [${f.code}] ${f.message}`);
    console.log(`\nOperator-owned, still open: ${operator.length}`);
    for (const f of operator) console.log(`  OPEN [${f.code}] ${f.message}`);
    console.log(`\nBy check: ${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(', ') || 'none'}`);
  }

  const ok = build.length === 0 && (operator.length === 0 || flag('--operator-ok'));
  if (!flag('--json')) {
    if (failures.length === 0) console.log('\nRESULT: pass');
    else if (ok) console.log('\nRESULT: pass apart from the operator-owned items above');
    else console.log('\nRESULT: fail');
  }
  process.exit(ok ? 0 : 1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
