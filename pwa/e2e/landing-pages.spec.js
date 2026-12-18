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

// The sub-pages: what was one long page is five, each with the content it had.

test('"So geht’s" has the four steps, what Paperless-ngx is and who it is for', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/so-gehts/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('So geht’s');
	await expect(page.locator('#how .steps h2')).toHaveText(['Tresor anlegen', 'Starten', 'Arbeiten', 'Sichern und beenden']);
	await expect(page.locator('#how')).toContainText('fragt der Zahlungsdienst Stripe nach einer E-Mail-Adresse');
	await expect(page.locator('#paperless-ngx h2')).toHaveText('Was ist Paperless-ngx?');
	await expect(page.getByTestId('ngx-features').locator('h3')).toHaveText(['Hineingeben', 'Ordnet von selbst', 'Findet in Sekunden', 'Holt Post aus dem Postfach']);
	await expect(page.locator('#paperless-ngx').getByRole('link', { name: 'Paperless-ngx auf GitHub' })).toHaveAttribute('href', 'https://github.com/paperless-ngx/paperless-ngx');
	const notice = 'Paperless-ngx ist ein unabhängiges Open-Source-Projekt (GPL-3.0). Paperless anywhere ist ein Angebot von Le Space, nicht mit dem Projekt verbunden und wird von ihm weder unterstützt noch gesponsert.';
	await expect(page.getByTestId('ngx-disclaimer')).toHaveText(notice);
	await expect(page.getByTestId('footer-disclaimer')).toContainText(notice);
	// Who it is for.
	await expect(page.locator('#audience .lead')).toHaveText('Für alle, die ihr Dokumentenarchiv nicht einem einzelnen Rechenzentrum anvertrauen wollen:');
	await expect(page.getByTestId('audience').locator('li strong')).toHaveText(['Wer nicht vom Ausfall eines Hosters oder Speicheranbieters abhängen will:', 'Wem die Vertraulichkeit seiner Dokumente wichtig ist:', 'Unternehmen, die ihr Archiv rund um die Uhr brauchen:', 'Selbstständige und kleine Firmen, die es nur ab und zu brauchen:']);
	await expect(page.getByTestId('audience')).toContainText('Was die Hardware dabei nicht prüft, steht unter „Nachprüfbar“.');
	await expect(page.getByTestId('audience')).toContainText('in etwa einer Viertelstunde bereit');
	if (process.env.SHOTS) await page.locator('#audience').screenshot({ path: `${process.env.SHOTS}/audience.png` });
	// What is on the page, the questions that belong to it, and the way into the app.
	expect(await page.getByTestId('page-toc').getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['#how', '#paperless-ngx', '#audience']);
	await expect(page.getByTestId('related-questions').getByRole('link')).toHaveText(['Was ist Paperless-ngx?', 'Brauche ich ein Konto?', 'Ich habe einen Gutschein. Wie löse ich ihn ein?']);
	await expect(page.getByTestId('related-questions').getByRole('link').first()).toHaveAttribute('href', '/fragen/#what-is-ngx');
	await expect(page.getByTestId('closing-start')).toHaveAttribute('href', '/app/');

	await page.goto('/en/how-it-works/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('How it works');
	await expect(page.locator('#paperless-ngx h2')).toHaveText('What is Paperless-ngx?');
	await expect(page.getByTestId('ngx-disclaimer')).toHaveText('Paperless-ngx is an independent open source project (GPL-3.0). Paperless anywhere is offered by Le Space, is not affiliated with the project and is neither endorsed nor sponsored by it.');
	await expect(page.getByTestId('related-questions').getByRole('link').first()).toHaveAttribute('href', '/en/faq/#what-is-ngx');
});

test('"Ausfallsicher" shows the nodes with live numbers, without claiming more than is true', async ({ page }) => {
	await page.context().route(/https:\/\/crns-list\.aleph\.sh\/.*/, (route) =>
		route.fulfill({ json: { crns: [crn('Wolkenfabrik Node', 16), crn('Stromwerk Test Node', 2), { ...crn('Plain Node', 16), confidential_support: false }] } })
	);
	// The storage providers come from a Filecoin RPC; not part of this test.
	await page.context().route(/filecoin|glif|chain\.love/, (route) => route.abort());
	await page.goto('/ausfallsicher/');
	await expect(page.locator('#nodes')).toContainText('2 TEE-Knoten, 1 davon mit Platz');
	await expect(page.locator('#nodes h1')).toHaveText('Ausfallsicher: kein einzelnes Rechenzentrum');
	await expect(page.getByTestId('nodes-resilience')).toHaveText(/^2 Confidential-Knoten von 1 Betreiber/);
	await expect(page.getByTestId('nodes-depends')).toContainText('Was noch an Le Space hängt');
	await expect(page.locator('#storage h2')).toHaveText('Sicherungen, wo du willst');
	await expect(page.getByTestId('related-questions').getByRole('link')).toHaveCount(4);
});

test('"Preise" shows the packages with what a consumer has to see: the end price and the terms', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/preise/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Preise');
	await expect(page.getByTestId('prices-vat')).toHaveText('Alle Preise inkl. 19 % USt.');
	const legal = page.getByTestId('prices-legal');
	await expect(legal.getByRole('link', { name: 'AGB' })).toHaveAttribute('href', 'https://credits.le-space.de/agb');
	await expect(legal.getByRole('link', { name: 'Widerrufsbelehrung' })).toHaveAttribute('href', 'https://credits.le-space.de/agb');
	await expect(page.getByTestId('footer-terms')).toHaveAttribute('href', 'https://credits.le-space.de/agb');
	await expect(page.getByTestId('footer-withdrawal')).toHaveText('Widerrufsbelehrung');
	await expect(page.locator('#prices .lead')).toHaveText('Wähle ein Monatspaket: Dauerbetrieb rund um die Uhr, oder die Stunden, die du im Monat brauchst.');
	await expect(page.locator('#prices .price')).toHaveText(['6,40 €', '16,40 €', '90,50 €']);
	await expect(page.getByTestId('prices-plan-backup')).toHaveText(['Sicherung inklusive', 'Sicherung inklusive', 'Sicherung inklusive']);
	await expect(page.locator('#prices')).toContainText('Dauerbetrieb, rund um die Uhr');
	// The package holds the documents' room, and the backup with it.
	await expect(page.getByTestId('prices-included')).toHaveText('In jedem Paket enthalten: bis 8 GB Dokumente und der Bau deines eigenen Images.');
	await expect(page.getByTestId('prices-backup')).toContainText('Die verschlüsselte Sicherung in drei Kopien bei drei unabhängigen Anbietern in Europa (EU, Großbritannien, Schweiz) ist in jedem Paket enthalten.');
	await expect(page.locator('#prices')).not.toContainText('1,50');
	await expect(page.getByTestId('prices-backup')).not.toContainText('Guthaben');
	await expect(page.getByTestId('prices-backup')).toContainText('damit deine Dokumente nach einem Stopp zurückkommen');
	await expect(page.getByTestId('prices-backup-year')).toContainText('Ohne Paket kannst du deine Sicherungen für einmalig 18 € ein Jahr aufbewahren lassen.');
	await expect(page.getByTestId('prices-backup-total')).toHaveCount(0);
	await expect(page.getByTestId('prices-backup-after')).toContainText('mindestens 30 Tage abrufbar');
	await expect(page.locator('main')).not.toContainText('Sicherungen in drei Kopien.');
	await expect(page.getByTestId('related-questions').getByRole('link')).toHaveCount(5);
	await expect(page.getByTestId('related-questions').getByRole('link', { name: 'Was kostet es, wenn Paperless anywhere nicht läuft?' })).toHaveAttribute('href', '/fragen/#cost-idle');

	await page.goto('/en/prices/');
	await expect(page.locator('#prices .price')).toHaveText(['€6.40', '€16.40', '€90.50']);
	await expect(page.getByTestId('prices-vat')).toHaveText('All prices include 19% VAT.');
});

test('"Vertraulich" has the image of one\'s own after the story of who holds which key', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/vertraulich/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vertraulich und nachprüfbar');
	// The claim never stands alone: the way to what the hardware does not check is beside it.
	await expect(page.getByTestId('intro-open')).toHaveAttribute('href', '#trust-open');
	await expect(page.locator('#tee h2')).toHaveText('Was ist ein TEE?');
	await expect(page.locator('#tee .cards h3')).toHaveText(['Vom Prozessor verschlüsselt', 'Der Betreiber liest nicht mit', 'Erst prüfen, dann entsperren']);
	// An image of one's own: four steps, and who knows the passphrase.
	// In the app now: the section says so, and still comes after the public image's story.
	await expect(page.getByTestId('own-image-status')).toHaveText('In der App');
	await expect(page.locator('#image')).not.toContainText('In Vorbereitung');
	expect(await page.evaluate(() => document.querySelector('#trust').compareDocumentPosition(document.querySelector('#image')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
	// Sold first: what it gives, and the way into the app; how it works in a fold.
	await expect(page.getByTestId('own-image-benefits').locator('h3')).toHaveText(['Ein Schlüssel nur für dich', 'Nachgeprüft statt vertraut', 'In etwa 15 Minuten fertig', 'Erprobt']);
	await expect(page.getByTestId('own-image-cta')).toHaveAttribute('href', '/app/');
	await expect(page.getByTestId('own-image-tech')).toBeHidden();
	await page.getByTestId('own-image-how').locator('summary').click();
	await expect(page.getByTestId('own-image-tech')).toContainText('LUKS2');
	await expect(page.getByTestId('own-image-honest')).toContainText('derzeit auf einem einzigen Knoten');
	await expect(page.getByTestId('own-image-flow').getByRole('listitem')).toHaveCount(4);
	await expect(page.getByTestId('own-image-knows').getByRole('listitem')).toHaveText([/Dein Tresor: ja/, /Der Build-Dienst: nur kurz/, /Deine VM: nur kurz/, /Le Space: nein/, /Der Betreiber des Knotens: nein/, /GitHub: nein/]);
	expect(await page.getByTestId('page-toc').getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['#tee', '#trust', '#image']);
});

test('"Ausfallsicher" says how a provider proves it still has the backup, with the maths and its limits', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/ausfallsicher/');
	const proof = page.getByTestId('backup-proof');
	await expect(proof.getByRole('heading', { level: 3 })).toHaveText('Woher weiß ich, dass meine Sicherung noch da ist?');
	await expect(proof).toContainText('Die Beweise prüft ein Vertrag auf der Filecoin-Kette, nicht Le Space');
	await expect(page.getByTestId('backup-proof-app')).toContainText('„Was die Chain sagt“');
	await expect(page.getByTestId('backup-proof-app')).toContainText('Die Beweise rechnet der Vertrag nach, nicht die App.');
	await page.getByTestId('backup-proof-maths').locator('summary').click();
	await expect(proof).toContainText('Blätter zu je 32 Byte');
	await expect(proof).toContainText('höchstens 24 Stunden (2880 Epochen zu 30 Sekunden)');
	await expect(page.getByTestId('backup-proof-table').locator('tbody tr')).toHaveText([/^100 %.*100 %\s*100 %\s*100 %$/, /^10 %\s*41 %\s*97,5 %\s*> 99,99 %$/, /^1 %\s*4,9 %\s*30 %\s*78 %$/, /^0,1 %\s*0,5 %\s*3,4 %\s*14 %$/]);
	await expect(proof).toContainText('PDP beweist Besitz, nicht die Herausgabe');
	await expect(proof.getByRole('link', { name: /Mit Quellen und den Verträgen/ })).toHaveAttribute('href', /docs\/backup-proofs\.md$/);
	await page.goto('/en/resilience/');
	await expect(page.getByTestId('backup-proof').getByRole('heading', { level: 3 })).toHaveText('How do I know my backup is still there?');
});

test('"Vertraulich" shows who holds which key, what is attested and where to check it', async ({ page }) => {
	await page.context().route(/https:\/\/crns-list\.aleph\.sh\/.*/, (route) => route.fulfill({ json: { crns: [] } }));
	await page.context().route(/filecoin|glif|chain\.love/, (route) => route.abort());
	await page.addInitScript(() => Object.defineProperty(navigator, 'language', { get: () => 'de-DE' }));

	await page.goto('/vertraulich/');
	const trust = page.locator('#trust');
	await expect(trust.getByRole('heading', { level: 2 })).toHaveText('Vertrauen ist gut. Nachprüfen ist besser.');
	// The claim keeps its company: the old heading as a subline, and the way to what the hardware does not check.
	await expect(page.getByTestId('trust-sub')).toContainText('Nachprüfbar: wer welchen Schlüssel hat');
	await expect(page.getByTestId('trust-sub').getByRole('link')).toHaveAttribute('href', '#trust-open');
	await expect(page.locator('#trust-open')).toBeVisible();
	await expect(page.locator('#trust-open h3')).toHaveText('Was die Hardware nicht prüft');
	if (process.env.SHOTS) await page.locator('#trust').screenshot({ path: `${process.env.SHOTS}/trust-claim.png` });
	// The diagram, wide on a desktop, tall on a phone, with a text for screen readers.
	await expect(page.getByTestId('trust-diagram').getByRole('img')).toHaveCount(1);
	await expect(page.getByTestId('trust-diagram').locator('svg:visible')).toHaveAttribute('class', /trust-wide/);
	await expect(page.getByTestId('trust-diagram').locator('svg:visible text').getByText('Image (LUKS): nicht gemessen')).toBeVisible();
	// The own image's way: built, sealed by the attested builder, stored by the browser; the public image only as a note.
	await expect(page.getByTestId('trust-diagram').locator('svg:visible text').getByText('2 · Versiegelt')).toBeVisible();
	await expect(page.getByTestId('trust-diagram').locator('svg:visible text').getByText('Image-Passphrase: nur deine')).toBeVisible();
	await expect(page.getByTestId('trust-diagram-note')).toContainText('Zum reinen Ausprobieren gibt es das öffentliche Image');
	await expect(page.getByTestId('trust-diagram-note').getByRole('link')).toHaveAttribute('href', /docs\/backup-proofs\.md$/);
	// What the hardware confirms and what it does not yet are open without a click.
	await expect(page.getByTestId('trust-gaps')).toBeVisible();
	await expect(page.getByTestId('trust-gaps')).toContainText('Der Inhalt des Images wird nicht mitgemessen.');
	await expect(page.getByTestId('trust-proves')).toBeVisible();
	await expect(page.getByTestId('trust-proves')).toContainText('Der Relay dazwischen trägt nur verschlüsselte Bytes.');
	// The table and the sources are folded, and open with the keyboard.
	const secrets = trust.locator('details#trust-secrets');
	const verify = trust.locator('details#trust-verify');
	await expect(page.getByTestId('trust-secrets')).toBeHidden();
	await expect(page.getByTestId('trust-verify')).toBeHidden();
	await expect(secrets.locator('summary')).toContainText('Wer welches Geheimnis kennt');
	await expect(secrets.locator('summary')).toContainText('5 Geheimnisse');
	await secrets.locator('summary').focus();
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('trust-secrets').getByRole('row')).toHaveCount(6);
	// The app's evidence view as a sample: marked as one, with made-up values and no link built from them.
	const sample = trust.locator('details#trust-sample');
	await expect(sample.locator('summary').first()).toContainText('Beispiel, keine echte VM');
	await expect(sample.getByTestId('evidence')).toBeHidden();
	await sample.locator('summary').first().click();
	await expect(sample.getByTestId('evidence-sample')).toHaveText('Beispiel, keine echte VM');
	await expect(sample.getByTestId('evidence-instance')).toContainText('example-instance-');
	await expect(sample.getByTestId('evidence-instance').getByRole('link')).toHaveCount(0);
	await expect(sample.getByTestId('evidence-image')).toContainText('Der Inhalt des Images wird nicht mitgemessen.');
	await expect(sample.getByTestId('evidence-again')).toHaveCount(0);
	// A link to a folded part opens it.
	await page.evaluate(() => (location.hash = '#trust-verify'));
	await expect(verify).toHaveAttribute('open', '');
	await expect(verify.locator('summary')).toContainText('9 Stellen mit Links');
	await expect(page.getByTestId('trust-verify').getByRole('link', { name: 'Aleph-Nachricht' })).toHaveAttribute('href', /api2\.aleph\.im\/api\/v0\/messages\/[0-9a-f]{64}$/);
	await expect(page.getByTestId('trust-verify').getByRole('link', { name: 'Sicherheitsmodell', exact: true })).toHaveAttribute('href', /docs\/security-model\.md$/);
	// The relay: named as not attested among the open points, with its source to read.
	await expect(page.getByTestId('trust-gaps')).toContainText('läuft in einer gewöhnlichen VM und wird nicht attestiert');
	await expect(page.getByTestId('trust-verify').getByRole('link', { name: 'attest-relay (relay-button)' })).toHaveAttribute('href', 'https://github.com/NiKrause/relay-button/tree/main/packages/attest-relay');
	await expect(page.getByTestId('trust-verify').getByRole('link', { name: 'Brücke (orbitdb-relay)' })).toHaveAttribute('href', /NiKrause\/orbitdb-relay\/blob\/main\/src\/services\/attest-bridge-service\.ts$/);
	await expect(page.getByTestId('trust-verify').getByRole('link', { name: 'Im Sicherheitsmodell' })).toHaveAttribute('href', /docs\/security-model\.md#the-relay$/);
	await expect(page.getByTestId('trust-verify').getByRole('link', { name: 'Varianten von Confidential VMs im Vergleich' })).toHaveAttribute('href', /docs\/confidential-vm-variants\.md$/);

	await page.goto('/en/confidential/');
	await expect(trust.getByRole('heading', { level: 2 })).toHaveText('Don’t trust. Verify.');
	await expect(page.getByTestId('trust-sub')).toContainText('Checkable: who holds which key');
	await expect(page.getByTestId('trust-sub').getByRole('link')).toHaveText('What the hardware does not check ↓');
	await expect(page.getByTestId('trust-gaps')).toContainText('The image’s content is not measured.');

	await page.setViewportSize({ width: 375, height: 812 });
	await expect(page.getByTestId('trust-diagram').locator('svg:visible')).toHaveAttribute('class', /trust-tall/);
	// Nothing wider than the phone.
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

	// Arriving with a link to a folded part finds it open.
	await page.goto('/vertraulich/#trust-secrets');
	await page.reload();
	await expect(page.locator('details#trust-secrets')).toHaveAttribute('open', '');
	await expect(page.locator('details#trust-verify')).not.toHaveAttribute('open', '');
});

test('the folded parts of the trust section open without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, locale: 'de-DE' });
	const page = await context.newPage();
	await page.goto('/vertraulich/');
	await expect(page.getByTestId('trust-gaps')).toBeVisible();
	await expect(page.getByTestId('trust-verify')).toBeHidden();
	await page.locator('details#trust-verify summary').click();
	await expect(page.getByTestId('trust-verify').getByRole('link').first()).toBeVisible();
	await context.close();
});

test('the FAQ has every question in four groups, each with an anchor that opens it, and the help below', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/fragen/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Häufige Fragen');
	await expect(page.locator('#faq h2')).toHaveText(['Grundlagen', 'Preise, Pakete, Gutscheine', 'Sicherungen und Ausfälle', 'Sicherheit']);
	await expect(page.locator('#faq details')).toHaveCount(14);
	expect(await page.locator('#faq details').evaluateAll((ds) => ds.map((d) => d.id))).toEqual(['ngx-project', 'what-is-ngx', 'same-software', 'account', 'pay-providers', 'provider-costs', 'cost-idle', 'package-ends', 'voucher', 'relay', 'provider-fails', 'provider-check', 'without-le-space', 'own-device']);
	// The first is open and holds the notice about the Paperless-ngx project; the others are folded.
	await expect(page.locator('#faq details').first()).toContainText('Paperless-ngx ist ein unabhängiges Open-Source-Projekt (GPL-3.0).');
	await expect(page.locator('#faq details[open]')).toHaveCount(1);
	await expect(page.locator('#faq')).toContainText('Die Sicherung ist im Paket enthalten und läuft mit ihm weiter.');
	// A link to a question finds its answer open: on arrival, and from a link on the page.
	await page.goto('/fragen/#voucher');
	await expect(page.locator('details#voucher')).toHaveAttribute('open', '');
	await expect(page.locator('details#voucher summary')).toBeInViewport();
	await page.evaluate(() => (location.hash = '#own-device'));
	await expect(page.locator('details#own-device')).toHaveAttribute('open', '');
	// From a topic's page a question leads here and is open.
	await page.goto('/preise/');
	await page.getByTestId('related-questions').getByRole('link', { name: 'Was passiert, wenn mein Gutschein oder Paket endet?' }).click();
	await expect(page).toHaveURL(/\/fragen\/#package-ends$/);
	await expect(page.locator('details#package-ends')).toHaveAttribute('open', '');
	// The help is below the questions, and named in what is on the page.
	await expect(page.getByTestId('page-toc').getByRole('link')).toHaveText(['Grundlagen', 'Preise, Pakete, Gutscheine', 'Sicherungen und Ausfälle', 'Sicherheit', 'Hilfe & Support']);
	await expect(page.getByTestId('page-toc').getByRole('link').last()).toHaveAttribute('href', '#hilfe');
	await expect(page.locator('#hilfe')).toBeVisible();

	await page.goto('/en/faq/');
	await expect(page.locator('#faq h2')).toHaveText(['Basics', 'Prices, packages, vouchers', 'Backups and outages', 'Security']);
	await expect(page.locator('#faq details')).toHaveCount(14);
	await page.goto('/en/faq/#voucher');
	await expect(page.locator('details#voucher')).toHaveAttribute('open', '');
	await expect(page.locator('details#voucher summary')).toHaveText('I have a voucher. How do I redeem it?');
});

test('the FAQ says what the own device has to do with it, with what to do and a link to the details', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.addInitScript(() => Object.defineProperty(navigator, 'language', { get: () => 'de-DE' }));
	await page.goto('/fragen/');
	const item = page.locator('#faq details', { hasText: 'Wie sicher ist mein eigenes Gerät dabei?' });
	await item.locator('summary').click();
	await expect(item).toContainText('ohne deine Freigabe per Fingerabdruck oder PIN öffnet er nichts');
	await expect(item.locator('li')).toHaveCount(4);
	await expect(item.locator('li').first()).toContainText('eigenes Browser-Profil ohne Erweiterungen');
	await expect(item.getByRole('link', { name: 'Die Einzelheiten stehen im Sicherheitsmodell.' })).toHaveAttribute('href', /docs\/security-model\.md#your-own-device$/);
	if (process.env.SHOTS) await item.screenshot({ path: `${process.env.SHOTS}/faq-device.png` });
});

test('the FAQ says that the providers can be paid directly, what that needs and what still comes from Le Space', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.addInitScript(() => Object.defineProperty(navigator, 'language', { get: () => 'de-DE' }));
	await page.goto('/fragen/');
	const item = page.locator('#faq details', { hasText: 'Kann ich die Anbieter auch selbst bezahlen?' });
	await item.locator('summary').click();
	await expect(item).toContainText('gehören in diesem Fall der Adresse deiner Wallet');
	await expect(item.locator('li')).toHaveText([/^Was du brauchst: eine Wallet/, /^Was du freigibst:/, /^Was auch dann von Le Space kommt: die App, das Image \(beim öffentlichen auch seine Passphrase\) und der Relay/]);
	await expect(item).toContainText('Einrichten kannst du das in der App unter „Einrichtung“.');
});

test('the FAQ says how a voucher is redeemed and how the documents come out without Le Space, in both languages', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/fragen/');
	const voucher = page.locator('#faq details', { hasText: 'Ich habe einen Gutschein.' });
	await voucher.locator('summary').click();
	await expect(voucher).toContainText('„Gutschein einlösen“');
	await expect(voucher).toContainText('die App zeigt es nach dem Einlösen');
	await expect(voucher.locator('li')).toHaveText([/^Der Zeitraum beginnt mit dem Einlösen und läuft in Kalendertagen durch/, /^Jeder Code lässt sich mit einem Tresor nur einmal einlösen, und nur bis zu seinem Ablaufdatum/, /^Der Bau eines eigenen Images ist im Gutschein-Zeitraum enthalten, bis er gelingt \(bis zu 3 Versuche\)/, /^Sichere oder exportiere deine Dokumente vor dem Ende/, /^Umfasst der Gutschein die Sicherung, bleiben/]);
	await expect(voucher.getByRole('link', { name: 'Gutscheine in den AGB (§ 4a)' })).toHaveAttribute('href', 'https://credits.le-space.de/agb');
	const out = page.locator('#faq details', { hasText: 'Komme ich auch ohne Le Space an meine Dokumente?' });
	await out.locator('summary').click();
	await expect(out).toContainText('„Sicherung selbst holen“');
	await expect(out.getByRole('link', { name: 'Sicherung selbst holen: die Anleitung' })).toHaveAttribute('href', /docs\/restore-yourself\.de\.md$/);
	await page.goto('/en/faq/');
	await expect(page.locator('#faq details', { hasText: 'I have a voucher. How do I redeem it?' })).toHaveCount(1);
	await expect(page.locator('#faq details', { hasText: 'Can I get at my documents without Le Space?' })).toHaveCount(1);
});

test('the FAQ says what happens when the relay is down, and how to run one', async ({ page }) => {
	await page.context().route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
	await page.goto('/fragen/');
	const item = page.locator('#faq details', { hasText: 'Was, wenn der Relay ausfällt oder blockiert ist?' });
	await item.locator('summary').click();
	await expect(item).toContainText('versucht sie nacheinander; fällt einer aus, nimmt sie den nächsten');
	await expect(item).toContainText('ein Relay sieht nur verschlüsselte Daten');
	await expect(item.locator('li')).toHaveText([/relay-button: einen orbitdb-relay, der den Prüfweg unter \/attest anbietet/, /braucht dafür eigene Aleph-Credits/, /„Eigene Relays“/]);
	await expect(item.getByRole('link', { name: 'relay-button: Quelltext und Anleitung' })).toHaveAttribute('href', 'https://github.com/NiKrause/relay-button');
	await expect(item.getByRole('link', { name: 'Der Relay im Sicherheitsmodell' })).toHaveAttribute('href', /docs\/security-model\.md#the-relay$/);
	// The same entry on the English page.
	await page.goto('/en/faq/');
	await expect(page.locator('#faq details', { hasText: 'What if the relay is down or blocked?' })).toHaveCount(1);
});

test('the FAQ says what happens when a storage provider fails, and what is paid, in both languages', async ({ page }) => {
	await page.context().route(/crns-list\.aleph\.sh|filecoin|glif|chain\.love/, (route) => route.abort());
	await page.goto('/fragen/');
	const item = page.locator('#faq details', { hasText: 'Was passiert, wenn ein Speicheranbieter ausfällt?' });
	await item.locator('summary').click();
	await expect(item).toContainText('fordert keine VM an, solange keine Kopie antwortet');
	await expect(item.getByRole('link')).toHaveAttribute('href', /docs\/backup-proofs\.md$/);
	const pay = page.locator('#faq details', { hasText: 'Zahle ich für ausgefallene Anbieter' });
	await pay.locator('summary').click();
	await expect(pay).toContainText('Bezahlt werden nur Beweisperioden');
	await page.goto('/en/faq/');
	await expect(page.locator('#faq summary', { hasText: 'Does the app notice beforehand that a provider cannot be reached?' })).toBeVisible();
	await expect(page.locator('#faq summary', { hasText: 'Do I pay for failed providers, or for more and more copies?' })).toBeVisible();
});

test('the FAQ says what happens when a voucher or package ends, in both languages', async ({ page }) => {
	await page.context().route(/crns-list\.aleph\.sh|filecoin|glif|chain\.love/, (route) => route.abort());
	await page.goto('/fragen/');
	const item = page.locator('#faq details', { hasText: 'Was passiert, wenn mein Gutschein oder Paket endet?' });
	await item.locator('summary').click();
	await expect(item).toContainText('bis 30 Tage nach dem letzten bezahlten Tag abrufbar');
	await expect(item.getByRole('link', { name: 'Eine Sicherung selbst holen und entschlüsseln' })).toHaveAttribute('href', /restore-yourself\.de\.md$/);
	await page.goto('/en/faq/');
	const en = page.locator('#faq details', { hasText: 'What happens when my voucher or package ends?' });
	await en.locator('summary').click();
	await expect(en.getByRole('link', { name: 'Fetch and decrypt a backup yourself' })).toHaveAttribute('href', /restore-yourself\.md$/);
});
