import { describe, it, expect, beforeEach } from 'vitest';
import { VirtualFileSystem } from './filesystem.js';
import { VfsError } from './types.js';
import { normalizePath, resolvePath, dirname, basename } from './path-utils.js';

const ctx = { user: 'student', group: 'students', isSudo: false };
const rootCtx = { user: 'root', group: 'root', isSudo: false };
const sudoCtx = { user: 'student', group: 'students', isSudo: true };

// ── path-utils ───────────────────────────────────────────────────────────────

describe('normalizePath', () => {
	it('handles root', () => expect(normalizePath('/')).toBe('/'));
	it('strips trailing slash', () => expect(normalizePath('/home/')).toBe('/home'));
	it('collapses dots', () => expect(normalizePath('/home/./student')).toBe('/home/student'));
	it('resolves ..',() => expect(normalizePath('/home/student/../student')).toBe('/home/student'));
	it('.. beyond root stays at root', () => expect(normalizePath('/../..')).toBe('/'));
	it('double slash', () => expect(normalizePath('//home//student')).toBe('/home/student'));
});

describe('resolvePath', () => {
	it('absolute path returned as-is (normalized)', () =>
		expect(resolvePath('/home/student', '/etc')).toBe('/etc'));
	it('relative path resolved against cwd', () =>
		expect(resolvePath('/home/student', 'Documents')).toBe('/home/student/Documents'));
	it('~ expands to /home/student', () =>
		expect(resolvePath('/tmp', '~')).toBe('/home/student'));
	it('~/path expands correctly', () =>
		expect(resolvePath('/tmp', '~/Documents')).toBe('/home/student/Documents'));
});

describe('dirname / basename', () => {
	it('dirname of /home/student', () => expect(dirname('/home/student')).toBe('/home'));
	it('dirname of root is root', () => expect(dirname('/')).toBe('/'));
	it('basename of /home/student', () => expect(basename('/home/student')).toBe('student'));
	it('basename of root is empty', () => expect(basename('/')).toBe(''));
});

// ── VirtualFileSystem ────────────────────────────────────────────────────────

describe('VirtualFileSystem — stat / exists', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('root exists', () => { expect(fs.stat('/').type).toBe('dir'); });
	it('seeded /home/student exists', () => { expect(fs.stat('/home/student').type).toBe('dir'); });
	it('throws ENOENT for missing path', () => {
		expect(() => fs.stat('/nonexistent')).toThrow(VfsError);
	});
	it('exists() false for missing path', () => { expect(fs.exists('/ghost')).toBe(false); });
	it('exists() true for seeded path', () => { expect(fs.exists('/home/student/Documents')).toBe(true); });
});

describe('VirtualFileSystem — writeFile / readFile', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('creates a new file', () => {
		fs.writeFile('/home/student/test.txt', 'hello');
		expect(fs.readFile('/home/student/test.txt')).toBe('hello');
	});
	it('overwrites existing file', () => {
		fs.writeFile('/home/student/a.txt', 'first');
		fs.writeFile('/home/student/a.txt', 'second');
		expect(fs.readFile('/home/student/a.txt')).toBe('second');
	});
	it('throws ENOENT for missing parent', () => {
		expect(() => fs.writeFile('/missing/test.txt', 'x')).toThrow(VfsError);
	});
	it('throws EISDIR when reading a directory', () => {
		expect(() => fs.readFile('/home/student')).toThrow(VfsError);
	});
	it('reads seeded welcome.txt', () => {
		expect(fs.readFile('/home/student/Documents/welcome.txt').length).toBeGreaterThan(0);
	});
});

describe('VirtualFileSystem — appendFile', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('creates file if missing', () => {
		fs.appendFile('/home/student/log.txt', 'line1\n');
		expect(fs.readFile('/home/student/log.txt')).toBe('line1\n');
	});
	it('appends to existing file', () => {
		fs.writeFile('/home/student/log.txt', 'line1\n');
		fs.appendFile('/home/student/log.txt', 'line2\n');
		expect(fs.readFile('/home/student/log.txt')).toBe('line1\nline2\n');
	});
});

describe('VirtualFileSystem — mkdir', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('creates a directory', () => {
		fs.mkdir('/home/student/newdir');
		expect(fs.stat('/home/student/newdir').type).toBe('dir');
	});
	it('throws EEXIST for existing path', () => {
		expect(() => fs.mkdir('/home/student/Documents')).toThrow(VfsError);
	});
	it('throws ENOENT for missing parent without recursive', () => {
		expect(() => fs.mkdir('/home/student/a/b/c')).toThrow(VfsError);
	});
	it('creates nested dirs with recursive', () => {
		fs.mkdir('/home/student/a/b/c', undefined, { recursive: true });
		expect(fs.stat('/home/student/a/b/c').type).toBe('dir');
	});
});

describe('VirtualFileSystem — rm', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('removes a file', () => {
		fs.writeFile('/home/student/del.txt', 'bye');
		fs.rm('/home/student/del.txt');
		expect(fs.exists('/home/student/del.txt')).toBe(false);
	});
	it('throws EISDIR for directory without -r', () => {
		expect(() => fs.rm('/home/student/Documents')).toThrow(VfsError);
	});
	it('removes directory recursively', () => {
		fs.mkdir('/home/student/mydir');
		fs.writeFile('/home/student/mydir/file.txt', 'x');
		fs.rm('/home/student/mydir', undefined, { recursive: true });
		expect(fs.exists('/home/student/mydir')).toBe(false);
	});
	it('force flag silences ENOENT', () => {
		expect(() => fs.rm('/home/student/ghost.txt', undefined, { force: true })).not.toThrow();
	});
});

describe('VirtualFileSystem — mv', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('renames a file', () => {
		fs.writeFile('/home/student/old.txt', 'content');
		fs.mv('/home/student/old.txt', '/home/student/new.txt');
		expect(fs.exists('/home/student/old.txt')).toBe(false);
		expect(fs.readFile('/home/student/new.txt')).toBe('content');
	});
	it('moves file into existing directory', () => {
		fs.writeFile('/home/student/src.txt', 'data');
		fs.mv('/home/student/src.txt', '/home/student/Downloads');
		expect(fs.readFile('/home/student/Downloads/src.txt')).toBe('data');
	});
});

describe('VirtualFileSystem — cp', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('copies a file', () => {
		fs.writeFile('/home/student/src.txt', 'data');
		fs.cp('/home/student/src.txt', '/home/student/dst.txt');
		expect(fs.readFile('/home/student/src.txt')).toBe('data');
		expect(fs.readFile('/home/student/dst.txt')).toBe('data');
	});
	it('throws EISDIR for directory without -r', () => {
		expect(() => fs.cp('/home/student/Documents', '/home/student/DocsCopy')).toThrow(VfsError);
	});
	it('copies directory recursively', () => {
		fs.writeFile('/home/student/Documents/test.txt', 'x');
		fs.cp('/home/student/Documents', '/home/student/DocsCopy', undefined, { recursive: true });
		expect(fs.exists('/home/student/DocsCopy')).toBe(true);
		expect(fs.readFile('/home/student/DocsCopy/test.txt')).toBe('x');
	});
});

describe('VirtualFileSystem — permissions', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('denies student writing root-owned file', () => {
		expect(() => fs.writeFile('/etc/passwd', 'hacked', ctx)).toThrow(VfsError);
	});
	it('allows student reading root-owned 644 file', () => {
		expect(() => fs.readFile('/etc/passwd', ctx)).not.toThrow();
	});
	it('allows root to write anywhere', () => {
		expect(() => fs.writeFile('/etc/passwd', 'root-ok', rootCtx)).not.toThrow();
	});
	it('allows sudo user to write protected files', () => {
		expect(() => fs.writeFile('/etc/passwd', 'sudo-ok', sudoCtx)).not.toThrow();
	});
	it('allows student to write own file', () => {
		fs.writeFile('/home/student/mine.txt', 'my content');
		expect(() => fs.writeFile('/home/student/mine.txt', 'updated', ctx)).not.toThrow();
	});
});

describe('VirtualFileSystem — chmod', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('changes file mode', () => {
		fs.writeFile('/home/student/script.sh', '#!/bin/bash');
		fs.chmod('/home/student/script.sh', 0o755);
		expect(fs.stat('/home/student/script.sh').mode).toBe(0o755);
	});
	it('denies chmod on others\' files without sudo', () => {
		expect(() => fs.chmod('/etc/passwd', 0o777, ctx)).toThrow(VfsError);
	});
});

describe('VirtualFileSystem — event bus', () => {
	let fs: VirtualFileSystem;
	beforeEach(() => { fs = new VirtualFileSystem(); });

	it('emits create event on writeFile', () => {
		const events: string[] = [];
		fs.on(e => events.push(e.kind));
		fs.writeFile('/home/student/new.txt', 'x');
		expect(events).toContain('create');
	});
	it('emits modify event on overwrite', () => {
		fs.writeFile('/home/student/a.txt', 'first');
		const events: string[] = [];
		fs.on(e => events.push(e.kind));
		fs.writeFile('/home/student/a.txt', 'second');
		expect(events).toContain('modify');
	});
	it('unsubscribe stops receiving events', () => {
		const events: string[] = [];
		const off = fs.on(e => events.push(e.kind));
		off();
		fs.writeFile('/home/student/z.txt', 'x');
		expect(events).toHaveLength(0);
	});
});
