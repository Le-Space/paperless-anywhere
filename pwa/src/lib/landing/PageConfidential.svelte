<script>
	// "Confidential": what a TEE is, who holds which key and what the hardware
	// confirms and does not check, and the image of one's own.
	import PageBody from './PageBody.svelte';
	import Trust from './Trust.svelte';
	import OwnImage from './OwnImage.svelte';
	import { texts } from './i18n.js';

	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	const toc = $derived([{ id: 'tee', title: t.tee.title }, { id: 'trust', title: t.trust.title }, { id: 'image', title: t.ownImage.title }]);
</script>

<PageBody {lang} {toc} related={['same-software', 'own-device']}>
	<section class="intro">
		<h1>{t.pages.confidential.h1}</h1>
		<!-- The claim never stands alone: what the hardware does not check is one click below it. -->
		<p class="lead">{t.points[1].d} <a href="#trust-open" data-testid="intro-open">{t.trust.gapsTitle} ↓</a></p>
	</section>

	<section id="tee">
		<h2>{t.tee.title}</h2>
		<p class="lead">{t.tee.lead}</p>
		<ul class="cards">
			{#each t.tee.items as it}<li><h3>{it.t}</h3><p>{it.d}</p></li>{/each}
		</ul>
	</section>

	<section id="trust">
		<h2>{t.trust.title}</h2>
		<p class="claim-sub" data-testid="trust-sub">{t.trust.sub} · <a href="#trust-open">{t.trust.gapsTitle} ↓</a></p>
		<p class="lead">{t.trust.lead}</p>
		<Trust t={t.trust} {lang} />
	</section>

	<section id="image">
		<h2>{t.ownImage.title}</h2>
		<p class="lead">{t.ownImage.lead}</p>
		<OwnImage t={t.ownImage} app="/app/" />
	</section>
</PageBody>

<style>
	.claim-sub { margin: -0.25rem 0 0.75rem; font-weight: 600; }
	.claim-sub a { font-weight: 400; }
</style>
