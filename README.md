# Plano

A browser floor-plan editor for sketching rooms to scale. Everything is stored in **meters**, never pixels, and drawn on a grid (minor lines every 0.5 m, major every 1 m). Built as a portfolio piece for architecture-minded users.

Stack: Vite, React 19, TypeScript (strict), Konva / react-konva, Zustand, Vitest.

## Roadmap

1. **Canvas, grid, zoom, rectangle, selection** — done
2. **Polygon, circle, wall, text, adding/removing vertices, first-run tutorial** — done
3. Measurements, undo/redo, autosave to browser storage + "Clear" button
4. Export/import, e2e tests, CI, deploy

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
| Help | `?` key or the "?" button (also shown on the first visit) |
| Move / resize | Select, then drag the shape or its handles (snaps to 0.5 m, min 0.5 m) |
| Delete | `Delete` / `Backspace` |
| Cancel / deselect | `Escape` |

## Structure

- `src/model` — document types (meters).
- `src/geometry` — pure geometry helpers (snap, rect from points, area).
- `src/viewport` — pure viewport math (screen↔world, zoom, visible bounds, grid lines).
- `src/storage` — injectable key/value storage (remembers the tutorial was seen).
- `src/store` — Zustand store: document, selection, tool, viewport.
- `src/components` — thin React/Konva components.
- `src/input` — pure keyboard-event decisions (typing / pan key).
- `src/theme.ts` — canvas (Konva) colors; `src/strings.ts` — every user-visible string.

## Run

```sh
pnpm install
pnpm dev
```

## Validate

```sh
pnpm typecheck   # tsc --noEmit
pnpm lint        # eslint .
pnpm test        # vitest run (pure modules, node environment)
```
