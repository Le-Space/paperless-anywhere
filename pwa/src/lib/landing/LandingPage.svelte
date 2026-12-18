<script>
	// One page of the site, in one language: the routes name which.
	import Site from './Site.svelte';
	import Home from './Home.svelte';
	import PageHow from './PageHow.svelte';
	import PageConfidential from './PageConfidential.svelte';
	import PageResilient from './PageResilient.svelte';
	import PagePrices from './PagePrices.svelte';
	import PageFaq from './PageFaq.svelte';

	const BODIES = { home: Home, how: PageHow, confidential: PageConfidential, resilient: PageResilient, prices: PagePrices, faq: PageFaq };
	/** @type {{ lang: 'de' | 'en', page: import('./pages.js').PageKey }} */
	let { lang, page } = $props();
	const Body = $derived(BODIES[page]);
</script>

<Site {lang} {page}>
	<Body {lang} />
</Site>
