<script>
	// The frame of every page of the site: what search engines and link
	// previews read, the header with the navigation, the page, the footer.
	// German pages live at the root, English ones under /en/ (pages.js); each is
	// rendered at build time in its language. The app is at /app/ on the same origin.
	import { onMount } from 'svelte';
	import PageHead from './PageHead.svelte';
	import SiteHeader from './SiteHeader.svelte';
	import SiteFooter from './SiteFooter.svelte';
	import { linkManifest } from '$lib/web-manifest.js';
	import './site.css';

	/** @type {{ lang: 'de' | 'en', page: import('./pages.js').PageKey, children: import('svelte').Snippet }} */
	let { lang, page, children } = $props();

	// The page someone is on is the language they chose: the licence page and
	// the app's way back read it.
	function remember(/** @type {'de' | 'en'} */ l) {
		try {
			localStorage.setItem('paperless-lang', l);
		} catch {
			/* not remembered */
		}
	}

	// After a change of page inside the site the shell's <html lang> follows.
	$effect(() => {
		document.documentElement.lang = lang;
		linkManifest(lang);
	});
	onMount(() => remember(lang));
</script>

<PageHead {lang} {page} />

<div class="site">
	<SiteHeader {lang} {page} {remember} />
	<main class:sub={page !== 'home'}>
		{@render children()}
	</main>
	<SiteFooter {lang} />
</div>
