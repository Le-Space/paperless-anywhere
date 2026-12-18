<script>
	// "How it works": the four steps, what Paperless-ngx is, and who it is for.
	import { NGX_URL } from '$lib/NgxText.svelte';
	import PageBody from './PageBody.svelte';
	import { texts } from './i18n.js';

	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	const toc = $derived([{ id: 'how', title: t.how.title }, { id: 'paperless-ngx', title: t.ngx.title }, { id: 'audience', title: t.audience.title }]);
</script>

<PageBody {lang} {toc} related={['what-is-ngx', 'account', 'voucher']}>
	<section id="how">
		<h1>{t.how.title}</h1>
		<ol class="steps">
			{#each t.how.steps as s, i}<li><span class="n data">0{i + 1}</span><h2>{s.t}</h2><p>{s.d}</p></li>{/each}
		</ol>
	</section>

	<section id="paperless-ngx">
		<h2>{t.ngx.title}</h2>
		<p class="lead">{t.ngx.lead}</p>
		<ul class="cards" data-testid="ngx-features">
			{#each t.ngx.items as item}<li><h3>{item.t}</h3><p>{item.d}</p></li>{/each}
		</ul>
		<p class="ngx-after">{t.ngx.after} <a href={NGX_URL} rel="noopener">{t.ngx.links.project}</a> · <a href="https://docs.paperless-ngx.com/#features" rel="noopener">{t.ngx.links.docs}</a></p>
		<p class="disclaimer" data-testid="ngx-disclaimer">{t.disclaimer}</p>
	</section>

	<section id="audience">
		<h2>{t.audience.title}</h2>
		<p class="lead">{t.audience.lead}</p>
		<ul class="audience" data-testid="audience">
			{#each t.audience.items as item}<li><strong>{item.who}</strong> {item.what}</li>{/each}
		</ul>
	</section>
</PageBody>

<style>
	.ngx-after { margin: 1rem 0 0; color: var(--text-2); font-size: 0.95rem; }
	.audience { max-width: 46rem; margin: 0.75rem 0 0; padding-left: 1.2rem; color: var(--text-2); display: grid; gap: 0.5rem; }
	.audience strong { color: var(--text); }
</style>
