export function normalizePath(path: string): string {
	const parts = path.split('/').filter((p) => p !== '' && p !== '.');
	const result: string[] = [];
	for (const part of parts) {
		if (part === '..') result.pop();
		else result.push(part);
	}
	return '/' + result.join('/');
}

export function resolvePath(cwd: string, input: string): string {
	if (input === '~' || input === '') return '/home/student';
	if (input.startsWith('~/')) return normalizePath('/home/student/' + input.slice(2));
	if (input.startsWith('/')) return normalizePath(input);
	return normalizePath(cwd + '/' + input);
}

export function joinPath(...parts: string[]): string {
	return normalizePath(parts.join('/'));
}

export function splitPath(path: string): string[] {
	return normalizePath(path).split('/').filter(Boolean);
}

export function dirname(path: string): string {
	const norm = normalizePath(path);
	if (norm === '/') return '/';
	const parts = splitPath(norm);
	if (parts.length <= 1) return '/';
	return '/' + parts.slice(0, -1).join('/');
}

export function basename(path: string): string {
	const parts = splitPath(normalizePath(path));
	return parts[parts.length - 1] ?? '';
}

export function collapseTilde(path: string, home = '/home/student'): string {
	if (path === home) return '~';
	if (path.startsWith(home + '/')) return '~' + path.slice(home.length);
	return path;
}
