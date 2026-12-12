# Bloom web

The interactive Bloom desktop demo, published at https://bloom.sehaz.space.
React + TypeScript + Vite. Run npm in this folder (`windows/`); the desktop app uses Bun.

```sh
npm ci
npm run dev
npm test
npm run build
npm audit
```

## Layout and interactions

A compact About window and a smaller Changelog window open side by side on roomy
desktops. Small screens start with About; the dock launches the other apps.
Terminal and desktop shortcut icons are intentionally omitted.
At widths below 1100px, or heights below 620px, the workspace shows the focused
app as one fitted surface. Other open apps remain available from the dock;
Music keeps playing when switched away. On larger desktops, windows can be
moved and maximized. Every window is constrained to the workspace after resizing.
Phones use the same wallpaper and window chrome, a horizontally scrollable dock,
and a compact music navigation rail. Content scrolls inside each window.

Hovering the notch previews status; clicking opens the last tool panel.
The clock opens the calendar once a panel is already open. Wheel and panel arrows
switch panels. Touch and keyboard users also have explicit panel navigation;
The close button, outside-click and Escape close it. The demo uses simulated network/device data, never OS access.
The native app in `src/App.tsx` and `src/App.css` is the visual reference.

Bloom Dots is promoted with a dismissible desktop notification and a permanent
About link. It targets Arch Linux and Hyprland; installation instructions live
in https://github.com/little-systems/bloom-dots.

## Feature previews

Features is a chapter-based interactive guide, not a hover-card grid. It covers
the island, shelf, edge controls, dock, device/activity details and personalization.
The guide and the notch share `NotchMusicPanel.tsx` so their player layout stays
in sync.
Its actions open the simulated notch panels or the volume/brightness controls at
the screen edges. Volume shares the music player's state; brightness is simulated.
Shelf items are session-only; drops retain file names or text, never upload files.

The Changelog starts with `src/data/releases.ts`, a public release snapshot, and
silently refreshes it from GitHub. Update that snapshot periodically so rate limits
and offline visits still show useful notes. No GitHub token ships to the browser.

## Publishing

This directory is also kept in the app repository for development. The website
is published from the **root** of `little-systems/bloom-web`, not from the desktop
app repository. Reconcile current web-repo changes before copying source, assets,
configuration and the npm lockfile; preserve production announcements and support
links. Do not copy `node_modules`, `dist` or any Git metadata.

## Dependencies and icons

The November 2026 security update refreshes Vite, ESLint and Zod. A minimatch
`^11.0.8` override replaces the affected 10.x dependency still requested by
TypeScript ESLint 8.72.2. Revisit the override when upstream adopts the patched
major; validate with `npm ci`, `npm test`, `npm run build` and `npm audit`.

Bundled app logos in `public/app-icons` come from Simple Icons (CC0):
https://github.com/simple-icons/simple-icons. Names and logos belong to their
respective owners. Apple Music and Firefox label demo windows; Discord and Netflix
are explicit links to their websites. Icons do not depend on a runtime icon CDN.

The Settings, Changelog, Performance and Features icons are the native Windows
Settings, Notepad, Task Manager and File Explorer icons, bundled as PNG files.
These are static web assets: no app-repository or Windows paths are used at runtime.
Microsoft owns the Windows app icons. There are no Papirus icons in the website.

Favicons are self-contained in `public/favicon.svg` and `public/favicon.ico`.
The SVG has an explicit XML namespace and a dark backing so the white Bloom
mascot stays visible in light browser chrome; the ICO is the native Bloom icon.

## Announcements

`public/announcements.json` is polled once per day by the Bloom app (3.9.1+) and shown as a persistent notch card and a Settings banner until dismissed. It is served at `https://bloom.sehaz.space/announcements.json`.

Publish one by replacing the contents:

```json
{
	"id": "2026-09-26-updater-manual-update",
	"severity": "warning",
	"title": "Update checks may fail on some networks",
	"body": "Bloom 3.8.7 and 3.9.0 can time out reaching GitHub. If no update is found, install the latest release manually.",
	"url": "https://github.com/SehajveerSingh2005/bloom/releases/latest"
}
```

- `id` and `title` are required; `body` and `url` are optional. `{}` means no announcement.
- `id` must change for each new announcement — dismissals are per id, and a new id re-opens the card.
- `severity` is `info` (default) or `warning` (orange accent).
- Changes go live with the normal website deploy; running apps pick it up within an hour (or on their next launch).
