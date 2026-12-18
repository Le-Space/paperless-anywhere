// "Mein Image bauen" for one vault, as the setup and a first start both need
// it: with a Le Space package the Credits balance pays (the person sees the
// price, or that a voucher includes it, and agrees); otherwise the app's
// address. The build is noted in the profile while its builder runs, so a
// closed window leaves nothing behind (own-image.js, forgetLeftBuilder). One
// build per vault at a time: a second window neither builds nor clears away
// the builder of the first (@le-space/sealed-image/build-lock).
import { BuildRunningError, cleanUpLeftBuild, noteOf, runBuildExclusively } from '@le-space/sealed-image/build-lock';
import { privateKeyToAccount } from 'viem/accounts';
import { IMAGE_BUILD_TYPES, imageBuild, imageBuildDone, vmAuthorize } from './credits.js';
import { format, tr } from './i18n/index.js';
import { alephPrivateKey } from './keys/derive.js';
import { attestRelaysFor } from './relays.js';
import { ALEPH_API, readFetch } from './aleph.js';
import { keepPrevious } from './old-image.js';
import { BUILDER, BuilderError, buildOnOwnBuilder, buildOwnImage, buildPaidByPackage, builderOpener, forgetBuilder, settleLeftBuild } from './own-image.js';
import { loadProfile } from './profile.js';

/**
 * Build this vault's own image. Resolves to the profile fields of the new
 * image (`{ rootfsItemHash, luksPassphrase, luksFor, ownImage }`), or to null
 * when the person declined the price. The caller saves them.
 * @param {{
 *   master: Uint8Array,
 *   profile: Record<string, any>,
 *   packagePays: boolean,
 *   confirm: (question: string, yes?: string) => boolean | Promise<boolean>,
 *   save: (patch: Record<string, any>) => Promise<any>,
 *   onProgress?: (p: { step: string, detail?: string }) => void,
 *   builder?: any,
 *   deps?: { read?: (hash: string) => Promise<any>, post?: (message: any) => Promise<void>, relays?: typeof attestRelaysFor, authorize?: typeof vmAuthorize, build?: typeof imageBuild, done?: typeof imageBuildDone, paid?: typeof buildPaidByPackage, own?: typeof buildOnOwnBuilder, running?: typeof buildOwnImage, opener?: typeof builderOpener, lock?: Partial<Parameters<typeof runBuildExclusively>[0]> }
 * }} a
 * @returns {Promise<Record<string, any> | null>}
 */
export async function buildImageForVault(a) {
	const built = await runBuildExclusively({ ...leftBuildGuard(a.master, a.save), ...a.deps?.lock }, () => buildOnce(a)).catch((error) => {
		if (error instanceof BuildRunningError) throw new BuilderError(tr().ownImage.error[error.where === 'here' ? 'buildingHere' : 'buildingElsewhere'], 'building');
		throw error;
	});
	// A rebuild replaces an own image: the old one stays as the way back until
	// the new one has started well, and is forgotten only then (old-image.js).
	return built ? keepPrevious(a.profile ?? {}, built) : built;
}

/**
 * What a window closed during a build left: its builder forgotten, its end
 * reported to Le Space Credits, then the note goes.
 * @param {Uint8Array} master @param {(patch: Record<string, any>) => Promise<any>} save
 */
function leftBuildGuard(master, save) {
	const app = privateKeyToAccount(alephPrivateKey(master));
	return {
		name: app.address.toLowerCase(),
		// As Aleph has it now: this page may have loaded the profile before another window's build.
		readNote: async () => (await loadProfile(master)).ownBuilder ?? null,
		cleanUp: async (/** @type {Record<string, any>} */ note) => {
			if (await settleLeftBuild(app, { ownBuilder: note }, { done: (d) => imageBuildDone(master, d) })) await save({ ownBuilder: null });
		}
	};
}

/**
 * For the app's opening: clear away what a closed window left, and leave a
 * build alone that still runs in another window or on another device.
 * @param {Uint8Array} master @param {(patch: Record<string, any>) => Promise<any>} save
 * @param {Partial<Parameters<typeof cleanUpLeftBuild>[0]>} [lock]
 */
export const settleClosedBuild = (master, save, lock = {}) => cleanUpLeftBuild({ ...leftBuildGuard(master, save), ...lock });

/**
 * Forget an own image's STORE in the name of whoever owns it: the app's
 * address, or the Le Space sub-account a package paid it from (the app's
 * key may send FORGET for it). Anything else is left alone.
 * @param {import('viem').LocalAccount} app @param {string} store
 * @param {{ read?: (hash: string) => Promise<any>, post?: (message: any) => Promise<void> }} [deps]
 * @returns {Promise<boolean>} true when forgotten
 */
export async function forgetOldImage(app, store, deps = {}) {
	const read = deps.read ?? (async (hash) => (await readFetch(`${ALEPH_API}/api/v0/messages/${hash}`, 'image', { tries: 1 })).json());
	const m = await read(store);
	if (m?.status !== 'processed' || m?.message?.type !== 'STORE') return false;
	const owner = String(m.message.content?.address ?? '');
	// Only what this vault's key sent: its own STORE, or one it sent for the sub-account.
	if (String(m.message.sender ?? '').toLowerCase() !== app.address.toLowerCase() || !/^0x[0-9a-fA-F]{40}$/.test(owner)) return false;
	return forgetBuilder(app, store, { payer: owner, ...(deps.post ? { post: deps.post } : {}), sleep: async () => {} });
}

async function buildOnce({ master, profile, packagePays, confirm, save, onProgress = () => {}, builder = BUILDER, deps = {} }) {
	if (!builder) throw new BuilderError(tr().ownImage.error.noBuilder);
	const { relays = attestRelaysFor, authorize = vmAuthorize, build = imageBuild, done = imageBuildDone, paid = buildPaidByPackage, own = buildOnOwnBuilder, running = buildOwnImage, opener: open = builderOpener } = deps;
	// A relay first: without one the builder cannot be reached, and a builder
	// started (and paid, or a voucher's build used) for nothing helps nobody.
	await relays(profile);
	const common = { master, app: privateKeyToAccount(alephPrivateKey(master)), onProgress };
	const opener = (/** @type {any} */ b) => open(b, profile);
	// A builder fixed by its V-PROGRAM content is started for this build and
	// forgotten afterwards; the profile notes it meanwhile.
	const onForgotten = () => save({ ownBuilder: null });
	if (!('program' in builder)) return running({ ...common, builder, open: opener(builder) });
	if (!packagePays) return own({ ...common, builder, opener, onStarted: (vprogram) => save({ ownBuilder: { vprogram, ...noteOf() } }), onForgotten });

	// The package pays: the app key may send the builder and the STORE for the
	// sub-account (authorize again picks up new types), and the person sees
	// the price, or that the voucher includes it, and agrees first.
	const granted = await authorize(master);
	if (!granted.types || !IMAGE_BUILD_TYPES.every((type) => granted.types?.includes(type))) throw new Error(tr().ownImage.choice.serviceOld);
	const version = builder.plain?.sha256 ?? null;
	const quote = await build(master, { quote: true, version });
	const question = quote.included ? tr().ownImage.choice.confirmIncluded : tr().ownImage.choice.confirmPrice(format.euro(quote.chargedCredits ?? 0));
	// A charge is asked with a button that names it (§ 312j Abs. 3 BGB); an included build with the plain yes.
	if (!(await confirm(question, quote.included ? undefined : tr().buy.paid))) return null;
	return paid({
		...common,
		builder,
		opener,
		charge: () => build(master, { version }),
		done: (d) => done(master, d),
		onStarted: (vprogram, p) => save({ ownBuilder: { vprogram, payer: p?.payer ?? null, buildId: p?.buildId ?? null, ...noteOf() } }),
		onForgotten,
		// The end could not be reported: kept, with how it went, for the next opening.
		// Without a time: this build is over, so any window may settle it at once.
		onUndelivered: ({ buildId, program, ok, payer }) => save({ ownBuilder: { vprogram: program, payer: payer ?? null, buildId, ok } }),
		owner: granted.owner
	});
}
