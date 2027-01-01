<script>
	// A VM nobody deleted (left-vm.js, #450, #451): said when it has been there
	// for more than a day, before the package renews, and when Le Space Credits
	// hold the new hours back because of it.
	import { privateKeyToAccount } from 'viem/accounts';
	import { releaseHeldGrant } from '$lib/credits.js';
	import { alephPrivateKey } from '$lib/keys/derive.js';
	import { leftVms, leftVmState } from '$lib/left-vm.js';
	import { loadProfile } from '$lib/profile.js';
	import { removeVm } from '$lib/remove-vm.js';
	import { listVms } from '$lib/vm.js';
	import { format, lang, t, tr } from '$lib/i18n/index.js';

	/**
	 * confirm: the host's own dialog; onchange: a VM was deleted or the hours were credited.
	 * @type {{ master: Uint8Array, plan: any, pays: string | null, version?: number, confirm?: (question: string, yes: string) => Promise<boolean>, onchange?: () => void }}
	 */
	let { master, plan, pays, version = 0, confirm = undefined, onchange = () => {} } = $props();
	const ask = async (/** @type {string} */ question, /** @type {string} */ yes) => (confirm ? confirm(question, yes) : window.confirm(question));

	const app = privateKeyToAccount(alephPrivateKey(master));
	const shows = $derived(leftVmState(plan, { pays }));
	/** @type {{ itemHash: string, name: string, createdAt: number, crnHash: string | null, payer: string }[] | null} */
	let vms = $state(null);
	/** @type {Record<string, any>} */
	let profile = $state({});
	let busy = $state(false);
	let error = $state('');

	async function load(/** @type {'held' | 'soon' | 'long'} */ state) {
		try {
			const [p, list] = await Promise.all([loadProfile(master), listVms(app.address)]);
			profile = p;
			vms = leftVms(list, state, { owner: p.vmOwner ?? null });
			error = '';
		} catch {
			// Except for hours that wait, the notice is only a hint: nothing to alarm about.
			vms = null;
			error = state === 'held' ? tr().leftVm.unreadable : '';
		}
	}
	$effect(() => {
		version;
		if (shows) load(shows);
	});

	const run = async (/** @type {() => Promise<void>} */ step) => {
		busy = true;
		error = '';
		try {
			await step();
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			busy = false;
		}
	};
	const credit = (anyway = false) => run(async () => {
		await releaseHeldGrant(master, { anyway });
		onchange();
	});
	const creditAnyway = async () => {
		if (await ask(tr().leftVm.confirmAnyway, tr().leftVm.anyway)) await credit(true);
	};
	const remove = async (/** @type {NonNullable<typeof vms>[number]} */ vm) => {
		if (!(await ask(tr().leftVm.confirmRemove(vm.name), tr().leftVm.remove))) return;
		await run(async () => {
			profile = await removeVm({ master, app, profile: $state.snapshot(profile), vm, reason: 'paperless-anywhere: left VM deleted' });
			vms = (vms ?? []).filter((v) => v.itemHash !== vm.itemHash);
			// The service looks again at once; if Aleph still lists the VM, its job follows within minutes.
			if (shows === 'held' && !vms.length) await releaseHeldGrant(master);
			onchange();
		});
	};
	const x = $derived($t.leftVm);
	const when = (/** @type {number} */ ms) => format.dateTime(ms, { dateStyle: 'short', timeStyle: 'short' }, $lang);
	const day = (/** @type {string} */ iso) => format.date(iso, { day: '2-digit', month: '2-digit' }, $lang);
	// A VM in use is stopped with a backup, not deleted; on an empty account it no longer runs.
	const inUse = (/** @type {{ itemHash: string }} */ vm) => shows !== 'held' && profile.running?.instanceHash === vm.itemHash;
</script>

{#if shows === 'held' || (shows && vms?.length)}
	<div class="left" role={shows === 'held' ? 'alert' : 'status'} data-testid="left-vm" data-state={shows}>
		<p><strong>{shows === 'held' ? x.heldTitle : shows === 'soon' ? x.soonTitle(day(plan.renewsAt ?? plan.periodEnd)) : x.longTitle}</strong></p>
		<p>{shows === 'soon' ? x.soon : shows === 'long' ? x.long : vms && !vms.length ? x.heldGone : x.held}</p>
		{#if vms?.length}
			<ul>
				{#each vms as vm (vm.itemHash)}
					<li data-testid="left-vm-row">
						{vm.name}, {x.since(when(vm.createdAt))}{#if inUse(vm)} · {x.inUse}{:else}
							<button type="button" onclick={() => remove(vm)} disabled={busy} data-testid="left-vm-remove">{shows === 'held' ? x.removeAndCredit : x.remove}</button>{/if}
					</li>
				{/each}
			</ul>
			<p class="hint">{x.backups}</p>
		{/if}
		{#if shows === 'held'}
			<p class="row">
				{#if !vms || vms.length}<button type="button" class="plain" onclick={creditAnyway} disabled={busy} data-testid="left-vm-anyway">{x.anyway}</button>{/if}
				{#if !vms?.length}<button type="button" class="plain" onclick={() => credit()} disabled={busy} data-testid="left-vm-check">{x.check}</button>{/if}
			</p>
		{/if}
		{#if busy}<p class="hint" role="status">{x.working}</p>{/if}
		{#if error}<p class="error" role="alert" data-testid="left-vm-error">{error}</p>{/if}
	</div>
{/if}

<style>
	.left { margin: 0.75rem 0; padding: 0.75rem 1rem; background: var(--warn-bg); border-radius: var(--radius-sm); }
	.left p { margin: 0.35rem 0; }
	ul { margin: 0.5rem 0; padding: 0; list-style: none; }
	li { padding: 0.25rem 0; }
	button { display: block; margin-top: 0.4rem; padding: 0.45rem 1rem; }
	.row { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; }
	.plain { padding: 0; border: none; background: none; color: inherit; text-decoration: underline; }
	.hint { color: var(--text-2); font-size: 0.9rem; }
	.error { color: var(--danger); }
</style>
