// The operator-owned parts of the offer page: sections 3, 4 and 8, the proof
// slots and the booking link. They live in src/content/offer.json, which the
// Keystatic editor writes (Offer page), so nobody has to open an .astro file.
//
// An empty slot is left off the page. Nothing bracketed is ever printed.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface Point { lead: string; body: string }

/** A client story with nothing in it that names the client. */
export interface Case { title: string; kind: string; before: string; work: string; after: string; note?: string }

export interface OfferContent {
  bookingUrl: string | null;
  section3: { optionsHeading: string; options: { title: string; body: string }[]; modelHeading: string; modelAside: string; anyHeading: string; any: Point[]; meHeading: string; me: Point[] };
  section4: { heading: string; steps: { title: string; meta: string; body: string }[] };
  proof: { cases?: Case[]; heading: string; vignettes: string[]; testimonials: { quote: string; name: string; role: string }[] };
  section8: { heading: string; opening: string; turn: string; middle: string; closing: string; beliefsHeading: string; beliefs: Point[] };
}

// OFFER_CONTENT points the build at another file. The ship gate's test uses it
// to build the page from a filled fixture.
const path = resolve(process.env.OFFER_CONTENT || 'src/content/offer.json');

export const offer: OfferContent = JSON.parse(readFileSync(path, 'utf8'));

const filled = (s: string | null | undefined): s is string => typeof s === 'string' && s.trim().length > 0;

/** Split a multi-line field into paragraphs on blank lines. */
export const paragraphs = (s: string | null | undefined): string[] =>
  filled(s) ? s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : [];

export const bookingUrl: string | null = filled(offer.bookingUrl) ? offer.bookingUrl.trim() : null;

export const vignettes = (offer.proof?.vignettes ?? []).filter(filled);

// A preview deploy, on Vercel or (until the site moves) on Netlify.
const isPreview =
  process.env.VERCEL_ENV === 'preview' || ['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT ?? '');

// A quote still waiting on its author's permission can be tried on a deploy preview
// without entering this repo: PREVIEW_TESTIMONIAL holds {quote, name, role} as JSON in
// the host's settings, for previews only. A production build never reads it.
const previewTestimonial =
  isPreview && filled(process.env.PREVIEW_TESTIMONIAL)
    ? [JSON.parse(process.env.PREVIEW_TESTIMONIAL)]
    : [];

export const testimonials: OfferContent['proof']['testimonials'] =
  [...previewTestimonial, ...(offer.proof?.testimonials ?? [])].filter((t) => filled(t?.quote) && filled(t?.name));
export const cases = (offer.proof?.cases ?? []).filter((c) => filled(c?.title) && filled(c?.before));
export const hasProof = vignettes.length > 0 || testimonials.length > 1;   // the first one sits by the booking box

// Operator marks show in local dev and on preview deploys, never in a
// production build. The ship gate fails if one reaches the built site.
export const showMarks: boolean =
  import.meta.env.DEV || isPreview;
