<script>
	// "Resilient": the nodes it can run on, the storage providers the backups
	// lie with, and how they prove they still have them.
	import PageBody from './PageBody.svelte';
	import TeeNodes from './TeeNodes.svelte';
	import StorageProviders from './StorageProviders.svelte';
	import BackupProof from './BackupProof.svelte';
	import { texts } from './i18n.js';

	/** @type {{ lang: 'de' | 'en' }} */
	let { lang } = $props();
	const t = $derived(texts[lang]);
	const toc = $derived([{ id: 'nodes', title: t.nav.nodes }, { id: 'storage', title: t.storage.title }, { id: 'proof', title: t.storage.proof.title }]);
</script>

<PageBody {lang} {toc} related={['provider-fails', 'provider-check', 'relay', 'without-le-space']}>
	<section id="nodes">
		<h1>{t.nodes.title}</h1>
		<p class="lead">{t.nodes.lead}</p>
		<TeeNodes t={t.nodes} {lang} />
		<p>{t.nodes.storageNote}</p>
		<p class="depends" data-testid="nodes-depends">{t.nodes.dependsNote}</p>
	</section>

	<section id="storage">
		<h2>{t.storage.title}</h2>
		<p class="lead">{t.storage.lead}</p>
		<p>{t.storage.choose}</p>
		<StorageProviders t={t.storage} {lang} />
		<BackupProof t={t.storage.proof} {lang} />
	</section>
</PageBody>
