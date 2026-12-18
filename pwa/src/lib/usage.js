// What used up the credits of the account that pays the VM (#450): Aleph's
// credit history of that account, read-only from the public API, settled
// against the balance and summed per day and per resource.
//
// Aleph lists a resource's hourly charge even while the account is empty.
// Such a charge was not paid, so the history's plain sum is not the spend:
// the balance is followed from the first entry on and never falls below zero,
// and only what the balance covered counts as spent.
import { ALEPH_API, readFetch } from './aleph.js';
import { tr } from './i18n/index.js';

const PAGE = 1000;

/**
 * @typedef {{ at: number, amount: number, resource: string | null }} Entry
 *   `amount` in credits: positive = received, negative = a charge (with
 *   `resource`, the hash of what was charged) or a transfer back (without).
 * @typedef {Entry & { paid: number, unpaid: number }} Settled
 * @typedef {{ id: string, spent: number, unpaid: number, first: number, last: number }} ResourceUse
 * @typedef {{ start: number, received: number, returned: number, spent: number, unpaid: number, left: number, days: { day: string, spent: number }[], resources: ResourceUse[] }} Usage
 * @typedef {{ kind: 'vm' | 'build' | 'other', createdAt: number | null, exists: boolean }} ResourceInfo
 */

/** @param {any} e one entry of Aleph's credit history @returns {Entry} */
export const entryOf = (e) => ({
	at: Date.parse(String(e?.message_timestamp ?? '')),
	amount: Number(e?.amount ?? 0),
	resource: e?.payment_method === 'credit_expense' && e?.origin ? String(e.origin) : null
});

/**
 * The account's credit history, oldest first. `complete` is false when it is
 * longer than `maxPages` pages: then the balance before the first entry read
 * is unknown.
 * @param {string} address
 * @param {{ maxPages?: number, fetch?: typeof fetch }} [options]
 * @returns {Promise<{ entries: Entry[], complete: boolean }>}
 */
export async function readCreditHistory(address, { maxPages = 10, fetch: fetchImpl } = {}) {
	/** @type {Entry[]} */
	const entries = [];
	let total = Infinity;
	for (let page = 1; page <= maxPages && entries.length < total; page++) {
		const res = await readFetch(`${ALEPH_API}/api/v0/addresses/${address}/credit_history?pagination=${PAGE}&page=${page}`, tr().usage.read, fetchImpl ? { fetch: fetchImpl } : {});
		if (res.status === 404) return { entries: [], complete: true };
		if (!res.ok) throw new Error(`Aleph answered ${res.status}`);
		const body = await res.json();
		const rows = Array.isArray(body?.credit_history) ? body.credit_history : [];
		total = Number(body?.pagination_total ?? rows.length);
		entries.push(...rows.map(entryOf).filter((e) => Number.isFinite(e.at) && Number.isFinite(e.amount)));
		if (!rows.length) break;
	}
	// Stable: entries of the same moment keep Aleph's order, reversed with the list.
	entries.reverse();
	entries.sort((a, b) => a.at - b.at);
	return { entries, complete: entries.length >= total };
}

/**
 * Follows the balance through the history: what of each charge the balance
 * covered (`paid`) and what it did not (`unpaid`).
 * @param {Entry[]} entries oldest first @returns {{ settled: Settled[], balance: number }}
 */
export function settle(entries) {
	let balance = 0;
	const settled = entries.map((e) => {
		if (e.amount >= 0) {
			balance += e.amount;
			return { ...e, paid: 0, unpaid: 0 };
		}
		const paid = Math.min(balance, -e.amount);
		balance -= paid;
		return { ...e, paid, unpaid: -e.amount - paid };
	});
	return { settled, balance };
}

/** The local calendar day, "2026-01-31". @param {number} at */
export const localDay = (at) => {
	const d = new Date(at);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * What happened from `since` on: the balance then, what came in, what went
 * back, what the resources used, what is left, per day and per resource.
 * @param {Entry[]} entries oldest first, from the account's first entry
 * @param {{ since: number, dayOf?: (at: number) => string }} options
 * @returns {Usage}
 */
export function usageOf(entries, { since, dayOf = localDay }) {
	const { settled, balance } = settle(entries);
	const before = settle(entries.filter((e) => e.at < since)).balance;
	/** @type {Map<string, number>} */
	const days = new Map();
	/** @type {Map<string, ResourceUse>} */
	const resources = new Map();
	let received = 0;
	let returned = 0;
	let spent = 0;
	let unpaid = 0;
	for (const e of settled) {
		if (e.at < since) continue;
		if (e.amount >= 0) received += e.amount;
		else if (!e.resource) returned += e.paid;
		else {
			spent += e.paid;
			unpaid += e.unpaid;
			if (e.paid) days.set(dayOf(e.at), (days.get(dayOf(e.at)) ?? 0) + e.paid);
			const r = resources.get(e.resource) ?? { id: e.resource, spent: 0, unpaid: 0, first: e.at, last: e.at };
			r.spent += e.paid;
			r.unpaid += e.unpaid;
			r.last = e.at;
			resources.set(e.resource, r);
		}
	}
	return {
		start: before,
		received,
		returned,
		spent,
		unpaid,
		left: balance,
		days: [...days].map(([day, s]) => ({ day, spent: s })).sort((a, b) => (a.day < b.day ? 1 : -1)),
		resources: [...resources.values()].sort((a, b) => b.last - a.last)
	};
}

/** @param {any} body Aleph's answer for one message @returns {ResourceInfo} */
export function resourceInfoOf(body) {
	const type = String(body?.message?.type ?? '');
	const time = Number(body?.message?.time);
	return {
		kind: type === 'INSTANCE' ? 'vm' : type === 'PROGRAM' || type === 'V-PROGRAM' ? 'build' : 'other',
		createdAt: Number.isFinite(time) ? Math.round(time * 1000) : null,
		exists: body?.status === 'processed' || body?.status === 'pending'
	};
}

/**
 * What each charged resource is and whether it still exists. One that cannot
 * be read is left out; the view then shows it without a name.
 * @param {string[]} ids @param {{ fetch?: typeof fetch }} [options]
 * @returns {Promise<Record<string, ResourceInfo>>}
 */
export async function readResources(ids, { fetch: fetchImpl } = {}) {
	const pairs = await Promise.all(
		ids.map(async (id) => {
			try {
				const res = await readFetch(`${ALEPH_API}/api/v0/messages/${id}`, tr().usage.read, { tries: 1, ...(fetchImpl ? { fetch: fetchImpl } : {}) });
				return res.ok ? [id, resourceInfoOf(await res.json())] : null;
			} catch {
				return null;
			}
		})
	);
	return Object.fromEntries(pairs.filter((p) => p !== null));
}

/** At most this many resources are looked up, newest first. */
const LOOKUPS = 12;

/**
 * The usage of `address` from `since` on, with what each resource is.
 * `exact` is false when the history could not be read from its start, or when
 * the balance it leads to is not the balance Aleph reports (`balance`, when
 * the caller has it).
 * @param {string} address
 * @param {{ since: number, balance?: number | null, fetch?: typeof fetch, maxPages?: number, dayOf?: (at: number) => string }} options
 */
export async function readUsage(address, { since, balance = null, fetch: fetchImpl, maxPages, dayOf }) {
	const { entries, complete } = await readCreditHistory(address, { maxPages, fetch: fetchImpl });
	const usage = usageOf(entries, { since, dayOf });
	const info = await readResources(usage.resources.slice(0, LOOKUPS).map((r) => r.id), { fetch: fetchImpl });
	const exact = complete && (balance == null || Math.abs(balance - usage.left) < 1);
	return { ...usage, left: balance ?? usage.left, exact, info };
}

/** Hours with one decimal at this hourly price: 123456 credits at 57000 → 2.2. @param {number} credits @param {number} perHour */
export const hoursUsed = (credits, perHour) => (perHour > 0 ? Math.round((credits / perHour) * 10) / 10 : 0);
