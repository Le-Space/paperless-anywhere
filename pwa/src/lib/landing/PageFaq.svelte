<script>
	// "FAQ": every question, in groups, each with an anchor of its own, then
	// help, how to reach Le Space, and how to report a security issue (SECURITY.md).
	import { onMount } from 'svelte';
	import Help from '$lib/Help.svelte';
	import { help } from '$lib/i18n/help.js';
	import PageBody from './PageBody.svelte';
	import { texts } from './i18n.js';

	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	const groups = $derived(Object.keys(t.faq.groups).map((key) => ({ key, id: `faq-${key}`, title: t.faq.groups[key], items: t.faq.items.filter((/** @type {any} */ i) => i.group === key) })));
	const toc = $derived([...groups.map((g) => ({ id: g.id, title: g.title })), { id: lang === 'en' ? 'help' : 'hilfe', title: help[lang].title }]);

	// A link to a question finds its answer open.
	onMount(() => {
		const openTarget = () => {
			const id = decodeURIComponent(location.hash.slice(1));
			const item = id ? document.getElementById(id) : null;
			if (!(item instanceof HTMLDetailsElement) || !item.closest('.faq') || item.open) return;
			item.open = true;
			item.scrollIntoView();
		};
		openTarget();
		addEventListener('hashchange', openTarget);
		return () => removeEventListener('hashchange', openTarget);
	});
</script>

<PageBody {lang} {toc}>
	<section id="faq">
		<h1>{t.faq.title}</h1>
		{#each groups as group, g (group.key)}
			<h2 id={group.id}>{group.title}</h2>
			<div class="faq">
				{#each group.items as item, i (item.id)}
					<details id={item.id} open={g === 0 && i === 0}>
						<summary>{item.q}</summary>
						<p>{item.a}</p>
						{#if item.tips}<ul>{#each item.tips as tip}<li>{tip}</li>{/each}</ul>{/if}
						{#if item.after}<p>{item.after}</p>{/if}
						{#if item.links}<p class="links">{#each item.links as link}<a href={link.href} rel="noopener">{link.text}</a>{/each}</p>{/if}
						{#if item.more}<p><a href={item.more.href} rel="noopener">{item.more.text}</a></p>{/if}
					</details>
				{/each}
			</div>
		{/each}
	</section>

	<section class="support">
		<Help t={help[lang]} {lang} faq="#faq" open />
	</section>
</PageBody>

<style>
	h2 { font-size: 1.25rem; margin: 2rem 0 0.75rem; scroll-margin-top: 1rem; }
</style>
