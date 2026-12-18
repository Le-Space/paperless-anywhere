import { expect, test } from '@playwright/test';

const GiB = 1024 ** 2; // in kB
const crn = (name, freeGiB) => ({
	hash: name.padEnd(64, '0'),
	name,
	score: 0.9,
	// Both made-up nodes belong to one made-up operator.
	owner: '0x00000000000000000000000000000000000000c1',
	confidential_support: true,
	system_usage: { active: true, cpu: { count: 8, load_average: { load1: 1 } }, mem: { available_kB: freeGiB * GiB }, disk: { available_kB: 500 * GiB } }
});

const abroad = (page) => page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
const german = (page) => page.addInitScript(() => Object.defineProperty(navigator, 'language', { get: () => 'de-DE' }));

test('the first page says it in one sentence, leads to the app at /app/ and to five pages, in German and English', async ({ page }) => {
	await abroad(page);
	await german(page);

	await page.goto('/');
	// The headline: one sentence with one changing word. Its name holds all three.
	const h1 = page.getByRole('heading', { level: 1 });
	await expect(h1).toHaveAccessibleName('Paperless anywhere läuft ausfallsicher, vertraulich und nach deinem Takt.');
	await expect(h1).not.toHaveAttribute('aria-live');
	await expect(h1.locator('.word')).toHaveText(['ausfallsicher.', 'vertraulich.', 'nach deinem Takt.']);
	await expect(page.locator('.hero .kicker')).toHaveText('Dezentral · vertraulich · nachprüfbar');
	await expect(page).toHaveTitle('Paperless-ngx vertraulich gehostet – Paperless anywhere');
	// Little text: a lead of one sentence and three points of one or two.
	await expect(page.getByTestId('hero-lead')).toHaveText('Dein papierloses Büro mit Paperless-ngx, vertraulich und ausfallsicher betrieben – rund um die Uhr oder nur, wenn du es brauchst.');
	await expect(page.locator('.points h2')).toHaveText(['Ausfallsicher', 'Vertraulich und nachprüfbar', 'Rund um die Uhr oder nach Gebrauch']);
	expect((await page.locator('main').innerText()).trim().split(/\s+/).length).toBeLessThan(160);
	await expect(page.locator('main section')).toHaveCount(1);
	// Each point leads to its page; the claim about confidentiality to what the hardware does not check.
	await expect(page.getByTestId('point-resilience')).toHaveAttribute('href', '/ausfallsicher/');
	await expect(page.getByTestId('point-trust')).toHaveAttribute('href', '/vertraulich/#trust-open');
	await expect(page.getByTestId('point-trust')).toHaveText('Was die Hardware nicht prüft →');
	await expect(page.getByTestId('point-schedule')).toHaveAttribute('href', '/preise/');
	// The price a newcomer wants to know, with the way to all of them and to the questions.
	await expect(page.getByTestId('price-from')).toHaveText('Ab 6,40 € im Monat, Sicherung inklusive.');
	// The page ends with the way into the app, beside the price.
	await expect(page.getByTestId('home-closing-start')).toHaveText('Paperless anywhere starten →');
	await expect(page.getByTestId('home-closing-start')).toHaveAttribute('href', '/app/');
	await expect(page.getByTestId('home-strip').getByRole('link', { name: 'Alle Preise' })).toHaveAttribute('href', '/preise/');
	await expect(page.getByTestId('home-strip').getByRole('link', { name: 'Häufige Fragen' })).toHaveAttribute('href', '/fragen/');
	// The navigation: five pages.
	const nav = page.getByTestId('site-nav');
	await expect(nav.getByRole('link')).toHaveText(['So geht’s', 'Vertraulich', 'Ausfallsicher', 'Preise', 'FAQ']);
	expect(await nav.getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['/so-gehts/', '/vertraulich/', '/ausfallsicher/', '/preise/', '/fragen/']);
	await expect(nav.locator('[aria-current]')).toHaveCount(0);
	await expect(page.getByTestId('footer-pages').getByRole('link')).toHaveText(['So geht’s', 'Vertraulich', 'Ausfallsicher', 'Preise', 'FAQ']);
	// The footer says what a visitor gets before it names the providers.
	await expect(page.locator('footer .built').first()).toHaveText('Deine Dokumente bleiben verschlüsselt, auch während sie verarbeitet werden. Dafür rechnet Paperless anywhere auf Confidential-Knoten von Aleph Cloud und sichert auf Filecoin.');

	await expect(page.getByTestId('footer-terms')).toHaveAttribute('href', 'https://credits.le-space.de/agb');
	await expect(page.getByTestId('footer-withdrawal')).toHaveText('Widerrufsbelehrung');
	await expect(page.getByRole('link', { name: 'Impressum' })).toHaveAttribute('href', 'https://le-space.de/#impressum');
	await expect(page.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute('href', 'https://credits.le-space.de/datenschutz');
	// Brand: the product is "Paperless anywhere"; Paperless-ngx is the software,
	// linked at its first mention (the lead), with the notice in the footer.
	await expect(page.getByTestId('brand')).toContainText('Paperless anywhere');
	await expect(page.getByTestId('brand').getByRole('link')).toHaveCount(0);
	await expect(page.getByTestId('hero-lead').getByRole('link', { name: 'Paperless-ngx' })).toHaveAttribute('href', 'https://github.com/paperless-ngx/paperless-ngx');
	const notice = 'Paperless-ngx ist ein unabhängiges Open-Source-Projekt (GPL-3.0). Paperless anywhere ist ein Angebot von Le Space, nicht mit dem Projekt verbunden und wird von ihm weder unterstützt noch gesponsert.';
	await expect(page.getByTestId('footer-disclaimer')).toContainText(notice);
	await expect(page.getByRole('link', { name: 'Paperless anywhere starten' }).first()).toHaveAttribute('href', '/app/');
	await expect(page.getByTestId('footer-source')).toHaveText('Quelltext von Paperless anywhere auf GitHub');
	await expect(page.getByTestId('footer-source')).toHaveAttribute('href', 'https://github.com/Le-Space/paperless-anywhere');

	// English has its own address; the language links are real links.
	await expect(page.getByTestId('lang-de')).toHaveAttribute('aria-current', 'page');
	await expect(page.getByTestId('lang-en')).toHaveAttribute('href', '/en/');
	await page.getByTestId('lang-en').click();
	await expect(page).toHaveURL(/\/en\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Paperless anywhere runs resilient, confidential and on your schedule.');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByTestId('lang-de')).toHaveAttribute('href', '/');
	await expect(page.locator('.hero .hint')).toHaveText('With a passkey, no account.');
	await expect(page.getByTestId('price-from')).toHaveText('From €6.40 a month, backup included.');
	await expect(page.getByTestId('footer-source')).toHaveText('Paperless anywhere’s source code on GitHub');
	await expect(page.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', 'https://credits.le-space.de/datenschutz');
	// The pages stay English, and each language link leads to the same page in the other language.
	await page.getByTestId('site-nav').getByRole('link', { name: 'Prices' }).click();
	await expect(page).toHaveURL(/\/en\/prices\/$/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByTestId('site-nav').locator('[aria-current="page"]')).toHaveText('Prices');
	await expect(page.getByTestId('lang-de')).toHaveAttribute('href', '/preise/');
	// From a sub-page the name is the way home, and a small button the way into the app.
	await expect(page.getByTestId('header-start')).toHaveAttribute('href', '/app/');
	await page.getByTestId('logo-home').click();
	await expect(page).toHaveURL(/\/en\/$/);
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Paperless anywhere runs resilient, confidential and on your schedule.');

	await page.getByRole('link', { name: /Open the app/ }).first().click();
	await expect(page).toHaveURL(/\/app\/$/);
	await expect(page).toHaveTitle('Paperless anywhere');
	await expect(page.getByTestId('state')).toHaveText('new');
	// The app links its own source in its header and its footer.
	await expect(page.getByTestId('footer-source')).toHaveAttribute('href', 'https://github.com/Le-Space/paperless-anywhere');
	await expect(page.getByTestId('footer-source')).toBeVisible();
	await expect(page.getByTestId('header-source')).toHaveAttribute('target', '_blank');
	await expect(page.getByTestId('header-source')).toHaveAccessibleName(/Paperless anywhere/);
});

test('on a phone the pages are in a menu that opens without JavaScript, and nothing is wider than the phone', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, locale: 'de-DE', viewport: { width: 375, height: 812 } });
	const page = await context.newPage();
	for (const path of ['/', '/vertraulich/', '/en/faq/']) {
		await page.goto(path);
		await expect(page.getByTestId('site-nav')).toBeHidden();
		const menu = page.getByTestId('site-menu');
		await expect(menu.getByRole('link').first()).toBeHidden();
		await menu.locator('summary').click();
		await expect(menu.getByRole('navigation').getByRole('link')).toHaveCount(7);
		await expect(menu.getByRole('link').first()).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
	}
	// From the menu to a page, and to the same page in the other language.
	await page.goto('/');
	await page.getByTestId('site-menu').locator('summary').click();
	await page.getByTestId('site-menu').getByRole('link', { name: 'Preise' }).click();
	await expect(page).toHaveURL(/\/preise\/$/);
	await page.getByTestId('site-menu').locator('summary').click();
	await expect(page.getByTestId('site-menu').locator('[aria-current="page"]').first()).toHaveText('Preise');
	await page.getByTestId('menu-lang-en').click();
	await expect(page).toHaveURL(/\/en\/prices\/$/);
	await context.close();
});

test('a link to a section of the former single page arrives on the page that has it now', async ({ page, browser }) => {
	await abroad(page);
	for (const [old, now] of [
		['/#faq', /\/fragen\/$/],
		['/en/#faq', /\/en\/faq\/$/],
		['/#prices', /\/preise\/$/],
		['/en/#prices', /\/en\/prices\/$/],
		['/#how', /\/so-gehts\/$/],
		['/#nodes', /\/ausfallsicher\/$/],
		['/en/#proof', /\/en\/resilience\/#proof$/],
		['/#hilfe', /\/fragen\/#hilfe$/],
		['/en/#security', /\/en\/faq\/#security$/],
		['/#trust-secrets', /\/vertraulich\/#trust-secrets$/]
	]) {
		await page.goto(old);
		await expect(page, old).toHaveURL(now);
	}
	// The folded part the link names is open on arrival.
	await expect(page.locator('details#trust-secrets')).toHaveAttribute('open', '');
	// The old address is replaced, not added: one step back leaves the site's first page behind too.
	await page.goto('/app/');
	await page.goto('/#prices');
	await expect(page).toHaveURL(/\/preise\/$/);
	await page.goBack();
	await expect(page).toHaveURL(/\/app\/$/);
	// A change of the anchor while on the first page is followed too.
	await page.goto('/');
	await page.evaluate(() => (location.hash = '#faq'));
	await expect(page).toHaveURL(/\/fragen\/$/);

	// Without scripts the first page still has something by that name: the link onward.
	const context = await browser.newContext({ javaScriptEnabled: false });
	const plain = await context.newPage();
	await plain.goto('/#prices');
	await expect(plain).toHaveURL(/\/#prices$/);
	await expect(plain.locator('#prices')).toBeInViewport();
	await expect(plain.locator('a#faq')).toHaveAttribute('href', '/fragen/');
	await expect(plain.locator('#trust').getByRole('link')).toHaveAttribute('href', '/vertraulich/#trust-open');
	await context.close();
});

test('search engines find a robots.txt, a sitemap with every page in both languages, and leave the app out', async ({ request }) => {
	const robots = await (await request.get('/robots.txt')).text();
	expect(robots).toContain('Sitemap: https://paperless.le-space.de/sitemap.xml');
	const res = await request.get('/sitemap.xml');
	expect(res.headers()['content-type']).toContain('xml');
	const sitemap = await res.text();
	const pages = ['', 'en/', 'so-gehts/', 'en/how-it-works/', 'vertraulich/', 'en/confidential/', 'ausfallsicher/', 'en/resilience/', 'preise/', 'en/prices/', 'fragen/', 'en/faq/', 'lizenzen/'];
	for (const path of pages) expect(sitemap).toContain(`<loc>https://paperless.le-space.de/${path}</loc>`);
	expect(sitemap.match(/<loc>/g)).toHaveLength(pages.length);
	expect(sitemap).toContain('hreflang="en" href="https://paperless.le-space.de/en/"');
	expect(sitemap).toContain('hreflang="de" href="https://paperless.le-space.de/preise/"');
	expect(sitemap).toContain('hreflang="en" href="https://paperless.le-space.de/en/prices/"');
	expect(sitemap).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
	// Every address the sitemap names is a page of this build.
	for (const path of pages) expect((await request.get(`/${path}`)).ok(), path).toBe(true);
	const app = await (await request.get('/app/')).text();
	expect(app).toContain('<meta name="robots" content="noindex" />');
	const home = await (await request.get('/')).text();
	expect(home).not.toContain('noindex');
	expect(home).toContain('name="robots" content="index, follow, max-image-preview:large, max-snippet:-1"');
	const licences = await (await request.get('/lizenzen/')).text();
	for (const tag of ['og:image', 'twitter:card', 'twitter:image']) expect(licences).toMatch(new RegExp(`(property|name)="${tag}"`));
});

test('link previews find title, description and image in the HTML itself, without scripts', async ({ request }) => {
	const html = await (await request.get('/')).text();
	expect(html).toContain('<title>Paperless-ngx vertraulich gehostet – Paperless anywhere</title>');
	for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:site_name', 'twitter:card', 'twitter:site', 'twitter:image']) expect(html).toMatch(new RegExp(`(property|name)="${tag}"`));
	expect(html).toContain('content="https://paperless.le-space.de/og.png?v=4"');
	expect(html).toContain('rel="manifest"');
	expect(html).toContain('rel="apple-touch-icon"');
	expect(html).toContain('Paperless anywhere läuft ausfallsicher, vertraulich und nach deinem Takt.');
	const image = await request.get('/og.png');
	expect(image.ok()).toBe(true);
	expect(image.headers()['content-type']).toContain('image/png');
	expect((await request.get('/og-en.png')).headers()['content-type']).toContain('image/png');

	const manifest = await (await request.get('/manifest.webmanifest')).json();
	expect(manifest.name).toBe('Paperless anywhere');
	expect(manifest.short_name).toBe('Paperless anywhere');
	for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
	// The English page links the English manifest (e2e/install.spec.js has the rest).
	expect(await (await request.get('/en/')).text()).toContain('manifest.en.webmanifest');
});

test('the headline changes one word without moving the page, three times, and stands still for reduced motion', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.addInitScript(() => Object.defineProperty(navigator, 'language', { get: () => 'de-DE' }));
	await page.goto('/');
	const words = page.locator('h1 .word');
	const look = () => words.evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return { name: c.animationName, turns: c.animationIterationCount, opacity: Number(c.opacity) }; }));
	// Three turns each, then it stops.
	expect((await look()).map((w) => [w.name === 'none', w.turns])).toEqual([[false, '3'], [false, '3'], [false, '3']]);
	// All three words share one cell: its size is the largest word's, whichever shows.
	const boxes = await words.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }));
	expect(new Set(boxes.map(String)).size).toBe(1);
	const slot = await page.locator('h1 .swap').evaluate((e) => e.getBoundingClientRect().width);
	for (const w of await words.evaluateAll((els) => els.map((e) => e.scrollWidth))) expect(Math.ceil(slot) + 1).toBeGreaterThanOrEqual(w);
	const leadTop = () => page.locator('.hero .lead').evaluate((e) => Math.round(e.getBoundingClientRect().top));
	const before = await leadTop();
	// The second word's turn comes after three seconds; the lead has not moved.
	await expect.poll(async () => (await look())[1].opacity, { timeout: 8000 }).toBeGreaterThan(0.9);
	expect((await look())[0].opacity).toBeLessThan(0.1);
	expect(await leadTop()).toBe(before);

	// With reduced motion nothing moves: the first word stands from the start.
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload();
	expect(await look()).toEqual([{ name: 'none', turns: '1', opacity: 1 }, { name: 'none', turns: '1', opacity: 0 }, { name: 'none', turns: '1', opacity: 0 }]);
});

// A shared link shows the preview of the page and language it points to:
// crawlers and the previews of X, LinkedIn and Telegram run no scripts, so
// each address carries its own title, description and image in the HTML itself.
const SITE = 'https://paperless.le-space.de';
const HOME = {
	de: { title: 'Paperless anywhere – ausfallsicher, vertraulich, nach deinem Takt', description: /^Paperless anywhere läuft ausfallsicher/, image: `${SITE}/og.png?v=4`, alt: /ein Angebot von Le Space/, h1: 'Paperless anywhere läuft ausfallsicher, vertraulich und nach deinem Takt.' },
	en: { title: 'Paperless anywhere – resilient, confidential, on your schedule', description: /^Paperless anywhere runs resilient/, image: `${SITE}/og-en.png?v=1`, alt: /offered by Le Space: Resilient\./, h1: 'Paperless anywhere runs resilient, confidential and on your schedule.' }
};
const PAGES = [
	{ page: 'home', de: '/', en: '/en/', seoTitle: { de: 'Paperless-ngx vertraulich gehostet – Paperless anywhere', en: 'Confidential Paperless-ngx hosting – Paperless anywhere' }, seoDescription: { de: /^Paperless-ngx in einer Confidential VM/, en: /^Paperless-ngx in a confidential VM/ }, types: ['Organization', 'WebSite', 'WebApplication'] },
	{ page: 'how', de: '/so-gehts/', en: '/en/how-it-works/', seoTitle: { de: 'So funktioniert Paperless anywhere – Paperless-ngx starten', en: 'How Paperless anywhere works – start Paperless-ngx' }, seoDescription: { de: /^In vier Schritten zum papierlosen Büro/, en: /^Four steps to your paperless office/ }, h1: { de: 'So geht’s', en: 'How it works' }, alt: { de: /In vier Schritten zum papierlosen Büro\.$/, en: /Four steps to your paperless office\.$/ }, types: ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList'] },
	{ page: 'confidential', de: '/vertraulich/', en: '/en/confidential/', seoTitle: { de: 'Vertrauliches Paperless-ngx-Hosting, das du nachprüfen kannst', en: 'Confidential Paperless-ngx hosting you can verify' }, seoDescription: { de: /^Paperless-ngx in einer Confidential VM \(AMD SEV-SNP\)/, en: /^Paperless-ngx in a confidential VM \(AMD SEV-SNP\)/ }, h1: { de: 'Vertraulich und nachprüfbar', en: 'Confidential and checkable' }, alt: { de: /Nachprüfen ist besser\.$/, en: /Don’t trust\. Verify\.$/ }, types: ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList'] },
	{ page: 'resilient', de: '/ausfallsicher/', en: '/en/resilience/', seoTitle: { de: 'Ausfallsicheres Paperless-ngx: Knoten mehrerer Betreiber', en: 'Resilient Paperless-ngx: nodes of several operators' }, seoDescription: { de: /^Kein einzelnes Rechenzentrum/, en: /^No single data centre/ }, h1: { de: 'Ausfallsicher: kein einzelnes Rechenzentrum', en: 'Resilient: no single data centre' }, alt: { de: /Kein einzelnes Rechenzentrum\.$/, en: /No single data centre\.$/ }, types: ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList'] },
	{ page: 'prices', de: '/preise/', en: '/en/prices/', seoTitle: { de: 'Preise: Paperless-ngx gehostet ab 6,40 € im Monat', en: 'Prices: hosted Paperless-ngx from €6.40 a month' }, seoDescription: { de: /^Monatspakete ab 6,40\s€: Stundenpaket oder Dauerbetrieb/, en: /^Monthly packages from €6\.40: a package of hours/ }, h1: { de: 'Preise', en: 'Prices' }, alt: { de: /Monatspakete, Sicherung inklusive\.$/, en: /Monthly packages, backup included\.$/ }, types: ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList', 'WebApplication'] },
	{ page: 'faq', de: '/fragen/', en: '/en/faq/', seoTitle: { de: 'Häufige Fragen und Hilfe – Paperless anywhere', en: 'Questions and help – Paperless anywhere' }, seoDescription: { de: /^Antworten zu Konto und Passkey/, en: /^Answers on account and passkey/ }, h1: { de: 'Häufige Fragen', en: 'Frequently asked questions' }, alt: { de: /Häufige Fragen und Hilfe\.$/, en: /Questions and help\.$/ }, types: ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList', 'FAQPage'] }
];
for (const p of PAGES) {
	for (const lang of /** @type {const} */ (['de', 'en'])) {
		const path = p[lang];
		test(`without JavaScript, ${path} carries its own language in title, description and preview`, async ({ browser, request }) => {
			const context = await browser.newContext({ javaScriptEnabled: false, locale: 'fr-FR' });
			const page = await context.newPage();
			await page.goto(path);
			const meta = (key) => page.locator(`meta[property="${key}"], meta[name="${key}"]`);
			const url = `${SITE}${path}`;
			const home = p.page === 'home';
			const nbsp = (/** @type {string} */ s) => s.replace(/ /g, ' ');
			await expect(page.locator('html')).toHaveAttribute('lang', lang);
			// Search engines get the words people search for.
			await expect(page).toHaveTitle(p.seoTitle[lang]);
			const title = nbsp(await page.title());
			expect(title.length, 'a title a search result shows whole').toBeLessThanOrEqual(62);
			await expect(meta('description')).toHaveAttribute('content', p.seoDescription[lang]);
			const description = nbsp((await meta('description').getAttribute('content')) ?? '');
			expect(description.length).toBeLessThanOrEqual(160);
			await expect(meta('robots')).toHaveAttribute('content', /^index, follow/);
			await expect(meta('author')).toHaveAttribute('content', 'Le Space');
			// Open Graph, for LinkedIn, Telegram and the rest: the first page shows the tagline, a sub-page what it is about.
			const shareTitle = home ? HOME[lang].title : title;
			expect(nbsp((await meta('og:title').getAttribute('content')) ?? '')).toBe(shareTitle);
			if (home) await expect(meta('og:description')).toHaveAttribute('content', HOME[lang].description);
			else expect(nbsp((await meta('og:description').getAttribute('content')) ?? '')).toBe(description);
			await expect(meta('og:type')).toHaveAttribute('content', 'website');
			await expect(meta('og:site_name')).toHaveAttribute('content', 'Paperless anywhere');
			await expect(meta('og:url')).toHaveAttribute('content', url);
			await expect(meta('og:locale')).toHaveAttribute('content', lang === 'de' ? 'de_DE' : 'en_GB');
			await expect(meta('og:locale:alternate')).toHaveAttribute('content', lang === 'de' ? 'en_GB' : 'de_DE');
			// One image per page and language, 1200 × 630, at an absolute https address.
			const image = home ? HOME[lang].image : `${SITE}/og/${p.page}-${lang}.png?v=1`;
			await expect(meta('og:image')).toHaveAttribute('content', image);
			await expect(meta('og:image:secure_url')).toHaveAttribute('content', image);
			await expect(meta('og:image:type')).toHaveAttribute('content', 'image/png');
			await expect(meta('og:image:width')).toHaveAttribute('content', '1200');
			await expect(meta('og:image:height')).toHaveAttribute('content', '630');
			await expect(meta('og:image:alt')).toHaveAttribute('content', home ? HOME[lang].alt : p.alt[lang]);
			const file = await request.get(image.replace(SITE, '').replace(/\?.*$/, ''));
			expect(file.headers()['content-type']).toContain('image/png');
			const png = await file.body();
			expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
			expect(png.length, 'small enough for every preview').toBeLessThan(300_000);
			// X: the large card, with Le Space's account.
			await expect(meta('twitter:card')).toHaveAttribute('content', 'summary_large_image');
			await expect(meta('twitter:site')).toHaveAttribute('content', '@le_space_de');
			expect(nbsp((await meta('twitter:title').getAttribute('content')) ?? '')).toBe(shareTitle);
			await expect(meta('twitter:description')).toHaveAttribute('content', (await meta('og:description').getAttribute('content')) ?? '');
			await expect(meta('twitter:image')).toHaveAttribute('content', image);
			await expect(meta('twitter:image:alt')).toHaveAttribute('content', home ? HOME[lang].alt : p.alt[lang]);
			// Each tag once.
			for (const key of ['description', 'robots', 'og:title', 'og:description', 'og:image', 'og:url', 'twitter:card', 'twitter:image']) await expect(meta(key), key).toHaveCount(1);
			// The page's own address, and its counterpart in the other language.
			await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
			await expect(page.locator('link[rel="alternate"][hreflang="de"]')).toHaveAttribute('href', `${SITE}${p.de}`);
			await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `${SITE}${p.en}`);
			await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `${SITE}${p.de}`);
			// Structured data in the HTML itself: who offers it, the site, and what this page is.
			const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
			const graph = ld['@graph'];
			expect(graph.map((n) => n['@type'])).toEqual(p.types);
			const app = graph.find((n) => n['@type'] === 'WebApplication');
			if (home) expect(app.offers).toMatchObject({ '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: 6.4, highPrice: 90.5, offerCount: 3 });
			if (!home) {
				expect(graph.find((n) => n['@type'] === 'WebPage')).toMatchObject({ url, inLanguage: lang });
				const crumbs = graph.find((n) => n['@type'] === 'BreadcrumbList').itemListElement;
				expect(crumbs.map((c) => c.item)).toEqual([`${SITE}${lang === 'de' ? '/' : '/en/'}`, url]);
			}
			if (p.page === 'prices') expect(app.offers.map((o) => o.price)).toEqual([6.4, 16.4, 90.5]);
			if (p.page === 'faq') {
				const faq = graph.find((n) => n['@type'] === 'FAQPage');
				expect(faq.inLanguage).toBe(lang);
				expect(faq.mainEntity).toHaveLength(14);
				expect(faq.mainEntity[0].name).toBe(lang === 'de' ? 'Gehört Paperless anywhere zum Projekt Paperless-ngx?' : 'Is Paperless anywhere part of the Paperless-ngx project?');
				expect(faq.mainEntity[0].url).toBe(`${url}#ngx-project`);
				expect(faq.mainEntity.every((q) => q.acceptedAnswer.text.length > 20)).toBe(true);
			}
			// The page itself is in that language too, whatever the browser's is: one heading, the links of both languages.
			await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
			if (home) await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(HOME[lang].h1);
			else await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.h1[lang]);
			await expect(page.getByTestId('lang-de')).toHaveAttribute('href', p.de);
			await expect(page.getByTestId('lang-en')).toHaveAttribute('href', p.en);
			if (!home) await expect(page.getByTestId('site-nav').locator('[aria-current="page"]')).toHaveCount(1);
			await context.close();
		});
	}
}

test('/en without the slash reaches the English page, and the way back from the app and the licence page keeps the language', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/en');
	await expect(page).toHaveURL(/\/en\/$/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await page.getByRole('link', { name: 'Licences' }).first().click();
	await expect(page).toHaveURL(/\/lizenzen\/$/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await page.locator('a.brand').click();
	await expect(page).toHaveURL(/\/en\/$/);
	await page.goto('/app/');
	await expect(page.getByTestId('logo-home').first()).toHaveAttribute('href', '/en/');
	// A sub-page without the slash reaches the page too.
	await page.goto('/preise');
	await expect(page).toHaveURL(/\/preise\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Preise');
	await page.goto('/en/faq');
	await expect(page).toHaveURL(/\/en\/faq\/$/);
});

test('the footer ends like every Le Space site: contact, OpenPGP key, accounts in order, signature', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	for (const [path, made, key, home] of /** @type {const} */ ([
		['/', 'Gebaut mit', 'OpenPGP-Schlüssel', 'https://le-space.de/de/'],
		['/en/', 'Made with', 'OpenPGP key', 'https://le-space.de/'],
		['/preise/', 'Gebaut mit', 'OpenPGP-Schlüssel', 'https://le-space.de/de/'],
		['/en/faq/', 'Made with', 'OpenPGP key', 'https://le-space.de/']
	])) {
		await page.goto(path);
		const contact = page.getByTestId('footer-contact');
		await expect(contact.getByRole('link', { name: 'info@le-space.de' })).toHaveAttribute('href', 'mailto:info@le-space.de');
		await expect(page.getByTestId('footer-pgp')).toHaveText(`${key} 5C80 6D5F 74B5 2B33`);
		await expect(page.getByTestId('footer-pgp')).toHaveAttribute('href', 'https://le-space.de/openpgp/info-le-space-de.asc');
		await expect(page.getByTestId('footer-pgp')).toHaveAttribute('title', /D34D EC8E 718A BDD8 E3FC 73F1 5C80 6D5F 74B5 2B33$/);
		const accounts = await page.getByTestId('footer-socials').getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('aria-label')));
		expect(accounts).toEqual(['Telegram', 'GitHub', 'X', 'Bluesky']);
		const signature = page.getByTestId('footer-signature');
		await expect(signature).toContainText(made);
		await expect(signature.getByRole('link', { name: 'Le Space', exact: true })).toHaveAttribute('href', home);
		await expect(page.getByTestId('footer-company')).toHaveText(/^© \d{4} Le Space UG \(haftungsbeschränkt\)$/);
	}
	await page.setViewportSize({ width: 375, height: 800 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('the footers of the site\'s pages and of /lizenzen/ name the build: release, time in UTC, commit, in the delivered HTML', async ({ page, request }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	const version = process.env.PAPERLESS_VERSION || 'dev';
	for (const [path, date, label] of /** @type {const} */ ([
		['/', /^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} UTC$/, 'Stand dieser Seite:'],
		['/en/', /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} UTC$/, 'This page’s build:'],
		['/vertraulich/', /^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} UTC$/, 'Stand dieser Seite:'],
		['/en/resilience/', /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} UTC$/, 'This page’s build:'],
		['/lizenzen/', /^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} UTC$/, 'Stand dieser Seite:']
	])) {
		// Prerendered: the line is in the HTML itself, before any script runs.
		const html = await (await request.get(path)).text();
		expect(html, path).toContain('data-testid="landing-build"');
		expect(html, path).toMatch(/data-testid="landing-build-time"[^>]*>\d{2}[./]\d{2}[./]\d{4}, \d{2}:\d{2} UTC</);
		expect(html, path).toMatch(/href="https:\/\/github\.com\/Le-Space\/paperless-anywhere\/commit\/[0-9a-f]{7}"/);

		// The licence page is one address for both languages and shows the one chosen before.
		if (path === '/lizenzen/') await page.addInitScript(() => localStorage.setItem('paperless-lang', 'de'));
		await page.goto(path);
		const build = page.getByTestId('landing-build');
		await expect(build).toContainText(label);
		await expect(build.getByTestId('landing-build-version')).toHaveText(version);
		// A release links its page on GitHub; a build without one says "dev" and links nothing.
		if (version === 'dev') await expect(build.getByRole('link', { name: 'dev' })).toHaveCount(0);
		else await expect(build.getByTestId('landing-build-version')).toHaveAttribute('href', `https://github.com/Le-Space/paperless-anywhere/releases/tag/${version}`);
		await expect(build.getByTestId('landing-build-time')).toHaveText(date);
		await expect(build.getByTestId('landing-build-time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
		await expect(build.getByTestId('landing-build-commit')).toHaveText(/^[0-9a-f]{7}$/);
		await expect(build.getByTestId('landing-build-commit')).toHaveAttribute('href', /\/commit\/[0-9a-f]{7}$/);
	}
	// The licence page follows the language chosen: its build line too.
	await page.getByRole('button', { name: 'EN' }).click();
	await expect(page.getByTestId('landing-build')).toContainText('This page’s build:');
	await expect(page.getByTestId('landing-build-time')).toHaveText(/^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} UTC$/);
	// No message from the browser about the page's content policy or a mismatch of the prerendered text.
	const complaints = [];
	page.on('console', (m) => /Content Security Policy|hydration/i.test(m.text()) && complaints.push(m.text()));
	for (const path of ['/', '/en/', '/so-gehts/', '/en/confidential/', '/ausfallsicher/', '/en/prices/', '/fragen/']) {
		await page.goto(path);
		await expect(page.getByTestId('landing-build')).toBeVisible();
	}
	expect(complaints).toEqual([]);
});
