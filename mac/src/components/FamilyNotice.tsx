import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import "./FamilyNotice.css";

// A macOS-style notification announcing Bloom's other desktops.
// Dismissed for the browser session, like the Windows site's notice.

const STORAGE_KEY = "bloom-family-notice";

type Platform = {
  id: "windows" | "macos" | "linux";
  label: string;
  note: string;
  url?: string;
};

const PLATFORMS: Platform[] = [
  { id: "windows", label: "Windows", note: "Where it started", url: "https://bloom.sehaz.space" },
  { id: "macos", label: "Mac", note: "You’re here" },
  { id: "linux", label: "Linux", note: "Arch + Hyprland", url: "https://bloom-for-linux.vercel.app" },
];

function Screen({ id }: { id: Platform["id"] }) {
  return (
    <span className={`fn-screen fn-screen-${id}`} aria-hidden="true">
      {id === "windows" && (
        <>
          <i className="fn-pill" />
          <i className="fn-dock" />
        </>
      )}
      {id === "macos" && (
        <>
          <i className="fn-menubar" />
          <i className="fn-island" />
          <i className="fn-window" />
        </>
      )}
      {id === "linux" && (
        <>
          <i className="fn-tile a" />
          <i className="fn-tile b" />
          <i className="fn-tile c" />
        </>
      )}
    </span>
  );
}

export function FamilyNotice({ paused, delayMs = 1400 }: { paused: boolean; delayMs?: number }) {
  const reducedMotion = useReducedMotion();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === "dismissed";
    } catch {
      return false;
    }
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (dismissed || paused || ready) return;
    const timer = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [dismissed, paused, ready, delayMs]);

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, "dismissed");
    } catch {
      /* Storage is optional. */
    }
  };

  // Like a macOS banner, a swipe to the right dismisses it.
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 90 || info.velocity.x > 500) dismiss();
  };

  const visible = ready && !dismissed && !paused;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          className="fn"
          aria-label="Bloom is on Windows and Linux too"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 420, transition: { duration: 0.32, ease: [0.4, 0, 1, 1] } }}
          transition={reducedMotion ? { duration: 0.2 } : { type: "spring", stiffness: 320, damping: 30 }}
          drag={reducedMotion ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={{ left: 0.08, right: 0.9 }}
          onDragEnd={onDragEnd}
        >
          <button type="button" className="fn-close" aria-label="Dismiss" onClick={dismiss}>
            <X size={10} strokeWidth={3} />
          </button>

          <header className="fn-head">
            <img src="/brand/bloom-colorful.png" alt="" className="fn-app-icon" draggable={false} />
            <span className="fn-app">Bloom</span>
            <span className="fn-time">now</span>
          </header>

          <p className="fn-title">Bloom has a family.</p>
          <p className="fn-body">It started on Windows, and it’s on Arch Linux too. Same Bloom, three desktops.</p>

          <div className="fn-grid" role="group" aria-label="Bloom desktops">
            {PLATFORMS.map((platform) => {
              const inner = (
                <>
                  <Screen id={platform.id} />
                  <span className="fn-label">
                    {platform.label}
                    {platform.url && <ArrowUpRight size={11} strokeWidth={2.4} aria-hidden="true" />}
                  </span>
                  <span className="fn-note">{platform.note}</span>
                </>
              );
              return platform.url ? (
                <a
                  key={platform.id}
                  className="fn-tile-card"
                  href={platform.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open Bloom for ${platform.label}`}
                  onClick={dismiss}
                  draggable={false}
                >
                  {inner}
                </a>
              ) : (
                <div key={platform.id} className="fn-tile-card is-current" aria-current="page">
                  {inner}
                </div>
              );
            })}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
