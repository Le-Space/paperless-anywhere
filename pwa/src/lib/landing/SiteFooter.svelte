<script>
	// The footer of every page: the site's pages, then the footer every Le Space
	// site ends with (contact, OpenPGP key, accounts, signature) and this build.
	import { NGX_URL } from '$lib/NgxText.svelte';
	import GitHubMark from '$lib/GitHubMark.svelte';
	import { help } from '$lib/i18n/help.js';
	import BuildLine from './BuildLine.svelte';
	import LeSpaceSignature from './LeSpaceSignature.svelte';
	import { CONTACT_EMAIL, OPENPGP, OPENPGP_SHORT, SOCIALS } from './contact.js';
	import { TERMS_URL, texts } from './i18n.js';
	import { NAV, pagePath } from './pages.js';

	// Paperless anywhere's own source.
	const REPO = 'https://github.com/Le-Space/paperless-anywhere';
	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	// Help and the security contact are on the FAQ page.
	const faq = $derived(pagePath('faq', lang));
</script>

<footer>
	<nav class="pages" aria-label={t.site.footerPages} data-testid="footer-pages">
		{#each NAV as n (n.page)}<a href={pagePath(n.page, lang)}>{t.nav[n.word]}</a>{/each}
	</nav>
	<p class="built">{t.footer.built}</p>
	<p class="built" data-testid="footer-disclaimer">{t.disclaimer} <a href={NGX_URL}>{t.footer.ngxLink}</a></p>
	<a class="source" href={REPO} rel="noopener" data-testid="footer-source"><GitHubMark />{t.footer.source}</a>
	<a href="https://www.belege.le-space.de">{t.footer.belege}</a>
	<a href={t.footer.imprintUrl}>{t.footer.imprint}</a>
	<a href={t.footer.privacyUrl}>{t.footer.privacy}</a>
	<a href={TERMS_URL} data-testid="footer-terms">{t.footer.terms}</a>
	<a href={TERMS_URL} data-testid="footer-withdrawal">{t.footer.withdrawal}</a>
	<a href="/lizenzen/">{t.licences.link}</a>
	<a href={`${faq}${lang === 'en' ? '#help' : '#hilfe'}`} data-testid="footer-help">{help[lang].title}</a>
	<a href={`${faq}${lang === 'en' ? '#security' : '#sicherheit'}`} data-testid="footer-security">{help[lang].securityTitle}</a>
	<div class="contact" data-testid="footer-contact">
		<a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>
		<a href={OPENPGP.url} download title="{t.footer.fingerprint}: {OPENPGP.fingerprint}" data-testid="footer-pgp">{t.footer.pgp} <span class="fp">{OPENPGP_SHORT}</span></a>
		<span class="socials" role="group" aria-label={t.footer.follow} data-testid="footer-socials">
			{#each SOCIALS as s (s.name)}
				<a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}>
					<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{#each s.paths as d (d)}<path {d} />{/each}</svg>
				</a>
			{/each}
		</span>
	</div>
	<!-- No separator dot: on a phone the line wraps, and a dot would end a line. -->
	<div class="made">
		<LeSpaceSignature {lang} label={t.footer.madeWith} />
		<span data-testid="footer-company">© {new Date().getFullYear()} {t.footer.company}</span>
	</div>
	<BuildLine {lang} t={t.footer.build} />
</footer>

<style>
	footer { max-width: 1040px; margin: 2.5rem auto 0; padding: 2rem var(--gutter) 2.5rem; display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; border-top: 1px solid var(--line); color: var(--text-2); font-size: 0.85rem; }
	.pages { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 0.4rem 1.5rem; padding-bottom: 0.75rem; font-size: 0.95rem; }
	.pages a { color: var(--text); font-weight: 600; text-decoration: none; }
	.pages a:hover { text-decoration: underline; }
	.built { flex-basis: 100%; margin: 0; }
	.source { display: inline-flex; align-items: center; gap: 0.4rem; color: var(--text); font-weight: 600; }
	.contact, .made { flex-basis: 100%; display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1.5rem; }
	.contact { margin-top: 0.75rem; }
	.made { margin-top: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--line); }
	.contact > a { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 0.5rem; min-height: 24px; }
	.fp { font-family: var(--mono); font-size: 0.75rem; color: var(--text-2); }
	.socials { display: inline-flex; gap: 0.25rem; margin-left: -0.6rem; }
	.socials a { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 999px; color: var(--text-2); }
	.socials a:hover { color: var(--text); }
</style>
