// Bloom's launcher, live: LauncherView.qml ported to React, running the
// shell's own launcher.js (prefixes, parse, rank, spotlight, calc, emoji and
// clipboard rows) over the render's demo data.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import * as Logic from "../vendor/bloom-shell/modules/launcher/launcher.js";
import * as Tokens from "../vendor/bloom-shell/common/tokens.js";
import desktop from "../data/bloom-demo/desktop.json";
import cliphist from "../data/bloom-demo/cliphist-list.txt?raw";
import { Icon } from "./kit";
import { COMPOSITOR_BLUR, accentAlpha, spring } from "./motion";
import { t } from "./strings";

const L = Tokens.launcher;
const ROW = Tokens.dock.popup.row;
const POPUP = Tokens.dock.popup;

type Row = {
  id: string;
  name: string;
  sub?: string;
  icon?: string;
  glyph?: string;
  symbol?: string;
  swatch?: string;
  action?: { kind: string; value: string };
};

const APPS = desktop.launcherApps.map((a) => ({ ...a, icon: `/live/${a.icon.replace(/^assets\//, "")}` }));
const CLIPS = Logic.clipEntries(cliphist);
const translate = (key: string, params?: Record<string, string | number>) => t(key, params);

/* qalc stands in for the shell's calculator. The site evaluates plain
   arithmetic with this small parser instead: numbers, + - * / % ^ and
   brackets, never eval. */
function calculate(expr: string): string {
  const src = expr.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  let i = 0;
  const peek = () => src[i];
  function number(): number {
    const m = /^\d*\.?\d+(?:e[+-]?\d+)?/i.exec(src.slice(i));
    if (!m) throw new Error("number");
    i += m[0].length;
    return Number(m[0]);
  }
  function atom(): number {
    if (peek() === "-") { i++; return -atom(); }
    if (peek() === "+") { i++; return atom(); }
    if (peek() === "(") {
      i++;
      const v = sum();
      if (peek() !== ")") throw new Error("bracket");
      i++;
      return v;
    }
    return number();
  }
  function power(): number {
    const base = atom();
    if (peek() === "^") { i++; return base ** power(); }
    return base;
  }
  function product(): number {
    let v = power();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = src[i++];
      const r = power();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function sum(): number {
    let v = product();
    while (peek() === "+" || peek() === "-") {
      const op = src[i++];
      const r = product();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  try {
    if (!src) return "";
    const v = sum();
    if (i !== src.length || !Number.isFinite(v)) return "";
    return String(Number(v.toPrecision(10)));
  } catch {
    return "";
  }
}

/** What the Launcher service (services/Launcher.qml _refresh) shows for a query. */
function resultsFor(text: string): Row[] {
  const q = Logic.parse(text);
  if (q.mode === "apps" && q.term === "")
    return Logic.rank(APPS, "").slice(0, 50).map((a: (typeof APPS)[number]) => ({
      id: a.id, name: a.name, sub: "", icon: a.icon, glyph: "", action: { kind: "app", value: a.id },
    }));
  if (q.mode === "apps") return Logic.spotlight(q.term, APPS, [], [], "/home/bloom", translate);
  if (q.mode === "emoji") return Logic.emoji(q.term);
  if (q.mode === "command") return Logic.commandRow(q.term, translate);
  if (q.mode === "web") return Logic.webRow(q.term, translate);
  if (q.mode === "calc") return Logic.calcRow(q.term, calculate(q.term), translate);
  if (q.mode === "clipboard")
    return Logic.filterClips(CLIPS, q.term).slice(0, 50).map((e: unknown) => Logic.clipRow(e, {}, translate));
  // Actions are the user's own scripts and AI is a chat: the site has neither.
  return [];
}

function RowIcon({ row }: { row: Row }) {
  const box = { width: ROW.icon, height: ROW.icon, borderRadius: ROW.iconRadius };
  const emoji = row.glyph && row.id === row.glyph;
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden"
      style={{ ...box, background: row.swatch || "var(--bloom-group-bg)" }}
    >
      {row.icon ? (
        <img src={row.icon} alt="" className="h-full w-full object-contain" />
      ) : row.symbol ? (
        <Icon name={row.symbol} size={16} color="var(--bloom-text-muted)" />
      ) : row.swatch ? null : (
        <span
          style={{
            fontWeight: 600,
            fontSize: row.glyph ? 18 : ROW.initial,
            color: emoji ? "white" : "var(--bloom-text-muted)",
          }}
        >
          {row.glyph || row.name.slice(0, 1)}
        </span>
      )}
    </span>
  );
}

export function LiveLauncher({ query, onQuery }: { query: string; onQuery: (q: string) => void }) {
  const results = useMemo(() => resultsFor(query), [query]);
  const [selected, setSelected] = useState(0);
  const [copied, setCopied] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => setSelected(0), [results]);
  useEffect(() => {
    const list = listRef.current;
    const row = list?.children[selected] as HTMLElement | undefined;
    if (!list || !row) return;
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
  }, [results, selected]);

  const barHeight = L.field.height + 2 * L.padding;
  const listHeight = Math.min(L.maxRows * ROW.height, results.length * ROW.height);
  const height = barHeight + (results.length ? L.gap + listHeight : 0);

  function choose(row: Row | undefined) {
    const a = row?.action;
    if (!a || (a.kind !== "copy" && a.kind !== "clip")) return;
    const value = a.kind === "clip" ? row.name : a.value;
    navigator.clipboard?.writeText(value).then(() => setCopied(value), () => {});
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    const n = results.length;
    if (e.key === "ArrowDown") {
      if (n) setSelected((s) => (s + 1) % n);
    } else if (e.key === "ArrowUp") {
      if (n) setSelected((s) => (s - 1 + n) % n);
    } else if (e.key === "Enter") choose(results[selected]);
    else if (e.key === "Escape") onQuery("");
    else return;
    e.preventDefault();
  }

  return (
    <div className="bloom-live" style={{ width: L.width, maxWidth: "100%" }}>
      <motion.div
        className="relative overflow-hidden"
        initial={false}
        animate={{ height }}
        transition={spring(L.height)}
        style={{
          ...COMPOSITOR_BLUR,
          borderRadius: L.radius,
          background: "var(--bloom-bg-expanded)",
          border: "1px solid var(--bloom-border)",
          boxShadow: `0 12px ${POPUP.shadow.blur}px rgba(0, 0, 0, ${POPUP.shadow.alpha})`,
        }}
      >
        <label
          className="flex items-center"
          style={{
            margin: L.padding,
            height: L.field.height,
            borderRadius: L.field.radius,
            background: "var(--bloom-group-bg)",
            paddingInline: L.field.paddingH,
            gap: L.field.gap,
          }}
        >
          <Icon name="search" size={L.field.icon} color="var(--bloom-text-muted)" />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={onKey}
            role="combobox"
            aria-label="Bloom launcher"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-activedescendant={results[selected] ? `${listId}-${selected}` : undefined}
            placeholder={t("linux.launcher.searchAnythingOrForMore")}
            spellCheck={false}
            autoComplete="off"
            className="w-full min-w-0 border-0 bg-transparent p-0 outline-none placeholder:text-[var(--bloom-text-muted)]"
            style={{ fontSize: L.field.size, color: "var(--bloom-text)", caretColor: "var(--bloom-text)" }}
          />
        </label>

        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Results"
          className="relative overflow-y-auto"
          style={{ marginInline: L.padding, marginTop: L.gap - L.padding, height: listHeight, scrollbarWidth: "none" }}
        >
          {results.map((row, index) => {
            const on = index === selected;
            return (
              <div
                key={row.id + index}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={on}
                onMouseEnter={() => setSelected(index)}
                onClick={() => choose(row)}
                className="flex cursor-pointer items-center"
                style={{
                  height: ROW.height,
                  borderRadius: ROW.radius,
                  paddingInline: ROW.paddingH,
                  gap: ROW.gap,
                  background: on ? accentAlpha(POPUP.selectedAlpha) : "transparent",
                  boxShadow: on ? `inset 0 0 0 1px ${accentAlpha(POPUP.selectedEdgeAlpha)}` : "none",
                }}
              >
                <RowIcon row={row} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate" style={{ fontSize: ROW.name, fontWeight: 500 }}>
                    {row.name}
                  </span>
                  {row.sub ? (
                    <span className="truncate" style={{ fontSize: L.sub, color: "var(--bloom-text-muted)" }}>
                      {row.sub}
                    </span>
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
      <p className="sr-only" aria-live="polite">
        {copied ? `Copied ${copied}` : ""}
      </p>
    </div>
  );
}
