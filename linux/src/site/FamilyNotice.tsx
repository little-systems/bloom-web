import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import "./FamilyNotice.css";

// Bloom's mascot peeks up from the bottom corner with a speech bubble
// pointing to the other Bloom desktops.
// Dismissed for the browser session (Esc or the close button), like the Windows site's notice.

const STORAGE_KEY = "bloom-family-notice";

const LINKS = [
  { label: "Windows", url: "https://bloom.sehaz.space" },
  { label: "macOS", url: "https://bloom-for-mac.vercel.app" },
];

export function FamilyNotice({ delayMs = 2000 }: { delayMs?: number }) {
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
    if (dismissed) return;
    const timer = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [dismissed, delayMs]);

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, "dismissed");
    } catch {
      /* Storage is optional. */
    }
  };

  const visible = ready && !dismissed;

  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible]);

  const still = reducedMotion ? { duration: 0.15 } : undefined;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside className="lfn" aria-label="Bloom is on Windows and macOS too" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
          <motion.div
            className="lfn-bubble"
            initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={still ?? { type: "spring", stiffness: 420, damping: 24, delay: 0.35 }}
          >
            <button type="button" className="lfn-close" aria-label="Dismiss" onClick={dismiss}>
              <X size={12} strokeWidth={2.6} />
            </button>
            <p className="lfn-text">
              psst, I’m on Windows and macOS too.
            </p>
            <nav className="lfn-links" aria-label="Other Bloom desktops">
              {LINKS.map((link) => (
                <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer" onClick={dismiss}>
                  {link.label}
                  <ArrowUpRight size={12} strokeWidth={2.4} aria-hidden="true" />
                </a>
              ))}
            </nav>
          </motion.div>

          <motion.img
            src="/brand/bloom-logo.png"
            alt=""
            className="lfn-mascot"
            draggable={false}
            initial={{ y: reducedMotion ? 0 : 90 }}
            animate={{ y: 0 }}
            transition={still ?? { type: "spring", stiffness: 300, damping: 18 }}
          />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
