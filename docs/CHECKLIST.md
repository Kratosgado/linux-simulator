# Build Checklist

Ordered by the build milestones in `PRD.md`. Each milestone should be shippable before moving to the next.

---

## Milestone 1 — Virtual Filesystem (VFS)

- [x] `FsNode` types (`FileNode`, `DirNode`) with `owner/group/mode/createdAt/modifiedAt`
- [x] VFS core: path resolution, `read`, `write`, `mkdir`, `rm`, `mv`, `cp`, `stat`
- [x] Simplified permission enforcement (read/write for owner vs. everyone; skip setuid/ACL)
- [x] Seed filesystem on first run (`/home/student/`, `/etc/`, `/var/log/`, `/tmp/`, `/usr/bin/`)
- [x] IndexedDB persistence adapter (`idb`) — debounced 300 ms after any mutation
- [x] Schema `version` field + migration path for future schema changes
- [x] Unit tests: path resolution, CRUD, permission checks

## Milestone 2 — Window Manager + Desktop Shell

- [x] Desktop surface: background (theme-able), desktop icons, right-click context menu
- [x] Window manager: drag by title bar, resize from edges/corners, min/max size constraints
- [x] Window controls: minimize, maximize/restore, close
- [x] Focus management: click-to-front, visually distinct active vs. inactive title bar
- [x] Multiple instances for Terminal and Text Editor; singletons for Files, Lessons, Settings
- [x] Window layout (position/size/open-state) persisted to localStorage and restored on reload
- [x] Taskbar/dock: pinned launchers, open-window buttons with active/minimized state, clock
- [x] Lessons progress indicator in taskbar (e.g. "3/12")
- [x] `AppDefinition` interface + app registry so new apps don't require changes to the window manager

## Milestone 3 — Terminal App

- [x] `Terminal.svelte` — scrollback rendering, input handling
- [x] `shell.ts` — command parser, dispatcher, `&&` / `;` / simple `|` piping
- [x] Output redirection: `>`, `>>`
- [x] Prompt: `student@linux-sim:<cwd>$` (collapses `$HOME` to `~`)
- [x] Line editing: left/right arrows, backspace/delete, Home/End
- [x] Command history: up/down arrow, persisted (capped at 200)
- [x] Tab completion for paths and command names (nice-to-have, but prioritise)
- [x] Navigation commands: `pwd`, `cd`, `ls` (`-l`, `-a`, `-la`), `tree`, `find`, `file`
- [x] File/dir commands: `mkdir` (`-p`), `touch`, `rm` (`-r`, `-f`), `rmdir`, `cp` (`-r`), `mv`
- [x] Content commands: `cat`, `head`, `tail`, `echo`
- [x] Friendly error messages with first-time tips; tips dismissible via settings toggle
- [x] Unknown command → `command not found` + optional "did you mean...?" suggestion

## Milestone 4 — File Manager

- [x] `FileManager.svelte` — single-pane view with breadcrumb navigation
- [x] Icons per type (folder, text file, generic); double-click opens text file in Text Editor
- [x] Toolbar/context menu: New Folder, New File, Rename, Delete, Copy/Cut/Paste
- [x] Properties panel (owner, permissions, size, modified date)
- [x] Breadcrumb bar doubles as a path-jump input
- [x] Live sync with Terminal via shared VFS event bus (changes in one appear in the other)

## Milestone 5 — Text Editor

- [ ] `TextEditor.svelte` — textarea-based editor, opens files by path
- [ ] Save (write back to VFS, update `modifiedAt`), Save As (new file)
- [ ] Unsaved-changes indicator + confirm-on-close dialog
- [ ] Line/column indicator, word count
- [ ] Terminal↔Editor bridge: `nano <file>` opens the file in the Text Editor app

## Milestone 6 — Remaining Terminal Commands

- [x] Search/text-processing: `grep` (`-i`, `-r`), `wc` (`-l`, `-w`, `-c`), `sort`, `uniq`
- [x] Permissions/identity: `whoami`, `id`, `chmod` (symbolic + octal), `chown`, `sudo`
- [x] System/info (simulated): `date`, `uname -a`, `hostname`, `df -h`, `ps`, `top`, `history`, `clear`
- [ ] `man <command>` pulling from `content/man-pages/`
- [x] `help`, `alias` (session + persisted), `exit` (closes terminal window)
- [x] Pipe whitelist: `cat`, `grep`, `wc`, `sort`, `head`, `tail`
- [x] Safety messaging for destructive commands (`rm -rf /` etc.) — teaching moment, not a footgun

## Milestone 7 — Lessons Engine + Content

- [ ] `Lesson` / `LessonStep` / `LessonCheck` types
- [ ] Check types: `command-run` (regex vs. history), `vfs-state` (predicate), `cwd-equals`, `manual-confirm`
- [ ] Lesson validators (`validators.ts`) wired to VFS event bus
- [ ] `Lessons.svelte` UI: sidebar list (locked/available/complete), step instruction, hint reveal, check/mark-done button, step completion celebration
- [ ] Progress persisted to localStorage (`completedSteps: string[]`)
- [ ] Lesson content (JSON) — lessons 1–9 per PRD section 9:
  - [ ] 1. Finding your way (`pwd`, `ls`, `cd`)
  - [ ] 2. Making things (`mkdir`, `touch`, `echo >`)
  - [ ] 3. Reading things (`cat`, `head`, `tail`)
  - [ ] 4. Moving things (`cp`, `mv`, `rm`)
  - [ ] 5. Search (`find`, `grep`)
  - [ ] 6. Piping and redirection (`|`, `>`, `>>`)
  - [ ] 7. Who owns what (`whoami`, `ls -l`, `chmod`, `chown`, `sudo`)
  - [ ] 8. Editing files (Text Editor round-trip, `nano` bridge)
  - [ ] 9. Putting it together (multi-step scenario)

## Milestone 8 — Settings App

- [ ] `Settings.svelte`
- [ ] Reset filesystem (confirmation dialog → wipe IndexedDB + re-seed)
- [ ] Toggle tips/hints
- [ ] Theme/wallpaper picker (at least one light + one dark option)
- [ ] Export filesystem as JSON
- [ ] Import filesystem from JSON

## Milestone 9 — PWA / Offline

- [ ] `manifest.webmanifest`: name, icons (multiple sizes), `display: standalone`, theme color
- [ ] Service worker: cache-first for entire app shell on install
- [ ] Zero runtime network calls — bundle all fonts and icons (no CDN, no Google Fonts)
- [ ] Verify: load once online → hard-disable network → full functionality including hard reload

## Milestone 10 — Polish + Accessibility

- [ ] Visible keyboard focus states throughout
- [ ] ARIA labels on all icon-only buttons (window controls, toolbar actions)
- [ ] Sufficient color contrast on all themes
- [ ] Respect `prefers-reduced-motion` for window animations
- [ ] Responsive fallback for small screens (stacked layout; drag/resize not required on mobile)
- [ ] Design tokens: custom color palette, type scale, spacing — not Tailwind defaults
- [ ] Bundle a real monospace font (terminal/editor) and a distinct sans (chrome/UI)
- [ ] Simplified `man-pages/*.txt` content for all implemented commands
- [ ] Full accessibility pass
- [ ] Design self-critique pass
