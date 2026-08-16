import type { CommandHandler, OutputLine } from '../types.js';

const INSTALLED_PACKAGES = [
	'bash/stable,now 5.2.15-2+b7 amd64 [installed]',
	'coreutils/stable,now 9.1-1 amd64 [installed]',
	'grep/stable,now 3.8-5 amd64 [installed]',
	'less/stable,now 590-2 amd64 [installed]',
	'nano/stable,now 7.2-1 amd64 [installed]',
	'vim/stable,now 2:9.0.1378-2 amd64 [installed]',
	'curl/stable,now 7.88.1-10+deb12u6 amd64 [installed]',
	'wget/stable,now 1.21.3-1+b2 amd64 [installed]',
	'git/stable,now 1:2.39.2-1.1 amd64 [installed]',
	'python3/stable,now 3.11.2-1+b1 amd64 [installed]'
];

const aptHandler: CommandHandler = (args) => {
	const sub = args[0];

	if (!sub) {
		return {
			output: [
				{ text: 'Usage: apt <command>', class: 'error' },
				{ text: 'Commands: update, install, remove, list', class: 'tip' }
			],
			exitCode: 1
		};
	}

	if (sub === 'update') {
		return {
			output: [
				{ text: 'Hit:1 http://deb.debian.org/debian bookworm InRelease' },
				{ text: 'Hit:2 http://security.debian.org/debian-security bookworm-security InRelease' },
				{ text: 'Reading package lists... Done' },
				{ text: 'Building dependency tree... Done' },
				{ text: 'Reading state information... Done', class: 'success' }
			],
			exitCode: 0
		};
	}

	if (sub === 'install') {
		const pkgs = args.slice(1).filter((a) => !a.startsWith('-'));
		if (!pkgs.length) {
			return {
				output: [{ text: 'apt install: at least one package name is required', class: 'error' }],
				exitCode: 1
			};
		}
		const out: OutputLine[] = [
			{ text: 'Reading package lists... Done' },
			{ text: 'Building dependency tree... Done' },
			{ text: 'Reading state information... Done' },
			{ text: `The following NEW packages will be installed:\n  ${pkgs.join(' ')}` },
			{ text: `0 upgraded, ${pkgs.length} newly installed, 0 to remove and 0 not upgraded.` },
			{ text: 'Need to get 0 B of archives. (simulated)' },
			{ text: 'Selecting previously unselected package...' }
		];
		for (const pkg of pkgs) {
			out.push({ text: `Setting up ${pkg} (simulated)... Done`, class: 'success' });
		}
		return { output: out, exitCode: 0 };
	}

	if (sub === 'remove') {
		const pkgs = args.slice(1).filter((a) => !a.startsWith('-'));
		if (!pkgs.length) {
			return {
				output: [{ text: 'apt remove: at least one package name is required', class: 'error' }],
				exitCode: 1
			};
		}
		const out: OutputLine[] = [
			{ text: 'Reading package lists... Done' },
			{ text: 'Building dependency tree... Done' },
			{ text: 'Reading state information... Done' },
			{ text: `The following packages will be REMOVED:\n  ${pkgs.join(' ')}` },
			{ text: `0 upgraded, 0 newly installed, ${pkgs.length} to remove and 0 not upgraded.` }
		];
		for (const pkg of pkgs) {
			out.push({ text: `Removing ${pkg} (simulated)... Done`, class: 'success' });
		}
		return { output: out, exitCode: 0 };
	}

	if (sub === 'list') {
		const showInstalled = args.includes('--installed');
		if (showInstalled) {
			return {
				output: [
					{ text: 'Listing... Done' },
					...INSTALLED_PACKAGES.map((p) => ({ text: p }))
				],
				exitCode: 0
			};
		}
		return {
			output: [{ text: 'Use "apt list --installed" to list installed packages', class: 'info' }],
			exitCode: 0
		};
	}

	return {
		output: [{ text: `apt: unknown command: ${sub}`, class: 'error' }],
		exitCode: 1
	};
};

export const apt: CommandHandler = aptHandler;
export const aptGet: CommandHandler = aptHandler;
