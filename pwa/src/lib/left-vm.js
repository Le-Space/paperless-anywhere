// A VM nobody deleted (#450): it keeps its place at Aleph when the package's
// hours are used up, and uses up the next month's as soon as they arrive.
// Shortly before a renewal the app says that one still exists; if the
// renewal came with the account empty and a VM still there, Le Space Credits
// hold the new hours back (`plan.heldGrant`) until the person decides. At any
// other time it speaks of a VM that has been there for more than a day (#451),
// which is also how someone without a mail address (a voucher) hears of it.
import { ALWAYS_HOURS, planOf } from './credits.js';

/** Before a renewal, the app warns from this many hours on. */
export const RENEWAL_WARN_HOURS = 72;
/** A VM this young is one someone is working with: no warning. */
export const LEFT_AFTER_HOURS = 24;

const H = 3_600_000;

/**
 * What to say: 'held' (the new hours wait), 'soon' (the package renews within
 * three days), 'long' (any other time), or null where hours cannot run out
 * unnoticed: a package around the clock, a voucher whose hours reach its end.
 * Only where the package pays the VM.
 * @param {any} plan creditsBalance().plan
 * @param {{ pays: string | null, now?: number }} o
 * @returns {'held' | 'soon' | 'long' | null}
 */
export function leftVmState(plan, { pays, now = Date.now() }) {
	if (!plan) return null;
	if (plan.heldGrant) return 'held';
	if (pays !== 'lespace') return null;
	const end = Date.parse(plan.periodEnd ?? '');
	if (plan.billing === 'voucher') return plan.hoursLeft != null && now + plan.hoursLeft * H < end ? 'long' : null;
	const hours = planOf(plan.id)?.hours;
	if (hours == null || hours >= ALWAYS_HOURS) return null;
	const at = Date.parse(plan.renewsAt ?? plan.periodEnd ?? '');
	return !plan.cancelAtPeriodEnd && at > now && at - now <= RENEWAL_WARN_HOURS * H ? 'soon' : 'long';
}

/**
 * Which of the vault's VMs the notice is about: all that the package pays
 * when the hours wait, else those that exist for more than a day.
 * @template {{ createdAt: number, payer: string }} T
 * @param {T[]} vms @param {'held' | 'soon' | 'long' | null} state
 * @param {{ owner?: string | null, now?: number }} o owner: the account that pays them, when known
 * @returns {T[]}
 */
export function leftVms(vms, state, { owner = null, now = Date.now() } = {}) {
	if (!state) return [];
	const paid = owner ? vms.filter((v) => v.payer.toLowerCase() === owner.toLowerCase()) : vms;
	return state === 'held' ? paid : paid.filter((v) => now - v.createdAt > LEFT_AFTER_HOURS * H);
}
