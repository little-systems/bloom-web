// Bloom's kitty, live: styled from Bloom's own kitty/bloom.conf (colours,
// 0.65 background opacity, 8 px padding), its oh-my-posh prompt
// (bloom.omp.json: the blue path pill, then ❯) and its fastfetch layout,
// with generic values in place of the render VM's hardware.
import { useEffect, useState } from "react";
import { COMPOSITOR_BLUR } from "./motion";

/** kitty/bloom.conf */
const KITTY = {
  foreground: "#e6e7eb",
  background: "rgba(17, 18, 22, 0.65)",
  blue: "#5aa9ff",
  colors: ["#1c1d22", "#ff6b6b", "#5fd38d", "#f7c35f", "#5aa9ff", "#c792ea", "#4fd1c5", "#c9cbd3"],
  padding: 8,
};
/** Hyprland's window rounding (hypr/desktop.lua decoration.rounding). */
const ROUNDING = 18;
const MONO = '"JetBrains Mono", "JetBrainsMono Nerd Font", ui-monospace, SFMono-Regular, Menlo, monospace';

/** fastfetch.jsonc's modules, with values that hold on any Arch machine. */
const FETCH: [string, string][] = [
  ["System", "Arch Linux"],
  ["Desktop", "Hyprland with Bloom"],
  ["Shell", "bash"],
  ["Terminal", "kitty"],
];

function Prompt({ path }: { path: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-2" style={{ background: "#007aff", color: "#fff" }}>
      {path}
    </span>
  );
}

/** Types `command` out, as if at Bloom's prompt. */
function useTyped(command: string) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(command);
      return;
    }
    setShown("");
    let i = 0;
    const id = window.setInterval(() => {
      i += 2;
      setShown(command.slice(0, i));
      if (i >= command.length) window.clearInterval(id);
    }, 16);
    return () => window.clearInterval(id);
  }, [command]);
  return shown;
}

export function LiveTerminal({ command }: { command: string }) {
  const typed = useTyped(command);
  const lines = typed.split("\n");
  return (
    <div
      className="w-full overflow-hidden"
      style={{
        ...COMPOSITOR_BLUR,
        borderRadius: ROUNDING,
        background: KITTY.background,
        color: KITTY.foreground,
        padding: KITTY.padding + 10,
        fontFamily: MONO,
        fontSize: 12.5,
        lineHeight: 1.6,
        boxShadow: "0 2px 20px rgba(0,0,0,0.13)",
      }}
    >
      <div className="flex items-start gap-6">
        <img src="/brand/bloom-logo.png" alt="" width={88} height={88} className="hidden shrink-0 sm:block" style={{ marginTop: 4 }} />
        <div className="min-w-0">
          <div style={{ color: "#fff" }}>bloom@arch</div>
          <div>Bloom for Linux</div>
          <div className="mt-[1.6em]">
            {FETCH.map(([key, value]) => (
              <div key={key} className="flex">
                <span style={{ color: KITTY.blue, width: "10ch", flex: "none" }}>{key}</span>
                <span className="truncate">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-[0.8em] flex gap-[0.6ch]" aria-hidden="true">
            {KITTY.colors.map((c) => (
              <span key={c} style={{ color: c }}>●</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Prompt path="~" />
      </div>
      <pre className="m-0 overflow-x-auto whitespace-pre" style={{ fontFamily: "inherit" }}>
        {lines.map((line, i) => (
          <div key={i}>
            <span style={{ color: "#007aff" }}>❯ </span>
            {line}
            {i === lines.length - 1 ? <span className="bloom-caret" aria-hidden="true" /> : null}
          </div>
        ))}
      </pre>
    </div>
  );
}
