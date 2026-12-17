# Vendored bloom-dots shell JS

The Bloom for Linux site's live UI (`src/live/`) runs the shell's own logic, so
these modules are a copy of the JavaScript under `shell/` in
[bloom-dots](https://github.com/little-systems/bloom-dots), exported at
`da5e16a` by the live-UI kit's `tools/export-shell-js.mjs`. They are imported
as ES modules and aren't type-checked or linted here.

Don't edit them by hand. Change the shell, then export again:

```sh
node site-assets/linux/live-ui/tools/export-shell-js.mjs bloom-dots bloom-web/linux/src/vendor/bloom-shell
```

After an export, remove the `sf-*` entries from `common/icons.js` again. Those
are Bloom's player icons drawn from Apple's SF Symbols, whose licence covers
Apple platforms only, so they aren't published on the website. The site uses
Lucide's play, pause and skip icons in their place.

## Licences

- The shell code is GPL-3.0, as bloom-dots: see `LICENSE`.
- The Lucide icons in `common/icons.js` are ISC: see `LICENSE-lucide.txt`.
- The `bloom-*` icons are Bloom's own, GPL-3.0, as Bloom.
