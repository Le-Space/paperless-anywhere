<script>
	// "Prices": the packages, what each holds, the backup and the terms.
	// Le Space Credits: 100 credits are 1 €. The year of keeping has one price,
	// named in the terms (§ 7).
	import { BACKUP_YEAR_CENTS } from '$lib/credits.js';
	import PageBody from './PageBody.svelte';
	import { TERMS_URL, texts } from './i18n.js';
	import { livePlans } from './plans.svelte.js';
	import { euro } from './seo.js';

	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	const plans = livePlans();
</script>

<PageBody {lang} related={['cost-idle', 'package-ends', 'voucher', 'pay-providers', 'provider-costs']}>
	<section id="prices">
		<h1>{t.prices.title}</h1>
		<p class="lead">{t.prices.lead}</p>
		<ul class="plans">
			{#each plans.current as p, i (p.id)}
				<li class:first={i === 0}>
					<span class="hours">{t.prices.hours(p.hours)}</span>
					<span class="price">{euro(lang, p.priceCredits)}</span>
					<span class="per">{t.prices.perMonth}</span>
					{#if p.backupIncluded}<span class="incl" data-testid="prices-plan-backup">{t.prices.backupIncluded}</span>{/if}
				</li>
			{/each}
		</ul>
		<p class="vat" data-testid="prices-vat">{t.prices.vat}</p>
		<p class="included" data-testid="prices-included">{t.prices.included}</p>
		<!-- The backup is a price of its own (terms § 7), read from the service's list. -->
		<p data-testid="prices-backup"><strong>{t.prices.backup}</strong> {t.prices.backupNeed}</p>
		<p data-testid="prices-backup-year">{t.prices.backupYear(euro(lang, BACKUP_YEAR_CENTS))}</p>
		<p class="legal" data-testid="prices-backup-after">{t.prices.backupAfter}</p>
		<p>{t.prices.example}</p>
		<p class="legal" data-testid="prices-legal">{t.prices.legal.before}<a href={TERMS_URL}>{t.prices.legal.terms}</a>{t.prices.legal.between}<a href={TERMS_URL}>{t.prices.legal.withdrawal}</a>{t.prices.legal.after}</p>
	</section>
</PageBody>

<style>
	.included { font-weight: 600; }
	.vat { margin: 0.75rem 0 0; font-weight: 600; }
</style>
