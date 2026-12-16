# Bloom for Linux — Design System & Product Architecture

This document records the locked design direction and implementation architecture for the Bloom for Linux website (`bloom-web/linux/`, deployed at `https://bloom-for-linux.vercel.app`).

## Core Philosophy

1. **Zero Generic Templates, Zero Gradients, Zero Chrome Clutter:** No SaaS navbars, no floating site Notch or Workspace Dock chrome, no theme switchers, no color gradients, no static `/press/*.png` screenshots on `/` (press assets stay strictly on `/press/`), and no embedded Live OS emulator.
2. **Chromatic Polarity (Pitch-Black Hero → Coastal Bloom Light-Blue Daylight Scenes):**
   - **Hero (`#ws-1`):** Flat near-pitch-black `#05070d` with solid Bloom System Blue (`#007aff`) and crisp daylight ice-white (`#e6effb`).
   - **Interactive UI Scenes (`#ws-2` – `#ws-5`):** Distinct flat Bloom light-blue coastal tones (`#e6effb`, `#dce8f9`, `#ebf2fc`, `#dfeafa`, `#e6effb`, `#d6e4f7`) paired with `#0c1729` deep navy ink, `#0b1322` dark Bloom UI hardware surfaces, `#007aff` Bloom System Blue accent, and `kitty/bloom.conf` (`#111216`, `#5fd38d`, `#5aa9ff`) terminal colors.
3. **COD MW4 Field-Note Typography Site-Wide:** Inspired by the COD MW4 `"Out in the Cold"` / `"John Price"` title cards (`The Queen Marker` + `Biró Script`), implemented across the site using **`Permanent Marker`** (display headings `h1`/`h2`), **`Nothing You Could Do`** (handwritten kickers, eyebrows, and `For LINUX` signature), **`Geist`** (body copy & UI internals), and **`JetBrains Mono`** (terminal & specs).
4. **Pinned 100svh Liquid Sea-Wave Transitions (`TideStage.tsx`):**
   - Zero decorative section separator bands and zero traditional vertical page scrolling on desktop (`>= 768px` & `>= 640px` height).
   - Every scene stays calmly pinned full-screen while the next section itself washes smoothly upward over the viewport behind a live 60fps organically undulating SVG `<clipPath>` sea-wave rim (plus a subtle transient foam crest visible only while washing across), driven by damped scroll momentum — receding cleanly when scrolling back up.
   - Falls back gracefully to clean natural vertical flow on narrow mobile viewports (`< 768px`) and when `prefers-reduced-motion: reduce` is enabled.

## Hero Choreography (`#ws-1`, Locked)

- **Left Column (`HeroTitleCard.tsx`):** Independent overlapping SVG stroke-path handwriting timelines finishing `180–200ms` apart in exact choreographed order (~`2.02s` total):
  1. `Little Systems · Arch Linux` (`Nothing You Could Do`): `100ms → 1450ms` (1st to finish)
  2. `For LINUX` (`Nothing You Could Do`, tucked tightly under the right half of the underline): `320ms → 1630ms` (`+180ms`)
  3. `BLOOM` (`Permanent Marker`, solid `#007aff`, widescreen `scaleY(0.84)`, stroke-order mask across `B-L-O-O-M`): `200ms → 1820ms` (`+190ms`)
  4. Single continuous unbroken monochrome chalk zigzag scribble folding back on itself into the angled lower-left tail: `1320ms → 2020ms` (`+200ms`)
- **Right Column (`HeroLogoLoop.tsx`):** Uniquely Linux **2D hand-drawn living pet Bloom mascot** built from the exact 1:1 `/brand/bloom-logo.png` silhouette (flat chalk-white `#f4f8ff` body + flat `#007aff` screenprint ink offset, zero 3D glossy shading, zero background rings). Choreographed to leap up cleanly from an invisible horizontal clip line beneath its resting spot (`1.16s → 2.02s`), landing at the exact `2.02s` mark as the chalk scribble finishes, then handing off seamlessly into a 60fps living pet loop (cursor-tracking pupils inside the original dark eye sockets, natural blinks, sleepy doze, happy `^ ^` ink-arc squint smiles, blue cheek hash marks, spontaneous curious/stretch/wiggle/peek habits, hover petting purr, and click-to-hop joy bounce with brief cel-action ticks).

## 7 Pinned Scenes (`LinuxHome.tsx` & `UiModelsShowcase.tsx`)

1. **`#ws-1` (`#05070d`):** Hero title card + 2D living Bloom mascot + `Install on Arch` / `Explore UI` / `Shortcuts` CTAs.
2. **`#ws-2` (`#e6effb`):** `01 / The Living Island` — standalone interactive Notch (`Controls`, `Music`, `Agents`, `Calendar` with live `m:ss` timer + todos, `Devices` animated WebP, `Fixed/Smart/Peek`).
3. **`#ws-dock` (`#dce8f9`):** `02 / The Workspace Dock` — workspace switcher (`1–3`), hover/click preview card, clickable Spotify active-blue ↔ tray-gray dot pairing, `Fixed/Smart/Peek`.
4. **`#ws-3` (`#ebf2fc`):** `03 / Hyprland Window Management` — `Super + Alt + Space` Float All ↔ Tile Back, live `Alt + Tab` switcher overlay, `bloom doctor` / `fastfetch` Kitty tabs, v1.2.0 frameless Spotify grab handle, Mission Center.
5. **`#ws-4` (`#dfeafa`):** `04 / Unified Launcher` — live `Super + Space` bar (`= 2940 / 2 -> 1470`, `;`, `:`, `>`, `@` prefixes).
6. **`#ws-keys` (`#e6effb`):** `05 / Keybinding Cheatsheet` — filterable `Super + /` shortcut overlay.
7. **`#ws-5` (`#d6e4f7`):** Compact 6-column spec strip, switchable Kitty Install Studio (`Existing Arch`, `Fresh archinstall`, `Day-2 CLI`) with one-click copy, and minimal architectural footer.

## Validation Commands

Run from `bloom-web/linux/`:

```sh
npm run sync:check
npm run lint
npm run build
```
