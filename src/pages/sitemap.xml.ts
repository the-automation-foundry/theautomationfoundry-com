// Sitemap: the home and contact pages, plus the writing section once it has a published post.
// The writing index is left out while it is empty, the same rule the home page
// uses for its link to it.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://theautomationfoundry.com');
  const posts = await getCollection('writing', ({ data }) => !data.draft);
  const paths = ['/', '/contact/', ...(posts.length > 0 ? ['/writing/', ...posts.map((p) => `/writing/${p.id}/`)] : [])];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
