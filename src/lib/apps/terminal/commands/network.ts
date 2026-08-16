import { resolvePath, basename } from '../../../vfs/path-utils.js';
import type { CommandHandler, OutputLine } from '../types.js';

export const ping: CommandHandler = (args) => {
	const host = args.filter((a) => !a.startsWith('-'))[0];
	if (!host) {
		return {
			output: [{ text: 'Usage: ping <host>', class: 'error' }],
			exitCode: 1
		};
	}
	const times = ['12.3', '11.8', '13.1', '12.6'];
	const out: OutputLine[] = [
		{ text: `PING ${host} (${host}): 56 data bytes` }
	];
	for (let i = 0; i < 4; i++) {
		out.push({ text: `64 bytes from ${host}: icmp_seq=${i} ttl=64 time=${times[i]} ms` });
	}
	out.push({ text: '' });
	out.push({ text: `--- ${host} ping statistics ---` });
	out.push({ text: '4 packets transmitted, 4 packets received, 0.0% packet loss' });
	out.push({ text: 'round-trip min/avg/max/stddev = 11.8/12.450/13.1/0.467 ms' });
	return { output: out, exitCode: 0 };
};

export const curl: CommandHandler = (args, ctx) => {
	if (!args.length) {
		return {
			output: [
				{ text: 'curl: try \'curl --help\' for more information', class: 'error' },
				{ text: 'Usage: curl [-s] [-I] [-o <file>] <url>', class: 'tip' }
			],
			exitCode: 1
		};
	}

	const flags = new Set<string>();
	let outputFile: string | null = null;
	let url: string | null = null;

	for (let i = 0; i < args.length; i++) {
		if (args[i] === '-o' && args[i + 1]) { outputFile = args[++i]; }
		else if (args[i] === '-s') { flags.add('s'); }
		else if (args[i] === '-I') { flags.add('I'); }
		else if (!args[i].startsWith('-')) { url = args[i]; }
	}

	if (!url) {
		return {
			output: [{ text: 'curl: no URL specified', class: 'error' }],
			exitCode: 1
		};
	}

	let responseLines: string[];

	if (flags.has('I')) {
		responseLines = [
			'HTTP/1.1 200 OK',
			'Content-Type: application/json',
			'Content-Length: 64',
			'Server: SimServer/1.0',
			'Date: ' + new Date().toUTCString()
		];
	} else {
		const json = JSON.stringify({ status: 'ok', message: `Simulated response from ${url}` }, null, 2);
		responseLines = json.split('\n');
	}

	if (outputFile) {
		const abs = resolvePath(ctx.cwd, outputFile);
		try {
			ctx.fs.writeFile(abs, responseLines.join('\n') + '\n', ctx.permCtx);
			if (!flags.has('s')) {
				return {
					output: [{ text: `  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current` },
						{ text: `                                 Dload  Upload   Total   Spent    Left  Speed` },
						{ text: `100    64  100    64    0     0    512      0 --:--:-- --:--:-- --:--:--   512` },
						{ text: `Saved to: ${outputFile}`, class: 'success' }],
					exitCode: 0
				};
			}
			return { output: [], exitCode: 0 };
		} catch (e) {
			return { output: [{ text: `curl: ${(e as Error).message}`, class: 'error' }], exitCode: 1 };
		}
	}

	return { output: responseLines.map((t) => ({ text: t })), exitCode: 0 };
};

export const wget: CommandHandler = (args, ctx) => {
	if (!args.length) {
		return {
			output: [
				{ text: 'wget: missing URL', class: 'error' },
				{ text: 'Usage: wget [-O <file>] <url>', class: 'tip' }
			],
			exitCode: 1
		};
	}

	let outputFile: string | null = null;
	let url: string | null = null;

	for (let i = 0; i < args.length; i++) {
		if (args[i] === '-O' && args[i + 1]) { outputFile = args[++i]; }
		else if (!args[i].startsWith('-')) { url = args[i]; }
	}

	if (!url) {
		return {
			output: [{ text: 'wget: no URL specified', class: 'error' }],
			exitCode: 1
		};
	}

	const fileName = outputFile ?? (url.includes('/') ? url.split('/').filter(Boolean).pop() ?? 'index.html' : 'index.html');
	const content = JSON.stringify({ status: 'ok', message: `Simulated response from ${url}` }, null, 2) + '\n';

	const abs = resolvePath(ctx.cwd, fileName);
	try {
		ctx.fs.writeFile(abs, content, ctx.permCtx);
	} catch (e) {
		return { output: [{ text: `wget: ${(e as Error).message}`, class: 'error' }], exitCode: 1 };
	}

	const out: OutputLine[] = [
		{ text: `--${new Date().toISOString().replace('T', ' ').slice(0, 19)}--  ${url}` },
		{ text: `Resolving ${url.replace(/^https?:\/\//, '').split('/')[0]}... (simulated)` },
		{ text: `Connecting to ${url.replace(/^https?:\/\//, '').split('/')[0]}... connected.` },
		{ text: `HTTP request sent, awaiting response... 200 OK` },
		{ text: `Length: ${content.length} [application/json]` },
		{ text: `Saving to: '${fileName}'` },
		{ text: '' },
		{ text: `${fileName}          100%[===================>]   ${content.length}B  --.-KB/s    in 0s` },
		{ text: '' },
		{ text: `'${fileName}' saved [${content.length}/${content.length}]`, class: 'success' }
	];

	return { output: out, exitCode: 0 };
};
