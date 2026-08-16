import type { DirNode, FileNode, FsNode } from './types.js';

function f(
	name: string,
	content: string,
	owner = 'student',
	group = 'students',
	mode = 0o644
): FileNode {
	const now = Date.now();
	return { type: 'file', name, content, owner, group, mode, createdAt: now, modifiedAt: now };
}

function d(
	name: string,
	children: Record<string, FsNode> = {},
	owner = 'root',
	group = 'root',
	mode = 0o755
): DirNode {
	const now = Date.now();
	return { type: 'dir', name, children, owner, group, mode, createdAt: now, modifiedAt: now };
}

export function createSeedFilesystem(): DirNode {
	return {
		...d(''),
		children: {
			home: d('home', {
				student: {
					...d('student', {}, 'student', 'students', 0o755),
					children: {
						Desktop: d('Desktop', {}, 'student', 'students'),
						Documents: d(
							'Documents',
							{
								'welcome.txt': f(
									'welcome.txt',
									[
										'Welcome to Linux Simulator!',
										'',
										'This is your home directory (/home/student).',
										'',
										'Try some commands in the Terminal:',
										'  ls           - list files in current directory',
										'  cd Documents  - enter the Documents folder',
										'  cat welcome.txt - read this file',
										'  mkdir mydir   - make a new directory',
										'',
										'Have fun exploring! You can always reset to this',
										'initial state from the Settings app.',
										''
									].join('\n')
								)
							},
							'student',
							'students'
						),
						Downloads: d('Downloads', {}, 'student', 'students'),
						Pictures: d('Pictures', {}, 'student', 'students'),
						'.bashrc': f(
							'.bashrc',
							'# ~/.bashrc\nexport HOME=/home/student\nexport USER=student\nexport TERM=xterm-256color\n',
							'student',
							'students'
						),
						'.profile': f(
							'.profile',
							'# ~/.profile\n[ -f ~/.bashrc ] && . ~/.bashrc\n',
							'student',
							'students'
						)
					}
				}
			}),
			etc: d('etc', {
				passwd: f(
					'passwd',
					'root:x:0:0:root:/root:/bin/bash\nstudent:x:1000:1000:Student User:/home/student:/bin/bash\n',
					'root',
					'root'
				),
				hostname: f('hostname', 'linux-sim\n', 'root', 'root'),
				'os-release': f(
					'os-release',
					'PRETTY_NAME="Linux Simulator 1.0"\nNAME="Linux Simulator"\nVERSION_ID="1.0"\nID=linux-sim\n',
					'root',
					'root'
				),
				fstab: f(
					'fstab',
					'# /etc/fstab - static filesystem info\nproc  /proc  proc  defaults  0  0\n',
					'root',
					'root'
				),
				group: f('group', 'root:x:0:\nstudents:x:1000:student\n', 'root', 'root')
			}),
			var: d('var', {
				log: d('log', {
					syslog: f(
						'syslog',
						'[boot] System initialized\n[boot] Services started\n[info] linux-sim ready\n',
						'root',
						'root'
					)
				})
			}),
			tmp: d('tmp', {}, 'root', 'root', 0o1777),
			usr: d('usr', {
				bin: d('bin'),
				share: d('share', { doc: d('doc') })
			}),
			root: d('root', {}, 'root', 'root', 0o700),
			bin: d('bin'),
			dev: d('dev'),
			proc: d('proc', {}, 'root', 'root', 0o555)
		}
	};
}
