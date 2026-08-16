import type { LessonCheck } from './types.js';
import type { VirtualFileSystem } from '../../vfs/filesystem.js';
import type { PermissionContext } from '../../vfs/types.js';

export function validateChecks(
	checks: LessonCheck[],
	fs: VirtualFileSystem,
	_permCtx: PermissionContext,
	commandHistory: string[]
): { passed: boolean; failedDescription?: string } {
	for (const check of checks) {
		if (check.type === 'manual-confirm') continue;

		if (check.type === 'command-run' && check.pattern) {
			const regex = new RegExp(check.pattern, 'i');
			const found = commandHistory.some((cmd) => regex.test(cmd));
			if (!found) return { passed: false, failedDescription: check.description };
		}

		if (check.type === 'vfs-state' && check.pathExists) {
			try {
				fs.stat(check.pathExists);
			} catch {
				return { passed: false, failedDescription: check.description };
			}
		}
	}
	return { passed: true };
}
