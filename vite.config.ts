import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import release from "./src/data/release.json";

/** Companion static pages served at `/<name>/`. */
const PAGES = ["install", "changelog", "shortcuts", "faq", "press"] as const;

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderChangelogHtml(): string {
  return release.releases
    .map((rel) => {
      const sections = rel.sections
        .filter((sec) => sec.items.length > 0)
        .map(
          (sec) =>
            `      <h3>${escapeHtml(sec.title)}</h3>\n      <ul>\n${sec.items
              .map((item) => `        <li>${escapeHtml(item)}</li>`)
              .join("\n")}\n      </ul>`,
        )
        .join("\n");
      return `      <h2 id="v${escapeHtml(rel.version)}">${escapeHtml(rel.version)} <span class="muted">(${escapeHtml(rel.date)})</span></h2>\n      <p>${escapeHtml(rel.summary)}</p>\n${sections}`;
    })
    .join("\n\n");
}

function siteValues(origin: string): Plugin {
  const base = origin.replace(/\/+$/, "");
  const values: Record<string, string> = {
    SITE_URL: base,
    RELEASE_VERSION: release.version,
    RELEASE_DATE: release.date,
    RELEASE_REPO: release.repo,
    RELEASE_REPO_URL: release.repoUrl,
    RELEASE_TAG_URL: release.releasePageUrl,
    MINIMUM_HYPRLAND: release.minimumHyprland,
    MINIMUM_QUICKSHELL: release.minimumQuickshell,
    ARCHITECTURES: release.architectures.join(" · "),
    LOCALES: release.locales.join(" · "),
    CHANGELOG_HTML: renderChangelogHtml(),
  };

  return {
    name: "bloom-dots-site-values",
    transformIndexHtml(html) {
      const filled = html.replace(/%([A-Z_]+)%/g, (match, key: string) => values[key] ?? match);
      return base ? filled : filled.replace(/\s*<link rel="canonical"[^>]*>/, "");
    },
    generateBundle() {
      const robots = ["User-agent: *", "Allow: /"];
      if (base) {
        const urls = ["/", ...PAGES.map((page) => `/${page}/`)];
        const sitemap = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((path) => `  <url><loc>${base}${path}</loc></url>`),
          "</urlset>",
          "",
        ].join("\n");
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
        robots.push(`Sitemap: ${base}/sitemap.xml`);
      }
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots.join("\n") + "\n" });
    },
  };
}

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), siteValues(env.SITE_URL ?? "")],
    build: {
      rollupOptions: {
        input: {
          main: resolve(root, "index.html"),
          notFound: resolve(root, "404.html"),
          ...Object.fromEntries(PAGES.map((page) => [page, resolve(root, `${page}/index.html`)])),
        },
        output: {
          manualChunks: {
            react: ["react", "react-dom", "react-dom/client", "scheduler"],
            motion: ["framer-motion"],
          },
        },
      },
    },
    server: {
      host: true,
      port: 5175,
      strictPort: false,
      allowedHosts: true,
    },
    preview: {
      host: true,
      port: 5175,
      allowedHosts: true,
    },
  };
});
