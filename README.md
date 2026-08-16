# Linux Simulator

[![Netlify Status](https://api.netlify.com/api/v1/badges/baccc9d5-d5c1-4622-9a2f-337a80eadd11/deploy-status)](https://app.netlify.com/projects/linux-sim/deploys)

A browser-based, offline-first simulation of a Linux desktop environment for beginners. Not a plain terminal emulator — a full desktop: window manager, file manager, text editor, terminal, and a guided lesson system, all sharing one virtual filesystem. Everything persists locally; closing and reopening the tab resumes exactly where you left off.

Built with SvelteKit (Svelte 5 runes mode) + TypeScript + Tailwind CSS v4. Ships as a fully static site with a service worker for offline use.

## Getting started

```sh
bun install
bun run dev
```

## Commands

| Command | Description |
|---|---|
| `bun run dev` | Start dev server |
| `bun run build` | Production build (static) |
| `bun run preview` | Preview production build on :4173 |
| `bun run check` | Type-check with svelte-check |
| `bun run test:unit` | Vitest unit + component tests |
| `bun run test:e2e` | Playwright e2e tests (builds first) |
| `bun run test` | Both test suites |

## Architecture

Two-layer design:

- **OS shell** (vanilla TypeScript) — window manager, desktop surface, taskbar. Imperative DOM work that doesn't benefit from a framework.
- **App content** (Svelte 5) — Terminal, File Manager, Text Editor, Lessons, Settings. Each app is mounted into a window manager container via `mount(container, ctx)` / `unmount()`.

All apps share a `SimContext` object: VFS instance, current user, pub/sub event bus, persistence layer.

Persistence: IndexedDB for the virtual filesystem (debounced writes), localStorage for small state (lesson progress, window layout, settings).

See `docs/PRD.md` for the full specification.
