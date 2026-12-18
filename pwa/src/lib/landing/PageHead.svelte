<script>
	// The <head> of a page of the site: what search engines read and what a
	// shared link shows on X, LinkedIn, Telegram and wherever else a preview is
	// drawn (seo.js). In the HTML itself, since crawlers run no scripts.
	import { PLANS } from '$lib/credits.js';
	import { ORGANIZATION } from './i18n.js';
	import { X_ACCOUNT, pageMeta, structuredData } from './seo.js';

	/** @type {{ lang: 'de' | 'en', page: import('./pages.js').PageKey }} */
	let { lang, page } = $props();
	const m = $derived(pageMeta(page, lang, PLANS));
	const structured = $derived(JSON.stringify(structuredData(page, lang, PLANS)).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{m.title}</title>
	<meta name="description" content={m.description} />
	<meta name="author" content={ORGANIZATION.name} />
	<!-- Indexed, and a preview may use the whole image and as much text as it likes. -->
	<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
	<link rel="canonical" href={m.url} />
	<link rel="alternate" hreflang="de" href={m.alternates.de} />
	<link rel="alternate" hreflang="en" href={m.alternates.en} />
	<link rel="alternate" hreflang="x-default" href={m.alternates.de} />
	<!-- Open Graph: LinkedIn, Telegram, Facebook, Signal, WhatsApp, Mastodon, Slack. -->
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Paperless anywhere" />
	<meta property="og:url" content={m.url} />
	<meta property="og:title" content={m.shareTitle} />
	<meta property="og:description" content={m.shareDescription} />
	<meta property="og:locale" content={m.locale} />
	<meta property="og:locale:alternate" content={m.localeAlternate} />
	<meta property="og:image" content={m.image} />
	<meta property="og:image:secure_url" content={m.image} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={m.imageAlt} />
	<!-- X: the large card, with Le Space's account. -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:site" content={X_ACCOUNT} />
	<meta name="twitter:title" content={m.shareTitle} />
	<meta name="twitter:description" content={m.shareDescription} />
	<meta name="twitter:image" content={m.image} />
	<meta name="twitter:image:alt" content={m.imageAlt} />
	<!-- Structured data for search engines, from this site's own texts (no third-party content); `<` escaped. -->
	{@html `<script type="application/ld+json">${structured}</script>`}
</svelte:head>
