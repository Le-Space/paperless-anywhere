// The image versions whose own-image build Le Space includes (with a running
// package or a voucher: until one build succeeds, at most 3 tries, again for
// each new version). Published at /own-image.json; Le Space Credits reads it
// and charges for a version not listed, so a made-up version builds nothing
// for free. A version is the plain image's SHA-256; the builder's workload
// root hash is listed for reference. Keep the previous version for a while,
// so a customer still on the last release keeps their included build.
import { BUILDER } from './own-image.js';

/** @type {{ plainSha256: string, builder: string, since: string }[]} versions before the current one, newest first */
export const PREVIOUS_VERSIONS = [
	// Plain image of main b2ba00c (#409–#413), current in v0.1.118 to v0.1.126.
	{ plainSha256: '7b2626932498820842ecb5f3c3136a11acf5f4f2e490218ac4b8f0e1851fbdb7', builder: '9b0fc3e4b27eb4fe0133614e5d6bc480c72db4b834ac4241938b202b9310a7ad', since: '2026-11-20' },
	// Plain image of main cb933b9 (#403, #407), fixed on main from 2026-11-19
	// to -20 and in no release: its start could stay without a status page.
	{ plainSha256: 'cce108fdbcda36dfe1e6824567bb8400274de60c8aee96b06234347a9e756fd2', builder: 'c9d545e2473d61d4f0e03a1a5afc7346dca4a818c0a9a69935d16a538fce5d90', since: '2026-11-19' },
	// Plain image of main 3e302a8 (#388: a backup without the vault's mark
	// restores again), current in v0.1.114 to v0.1.116.
	{ plainSha256: '36c034033e663d153447396b75faee56a513811f3e01ad03f243c173bdfe65b3', builder: '04cdd7bd66fe50c16ec7cc1053e77cecc8f70863d3ed425e0b60f265717ed36d', since: '2026-11-18' },
	// Plain image of main edb44b4, the builder with retention and incremental
	// backups behind their switch, current in v0.1.108 to v0.1.112.
	{ plainSha256: '1657c6a5ad6480f59c66e1e03841905e6ed0627b6c16da3d0c8c8d24c4bbd0ac', builder: '288f621cf90ee5d9cbba642d90dfd17c1b4878916d1b81b3b2f88ff218998ea1', since: '2026-11-17' },
	// Plain image of main 57456e7 (#324), the builder with backups bound to
	// the vault, current in v0.1.88 to v0.1.107.
	{ plainSha256: 'f08aeec9d1d37bb9a79e4cbe8d7614d58dadca0b527fb4027503313a02610753', builder: 'a86558ef9da93c51770bf3b8198310e01c0921f0b816eb4e532a87f81286bab1', since: '2026-11-16' },
	// Plain image of main 4c68659 (#317), the builder with the signed claim,
	// current in v0.1.86 and v0.1.87.
	{ plainSha256: 'd64a18e73a704e603a7aa8dd6cf0f55423627d90a25e9b60b8ecc62df415dd0e', builder: '775b7c70d0a510a761babe2a3dcf63220b16a20e3e83177c90c0e47e9c86f452', since: '2026-11-16' },
	// Plain image of main d824eb4 (#309), builder of the morning of 2026-11-16,
	// current for about an hour before the builder with the signed claim.
	{ plainSha256: '78025bceb6385d577cfe745603fb2f5c9a0f37d4116d75fe57491a454994cff8', builder: '4b471fe610a5ffe6f4cf39ff171024e72bfd980b5f58b5122c10b6acffbf49a9', since: '2026-11-16' },
	// Release e85b9c9a…, builder of 2026-11-14: apps still on the release before
	// 2026-11-16 build this one. Its builder's volumes stay until those apps are gone.
	{ plainSha256: 'ea56e682870cbb1f0972c60c13b13a6d80ec941f09d39332130fef165f6e8518', builder: 'ac72e745bca84a1644dc0379d43e282e3b36ed07281807a87b04c0c15ca815b6', since: '2026-11-13' }
];

/** The current version, from the builder fixed in the app. */
export function currentVersion(builder = BUILDER, since = '2026-12-05') {
	if (!builder?.plain?.sha256) return null;
	const root = builder.program?.workload?.verification?.roothash ?? builder.program?.workload?.roothash ?? '';
	return { plainSha256: builder.plain.sha256, builder: String(root), since };
}

/** The published list: the current version first. */
export function ownImageVersions(builder = BUILDER, previous = PREVIOUS_VERSIONS) {
	const now = currentVersion(builder);
	return { versions: [...(now ? [now] : []), ...previous.filter((v) => v.plainSha256 !== now?.plainSha256)] };
}
