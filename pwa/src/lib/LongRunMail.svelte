<script>
	// The mail Le Space Credits send when a VM has been running for more than a
	// day (#451): on by default, switched here or by the link in the mail.
	import { setLongRunMail } from '$lib/credits.js';
	import { t } from '$lib/i18n/index.js';

	/** on: as the service has it, null where this package gets no such mail (or the service is older). @type {{ master: Uint8Array, on: boolean | null }} */
	let { master, on } = $props();
	let checked = $state(false);
	let busy = $state(false);
	let error = $state('');
	$effect(() => {
		checked = on === true;
	});

	async function change() {
		const wanted = checked;
		busy = true;
		error = '';
		try {
			checked = await setLongRunMail(master, wanted);
		} catch (e) {
			checked = !wanted;
			error = e instanceof Error ? e.message : String(e);
		} finally {
			busy = false;
		}
	}
</script>

{#if on != null}
	<div class="mail" data-testid="long-run-mail">
		<label><input type="checkbox" bind:checked onchange={change} disabled={busy} data-testid="long-run-mail-box" /> <span>{$t.leftVm.mail}<br /><small>{$t.leftVm.mailHint}</small></span></label>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
	</div>
{/if}

<style>
	.mail { margin: 0.9rem 0; }
	label { display: flex; align-items: flex-start; gap: 0.6rem; }
	input { margin-top: 0.3rem; }
	small { color: var(--text-2); }
	.error { color: var(--danger); }
</style>
