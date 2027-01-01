// A local stand-in for le-space-credits, on 127.0.0.1 only: the routes the
// package card uses, with made-up answers. It checks no signature; the unit
// tests do. GET /__requests lists what it received, POST /__state sets
// whether a Stripe-billed plan runs and whether it can still be withdrawn.
// `fromBalance`: the plan is paid from the balance; `planWithdrawn`: a plan
// was withdrawn within the last 30 days (le-space-credits#119).
// Never the real service.
import { createServer } from 'node:http';

const PORT = Number(process.env.MOCK_CREDITS_PORT ?? 4422);
const ORIGIN = process.env.MOCK_CREDITS_ORIGIN ?? 'http://localhost:4421';

const RENEWS_AT = '2026-12-01T00:00:00.000Z';
const WITHDRAWAL = {
	version: '1',
	de: 'Beispieltext zum Widerruf: Ich verlange ausdrücklich, dass vor Ablauf der Widerrufsfrist begonnen wird.',
	en: 'Example withdrawal text: I expressly request an early start.'
};
const RECEIVED_AT = '2026-11-11T10:15:00.000Z';

const PAYER = '0x' + '5'.repeat(40);
const OFFER = { month_credits: 150, month_price_cents: 150, year_price_cents: 1800, year_days: 365, copies: 3, quota_gib: 32, retention_days: 30 };
// `backup`: null (the service pays no backups), 'none', 'line', 'paid', 'soon', 'week', 'ended' or 'over'.
let state = { plan: true, cancelled: false, withdrawable: false, backup: null, offered: false, included: false, vouchers: false, termsDue: false, voucherRunning: false, voucherGranted: false, network: null, buildShort: false, terms7: false, acceptedTerms: '6', newCustomer: false, fromBalance: false, planWithdrawn: false, planId: 'paperless-30', held: false, mail: true };
// With `included`, the packages offered carry the backup in their price (le-space-credits#72).
const PACKAGES_INCLUDED = [{ id: 'paperless-15-backup', hours: 15, price_credits: 640, backup_included: true }, { id: 'paperless-100-backup', hours: 100, price_credits: 1640, backup_included: true }, { id: 'paperless-always-backup', hours: 730, price_credits: 9050, backup_included: true }];
const BACKUPS = {
	none: { funded_until: null, active: false, renews_with_plan: false, retention_until: null, notice: null },
	line: { funded_until: RENEWS_AT, active: true, renews_with_plan: true, retention_until: '2026-12-31T00:00:00.000Z', notice: null },
	paid: { funded_until: '2027-11-13T00:00:00.000Z', active: true, renews_with_plan: false, retention_until: '2027-12-13T00:00:00.000Z', notice: null },
	soon: { funded_until: '2026-12-06T00:00:00.000Z', active: true, renews_with_plan: false, retention_until: '2027-01-05T00:00:00.000Z', notice: { kind: 'expires_soon', funded_until: '2026-12-06T00:00:00.000Z', retention_until: '2027-01-05T00:00:00.000Z', days_left: 23, retention_days_left: 53 } },
	week: { funded_until: '2026-11-18T00:00:00.000Z', active: true, renews_with_plan: false, retention_until: '2026-12-18T00:00:00.000Z', notice: { kind: 'expires_soon', funded_until: '2026-11-18T00:00:00.000Z', retention_until: '2026-12-18T00:00:00.000Z', days_left: 5, retention_days_left: 35 } },
	ended: { funded_until: '2026-11-03T00:00:00.000Z', active: false, renews_with_plan: false, retention_until: '2026-12-03T00:00:00.000Z', notice: { kind: 'expired', funded_until: '2026-11-03T00:00:00.000Z', retention_until: '2026-12-03T00:00:00.000Z', days_left: -10, retention_days_left: 20 } },
	voucher: { funded_until: '2026-11-20T10:15:00.000Z', active: true, renews_with_plan: false, retention_until: '2026-12-20T10:15:00.000Z', notice: { kind: 'expires_soon', funded_until: '2026-11-20T10:15:00.000Z', retention_until: '2026-12-20T10:15:00.000Z', days_left: 7, retention_days_left: 37 } },
	over: { funded_until: '2026-09-01T00:00:00.000Z', active: false, renews_with_plan: false, retention_until: '2026-10-01T00:00:00.000Z', notice: { kind: 'retention_over', funded_until: '2026-09-01T00:00:00.000Z', retention_until: '2026-10-01T00:00:00.000Z', days_left: -73, retention_days_left: -43 } }
};
const backup = () => (state.backup ? { payer: PAYER, signer: null, tag: 'mock', network: 'calibration', data_sets: [], ...BACKUPS[state.backup] } : null);
/** @type {{ method: string, path: string, body: any }[]} */
let requests = [];

// A voucher's period (le-space-credits#73): no renewal, ends by itself.
const VOUCHER_END = '2026-11-20T10:15:00.000Z';
const voucherPlan = () => ({ id: 'paperless-voucher', period_start: RECEIVED_AT, period_end: VOUCHER_END, hours_left: state.voucherGranted ? 168 : 0, billing: 'voucher', state: 'ending', renews_at: null, cancel_at_period_end: false });
const plan = () => (state.voucherRunning ? voucherPlan() : { id: state.planId, period_start: '2026-11-01T00:00:00.000Z', period_end: RENEWS_AT, hours_left: state.held ? 0 : 20, billing: state.fromBalance ? 'credits' : 'stripe', renews_at: RENEWS_AT, cancel_at_period_end: state.cancelled, held_grant: state.held ? { since: '2026-11-01T00:10:00.000Z', vms: 1 } : null, long_run_mail: state.mail });

const EFFECTIVE_7 = '2027-01-07T00:00:00.000Z';
const TERMS_6 = { version: '6', date: '2026-11-01', url: 'https://credits.le-space.de/agb/6', sha256: 'ab', changes: [], effectiveAt: '2026-11-01T00:00:00.000Z' };
const TERMS_7 = { version: '7', date: '2026-11-24', url: 'https://credits.le-space.de/agb', sha256: 'cd', changes: 'Example change for the test', effectiveAt: EFFECTIVE_7 };
// `due` names the version to agree to (le-space-credits#115): 7 for a new customer (`newCustomer`), nothing for one who agreed to 6 before 7 was published.
const balanceTerms = () => ({
	accepted: state.acceptedTerms ? { version: state.acceptedTerms, url: `https://credits.le-space.de/agb/${state.acceptedTerms}`, sha256: 'ab', accepted_at: RECEIVED_AT } : null,
	current: '6',
	pending: { version: '7', effectiveAt: EFFECTIVE_7, publishedAt: '2026-11-24T00:00:00.000Z' },
	due: state.acceptedTerms !== '7' && state.newCustomer ? '7' : null
});

/** @type {Record<string, (body: any) => [number, any]>} */
const routes = {
	// The mail about a long-running VM (#451).
	'PUT /v1/vm/notice': (body) => {
		state.mail = body?.on === true;
		return [200, { on: state.mail }];
	},
	// Hours held back because of a left VM (#450): credited at once here.
	'POST /v1/vm/grant': () => {
		state.held = false;
		return [200, { held: null }];
	},
	// The VM's backup key released (le-space-credits backup signer), on the catalogue's network.
	'POST /v1/backup/authorize': () => [200, { payer: PAYER, signer: '0x00000000000000000000000000000000000000bb', tag: 'abcd1234', label: 'paperless-customer', network: state.network ?? 'calibration', funded_until: null }],
	// With `terms7`: version 6 in force, 7 announced for 2027-01-07 (le-space-credits#114).
	// The announced entry's link is the bare page, as an older service sent it: the app links /agb/7 itself.
	'GET /v1/terms': () => [200, state.terms7 ? { current: TERMS_6, pending: TERMS_7, withdrawal: WITHDRAWAL } : { current: null, pending: null, withdrawal: WITHDRAWAL }],
	'POST /v1/terms/accept': (body) => {
		state.acceptedTerms = String(body?.version);
		return [200, { version: state.acceptedTerms, sha256: 'ab', accepted_at: RECEIVED_AT }];
	},
	'GET /v1/packages': () => [200, { network: state.network, backup: { ...OFFER, plan_offered: state.offered, included_in_plans: state.included }, voucher: { offered: state.vouchers, prefix: 'PA' }, packages: state.included ? PACKAGES_INCLUDED : [{ id: 'paperless-10', hours: 10, price_credits: 400 }, { id: 'paperless-30', hours: 30, price_credits: 600 }, { id: 'paperless-80', hours: 80, price_credits: 1000 }], topups: [] }],
	'GET /v1/balance': () => [200, { credits: 1234, reserved: 0, lines_this_month: {}, package: state.plan || state.voucherRunning ? plan() : null, terms: state.terms7 ? balanceTerms() : {}, backup: backup() }],
	'GET /v1/purchases': () => [200, { purchases: [] }],
	'POST /v1/checkout': () => [200, { client_secret: 'cs_test_mock_secret', session_id: 'cs_test_mock' }],
	'POST /v1/subscribe': () => [200, { client_secret: 'cs_test_mock_secret' }],
	// A plan from the balance (le-space-credits#119): `waiver` asks for the early
	// start; within 30 days after a withdrawn plan a new one needs it.
	'PUT /v1/package': (body) => {
		if (body?.package && state.planWithdrawn && body?.waiver !== WITHDRAWAL.version) return [409, { error: 'a new plan within 30 days after a withdrawn one needs the declaration on withdrawal', code: 'PLAN_WITHDRAWN' }];
		if (body?.package) (state.plan = true), (state.fromBalance = true), (state.planId = body.package);
		return [200, { package: body?.package ?? null, period_start: '2026-11-01T00:00:00.000Z', period_end: RENEWS_AT }];
	},
	// The backup line of the subscription and the year at once (le-space-credits#69).
	'POST /v1/backup/subscription': () => {
		if (!state.offered) return [409, { error: 'not sold yet', code: 'NOT_YET' }];
		if (!state.plan) return [409, { error: 'no running subscription', code: 'NO_SUBSCRIPTION' }];
		if (state.included) return [409, { error: 'the plan includes the backup', code: 'BACKUP_INCLUDED' }];
		state.backup = 'line';
		return [200, { added: true, funded_until: RENEWS_AT }];
	},
	'POST /v1/backup/checkout': () => (state.offered ? [200, { client_secret: 'cs_test_mock_year' }] : [409, { error: 'not sold yet', code: 'NOT_YET' }]),
	// The start asks for the delegation; the mock has none, so a start ends here.
	'POST /v1/vm/authorize': () => [503, { error: 'no VM account in the mock', code: 'VM_OFF' }],
	// The price of one build of an own image: with "buildShort", the balance
	// does not cover it (a running package, Le Space balance 0).
	'POST /v1/image/build': () =>
		state.buildShort ? [402, { error: 'insufficient credits: 0 free, 30 needed' }] : [200, { owner: '0x00000000000000000000000000000000000000cc', aleph_credits: 2052000, charged_credits: 30, included: false }],
	// Made-up codes: one that works, one already redeemed by this account, one
	// whose hours are still to come; anything else does not exist.
	'POST /v1/voucher/redeem': (body) => {
		if (!state.vouchers) return [409, { error: 'not yet', code: 'NOT_YET' }];
		if (state.termsDue) return [412, { error: 'terms', code: 'TERMS' }];
		if (state.plan || state.voucherRunning) return [409, { error: 'a period runs', code: 'PERIOD_RUNNING' }];
		if (!/^PA-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(String(body?.code ?? ''))) return [400, { error: 'format', code: 'VOUCHER_FORMAT' }];
		if (body.code === 'PA-USED-USED-USED') return [409, { error: 'redeemed', code: 'VOUCHER_REDEEMED' }];
		if (body.code !== 'PA-ABCD-EFGH-JKLM' && body.code !== 'PA-WAIT-WAIT-WAIT') return [404, { error: 'unknown voucher', code: 'VOUCHER' }];
		state.voucherRunning = true;
		state.voucherGranted = body.code === 'PA-ABCD-EFGH-JKLM';
		state.backup = 'voucher';
		return [200, { redeemed: true, package: 'paperless-voucher', days: 7, hours: 168, always: true, period_start: RECEIVED_AT, period_end: VOUCHER_END, backup_until: VOUCHER_END, granted: state.voucherGranted }];
	},
	'POST /v1/portal': () => [200, { url: 'https://billing.stripe.com/p/session/test_mock' }],
	// The withdrawal function: a quote lists what can be withdrawn and changes
	// nothing; without `quote` it withdraws, ends the plan and names a refund.
	'POST /v1/withdrawal': (body) => {
		const listed = state.withdrawable && state.plan ? [{ subject: 'subscription', what: 'Paket 30 Stunden, Monatsabo', concluded_at: '2026-11-05T09:00:00.000Z', until: '2026-11-19T09:00:00.000Z' }] : [];
		if (body?.quote === true) return [200, { quote: true, withdrawable: listed }];
		if (!listed.length) return [409, { error: 'nothing to withdraw', code: 'NOTHING_TO_WITHDRAW' }];
		state.plan = false;
		state.withdrawable = false;
		return [200, { received_at: RECEIVED_AT, withdrawn: listed, refund: { refund_id: 'refund_mock_1', state: 'requested' } }];
	},
	'POST /v1/subscription/cancel': () => {
		if (!state.plan || state.cancelled) return [409, { error: 'no running subscription to cancel', code: 'NO_SUBSCRIPTION' }];
		state.cancelled = true;
		return [200, { kind: 'ordinary', received_at: RECEIVED_AT, effective_at: RENEWS_AT, confirmed_by_mail: true }];
	}
};

const server = createServer(async (req, res) => {
	const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
	res.setHeader('access-control-allow-origin', ORIGIN);
	res.setHeader('access-control-allow-methods', 'GET, POST, PUT, DELETE, OPTIONS');
	res.setHeader('access-control-allow-headers', 'content-type, x-ls-address, x-ls-timestamp, x-ls-signature');
	if (req.method === 'OPTIONS') return res.writeHead(204).end();
	let raw = '';
	for await (const chunk of req) raw += chunk;
	const body = raw ? JSON.parse(raw) : null;
	const send = (status, json) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json));
	if (url.pathname === '/__requests') return send(200, requests);
	if (url.pathname === '/__state' && req.method === 'POST') {
		state = { plan: Boolean(body?.plan), cancelled: false, withdrawable: Boolean(body?.withdrawable), backup: body?.backup in BACKUPS ? body.backup : null, offered: Boolean(body?.offered), included: Boolean(body?.included), vouchers: Boolean(body?.vouchers), termsDue: Boolean(body?.termsDue), voucherRunning: false, voucherGranted: false, network: body?.network === 'mainnet' || body?.network === 'calibration' ? body.network : null, buildShort: Boolean(body?.buildShort), terms7: Boolean(body?.terms7), acceptedTerms: String(body?.acceptedTerms ?? '6'), newCustomer: Boolean(body?.newCustomer), fromBalance: Boolean(body?.fromBalance), planWithdrawn: Boolean(body?.planWithdrawn), planId: 'paperless-30', held: Boolean(body?.held), mail: body?.mail !== false };
		requests = [];
		return send(200, state);
	}
	// The embedded Checkout's page: empty here, nothing is paid.
	if (url.pathname === '/pay') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>pay</title><p>Mock checkout</p>');
	const route = routes[`${req.method} ${url.pathname}`];
	if (!route) return send(404, { error: 'not found' });
	requests.push({ method: req.method ?? 'GET', path: url.pathname, body });
	const [status, json] = route(body);
	send(status, json);
});
server.listen(PORT, '127.0.0.1', () => console.log(`mock credits on http://127.0.0.1:${PORT}`));
