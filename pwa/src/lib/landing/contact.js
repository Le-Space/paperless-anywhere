// How to reach Le Space, the same on the footer of every Le Space site
// (Le-Space/landing, packages/shared/src/data/contact.js). One address, and
// the OpenPGP key for exactly that address: the one WKD serves to mail
// clients, as a file. A new key means a new fingerprint here and there.
export const CONTACT_EMAIL = 'info@le-space.de';

export const OPENPGP = {
	fingerprint: 'D34D EC8E 718A BDD8 E3FC 73F1 5C80 6D5F 74B5 2B33',
	url: 'https://le-space.de/openpgp/info-le-space-de.asc'
};

/** The last 16 hex digits, the part people compare by eye. */
export const OPENPGP_SHORT = OPENPGP.fingerprint.split(' ').slice(-4).join(' ');

/**
 * The company accounts in the order every footer shows them, with the paths of
 * their icons (24 × 24, stroked). No Discord: Le Space has no server.
 */
export const SOCIALS = [
	{ name: 'Telegram', url: 'https://t.me/lfp2p', paths: ['m3 3 18 9-18 9v-7l15-2L3 10V3z'] },
	{
		name: 'GitHub',
		url: 'https://github.com/Le-Space',
		paths: [
			'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5a11 11 0 0 0-6 0C8 2 7 2 7 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 6 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4',
			'M9 18c-4.51 2-5-2-7-2'
		]
	},
	{ name: 'X', url: 'https://x.com/le_space_de', paths: ['m4 4 11.733 16h4.267l-11.733-16z', 'm5.114 6.14 8.95 12.76', 'M18.5 4.5L3 20'] },
	{
		name: 'Bluesky',
		url: 'https://bsky.app/profile/le-space.de',
		paths: ['M12 2C8.5 2 6 4.5 6 8c0 1.5.5 2.8 1.3 3.8L12 22l4.7-10.2c.8-1 1.3-2.3 1.3-3.8 0-3.5-2.5-6-6-6z', 'M9 8h6M9 12h6']
	}
];
