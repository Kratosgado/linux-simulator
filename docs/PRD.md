# Offline-First Linux Simulator — Build Spec

## 1. Vision

A browser-based, offline-first simulation of a Linux desktop environment for
beginners. Not just a terminal emulator — a full desktop experience: windows,
a file manager, a text editor, a terminal, and a guided lesson system, all
operating on one shared virtual filesystem. Learners can follow structured
lessons _or_ just poke around freely. Everything persists locally, so closing
the tab and coming back later resumes exactly where they left off.

Target user: complete beginners who have never touched a terminal. The
simulator should feel like a real (simplified) Linux desktop, forgiving
mistakes, explaining errors in plain language, and rewarding exploration.

## 2. Tech stack recommendation

- **Vite + vanilla TypeScript** for the window manager and OS shell
  specifically (desktop surface, taskbar, drag/resize/focus/z-index logic).
  This layer is fundamentally imperative DOM work, and a compiled/vdom
  framework adds overhead without much benefit here — keep it framework-free.
- **Svelte** for everything mounted _inside_ a window (Terminal UI, File
  Manager, Text Editor, Lessons, Settings). Each app is a Svelte component
  tree, compiled to a small vanilla JS module and mounted into the window
  manager's container element via Svelte's standard component API (`mount`/
  `new Component({ target })` depending on Svelte version). Since Svelte
  compiles away at build time (no runtime vdom), this pairs cleanly with the
  vanilla shell — no framework-vs-framework friction, no double bundle of
  runtime libraries, and no perf tax on windows that update frequently (live
  terminal scrollback, a fake `top` process list, etc.).
- Use `<script lang="ts">` in every `.svelte` file for consistency with the
  rest of the codebase; Svelte stores (`writable`/`derived`) are a natural
  fit for lesson progress, settings, and the shared VFS-change event bus,
  and can replace the plain pub/sub bus described below if that's more
  idiomatic for the implementer.
- **IndexedDB** (via a thin wrapper, e.g. `idb`) for the virtual filesystem
  (can grow large, needs structured queries by path).
- **localStorage** for small state: lesson progress, window layout, settings,
  last-used theme.
- **Service Worker + Web App Manifest** to make it installable and fully
  offline after first load (cache-first for all app shell assets; nothing
  fetched over network at runtime — no CDN dependencies at all).
- No backend. No network calls anywhere in the running app.
- Package as a static site (works from `file://` ideally, or any static
  host / GitHub Pages).
- Tailwind CSS is a reasonable choice for utility-driven layout in the
  Settings/Lessons/toolbar UI, but configure `tailwind.config` with the
  project's own color palette, font families, and spacing/radius scale
  (see section 13) rather than using Tailwind's stock defaults — the
  out-of-the-box gray palette and default type scale is exactly the
  generic look the design direction is meant to avoid.
- **Biome** for linting + formatting (replaces ESLint + Prettier) across
  `.ts`/`.js` files. Biome's `.svelte` support is less mature than its JS/TS
  support — confirm current coverage when scaffolding, and fall back to
  `prettier-plugin-svelte` scoped only to `.svelte` files if Biome can't
  fully format them yet.

## 3. Top-level architecture

```
src/
  os/
    window-manager.ts      # window lifecycle, drag/resize/focus/z-index
    desktop.ts              # desktop background, icons, right-click menu
    taskbar.ts               # dock/taskbar, open-app indicators, clock
    vfs/
      filesystem.ts          # virtual filesystem core (tree + persistence)
      permissions.ts         # simplified permission model
      path-utils.ts
      indexeddb-store.ts     # persistence adapter
    persistence.ts          # save/load orchestration, versioning/migration
  apps/
    terminal/
      Terminal.svelte         # rendering + input handling
      shell.ts                # command parser + dispatcher (plain TS, no UI)
      commands/                # one file per command or command group
    file-manager/
      FileManager.svelte
    text-editor/
      TextEditor.svelte
    lessons/
      Lessons.svelte
      lesson-data/             # lesson JSON/TS definitions
      validators.ts            # checks whether a lesson step is complete
    settings/
      Settings.svelte
  content/
    lessons/*.json           # lesson content, separate from engine code
    man-pages/*.txt           # simplified man pages for `man` command
  styles/
  main.ts
  service-worker.ts
  manifest.webmanifest
```

Apps are registered with the window manager through a small common
interface (`AppDefinition`: id, display name, icon, default window size,
`mount(container, ctx)` / `unmount()`). For a Svelte app, `mount()`
instantiates the app's root `.svelte` component into the given container
(passing `ctx` in as a prop) and `unmount()` destroys it — the window
manager itself never needs to know or care that the content is Svelte
versus anything else, so adding a new app later doesn't touch the window
manager code at all.

A single `SimContext` object is passed to every app: shared access to the
VFS, the current "logged in user," a pub/sub event bus (so e.g. the Lessons
app can react to a file being created in the File Manager or a command being
run in the Terminal), and the persistence layer.

## 4. Virtual filesystem (VFS)

### Data model

Tree of nodes, each with a stable path:

```ts
interface FsNodeBase {
  name: string;
  owner: string; // e.g. "student"
  group: string; // e.g. "students"
  mode: number; // unix-style permission bits, e.g. 0o755
  createdAt: number;
  modifiedAt: number;
}

interface FileNode extends FsNodeBase {
  type: "file";
  content: string; // plain text only for v1 (no binary content)
}

interface DirNode extends FsNodeBase {
  type: "dir";
  children: Record<string, FsNode>;
}

type FsNode = FileNode | DirNode;
```

### Seed filesystem

On first run, seed a realistic tree so `ls`, `cd`, etc. have something
believable to explore, e.g.:

```
/
├── home/
│   └── student/
│       ├── Desktop/
│       ├── Documents/
│       │   └── welcome.txt
│       ├── Downloads/
│       ├── Pictures/
│       └── .bashrc
├── etc/
│   ├── passwd
│   └── hostname
├── var/
│   └── log/
├── tmp/
└── usr/
    └── bin/
```

`/etc/passwd`, `/etc/hostname` etc. can be flavor content used by lessons
about permissions and system files — read-only by default to simulate real
constraints, with `sudo`/permission-denied messaging as a teaching moment
rather than a dead end.

### Permissions model (simplified, not literal POSIX)

- Track owner/group/mode but only enforce a beginner-relevant subset:
  read/write/execute for "you" vs "everyone."
  Skip setuid/sticky-bit/ACL complexity — call this out explicitly in the
  spec so Claude Code doesn't over-engineer it.
- `chmod`, `chown` update mode/owner but only `student` and `root` exist as
  users in v1. A `sudo <command>` mechanic can temporarily elevate for
  commands that would otherwise fail with "Permission denied," to teach the
  concept without a full multi-user system.

### Persistence

- Entire tree serialized to IndexedDB under a single document (or chunked by
  top-level directory if it gets large) after every mutating operation,
  debounced (e.g. 300ms) to avoid thrashing.
- Store a `version` field for the saved schema so future changes can migrate
  old saves instead of wiping them.
- Provide an explicit **Reset Filesystem** action (in Settings) that wipes
  IndexedDB and re-seeds — the escape hatch every learner eventually needs
  after "rm -rf /".

## 5. Desktop shell

- **Desktop surface**: background (theme-able, see design section), desktop
  icons (double-click to open apps), right-click context menu (New Folder,
  New Text File, Change Background, Open Terminal Here).
- **Taskbar/dock**: pinned app launchers (Terminal, Files, Text Editor,
  Lessons, Settings), open-window buttons with active/minimized state, a
  clock, and a persistent "Lessons" progress indicator (e.g. "3/12").
- **Window manager**:
  - Draggable by title bar, resizable from edges/corners, min/max size
    constraints per app.
  - Minimize, maximize/restore, close.
  - Focus management: click-to-front, visually distinct active vs inactive
    title bar.
  - Multiple instances allowed for Terminal and Text Editor; singleton for
    Files, Lessons, Settings.
  - Window position/size/open-state persisted to localStorage so a refresh
    restores the desktop as left.
  - Keyboard: Alt+Tab-style cycling between open windows is a nice-to-have,
    not required for v1.

## 6. Terminal app

### Shell behavior

- Prompt shows `student@linux-sim:<cwd>$` (cwd shortens `$HOME` to `~`).
- Line editing: left/right arrow, backspace/delete, Home/End.
- Command history: up/down arrow cycles previous commands (session +
  persisted across reloads, capped at e.g. 200 entries).
- Tab completion for paths and command names (nice-to-have for v1, but
  strongly improves the "feels real" quality — prioritize if time allows).
- Multi-command lines: support `&&`, `;`, and simple `|` piping between a
  small whitelist of commands (`cat`, `grep`, `wc`, `sort`, `head`, `tail`)
  since pipes are a core "aha" moment for beginners.
- Support simple output redirection: `>`, `>>`.
- Unknown command → friendly message, e.g.
  `bash: foo: command not found` plus (optionally) a "did you mean...?"
  suggestion using edit-distance against the known command list.

### Command set (v1)

Navigation & inspection: `pwd`, `cd`, `ls` (support `-l`, `-a`, `-la`),
`tree` (simplified), `find` (basic name matching, no full predicate
language), `file`.

File & directory manipulation: `mkdir` (`-p`), `touch`, `rm` (`-r`, `-f`,
with a confirmation-style safety message for `rm -rf /` or similar rather
than a real wipe — this should be a _teaching moment_, not a footgun),
`rmdir`, `cp` (`-r`), `mv`, `ln` (symlinks optional stretch goal).

Viewing & editing content: `cat`, `head`, `tail`, `less`/`more` (can alias
to `cat` with paging if scope allows), `echo` (with `>`/`>>`), `nano` or a
minimal built-in line editor that opens the Text Editor app for the target
file (bridges Terminal ↔ Text Editor nicely).

Search & text processing: `grep` (basic pattern + `-i`, `-r`), `wc` (`-l`,
`-w`, `-c`), `sort`, `uniq`.

Permissions & identity: `whoami`, `id` (simplified), `chmod` (symbolic and
octal), `chown`, `sudo`.

System/info (flavor + teaching): `date`, `cal` (stretch), `uname -a`
(simulated output), `hostname`, `df -h` (fabricated but plausible numbers),
`ps` / `top` (fabricated process list that reacts a little to "opened
apps" for fun), `history`, `clear`, `man <command>` (pulls from
`content/man-pages/`), `help`.

Meta: `alias` (session + persisted), `exit` (closes the terminal window).

### Error messaging philosophy

Every error should teach, not just report. E.g. instead of only
`bash: cd: nonexistent: No such file or directory`, consider a secondary
hint line the first few times a learner hits a given error type:
`Tip: use "ls" to see what's actually in this directory.` Hints should be
dismissible/suppressible (a "stop showing tips" toggle) so they don't
patronize returning users.

## 7. File Manager app

- Two-pane or single-pane (breadcrumb-navigable) view of the same VFS the
  Terminal uses — **must be the exact same underlying data**, changes in
  one reflected live in the other via the shared event bus.
- Icons per file type (folder, text file, generic file); double-click a
  text file opens it in the Text Editor.
- Toolbar/context menu: New Folder, New File, Rename, Delete (soft
  "move to Trash" concept optional stretch — plain delete is fine for v1),
  Copy/Cut/Paste, Properties (shows owner/permissions/size/modified date —
  reinforces what `ls -l` shows in the Terminal).
- Breadcrumb path bar, doubles as a "type a path to jump there" input.
- Drag-and-drop to move files between folders (stretch goal, not core).

## 8. Text Editor app

- Plain textarea-based editor is sufficient for v1 (no syntax highlighting
  required, though a lightweight one is a reasonable stretch goal for
  `.sh`/`.conf`-style files if time allows).
- Opens files by path from either Terminal or File Manager.
- Save (writes back to the VFS node, updates `modifiedAt`), Save As
  (creates a new file), unsaved-changes indicator + confirm-on-close.
- Line/column indicator, basic word count — small realism touches.

## 9. Lessons app

### Structure

Lessons are pure content (JSON/TS data), decoupled from the engine, so
adding lessons later doesn't require touching app code.

```ts
interface Lesson {
  id: string;
  title: string;
  summary: string;
  steps: LessonStep[];
}

interface LessonStep {
  id: string;
  instruction: string; // shown to the learner, plain language
  hint?: string; // revealed on request
  check: LessonCheck; // how completion is detected
}

type LessonCheck =
  | { type: "command-run"; pattern: RegExp | string } // matched against terminal history
  | { type: "vfs-state"; predicate: (fs: FsSnapshot) => boolean } // e.g. file exists at path
  | { type: "cwd-equals"; path: string }
  | { type: "manual-confirm" }; // learner clicks "I did this"
```

### Suggested v1 lesson arc (progressive, each unlocked by the last, but

free exploration is always available regardless of lesson lock state —
locking gates _progress tracking_, not the filesystem itself):

1. Finding your way — `pwd`, `ls`, `cd`
2. Making things — `mkdir`, `touch`, `echo >`
3. Reading things — `cat`, `head`, `tail`, `less`
4. Moving things around — `cp`, `mv`, `rm` (with the safety-net messaging)
5. Search — `find`, `grep`
6. Piping and redirection — `|`, `>`, `>>`
7. Who owns what — `whoami`, `ls -l`, `chmod`, `chown`, `sudo`
8. Editing files — Text Editor round-trip, `nano`/editor bridge
9. Putting it together — a small multi-step scenario (e.g. "organize
   these downloaded files into folders by type") that combines several
   commands without being told exactly which ones to use

### Lessons UI

- Sidebar list of lessons with progress state (locked/available/complete).
- Main pane: current step instruction, a "Show hint" reveal, a "Check my
  work" button (for `vfs-state`/`command-run` checks) or "Mark done" (for
  `manual-confirm`), and a small celebratory confirmation on step
  completion.
- Global progress persisted to localStorage (`completedSteps: string[]`,
  keyed by `lessonId/stepId`).
- Non-blocking: closing the Lessons window doesn't pause anything; the
  learner can go do the step in the Terminal/File Manager and come back.

## 10. Settings app

- Reset filesystem (with a confirmation dialog).
- Toggle tips/hints.
- Toggle sound effects (if any are added — keep optional, off by default).
- Theme/wallpaper picker (ties into design direction below).
- Export/Import filesystem as JSON (nice for demoing, debugging, or letting
  a learner "back up" their sandbox).

## 11. Offline / PWA requirements

- `manifest.webmanifest`: name, icons (multiple sizes), `display:
standalone`, theme color.
- Service worker: cache-first for the entire app shell (HTML/CSS/JS/fonts/
  icons) on install; app must load and function with the network fully
  disabled after first visit.
- Zero runtime network calls anywhere — no Google Fonts, no CDN icon
  fonts, no analytics. Bundle everything (self-host any fonts, use inline
  SVG or a bundled icon set for icons).
- Test explicitly: load once online, then hard-disable network (devtools
  offline mode) and verify full functionality including a fresh reload.

## 12. Non-functional requirements

- **Accessibility**: visible keyboard focus states throughout, ARIA labels
  on icon-only buttons (window controls, toolbar actions), sufficient color
  contrast, terminal usable via keyboard alone (already true by nature),
  respect `prefers-reduced-motion` for window open/close/minimize
  animations.
- **Responsiveness**: primary target is desktop/laptop viewport (this is a
  "desktop simulator," small-screen support can be a simplified stacked
  layout — full window-manager drag/resize doesn't need to work on mobile,
  but the app shouldn't be totally broken there either).
- **Performance**: VFS operations should stay snappy even with a few
  hundred files; debounce persistence writes; virtualize long directory
  listings only if it becomes a real problem (don't pre-optimize).
- **No real security boundary implied**: this is a simulator; nothing here
  should be presented as teaching actual system administration security
  practices beyond the conceptual level appropriate for beginners.

## 13. Visual design direction

Follow the project's frontend-design process (token system: color, type,
layout, signature) rather than defaulting to a generic "flat UI dashboard"
look or an OS skin that just copies GNOME/Windows chrome verbatim. Suggested
starting point (to be refined, not treated as final):

- Lean into the "terminal/CRT" heritage of Linux without going full retro
  parody — a signature could be the terminal's cursor/prompt styling
  echoed subtly elsewhere in the desktop chrome (e.g. window title bars),
  giving the whole desktop a quiet thread of identity back to its
  command-line roots.
- Pick a real monospace face for the terminal/editor (not just
  `monospace` fallback) and a distinct, characterful sans for desktop
  chrome (window titles, Lessons text) — bundle both as local font files
  for offline use.
- At least one clear light and dark wallpaper/theme pair, since "change
  the background" is itself listed as a context-menu action and a nice
  low-stakes first thing for a beginner to discover.

## 14. Suggested build order (milestones)

1. VFS core + IndexedDB persistence (no UI) + unit tests for path
   resolution, CRUD, permission checks.
2. Window manager + desktop shell (empty windows, drag/resize/focus/
   persistence of layout).
3. Terminal app wired to VFS — navigation + file manipulation commands.
4. File Manager wired to the same VFS, confirm live sync with Terminal.
5. Text Editor + Terminal↔Editor bridge (`nano`-style open).
6. Remaining terminal commands (search/text-processing, permissions,
   system/info, pipes/redirection).
7. Lessons engine + first 3–4 lessons content.
8. Settings app (reset, tips toggle, theme, export/import).
9. PWA/offline packaging + explicit offline test pass.
10. Remaining lesson content, polish, accessibility pass, design
    self-critique per the frontend-design process.

## 15. Explicit non-goals for v1

- No real networking simulation (no `curl`/`ssh`/`ping` with fake network
  behavior) — flag as a possible v2 addition.
- No binary file content (images/executables) in the VFS — files are text
  only.
- No multi-user login screen — `student`/`root` via `sudo` is enough to
  teach the concept.
- No real shell scripting language execution (`.sh` files can be viewed/
  edited but not "run" as scripts) — flag as a possible v2 addition.
