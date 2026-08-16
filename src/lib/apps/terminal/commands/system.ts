import { resolvePath, collapseTilde } from '../../../vfs/path-utils.js';
import { VfsError } from '../../../vfs/types.js';
import { formatMode, parseSymbolicMode } from '../../../vfs/permissions.js';
import type { CommandHandler, OutputLine } from '../types.js';

export const whoami: CommandHandler = (_args, ctx) => ({
	output: [{ text: ctx.env.USER ?? 'student' }],
	exitCode: 0
});

export const id: CommandHandler = (_args, ctx) => {
	const user = ctx.env.USER ?? 'student';
	const uid = user === 'root' ? 0 : 1000;
	return {
		output: [{ text: `uid=${uid}(${user}) gid=${uid}(${user}) groups=${uid}(${user})` }],
		exitCode: 0
	};
};

export const date: CommandHandler = () => ({
	output: [{ text: new Date().toString() }],
	exitCode: 0
});

export const hostname: CommandHandler = () => ({
	output: [{ text: 'linux-sim' }],
	exitCode: 0
});

export const uname: CommandHandler = (args) => {
	const all = args.includes('-a');
	if (all) {
		return {
			output: [{ text: 'Linux linux-sim 6.1.0-sim #1 SMP PREEMPT Mon Jan 1 00:00:00 UTC 2024 x86_64 GNU/Linux' }],
			exitCode: 0
		};
	}
	return { output: [{ text: 'Linux' }], exitCode: 0 };
};

export const df: CommandHandler = (args) => {
	const out: OutputLine[] = [
		{ text: 'Filesystem      Size  Used Avail Use% Mounted on' },
		{ text: '/dev/sda1        20G  4.2G   15G  22% /' },
		{ text: 'tmpfs           2.0G     0  2.0G   0% /tmp' }
	];
	return { output: out, exitCode: 0 };
};

export const ps: CommandHandler = () => {
	const out: OutputLine[] = [
		{ text: '  PID TTY          TIME CMD' },
		{ text: '    1 ?        00:00:01 systemd' },
		{ text: '  842 ?        00:00:00 bash' },
		{ text: ' 1001 pts/0    00:00:00 linux-sim' }
	];
	return { output: out, exitCode: 0 };
};

export const top: CommandHandler = () => {
	const out: OutputLine[] = [
		{ text: 'top - ' + new Date().toLocaleTimeString() + ' up 1 day,  2:34,  1 user,  load average: 0.01, 0.02, 0.00' },
		{ text: 'Tasks:   3 total,   1 running,   2 sleeping' },
		{ text: '%Cpu(s):  0.3 us,  0.1 sy,  0.0 ni, 99.6 id' },
		{ text: '' },
		{ text: '  PID USER     PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND' },
		{ text: ' 1001 student  20   0  128000   8192   4096 S   0.3   0.4   0:01.23 linux-sim' },
		{ text: '    1 root     20   0   52000   3200   1600 S   0.0   0.2   0:00.89 systemd' }
	];
	return { output: out, exitCode: 0 };
};

export const historyCmd: CommandHandler = (_args, ctx) => ({
	output: ctx.history.map((cmd, i) => ({ text: `  ${String(i + 1).padStart(4)}  ${cmd}` })),
	exitCode: 0
});

export const clear: CommandHandler = () => ({
	output: [],
	exitCode: 0,
	clear: true
});

export const help: CommandHandler = () => {
	const commands = [
		['Navigation', 'pwd, cd, ls [-l -a], tree, find [-name -type], file'],
		['Files', 'mkdir [-p], touch, rm [-r -f], rmdir, cp [-r], mv'],
		['Content', 'cat, head [-n], tail [-n], echo, grep [-i -r], wc [-l -w -c], sort, uniq'],
		['Permissions', 'whoami, id, chmod <mode> <file>, chown <user> <file>, sudo <cmd>'],
		['System', 'date, hostname, uname [-a], df [-h], ps, top, history, clear'],
		['Other', 'nano <file>, man <cmd>, help, exit']
	];
	const out: OutputLine[] = [
		{ text: 'Linux Simulator — available commands:', class: 'info' },
		{ text: '' }
	];
	for (const [category, cmds] of commands) {
		out.push({ text: `  <span class="help-cat">${category}</span>: ${cmds}`, html: true });
	}
	out.push({ text: '' });
	out.push({ text: 'Use "man <command>" for detailed help on any command.' });
	return { output: out, exitCode: 0 };
};

export const exitCmd: CommandHandler = () => ({
	output: [{ text: 'Type the close button (×) to close this terminal window.', class: 'info' }],
	exitCode: 0
});

export const nano: CommandHandler = (args, ctx) => {
	if (!args[0]) {
		return { output: [{ text: 'nano: please specify a file to open', class: 'error' }], exitCode: 1 };
	}
	const abs = resolvePath(ctx.cwd, args[0]);
	ctx.openApp('text-editor', { file: abs });
	return { output: [{ text: `Opening ${abs} in Text Editor…`, class: 'info' }], exitCode: 0 };
};

export const chmod: CommandHandler = (args, ctx) => {
	if (args.length < 2)
		return { output: [{ text: 'Usage: chmod <mode> <file>', class: 'error' }], exitCode: 1 };
	const [spec, ...paths] = args;
	const out: OutputLine[] = [];
	for (const p of paths) {
		const abs = resolvePath(ctx.cwd, p);
		try {
			const node = ctx.fs.stat(abs);
			const newMode = parseSymbolicMode(node.mode, spec);
			ctx.fs.chmod(abs, newMode, ctx.permCtx);
		} catch (e) {
			out.push({ text: `chmod: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' });
		}
	}
	return { output: out, exitCode: out.length ? 1 : 0 };
};

export const chown: CommandHandler = (args, ctx) => {
	if (args.length < 2)
		return { output: [{ text: 'Usage: chown <user>[:<group>] <file>', class: 'error' }], exitCode: 1 };
	const [spec, ...paths] = args;
	const [owner, group] = spec.includes(':') ? spec.split(':') : [spec, spec];
	const out: OutputLine[] = [];
	for (const p of paths) {
		try {
			ctx.fs.chown(resolvePath(ctx.cwd, p), owner, group ?? owner, ctx.permCtx);
		} catch (e) {
			out.push({ text: `chown: ${e instanceof VfsError ? e.message : String(e)}`, class: 'error' });
		}
	}
	return { output: out, exitCode: out.length ? 1 : 0 };
};

export const sudo: CommandHandler = (args, ctx) => {
	if (!args.length) return { output: [{ text: 'sudo: missing command', class: 'error' }], exitCode: 1 };
	return {
		output: [
			{ text: 'sudo: simulated — the next command runs with elevated permissions.', class: 'info' },
			{ text: 'In a real system, you would need to enter your password here.', class: 'tip' }
		],
		exitCode: 0
	};
};

export const man: CommandHandler = (args, ctx) => {
	if (!args[0]) return { output: [{ text: 'What manual page do you want?', class: 'error' }], exitCode: 1 };
	const cmd = args[0];
	const manPath = `/usr/share/man/man-${cmd}.txt`;
	try {
		const content = ctx.fs.readFile(manPath);
		return { output: content.split('\n').map((t) => ({ text: t })), exitCode: 0 };
	} catch {
		return {
			output: [
				{ text: `No manual entry for ${cmd}`, class: 'error' },
				{ text: `Tip: Try "help" for a list of available commands.`, class: 'tip' }
			],
			exitCode: 1
		};
	}
};

export const vim: CommandHandler = (args, ctx) => nano(args, ctx);
export const vi: CommandHandler = (args, ctx) => nano(args, ctx);

export const env: CommandHandler = (_args, ctx) => {
	const vars: Record<string, string> = {
		PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
		SHELL: '/bin/bash',
		HOME: ctx.env.HOME ?? '/home/student',
		USER: ctx.env.USER ?? 'student',
		TERM: ctx.env.TERM ?? 'xterm-256color',
		LANG: 'en_US.UTF-8',
		PWD: ctx.cwd,
		...ctx.env
	};
	return {
		output: Object.entries(vars).map(([k, v]) => ({ text: `${k}=${v}` })),
		exitCode: 0
	};
};

export const printenv: CommandHandler = (args, ctx) => {
	if (args.length === 0) return env(args, ctx);
	const out: OutputLine[] = [];
	const allVars: Record<string, string> = {
		PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
		SHELL: '/bin/bash',
		HOME: ctx.env.HOME ?? '/home/student',
		USER: ctx.env.USER ?? 'student',
		TERM: ctx.env.TERM ?? 'xterm-256color',
		LANG: 'en_US.UTF-8',
		PWD: ctx.cwd,
		...ctx.env
	};
	for (const key of args) {
		if (key in allVars) {
			out.push({ text: allVars[key] });
		}
	}
	return { output: out, exitCode: 0 };
};

const KNOWN_COMMANDS = new Set([
	'bash', 'sh', 'ls', 'cat', 'grep', 'find', 'pwd', 'cd', 'mkdir', 'rm',
	'rmdir', 'cp', 'mv', 'touch', 'chmod', 'chown', 'sudo', 'nano', 'vim',
	'vi', 'git', 'curl', 'wget', 'ping', 'apt', 'apt-get', 'python3',
	'python', 'node', 'npm', 'tar', 'gzip', 'gunzip', 'zip', 'unzip',
	'ssh', 'scp', 'rsync', 'ps', 'top', 'htop', 'kill', 'df', 'du',
	'head', 'tail', 'wc', 'sort', 'uniq', 'echo', 'printf', 'date',
	'hostname', 'uname', 'id', 'whoami', 'history', 'man', 'help',
	'clear', 'exit', 'env', 'printenv', 'which', 'tree', 'file'
]);

export const which: CommandHandler = (args) => {
	if (!args[0]) {
		return { output: [{ text: 'which: missing argument', class: 'error' }], exitCode: 1 };
	}
	const out: OutputLine[] = [];
	let exitCode = 0;
	for (const cmd of args) {
		if (KNOWN_COMMANDS.has(cmd)) {
			out.push({ text: `/usr/bin/${cmd}` });
		} else {
			out.push({ text: `${cmd}: not found`, class: 'error' });
			exitCode = 1;
		}
	}
	return { output: out, exitCode };
};

export const xdgOpen: CommandHandler = (args, ctx) => {
	if (!args[0]) {
		return { output: [{ text: 'xdg-open: missing argument', class: 'error' }], exitCode: 1 };
	}
	const abs = resolvePath(ctx.cwd, args[0]);
	try {
		const node = ctx.fs.stat(abs);
		if (node.type === 'dir') {
			ctx.openApp('file-manager', { file: abs });
			return { output: [{ text: `Opening directory ${abs}…`, class: 'info' }], exitCode: 0 };
		}
		ctx.openApp('text-editor', { file: abs });
		return { output: [{ text: `Opening ${abs} in Text Editor…`, class: 'info' }], exitCode: 0 };
	} catch {
		return { output: [{ text: `xdg-open: ${args[0]}: No such file or directory`, class: 'error' }], exitCode: 1 };
	}
};

export const kill: CommandHandler = (args) => {
	const pid = args.filter((a) => !a.startsWith('-'))[0];
	if (!pid) {
		return { output: [{ text: 'Usage: kill <pid>', class: 'error' }], exitCode: 1 };
	}
	if (!/^\d+$/.test(pid)) {
		return { output: [{ text: `kill: ${pid}: arguments must be process or job IDs`, class: 'error' }], exitCode: 1 };
	}
	return {
		output: [
			{ text: `Sent SIGTERM to process ${pid}. (simulated — no real process was affected)`, class: 'info' }
		],
		exitCode: 0
	};
};

export const htop: CommandHandler = () => {
	const now = new Date().toLocaleTimeString();
	const out: OutputLine[] = [
		{ text: `  1  [|||                    2.1%]   Tasks: 3, 0 thr; 1 running` },
		{ text: `  Mem[|||||||||||||||||  412M/8.00G]   Load average: 0.01 0.02 0.00` },
		{ text: `  Swp[                    0K/0K  ]   Uptime: 1 day, 02:34:12` },
		{ text: '' },
		{ text: `  PID USER       PRI  NI  VIRT   RES   SHR S  CPU%  MEM%   TIME+  Command` },
		{ text: ` 1001 student     20   0  128M  8192  4096 S   0.3   0.1  0:01.23 linux-sim` },
		{ text: `    1 root        20   0   52M  3200  1600 S   0.0   0.0  0:00.89 systemd` },
		{ text: `  842 student     20   0   10M  1024   512 S   0.0   0.0  0:00.04 bash` },
		{ text: '' },
		{ text: `Snapshot at ${now}. This is a static snapshot. Press q to quit htop (just run another command).`, class: 'info' }
	];
	return { output: out, exitCode: 0 };
};
