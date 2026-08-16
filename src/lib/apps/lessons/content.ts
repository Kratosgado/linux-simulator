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
  }
];

export const TOTAL_STEPS = LESSONS.flatMap(l => l.steps).length;
