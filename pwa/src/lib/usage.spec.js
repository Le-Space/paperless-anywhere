import { describe, expect, it } from 'vitest';
import { entryOf, hoursUsed, readCreditHistory, readUsage, resourceInfoOf, settle, usageOf } from './usage.js';

const H = 3_600_000;
const T0 = Date.parse('2026-01-10T08:00:00Z');
const VM = 'a'.repeat(64);
const BUILD = 'b'.repeat(64);
const utcDay = (/** @type {number} */ at) => new Date(at).toISOString().slice(0, 10);

/** Aleph's entry for a transfer in (+) or back (−). */
const transfer = (/** @type {number} */ at, /** @type {number} */ amount) => ({ amount, origin: '0x00000000000000000000000000000000000000A1', payment_method: 'credit_transfer', message_timestamp: new Date(at).toISOString() });
/** Aleph's entry for an hour of a resource. */
const charge = (/** @type {number} */ at, /** @type {number} */ amount, resource = VM) => ({ amount: -amount, origin: resource, payment_method: 'credit_expense', message_timestamp: new Date(at).toISOString() });

/** A fetch that serves the history newest first, in pages, and the messages. */
function alephOf(rows, messages = {}) {
	const newestFirst = [...rows].reverse();
	/** @type {string[]} */
	const asked = [];
	const fetch = /** @type {typeof globalThis.fetch} */ (
		async (input) => {
			const url = new URL(String(input));
			asked.push(url.pathname + url.search);
			const json = (/** @type {unknown} */ body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
			if (url.pathname.endsWith('/credit_history')) {
				const size = Number(url.searchParams.get('pagination'));
				const page = Number(url.searchParams.get('page') ?? 1);
				return json({ credit_history: newestFirst.slice((page - 1) * size, page * size), pagination_total: newestFirst.length, pagination_page: page, pagination_per_page: size });
			}
			const id = url.pathname.split('/').pop() ?? '';
			return messages[id] ? json(messages[id]) : json({ error: 'not found' }, 404);
		}
	);
	return { fetch, asked };
}

describe('settling the history against the balance', () => {
	it('counts a charge only as far as the balance covered it', () => {
		const { settled, balance } = settle([transfer(T0, 100), charge(T0 + H, 60), charge(T0 + 2 * H, 60), charge(T0 + 3 * H, 60)].map(entryOf));
		expect(settled.map((e) => [e.paid, e.unpaid])).toEqual([[0, 0], [60, 0], [40, 20], [0, 60]]);
		expect(balance).toBe(0);
	});
	it('lets new credits pay only what is charged after them', () => {
		const { settled, balance } = settle([charge(T0, 50), transfer(T0 + H, 80), charge(T0 + 2 * H, 50)].map(entryOf));
		expect(settled.map((e) => e.paid)).toEqual([0, 0, 50]);
		expect(balance).toBe(30);
	});
});

describe('the usage of a period', () => {
	// A machine left from the period before: it finds the new credits at once.
	const rows = [
		transfer(T0 - 30 * 24 * H, 100),
		charge(T0 - 29 * 24 * H, 100),
		charge(T0 - 24 * H, 10),
		transfer(T0, 300),
		charge(T0 + H, 100),
		charge(T0 + 2 * H, 100),
		charge(T0 + 20 * H, 100),
		charge(T0 + 21 * H, 100),
		transfer(T0 + 40 * H, 50),
		charge(T0 + 41 * H, 20, BUILD),
		transfer(T0 + 42 * H, -30)
	].map(entryOf);
	const u = usageOf(rows, { since: T0, dayOf: utcDay });

	it('sums what came in, what went back, what was used and what is left', () => {
		expect(u).toMatchObject({ start: 0, received: 350, returned: 30, spent: 320, unpaid: 100, left: 0 });
	});
	it('lists the days, newest first, without the unpaid charges', () => {
		expect(u.days).toEqual([
			{ day: '2026-01-12', spent: 20 },
			{ day: '2026-01-11', spent: 100 },
			{ day: '2026-01-10', spent: 200 }
		]);
	});
	it('names what each resource used and what it was charged in vain', () => {
		expect(u.resources.map((r) => [r.id, r.spent, r.unpaid])).toEqual([[BUILD, 20, 0], [VM, 300, 100]]);
	});
	it('starts with what was left of the period before', () => {
		expect(usageOf([transfer(T0 - 2 * H, 100), charge(T0 - H, 40), charge(T0 + H, 40)].map(entryOf), { since: T0, dayOf: utcDay })).toMatchObject({ start: 60, received: 0, spent: 40, left: 20 });
	});
	it('is empty for an account without a history', () => {
		expect(usageOf([], { since: T0 })).toEqual({ start: 0, received: 0, returned: 0, spent: 0, unpaid: 0, left: 0, days: [], resources: [] });
	});
});

describe('reading from Aleph', () => {
	it('reads every page and puts the entries oldest first', async () => {
		const rows = Array.from({ length: 2300 }, (_, i) => charge(T0 + i * H, 1));
		const { fetch, asked } = alephOf(rows);
		const { entries, complete } = await readCreditHistory('0x00000000000000000000000000000000000000B2', { fetch });
		expect(entries).toHaveLength(2300);
		expect(entries[0].at).toBe(T0);
		expect(complete).toBe(true);
		expect(asked.filter((a) => a.includes('credit_history'))).toHaveLength(3);
	});
	it('says when the history is longer than it reads', async () => {
		const { fetch } = alephOf(Array.from({ length: 1500 }, (_, i) => charge(T0 + i * H, 1)));
		expect((await readCreditHistory('0x00000000000000000000000000000000000000B2', { fetch, maxPages: 1 })).complete).toBe(false);
	});
	it('tells a machine from an image build, and whether it still exists', () => {
		expect(resourceInfoOf({ status: 'processed', message: { type: 'INSTANCE', time: 1_800_000_000.5 } })).toEqual({ kind: 'vm', createdAt: 1_800_000_000_500, exists: true });
		expect(resourceInfoOf({ status: 'forgotten', message: { type: 'V-PROGRAM', time: 1_800_000_000 } })).toMatchObject({ kind: 'build', exists: false });
		expect(resourceInfoOf({ status: 'processed', message: { type: 'STORE' } })).toEqual({ kind: 'other', createdAt: null, exists: true });
	});
	it('puts usage and resources together, and is exact when the balance agrees', async () => {
		const { fetch } = alephOf([transfer(T0, 300), charge(T0 + H, 100), charge(T0 + 2 * H, 20, BUILD)], { [VM]: { status: 'processed', message: { type: 'INSTANCE', time: T0 / 1000 } } });
		const u = await readUsage('0x00000000000000000000000000000000000000B2', { since: T0, balance: 180, fetch, dayOf: utcDay });
		expect(u).toMatchObject({ spent: 120, left: 180, exact: true });
		expect(u.info[VM]).toMatchObject({ kind: 'vm', exists: true });
		expect(u.info[BUILD]).toBeUndefined();
	});
	it('is an estimate when Aleph reports another balance', async () => {
		const { fetch } = alephOf([transfer(T0, 300), charge(T0 + H, 100)]);
		expect(await readUsage('0x00000000000000000000000000000000000000B2', { since: T0, balance: 500, fetch })).toMatchObject({ left: 500, exact: false });
	});
});

describe('hours', () => {
	it('have one decimal', () => {
		expect(hoursUsed(123_456, 57_000)).toBe(2.2);
		expect(hoursUsed(100, 0)).toBe(0);
	});
});
