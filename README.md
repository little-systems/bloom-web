# Bloom web

The interactive Bloom desktop demo, published at https://bloom.sehaz.space.
React + TypeScript + Vite; use npm inside `website/` (the desktop app uses Bun).

```sh
npm ci
npm run dev
npm test
npm run build
npm audit
```

## Layout and interactions

Only About opens on arrival. Its shortcuts and the dock launch the other apps.
At widths below 1100px, or heights below 620px, the workspace shows the focused
app as one fitted surface. Other open apps remain available from the dock;
Music keeps playing when switched away. On larger desktops, windows can be
moved and maximized. Every window is constrained to the workspace after resizing.
Phones use the same wallpaper and window chrome, a horizontally scrollable dock,
and a compact music navigation rail. Content scrolls inside each window.

Hovering the notch previews status; clicking opens the last tool panel.
The clock opens the calendar once a panel is already open. Wheel and panel arrows
switch panels. Touch and keyboard users also have explicit panel navigation;
Escape closes it. The demo uses simulated network/device data, never OS access.
The native app in `src/App.tsx` and `src/App.css` is the visual reference.

Bloom Dots is promoted with a dismissible desktop notification and a permanent
About link. It targets Arch Linux and Hyprland; installation instructions live
in https://github.com/little-systems/bloom-dots.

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
