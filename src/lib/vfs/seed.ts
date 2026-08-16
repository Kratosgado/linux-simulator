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
				share: d('share', {
					doc: d('doc'),
					man: d('man', {
						'man-pwd.txt': f('man-pwd.txt', 'PWD(1)\n\nNAME\n  pwd - print working directory\n\nSYNOPSIS\n  pwd\n\nDESCRIPTION\n  Print the full path of the current working directory.\n\nEXAMPLE\n  $ pwd\n  /home/student\n', 'root', 'root'),
						'man-ls.txt': f('man-ls.txt', 'LS(1)\n\nNAME\n  ls - list directory contents\n\nSYNOPSIS\n  ls [-a] [-l] [path...]\n\nOPTIONS\n  -a    Include hidden files (beginning with .)\n  -l    Long listing format with permissions, owner, size\n\nEXAMPLE\n  $ ls -la\n', 'root', 'root'),
						'man-cd.txt': f('man-cd.txt', 'CD(1)\n\nNAME\n  cd - change directory\n\nSYNOPSIS\n  cd [directory]\n\nDESCRIPTION\n  Change the current working directory.\n  With no argument, goes to $HOME. Use ".." to go up.\n\nEXAMPLE\n  $ cd Documents\n  $ cd ..\n', 'root', 'root'),
						'man-mkdir.txt': f('man-mkdir.txt', 'MKDIR(1)\n\nNAME\n  mkdir - make directories\n\nSYNOPSIS\n  mkdir [-p] directory...\n\nOPTIONS\n  -p    Create parent directories; no error if exists\n\nEXAMPLE\n  $ mkdir -p a/b/c\n', 'root', 'root'),
						'man-touch.txt': f('man-touch.txt', 'TOUCH(1)\n\nNAME\n  touch - create file or update timestamps\n\nSYNOPSIS\n  touch file...\n\nDESCRIPTION\n  Create the file if it does not exist.\n\nEXAMPLE\n  $ touch notes.txt\n', 'root', 'root'),
						'man-rm.txt': f('man-rm.txt', 'RM(1)\n\nNAME\n  rm - remove files or directories\n\nSYNOPSIS\n  rm [-r] [-f] file...\n\nOPTIONS\n  -r    Recursively remove directories\n  -f    Force, ignore nonexistent files\n\nWARNING\n  rm is permanent.\n\nEXAMPLE\n  $ rm file.txt\n  $ rm -rf mydir/\n', 'root', 'root'),
						'man-cp.txt': f('man-cp.txt', 'CP(1)\n\nNAME\n  cp - copy files or directories\n\nSYNOPSIS\n  cp [-r] source destination\n\nOPTIONS\n  -r    Copy directories recursively\n\nEXAMPLE\n  $ cp file.txt backup.txt\n  $ cp -r dir/ dir-copy/\n', 'root', 'root'),
						'man-mv.txt': f('man-mv.txt', 'MV(1)\n\nNAME\n  mv - move or rename files\n\nSYNOPSIS\n  mv source destination\n\nEXAMPLE\n  $ mv old.txt new.txt\n  $ mv file.txt /tmp/\n', 'root', 'root'),
						'man-cat.txt': f('man-cat.txt', 'CAT(1)\n\nNAME\n  cat - concatenate and print files\n\nSYNOPSIS\n  cat [file...]\n\nEXAMPLE\n  $ cat file.txt\n  $ echo "hello" | cat\n', 'root', 'root'),
						'man-grep.txt': f('man-grep.txt', 'GREP(1)\n\nNAME\n  grep - search text for patterns\n\nSYNOPSIS\n  grep [-i] [-r] pattern [file...]\n\nOPTIONS\n  -i    Case-insensitive\n  -r    Recursive\n\nEXAMPLE\n  $ grep "hello" file.txt\n  $ grep -r "TODO" /home/student/\n', 'root', 'root'),
						'man-chmod.txt': f('man-chmod.txt', 'CHMOD(1)\n\nNAME\n  chmod - change file permissions\n\nSYNOPSIS\n  chmod mode file...\n\nDESCRIPTION\n  Octal: 7=rwx 6=rw- 5=r-x 4=r-- 0=---\n  Symbolic: u+x, go-w, a=r\n\nEXAMPLE\n  $ chmod 644 file.txt\n  $ chmod u+x script.sh\n', 'root', 'root'),
						'man-find.txt': f('man-find.txt', 'FIND(1)\n\nNAME\n  find - search for files in a directory tree\n\nSYNOPSIS\n  find path [-name pattern] [-type f|d]\n\nEXAMPLE\n  $ find /home -name "*.txt"\n  $ find . -type f\n', 'root', 'root'),
						'man-echo.txt': f('man-echo.txt', 'ECHO(1)\n\nNAME\n  echo - print text\n\nSYNOPSIS\n  echo [text...]\n\nEXAMPLE\n  $ echo "Hello"\n  $ echo "Line 1" > file.txt\n  $ echo "Line 2" >> file.txt\n', 'root', 'root'),
						'man-nano.txt': f('man-nano.txt', 'NANO(1)\n\nNAME\n  nano - open the Text Editor\n\nSYNOPSIS\n  nano [file]\n\nDESCRIPTION\n  Opens the Text Editor app. Use Ctrl+S to save.\n\nEXAMPLE\n  $ nano notes.txt\n', 'root', 'root'),
						'man-wc.txt': f('man-wc.txt', 'WC(1)\n\nNAME\n  wc - word, line, and character count\n\nSYNOPSIS\n  wc [-l] [-w] [-c] [file...]\n\nOPTIONS\n  -l    Count lines\n  -w    Count words\n  -c    Count characters\n\nEXAMPLE\n  $ wc -l file.txt\n  $ cat file.txt | wc -w\n', 'root', 'root'),
						'man-sort.txt': f('man-sort.txt', 'SORT(1)\n\nNAME\n  sort - sort lines of text\n\nSYNOPSIS\n  sort [file...]\n\nEXAMPLE\n  $ sort names.txt\n  $ ls | sort\n', 'root', 'root'),
						'man-man.txt': f('man-man.txt', 'MAN(1)\n\nNAME\n  man - display manual pages\n\nSYNOPSIS\n  man command\n\nEXAMPLE\n  $ man ls\n  $ man chmod\n', 'root', 'root')
					})
				})
			}),
			root: d('root', {}, 'root', 'root', 0o700),
			bin: d('bin'),
			dev: d('dev'),
			proc: d('proc', {}, 'root', 'root', 0o555)
		}
	};
}
