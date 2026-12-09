import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, Github, Menu, X } from "lucide-react";
import release from "../data/release.json";

/* ------------------------------------------------------------------ copy */

async function writeClipboard(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    /* fall through to the textarea path */
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
}

export function CopyButton({ value, label = "copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    await writeClipboard(value);
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      className="bl-copy"
      data-copied={copied ? "true" : "false"}
      onClick={copy}
      aria-label={copied ? "Copied" : `Copy ${label}`}
    >
      {copied ? <Check size={11} strokeWidth={2.2} /> : <Copy size={11} strokeWidth={2} />}
      {copied ? "copied" : label}
    </button>
  );
}

/* ------------------------------------------------------------- terminal */

export type TermLine = { kind: "cmd" | "out" | "dim" | "ok"; text: string };

export function TerminalBlock({
  path,
  lines,
  className = "",
}: {
  path: string;
  lines: TermLine[];
  className?: string;
}) {
  const text = lines
    .filter((line) => line.kind === "cmd")
    .map((line) => line.text)
    .join("\n");

  return (
    <div className={`bl-term ${className}`}>
      <div className="bl-term-bar">
        <span className="path">{path}</span>
        <CopyButton value={text} label="copy" />
      </div>
      <pre aria-label={`Terminal commands for ${path}`}>
        {lines.map((line, index) => (
          <span
            key={`${index}-${line.text.slice(0, 12)}`}
            className={
              line.kind === "cmd"
                ? "bl-term-line"
                : line.kind === "ok"
                  ? "bl-term-line bl-term-ok"
                  : "bl-term-line bl-term-dim"
            }
          >
            {line.kind === "cmd" && <span className="bl-ps1">❯</span>}
            {line.text}
          </span>
        ))}
      </pre>
    </div>
  );
}

/* ---------------------------------------------------------------- reveal */

export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`bl-reveal ${className}`}
      data-in={shown ? "true" : "false"}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ nav */

const LINKS = [
  { href: "#session", label: "session" },
  { href: "#source", label: "source" },
  { href: "#releases", label: "releases" },
];

export function SiteBar() {
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  /* The bar is transparent over the session (the desktop runs behind it) and
     turns into paper the moment the page hands off to the checkout. While the
     session is on screen it steps out of the way on the way down. */
  useEffect(() => {
    let raf = 0;
    let lastY = window.scrollY;
    const update = () => {
      const handoff = document.querySelector(".bl-handoff");
      const paper = !handoff || handoff.getBoundingClientRect().top <= 96;
      setSolid(paper);

      const y = window.scrollY;
      const delta = y - lastY;
      if (paper || open || y < 80) {
        setHidden(false);
      } else if (delta > 6 && y > 180) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }
      lastY = y;
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="bl-bar" data-solid={solid ? "true" : "false"} data-hidden={hidden ? "true" : "false"}>
        <div className="bl-bar-inner">
          <a className="bl-mark" href="#top" aria-label="Bloom for Linux, back to top">
            <img src="/brand/bloom-128.png" alt="" />
            <span className="bl-mark-name">bloom</span>
            <span className="bl-mark-tag">dots</span>
          </a>

          <nav className="bl-nav" aria-label="Sections">
            {LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="bl-bar-right">
            <a
              className="bl-gh"
              href={release.repoUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="bloom-dots on GitHub"
            >
              <Github size={14} strokeWidth={1.8} />
              <span>source</span>
            </a>
            <a className="bl-btn bl-btn--primary bl-btn--sm" href="#install">
              Install on Arch <ArrowUpRight size={13} strokeWidth={2} />
            </a>
            <button
              type="button"
              className="bl-bar-menu"
              aria-expanded={open}
              aria-controls="bl-mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="bl-mobile-nav" id="bl-mobile-nav">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
          <a href="#install" onClick={() => setOpen(false)}>
            install
          </a>
          <a href="/install/" onClick={() => setOpen(false)}>
            install guide
          </a>
          <a href={release.repoUrl} target="_blank" rel="noreferrer noopener">
            github
          </a>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- footer */

export function SiteFooter() {
  return (
    <footer className="bl-footer">
      <div className="bl-wrap">
        <div className="bl-footer-top">
          <div className="bl-footer-lead">
            <div className="bl-footer-word">
              bloom<span>.</span>
            </div>
            <p>
              A desktop shell and dotfiles for Arch Linux and Hyprland. One checkout, one
              command, and the whole session is yours.
            </p>
          </div>

          <div className="bl-footer-cols">
            <div className="bl-footer-col">
              <h4>read</h4>
              <a href="/install/">Install guide</a>
              <a href="/shortcuts/">Shortcuts</a>
              <a href="/changelog/">Changelog</a>
              <a href="/faq/">FAQ</a>
              <a href="/press/">Press &amp; brand</a>
            </div>
            <div className="bl-footer-col">
              <h4>source</h4>
              <a href={release.repoUrl} target="_blank" rel="noreferrer noopener">
                GitHub
              </a>
              <a href={release.releasePageUrl} target="_blank" rel="noreferrer noopener">
                v{release.version} release
              </a>
              <a href={`${release.repoUrl}/issues`} target="_blank" rel="noreferrer noopener">
                Issues
              </a>
              <a
                href={`${release.repoUrl}/blob/main/LICENSE`}
                target="_blank"
                rel="noreferrer noopener"
              >
                {release.license}
              </a>
            </div>
            <div className="bl-footer-col">
              <h4>family</h4>
              <a
                href="https://github.com/SehajveerSingh2005/bloom"
                target="_blank"
                rel="noreferrer noopener"
              >
                Bloom for Windows
              </a>
              <a href="#top">Back to top</a>
            </div>
          </div>
        </div>

        <div className="bl-footer-bottom">
          <span>© 2026 Little Systems · {release.license}</span>
          <span className="bl-footer-sys">
            <span>Arch Linux</span>
            <span>x86_64 · aarch64</span>
            <span>Hyprland {release.minimumHyprland}</span>
            <span>bloom-dots v{release.version}</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
