// The packages a page shows: the list the build knows, replaced by the credits
// service's own once it has answered (the prerendered HTML holds the first).
import { PLANS, creditsCatalog } from '$lib/credits.js';

/** Call while a component is set up; `current` follows the service's list. */
export function livePlans() {
	let plans = $state(PLANS);
	$effect(() => {
		creditsCatalog()
			.then((c) => {
				if (c?.plans?.length) plans = c.plans;
			})
			.catch(() => {});
	});
	return {
		get current() {
			return plans;
		}
	};
}
