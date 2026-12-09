import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, ShieldCheck, Terminal, X } from "lucide-react";
import release from "../../data/release.json";
import { keynoteAudio } from "../../lib/keynoteAudio";

interface InstallDrawerProps {
  open: boolean;
  onClose: () => void;
}

type InstallTab = "existing" | "chroot" | "cli";

const COMMANDS: Record<InstallTab, { title: string; subtitle: string; code: string; note: string }> = {
  existing: {
    title: "Existing Arch Linux",
    subtitle: "Preview with --dry-run, then run the interactive installer on your user account.",
    code: `git clone https://github.com/little-systems/bloom-dots.git
cd bloom-dots
./bloom install --dry-run
./bloom install`,
    note: "Works standalone or alongside illogical-impulse. Backs up every touched file before editing.",
  },
  chroot: {
    title: "Fresh archinstall chroot",
    subtitle: "Run straight inside arch-chroot right after archinstall finishes (before first reboot).",
    code: `pacman -S --needed git
git clone https://github.com/little-systems/bloom-dots.git /tmp/bloom-dots
cd /tmp/bloom-dots
./bloom install --user yourusername`,
    note: "Sets up Hyprland, Quickshell, SDDM, PipeWire, NetworkManager, Bluetooth, Kitty, and Bloom defaults.",
  },
  cli: {
    title: "Day-2 CLI management",
    subtitle: "Health checks, safe updates with automatic rollback, and clean uninstall.",
    code: `bloom doctor              # check shell, services, SDDM & keyring
bloom update              # stages update & verifies health first
bloom update --rollback   # restore previous working snapshot
bloom uninstall           # puts back everything that was there before`,
    note: "All commands work on both Arch Linux x86_64 and Arch Linux ARM (aarch64).",
  },
};

export function InstallDrawer({ open, onClose }: InstallDrawerProps) {
  const [tab, setTab] = useState<InstallTab>("existing");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = COMMANDS[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      keynoteAudio.playTap(116, 0.14);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked on non-HTTPS origins; ignore gracefully.
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Install Bloom for Linux"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[460px] flex-col overflow-y-auto border-l border-white/[0.11] bg-[#0a0b0e] p-6 text-white shadow-[-24px_0_80px_rgba(0,0,0,0.85)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/brand/bloom-128.png"
              alt="Bloom logo"
              className="h-10 w-10 rounded-xl bg-white/[0.06] p-1.5"
            />
            <div>
              <div className="text-[15px] font-semibold tracking-[-0.02em]">
                Install Bloom for Linux
              </div>
              <div className="mt-0.5 text-[12px] text-white/50">
                v{release.version} · {release.license} · Free &amp; Open Source
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install drawer"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
          {(
            [
              ["existing", "Existing Arch"],
              ["chroot", "Fresh chroot"],
              ["cli", "bloom CLI"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setCopied(false);
                keynoteAudio.playTap(98, 0.1);
              }}
              className={`cursor-pointer rounded-lg border-0 py-1.5 text-[12px] font-medium transition ${
                tab === id
                  ? "bg-white text-black"
                  : "bg-transparent text-white/60 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Command Block */}
        <div className="mt-5">
          <div className="text-[13px] font-semibold text-white">{current.title}</div>
          <p className="mt-1 text-[12px] leading-relaxed text-white/55">{current.subtitle}</p>

          <div className="relative mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#050608]">
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] text-white/45">
              <span className="flex items-center gap-1.5 font-mono">
                <Terminal className="h-3.5 w-3.5" />
                zsh / bash
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-white/80 hover:bg-white/[0.14] hover:text-white"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-relaxed text-emerald-200/95">
              <code>{current.code}</code>
            </pre>
          </div>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-white/48">{current.note}</p>
        </div>

        {/* Requirements & Truths */}
        <div className="mt-6 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-white/90">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Requirements &amp; Supported Stack
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[11.5px]">
            <div>
              <dt className="text-white/40">Distribution</dt>
              <dd className="mt-0.5 text-white/85">Arch Linux (x86_64 &amp; ARM64)</dd>
            </div>
            <div>
              <dt className="text-white/40">Compositor &amp; Shell</dt>
              <dd className="mt-0.5 text-white/85">
                Hyprland {release.minimumHyprland} · Quickshell {release.minimumQuickshell}
              </dd>
            </div>
            <div>
              <dt className="text-white/40">Languages</dt>
              <dd className="mt-0.5 text-white/85">{release.locales.join(", ")}</dd>
            </div>
            <div>
              <dt className="text-white/40">License</dt>
              <dd className="mt-0.5 text-white/85">{release.license} (Open Source)</dd>
            </div>
          </dl>
        </div>

        {/* Honest Capability Boundaries */}
        <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.015] p-3.5 text-[11.5px] leading-relaxed text-white/50">
          <span className="font-medium text-white/75">Good to know:</span> Bluetooth pairing uses
          Settings or `bluetui` (not the Island toggle), AI chat in Search uses your own API key
          stored locally in your keyring, and coding agent live activities stay 100% local on your
          machine.
        </div>

        {/* Footer Links */}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
          <a
            href="/install/"
            className="inline-flex flex-1 items-center justify-center rounded-full bg-white px-4 py-2.5 text-[12.5px] font-semibold text-black no-underline transition hover:bg-white/90"
          >
            Full Install Guide
          </a>
          <a
            href={release.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-[12.5px] font-medium text-white/85 no-underline transition hover:bg-white/[0.12] hover:text-white"
          >
            GitHub
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
