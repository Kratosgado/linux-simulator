# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
bun run dev          # start dev server
bun run build        # production build (static site)
bun run preview      # preview the production build on :4173

bun run check        # svelte-check + tsc
bun run check:watch  # same, in watch mode

bun run test:unit    # vitest (unit + component tests)
bun run test:e2e     # playwright e2e (builds first, runs against :4173)
bun run test         # both of the above
```

Run a single unit test file:
```sh
bun run test:unit src/path/to/file.test.ts
```

## Architecture

The project is a **browser-only, offline-first Linux desktop simulator** (no backend, no network calls at runtime). It is currently in initial scaffolding; the full spec lives in `docs/PRD.md`.

### Two-layer architecture

| Layer | Tech | Responsibility |
|---|---|---|
| OS shell | Vanilla TypeScript | Window manager, desktop surface, taskbar — imperative DOM |
| App content | Svelte 5 (runes mode) | Terminal, File Manager, Text Editor, Lessons, Settings |

Svelte compiles away at build time, so the two layers share no runtime overhead. Each app is mounted into a window manager container via a standard `mount(container, ctx)` / `unmount()` call — the window manager never imports Svelte directly.

### Planned `src/` layout (not yet built)

```
src/
  os/
    window-manager.ts        # window lifecycle, drag/resize/focus/z-index
    desktop.ts               # background, icons, right-click menu
    taskbar.ts               # dock, clock, lessons progress indicator
    vfs/
      filesystem.ts          # VFS tree + CRUD
      permissions.ts         # simplified owner/group/mode enforcement
      path-utils.ts
      indexeddb-store.ts     # IndexedDB persistence adapter
    persistence.ts           # save/load orchestration, schema versioning
  apps/
    terminal/
      Terminal.svelte
      shell.ts               # command parser + dispatcher (pure TS, no UI)
      commands/              # one file per command or group
    file-manager/FileManager.svelte
    text-editor/TextEditor.svelte
    lessons/
      Lessons.svelte
      lesson-data/           # lesson JSON/TS definitions
      validators.ts          # checks whether a lesson step is complete
    settings/Settings.svelte
  content/
    lessons/*.json
    man-pages/*.txt
  main.ts
  service-worker.ts
  manifest.webmanifest
```

### Key shared interfaces

**`SimContext`** — passed to every app on mount:
- VFS instance, current user (`student` / `root`), pub/sub event bus, persistence layer.

**`AppDefinition`** — how apps register with the window manager:
```ts
{ id, displayName, icon, defaultSize, mount(container, ctx), unmount() }
```

**VFS node types** — `FileNode` and `DirNode`, both with `owner/group/mode/createdAt/modifiedAt`. v1 files are text-only.

**`LessonStep.check`** — union type: `command-run` (regex against terminal history), `vfs-state` (predicate on filesystem snapshot), `cwd-equals`, or `manual-confirm`.

### Persistence

- **IndexedDB** (via `idb`) for the VFS tree — debounced 300 ms after any mutation.
- **localStorage** for small state: lesson progress (`completedSteps: string[]`), window layout, settings, theme.
- Schema includes a `version` field for forward migration.

### Testing setup

- **Unit/component tests**: Vitest with two projects — `client` (runs in Chromium via `@vitest/browser-playwright`, matches `*.svelte.test.ts`) and `server` (Node environment, matches `*.test.ts` excluding svelte tests).
- **E2E tests**: Playwright, matches `**/*.e2e.ts`, runs against the built preview server on port 4173.
- `vite.config.ts` configures both test runners; all Svelte files use runes mode (enforced via `compilerOptions.runes`).

### PWA / offline

Service worker must cache the entire app shell on install (cache-first). No CDN dependencies — all fonts and icons must be bundled. The app must work fully offline after first load, including hard-reload in devtools offline mode.
