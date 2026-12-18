import { describe, expect, it } from 'vitest';
import { NAV, PAGES, movedAnchor, pagePath, pageUrl } from './pages.js';
import { texts } from './i18n.js';

describe('the site\'s pages', () => {
	it('each have a German address at the root and an English one under /en/, ending in a slash', () => {
		for (const [page, paths] of Object.entries(PAGES)) {
			expect(paths.de, page).toMatch(/^\/([a-z-]+\/)?$/);
			expect(paths.en, page).toMatch(/^\/en\/([a-z-]+\/)?$/);
		}
		expect(new Set(Object.values(PAGES).flatMap((p) => [p.de, p.en])).size).toBe(12);
		expect(pagePath('prices', 'en')).toBe('/en/prices/');
		expect(pageUrl('faq', 'de')).toBe('https://paperless.le-space.de/fragen/');
	});
	it('are named in the navigation with a word both languages have, and described for search engines', () => {
		for (const lang of /** @type {const} */ (['de', 'en'])) {
			for (const { page, word } of NAV) {
				expect(texts[lang].nav[word], `${lang} ${word}`).toBeTruthy();
				const p = texts[lang].pages[page];
				const title = typeof p.seoTitle === 'function' ? p.seoTitle('6,40 €') : p.seoTitle;
				const description = typeof p.seoDescription === 'function' ? p.seoDescription('6,40 €') : p.seoDescription;
				expect(title.length, `${lang} ${page} title`).toBeLessThanOrEqual(62);
				expect(description.length, `${lang} ${page} description`).toBeLessThanOrEqual(160);
				expect(description.length, `${lang} ${page} description`).toBeGreaterThanOrEqual(110);
				expect(p.card, `${lang} ${page} card`).toBeTruthy();
			}
			expect(Object.keys(texts[lang].nav)).toEqual(NAV.map((n) => n.word));
		}
	});
});

describe('the questions', () => {
	it('carry the same anchors and groups in both languages, each anchor once', () => {
		const ids = texts.de.faq.items.map((i) => i.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(texts.en.faq.items.map((i) => i.id)).toEqual(ids);
		expect(texts.en.faq.items.map((i) => i.group)).toEqual(texts.de.faq.items.map((i) => i.group));
		for (const lang of /** @type {const} */ (['de', 'en'])) for (const i of texts[lang].faq.items) expect(texts[lang].faq.groups[i.group], i.id).toBeTruthy();
		for (const id of ids) expect(id).toMatch(/^[a-z][a-z-]+$/);
	});
});

describe('an anchor of the former single page', () => {
	it('leads to its new page, under the same name, in the language of the page it was on', () => {
		expect(movedAnchor('#faq', 'de')).toBe('/fragen/');
		expect(movedAnchor('#faq', 'en')).toBe('/en/faq/');
		expect(movedAnchor('#prices', 'de')).toBe('/preise/');
		expect(movedAnchor('#trust-secrets', 'de')).toBe('/vertraulich/#trust-secrets');
		expect(movedAnchor('#trust', 'en')).toBe('/en/confidential/#trust');
		expect(movedAnchor('#proof', 'en')).toBe('/en/resilience/#proof');
		expect(movedAnchor('#nodes', 'de')).toBe('/ausfallsicher/');
		expect(movedAnchor('#paperless-ngx', 'de')).toBe('/so-gehts/#paperless-ngx');
		expect(movedAnchor('#hilfe', 'de')).toBe('/fragen/#hilfe');
		expect(movedAnchor('security', 'en')).toBe('/en/faq/#security');
	});
	it('is left alone when the first page has nothing by that name, or there is none', () => {
		expect(movedAnchor('', 'de')).toBeNull();
		expect(movedAnchor('#', 'de')).toBeNull();
		expect(movedAnchor('#something-else', 'en')).toBeNull();
	});
});
