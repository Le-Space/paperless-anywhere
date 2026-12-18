<script>
	// The body of a sub-page: its sections, beside them the list of what is on
	// the page (a fold on a phone), then the questions that belong to it, as
	// links to their answers, and the way into the app.
	import { texts } from './i18n.js';
	import { pagePath } from './pages.js';

	/** @type {{ lang: 'de' | 'en', toc?: { id: string, title: string }[], related?: string[], children: import('svelte').Snippet }} */
	let { lang, toc = [], related = [], children } = $props();
	const t = $derived(texts[lang]);
	const questions = $derived(related.map((id) => t.faq.items.find((/** @type {any} */ i) => i.id === id)).filter(Boolean));
</script>

{#snippet parts()}
	<ul>{#each toc as part (part.id)}<li><a href={`#${part.id}`}>{part.title}</a></li>{/each}</ul>
{/snippet}

<div class="body" class:with-toc={toc.length > 1}>
	{#if toc.length > 1}
		<!-- Beside the text on a wide screen; on a phone a fold above it, closed until asked for. -->
		<aside class="toc beside" data-testid="page-toc">
			<p class="label">{t.site.onPage}</p>
			{@render parts()}
		</aside>
		<details class="toc fold" data-testid="page-toc-fold">
			<summary>{t.site.onPage}</summary>
			{@render parts()}
		</details>
	{/if}
	<div class="content">
		{@render children()}
		{#if questions.length}
			<section class="related" data-testid="related-questions">
				<h2>{t.site.related}</h2>
				<ul class="qlist">{#each questions as q (q.id)}<li><a href={`${pagePath('faq', lang)}#${q.id}`}>{q.q}</a></li>{/each}</ul>
			</section>
		{/if}
		<section class="closing">
			<h2>{t.cta.title}</h2>
			<p>{t.cta.lead}</p>
			<p class="actions"><a class="cta" href="/app/" data-testid="closing-start">{t.open} →</a><span class="hint">{t.openHint}</span></p>
		</section>
	</div>
</div>

<style>
	.with-toc { display: grid; grid-template-columns: minmax(0, 1fr) 13rem; column-gap: 3rem; }
	.content { grid-column: 1; grid-row: 1; min-width: 0; }
	.toc { font-size: 0.9rem; }
	.beside { grid-column: 2; grid-row: 1; align-self: start; position: sticky; top: 1rem; margin-top: 3rem; border-left: 2px solid var(--line); padding-left: 1rem; }
	.fold { display: none; margin-top: 0.5rem; border: 1px solid var(--line); border-radius: var(--radius-sm); padding: 0.6rem 1rem; background: var(--surface); }
	.label, .toc summary { margin: 0; font-family: var(--mono); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-2); }
	.toc ul { list-style: none; padding: 0; margin: 0.5rem 0 0; display: grid; gap: 0.45rem; }
	.toc a { color: var(--text-2); text-decoration: none; }
	.toc a:hover { color: var(--text); }
	.related h2 { font-size: 1.25rem; }
	.closing { padding-bottom: 1rem; }
	.closing h2 { font-size: 1.25rem; margin-bottom: 0.25rem; }
	.closing p { margin: 0; color: var(--text-2); }
	.closing .actions { margin: 1rem 0 0; }
	@media (max-width: 860px) {
		.with-toc { display: block; }
		.beside { display: none; }
		.fold { display: block; }
		.fold a { display: block; padding: 0.3rem 0; }
	}
</style>
