// The usage view in the package card (#450): what the account that pays the
// machine received and what used it up, from a made-up credit history served
// in place of Aleph. Set SHOTS=<dir> to keep screenshots.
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
const H = 3_600_000;
// The mock's period starts on 2026-11-01T00:00Z.
const T0 = Date.parse('2026-11-01T01:00:00Z');
const at = (/** @type {number} */ hours) => new Date(T0 + hours * H).toISOString();

/** @param {import('@playwright/test').Page} page @param {{ history: object[], balance: number, vmStatus: string }} aleph */
async function openApp(page, aleph) {
	const aggregates = await alephMock()(page.context());
	const master = newMasterSecret();
	const phrase = newSeedPhrase();
	aggregates.set(seedIndexAccount(phrase).address, { [VAULT_KEY]: { v: 1, box: await seal(master, sealingKeyFromSeedPhrase(phrase), 'master/seed') } });
	const profile = { network: 'mainnet', role: 'primary', leSpacePays: true, vmOwner: OWNER };
	aggregates.set(privateKeyToAccount(alephPrivateKey(master)).address, { [PROFILE_KEY]: { v: 1, box: await seal(new TextEncoder().encode(JSON.stringify(profile)), deriveBytes(master, LABELS.profileKey), 'profile') } });
	await page.context().route(/^https?:\/\/(?!localhost|127\.0\.0\.1|api2\.aleph\.im)/, (route) => route.abort());
	await page.context().route(`https://api2.aleph.im/api/v0/addresses/${OWNER}/balance`, (route) => route.fulfill({ json: { balance: 0, credit_balance: aleph.balance } }));
	await page.context().route(new RegExp(`/api/v0/addresses/${OWNER}/credit_history`), (route) => route.fulfill({ json: { credit_history: [...aleph.history].reverse(), pagination_total: aleph.history.length } }));
	await page.context().route(`https://api2.aleph.im/api/v0/messages/${VM}`, (route) => route.fulfill({ json: { status: aleph.vmStatus, message: { type: 'INSTANCE', time: (T0 - 20 * 24 * H) / 1000 } } }));
	await fetch(`${MOCK}/__state`, { method: 'POST', body: JSON.stringify({ plan: true, backup: 'none', offered: true }) });
	await page.goto('/app/');
	await page.getByTestId('open-with-phrase').click();
	await page.locator('textarea').first().fill(phrase);
	await page.getByTestId('open-phrase').click();
	await expect(page.getByTestId('package')).toBeVisible();
}
const transfer = (/** @type {number} */ hours, /** @type {number} */ amount) => ({ amount, origin: '0x00000000000000000000000000000000000000A1', payment_method: 'credit_transfer', message_timestamp: at(hours) });
const charge = (/** @type {number} */ hours, /** @type {number} */ amount) => ({ amount: -amount, origin: VM, payment_method: 'credit_expense', message_timestamp: at(hours) });

test.use({ locale: 'de-DE', timezoneId: 'Europe/Berlin' });
test.beforeEach(() => test.setTimeout(90_000));

test('a machine left from before uses up the new credits, and the card says so', async ({ page }) => {
	// Five hours come in; the machine is charged seven: two of them in vain.
	await openApp(page, { history: [transfer(0, 285_000), ...[1, 2, 3, 4, 5, 6, 7].map((h) => charge(h, 57_000))], balance: 0, vmStatus: 'processed' });
	const fold = page.getByTestId('usage');
	await expect(fold.locator('summary')).toHaveText('Verbrauch');
	await fold.locator('summary').click();
	await expect(page.getByTestId('usage-sum')).toHaveText(/Seit 01\.11\.2026:\s*5 h gutgeschrieben,\s*5 h verbraucht,\s*0 h übrig\./);
	await expect(page.getByTestId('usage-left-vm')).toContainText('Eine Maschine besteht noch, obwohl das Konto leer ist.');
	await expect(page.getByTestId('usage-resource')).toContainText('Paperless-Maschine, angelegt 12.10.2026');
	await expect(page.getByTestId('usage-resource')).toContainText('besteht noch');
	await expect(page.getByTestId('usage-unpaid')).toHaveText('Weitere 2 h hat Aleph berechnet, aber nicht bekommen: Das Konto war leer.');
	await expect(page.getByTestId('usage-day')).toHaveText(/01\.11\.2026\s*5 h/);
	await expect(page.getByTestId('usage-estimate')).toHaveCount(0);
	if (process.env.SHOTS) await page.getByTestId('package').screenshot({ path: join(process.env.SHOTS, 'usage.png') });
});

test('a deleted machine and credits left: no warning', async ({ page }) => {
	await openApp(page, { history: [transfer(0, 285_000), charge(1, 57_000), charge(2, 28_500)], balance: 199_500, vmStatus: 'forgotten' });
	await page.getByTestId('usage').locator('summary').click();
	await expect(page.getByTestId('usage-sum')).toHaveText(/5 h gutgeschrieben,\s*1,5 h verbraucht,\s*3,5 h übrig\./);
	await expect(page.getByTestId('usage-resource')).toContainText('gelöscht');
	await expect(page.getByTestId('usage-left-vm')).toHaveCount(0);
	await expect(page.getByTestId('usage-unpaid')).toHaveCount(0);
});
