<script>
	// "Made with ♥ Le Space": the signature line of every Le Space site
	// (Le-Space/landing, LeSpaceSignature). The mark is the brand's heart
	// variant, 22 px its minimum; mark and name are one link, named by its text.
	/** @type {{ lang: 'de' | 'en', label: string }} */
	let { lang, label } = $props();
</script>

<span class="signature" data-testid="footer-signature">
	<span>{label}</span>
	<a href={lang === 'de' ? 'https://le-space.de/de/' : 'https://le-space.de/'}>
		<svg viewBox="0 0 96 96" width="22" height="22" aria-hidden="true" focusable="false">
			<line x1="42.7" y1="49.96" x2="58.56" y2="34.94" stroke="#58C7F3" stroke-width="4" stroke-linecap="round" />
			<line x1="47.43" y1="63.58" x2="62.8" y2="64.98" stroke="#58C7F3" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 8" />
			<line x1="69.85" y1="38.36" x2="72.41" y2="55.37" stroke="#58C7F3" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="0.1 6" opacity="0.65" />
			<path d="M 0.5 0.96 C 0.19 0.74 0 0.55 0 0.36 A 0.25 0.25 0 0 1 0.5 0.26 A 0.25 0.25 0 0 1 1 0.36 C 1 0.55 0.81 0.74 0.5 0.96 Z" transform="translate(15,47) scale(30)" fill="#FF6B5B" />
			<circle cx="68" cy="26" r="8" fill="none" stroke="#58C7F3" stroke-width="5" />
			<circle cx="74" cy="66" r="6.5" fill="none" stroke="#58C7F3" stroke-width="4.5" />
			<circle cx="17" cy="21" r="2.6" fill="#58C7F3" opacity="0.55" />
		</svg>
		<span class="name">Le Space</span>
	</a>
</span>

<style>
	.signature { display: inline-flex; align-items: center; gap: 0.4rem; }
	a { display: inline-flex; align-items: center; gap: 0.25rem; min-height: 24px; color: var(--text); text-decoration: none; }
	a:hover .name { text-decoration: underline; }
	svg { flex: none; }
</style>
