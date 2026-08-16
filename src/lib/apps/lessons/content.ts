import type { Lesson } from './types.js';

export const LESSONS: Lesson[] = [
  {
    id: 'lesson-1',
    title: 'Finding Your Way',
    description: 'Learn to navigate the filesystem using pwd, ls, and cd.',
    icon: '🗺️',
    steps: [
      {
        id: 'l1-s1',
        instruction: 'Run <code>pwd</code> to print your current working directory.',
        hint: 'Type exactly: pwd',
        checks: [{ type: 'command-run', pattern: '^pwd$', description: 'Run pwd' }]
      },
      {
        id: 'l1-s2',
        instruction: 'Run <code>ls</code> to list files in the current directory.',
        hint: 'Type: ls',
        checks: [{ type: 'command-run', pattern: '^ls(\\s|$)', description: 'Run ls' }]
      },
      {
        id: 'l1-s3',
        instruction: 'Run <code>cd Documents</code> to enter the Documents folder.',
        hint: 'Type: cd Documents',
        checks: [{ type: 'command-run', pattern: '^cd\\s+Documents', description: 'cd into Documents' }]
      },
      {
        id: 'l1-s4',
        instruction: 'Run <code>ls</code> again to see what\'s inside Documents.',
        hint: 'Type: ls',
        checks: [{ type: 'command-run', pattern: '^ls(\\s|$)', description: 'Run ls in Documents' }]
      },
      {
        id: 'l1-s5',
        instruction: 'Run <code>cd ..</code> to go back to your home directory.',
        hint: 'The two dots mean "parent directory".',
        checks: [{ type: 'command-run', pattern: '^cd\\s+\\.\\.', description: 'Go up one directory' }]
      }
    ]
  },
  {
    id: 'lesson-2',
    title: 'Making Things',
    description: 'Create directories and files with mkdir, touch, and echo.',
    icon: '🔨',
    steps: [
      {
        id: 'l2-s1',
        instruction: 'Run <code>mkdir practice</code> to create a new directory called "practice".',
        hint: 'Type: mkdir practice',
        checks: [
          { type: 'command-run', pattern: '^mkdir\\s+practice$', description: 'Run mkdir practice' },
          { type: 'vfs-state', pathExists: '/home/student/practice', description: 'Directory practice exists' }
        ]
      },
      {
        id: 'l2-s2',
        instruction: 'Run <code>cd practice</code> to enter your new directory.',
        hint: 'Type: cd practice',
        checks: [{ type: 'command-run', pattern: '^cd\\s+practice', description: 'cd into practice' }]
      },
      {
        id: 'l2-s3',
        instruction: 'Run <code>touch hello.txt</code> to create an empty file.',
        hint: 'touch creates an empty file or updates a file\'s timestamp.',
        checks: [
          { type: 'command-run', pattern: '^touch\\s+hello\\.txt', description: 'Run touch hello.txt' },
          { type: 'vfs-state', pathExists: '/home/student/practice/hello.txt', description: 'File hello.txt exists' }
        ]
      },
      {
        id: 'l2-s4',
        instruction: 'Run <code>echo "Hello World" > hello.txt</code> to write text into the file.',
        hint: 'The > symbol redirects output into a file, overwriting it.',
        checks: [{ type: 'command-run', pattern: '^echo\\s+.+>\\s*hello\\.txt', description: 'Write to hello.txt' }]
      },
      {
        id: 'l2-s5',
        instruction: 'Run <code>ls</code> to confirm hello.txt was created.',
        hint: 'You should see hello.txt in the listing.',
        checks: [{ type: 'command-run', pattern: '^ls(\\s|$)', description: 'Run ls' }]
      }
    ]
  },
  {
    id: 'lesson-3',
    title: 'Reading Things',
    description: 'Read file contents with cat, head, and tail.',
    icon: '📖',
    steps: [
      {
        id: 'l3-s1',
        instruction: 'Run <code>cat /home/student/Documents/welcome.txt</code> to read the welcome file.',
        hint: 'cat prints the entire file contents.',
        checks: [{ type: 'command-run', pattern: '^cat\\s+.+welcome\\.txt', description: 'cat welcome.txt' }]
      },
      {
        id: 'l3-s2',
        instruction: 'Run <code>head -n 3 /home/student/Documents/welcome.txt</code> to see the first 3 lines.',
        hint: '-n 3 means "show 3 lines"',
        checks: [{ type: 'command-run', pattern: '^head\\s+', description: 'Run head' }]
      },
      {
        id: 'l3-s3',
        instruction: 'Run <code>tail -n 2 /home/student/Documents/welcome.txt</code> to see the last 2 lines.',
        hint: 'tail shows the end of a file. Useful for log files!',
        checks: [{ type: 'command-run', pattern: '^tail\\s+', description: 'Run tail' }]
      }
    ]
  },
  {
    id: 'lesson-4',
    title: 'Moving Things',
    description: 'Copy, move, and delete files with cp, mv, and rm.',
    icon: '📦',
    steps: [
      {
        id: 'l4-s1',
        instruction: 'Run <code>cp /home/student/Documents/welcome.txt /home/student/welcome-copy.txt</code> to copy the file.',
        hint: 'cp source destination — creates a copy.',
        checks: [
          { type: 'command-run', pattern: '^cp\\s+', description: 'Run cp' },
          { type: 'vfs-state', pathExists: '/home/student/welcome-copy.txt', description: 'welcome-copy.txt exists' }
        ]
      },
      {
        id: 'l4-s2',
        instruction: 'Run <code>mv welcome-copy.txt welcome-backup.txt</code> to rename the copy.',
        hint: 'mv moves or renames files.',
        checks: [
          { type: 'command-run', pattern: '^mv\\s+', description: 'Run mv' },
          { type: 'vfs-state', pathExists: '/home/student/welcome-backup.txt', description: 'welcome-backup.txt exists' }
        ]
      },
      {
        id: 'l4-s3',
        instruction: 'Run <code>rm welcome-backup.txt</code> to delete the file.',
        hint: 'rm permanently deletes files — be careful!',
        checks: [{ type: 'command-run', pattern: '^rm\\s+welcome-backup\\.txt', description: 'Run rm welcome-backup.txt' }]
      }
    ]
  },
  {
    id: 'lesson-5',
    title: 'Search',
    description: 'Find files and search content with find and grep.',
    icon: '🔍',
    steps: [
      {
        id: 'l5-s1',
        instruction: 'Run <code>find /home/student -name "*.txt"</code> to find all text files.',
        hint: 'find searches directory trees. -name "*.txt" matches any .txt file.',
        checks: [{ type: 'command-run', pattern: '^find\\s+.+-name', description: 'Run find with -name' }]
      },
      {
        id: 'l5-s2',
        instruction: 'Run <code>grep "Welcome" /home/student/Documents/welcome.txt</code> to search inside a file.',
        hint: 'grep prints lines that match a pattern.',
        checks: [{ type: 'command-run', pattern: '^grep\\s+', description: 'Run grep' }]
      },
      {
        id: 'l5-s3',
        instruction: 'Run <code>grep -r "Linux" /home/student/</code> to search all files recursively.',
        hint: '-r means recursive — searches inside all subdirectories.',
        checks: [{ type: 'command-run', pattern: '^grep\\s+-r', description: 'Run grep -r' }]
      }
    ]
  },
  {
    id: 'lesson-6',
    title: 'Piping and Redirection',
    description: 'Chain commands with | and redirect output with > and >>.',
    icon: '🔗',
    steps: [
      {
        id: 'l6-s1',
        instruction: 'Run <code>echo "Line 1" > output.txt</code> to create a file with one line.',
        hint: '> redirects output to a file, creating or overwriting it.',
        checks: [{ type: 'command-run', pattern: '>\\s*output\\.txt', description: 'Redirect to output.txt' }]
      },
      {
        id: 'l6-s2',
        instruction: 'Run <code>echo "Line 2" >> output.txt</code> to append a second line.',
        hint: '>> appends to a file instead of overwriting.',
        checks: [{ type: 'command-run', pattern: '>>\\s*output\\.txt', description: 'Append to output.txt' }]
      },
      {
        id: 'l6-s3',
        instruction: 'Run <code>cat output.txt | wc -l</code> to count the lines.',
        hint: '| sends the output of one command as input to the next.',
        checks: [{ type: 'command-run', pattern: 'cat\\s+.+\\|\\s*wc', description: 'Pipe cat to wc' }]
      },
      {
        id: 'l6-s4',
        instruction: 'Run <code>ls | sort</code> to get a sorted list of files.',
        hint: 'sort alphabetically orders its input lines.',
        checks: [{ type: 'command-run', pattern: 'ls\\s*\\|\\s*sort', description: 'Pipe ls to sort' }]
      }
    ]
  },
  {
    id: 'lesson-7',
    title: 'Who Owns What',
    description: 'Understand file ownership and permissions.',
    icon: '🔐',
    steps: [
      {
        id: 'l7-s1',
        instruction: 'Run <code>whoami</code> to see your username.',
        hint: 'You should see "student".',
        checks: [{ type: 'command-run', pattern: '^whoami$', description: 'Run whoami' }]
      },
      {
        id: 'l7-s2',
        instruction: 'Run <code>ls -l /home/student</code> to see file permissions.',
        hint: 'The first column shows permissions like -rw-r--r-- or drwxr-xr-x.',
        checks: [{ type: 'command-run', pattern: '^ls\\s+-l', description: 'Run ls -l' }]
      },
      {
        id: 'l7-s3',
        instruction: 'Run <code>touch secret.txt && chmod 600 secret.txt</code> to create a private file.',
        hint: '600 means only the owner can read/write; no one else can access it.',
        checks: [{ type: 'command-run', pattern: '^chmod\\s+600', description: 'chmod 600 secret.txt' }]
      },
      {
        id: 'l7-s4',
        instruction: 'Run <code>ls -l secret.txt</code> to verify the permissions show -rw-------.',
        hint: 'Look at the first 10 characters in the output.',
        checks: [{ type: 'manual-confirm', description: 'Confirm permissions look correct' }]
      }
    ]
  },
  {
    id: 'lesson-8',
    title: 'Editing Files',
    description: 'Edit files with the Text Editor app and the nano command.',
    icon: '✏️',
    steps: [
      {
        id: 'l8-s1',
        instruction: 'Open the <strong>Text Editor</strong> from the dock at the bottom of the screen.',
        hint: 'Double-click the Text Editor icon in the dock, or double-click the desktop icon.',
        checks: [{ type: 'manual-confirm', description: 'Opened Text Editor' }]
      },
      {
        id: 'l8-s2',
        instruction: 'Type some text, then press <kbd>Ctrl+S</kbd> or click Save to save the file.',
        hint: 'You will be asked to choose a filename when you first save.',
        checks: [{ type: 'manual-confirm', description: 'Typed and saved a file' }]
      },
      {
        id: 'l8-s3',
        instruction: 'In the Terminal, run <code>nano notes.txt</code> to open a file directly in the Text Editor.',
        hint: 'nano is bridged to open the Text Editor app in this simulator.',
        checks: [{ type: 'command-run', pattern: '^nano\\s+', description: 'Run nano' }]
      },
      {
        id: 'l8-s4',
        instruction: 'Write something in the editor and save it, then run <code>cat notes.txt</code> to verify.',
        hint: 'After saving in the editor, cat should show your text.',
        checks: [{ type: 'command-run', pattern: '^cat\\s+notes\\.txt', description: 'cat notes.txt' }]
      }
    ]
  },
  {
    id: 'lesson-9',
    title: 'Putting It Together',
    description: 'A comprehensive scenario using everything you\'ve learned.',
    icon: '🏆',
    steps: [
      {
        id: 'l9-s1',
        instruction: 'Create a project directory: <code>mkdir -p /home/student/projects/linux-notes</code>',
        hint: '-p creates parent directories as needed.',
        checks: [
          { type: 'command-run', pattern: '^mkdir\\s+-p', description: 'Run mkdir -p' },
          { type: 'vfs-state', pathExists: '/home/student/projects/linux-notes', description: 'Project directory exists' }
        ]
      },
      {
        id: 'l9-s2',
        instruction: 'Create a README: <code>echo "# My Linux Notes" > /home/student/projects/linux-notes/README.md</code>',
        hint: 'Use the full absolute path.',
        checks: [
          { type: 'vfs-state', pathExists: '/home/student/projects/linux-notes/README.md', description: 'README.md exists' }
        ]
      },
      {
        id: 'l9-s3',
        instruction: 'Search your project: <code>find /home/student/projects -type f</code>',
        hint: '-type f finds only files (not directories).',
        checks: [{ type: 'command-run', pattern: '^find\\s+.+-type\\s+f', description: 'Run find -type f' }]
      },
      {
        id: 'l9-s4',
        instruction: 'Set permissions on your project: <code>chmod 755 /home/student/projects</code>',
        hint: '755 means owner can read/write/execute; others can read/execute.',
        checks: [{ type: 'command-run', pattern: '^chmod\\s+755', description: 'chmod 755 projects' }]
      },
      {
        id: 'l9-s5',
        instruction: 'Congratulations! Review your work: <code>ls -la /home/student/projects/linux-notes/</code>',
        hint: '-la shows all files including hidden ones, with full details.',
        checks: [{ type: 'manual-confirm', description: 'Reviewed the final result' }]
      }
    ]
  },
  {
    id: 'lesson-10',
    title: 'Shell Scripting',
    description: 'Write and execute shell scripts to automate tasks.',
    icon: '📜',
    steps: [
      {
        id: 'l10-s1',
        instruction: 'Create a script file: <code>echo \'#!/bin/bash\' > hello.sh</code>. The first line (<code>#!/bin/bash</code>) is called a shebang — it tells the OS which interpreter to use.',
        hint: 'The shebang must be the very first line of the script.',
        checks: [{ type: 'command-run', pattern: '^echo\\s+.+>\\s*hello\\.sh', description: 'Create hello.sh' }]
      },
      {
        id: 'l10-s2',
        instruction: 'Append the command: <code>echo \'echo "Hello, World!"\' >> hello.sh</code>',
        hint: '>> appends without overwriting the shebang line.',
        checks: [{ type: 'command-run', pattern: '>>\\s*hello\\.sh', description: 'Append to hello.sh' }]
      },
      {
        id: 'l10-s3',
        instruction: 'Make the script executable: <code>chmod +x hello.sh</code>',
        hint: '+x adds the execute permission bit.',
        checks: [{ type: 'command-run', pattern: '^chmod\\s+\\+x\\s+hello\\.sh', description: 'chmod +x hello.sh' }]
      },
      {
        id: 'l10-s4',
        instruction: 'Run the script: <code>bash hello.sh</code>',
        hint: 'You should see "Hello, World!" printed.',
        checks: [{ type: 'command-run', pattern: '^bash\\s+hello\\.sh', description: 'Run hello.sh' }]
      },
      {
        id: 'l10-s5',
        instruction: 'Create a script with a variable: <code>echo \'#!/bin/bash\\nNAME="student"\\necho "Hello, $NAME!"\' > greet.sh && bash greet.sh</code>',
        hint: 'Variables in bash are set with NAME=value and read with $NAME.',
        checks: [{ type: 'command-run', pattern: '^bash\\s+greet\\.sh|greet\\.sh', description: 'Run greet.sh' }]
      }
    ]
  },
  {
    id: 'lesson-11',
    title: 'Package Management',
    description: 'Install, update, and remove software packages with apt.',
    icon: '📦',
    steps: [
      {
        id: 'l11-s1',
        instruction: 'Update the package list: <code>apt update</code>. This syncs the local index with remote repositories.',
        hint: 'Always run apt update before installing packages.',
        checks: [{ type: 'command-run', pattern: '^apt\\s+update', description: 'Run apt update' }]
      },
      {
        id: 'l11-s2',
        instruction: 'Install a package: <code>apt install vim</code>',
        hint: 'apt install downloads and installs the named package.',
        checks: [{ type: 'command-run', pattern: '^apt\\s+install\\s+vim', description: 'apt install vim' }]
      },
      {
        id: 'l11-s3',
        instruction: 'Check installed packages: <code>apt list --installed</code>',
        hint: 'This shows all packages currently installed on the system.',
        checks: [{ type: 'command-run', pattern: '^apt\\s+list', description: 'apt list --installed' }]
      },
      {
        id: 'l11-s4',
        instruction: 'Remove a package: <code>apt remove vim</code>',
        hint: 'apt remove uninstalls the package but keeps config files. Use apt purge to remove config files too.',
        checks: [{ type: 'command-run', pattern: '^apt\\s+remove\\s+vim', description: 'apt remove vim' }]
      }
    ]
  },
  {
    id: 'lesson-12',
    title: 'Networking',
    description: 'Test connectivity and transfer data over the network.',
    icon: '🌐',
    steps: [
      {
        id: 'l12-s1',
        instruction: 'Test connectivity: <code>ping google.com</code>. ping sends ICMP echo requests and measures round-trip time.',
        hint: 'ping is the quickest way to check if a host is reachable.',
        checks: [{ type: 'command-run', pattern: '^ping\\s+', description: 'Run ping' }]
      },
      {
        id: 'l12-s2',
        instruction: 'Fetch a URL: <code>curl https://example.com</code>. curl transfers data using HTTP, HTTPS, FTP, and many other protocols.',
        hint: 'curl prints the response body to stdout by default.',
        checks: [{ type: 'command-run', pattern: '^curl\\s+', description: 'Run curl' }]
      },
      {
        id: 'l12-s3',
        instruction: 'Download a file: <code>wget https://example.com/file.txt</code>. Unlike curl, wget saves to disk by default and supports recursive downloads.',
        hint: 'Use curl for scripting; use wget for straightforward file downloads.',
        checks: [{ type: 'command-run', pattern: '^wget\\s+', description: 'Run wget' }]
      },
      {
        id: 'l12-s4',
        instruction: 'Check your hostname: <code>hostname</code>',
        hint: 'The hostname identifies your machine on the network.',
        checks: [{ type: 'command-run', pattern: '^hostname$', description: 'Run hostname' }]
      }
    ]
  },
  {
    id: 'lesson-13',
    title: 'Version Control with Git',
    description: 'Track changes to your code with Git.',
    icon: '🔀',
    steps: [
      {
        id: 'l13-s1',
        instruction: 'Initialize a repository: <code>mkdir myproject && cd myproject && git init</code>',
        hint: 'git init creates a hidden .git directory that stores the repository history.',
        checks: [{ type: 'command-run', pattern: '^git\\s+init|git init', description: 'git init' }]
      },
      {
        id: 'l13-s2',
        instruction: 'Create a file: <code>echo "# My Project" > README.md</code>',
        hint: 'README.md is the standard entry-point documentation file.',
        checks: [{ type: 'command-run', pattern: '>\\s*README\\.md', description: 'Create README.md' }]
      },
      {
        id: 'l13-s3',
        instruction: 'Stage the file: <code>git add README.md</code>. Staging prepares changes to be included in the next commit.',
        hint: 'Use git add . to stage all changed files at once.',
        checks: [{ type: 'command-run', pattern: '^git\\s+add', description: 'git add' }]
      },
      {
        id: 'l13-s4',
        instruction: 'Commit: <code>git commit -m "Initial commit"</code>. A commit is a permanent snapshot of staged changes.',
        hint: 'Write commit messages in the imperative mood: "Add feature", not "Added feature".',
        checks: [{ type: 'command-run', pattern: '^git\\s+commit', description: 'git commit' }]
      },
      {
        id: 'l13-s5',
        instruction: 'View history: <code>git log</code>',
        hint: 'git log shows all commits, newest first. Press q to quit.',
        checks: [{ type: 'command-run', pattern: '^git\\s+log', description: 'git log' }]
      }
    ]
  },
  {
    id: 'lesson-14',
    title: 'Environment & Processes',
    description: 'Manage environment variables and running processes.',
    icon: '⚙️',
    steps: [
      {
        id: 'l14-s1',
        instruction: 'View all environment variables: <code>env</code>',
        hint: 'Environment variables carry configuration (paths, credentials, locale) inherited by every process.',
        checks: [{ type: 'command-run', pattern: '^env$', description: 'Run env' }]
      },
      {
        id: 'l14-s2',
        instruction: 'Set a variable for child processes: <code>export MY_VAR=hello</code>',
        hint: 'Without export, a variable is only visible in the current shell.',
        checks: [{ type: 'command-run', pattern: '^export\\s+MY_VAR', description: 'export MY_VAR' }]
      },
      {
        id: 'l14-s3',
        instruction: 'Verify the variable: <code>printenv MY_VAR</code>',
        hint: 'printenv prints the value of a single environment variable.',
        checks: [{ type: 'command-run', pattern: '^printenv\\s+MY_VAR', description: 'printenv MY_VAR' }]
      },
      {
        id: 'l14-s4',
        instruction: 'View running processes: <code>ps</code>',
        hint: 'ps shows processes owned by the current user in the current terminal session.',
        checks: [{ type: 'command-run', pattern: '^ps(\\s|$)', description: 'Run ps' }]
      },
      {
        id: 'l14-s5',
        instruction: 'Advanced process view: <code>htop</code> (or <code>top</code>)',
        hint: 'htop is an interactive process viewer with colour and sorting. Press q to quit.',
        checks: [{ type: 'command-run', pattern: '^htop$|^top$', description: 'Run htop or top' }]
      },
      {
        id: 'l14-s6',
        instruction: 'Terminate a process (simulated): <code>kill 1001</code>. kill sends a signal — by default SIGTERM — to the process with the given PID.',
        hint: 'Use kill -9 PID to send SIGKILL, which cannot be caught or ignored.',
        checks: [{ type: 'command-run', pattern: '^kill\\s+', description: 'Run kill' }]
      }
    ]
  }
];

export const TOTAL_STEPS = LESSONS.flatMap(l => l.steps).length;
