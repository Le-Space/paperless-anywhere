// The sitemap, written at build time from the table of pages: every page in
// both languages, each naming its counterpart, and the licence page.
import { PAGES, SITE, pageUrl } from '$lib/landing/pages.js';

export const prerender = true;

/* global __BUILD__ */
export function GET() {
	const day = __BUILD__.time.slice(0, 10);
	const urls = Object.keys(PAGES).flatMap((page) =>
		/** @type {const} */ (['de', 'en']).map(
			(lang) => `\t<url>
		<loc>${pageUrl(/** @type {any} */ (page), lang)}</loc>
		<lastmod>${day}</lastmod>
		<xhtml:link rel="alternate" hreflang="de" href="${pageUrl(/** @type {any} */ (page), 'de')}" />
		<xhtml:link rel="alternate" hreflang="en" href="${pageUrl(/** @type {any} */ (page), 'en')}" />
		<xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(/** @type {any} */ (page), 'de')}" />
	</url>`
		)
	);
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
	<url>
		<loc>${SITE}/lizenzen/</loc>
		<lastmod>${day}</lastmod>
	</url>
</urlset>
`;
	return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
