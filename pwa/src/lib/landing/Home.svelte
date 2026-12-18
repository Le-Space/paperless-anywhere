<script>
	// The first page: one sentence, one button, and three short answers that
	// each lead to their page. Everything else is on the sub-pages.
	import { onMount } from 'svelte';
	import NgxText from '$lib/NgxText.svelte';
	import Install from '$lib/Install.svelte';
	import { install } from '$lib/i18n/install.js';
	import { texts } from './i18n.js';
	import { movedAnchor, pagePath } from './pages.js';
	import { livePlans } from './plans.svelte.js';
	import { euro } from './seo.js';

	const APP = '/app/';
	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	const plans = livePlans();
	const from = $derived(euro(lang, Math.min(...plans.current.map((p) => p.priceCredits))));
	// Where each of the three points is told in full. The middle one leads to
	// what the hardware does not check: the claim never stands without it.
	const more = $derived([
		{ id: 'resilience', href: pagePath('resilient', lang), text: t.site.more },
		{ id: 'trust', href: `${pagePath('confidential', lang)}#trust-open`, text: t.trust.gapsTitle },
		{ id: 'schedule', href: pagePath('prices', lang), text: t.site.more }
	]);

	// This was one long page once: a link to one of its sections goes on to the
	// page that has it now. Without scripts the links below lead there.
	onMount(() => {
		const follow = () => {
			const to = movedAnchor(location.hash, lang);
			if (to) location.replace(to);
		};
		follow();
		addEventListener('hashchange', follow);
		return () => removeEventListener('hashchange', follow);
	});
</script>

<section class="hero">
	<p class="kicker data">{t.hero.kicker}</p>
	<!-- One sentence, one changing word. A screen reader gets the sentence with
	     all three words and no announcement of the change; the changing part is
	     decoration to it. CSS only: three turns, then it stands still on the
	     first word, and with reduced motion it stands from the start. -->
	<h1 aria-label={t.hero.full} data-testid="hero-title">
		<span aria-hidden="true">{t.hero.before}
			<span class="swap">{#each t.hero.words as w, i}<span class="word w{i}">{w}</span>{' '}{/each}</span>
		</span>
	</h1>
	<!-- The first mention of Paperless-ngx on the page links to the project. -->
	<p class="lead" data-testid="hero-lead"><NgxText text={t.hero.lead} link /></p>
	<p class="actions"><a class="cta" href={APP}>{t.open} →</a><span class="hint">{t.openHint}</span></p>
	<!-- Beside the way into the app: as an app of its own (shown in the browser only). -->
	<div class="install"><Install t={install[lang]} place="landing" /></div>
	<ul class="points">
		{#each t.points as p, i}
			<li id={more[i].id === 'trust' ? 'trust' : undefined}>
				<h2>{p.t}</h2>
				<p>{p.d}</p>
				<p class="more"><a href={more[i].href} data-testid={`point-${more[i].id}`}>{more[i].text} →</a></p>
			</li>
		{/each}
	</ul>
	<!-- The ids are what links to the former sections land on. -->
	<p class="strip" data-testid="home-strip">
		<strong id="prices" data-testid="price-from">{t.site.priceFrom(from)}</strong>
		<a class="cta" href="/app/" data-testid="home-closing-start">{t.open} →</a>
		<a href={pagePath('prices', lang)}>{t.site.allPrices} →</a>
		<a id="faq" href={pagePath('faq', lang)}>{t.faq.title} →</a>
	</p>
</section>

<style>
	.hero { padding-top: 3rem; }
	/* The hero's lead: two lines, short. */
	.hero .lead { max-width: 38rem; font-size: 1.2rem; line-height: 1.6; }
	.kicker { color: var(--accent-text); text-transform: uppercase; letter-spacing: 0.12em; margin: 0 0 1rem; }
	/* The three words lie on top of each other in one cell, which is as wide and
	   as high as the largest: the line below never moves when the word changes. */
	.swap { display: grid; }
	.word { grid-area: 1 / 1; color: var(--accent-text); opacity: 0; }
	.w0 { opacity: 1; }
	@media (min-width: 600px) {
		.word { white-space: nowrap; }
	}
	@media (prefers-reduced-motion: no-preference) {
		.w0 { animation: word-first 9s ease-in-out 3 both; }
		.w1 { animation: word-second 9s ease-in-out 3 both; }
		.w2 { animation: word-third 9s ease-in-out 3 both; }
	}
	/* One turn is nine seconds, three for each word. The first is there at the
	   start and at the end of a turn, so the turns join and the last one ends on it. */
	@keyframes word-first { 0%, 28% { opacity: 1; } 33%, 95% { opacity: 0; } 100% { opacity: 1; } }
	@keyframes word-second { 0%, 33% { opacity: 0; } 38%, 61% { opacity: 1; } 66%, 100% { opacity: 0; } }
	@keyframes word-third { 0%, 66% { opacity: 0; } 71%, 95% { opacity: 1; } 100% { opacity: 0; } }
	.install:empty { display: none; }
	.install { margin: 0.25rem 0 0; }

	.points { margin-top: 2.5rem; }
	.points li { border-top: 4px solid var(--accent); display: flex; flex-direction: column; scroll-margin-top: 1rem; }
	.points .more { margin-top: auto; padding-top: 0.8rem; }
	.strip { margin: 2rem 0 1rem; padding: 1rem 1.25rem; background: var(--surface-2); border-radius: var(--radius); display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; align-items: center; }
	.strip strong { margin-right: auto; }
	/* The button first on a phone, where each part takes a line. */
	.strip .cta { padding: 0.6rem 1.2rem; }
</style>
