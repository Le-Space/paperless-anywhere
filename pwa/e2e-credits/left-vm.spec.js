// A VM nobody deleted (#450, #451): the notice after a day, before the package renews, and the
// hours Le Space Credits hold back because of it, with made-up VMs in place
// of Aleph. Set SHOTS=<dir> to keep screenshots.
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { privateKeyToAccount } from 'viem/accounts';
import { alephMock } from '../e2e/aleph-mock.js';
import { alephPrivateKey, deriveBytes, LABELS, newMasterSecret } from '../src/lib/keys/derive.js';
import { newSeedPhrase, seal, sealingKeyFromSeedPhrase } from '../src/lib/keys/seal.js';
import { seedIndexAccount, VAULT_KEY } from '../src/lib/keys/index-keys.js';
import { PROFILE_KEY } from '../src/lib/profile.js';

const MOCK = 'http://127.0.0.1:4422';
const OWNER = '0x00000000000000000000000000000000000000cc';
const VM = 'e'.repeat(64);

/** @param {import('@playwright/test').Page} page @param {{ held: boolean, now: string, created: string }} o */
async function openApp(page, { held, now, created }) {
	await page.clock.setFixedTime(new Date(now));
	const aggregates = await alephMock()(page.context());
	const master = newMasterSecret();
	const phrase = newSeedPhrase();
	const app = privateKeyToAccount(alephPrivateKey(master)).address;
	aggregates.set(seedIndexAccount(phrase).address, { [VAULT_KEY]: { v: 1, box: await seal(master, sealingKeyFromSeedPhrase(phrase), 'master/seed') } });
	const profile = { network: 'mainnet', role: 'primary', leSpacePays: true, vmOwner: OWNER };
	aggregates.set(app, { [PROFILE_KEY]: { v: 1, box: await seal(new TextEncoder().encode(JSON.stringify(profile)), deriveBytes(master, LABELS.profileKey), 'profile') } });
	await page.context().route(/^https?:\/\/(?!localhost|127\.0\.0\.1|api2\.aleph\.im)/, (route) => route.abort());
	let vms = [{ type: 'INSTANCE', item_hash: VM, sender: app, time: Date.parse(created) / 1000, content: { address: OWNER, metadata: { name: 'paperless-demo' } } }];
	await page.context().route(/\/api\/v0\/messages\.json/, (route) => route.fulfill({ json: { messages: vms, pagination_total: vms.length } }));
	/** @type {any[]} */
	const forgets = [];
	await page.context().route('https://api2.aleph.im/api/v0/messages', async (route) => {
		const { message } = route.request().postDataJSON();
		if (message.type !== 'FORGET') return route.fallback();
		forgets.push(JSON.parse(message.item_content));
		vms = [];
		await route.fulfill({ json: { publication_status: { status: 'success', failed: [] }, message_status: 'processed' } });
	});
	await fetch(`${MOCK}/__state`, { method: 'POST', body: JSON.stringify({ plan: true, backup: 'none', offered: true, held }) });
	await page.goto('/app/');
	await page.getByTestId('open-with-phrase').click();
	await page.locator('textarea').first().fill(phrase);
	await page.getByTestId('open-phrase').click();
	return { forgets };
}
test.use({ locale: 'de-DE', timezoneId: 'Europe/Berlin' });
test.beforeEach(() => test.setTimeout(90_000));

const granted = async () => (await (await fetch(`${MOCK}/__requests`)).json()).filter((/** @type {any} */ r) => r.path === '/v1/vm/grant');

test('the new hours wait: deleting the old VM credits them', async ({ page }) => {
	const { forgets } = await openApp(page, { held: true, now: '2026-11-02T12:00:00Z', created: '2026-10-20T08:00:00Z' });
	const notice = page.getByTestId('left-vm');
	await expect(notice).toContainText('Deine neuen Stunden warten');
	await expect(notice.getByTestId('left-vm-row')).toContainText('paperless-demo, besteht seit 20.10.');
	if (process.env.SHOTS) await notice.screenshot({ path: join(process.env.SHOTS, 'left-vm-held.png') });
	page.once('dialog', (d) => d.accept());
	await notice.getByTestId('left-vm-remove').click();
	await expect(notice).toHaveCount(0);
	expect(forgets).toHaveLength(1);
	expect(forgets[0]).toMatchObject({ address: OWNER, hashes: [VM] });
	expect((await granted()).map((r) => r.body.anyway)).toEqual([false]);
});

test('the new hours wait: credited with the VM kept, only after a yes', async ({ page }) => {
	const { forgets } = await openApp(page, { held: true, now: '2026-11-02T12:00:00Z', created: '2026-10-20T08:00:00Z' });
	page.once('dialog', (d) => d.dismiss());
	await page.getByTestId('left-vm-anyway').click();
	await expect(page.getByTestId('left-vm')).toBeVisible();
	expect(await granted()).toHaveLength(0);
	page.once('dialog', (d) => d.accept());
	await page.getByTestId('left-vm-anyway').click();
	// Credited; the VM stays, and the card goes on saying that it has been there for more than a day.
	await expect(page.getByTestId('left-vm')).toHaveAttribute('data-state', 'long');
	await expect(page.getByTestId('left-vm-anyway')).toHaveCount(0);
	expect((await granted()).map((r) => r.body.anyway)).toEqual([true]);
	expect(forgets).toHaveLength(0);
});

test('two days before the renewal the app names a VM older than a day', async ({ page }) => {
	await openApp(page, { held: false, now: '2026-11-29T12:00:00Z', created: '2026-11-20T08:00:00Z' });
	const notice = page.getByTestId('left-vm');
	await expect(notice).toContainText('Am 01.12. kommen neue Stunden, und es gibt noch eine VM');
	await expect(notice.getByTestId('left-vm-remove')).toHaveText('VM löschen');
	await expect(notice.getByTestId('left-vm-anyway')).toHaveCount(0);
	if (process.env.SHOTS) await notice.screenshot({ path: join(process.env.SHOTS, 'left-vm-soon.png') });
});

test('a VM started today: no notice', async ({ page }) => {
	await openApp(page, { held: false, now: '2026-11-29T12:00:00Z', created: '2026-11-29T08:00:00Z' });
	await expect(page.getByTestId('plan-current')).toBeVisible();
	await expect(page.getByTestId('vm-row')).toHaveCount(1);
	await expect(page.getByTestId('left-vm')).toHaveCount(0);
});

test('a VM older than a day, far from a renewal: said plainly, and the mail can be switched off', async ({ page }) => {
	await openApp(page, { held: false, now: '2026-11-15T12:00:00Z', created: '2026-11-13T08:00:00Z' });
	const notice = page.getByTestId('left-vm');
	await expect(notice).toContainText('Deine VM besteht seit mehr als einem Tag');
	await expect(notice.getByTestId('left-vm-remove')).toHaveText('VM löschen');
	const box = page.getByTestId('long-run-mail-box');
	await expect(box).toBeChecked();
	if (process.env.SHOTS) await page.getByTestId('package').screenshot({ path: join(process.env.SHOTS, 'long-run.png') });
	await box.uncheck();
	await expect(box).toBeEnabled();
	await expect(box).not.toBeChecked();
	const sent = (await (await fetch(`${MOCK}/__requests`)).json()).filter((/** @type {any} */ r) => r.path === '/v1/vm/notice');
	expect(sent.map((/** @type {any} */ r) => r.body.on)).toEqual([false]);
	await page.getByTestId('package-refresh').click();
	await expect(box).not.toBeChecked();
});
