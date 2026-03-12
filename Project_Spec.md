# Moodboard — Technical Execution Roadmap

## Overview

This document translates the Design Specs into an ordered, dependency-aware execution plan. Each milestone is scoped to be shippable and testable in isolation. The current Lovable-generated codebase is functional but needs targeted fixes, refactors, and polish to match the design vision.

---

## Current State Assessment

### What Lovable shipped (working)
- Canvas with pan (space+drag) and zoom (Ctrl/Cmd+wheel)
- Card rendering, dragging, and z-index promotion
- Tavily API integration via direct fetch in `SearchTray.tsx`
- String connections (SVG `<line>` overlay, click-to-delete)
- Post-it notes with 6-color picker, double-click edit, Caveat font
- Board tabs with per-board viewport persistence
- Collapsible search tray with skeleton loading
- Fonts loaded: Syne (display), Space Mono (mono), Caveat (handwriting)
- CSS variables for colors, post-it palette, and theming
- Animations: `card-drop`, `fade-in`, `scale-in`, `shimmer`

### What needs work
| Area | Gap |
|------|-----|
| Canvas zoom | Anchors to top-left, not cursor position |
| Canvas pan | Wheel pans by default — spec wants wheel for zoom only |
| Pinch zoom | Not implemented |
| Tavily service | Inline in component, no service file, `@tavily/core` unused |
| Code structure | Canvas/board logic not extracted to hooks |
| Card animations | `cardLand` keyframe not matching spec exactly |
| Accessibility | Not audited — keyboard nav, ARIA labels likely missing |
| Unused code | `App.css` imported nowhere, `NavLink` unused, many shadcn components unused |

---

## Tech Stack Reference

| Layer | Tool | Notes |
|-------|------|-------|
| Framework | React 18 + TypeScript | Lovable default |
| Build | Vite 5 | SWC plugin |
| Styling | Tailwind 3 + CSS variables | `index.css` for global styles |
| State | React Context (`MoodboardContext`) | Per-board cards, viewport, connections |
| Server state | TanStack Query (installed, unused) | Available for Tavily caching |
| UI primitives | shadcn/ui (Radix) | Buttons, inputs, tooltips, etc. |
| API | Tavily REST (`api.tavily.com`) | `VITE_TAVILY_API_KEY` |
| Testing | Vitest + Testing Library + Playwright | Scaffold exists, minimal tests |

---

## Milestone 1 — Canvas & Interaction Fixes

**Goal:** Make the canvas feel correct. This is the foundation everything else sits on.

**Priority:** Critical — blocks all other work.

### 1.1 Fix scroll-wheel behavior
- **Current:** Wheel without modifier pans the canvas.
- **Target:** Wheel zooms. Space+drag pans. No modifier conflict with card drag.
- **File:** `src/components/Canvas.tsx` (wheel event handler)
- **Approach:** Remove pan-on-wheel. Map `wheel` event deltaY to zoom scale. Keep space+drag pan as-is.

### 1.2 Anchor zoom to cursor position
- **Current:** `transform-origin: 0 0` — zoom anchors to top-left corner.
- **Target:** Zoom toward/away from the mouse cursor position.
- **Approach:** On wheel, compute the world-space point under the cursor before scaling, apply the new scale, then adjust the translate offset so that world-space point stays under the cursor.
- **Math:**
  ```
  newScale = oldScale * (1 + delta)
  newOffsetX = cursorX - (cursorX - oldOffsetX) * (newScale / oldScale)
  newOffsetY = cursorY - (cursorY - oldOffsetY) * (newScale / oldScale)
  ```

### 1.3 Add trackpad pinch-to-zoom
- **Approach:** Pinch events on trackpad fire as `wheel` events with `event.ctrlKey === true`. The zoom handler from 1.1 should already catch these if we don't gate on Ctrl. Verify on macOS trackpad.

### 1.4 Verify card drag isolation
- **Current:** Drag works via `onPointerDown/Move/Up`. Confirm `stopPropagation` prevents canvas pan during card drag.
- **Test:** Drag a card while spacebar is held — card should move, not canvas.

### Deliverable
Canvas zooms on scroll (anchored to cursor), pans on space+drag, pinches on trackpad. Cards drag without conflict.

### Acceptance Criteria
- [ ] Scroll wheel zooms in/out centered on cursor
- [ ] Pinch-to-zoom works on macOS trackpad
- [ ] Space + drag pans canvas
- [ ] Card drag does not trigger pan
- [ ] Cards never snap to grid

---

## Milestone 2 — Tavily API Hardening

**Goal:** Make search reliable and move API logic out of the component.

### 2.1 Extract Tavily service
- **Create:** `src/services/tavily.ts`
- **Responsibilities:** Single `searchImages(query: string)` function. Handles fetch, error handling, response parsing.
- **Returns:** `{ images: string[], results: { url: string, title: string, favicon: string }[] }`
- **Use `@tavily/core`:** The package is already installed but unused. Evaluate whether the SDK simplifies the call vs. raw fetch. If it does, use it. If not, keep raw fetch but in the service file.

### 2.2 Wire TanStack Query
- **TanStack Query** is installed but unused. Wrap the Tavily call in `useQuery` for:
  - Automatic caching (avoid re-fetching the same query)
  - Loading/error states (replace manual `useState`)
  - Stale-while-revalidate for better UX

### 2.3 Fallback for empty images
- **Current behavior:** Unknown — needs testing.
- **Target:** If `response.images` is empty, show result URLs with favicons and domain text.
- **File:** `src/components/SearchTray.tsx` (result rendering)

### 2.4 Source domain display
- Confirm each thumbnail shows the source domain below it (e.g., `dribbble.com`).
- Parse from URL: `new URL(url).hostname.replace('www.', '')`

### Deliverable
Search returns images reliably. Empty results gracefully degrade. API logic is testable in isolation.

### Acceptance Criteria
- [ ] `src/services/tavily.ts` exists with exported `searchImages` function
- [ ] SearchTray uses `useQuery` for fetching
- [ ] Empty image arrays fall back to URL + favicon display
- [ ] Source domains visible under each thumbnail
- [ ] No API keys in source — only via `VITE_TAVILY_API_KEY`

---

## Milestone 3 — String Connections Polish

**Goal:** Strings feel physical and are easy to manage.

### 3.1 Verify real-time line tracking
- **Current:** SVG `<line>` endpoints computed from card center points.
- **Test:** Drag a connected card rapidly — line must follow without lag or flicker.

### 3.2 Hit detection for deletion
- **Current:** Click on `<line>` with `pointer-events: auto` deletes it.
- **Target:** ~8px click tolerance. Add a transparent stroke-width overlay (16px, `stroke: transparent`) behind each visible line for hit detection.
- **File:** `src/components/StringConnections.tsx`

### 3.3 Connection mode UX
- Verify the connecting-mode banner in `Canvas.tsx` is clear and dismissible.
- First card click starts the connection, second card click completes it, Escape cancels.

### Deliverable
Strings track cards in real time, are easy to click-delete, and the connection flow is intuitive.

### Acceptance Criteria
- [ ] Lines follow card drag with no visible lag
- [ ] Clicking within ~8px of a line deletes it
- [ ] Connection mode has visible banner and Escape-to-cancel

---

## Milestone 4 — UI & Visual Refinement

**Goal:** Match the design spec's visual quality — warm, tactile, designer-grade.

### 4.1 Typography audit
- **Current fonts:** Syne (display), Space Mono (mono), Caveat (handwriting)
- **Spec fonts:** Playfair Display / DM Serif Display / Instrument Serif (display), JetBrains Mono / IBM Plex Mono (mono), Caveat / Patrick Hand (handwriting)
- **Decision needed:** Syne is a strong display font but doesn't match the spec's serif preference. Evaluate swapping to **Instrument Serif** or **DM Serif Display** for headings.
- **Action:** If the current fonts look good and feel right, document the deviation. If not, swap.
- **Files:** `src/index.css` (Google Fonts imports, `.font-display`, `.font-mono`, `.font-handwriting`)

### 4.2 Background & texture
- **Current:** CSS variable `--background: 30 10% 12%` (dark warm brown). Cork texture asset exists (`cork-texture.jpg`).
- **Spec:** `#1a1612` background + subtle noise at ~4% opacity.
- **Action:** Verify background color matches `#1a1612` (HSL `30 10% 8.6%` ≈ close). Add a CSS SVG noise filter or base64 PNG overlay if not already present. Cork texture may already serve this purpose — evaluate.

### 4.3 Card styling
- **Spec values:**
  - Border: `1px solid rgba(255,255,255,0.85)`
  - Shadow: `0 4px 24px rgba(0,0,0,0.5), 0 1px 4px rgba(0,0,0,0.3)`
- **File:** `src/index.css` (`.photo-card` class) and Tailwind classes in `CanvasCard.tsx`
- **Action:** Compare current styles to spec values, adjust.

### 4.4 Tab bar styling
- **Spec:** Slightly lighter than background, bottom border only, no full box border. Active tab: warm amber `#f5e6c8`.
- **File:** `src/components/TopBar.tsx`

### 4.5 Control refinements
- All buttons: pressed state `transform: scale(0.97)` on `:active`
- Icon buttons: minimum 32px hit area
- Collapse button: arrow chevron, not hamburger
- Search bar: no box border, animated bottom underline on focus via `::after`
- **Current:** `.tactile-button` and `.search-underline` classes exist — audit against spec.

### 4.6 Post-it refinements
- Color swatches: circles, 18px diameter, in a row
- Inner shadow on top edge: `inset 0 2px 4px rgba(0,0,0,0.08)`
- Double-click to edit (already implemented), Escape to exit

### Deliverable
The app looks and feels like a designer tool — warm tones, tactile feedback, refined typography.

### Acceptance Criteria
- [ ] Display font is a serif or justified design choice documented
- [ ] Background is `#1a1612` (or close) with subtle texture
- [ ] Card borders, shadows match spec values
- [ ] Tab bar has bottom-border-only, amber active state
- [ ] All buttons have `:active` scale effect
- [ ] Post-it swatches are 18px circles with inner top shadow

---

## Milestone 5 — Motion & Micro-interactions

**Goal:** Everything moves with intention. Arrival, hover, transitions.

### 5.1 Card arrival animation
- **Spec keyframe:**
  ```css
  @keyframes cardLand {
    0% { opacity: 0; transform: rotate(var(--card-rotation)) scale(0.85) translateY(-12px); }
    100% { opacity: 1; transform: rotate(var(--card-rotation)) scale(1) translateY(0); }
  }
  ```
- **Timing:** `0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards`
- **Current:** `card-drop` animation exists in Tailwind config — compare and align.

### 5.2 Card hover lift
- On hover: `translateY(-3px)`, shadow `0 8px 32px rgba(0,0,0,0.6)`, `transition: 0.15s ease`
- Must preserve `var(--card-rotation)` during hover transform.

### 5.3 Thumbnail hover in tray
- Scale `1.05`, 100ms ease, subtle amber outline on hover.
- **File:** `src/components/SearchTray.tsx` thumbnail rendering.

### 5.4 Tab switch transition
- Canvas content fades out/in (opacity 0 → 1, 150ms) on board change.
- **File:** `src/components/Canvas.tsx` or `src/pages/Index.tsx` — apply via class toggle or `key` change.

### 5.5 Shimmer skeleton
- Animated shimmer: `linear-gradient` moving left-to-right on dark card placeholder.
- **Current:** `shimmer` animation in Tailwind config. Verify it matches spec.

### Deliverable
Interactions feel alive. Cards land, lift, and transition smoothly.

### Acceptance Criteria
- [ ] New cards animate in with the `cardLand` keyframe
- [ ] Hovered cards lift 3px with enhanced shadow
- [ ] Tray thumbnails scale on hover with amber outline
- [ ] Tab switch triggers a fade transition
- [ ] Skeleton loaders shimmer during search

---

## Milestone 6 — Code Architecture Refactor

**Goal:** Clean structure matching the target file tree. Testable, maintainable.

### 6.1 Extract `useCanvas` hook
- **From:** `src/components/Canvas.tsx`
- **To:** `src/hooks/useCanvas.ts`
- **Exports:** `{ offset, scale, isPanning, handlers }` — all pan/zoom state and event handlers.

### 6.2 Extract `useBoard` hook
- **From:** `src/context/MoodboardContext.tsx` (partially)
- **To:** `src/hooks/useBoard.ts`
- **Exports:** Per-board card CRUD, string connection management, post-it operations.
- **Note:** Context can remain as the provider, but heavy logic moves to the hook.

### 6.3 Extract `useDrag` hook
- **From:** `src/components/CanvasCard.tsx`
- **To:** `src/hooks/useDrag.ts`
- **Exports:** Reusable drag logic with `onPointerDown/Move/Up`, position state, z-index promotion.

### 6.4 CSS variables consolidation
- **Create:** `src/styles/variables.css` — move all `:root` variables from `index.css`.
- **Create:** `src/styles/global.css` — reset, base styles, font-face imports.
- **Update:** `src/main.tsx` to import both.

### 6.5 Dead code cleanup
- Remove `src/App.css` (not imported)
- Remove `src/components/NavLink.tsx` (unused)
- Audit shadcn `ui/` folder — remove components not used by any moodboard file
- Remove `@tavily/core` from dependencies if using raw fetch in service, or remove raw fetch if using the SDK

### 6.6 Environment & config
- **Create:** `.env.example` with `VITE_TAVILY_API_KEY=your_key_here`
- **Verify:** No API keys hardcoded in source files
- Confirm `.env` is in `.gitignore`

### Target file structure after refactor
```
src/
  components/
    Canvas.tsx
    CanvasCard.tsx
    StringConnections.tsx
    SearchTray.tsx
    TopBar.tsx
    ui/              (only used primitives)
  hooks/
    useCanvas.ts
    useBoard.ts
    useDrag.ts
    use-mobile.tsx
    use-toast.ts
  context/
    MoodboardContext.tsx
  services/
    tavily.ts
  styles/
    variables.css
    global.css
  types/
    moodboard.ts
  lib/
    utils.ts
  pages/
    Index.tsx
  App.tsx
  main.tsx
```

### Deliverable
Codebase is modular. Logic is testable in isolation. No dead code.

### Acceptance Criteria
- [ ] `useCanvas`, `useBoard`, `useDrag` hooks exist and are used
- [ ] CSS variables in dedicated file
- [ ] No unused components or imports
- [ ] `.env.example` exists
- [ ] No hardcoded API keys

---

## Milestone 7 — Accessibility Baseline

**Goal:** Keyboard-navigable, screen-reader-friendly fundamentals.

### 7.1 Keyboard focus
- All interactive elements (cards, buttons, tabs, swatches) must be focusable via Tab.
- Visible focus ring using `:focus-visible` (not `:focus` to avoid click-triggered rings).

### 7.2 Card keyboard controls
- `Enter` to select a card.
- Arrow keys move selected card by 10px increments.
- `Delete` / `Backspace` removes selected card.
- **File:** `src/components/Canvas.tsx` or `CanvasCard.tsx` — add `onKeyDown` handler.

### 7.3 ARIA labels
- Post-it color swatches: `aria-label="Yellow"`, `aria-label="Pink"`, etc.
- Search input: associated `<label>` (visually hidden is fine).
- Canvas: `role="application"` and `aria-label="Moodboard canvas"`.
- Board tabs: Use proper `role="tablist"` / `role="tab"` / `role="tabpanel"` semantics.

### Deliverable
The app is usable without a mouse for core operations.

### Acceptance Criteria
- [ ] Tab key cycles through all interactive elements
- [ ] Selected card moves with arrow keys
- [ ] All swatches have descriptive `aria-label`
- [ ] Canvas has `role="application"` and `aria-label`
- [ ] Search input has associated label

---

## Milestone 8 — Testing & Validation

**Goal:** Confidence that everything works together.

### 8.1 Unit tests
- `useCanvas` hook: zoom math, pan offset, scale clamping
- `tavily.ts` service: mock fetch, parse response, handle errors
- `useBoard` hook: add/remove/move cards, connection CRUD

### 8.2 Component tests
- `CanvasCard`: renders image card, renders post-it, drag updates position
- `SearchTray`: shows skeleton on loading, renders results, handles empty state
- `StringConnections`: renders lines between connected cards

### 8.3 E2E smoke test (Playwright)
- Load app → search for "landscape photography" → verify thumbnails appear → drag one to canvas → verify card appears → connect two cards with string → switch tabs → switch back → verify state preserved

### Deliverable
Test suite covers critical paths. CI-ready.

### Acceptance Criteria
- [ ] `vitest run` passes all unit/component tests
- [ ] Playwright smoke test passes
- [ ] No console errors on `vite dev`

---

## Execution Order & Dependencies

```
M1 (Canvas fixes)
 ├─→ M2 (Tavily hardening)     — independent, can parallel with M1
 ├─→ M3 (String connections)   — depends on M1 (canvas transform math)
 │
 ├─→ M4 (Visual refinement)    — can start after M1
 └─→ M5 (Motion)               — depends on M4 (final styles needed)
       │
       └─→ M6 (Refactor)       — after M1-M5 (refactor stable code, not moving targets)
             │
             ├─→ M7 (A11y)     — after M6 (needs clean component structure)
             └─→ M8 (Testing)  — after M6 (tests target final architecture)
```

### Suggested parallel tracks

| Track A (Interaction) | Track B (Visual) |
|----------------------|-------------------|
| M1 — Canvas fixes | M4 — UI refinement |
| M2 — Tavily hardening | M5 — Motion |
| M3 — Strings polish | |
| M6 — Refactor (merge tracks) | |
| M7 — Accessibility | |
| M8 — Testing | |

---

## Out of Scope (Phase 2)

Per design specs, do **not** build:
- Lasso or scissors cutout tools
- Drawing/sketching on post-it notes
- Photobashing (blend modes, opacity)
- Live shareable board links
- Backend or database

---

## Definition of Done

The app runs `vite dev` with zero console errors. All milestone acceptance criteria are met. The final audit checklist from Design Specs Step 1 passes completely:

- [x] Canvas pans and zooms correctly
- [x] Cards scatter with rotation, drag freely, overlap correctly
- [x] Tavily returns and displays images
- [x] Skeleton loaders show during fetch
- [x] Post-its land with working color picker
- [x] Strings render and follow cards
- [x] Board tabs switch and preserve state
- [x] Left panel collapses and expands
- [x] UI feels tactile, warm, and designer-quality
