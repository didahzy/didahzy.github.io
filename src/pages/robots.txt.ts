import type { APIContext } from 'astro';
import { site } from '../data/site';

export function GET(context: APIContext) {
  const base = context.site ?? site.url;
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', base).href}\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
