# Plano

[![CI](https://github.com/chjuca/plano/actions/workflows/ci.yml/badge.svg)](https://github.com/chjuca/plano/actions/workflows/ci.yml)

**Live demo: https://chjuca.github.io/plano/**

A browser floor-plan editor for sketching rooms to scale. Everything is stored in **meters**, never pixels, and drawn on a grid (minor lines every 0.5 m, major every 1 m). Built as a portfolio piece for architecture-minded users.

Stack: Vite, React 19, TypeScript (strict), Konva / react-konva, Zustand, Vitest.

## Roadmap

1. **Canvas, grid, zoom, rectangle, selection** — done
2. **Polygon, circle, wall, text, adding/removing vertices, first-run tutorial** — done
3. **Undo/redo, autosave to browser storage, "Clear plan" button** — done
4. **Export/import, end-to-end tests, CI, deploy to GitHub Pages** — done

## Controls

| Action | How |
| --- | --- |
| Select / Rectangle / Polygon / Circle / Wall / Text / Hand | `V` / `R` / `P` / `C` / `W` / `T` / `H` or the left toolbar |
| Zoom | Mouse wheel (anchored at the pointer), or the top-right buttons |
| Pan | `Space` + drag, middle-mouse drag, or the Hand tool |
| Draw a rectangle | Rectangle tool, press–drag–release (snaps to 0.5 m) |
| Draw a polygon | Polygon tool: click each point (snaps to 0.5 m); close by clicking the first point, pressing `Enter` or double-clicking. `Backspace` removes the last point, `Esc` cancels |
| Draw a circle | Circle tool: press at the centre, drag out for the radius, release |
| Draw a wall | Wall tool: click points (snapped), finish with `Enter` or a double-click on the same spot; drawn with its real thickness (0.2 m) |
| Add a label | Text tool: click where it goes, type, `Enter` to commit, `Esc` to cancel; double-click a label to edit it |
| Add / remove a point | Select a polygon or wall, click a "+" handle to insert a point, click a point and press `Delete` to remove it |
| Undo / redo | `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y`, or the top-left buttons (while drawing a polygon or wall, `Ctrl+Z` removes the last point) |
| Clear plan | Top-left trash button, after a confirmation; it is one undo step |
| Export / import | Top-left "Export" menu: PNG image, SVG image, JSON file, or import a JSON file (max 2 MB; Undo restores the previous plan) |
| Help | `?` key or the "?" button (also shown on the first visit) |
| Move / resize | Select, then drag the shape or its handles (snaps to 0.5 m, min 0.5 m) |
| Delete | `Delete` / `Backspace` |
| Cancel / deselect | `Escape` |

## Storage

Everything stays in your browser: there is no backend and no database.

| localStorage key | Content |
| --- | --- |
| `plano:document:v1` | The plan as JSON (`{ version: 1, shapes: [...] }`), autosaved ~300 ms after each change and when the page is hidden. Validated on load: invalid shapes are dropped, corrupt data starts an empty plan. |
| `plano:onboarding:v1` | `"done"` once the tutorial was finished or skipped. |

The viewport and the undo history are not saved. The status bar shows "Saved", "Saving…" or "Not saved" (storage unavailable or full).

## Structure

- `src/model` — document types (meters).
- `src/geometry` — pure geometry helpers (snap, rect from points, area).
- `src/viewport` — pure viewport math (screen↔world, zoom, visible bounds, grid lines).
- `src/history` — pure undo/redo stacks (100 steps).
- `src/storage` — injectable key/value storage: plan validation, autosave, tutorial flag.
- `src/store` — Zustand store: document, selection, tool, viewport.
- `src/components` — thin React/Konva components.
- `src/input` — pure keyboard-event decisions (typing / pan key).
- `src/theme.ts` — canvas (Konva) colors; `src/strings.ts` — every user-visible string.

## Export and import

- **PNG** and **SVG**: the same print-friendly picture (white background, dark strokes, light fills, real wall thickness, labels at their size), 100 px per meter (PNG capped at 4096 px on the longest side). Both are rendered from the plan, so zoom and pan do not matter.
- **JSON**: `{ "version": 1, "shapes": [...] }`, the same format Plano autosaves. Importing validates every shape; invalid ones are skipped and reported.
- Files are named `plano-YYYY-MM-DD.<ext>`. Everything happens in your browser: the plan never leaves it.

## Run

```sh
pnpm install
pnpm dev
```

## Validate

```sh
pnpm typecheck   # tsc --noEmit
pnpm lint        # eslint .
pnpm test        # unit tests (vitest, pure modules and the store)
pnpm build       # production build (BASE_PATH=/plano/ for GitHub Pages)
pnpm preview     # serve the build
pnpm exec playwright install chromium   # once
pnpm e2e         # end-to-end tests (Playwright, Chromium)
```

The end-to-end tests drive the UI only and read results through the UI and `localStorage`. Environment variables:

- `BASE_PATH` — the path the app is served under (default `/`). The tests open `http://localhost:4173` + `BASE_PATH`; the build and the preview server read the same variable, so set it for both.
- `E2E_BASE_URL` — overrides the full URL the tests open.
- `PW_CHANNEL=chrome` — use an installed Chrome instead of the downloaded Chromium.

Locally `pnpm e2e` starts `pnpm dev` on port 4173 (or reuses a running server); with `CI=1` it serves the production build with `pnpm preview`. To reproduce CI:

```sh
export BASE_PATH=/plano/
pnpm build
CI=1 pnpm e2e
```

## CI and deploy

`.github/workflows/ci.yml` runs lint, typecheck, unit tests, the build and the e2e tests on every push and pull request. Pushes to `main` that pass are deployed to GitHub Pages at https://chjuca.github.io/plano/. No secrets are used.
