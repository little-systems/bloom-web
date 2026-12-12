# Bloom for Linux — design plan

**The session is the site.**

The homepage is not a page about a desktop. It is a running Bloom session that the
page moves through, with the source attached. You land inside the session, scroll the
camera into the island, the dock and the windows, and every claim carries the
`file:line` that produced it. Then the screen ends and you are holding the manual: the
dotfiles, the install, the releases.

The Mac site is a film about the Island. The Windows site is a playable desktop. This
one is a **live session you can take apart** — the only kind of site a dotfiles project
can honestly have.

---

## 1. The problem with the last two attempts

- v1 copied the Mac site's form: a keynote shell, a device frame, a scrubber. Nothing
  about it came from Arch, Hyprland or dotfiles.
- v2 ("a session and its manual") had the right instinct but the product was a
  thumbnail in a fake window. The session was small, still, and behind a button; the
  manual asserted "the dotfiles are the product" instead of showing it. Two halves,
  no wire between them.

The fix is not another visual style. It is to make the product **the stage**, make the
page's motion **the camera on that stage**, and make the dotfiles **visibly cause what
you are looking at**.

## 2. What the visitor must understand in five seconds

1. This is a Linux desktop — Arch Linux, Hyprland, an island and a dock.
2. It is real and running; they can touch it.
3. It is theirs: the whole thing is files they own.
4. Installing it is one command.

## 3. Structure

```
bar                      bloom / dots        session  source  install  releases
────────────────────────────────────────────────────────────────────────────
K   HERO                 copy / live session, bleeding off the right edge
    prompt               bloom@arch ~ ❯ bloom doctor   15 probes · no issues
────────────────────────────────────────────────────────────────────────────
K   ACT 01 · island      sticky stage, camera pushed to the notch
    ACT 02 · dock        sticky stage, camera at the bottom edge
    ACT 03 · windows     sticky stage, pull back to the tiling
    handoff              "That was the session. Here's the source."
────────────────────────────────────────────────────────────────────────────
P   THE SOURCE           file tree · real excerpt · live preview that changes
    notes                recorded · reversible · yours
    evidence             four real captures, captioned with their file names
────────────────────────────────────────────────────────────────────────────
P   INSTALL              the command, what it touches, how to get out
P   RELEASES             three most recent, then /changelog/
P   THE REST             shortcuts · changelog · faq · press
────────────────────────────────────────────────────────────────────────────
K   FOOTER
```

K = ink zone (the screen). P = paper zone (the manual).

## 4. The three devices that connect the site to the project

### 4.1 The camera, not the carousel

The live desktop is one mounted component. Scrolling the acts changes its **camera**:
`zoom` and `focus` around a point in the 960×540 rig, with an 1.1s eased transform.
Nothing remounts, nothing autoplays, no wheel is hijacked. Scroll is a dolly, and the
desktop is always interactive — you can stop halfway and click the island.

### 4.2 Controls that actually operate the desktop

Every act ends in a control, and the control is wired to the real state of the
component: `Open music` opens the island's music panel, `Fixed / Smart / Peek` changes
the dock's mode, `Float all` floats every window, `Cheatsheet` opens the editor's
cheatsheet app. The keycap shown next to it is the same key the session uses. What you
read is what the product does.

### 4.3 Source chips and the source lab

Claims carry a chip: `hypr/desktop.lua : 126`, `shell/shell.qml`, `hypr/float-all.lua`.
Chips jump to the source lab, where the real excerpt is open and the cursor line is
marked. Selecting a file in the lab changes a **live preview** beside it — pick
`shell/shell.qml`, press `Peek`, and the island in the preview hides to the edge. The
manual is not documentation beside the product; it is the product's control room.

## 5. Voice

Plain, specific, and slightly dry. Name the file, the key, the behaviour. No "seamless",
"effortless", "supercharge". Prefer a fact over an adjective:

- "Super + Alt + Space floats every window on every workspace. The next press tiles back
  only the ones it floated."
- "The installer writes `~/.local/state/bloom/install-manifest.json` and keeps backups."
- "15 checks. No issues." (the real number from `tools/bloom-doctor.py`)

Headlines are short claims, not slogans:

- **Everything on this screen is a file.**
- **A notch that thinks.**
- **Apps and workspaces, together.**
- **Tile it. Then float it all back.**
- **Here's the source.**
- **One checkout. One command.**

## 6. Look

Monochrome, but not black-and-white: the screen is near-black ink with the product's
own wallpaper doing the colour; the manual is warm paper. One accent, **ember**
`#e2543b`, reserved for the live thing — the cursor, an active dot, a link, the one
primary button. Colour never decorates; it points.

| token | ink | paper |
| --- | --- | --- |
| base | `#08090a` | `#f1eee5` |
| raised | `#0e0f11` | `#e8e4d8` |
| hairline | `rgba(255,255,255,.10)` | `rgba(20,20,15,.14)` |
| text | `#f4f2ec` | `#141410` |
| muted | `rgba(244,242,236,.58)` | `#5c584d` |
| accent | `#e2543b` | `#c8452e` |

**Type.** Space Grotesk for display (tight, `-0.04em`, weight 600), IBM Plex Sans for
body, IBM Plex Mono for every label, path, keycap and line of code. Mono is the
project's native voice: the site is a manual, so labels look like a terminal and not
like a magazine.

**Texture.** Hairlines, gutters, line numbers, a faint scanline-free vignette. No glass
cards, no gradients-as-decoration, no drop shadows on text. The only glow is the
wallpaper behind the screen.

## 7. Components

- **Stage** — `HyprlandDesktop mode="stage"`: contain-fit into its box, optional
  `zoom` + `focus` camera, ambient wallpaper behind the letterbox, no device chrome.
- **Copy window** — the hero copy lives in a real page element with a Linux titlebar
  (`bloom-dots — overview`), not inside the canvas, so it stays selectable, responsive
  and accessible.
- **Prompt strip** — a shell prompt with `bloom doctor` and its result, copyable.
- **Act card** — number, headline, two sentences, three facts, one live control, one
  source chip. Never more than one screen tall.
- **Source lab** — tree (left), excerpt with line numbers and a marked cursor line
  (centre), live preview + "what it changes" + apply button (right).
- **Evidence** — real captures from `docs/screenshots/`, captioned with the file name,
  not with marketing labels.
- **Terminal** — the install transcript, copyable, with a real `bloom doctor` tail.

## 8. Motion

- Camera moves: 1100ms, `cubic-bezier(.22,.61,.36,1)`.
- Copy cross-fades over 240ms; it never moves more than 12px.
- The hero terminal types nothing on load; it is already warm with a doctor result.
- `prefers-reduced-motion`: no camera easing (snap), no reveal transitions, no
  cross-fade. The page is fully readable with JS disabled except the live stage.
- No audio. No autoplay. No scroll snapping, no scroll hijacking.

## 9. Responsive

- ≥1080px: split hero, sticky acts, three-column lab.
- 720–1080px: hero stacks (copy above, stage below at 16:9), acts stay sticky with the
  copy in a bottom card, lab becomes tree + code with the preview above.
- <720px: no camera. Each act is a card with its best real capture; the hero uses the
  real desktop capture. The manual, install, releases and companion pages are the
  primary mobile experience. The live session is offered as a full-screen link.

## 10. Success checks

- A stranger can say what Bloom is, that it is a Linux desktop, and how to install it
  after one screen.
- Every act's control visibly changes the running desktop.
- Every claim on the page has a file behind it, and the file is one click away.
- The page looks like the product: island, dock, windows, wallpaper, mono, ember.
- Nothing on the page would make sense on the Mac or Windows site.
