// The notice about a VM nobody deleted (LeftVm.svelte, left-vm.js, #450).
// German is the original; English beside it, key for key.
export const leftVm = {
	de: {
		heldTitle: 'Deine neuen Stunden warten',
		held: 'Dein Paket hat sich verlängert. Es gibt aber noch eine alte VM (den Rechner, auf dem Paperless läuft), die nie gelöscht wurde. Sobald die Stunden gutgeschrieben sind, würde sie diese verbrauchen, auch wenn du sie nicht nutzt. Deshalb haben wir die Gutschrift angehalten.',
		heldGone: 'Die alte VM ist gelöscht. Deine neuen Stunden kommen in den nächsten Minuten.',
		soonTitle: (/** @type {string} */ day) => `Am ${day.replace(/\.$/, '')}. kommen neue Stunden, und es gibt noch eine VM`,
		soon: 'Solange sie besteht, verbraucht sie Stunden, auch wenn du Paperless nicht nutzt. Brauchst du sie gerade nicht, sichere und beende Paperless, oder lösche die VM hier.',
		backups: 'Deine Sicherungen bleiben erhalten. Was nur auf der VM liegt und nie gesichert wurde, geht beim Löschen verloren.',
		since: (/** @type {string} */ when) => `besteht seit ${when}`,
		inUse: 'gerade in Benutzung: bitte mit „Sichern und beenden“ stoppen',
		remove: 'VM löschen',
		removeAndCredit: 'VM löschen und Stunden gutschreiben',
		confirmRemove: (/** @type {string} */ name) => `${name} endgültig löschen? Was dort liegt und nicht gesichert wurde, ist dann weg.`,
		anyway: 'Trotzdem gutschreiben, VM behalten',
		confirmAnyway: 'Stunden gutschreiben und die VM behalten? Sie verbraucht dann sofort Stunden, bis du sie beendest.',
		check: 'Noch einmal prüfen',
		working: 'Einen Moment …',
		unreadable: 'Die Liste deiner VMs ließ sich gerade nicht lesen.'
	},
	en: {
		heldTitle: 'Your new hours are waiting',
		held: 'Your package has renewed. But there is still an old VM (the machine Paperless runs on) that was never deleted. As soon as the hours are credited, it would use them up, even if you do not use it. So we have held the credit back.',
		heldGone: 'The old VM is deleted. Your new hours arrive within the next few minutes.',
		soonTitle: (/** @type {string} */ day) => `New hours arrive on ${day}, and a VM still exists`,
		soon: 'As long as it exists it uses up hours, even if you do not use Paperless. If you do not need it now, back up and stop Paperless, or delete the VM here.',
		backups: 'Your backups stay. What is only on the VM and was never backed up is lost when it is deleted.',
		since: (/** @type {string} */ when) => `exists since ${when}`,
		inUse: 'in use right now: please stop it with “Back up and stop”',
		remove: 'Delete the VM',
		removeAndCredit: 'Delete the VM and credit the hours',
		confirmRemove: (/** @type {string} */ name) => `Delete ${name} for good? What is on it and was not backed up is then gone.`,
		anyway: 'Credit anyway, keep the VM',
		confirmAnyway: 'Credit the hours and keep the VM? It then uses up hours at once, until you stop it.',
		check: 'Check again',
		working: 'One moment …',
		unreadable: 'The list of your VMs could not be read just now.'
	}
};
