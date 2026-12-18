<script>
	// What used up the package (#450): read when the fold is opened, from Aleph's
	// public credit history of the account that pays the machine (usage.js).
	import { PAPERLESS_CREDITS_PER_HOUR, alephBalance, amount } from '$lib/balances.js';
	import { creditsAccount } from '$lib/credits.js';
	import { loadProfile, vmPayer } from '$lib/profile.js';
	import { hoursUsed, readUsage } from '$lib/usage.js';
	import { format, lang, t } from '$lib/i18n/index.js';

	/** @type {{ master: Uint8Array, since?: string | number | null, version?: number }} */
	let { master, since = null, version = 0 } = $props();

	const DAY = 86_400_000;
	let open = $state(false);
	let busy = $state(false);
	let error = $state('');
	let noAccount = $state(false);
	/** @type {(Awaited<ReturnType<typeof readUsage>> & { since: number }) | null} */
	let usage = $state(null);
	const x = $derived($t.usage);
	const hours = (/** @type {number} */ credits) => x.hours(amount(hoursUsed(credits, PAPERLESS_CREDITS_PER_HOUR), 1, $lang));
	const leftVm = $derived(Boolean(usage && usage.left < PAPERLESS_CREDITS_PER_HOUR && usage.resources.some((r) => usage?.info[r.id]?.kind === 'vm' && usage.info[r.id].exists)));

	async function read() {
		busy = true;
		error = '';
		try {
			const payer = vmPayer(await loadProfile(master), creditsAccount(master).address);
			noAccount = !payer;
			if (!payer) return void (usage = null);
			const from = since ? new Date(since).getTime() : Date.now() - 30 * DAY;
			const balance = await alephBalance(payer).then((b) => b.credits);
			usage = { ...(await readUsage(payer, { since: from, balance })), since: from };
		} catch (e) {
			error = x.failed(e instanceof Error ? e.message : String(e));
		} finally {
			busy = false;
		}
	}
	// Again when the profile or the period changed, but only while the fold is open.
	$effect(() => {
		version;
		since;
		if (open) read();
	});
</script>

<details class="usage" bind:open data-testid="usage">
	<summary>{x.title}</summary>
	{#if error}<p class="warn" role="alert" data-testid="usage-error">{error}</p>
	{:else if noAccount}<p class="hint" data-testid="usage-none">{x.noAccount}</p>
	{:else if !usage}<p class="hint">{x.loading}</p>
	{:else}
		<p class="sum" data-testid="usage-sum">
			{x.since(format.date(usage.since, undefined, $lang))}:
			<strong data-testid="usage-credited">{hours(usage.start + usage.received - usage.returned)}</strong> {x.credited},
			<strong data-testid="usage-spent">{hours(usage.spent)}</strong> {x.spent},
			<strong data-testid="usage-left">{hours(usage.left)}</strong> {x.left}.
		</p>
		{#if leftVm}<p class="low" role="alert" data-testid="usage-left-vm">{x.leftVm}</p>{/if}
		{#if !usage.exact}<p class="hint" data-testid="usage-estimate">{x.estimate}</p>{/if}
		{#if !usage.resources.length}
			<p class="hint" data-testid="usage-nothing">{x.nothing}</p>
		{:else}
			<p class="label">{x.byResource}</p>
			<ul>
				{#each usage.resources as r (r.id)}
					{@const info = usage.info[r.id]}
					<li data-testid="usage-resource">
						<span><strong>{x.kind[info?.kind ?? 'unknown']}</strong>{#if info},{' '}{#if info.createdAt}{x.created(format.dateTime(info.createdAt, undefined, $lang))},{/if}{' '}<span class:alive={info.exists}>{info.exists ? x.exists : x.deleted}</span>{/if}</span>
						<span class="n">{hours(r.spent)}</span>
						{#if r.unpaid >= 1}<small class="hint" data-testid="usage-unpaid">{x.unpaid(hours(r.unpaid))}</small>{/if}
					</li>
				{/each}
			</ul>
			{#if usage.days.length}
				<p class="label">{x.byDay}</p>
				<ul>
					{#each usage.days as d (d.day)}
						<li data-testid="usage-day"><span>{format.date(`${d.day}T12:00:00`, undefined, $lang)}</span> <span class="n">{hours(d.spent)}</span></li>
					{/each}
				</ul>
			{/if}
		{/if}
		<p class="hint small">{x.source} <button type="button" class="link" onclick={read} disabled={busy} data-testid="usage-reload">{x.reload}</button></p>
	{/if}
</details>

<style>
	.usage { margin: 0.75rem 0 0; font-size: 0.9rem; }
	.usage summary { color: var(--text-2); cursor: pointer; }
	.hint { color: var(--text-2); }
	.small { font-size: 0.8rem; }
	.warn { color: var(--warn); }
	.sum { margin: 0.5rem 0; }
	.label { color: var(--text-2); margin: 0.6rem 0 0; }
	ul { list-style: none; padding: 0; margin: 0.3rem 0; }
	li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 0.75rem; padding: 0.15rem 0; }
	li small { flex-basis: 100%; }
	.n { font-variant-numeric: tabular-nums; white-space: nowrap; }
	.alive { font-weight: 600; }
	.low { margin: 0.5rem 0; padding: 0.6rem 0.8rem; border-radius: var(--radius-sm); background: var(--warn-bg); color: var(--warn); }
	.link { background: none; border: none; color: var(--text-2); text-decoration: underline; padding: 0; font: inherit; cursor: pointer; }
</style>
