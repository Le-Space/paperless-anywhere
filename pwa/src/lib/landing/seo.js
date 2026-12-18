// What a page says about itself to search engines and to the previews X,
// LinkedIn, Telegram and others draw from a shared link: title, description,
// address, image, and the page as schema.org data. Built from the catalogue,
// so every page has it in its language. No DOM: PageHead.svelte renders it,
// the tests read it.
import { ORGANIZATION, texts } from './i18n.js';
import { NAV, SITE, pageUrl } from './pages.js';

/** @typedef {import('./pages.js').Lang} Lang */
/** @typedef {import('./pages.js').PageKey} PageKey */

// Bump ?v= when an image changes: platforms cache previews by URL.
const HOME_IMAGES = { de: `${SITE}/og.png?v=4`, en: `${SITE}/og-en.png?v=1` };
const CARD_VERSION = 1;
/** Le Space's account on X, named with a shared link there. */
export const X_ACCOUNT = '@le_space_de';
const ORG_ID = 'https://le-space.de/#org';

/** A price in the page's language, as the prices show it. @param {Lang} lang @param {number} credits 100 credits are 1 € */
export const euro = (lang, credits) => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR', maximumFractionDigits: credits % 100 ? 2 : 0 }).format(credits / 100);

/**
 * @param {PageKey} page @param {Lang} lang
 * @param {ReadonlyArray<{ hours: number, priceCredits: number }>} plans the packages, cheapest first
 */
export function pageMeta(page, lang, plans) {
	const t = texts[lang];
	const from = euro(lang, plans[0].priceCredits);
	const text = (/** @type {string | ((price: string) => string)} */ v) => (typeof v === 'function' ? v(from) : v);
	const url = pageUrl(page, lang);
	const common = {
		lang,
		url,
		alternates: { de: pageUrl(page, 'de'), en: pageUrl(page, 'en') },
		locale: lang === 'de' ? 'de_DE' : 'en_GB',
		localeAlternate: lang === 'de' ? 'en_GB' : 'de_DE'
	};
	// The first page: search engines get the words people search for, link previews the tagline.
	if (page === 'home') return { ...common, title: t.seoTitle, description: t.seoDescription, shareTitle: t.title, shareDescription: t.description, image: HOME_IMAGES[lang], imageAlt: t.ogImageAlt };
	const p = t.pages[page];
	const title = text(p.seoTitle);
	const description = text(p.seoDescription);
	return { ...common, title, description, shareTitle: title, shareDescription: description, image: `${SITE}/og/${page}-${lang}.png?v=${CARD_VERSION}`, imageAlt: t.site.cardAlt(p.card) };
}

/**
 * The page as schema.org data: who offers it, the site, and what this page is
 * (the app with its prices, the questions with their answers, its place in the site).
 * @param {PageKey} page @param {Lang} lang
 * @param {ReadonlyArray<{ hours: number, priceCredits: number }>} plans
 */
export function structuredData(page, lang, plans) {
	const t = texts[lang];
	const meta = pageMeta(page, lang, plans);
	const prices = plans.map((p) => p.priceCredits / 100);
	const app = {
		'@type': 'WebApplication',
		name: 'Paperless anywhere',
		url: `${SITE}/app/`,
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Web',
		inLanguage: lang,
		description: t.seoDescription,
		provider: { '@id': ORG_ID },
		offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: plans.length, url: pageUrl('prices', lang) }
	};
	const graph = [
		{ '@type': 'Organization', '@id': ORG_ID, ...ORGANIZATION },
		{ '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Paperless anywhere', url: pageUrl('home', lang), inLanguage: lang, publisher: { '@id': ORG_ID } }
	];
	if (page === 'home') return { '@context': 'https://schema.org', '@graph': [...graph, app] };
	const word = t.nav[NAV.find((n) => n.page === page)?.word ?? 'faq'];
	graph.push(
		{ '@type': 'WebPage', '@id': meta.url, url: meta.url, name: meta.title, description: meta.description, inLanguage: lang, isPartOf: { '@id': `${SITE}/#site` }, primaryImageOfPage: meta.image },
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Paperless anywhere', item: pageUrl('home', lang) },
				{ '@type': 'ListItem', position: 2, name: word, item: meta.url }
			]
		}
	);
	if (page === 'prices') graph.push({ ...app, offers: plans.map((p) => ({ '@type': 'Offer', name: t.prices.hours(p.hours), price: p.priceCredits / 100, priceCurrency: 'EUR', url: meta.url })) });
	if (page === 'faq')
		graph.push({
			'@type': 'FAQPage',
			inLanguage: lang,
			mainEntity: t.faq.items.map((/** @type {any} */ i) => ({ '@type': 'Question', name: i.q, url: `${meta.url}#${i.id}`, acceptedAnswer: { '@type': 'Answer', text: [i.a, ...(i.tips ?? []), i.after ?? ''].filter(Boolean).join(' ') } }))
		});
	return { '@context': 'https://schema.org', '@graph': graph };
}
