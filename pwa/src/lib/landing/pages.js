// The site's pages: where each lives in German and in English, which word the
// navigation uses for it, and where the anchors of the former single page
// lead now. No imports: the web manifest and the sitemap read it too.

export const SITE = 'https://paperless.le-space.de';

/** @typedef {'de' | 'en'} Lang */
/** @typedef {'home' | 'how' | 'confidential' | 'resilient' | 'prices' | 'faq'} PageKey */

/** Every page's address from the site's root, per language; German names at the root, English ones under /en/. */
export const PAGES = /** @type {const} */ ({
	home: { de: '/', en: '/en/' },
	how: { de: '/so-gehts/', en: '/en/how-it-works/' },
	confidential: { de: '/vertraulich/', en: '/en/confidential/' },
	resilient: { de: '/ausfallsicher/', en: '/en/resilience/' },
	prices: { de: '/preise/', en: '/en/prices/' },
	faq: { de: '/fragen/', en: '/en/faq/' }
});

/** The pages of the navigation in their order, each with the catalogue's key of its word (texts.nav). */
export const NAV = /** @type {const} */ ([
	{ page: 'how', word: 'how' },
	{ page: 'confidential', word: 'tee' },
	{ page: 'resilient', word: 'nodes' },
	{ page: 'prices', word: 'prices' },
	{ page: 'faq', word: 'faq' }
]);

/** @param {PageKey} page @param {Lang} lang */
export const pagePath = (page, lang) => PAGES[page][lang];
/** @param {PageKey} page @param {Lang} lang */
export const pageUrl = (page, lang) => `${SITE}${PAGES[page][lang]}`;

// Until the pages were split, all of this was one page and these were its
// anchors; links to them are in the app's older versions, in help texts and
// out on the web. Each id is on its new page under the same name.
const MOVED = /** @type {Record<Exclude<PageKey, 'home'>, string[]>} */ ({
	how: ['how', 'paperless-ngx', 'audience'],
	confidential: ['tee', 'trust', 'trust-open', 'trust-secrets', 'trust-sample', 'trust-verify', 'trust-diagram', 'image'],
	resilient: ['nodes', 'storage', 'proof'],
	prices: ['prices'],
	faq: ['faq', 'hilfe', 'help', 'sicherheit', 'security']
});

/**
 * Where an anchor of the former single page is now: the path with the same
 * anchor, or null for one the first page still has or never had.
 * @param {string} hash `location.hash`, with or without the #
 * @param {Lang} lang
 */
export function movedAnchor(hash, lang) {
	const id = hash.replace(/^#/, '');
	if (!id) return null;
	for (const [page, ids] of Object.entries(MOVED)) {
		if (!ids.includes(id)) continue;
		// The page's own first section needs no anchor: its top is the target.
		const own = id === page || (page === 'resilient' && id === 'nodes');
		return `${PAGES[/** @type {PageKey} */ (page)][lang]}${own ? '' : `#${id}`}`;
	}
	return null;
}
