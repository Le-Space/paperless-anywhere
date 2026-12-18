<script>
	// The header of every page: the name (the way home from a sub-page), the
	// pages, the languages. On a phone the pages are in a menu, a fold that
	// opens without scripts.
	import Logo from '$lib/Logo.svelte';
	import { LANGS, texts } from './i18n.js';
	import { NAV, pagePath } from './pages.js';

	/** @type {{ lang: 'de' | 'en', page: import('./pages.js').PageKey, remember: (lang: 'de' | 'en') => void }} */
	let { lang, page, remember } = $props();
	const t = $derived(texts[lang]);
</script>

{#snippet pages()}
	{#each NAV as n (n.page)}
		<a href={pagePath(n.page, lang)} aria-current={page === n.page ? 'page' : undefined}>{t.nav[n.word]}</a>
	{/each}
{/snippet}

<!-- Real links: each language has its own address, and each page its counterpart. -->
{#snippet langs(/** @type {string} */ prefix)}
	<div class="langs" role="group" aria-label="Language">
		{#each LANGS as l}
			<a class="lang" class:on={lang === l} href={pagePath(page, l)} hreflang={l} lang={l} aria-current={lang === l ? 'page' : undefined} onclick={() => remember(l)} data-testid={`${prefix}lang-${l}`}>{l.toUpperCase()}</a>
		{/each}
	</div>
{/snippet}

<header class="top">
	<!-- On the first page the name is no link: one is there already. -->
	<div class="brand" data-testid="brand">
		{#if page === 'home'}<Logo size={34} />{:else}<Logo size={34} href={pagePath('home', lang)} label={t.site.home} />{/if}
	</div>
	<nav class="wide" aria-label={t.site.pages} data-testid="site-nav">{@render pages()}</nav>
	<div class="wide">{@render langs('')}</div>
	{#if page !== 'home'}<a class="start wide" href="/app/" data-testid="header-start">{t.site.start} →</a>{/if}
	<details class="menu" data-testid="site-menu">
		<summary>{t.site.menu}</summary>
		<nav aria-label={t.site.pages}>{@render pages()}{@render langs('menu-')}</nav>
	</details>
</header>

<style>
	.top { max-width: 1040px; margin: 0 auto; padding: 1rem var(--gutter); display: flex; align-items: center; gap: 1.25rem; position: relative; }
	.brand { min-width: 0; margin-right: auto; }
	nav.wide { display: flex; gap: 1.1rem; font-size: 0.9rem; }
	nav a { color: var(--text-2); text-decoration: none; white-space: nowrap; }
	nav a:hover, nav a[aria-current] { color: var(--text); }
	nav.wide a[aria-current] { box-shadow: 0 2px 0 var(--accent); }
	.langs { display: flex; gap: 0.25rem; }
	.lang { font-family: var(--mono); font-size: 0.75rem; padding: 0.25rem 0.55rem; background: transparent; color: var(--text-2); border: 1px solid var(--line); border-radius: 999px; text-decoration: none; }
	.lang.on { background: var(--cta-bg); color: var(--cta-text); border-color: var(--cta-bg); }
	.start { padding: 0.4rem 0.9rem; border-radius: 999px; background: var(--cta-bg); color: var(--cta-text); font-weight: 600; font-size: 0.85rem; text-decoration: none; white-space: nowrap; }

	.menu { display: none; }
	.menu summary { list-style: none; font-size: 0.85rem; padding: 0.3rem 0.8rem; min-height: 2rem; display: flex; align-items: center; border: 1px solid var(--line); border-radius: 999px; color: var(--text); cursor: pointer; }
	.menu summary::-webkit-details-marker { display: none; }
	.menu nav { position: absolute; left: var(--gutter); right: var(--gutter); top: 100%; z-index: 5; display: grid; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 0.5rem; }
	.menu nav > a { padding: 0.7rem 0.75rem; font-size: 1rem; color: var(--text); border-radius: var(--radius-sm); }
	.menu nav > a[aria-current] { background: var(--surface-2); }
	.menu .langs { padding: 0.6rem 0.75rem 0.4rem; border-top: 1px solid var(--line); margin-top: 0.3rem; }
	.menu .lang { padding: 0.35rem 0.8rem; font-size: 0.8rem; }

	@media (max-width: 860px) {
		.wide { display: none !important; }
		.menu { display: block; }
	}
</style>
