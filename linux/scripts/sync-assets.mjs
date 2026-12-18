import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const checkOnly = process.argv.includes("--check");
const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dotsRoot = resolve(siteRoot, process.env.BLOOM_DOTS_DIR ?? "../../bloom-dots");
// This site lives in linux/ of bloom-web; the Mac and Windows sites are its siblings.
const repoRoot = resolve(siteRoot, "..");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

let drift = 0;
let copied = 0;

function syncFile(src, dest) {
  if (!existsSync(src)) {
    throw new Error(`Missing source asset: ${src}`);
  }
  const srcBuf = readFileSync(src);
  if (existsSync(dest)) {
    const destBuf = readFileSync(dest);
    if (sha256(srcBuf) === sha256(destBuf)) return;
  }
  if (checkOnly) {
    console.error(`DRIFT: ${dest} differs from ${src}`);
    drift++;
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
  copied++;
}

function syncDir(srcDir, destDir, filterFn) {
  for (const entry of readdirSync(srcDir)) {
    if (filterFn && !filterFn(entry)) continue;
    syncFile(join(srcDir, entry), join(destDir, entry));
  }
}

// 1. Brand & Wallpapers from bloom-dots
syncFile(join(dotsRoot, "terminal/bloom-logo.png"), join(siteRoot, "public/brand/bloom-logo.png"));
syncFile(join(dotsRoot, "shell/assets/bloom.png"), join(siteRoot, "public/brand/bloom-128.png"));
syncFile(
  join(dotsRoot, "shell/assets/wallpaper-dark.jpg"),
  join(siteRoot, "public/wallpapers/wallpaper-dark.jpg"),
);
syncFile(
  join(dotsRoot, "shell/assets/wallpaper-light.jpg"),
  join(siteRoot, "public/wallpapers/wallpaper-light.jpg"),
);

// Studio mark (little systems wind-up logo)
const studioLogoCandidates = [
  join(repoRoot, "mac/public/brand/little-systems.png"),
  join(repoRoot, "windows/public/bloom.png"),
];
const studioLogo = studioLogoCandidates.find((p) => existsSync(p));
if (studioLogo) {
  syncFile(studioLogo, join(siteRoot, "public/brand/little-systems.png"));
}

// 2. Official untouched Coding Agent SVGs
syncDir(join(dotsRoot, "shell/assets/agents"), join(siteRoot, "public/agents"), (f) =>
  f.endsWith(".svg"),
);

// 3. All 60 animated + static device art assets
syncDir(join(dotsRoot, "shell/assets/device-art/anim"), join(siteRoot, "public/devices"), (f) =>
  /\.(png|webp)$/i.test(f),
);

// 4. Real v1.2.0 desktop screenshots for Press Kit & reference
syncDir(join(dotsRoot, "docs/screenshots"), join(siteRoot, "public/press"), (f) =>
  f.endsWith(".png"),
);

// 5. Parse VERSION & CHANGELOG.md into src/data/release.json
function parseChangelog(md) {
  const releases = [];
  let current = null;
  let section = null;
  let currentBullet = null;

  for (const rawLine of md.split("\n")) {
    const line = rawLine.trimEnd();
    const relMatch = line.match(/^##\s+([\d.]+)\s+\(([^)]+)\)/);
    if (relMatch) {
      current = { version: relMatch[1], date: relMatch[2], summary: "", sections: [] };
      releases.push(current);
      section = null;
      currentBullet = null;
      continue;
    }
    if (!current) continue;

    const secMatch = line.match(/^###\s+(.+)/);
    if (secMatch) {
      section = { title: secMatch[1].trim(), items: [] };
      current.sections.push(section);
      currentBullet = null;
      continue;
    }

    if (line.startsWith("- ")) {
      if (!section) {
        section = { title: "Changes", items: [] };
        current.sections.push(section);
      }
      currentBullet = line.slice(2).trim();
      section.items.push(currentBullet);
      continue;
    }

    if (/^\s{2,}/.test(line) && currentBullet !== null && section) {
      const idx = section.items.length - 1;
      section.items[idx] = `${section.items[idx]} ${line.trim()}`;
      currentBullet = section.items[idx];
      continue;
    }

    if (line.trim() && !section) {
      current.summary = current.summary ? `${current.summary} ${line.trim()}` : line.trim();
    }
  }
  return releases;
}

const version = readFileSync(join(dotsRoot, "VERSION"), "utf8").trim();
const changelogMd = readFileSync(join(dotsRoot, "CHANGELOG.md"), "utf8");
const releases = parseChangelog(changelogMd);
const latest = releases[0] ?? { version, date: "2026-11-21", summary: "", sections: [] };

const releasePayload = {
  version,
  date: latest.date,
  repo: "little-systems/bloom-dots",
  repoUrl: "https://github.com/little-systems/bloom-dots",
  releasePageUrl: `https://github.com/little-systems/bloom-dots/releases/tag/v${version}`,
  license: "GPL-3.0",
  minimumHyprland: "0.56+",
  minimumQuickshell: "0.3+",
  architectures: ["x86_64", "aarch64 (Arch Linux ARM)"],
  locales: ["en", "es", "fr", "it", "pt-BR", "pt-PT", "ru"],
  releases,
};

const releaseDest = join(siteRoot, "src/data/release.json");
const releaseText = `${JSON.stringify(releasePayload, null, 2)}\n`;
const existingRelease = existsSync(releaseDest) ? readFileSync(releaseDest, "utf8") : "";

if (existingRelease !== releaseText) {
  if (checkOnly) {
    console.error(`DRIFT: ${releaseDest} differs from bloom-dots VERSION/CHANGELOG.md`);
    drift++;
  } else {
    mkdirSync(dirname(releaseDest), { recursive: true });
    writeFileSync(releaseDest, releaseText);
    copied++;
  }
}

if (checkOnly) {
  if (drift > 0) {
    console.error(`sync:check failed with ${drift} drifted files.`);
    process.exit(1);
  }
  console.log(`sync:check PASS — all Bloom for Linux v${version} assets and release metadata match.`);
} else {
  console.log(`sync:assets complete — updated ${copied} files for Bloom for Linux v${version}.`);
}
