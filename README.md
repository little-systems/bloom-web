# Bloom websites

The product websites for Bloom, one folder per platform. Each folder is a standalone Vite + React site with
its own lockfile, CI workflow and Vercel project, so the sites build and deploy independently.

| Folder | Site | Product source |
| --- | --- | --- |
| [`windows/`](windows) | [bloom.sehaz.space](https://bloom.sehaz.space): the interactive Bloom desktop demo | [little-systems/bloom](https://github.com/little-systems/bloom) |
| [`linux/`](linux) | [bloom-for-linux.vercel.app](https://bloom-for-linux.vercel.app): Bloom for Linux, a live Hyprland session with its source attached | [little-systems/bloom-dots](https://github.com/little-systems/bloom-dots) |
| [`mac/`](mac) | [bloom-for-mac.vercel.app](https://bloom-for-mac.vercel.app): Bloom for Mac | [little-systems/bloom-mac-releases](https://github.com/little-systems/bloom-mac-releases) |

## Working on a site

```sh
cd windows   # or linux, mac
npm ci
npm run dev
npm run build
```

Checks per site:

- `windows/`: `npm test`, `npm run build`, `npm audit`
- `linux/`: `npm run lint`, `npm run build`, `npm run sync:check` (needs a `bloom-dots` checkout next to this repository, or `BLOOM_DOTS_DIR`)
- `mac/`: `npm run lint`, `npm run build`, `npm run sync:release:check`, `npm run sync:check` (needs a `bloom-mac` checkout, or `BLOOM_MAC_DIR`)

## Deployment

Each site has its own Vercel project with its folder as the root directory. Each folder's `vercel.json` skips a
build when a commit doesn't touch that folder, so a change to one site never redeploys the others. Merging to
`main` deploys production.

The **Mac release data** workflow keeps `mac/src/data/release.json` in step with the latest Bloom for Mac release.
It checks every hour, and can be run by hand from the Actions tab.
