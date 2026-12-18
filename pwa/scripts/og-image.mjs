// Renders scripts/og-image.html to the images link previews show (1200×630):
// static/og.png and static/og-en.png for the first page, and one per sub-page
// and language in static/og/, with that page's line from the catalogue
// (texts.pages.<page>.card). Run again after changing the HTML or a line.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { texts } from '../src/lib/landing/i18n.js';

const html = new URL('./og-image.html', import.meta.url);
// The HTML holds the German text of the first page; everything else is put in.
const FRAME = {
	de: { tag: 'Paperless-ngx in vertraulichen VMs · ein Angebot von Le Space', cta: 'Paperless anywhere starten →', sub: 'ohne Konto · paperless.le-space.de' },
	en: { tag: 'Paperless-ngx in confidential VMs · offered by Le Space', cta: 'Open the app →', sub: 'no account · paperless.le-space.de' }
};
const IMAGES = [
	{ file: 'og.png', lang: 'de', text: null },
	{ file: 'og-en.png', lang: 'en', text: { ...FRAME.en, h1: 'Resilient. Confidential. On your schedule.' } },
	...['de', 'en'].flatMap((lang) => Object.entries(texts[lang].pages).map(([page, p]) => ({ file: `og/${page}-${lang}.png`, lang, text: { ...FRAME[lang], h1: p.card } })))
];
mkdirSync(fileURLToPath(new URL('../static/og/', import.meta.url)), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const { file, lang, text } of IMAGES) {
	const out = fileURLToPath(new URL(`../static/${file}`, import.meta.url));
	await page.goto(html.href);
	if (text) {
		await page.evaluate(({ t, lang }) => {
			document.documentElement.lang = lang;
			for (const [selector, value] of [['.tag', t.tag], ['h1', t.h1], ['.cta', t.cta], ['.sub', t.sub]]) {
				const el = document.querySelector(selector);
				if (!el) throw new Error(`og-image.html has no ${selector}`);
				el.textContent = value;
			}
		}, { t: text, lang });
	}
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: out });
	console.log(`wrote ${out}`);
}
await browser.close();
