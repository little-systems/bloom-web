// Bloom's Island (the notch), live: NotchView.qml and its panels ported to
// React. Sizes, springs and colours come from the shell's tokens; the outline
// is the shell's own edge contour; music, agents, Bluetooth, Wi-Fi, devices
// and the calendar run the shell's own parsers and rules over the render's
// demo data.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useSpring, useTransform } from "framer-motion";
import * as Tokens from "../vendor/bloom-shell/common/tokens.js";
import * as Edge from "../vendor/bloom-shell/common/edge.js";
import * as Notch from "../vendor/bloom-shell/modules/notch/notch.js";
import * as Music from "../vendor/bloom-shell/modules/notch/music.js";
import * as Panels from "../vendor/bloom-shell/modules/notch/panels.js";
import * as Calendar from "../vendor/bloom-shell/modules/notch/calendar.js";
import * as Agents from "../vendor/bloom-shell/services/agents.js";
import * as Bluetooth from "../vendor/bloom-shell/services/bluetooth.js";
import * as Network from "../vendor/bloom-shell/services/network.js";
import * as Devices from "../vendor/bloom-shell/services/devices.js";
import * as Osd from "../vendor/bloom-shell/modules/osd/osd.js";
import media from "../data/bloom-demo/media.json";
import desktop from "../data/bloom-demo/desktop.json";
import agentEvents from "../data/bloom-demo/agent-events.json";
import bluez from "../data/bloom-demo/bluez-managed-objects.json?raw";
import nmStatus from "../data/bloom-demo/nmcli-general-status.txt?raw";
import nmList from "../data/bloom-demo/nmcli-wifi-list.txt?raw";
import nmSaved from "../data/bloom-demo/nmcli-saved.txt?raw";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Icon } from "./kit";
import { COMPOSITOR_BLUR, spring } from "./motion";
import { t } from "./strings";

const S = Tokens.sizes;
const SP = Tokens.springs;
const CC = Tokens.cc;
const QP = Tokens.qp;
const BH = Tokens.bh;
const FLARE = Tokens.edge.flareSize;
const TEXT = "var(--bloom-text)";
const MUTED = "var(--bloom-text-muted)";
const GROUP = "var(--bloom-group-bg)";
const BORDER = "var(--bloom-border)";
/** The pill's own colour, opaque, for text drawn on white controls. */
const SOLID = "#000";

/* ---------- demo state, through the shell's own parsers ---------- */

const BT = Bluetooth.managed(bluez);
const WIFI_STATUS = Network.status(nmStatus);
const NETWORKS: { ssid: string; signal: number; security: string; connected: boolean; saved: boolean }[] =
  Network.wifiList(nmList, Network.savedNames(nmSaved));
const BRIGHTNESS = (Osd.parseBrightness(desktop.brightnessctl)?.percent ?? 72) as number;
const DEVICE_GROUPS: { key: string; entries: DeviceEntry[] }[] = Devices.groupDevices(
  Devices.entries(null, BT.devices, [], {}),
  20,
);
const ART = "/live/demo-album-art.png";

type DeviceEntry = {
  id: string;
  name: string;
  kind: string;
  art: string | null;
  level: number | null;
  charging: boolean;
  buds: { left?: { level: number; charging: boolean }; right?: { level: number; charging: boolean }; case?: { level: number; charging: boolean } } | null;
};

type AgentSession = { agent: string; kind: string; activity?: string; started?: number; received: number };

function agentSessions(): AgentSession[] {
  let state = Agents.EMPTY;
  let now = Date.now();
  for (const e of agentEvents) {
    const alert = Agents.parse(JSON.stringify({ ...e, at: now }));
    state = Agents.reduce(state, { type: "receive", alert: { ...alert, received: now }, now });
    now += 10;
  }
  return Agents.sessions(state.entries);
}

/* ---------- the views ---------- */

export type IslandView =
  | "status"
  | "music-live"
  | "agents"
  | "music"
  | "command-center"
  | "calendar"
  | "devices"
  | "wifi"
  | "bluetooth";

const TOOL_PANELS = Panels.available({}) as string[]; // calendar, command-center, devices (System is off by default)
const isPanel = (v: IslandView) => Panels.size(v, 5, 0, 0) !== null;

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

/** Text width in Bloom Inter, as the shell measures implicitWidth. */
function measure(text: string, px: number, weight = 500) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * px * 0.55;
  ctx.font = `${weight} ${px}px "Bloom Inter", system-ui, sans-serif`;
  return ctx.measureText(text).width;
}

/* ---------- small controls ---------- */

function Clock({ now, arrows, onStep }: { now: Date; arrows?: boolean; onStep?: (d: number) => void }) {
  const text = Notch.clockText(now, false);
  const T = Tokens.type.clock;
  const arrow = (forward: boolean) => (
    <button
      type="button"
      aria-label={forward ? "Next panel" : "Previous panel"}
      onClick={() => onStep?.(forward ? 1 : -1)}
      className="flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-[var(--bloom-text-muted)] transition-colors hover:text-[var(--bloom-text)]"
      style={{
        width: Tokens.panelArrow.size,
        height: Tokens.panelArrow.size,
        opacity: arrows ? 1 : 0,
        pointerEvents: arrows ? "auto" : "none",
      }}
    >
      <Icon name={forward ? "chevron-right" : "chevron-left"} size={Tokens.panelArrow.glyph} />
    </button>
  );
  return (
    <div className="flex items-center justify-center" style={{ height: Tokens.clock.box.height, gap: Tokens.panelArrow.gap }}>
      {arrow(false)}
      <span
        style={{ minWidth: Tokens.clock.box.minWidth, whiteSpace: "nowrap", textAlign: "center", fontSize: T.size, fontWeight: T.weight, letterSpacing: T.tracking, fontVariantNumeric: "tabular-nums" }}
      >
        {text}
      </span>
      {arrow(true)}
    </div>
  );
}

/** Visualizer.qml: five bars on the visualizerBar spring. Cava's levels are simulated on the site. */
function Visualizer({ playing, height }: { playing: boolean; height: number }) {
  const V = Tokens.music.visualizer;
  const [levels, setLevels] = useState<number[]>(() => Array(V.bars).fill(V.idleLevel));
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setLevels((l) => l.map(() => 0.25 + Math.random() * 0.75)), 120);
    return () => window.clearInterval(id);
  }, [playing, V.bars]);
  return (
    <span className="flex items-center" style={{ gap: V.gap, height }} aria-hidden="true">
      {levels.map((level, i) => (
        <motion.span
          key={i}
          style={{ width: V.barWidth, height, borderRadius: 2, background: "currentColor", originY: 0.5 }}
          animate={{ scaleY: Music.barScale(playing, level), opacity: playing ? 0.95 : 0.5 }}
          transition={spring(SP.visualizerBar)}
        />
      ))}
    </span>
  );
}

function Art({ size, radius }: { size: number; radius: number }) {
  return <img src={ART} alt="" width={size} height={size} style={{ width: size, height: size, borderRadius: radius, objectFit: "cover" }} />;
}

/* ---------- the closed pill and its live activities ---------- */

function StatusRow({ now }: { now: Date }) {
  return (
    <div className="flex h-full items-center justify-center">
      <Clock now={now} />
    </div>
  );
}

function MusicActivity({ now, playing, onOpen }: { now: Date; playing: boolean; onOpen: () => void }) {
  const A = Tokens.music.collapsedArt;
  return (
    <div className="relative flex h-full items-center justify-between" style={{ paddingInline: S.padding }}>
      <Visualizer playing={playing} height={Tokens.music.visualizer.height} />
      <span className="absolute left-1/2 -translate-x-1/2">
        <Clock now={now} />
      </span>
      <button
        type="button"
        aria-label={`Open ${media.title}`}
        onClick={onOpen}
        className="cursor-pointer border-0 bg-transparent p-0"
        style={{ filter: `drop-shadow(0 0 ${A.glow.blur}px rgba(0,122,255,${A.glow.opacity}))` }}
      >
        <Art size={playing ? A.size : A.pausedSize} radius={A.radius} />
      </button>
    </div>
  );
}

function AgentActivity({ session, count, now }: { session: AgentSession; count: number; now: number }) {
  const working = session.kind === "working";
  const label = working ? t(`agentActivity.${session.activity === "checking" ? "working" : session.activity ?? "thinking"}`) : t(`agentActivity.${session.kind}`);
  const ink = working ? "rgba(255,255,255,0.78)" : Agents.kindColor(session.kind, false) || "white";
  const logo = ({ claude: "claude.svg", codex: "codex.svg", opencode: "opencode.svg" } as Record<string, string>)[session.agent] ?? "claude.svg";
  return (
    <div className="flex h-full items-center" style={{ paddingLeft: 12, paddingRight: 16, gap: 8 }}>
      <span className="relative flex shrink-0 items-center justify-center" style={{ width: 28, height: 28, borderRadius: 7 }}>
        <img src={`/agents/${logo}`} alt={(Agents.NAMES as Record<string, string>)[session.agent]} width={20} height={20} />
        {count > 1 ? (
          <span
            className="absolute flex items-center justify-center"
            style={{ right: -4, bottom: 0, height: 14, minWidth: 14, borderRadius: 7, background: "rgba(255,255,255,0.32)", padding: 1 }}
          >
            <span
              className="flex items-center justify-center"
              style={{ height: 12, minWidth: 12, borderRadius: 6, background: SOLID, fontSize: 8, fontWeight: 600, paddingInline: 2 }}
            >
              {count}
            </span>
          </span>
        ) : null}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={session.agent + session.kind}
          className="min-w-0 flex-1 truncate"
          style={{ color: ink, fontSize: 12, fontWeight: 600 }}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15 }}
        >
          {label}
        </motion.span>
      </AnimatePresence>
      <span style={{ minWidth: 34, textAlign: "right", color: MUTED, fontSize: 12, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
        {Agents.formatElapsed(session.started ?? session.received, working ? now : session.received)}
      </span>
    </div>
  );
}

/* ---------- the music player (ClassicPlayer.qml) ---------- */

function MusicPlayer({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  const C = Tokens.music.classic;
  const [volume, setVolume] = useState(desktop.volume);
  const track = useRef<HTMLDivElement>(null);
  const choose = (x: number) => {
    const r = track.current?.getBoundingClientRect();
    if (r) setVolume(Math.max(0, Math.min(1, (x - r.left) / r.width)));
  };
  const skip = (forward: boolean) => (
    <button type="button" aria-label={forward ? "Next track" : "Previous track"} disabled className="flex items-center justify-center border-0 bg-transparent p-0 text-inherit opacity-50">
      {/* The shell draws these with SF Symbols, which can't ship on a public site; Lucide stands in. */}
      {forward ? <SkipForward size={C.skipWidth * 0.75} fill="currentColor" /> : <SkipBack size={C.skipWidth * 0.75} fill="currentColor" />}
    </button>
  );
  return (
    <div className="flex h-full items-center" style={{ gap: C.gap, paddingInline: S.padding }}>
      <span className="shrink-0" style={{ padding: 1, borderRadius: C.artRadius, boxShadow: "0 4px 16px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.1)" }}>
        <Art size={C.art} radius={C.artRadius - 1} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col" style={{ gap: C.columnGap }}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate" style={{ fontSize: Tokens.type.title.size, fontWeight: 600, letterSpacing: Tokens.type.title.tracking }}>
              {media.title}
            </div>
            <div className="truncate" style={{ fontSize: Tokens.type.artist.size, color: MUTED }}>
              {media.artist}
            </div>
          </div>
          <span style={{ opacity: 0.8, marginTop: 4 }}>
            <Visualizer playing={playing} height={C.vizHeight} />
          </span>
        </div>
        <div className="flex items-center justify-center" style={{ gap: C.controlsGap }}>
          {skip(false)}
          <motion.button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            onClick={onToggle}
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.95 }}
            transition={spring(SP.press)}
            className="flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-inherit"
            style={{ width: C.playBox, height: C.playBox }}
          >
            {playing ? <Pause size={C.playIcon} fill="currentColor" strokeWidth={0} /> : <Play size={C.playIcon} fill="currentColor" strokeWidth={0} />}
          </motion.button>
          {skip(true)}
        </div>
        <div className="flex items-center gap-2" style={{ height: C.volumeRow, color: MUTED }}>
          <Icon name="volume" size={12} />
          <div
            ref={track}
            role="slider"
            aria-label="Volume"
            aria-valuenow={Math.round(volume * 100)}
            tabIndex={0}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); choose(e.clientX); }}
            onPointerMove={(e) => e.buttons && choose(e.clientX)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowDown") setVolume((v) => Math.max(0, v - 0.05));
              else if (e.key === "ArrowRight" || e.key === "ArrowUp") setVolume((v) => Math.min(1, v + 0.05));
              else if (e.key === "Home") setVolume(0);
              else if (e.key === "End") setVolume(1);
              else return;
              e.preventDefault();
            }}
            className="relative flex-1 cursor-pointer overflow-hidden"
            style={{ height: C.track, borderRadius: C.track, background: "rgba(255,255,255,0.15)" }}
          >
            <span className="absolute inset-y-0 left-0" style={{ width: `${volume * 100}%`, background: TEXT, borderRadius: C.track }} />
          </div>
          <Icon name="volume-2" size={12} />
        </div>
      </div>
    </div>
  );
}

/* ---------- Command Center (CommandCenterView.qml) ---------- */

function ControlTile({ title, status, icon, active, more, onClick, onMore }: { title: string; status: string; icon: string; active: boolean; more?: boolean; onClick: () => void; onMore?: () => void }) {
  const ink = active ? SOLID : TEXT;
  return (
    <motion.div
      role="button"
      aria-pressed={active}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onClick();
      }}
      whileHover={{ y: CC.tile.hoverLift }}
      whileTap={{ scale: CC.tile.pressScale }}
      transition={{ duration: CC.tile.ms / 1000, ease: CC.easeOut as [number, number, number, number] }}
      className="relative flex cursor-pointer items-center"
      style={{
        height: CC.tile.height,
        borderRadius: CC.tile.height / 2,
        border: `1px solid ${active ? TEXT : BORDER}`,
        background: active ? TEXT : GROUP,
        paddingLeft: CC.tile.padH,
        paddingRight: CC.tile.padH,
        gap: CC.tile.gap,
        color: ink,
      }}
    >
      <span className="flex shrink-0 items-center justify-center" style={{ width: CC.tileIcon.size, height: CC.tileIcon.size, borderRadius: "50%", background: GROUP }}>
        <Icon name={icon} size={CC.tileIcon.glyph} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col" style={{ lineHeight: CC.lineHeight }}>
        <span className="truncate" style={{ fontSize: CC.title, fontWeight: 600 }}>{title}</span>
        <span className="truncate" style={{ fontSize: CC.status, fontWeight: 500, color: active ? SOLID : MUTED }}>{status}</span>
      </span>
      {more ? (
        <button
          type="button"
          aria-label={`${title} settings`}
          onClick={(e) => { e.stopPropagation(); onMore?.(); }}
          className="flex shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-inherit"
          style={{ width: CC.more.size, height: CC.more.size, borderRadius: CC.more.radius, opacity: CC.more.opacity }}
        >
          <Icon name="chevron-right" size={CC.more.glyph} />
        </button>
      ) : null}
    </motion.div>
  );
}

function RoundButton({ icon, label, active, onClick, glyph = CC.round.glyph }: { icon: string; label: string; active?: boolean; onClick?: () => void; glyph?: number }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={!onClick}
      onClick={onClick}
      whileHover={onClick ? { y: CC.round.hoverLift } : undefined}
      whileTap={onClick ? { scale: CC.round.pressScale } : undefined}
      transition={{ duration: CC.round.ms / 1000, ease: CC.easeOut as [number, number, number, number] }}
      className="flex cursor-pointer items-center justify-center p-0 disabled:cursor-default disabled:opacity-50"
      style={{
        width: CC.round.size,
        height: CC.round.size,
        borderRadius: "50%",
        border: `1px solid ${active ? TEXT : BORDER}`,
        background: active ? TEXT : GROUP,
        color: active ? SOLID : MUTED,
        boxShadow: active ? `0 2px 8px ${BORDER}` : "none",
      }}
    >
      <Icon name={icon} size={glyph} />
    </motion.button>
  );
}

function CcSlider({ label, icon, value, onChange }: { label: string; icon: string; value: number; onChange: (v: number) => void }) {
  const L = CC.sliders;
  const track = useRef<HTMLDivElement>(null);
  const choose = (x: number) => {
    const r = track.current?.getBoundingClientRect();
    if (r) onChange(Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100) / 100);
  };
  return (
    <div className="group flex items-center" style={{ height: L.rowHeight, gap: L.rowGap }}>
      <span className="flex shrink-0 items-center" style={{ width: L.label, gap: L.labelGap }}>
        <span className="flex items-center justify-center" style={{ width: L.toggle, height: L.toggle, color: MUTED, opacity: L.glyphOpacity }}>
          <Icon name={icon} size={L.glyph} />
        </span>
        <span style={{ fontSize: L.text, fontWeight: 600, color: MUTED }}>{label}</span>
      </span>
      <div
        ref={track}
        role="slider"
        aria-label={label}
        aria-valuenow={Math.round(value * 100)}
        tabIndex={0}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); choose(e.clientX); }}
        onPointerMove={(e) => e.buttons && choose(e.clientX)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onChange(Math.min(1, value + 0.05));
          else if (e.key === "ArrowLeft") onChange(Math.max(0, value - 0.05));
        }}
        className="relative flex-1 cursor-pointer overflow-hidden bg-[var(--bloom-group-bg)] group-hover:bg-[var(--bloom-border)]"
        style={{ height: L.track, borderRadius: L.trackRadius }}
      >
        <span className="absolute inset-y-0 left-0" style={{ width: `${value * 100}%`, background: TEXT, borderRadius: L.trackRadius, transition: "width 50ms" }} />
      </div>
      <span className="text-[var(--bloom-text-muted)] group-hover:text-[var(--bloom-text)]" style={{ width: L.percent, textAlign: "right", fontSize: L.text, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
        {Math.round(value * 100)}%
      </span>
    </div>
  );
}

function CommandCenter({ onOpen }: { onOpen: (v: IslandView) => void }) {
  const [wifi, setWifi] = useState(WIFI_STATUS.wifiEnabled as boolean);
  const [bt, setBt] = useState(BT.powered as boolean);
  const [dock, setDock] = useState("fixed");
  const [notch, setNotch] = useState("fixed");
  const [dnd, setDnd] = useState(false);
  const [saver, setSaver] = useState(false);
  const [volume, setVolume] = useState(desktop.volume);
  const [brightness, setBrightness] = useState(BRIGHTNESS / 100);
  const connected = BT.devices.filter((d: { connected: boolean }) => d.connected).map((d: { name: string }) => d.name);
  const ssid = NETWORKS.find((n) => n.connected)?.ssid ?? "";
  const modes = ["fixed", "smart", "peek"];
  const next = (m: string) => modes[(modes.indexOf(m) + 1) % modes.length];
  const mode = (m: string) => t(`common.behavior.${m}`);
  const volumeIcon = volume === 0 ? "volume-x" : volume < 0.33 ? "volume" : volume < 0.67 ? "volume-1" : "volume-2";
  const brightnessIcon = brightness < 0.34 ? "sun-dim" : brightness < 0.67 ? "sun-medium" : "sun";

  return (
    <div className="flex h-full flex-col justify-between" style={{ paddingBlock: CC.padding.v }}>
      <div className="grid grid-cols-2" style={{ columnGap: CC.grid.gap, rowGap: CC.grid.height - CC.tile.height * 2 }}>
        <ControlTile title={t("notch.commandCenter.wifi")} icon="bloom-wifi" active={wifi} more onClick={() => setWifi((v) => !v)} onMore={() => onOpen("wifi")}
          status={!wifi ? t("notch.commandCenter.off") : ssid || t("notch.commandCenter.connected")} />
        <ControlTile title={t("notch.commandCenter.dockMode")} icon="bloom-dock" active={dock === "fixed"} status={mode(dock)} onClick={() => setDock(next)} />
        <ControlTile title={t("notch.commandCenter.bluetooth")} icon="bloom-bluetooth" active={bt} more onClick={() => setBt((v) => !v)} onMore={() => onOpen("bluetooth")}
          status={!bt ? t("notch.commandCenter.off") : connected.length === 1 ? connected[0] : connected.length > 1 ? t("ui.app.connectedCount", { count: connected.length }) : t("notch.commandCenter.on")} />
        <ControlTile title={t("notch.commandCenter.notchMode")} icon="bloom-notch" active={notch === "fixed"} status={mode(notch)} onClick={() => setNotch(next)} />
      </div>
      <div className="flex justify-between" style={{ paddingInline: CC.round.sidePad }}>
        <RoundButton icon="bloom-moon" glyph={18} label={t("notch.commandCenter.focusDnd", { state: t(dnd ? "notch.commandCenter.on" : "notch.commandCenter.off") })} active={dnd} onClick={() => setDnd((v) => !v)} />
        <RoundButton icon="bloom-battery-saver" glyph={18} label={t("notch.commandCenter.energySaver", { state: t(saver ? "notch.commandCenter.on" : "notch.commandCenter.off") })} active={saver} onClick={() => setSaver((v) => !v)} />
        <RoundButton icon="bloom-reload" label={t("notch.commandCenter.restartBloom")} />
        <RoundButton icon="activity" label={t("ui.dock.taskManager")} />
        <RoundButton icon="bloom-settings" label={t("notch.commandCenter.bloomSettings")} />
        <RoundButton icon="power" label={t("linux.session.sessionPower")} />
      </div>
      <div className="flex flex-col" style={{ gap: CC.sliders.gap }}>
        <CcSlider label={t("notch.commandCenter.volume")} icon={volumeIcon} value={volume} onChange={setVolume} />
        <CcSlider label={t("notch.commandCenter.brightness")} icon={brightnessIcon} value={brightness} onChange={setBrightness} />
      </div>
    </div>
  );
}

/* ---------- Wi-Fi and Bluetooth (WifiView / BluetoothView, qp/*) ---------- */

function QpSwitch({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  const W = QP.switch;
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onToggle} className="relative cursor-pointer border-0 p-0"
      style={{ marginLeft: W.margin, width: W.width, height: W.height, borderRadius: W.radius, background: checked ? TEXT : GROUP, transition: `background ${W.ms}ms` }}>
      <span className="absolute" style={{ top: W.inset, left: W.inset + (checked ? W.travel : 0), width: W.knob, height: W.knob, borderRadius: "50%", background: checked ? SOLID : MUTED, transition: `left ${W.ms}ms` }} />
    </button>
  );
}

function QpHeader({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) {
  const B = QP.iconButton;
  return (
    <div className="flex items-center" style={{ height: B.size, gap: QP.header.gap }}>
      <button type="button" aria-label="Back" onClick={onBack} className="flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-inherit hover:bg-[var(--bloom-group-bg)]"
        style={{ width: B.size, height: B.size, borderRadius: B.radius }}>
        <Icon name="chevron-left" size={B.glyph} />
      </button>
      <span className="flex-1 truncate" style={{ fontSize: QP.header.title, fontWeight: 600 }}>{title}</span>
      <span className="flex items-center" style={{ gap: QP.header.gap }}>{children}</span>
    </div>
  );
}

function QpRow({ icon, name, sub, badge, active }: { icon: string; name: string; sub: string; badge?: string; active?: boolean }) {
  const R = QP.row;
  return (
    <div className="flex cursor-pointer items-center hover:bg-[var(--bloom-group-bg)]" style={{ borderRadius: R.radius, padding: `${R.padV}px ${R.padH}px`, gap: R.gap }}>
      <span className="flex shrink-0 items-center justify-center" style={{ width: R.icon, height: R.icon, borderRadius: "50%", background: active ? TEXT : GROUP, color: active ? SOLID : TEXT }}>
        <Icon name={icon} size={R.glyph} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col" style={{ lineHeight: R.lineHeight }}>
        <span className="truncate" style={{ fontSize: QP.text, fontWeight: 600 }}>{name}</span>
        <span className="truncate" style={{ fontSize: R.sub, color: MUTED }}>{sub}</span>
      </span>
      {badge ? <Icon name={badge} size={R.badge} color={MUTED} /> : null}
    </div>
  );
}

function WifiPanel({ onBack }: { onBack: () => void }) {
  const [on, setOn] = useState(WIFI_STATUS.wifiEnabled as boolean);
  const status = (n: (typeof NETWORKS)[number]) =>
    n.connected ? t("notch.commandCenter.connected") : n.saved ? t("ui.wifiPanel.saved") : n.security === "open" ? t("ui.dock.open") : t("ui.wifiPanel.secured");
  const signal = (s: number) => (s >= 75 ? "wifi" : s >= 50 ? "wifi-high" : s >= 25 ? "wifi-low" : "wifi-zero");
  return (
    <div className="flex h-full flex-col" style={{ padding: `${QP.padding.top}px 0 ${QP.padding.bottom}px`, gap: QP.gap }}>
      <QpHeader title={t("notch.commandCenter.wifi")} onBack={onBack}>
        <QpSwitch checked={on} onToggle={() => setOn((v) => !v)} label={t("notch.commandCenter.wifi")} />
      </QpHeader>
      <div className="flex flex-col overflow-y-auto" style={{ gap: QP.list.gap, scrollbarWidth: "none", opacity: on ? 1 : 0.4 }}>
        {NETWORKS.map((n) => (
          <QpRow key={n.ssid} icon={signal(n.signal)} name={n.ssid} sub={status(n)} badge={n.security !== "open" ? "lock" : ""} active={n.connected} />
        ))}
      </div>
    </div>
  );
}

function BluetoothPanel({ onBack }: { onBack: () => void }) {
  const [on, setOn] = useState(BT.powered as boolean);
  const kindIcon = (k: string) => ({ audio: "headphones", phone: "smartphone", computer: "laptop", keyboard: "keyboard", mouse: "mouse", gamepad: "gamepad-2", wearable: "watch" } as Record<string, string>)[k] ?? "bluetooth";
  const status = (d: { connected: boolean; battery: number | null }) =>
    !d.connected ? t("notch.commandCenter.notConnected") : d.battery != null ? t("ui.bluetoothPanel.connectedValue1", { value1: d.battery }) : t("notch.commandCenter.connected");
  return (
    <div className="flex h-full flex-col" style={{ padding: `${QP.padding.top}px 0 ${QP.padding.bottom}px`, gap: QP.gap }}>
      <QpHeader title={t("notch.commandCenter.bluetooth")} onBack={onBack}>
        <QpIconButtonPlus />
        <QpSwitch checked={on} onToggle={() => setOn((v) => !v)} label={t("notch.commandCenter.bluetooth")} />
      </QpHeader>
      <div className="flex flex-col overflow-y-auto" style={{ gap: QP.list.gap, scrollbarWidth: "none", opacity: on ? 1 : 0.4 }}>
        {BT.devices.map((d: { path: string; name: string; kind: string; connected: boolean; battery: number | null }) => (
          <QpRow key={d.path} icon={kindIcon(d.kind)} name={d.name} sub={status(d)} active={d.connected} />
        ))}
      </div>
    </div>
  );
}

function QpIconButtonPlus() {
  const B = QP.iconButton;
  return (
    <span className="flex items-center justify-center" style={{ width: B.size, height: B.size, borderRadius: B.radius, color: MUTED }} aria-hidden="true">
      <Icon name="plus" size={B.glyph} />
    </span>
  );
}

/* ---------- Connected devices (DevicesView.qml) ---------- */

const DEVICE_TITLES: Record<string, string> = {
  low: "ui.connectedDevices.needsCharging", pc: "ui.connectedDevices.thisPc", audio: "ui.connectedDevices.audio",
  phone: "ui.connectedDevices.phoneWatch", accessories: "ui.connectedDevices.accessories", usb: "ui.connectedDevices.drivesCameras", other: "ui.connectedDevices.other",
};

function deviceParts(e: DeviceEntry) {
  if (e.buds) {
    const out: { label: string; part: { level: number; charging: boolean } }[] = [];
    if (e.buds.left) out.push({ label: "L", part: e.buds.left });
    if (e.buds.right) out.push({ label: "R", part: e.buds.right });
    if (e.buds.case) out.push({ label: t("ui.app.case"), part: e.buds.case });
    return out;
  }
  return e.level !== null ? [{ label: "", part: { level: e.level, charging: e.charging } }] : [];
}

const DEVICE_ROW = BH.row.padV * 2 + Math.max(BH.art, QP.text * QP.row.lineHeight + QP.row.sub * QP.row.lineHeight);
const DEVICE_TITLE = Math.ceil(BH.groupTitle.text * 1.2) + 2;
const DEVICES_LIST = DEVICE_GROUPS.reduce((h, g, i) => h + (i ? BH.groupGap : 0) + DEVICE_TITLE + (2 + DEVICE_ROW) * g.entries.length, 0);
/** DevicesView panelHeight: Bloom's measureContent. */
const DEVICES_HEIGHT = 36 + QP.padding.top + BH.titleIcon + QP.gap + DEVICES_LIST + QP.padding.bottom;

function DevicesPanel() {
  const M = BH.meters;
  return (
    <div className="flex h-full flex-col" style={{ paddingTop: QP.padding.top, gap: QP.gap }}>
      <div className="flex items-center" style={{ gap: QP.header.gap + 4 }}>
        <span className="flex items-center justify-center" style={{ width: BH.titleIcon, height: BH.titleIcon, borderRadius: "50%", background: GROUP }}>
          <Icon name="bluetooth" size={QP.row.glyph} />
        </span>
        <span style={{ fontSize: QP.header.title, fontWeight: 600 }}>{t("ui.connectedDevicesPanel.connectedDevices")}</span>
      </div>
      <div className="flex flex-col overflow-y-auto" style={{ gap: BH.groupGap, scrollbarWidth: "none" }}>
        {DEVICE_GROUPS.map((g) => (
          <div key={g.key} className="flex flex-col" style={{ gap: 2 }}>
            <span style={{ paddingInline: BH.groupTitle.padH, fontSize: BH.groupTitle.text, fontWeight: 600, letterSpacing: BH.groupTitle.tracking, color: g.key === "low" ? BH.red : MUTED, textTransform: "uppercase" }}>
              {t(DEVICE_TITLES[g.key])}
            </span>
            {g.entries.map((e) => (
              <div key={e.id} className="flex items-center hover:bg-[var(--bloom-group-bg)]" style={{ height: DEVICE_ROW, borderRadius: BH.row.radius, paddingInline: BH.row.padH, gap: BH.row.gap }}>
                <img src={`/devices/${e.art || "device"}.png`} alt="" width={BH.art} height={BH.art} style={{ objectFit: "contain" }} />
                <span className="flex min-w-0 flex-1 flex-col" style={{ lineHeight: QP.row.lineHeight }}>
                  <span className="truncate" style={{ fontSize: QP.text, fontWeight: 600 }}>{e.name}</span>
                  <span className="truncate" style={{ fontSize: QP.row.sub, color: MUTED }}>
                    {e.buds ? t("ui.connectedDevicesPanel.eachBudAndTheCase") : t("notch.commandCenter.connected")}
                  </span>
                </span>
                <span className="flex" style={{ gap: M.gap }}>
                  {deviceParts(e).map((p) => {
                    const low = !p.part.charging && p.part.level <= 20;
                    return (
                      <span key={p.label} className="flex flex-col" style={{ width: M.width, gap: M.gapV }}>
                        <span className="flex items-baseline justify-end" style={{ gap: 2 }}>
                          {p.label ? <span style={{ fontSize: M.label, color: MUTED, paddingRight: 2 }}>{p.label}</span> : null}
                          <span style={{ fontSize: M.value, fontWeight: 600, color: low ? BH.red : TEXT, fontVariantNumeric: "tabular-nums" }}>{p.part.level}%</span>
                        </span>
                        <span className="overflow-hidden" style={{ height: M.bar, borderRadius: M.barRadius, background: `rgba(255,255,255,${M.track})` }}>
                          <span className="block h-full" style={{ width: `${p.part.level}%`, background: low ? BH.red : BH.green, borderRadius: M.barRadius }} />
                        </span>
                      </span>
                    );
                  })}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Calendar and focus timer (CalendarView.qml) ---------- */

function CalendarPanel({ year, month, onMonth }: { year: number; month: number; onMonth: (y: number, m: number) => void }) {
  const C = Tokens.calendar;
  const T = Tokens.timer;
  const today = new Date();
  const grid: { day: number; inMonth: boolean }[] = Calendar.monthGrid(year, month, false);
  const heading = new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const [duration, setDuration] = useState(25 * 60);
  // CalendarState: remaining is 0 until the timer starts, as in the shell.
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((r) => {
        if (r > 1) return r - 1;
        setRunning(false);
        setFinished(true);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const clock: string = Calendar.clockText(remaining > 0 ? remaining : duration);
  const statusText: string = Calendar.status({ editing: false, finished, running, remaining }, new Date(), false);
  const primary = () => {
    setFinished(false);
    if (running) setRunning(false);
    else {
      if (remaining === 0) setRemaining(duration);
      setRunning(true);
    }
  };
  const reset = () => { setRunning(false); setFinished(false); setRemaining(0); };
  const step = (by: number) => {
    const next = Calendar.shiftMonth(year, month, by);
    if (next) onMonth(next.year, next.month);
  };

  return (
    <div className="grid h-full" style={{ gridTemplateColumns: `${C.columns[0]}fr ${C.columns[1]}fr`, gap: C.gap, padding: `${C.topMargin}px ${C.padding}px ${C.padding}px` }}>
      <div className="flex flex-col">
        <div className="flex items-center justify-between" style={{ height: C.header.height, marginBottom: C.header.below }}>
          <span style={{ fontSize: C.header.heading, fontWeight: 600 }}>{heading}</span>
          <span className="flex" style={{ gap: C.header.gap }}>
            {[-1, 1].map((by) => (
              <button key={by} type="button" aria-label={by < 0 ? "Previous month" : "Next month"} onClick={() => step(by)}
                className="flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-[var(--bloom-text-muted)] hover:bg-[var(--bloom-group-bg)] hover:text-[var(--bloom-text)]"
                style={{ width: C.nav.button, height: C.nav.button, borderRadius: C.header.radius }}>
                <Icon name={by < 0 ? "chevron-left" : "chevron-right"} size={C.header.glyph} />
              </button>
            ))}
          </span>
        </div>
        <div className="grid grid-cols-7" style={{ gap: C.grid.gap }}>
          {days.map((d) => (
            <span key={d} className="text-center" style={{ fontSize: C.dayName.text, opacity: C.dayName.opacity, marginBottom: C.dayName.below }}>{d}</span>
          ))}
          {grid.map((cell, i) => {
            const isToday = cell.inMonth && cell.day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            return (
              <span key={i} className="flex items-center justify-center"
                style={{ height: C.day.height - 2, borderRadius: C.day.radius, fontSize: C.day.text, background: isToday ? TEXT : "transparent", color: isToday ? SOLID : TEXT, fontWeight: isToday ? 600 : 400, visibility: cell.inMonth ? "visible" : "hidden" }}>
                {cell.day}
              </span>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col items-center justify-center" style={{ gap: T.mainGap }}>
        <span style={{ height: T.status.height, fontSize: T.status.text, letterSpacing: T.status.tracking, opacity: T.status.opacity }}>
          {statusText}
        </span>
        <span className="flex items-center" style={{ height: T.digit.height, fontSize: T.digit.text, fontWeight: 600, letterSpacing: T.digit.tracking, fontVariantNumeric: "tabular-nums" }}>
          {clock.split(":").map((part, i) => (
            <span key={i} className="flex items-center">
              {i ? <span style={{ fontSize: T.colon.text, opacity: T.colon.opacity, paddingInline: T.colon.padH }}>:</span> : null}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={part} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
                  transition={{ duration: T.roll.ms / 1000, ease: T.roll.ease as [number, number, number, number] }}>
                  {part}
                </motion.span>
              </AnimatePresence>
            </span>
          ))}
        </span>
        <span className="flex items-center" style={{ gap: T.controls.gap, marginTop: T.sectionGap - T.mainGap }}>
          <span style={{ width: T.controls.spacer }} />
          <motion.button type="button" onClick={primary}
            whileTap={{ scale: T.play.pressScale }}
            className="flex cursor-pointer items-center justify-center border-0"
            style={{ height: T.play.height, borderRadius: T.play.radius, paddingInline: 22, gap: T.play.gap, background: TEXT, color: SOLID, fontSize: T.play.text, fontWeight: 600 }}>
            {running ? <Pause size={T.play.glyph} fill="currentColor" strokeWidth={0} /> : <Play size={T.play.glyph} fill="currentColor" strokeWidth={0} />}
            {Calendar.primaryLabel(running, remaining, finished)}
          </motion.button>
          <button type="button" aria-label="Reset timer" onClick={reset}
            className="flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-inherit"
            style={{ width: T.reset.size, height: T.reset.size, opacity: remaining === 0 && !finished ? T.reset.disabledOpacity : T.reset.opacity }}>
            <Icon name="rotate-ccw" size={T.reset.glyph} />
          </button>
        </span>
        <span className="grid w-full grid-cols-4" style={{ gap: T.presets.gap, marginTop: T.sectionGap - T.mainGap }}>
          {[5, 15, 25, 50].map((m) => {
            const active = duration === m * 60;
            return (
              <button key={m} type="button" onClick={() => { setDuration(m * 60); reset(); }}
                className="cursor-pointer border-0 text-inherit"
                style={{ padding: `${T.presets.padV}px 0`, borderRadius: T.presets.radius, fontSize: T.presets.text, background: active ? GROUP : "transparent", opacity: active ? 1 : T.presets.opacity }}>
                {m}m
              </button>
            );
          })}
        </span>
      </div>
    </div>
  );
}

/* ---------- the Island ---------- */

function notchPath(w: number, h: number, far: number) {
  const radii = [[0, 0], [0, 0], [far, far], [far, far]];
  return Edge.contour(w + 2 * FLARE, h, radii, "top", true) as string;
}

const RIM = (() => {
  const c = Edge.rimColors({ r: 0, g: 0, b: 0, a: 1 }, { r: 1, g: 1, b: 1, a: 1 }).line as { r: number; g: number; b: number };
  return `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
})();

export function LiveIsland({ view, onView }: { view: IslandView; onView: (v: IslandView) => void }) {
  const now = useNow();
  const [playing, setPlaying] = useState(media.status === "Playing");
  const [month, setMonth] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }));
  const sessions = useMemo(agentSessions, []);
  const [agentIndex, setAgentIndex] = useState(0);
  useEffect(() => {
    if (view !== "agents") return;
    const id = window.setInterval(() => setAgentIndex((i) => (i + 1) % sessions.length), 3000);
    return () => window.clearInterval(id);
  }, [view, sessions.length]);

  const agentWidth = useMemo(() => {
    const widest = Math.max(...sessions.map((s) => measure(s.kind === "working" ? t(`agentActivity.${s.activity ?? "thinking"}`) : t(`agentActivity.${s.kind}`), 12, 600)));
    return Agents.pillSize(Agents.activityWidth(28, widest, 34), sessions.length, false).width as number;
  }, [sessions]);

  const rows = Calendar.monthRows(month.year, month.month, false);
  const size = ((): { width: number; height: number } => {
    if (view === "status") return { width: Notch.statusWidth(false, 0, 0, false), height: S.mainRow };
    if (view === "music-live")
      return { width: Music.contentWidth({ mode: "music", visualizer: true, playing, albumArt: true }), height: S.mainRow };
    if (view === "agents") return { width: agentWidth, height: S.mainRow };
    if (view === "music") return { width: S.musicClassic.width, height: S.musicClassic.height };
    return Panels.size(view, rows, Math.max(150, Math.min(300, DEVICES_HEIGHT)), 0) ?? { width: 375, height: 230 };
  })();
  const far = view === "calendar" ? S.calendarFarRadius : S.farRadius;

  const w = useSpring(size.width, spring(SP.pillWidth));
  const h = useSpring(size.height, spring(SP.pillHeight));
  const r = useSpring(far, spring(SP.radius));
  useEffect(() => { w.set(size.width); h.set(size.height); r.set(far); }, [size.width, size.height, far, w, h, r]);
  const d = useTransform([w, h, r], ([pw, ph, pr]: number[]) => notchPath(pw, ph, pr));
  const clip = useTransform(d, (p) => `path('${p} Z')`);
  const outerWidth = useTransform(w, (v) => v + 2 * FLARE);

  const panel = isPanel(view);
  const tool = TOOL_PANELS.includes(view);
  const step = (by: number) => onView(Panels.cycle(view, by, TOOL_PANELS.reduce((o, p) => ({ ...o, [p]: true }), {})) as IslandView);

  let content: ReactNode;
  if (view === "status") content = <StatusRow now={now} />;
  else if (view === "music-live") content = <MusicActivity now={now} playing={playing} onOpen={() => onView("music")} />;
  else if (view === "agents") content = <AgentActivity session={sessions[agentIndex % sessions.length]} count={sessions.length} now={now.getTime()} />;
  else if (view === "music") content = <MusicPlayer playing={playing} onToggle={() => setPlaying((p) => !p)} />;
  else
    content = (
      <div className="flex h-full flex-col">
        <div style={{ paddingTop: 6, height: Tokens.panel.strip }}>
          <Clock now={now} arrows={tool} onStep={step} />
        </div>
        <div className="min-h-0 flex-1" style={{ paddingInline: Panels.inset(view) }}>
          {view === "command-center" ? <CommandCenter onOpen={onView} />
            : view === "wifi" ? <WifiPanel onBack={() => onView("command-center")} />
            : view === "bluetooth" ? <BluetoothPanel onBack={() => onView("command-center")} />
            : view === "devices" ? <DevicesPanel />
            : <CalendarPanel year={month.year} month={month.month} onMonth={(y, m) => setMonth({ year: y, month: m })} />}
        </div>
      </div>
    );

  return (
    <motion.div
      className="bloom-live relative"
      style={{ width: outerWidth, height: h }}
      onClick={(e) => { if (view === "status" && e.target === e.currentTarget) onView("command-center"); }}
    >
      {/* The surface: Bloom's translucent fill, blurred by the compositor, cut to the shell's own contour. */}
      {/* The clip sits on a wrapper: Chrome ignores an element's own clip-path for its backdrop blur once an ancestor is scaled. */}
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
        <div className="absolute inset-0" style={{ ...COMPOSITOR_BLUR, background: "var(--bloom-bg-expanded)" }} />
      </motion.div>
      <motion.svg className="pointer-events-none absolute inset-0 overflow-visible" style={{ width: outerWidth, height: h }} aria-hidden="true">
        <motion.path d={d} fill="none" stroke={RIM} strokeWidth={1} />
      </motion.svg>
      <motion.div
        className="absolute top-0 overflow-hidden"
        style={{ left: FLARE, width: w, height: h, borderBottomLeftRadius: r, borderBottomRightRadius: r, cursor: view === "status" ? "pointer" : "default" }}
        onClick={() => { if (view === "status") onView("command-center"); }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={panel ? "panel:" + view : view}
            className="absolute inset-x-0 top-0"
            style={{ width: size.width, height: size.height }}
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.1 } }}
            transition={spring({ stiffness: 400, damping: 30 })}
          >
            {content}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
