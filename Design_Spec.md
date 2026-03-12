# Moodboard — Claude Code Refinement Guide
### Post-Lovable Phase 1 Handoff

This document guides Claude Code in reviewing, refining, and extending the Moodboard app after the initial Lovable generation. Read this fully before touching any code.

---

## Context

Moodboard is a freeform visual inspiration tool for designers. It was bootstrapped in Lovable (React + Vite). The first pass established the core layout and features. Your job is to audit the output, fix what's broken, and sharpen what's rough.

**Stack:** React, Vite, CSS (or Tailwind if Lovable used it), SVG for string connections
**API:** Tavily (`VITE_TAVILY_API_KEY` in `.env`)

---

## Step 1 — Audit the Lovable Output

Before changing anything, review the codebase and answer these questions:

- [ ] Does the canvas pan and zoom correctly with spacebar + drag and scroll wheel?
- [ ] Do image cards land with random scatter and rotation (-6deg to +6deg)?
- [ ] Do cards drag freely and come to front (z-index) on drag?
- [ ] Do cards overlap correctly without snapping or grid-locking?
- [ ] Does the Tavily API call work and return images?
- [ ] Do skeleton loaders appear while fetching?
- [ ] Do post-it notes land on the canvas with color picker working?
- [ ] Do string connections render on an SVG layer and follow cards when moved?
- [ ] Do board tabs switch correctly and preserve canvas state per board?
- [ ] Does the left panel collapse and expand?

Document any broken or missing items before proceeding.

---

## Step 2 — Fix Critical Bugs First

Address issues in this priority order:

### 2a. Canvas pan & zoom
- Pan must work with `spacebar + drag` and NOT conflict with card dragging
- Zoom must work with `scroll wheel` and `pinch` on trackpad
- Canvas transform should use `transform: translate() scale()` on a wrapper div
- Zoom should anchor to the mouse cursor position, not the canvas center

### 2b. Card drag & z-index
- On `pointerdown` of any card, set its z-index to `Math.max(...allZIndexes) + 1`
- Cards must never snap to a grid
- Dragging must feel immediate with zero lag — use `pointer-events` correctly

### 2c. Tavily API
- Confirm the fetch call includes `include_images: true`
- Images returned are in `response.images[]` — map these to thumbnail cards in the tray
- If images array is empty, fall back to showing result URLs with favicons
- Always show the source domain below each thumbnail

### 2d. String connections
- Strings must be rendered in an `<svg>` that sits as a full-canvas overlay with `pointer-events: none`
- Each string is a `<line>` element connecting center points of two cards
- On card drag, recalculate and update the line endpoints in real time
- Clicking a string (within ~8px) deletes it — use a wider invisible stroke for hit detection

---

## Step 3 — Sharpen the UI

Once bugs are fixed, refine the visual quality:

### Typography
- Display font (headings, app name, tab labels): something with character — Playfair Display, DM Serif Display, Instrument Serif, or similar. Load from Google Fonts.
- Mono font (search bar, metadata, source URLs): JetBrains Mono, IBM Plex Mono, or similar
- Post-it note font: Caveat, Patrick Hand, or another handwriting-style Google Font
- Remove any use of Inter, Roboto, Arial, or system-ui as primary fonts

### Color & Texture
- Background: `#1a1612` or similar very dark warm brown/black
- Add a subtle CSS noise texture to the background using an SVG filter or a base64 PNG overlay at ~4% opacity
- Card borders: `1px solid rgba(255,255,255,0.85)` — like a printed photo edge
- Card shadow: `0 4px 24px rgba(0,0,0,0.5), 0 1px 4px rgba(0,0,0,0.3)`
- Tab bar: slightly lighter than background, bottom border only, no full border box
- Active tab: warm amber or off-white accent `#f5e6c8`

### Controls & Chrome
- All buttons should have a subtle pressed state (`transform: scale(0.97)` on active)
- Icon buttons use a 32px hit area minimum
- Collapse button for left panel should be a minimal arrow chevron, not a hamburger
- Search bar: no box border, just an animated bottom underline on focus using `::after` pseudo-element

### Post-it Notes
- 6 color options: `#FFF176` (yellow), `#F48FB1` (pink), `#A5D6A7` (mint), `#CE93D8` (lavender), `#FFCC80` (peach), `#FAFAFA` (white)
- Color swatches are circles, 18px diameter, in a row at the top of the note
- Notes have a very slight inner shadow on the top edge to suggest paper curl: `inset 0 2px 4px rgba(0,0,0,0.08)`
- Double-click anywhere on note body to enter text edit mode
- `Escape` or clicking outside exits edit mode

---

## Step 4 — Motion & Micro-interactions

Add these specific animations if Lovable didn't:

### Card arrival animation
```css
@keyframes cardLand {
  0% { opacity: 0; transform: rotate(var(--card-rotation)) scale(0.85) translateY(-12px); }
  100% { opacity: 1; transform: rotate(var(--card-rotation)) scale(1) translateY(0); }
}
```
Apply on mount with `animation: cardLand 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards`

### Card hover lift
```css
.card:hover {
  transform: rotate(var(--card-rotation)) translateY(-3px);
  box-shadow: 0 8px 32px rgba(0,0,0,0.6);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
```

### Thumbnail hover in tray
- Scale to `1.05` with a 100ms ease transition
- Show a subtle amber outline on hover

### Tab switch
- Canvas content fades out and in (opacity 0 → 1, 150ms) on tab change

### Search skeleton
- Animate with a shimmer effect: a `linear-gradient` moving left to right on a dark card

---

## Step 5 — Code Quality Pass

Clean up the Lovable output:

- [ ] Extract canvas logic into a custom hook `useCanvas.js`
- [ ] Extract Tavily API call into a service file `src/services/tavily.js`
- [ ] Extract card state management into `useBoard.js`
- [ ] Ensure all hardcoded colors are CSS variables in `:root`
- [ ] Remove any unused imports or components Lovable may have scaffolded
- [ ] Add a `.env.example` file with `VITE_TAVILY_API_KEY=your_key_here`
- [ ] Confirm no API keys are hardcoded anywhere in the source

---

## Step 6 — Accessibility Baseline

- All interactive elements are keyboard focusable
- Cards can be selected with `Enter` and moved with arrow keys (10px increments)
- Post-it color swatches have `aria-label` describing the color
- Search input has a proper `label` element (visually hidden is fine)
- Canvas has `role="application"` and `aria-label="Moodboard canvas"`

---

## File Structure to Aim For

```
src/
  components/
    Canvas.jsx          # Main canvas container, pan/zoom logic
    Card.jsx            # Image card component
    PostIt.jsx          # Post-it note component
    StringLayer.jsx     # SVG string connections overlay
    SearchTray.jsx      # Left panel with Tavily search
    BoardTabs.jsx       # Tab bar at top
    Toolbar.jsx         # Top bar with actions
  hooks/
    useCanvas.js        # Pan, zoom, canvas transform state
    useBoard.js         # Cards, post-its, strings per board
    useDrag.js          # Shared drag logic
  services/
    tavily.js           # Tavily API fetch wrapper
  styles/
    variables.css       # All CSS custom properties
    global.css          # Reset, base styles, fonts
  App.jsx
  main.jsx
```

---

## What NOT to Change in Phase 1

Do not build these yet — they are Phase 2:

- Lasso or scissors cutout tools
- Drawing/sketching on post-it notes
- Photobashing (blend modes, opacity)
- Live shareable board links
- Backend or database of any kind

---

## When You're Done

Run through the Phase 1 audit checklist in Step 1 again. Every item should be checked. Then confirm:

- The app runs with `vite dev` without console errors
- The Tavily search returns and displays images
- Cards drag, scatter, overlap, and connect with strings
- Post-its are colorable and editable
- Board tabs switch and preserve state
- The UI feels tactile, warm, and designer-quality

Report back a summary of what was fixed, what was improved, and any decisions made that deviated from this guide.
