// When the app speaks of a VM nobody deleted, and of which one (#450).
import { describe, expect, it } from 'vitest';
import { leftVms, leftVmState } from './left-vm.js';

const NOW = Date.parse('2026-11-29T12:00:00Z');
const H = 3_600_000;
const plan = (/** @type {Record<string, any>} */ o = {}) => ({ id: 'paperless-15', billing: 'stripe', periodEnd: '2026-12-01T00:00:00Z', renewsAt: '2026-12-01T00:00:00Z', cancelAtPeriodEnd: false, heldGrant: null, ...o });
const state = (/** @type {any} */ p, pays = /** @type {string | null} */ ('lespace'), now = NOW) => leftVmState(p, { pays, now });

describe('leftVmState', () => {
	it('speaks of the renewal within three days before it, of a long run at any other time', () => {
		expect(state(plan())).toBe('soon');
		expect(state(plan(), 'lespace', Date.parse('2026-11-27T23:59:00Z'))).toBe('long');
		expect(state(plan(), 'lespace', Date.parse('2026-12-01T00:00:00Z'))).toBe('long');
		expect(state(plan({ cancelAtPeriodEnd: true }))).toBe('long');
	});
	it('takes the period’s end for a package paid from the balance', () => {
		expect(state(plan({ billing: 'credits', renewsAt: null }))).toBe('soon');
	});
	it('speaks to a voucher only when its hours end before it does', () => {
		const voucher = (/** @type {number | null} */ hoursLeft) => plan({ id: 'paperless-voucher', billing: 'voucher', hoursLeft });
		expect(state(voucher(10))).toBe('long');
		expect(state(voucher(168))).toBeNull();
		expect(state(voucher(null))).toBeNull();
	});
	it('says nothing when it runs around the clock, or the package does not pay', () => {
		expect(state(plan({ id: 'paperless-always-backup' }))).toBeNull();
		expect(state(plan({ id: 'unknown' }))).toBeNull();
		for (const pays of ['app', 'wallet', null]) expect(state(plan(), pays), String(pays)).toBeNull();
		expect(state(null)).toBeNull();
	});
	it('hours that wait are always said', () => {
		expect(state(plan({ heldGrant: { since: null, vms: 1 } }), 'app', Date.parse('2026-12-10T00:00:00Z'))).toBe('held');
	});
});

describe('leftVms', () => {
	const old = { createdAt: NOW - 25 * H, payer: '0xAA' };
	const young = { createdAt: NOW - 2 * H, payer: '0xaa' };
	const other = { createdAt: NOW - 99 * H, payer: '0xbb' };
	it('names those older than a day before a renewal, every one when the hours wait', () => {
		expect(leftVms([old, young, other], 'soon', { owner: '0xaa', now: NOW })).toEqual([old]);
		expect(leftVms([old, young, other], 'held', { owner: '0xaa', now: NOW })).toEqual([old, young]);
		expect(leftVms([old, other], 'held', { now: NOW })).toEqual([old, other]);
		expect(leftVms([old], null, { now: NOW })).toEqual([]);
	});
});
