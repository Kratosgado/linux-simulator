import type { VirtualFileSystem } from '../../vfs/filesystem.js';
import type { PermissionContext } from '../../vfs/types.js';

export interface OutputLine {
	text: string;
	class?: 'error' | 'success' | 'info' | 'tip';
	/** If true, render text as HTML (ensure it is sanitized) */
	html?: boolean;
}

export interface CommandResult {
	output: OutputLine[];
	exitCode: number;
	/** If true, the terminal clears its scrollback */
	clear?: boolean;
	/** If set, the terminal enters pager mode with these lines */
	pager?: string[];
	/** If true, the terminal opens a new SSH tab */
	openNewTab?: { message: string };
	/** If true, close the terminal window */
	close?: boolean;
}

export interface CommandContext {
	fs: VirtualFileSystem;
	permCtx: PermissionContext;
	cwd: string;
	setCwd(path: string): void;
	env: Record<string, string>;
	history: readonly string[];
	openApp(appId: string, opts?: { file?: string }): void;
	stdin?: string;
}

export type CommandHandler = (args: string[], ctx: CommandContext) => CommandResult;
