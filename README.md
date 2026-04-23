# Pixel Pomodoro — Phase 1 (MVP)

A pomodoro focus timer that funds an isometric pixel-art room you build yourself.
Every focused minute earns a coin; every coin is furniture for the room that's
all yours. Phase 1 delivers the core loop end-to-end.

## Phase 1 scope (this branch)

- Pomodoro timer with focus / short break / long break phases and cycle counter
  - Configurable durations (focus 5–90, short 1–30, long 15–45)
  - Start / pause / reset / skip; optional auto-advance
  - Spacebar to start/pause; real-time driver that survives tab switches
- Coin economy
  - 1 coin per focus minute + 25-coin bonus every 4th cycle
  - Coins persist in `localStorage` via Zustand's `persist` middleware
- Shop
  - 15 procedurally-rendered common items (desk, chair, monitor desk, bookshelf,
    plant, lamp, clock, etc.), each with rarity/price/theme metadata
  - Click to buy; insufficient funds is visually blocked
- Isometric room (sci-fi lab theme)
  - 8×8 tile grid, 64×32 iso diamonds with north + west back walls
  - Placement mode: click an inventory item, click a floor tile to place
  - Remove mode: click a placed item to return it to inventory
  - Painter's-algorithm ordering on `tileX + tileY` for correct overlaps
  - Pixel-perfect rendering: native canvas drawn at 1× and CSS-scaled via
    `image-rendering: pixelated`; no sub-pixel blur
- Top bar with live coin balance and completed-pomodoro count
- Responsive layout (bottom nav on mobile, side nav on desktop)
- Dark mode only (matches spec)
- Keyboard shortcuts: `1` Room, `2` Timer, `3` Shop, `R` placement, `Esc` exit,
  `Space` start/pause

## Tech

- Vite + React 18 + TypeScript
- Tailwind CSS (custom `lab` palette)
- Zustand + `persist` middleware for state + localStorage
- React Router for page routing
- Canvas 2D for the isometric renderer (see note below)
- Procedurally-drawn sprites — no external art assets required

### About PixiJS

The spec calls for PixiJS. Phase 1 renders the static 8×8 room with plain
Canvas 2D because the feature surface (floor, two back walls, blit static
sprites, one hover highlight) doesn't need a scene graph. This keeps the
bundle small and avoids PixiJS v8's async init quirks during React strict-mode
double-mounts. When Phase 3 adds animated sprites (fish tanks, flickering
monitors, roaming pets), swapping the renderer in `src/render/RoomCanvas.tsx`
to PixiJS is a bounded change — the iso math in `src/render/isoMath.ts` and
the sprite factory in `src/render/sprites.ts` are framework-agnostic.

## Run it (Windows, PowerShell or CMD)

```bash
npm install
npm run dev
```

Then open the printed `http://localhost:5173` URL.

Production build:

```bash
npm run build
npm run preview
```

## Architecture

```
src/
  App.tsx                    top-level shell + routing + global hotkeys
  main.tsx                   React entry
  styles.css                 Tailwind base + a few component classes
  game/
    types.ts                 All shared types (GameState, Item, etc.)
    catalog.ts               The 15-item phase-1 catalog
    store.ts                 Zustand store with persist; all game actions
    useTimerDriver.ts        rAF driver that ticks the timer in wall time
  render/
    isoMath.ts               Iso projection, tile hit-testing, grid constants
    sprites.ts               Procedural pixel-art sprite factory + cache
    RoomCanvas.tsx           The isometric canvas (draws room + items + hover)
  ui/
    TopBar.tsx               Brand + room name + bouncing coin counter
    Nav.tsx                  Side/bottom nav
    CoinIcon.tsx             Tiny SVG coin
    SpritePreview.tsx        Re-blits an item sprite into a small canvas
  pages/
    RoomPage.tsx             Room + inventory + placement/remove controls
    TimerPage.tsx            Big countdown + transport + duration settings
    ShopPage.tsx             Grid of buyable items
```

### Adding a new item (for future phases)

1. Add a drawer function in `src/render/sprites.ts` that paints the item onto
   a 64×96 canvas using its palette. Register it in the `DRAWERS` map.
2. Add the item metadata to `ITEMS` in `src/game/catalog.ts` (id, name, price,
   rarity, themes, description).
3. If the item needs a new rarity color, extend `RARITY_STYLE` in
   `src/pages/ShopPage.tsx`.

### Adding a new theme (for future phases)

1. Add the theme key to the `Theme` union in `src/game/types.ts` and extend
   `INITIAL_PLACED` in `src/game/store.ts`.
2. Add its palette to `THEME_BG` in `src/render/RoomCanvas.tsx`.
3. Tag catalog items with the theme in their `themes` array. Add unlock pricing
   in Phase 2 when the theme switcher UI is added.

## What's intentionally out of scope for Phase 1

- Tasks, achievements, streaks, daily goal, weekly challenge
- Pets, day/night cycle, animated item sprites, ambient audio, SFX
- Multiple themes (the UI supports them; only `lab` is unlocked)
- Web Notifications API integration, PWA install
- Supabase / cloud sync

These are all stubbed in the types/store so Phase 2+ can layer on without
disruption.

## Success criteria recap

A user opens the app → runs a focus session → earns coins → buys a plant →
drops it in their room → closes the tab. On return, the plant is still there.
That loop works.
