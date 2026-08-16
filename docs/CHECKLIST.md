# Build Checklist

Milestones 1–10 are complete. Milestones 11–20 are now also complete.

---

## Milestone 11 — Bug Fixes

- [x] Terminal input flows naturally after output — prompt/input line sits directly below last output line, not pinned to the bottom of the window
- [x] File Manager right-click on a file/folder suppresses the browser's native context menu and shows the app's own context menu instead
- [x] File Manager "New File" and "New Folder" use an in-app modal/inline input, not `window.prompt()`
- [x] Rename in File Manager uses an in-app inline input, not `window.prompt()`

---

## Milestone 12 — Top Bar Interactivity

- [x] Clicking the left side of the top bar (activities / user area) opens a session popup: Lock Screen, Log Out, Power Off, Restart, Suspend
- [x] Clicking the right-side system tray opens a GNOME-style quick settings panel:
  - Battery percentage
  - Volume slider
  - Brightness slider (simulated)
  - Wi-Fi toggle with connected network name
  - Bluetooth toggle
  - Night Light toggle
  - Dark Style toggle (wired to existing theme setting)
  - Power Mode selector (Balanced / Performance / Power Saver)
  - Aeroplane Mode toggle
- [x] Clock in the top bar opens a calendar popup when clicked
- [x] Lesson progress indicator (e.g. "5/35") in tray is clickable and opens the Lessons app

---

## Milestone 13 — Desktop Keyboard & Shell Integration

- [x] Super key (Windows key) single press toggles an Activities overview: open windows thumbnails + search bar
- [x] Super key double press (or Super+A) opens an All Apps grid showing every registered app
- [x] Browser fullscreen (F11) hides browser chrome and gives a full Linux desktop feel — intercept `keydown` events so shortcuts work without triggering browser actions
- [x] Alt+Tab cycles through open windows with a visual switcher overlay
- [x] Alt+F4 closes the focused window
- [x] Super+D minimises all windows / shows desktop

---

## Milestone 14 — File Manager Improvements

- [x] Drag-and-drop to move files between folders
- [x] Sidebar with bookmarks (Home, Desktop, Documents, Downloads, Pictures) and a "Add bookmark" action
- [x] File search bar — filters current directory listing in real time
- [x] Trash / soft-delete: Delete moves items to `~/.local/share/Trash/`; a "Empty Trash" action permanently removes them
- [x] Multi-select with Shift+click and Ctrl+click; bulk delete/move/copy
- [x] Show hidden files toggle (Ctrl+H), hidden = names starting with `.`
- [x] Sort by name / size / modified date

---

## Milestone 15 — Terminal Improvements

- [x] Multiple terminal tabs within one Terminal window (+ button opens a new shell session)
- [x] Terminal right-click context menu: Copy, Paste, Clear, Select All
- [x] `vim` / `vi` command opens the Text Editor app (same as `nano`)
- [x] `less` / `more` with real paging (space = next page, q = quit) instead of aliasing to `cat`
- [x] `env`, `export VAR=value`, `printenv` — simulated environment variables per session
- [x] `which <command>` — resolves to a fake `/usr/bin/<command>` path
- [x] `xdg-open <file>` — opens file in the appropriate app (text → Text Editor, folder → File Manager)
- [x] `ping <host>` — simulated output (always succeeds, fabricated latency)
- [x] `curl` / `wget` — simulated; returns canned responses for a small set of fake URLs, teaches usage without real networking
- [x] `git` — simulated subset: `init`, `status`, `add`, `commit`, `log`, `diff` operating on a fake repo state in the VFS
- [x] `apt` / `apt-get` — simulated: `install`, `remove`, `update`, `list --installed`; packages are cosmetic (no real install)
- [x] `htop` — interactive process viewer replacing static `top`; q to quit, simulated CPU/mem per open app
- [x] Shell scripting execution: `.sh` files with `#!/bin/bash` can be run via `bash script.sh` or `./script.sh` (chmod +x); supports variables, `echo`, loops, conditionals, and all implemented commands
- [x] `ssh student@localhost` — opens a second simulated shell session in a new tab (same VFS, teaches SSH mental model)

---

## Milestone 16 — Text Editor Improvements

- [x] Find / Replace panel (Ctrl+F to open, Ctrl+H for replace)
- [x] Go to line (Ctrl+G)
- [x] Syntax highlighting for `.sh`, `.json`, `.conf`, `.md` files
- [x] Multiple open files as tabs within one Text Editor window
- [x] Confirm-on-close dialog when a file has unsaved changes (currently may be missing for some close paths)

---

## Milestone 17 — Notifications & System Sounds

- [x] Desktop notification system: apps can push a brief toast (lesson step complete, file saved, etc.)
- [x] Notification centre accessible from a bell icon in the top-bar tray — lists recent notifications
- [x] Optional system sounds (off by default, togglable in Settings): window open/close, notification chime, terminal bell (`\a`)

---

## Milestone 18 — Lock Screen & Session

- [x] Lock screen overlay: shown on "Lock Screen" from session popup or after simulated idle timeout; unlocked by typing the fake password (`student`)
- [x] First-run welcome tour: a short guided overlay pointing out the terminal, file manager, dock, and lessons for brand-new users; skippable and re-triggerable from Settings

---

## Milestone 19 — Extended Lessons

- [x] Lesson 10: Shell scripting basics — variables, `echo`, `if`, `for`, running a `.sh` file
- [x] Lesson 11: Package management — `apt update`, `apt install`, `apt remove`, reading `apt list --installed`
- [x] Lesson 12: Networking concepts — `ping`, `curl`, reading simulated network output
- [x] Lesson 13: Git basics — `git init`, `git add`, `git commit`, `git log`, `git diff`
- [x] Lesson 14: Environment & processes — `env`, `export`, `htop`, `kill`

---

## Milestone 20 — PWA & Performance

- [x] Service worker versioned cache busting — old cache cleared on app update so stale assets don't persist
- [x] Virtualise long directory listings in File Manager (only render visible rows) if performance degrades with hundreds of files
- [x] Lazy-load app bundles — Terminal, File Manager, Text Editor, Lessons each load on first open, not at startup
