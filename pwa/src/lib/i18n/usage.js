// The usage view in the package card (Usage.svelte, usage.js, #450): what the
// account that pays the machine received and what used it up. German is the
// original; English beside it, key for key.
export const usage = {
	de: {
		title: 'Verbrauch',
		read: 'Verbrauch abfragen',
		loading: 'Verbrauch wird gelesen …',
		failed: (/** @type {string} */ why) => `Der Verbrauch ließ sich nicht lesen: ${why}`,
		noAccount: 'Es gibt noch kein Konto, das eine Maschine bezahlt. Der Verbrauch erscheint nach dem ersten Start.',
		hours: (/** @type {string} */ n) => `${n} h`,
		since: (/** @type {string} */ day) => `Seit ${day}`,
		credited: 'gutgeschrieben',
		spent: 'verbraucht',
		left: 'übrig',
		nothing: 'In diesem Zeitraum wurde nichts verbraucht.',
		byResource: 'Wofür',
		byDay: 'Pro Tag',
		kind: { vm: 'Paperless-Maschine', build: 'Image-Bau', other: 'Anderes', unknown: 'Unbekannt' },
		created: (/** @type {string} */ when) => `angelegt ${when}`,
		exists: 'besteht noch',
		deleted: 'gelöscht',
		unpaid: (/** @type {string} */ hours) => `Weitere ${hours} hat Aleph berechnet, aber nicht bekommen: Das Konto war leer.`,
		leftVm: 'Eine Maschine besteht noch, obwohl das Konto leer ist. Die nächste Gutschrift wird sofort für sie verbraucht. Beende sie unter „Paperless“, wenn du sie nicht brauchst.',
		estimate: 'Geschätzt: Die Abrechnung ließ sich nicht lückenlos nachrechnen.',
		source: 'Quelle: die stündliche Abrechnung von Aleph für das Konto, das die Maschine bezahlt. Stunden sind zum Preis einer laufenden Paperless-Maschine gerechnet.',
		reload: 'Neu lesen'
	},
	en: {
		title: 'Usage',
		read: 'asking for the usage',
		loading: 'Reading the usage …',
		failed: (/** @type {string} */ why) => `The usage could not be read: ${why}`,
		noAccount: 'There is no account yet that pays for a machine. The usage appears after the first start.',
		hours: (/** @type {string} */ n) => `${n} h`,
		since: (/** @type {string} */ day) => `Since ${day}`,
		credited: 'credited',
		spent: 'used',
		left: 'left',
		nothing: 'Nothing was used in this period.',
		byResource: 'What for',
		byDay: 'Per day',
		kind: { vm: 'Paperless machine', build: 'Image build', other: 'Other', unknown: 'Unknown' },
		created: (/** @type {string} */ when) => `created ${when}`,
		exists: 'still exists',
		deleted: 'deleted',
		unpaid: (/** @type {string} */ hours) => `Aleph charged a further ${hours} but did not get them: the account was empty.`,
		leftVm: 'A machine still exists although the account is empty. The next credits will be used for it at once. Stop it under “Paperless” if you do not need it.',
		estimate: 'Estimated: the charges could not be followed without a gap.',
		source: 'Source: Aleph’s hourly charges for the account that pays for the machine. Hours are counted at the price of a running Paperless machine.',
		reload: 'Read again'
	}
};
