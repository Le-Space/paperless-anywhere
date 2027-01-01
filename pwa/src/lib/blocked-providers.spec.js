import { describe, expect, it } from 'vitest';
import { BLOCKED_PROVIDERS, blockedAmong, blockedReason } from './blocked-providers.js';

describe('the blocked providers', () => {
	it('are none: 36 and 37 (FIDL) are free again since 2027-01-01', () => {
		expect(BLOCKED_PROVIDERS.mainnet).toEqual({});
		expect(blockedReason('mainnet', 36)).toBeNull();
		expect(blockedReason('mainnet', 37)).toBeNull();
		expect(blockedReason('calibration', 36)).toBeNull();
		expect(blockedAmong('mainnet', [36, 43, 1, 37])).toEqual([]);
	});
});
