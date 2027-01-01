// Delete one of this vault's VMs for good: the VM list and the notice about a
// left VM (LeftVm.svelte) do the same here.
import { updateProfile } from './profile.js';
import { revokeBackupKey } from './lifecycle.js';
import { crnAddress, eraseOnNode, forgetInstance } from './vm.js';

/**
 * Erase the VM on its node, forget it at Aleph and, when the profile knew it
 * as running or starting, take it out there and revoke its backup key.
 * @param {{ master: Uint8Array, app: any, profile: Record<string, any>, vm: { itemHash: string, crnHash: string | null, payer: string }, reason?: string, onnotice?: (text: string) => void }} o
 * @returns {Promise<Record<string, any>>} the profile after it
 */
export async function removeVm({ master, app, profile, vm, reason = 'paperless-anywhere: removed from the VM list', onnotice = () => {} }) {
	const isRunning = profile.running?.instanceHash === vm.itemHash;
	const crnUrl = vm.crnHash ? await crnAddress(vm.crnHash).catch(() => null) : null;
	if (crnUrl) await eraseOnNode(app, vm.itemHash, crnUrl);
	await forgetInstance(app, vm.payer, vm.itemHash, reason);
	if (!isRunning && profile.starting?.instanceHash !== vm.itemHash) return profile;
	// The production VM is gone: its backup key too, unless a trial still uses it.
	await revokeBackupKey(master, profile, vm.itemHash, { onProgress: ({ detail }) => onnotice(detail ?? '') });
	return updateProfile(master, ({ running, starting, ...rest }) => ({
		...rest,
		...(running && running.instanceHash !== vm.itemHash ? { running } : {}),
		...(starting && starting.instanceHash !== vm.itemHash ? { starting } : {})
	}));
}
