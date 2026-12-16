export type LinuxThemeMode = "dark" | "light" | "adaptive" | "custom";
export type BarMode = "fixed" | "smart" | "peek";
export type NotchPanelId =
  | "command-center"
  | "music"
  | "agents"
  | "calendar"
  | "shelf"
  | "devices"
  | "wifi"
  | "bluetooth";

export interface LinuxThemeSpec {
  id: LinuxThemeMode;
  label: string;
  wallpaper: string;
  accent: string;
  borderActive: string;
  surface: string;
  surfaceText: string;
  surfaceMuted: string;
  terminalBg: string;
  sddmTint: string;
  description: string;
}

export const LINUX_THEMES: Record<LinuxThemeMode, LinuxThemeSpec> = {
  dark: {
    id: "dark",
    label: "Dark",
    wallpaper: "/wallpapers/wallpaper-dark.jpg",
    accent: "#ffffff",
    borderActive: "rgba(255, 255, 255, 0.24)",
    surface: "rgba(10, 11, 14, 0.90)",
    surfaceText: "#f5f5f7",
    surfaceMuted: "rgba(245, 245, 247, 0.62)",
    terminalBg: "rgba(9, 10, 13, 0.88)",
    sddmTint: "#121318",
    description: "Default Bloom monochrome dark across GTK, Qt, Kitty, Hyprland, and SDDM.",
  },
  light: {
    id: "light",
    label: "Light",
    wallpaper: "/wallpapers/wallpaper-light.jpg",
    accent: "#007aff",
    borderActive: "rgba(0, 122, 255, 0.36)",
    surface: "rgba(245, 245, 247, 0.90)",
    surfaceText: "#1c1c1e",
    surfaceMuted: "rgba(28, 28, 30, 0.65)",
    terminalBg: "rgba(18, 19, 23, 0.92)",
    sddmTint: "#e4e4e8",
    description: "Bright monochrome Bloom wallpaper paired with matching adw-gtk3 light surfaces.",
  },
  adaptive: {
    id: "adaptive",
    label: "Adaptive",
    wallpaper: "/wallpapers/wallpaper-dark.jpg",
    accent: "#93c5fd",
    borderActive: "rgba(147, 197, 253, 0.55)",
    surface: "rgba(13, 18, 28, 0.90)",
    surfaceText: "#f0f7ff",
    surfaceMuted: "rgba(219, 234, 254, 0.65)",
    terminalBg: "rgba(10, 15, 24, 0.90)",
    sddmTint: "#111b2e",
    description: "Matugen extracts wallpaper tones into Hyprland borders, Kitty, GTK/Qt, and SDDM.",
  },
  custom: {
    id: "custom",
    label: "Custom",
    wallpaper: "/wallpapers/wallpaper-dark.jpg",
    accent: "#e8c5e5",
    borderActive: "rgba(232, 197, 229, 0.55)",
    surface: "rgba(18, 13, 20, 0.90)",
    surfaceText: "#fdf4ff",
    surfaceMuted: "rgba(245, 208, 254, 0.65)",
    terminalBg: "rgba(15, 11, 18, 0.90)",
    sddmTint: "#1f1524",
    description: "Pick your own accent hue — carried cleanly from desktop shell to login screen.",
  },
};

export interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  accentFrom: string;
  accentTo: string;
}

export const DEMO_TRACKS: DemoTrack[] = [
  {
    id: "arch-midnight",
    title: "Free (Rock Instrumental)",
    artist: "Starfish Stories",
    album: "Bloom for Linux",
    durationSec: 214,
    accentFrom: "#38bdf8",
    accentTo: "#1e293b",
  },
  {
    id: "hypr-drift",
    title: "Hyprland Nocturne",
    artist: "Quickshell Sessions",
    album: "Wayland Waves",
    durationSec: 196,
    accentFrom: "#e8c5e5",
    accentTo: "#311b3b",
  },
  {
    id: "pipewire-pulse",
    title: "Zero Overshoot",
    artist: "Little Systems",
    album: "Spring Physics Vol. 2",
    durationSec: 242,
    accentFrom: "#4ade80",
    accentTo: "#0f2920",
  },
];

export interface DemoAgent {
  id: string;
  name: string;
  logo: string;
  project: string;
  status: string;
  kind: "working" | "attention" | "ready";
  elapsedSec: number;
  detail: string;
}

export const DEMO_AGENTS: DemoAgent[] = [
  {
    id: "claude",
    name: "Claude Code",
    logo: "/agents/claude.svg",
    project: "bloom-dots",
    status: "Needs input",
    kind: "attention",
    elapsedSec: 42,
    detail: "Ready to run CI=true tests/run-all.sh in isolated compositor",
  },
  {
    id: "codex",
    name: "Codex",
    logo: "/agents/codex-light.svg",
    project: "bloom-dots",
    status: "Editing",
    kind: "working",
    elapsedSec: 18,
    detail: "hypr/float-all.lua — preserving Spotify tray geometry across reloads",
  },
  {
    id: "opencode",
    name: "OpenCode",
    logo: "/agents/opencode-light.svg",
    project: "arch-pkg",
    status: "Done",
    kind: "ready",
    elapsedSec: 95,
    detail: "Verified packaging/bloom-shell-deps PKGBUILD on aarch64 & x86_64",
  },
];

export interface DemoDevice {
  id: string;
  name: string;
  category: string;
  battery: number;
  still: string;
  playAnim: string;
  detail: string;
}

export const DEMO_DEVICES: DemoDevice[] = [
  {
    id: "stem-buds",
    name: "AirPods Pro",
    category: "Bluetooth · Audio",
    battery: 92,
    still: "/devices/stem-buds.png",
    playAnim: "/devices/stem-buds-play.webp",
    detail: "L 92% · R 94% · Case 78%",
  },
  {
    id: "headphones",
    name: "WH-1000XM5",
    category: "Bluetooth · Audio",
    battery: 76,
    still: "/devices/headphones.png",
    playAnim: "/devices/headphones-play.webp",
    detail: "LDAC · PipeWire",
  },
  {
    id: "keyboard",
    name: "Keychron Q1 Pro",
    category: "Bluetooth · Input",
    battery: 84,
    still: "/devices/keyboard.png",
    playAnim: "/devices/keyboard-play.webp",
    detail: "Connected · BlueZ",
  },
  {
    id: "mouse",
    name: "MX Master 3S",
    category: "Bluetooth · Input",
    battery: 68,
    still: "/devices/mouse.png",
    playAnim: "/devices/mouse-play.webp",
    detail: "Connected · UPower",
  },
  {
    id: "controller",
    name: "DualSense",
    category: "Bluetooth · Gamepad",
    battery: 54,
    still: "/devices/controller.png",
    playAnim: "/devices/controller-play.webp",
    detail: "Connected",
  },
];

export interface DemoShelfItem {
  id: string;
  name: string;
  kind: "file" | "text";
  ext: string;
  size: string;
  preview: string;
}

export const INITIAL_SHELF_ITEMS: DemoShelfItem[] = [
  {
    id: "sh-1",
    name: "bloom-settings.lua",
    kind: "file",
    ext: "LUA",
    size: "4.2 KB",
    preview: "Hyprland Lua config",
  },
  {
    id: "sh-2",
    name: "desktop-capture.png",
    kind: "file",
    ext: "PNG",
    size: "1.4 MB",
    preview: "2940×1912 Retina",
  },
  {
    id: "sh-3",
    name: "bloom install --dry-run",
    kind: "text",
    ext: "TXT",
    size: "23 chars",
    preview: "Selected snippet",
  },
];

export interface DemoNotification {
  id: string;
  app: string;
  title: string;
  body: string;
  time: string;
  accent: string;
}

export const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  {
    id: "n-1",
    app: "Bloom Update",
    title: "Bloom for Linux 1.2.0 ready",
    body: "Float All, Alt+Tab live previews, 3-finger switch, and grab handles.",
    time: "now",
    accent: "#ffffff",
  },
  {
    id: "n-2",
    app: "Claude Code",
    title: "Isolated compositor gate passed",
    body: "CI=true tests/run-all.sh finished green on Hyprland 0.57.",
    time: "2m ago",
    accent: "#D97757",
  },
  {
    id: "n-3",
    app: "BlueZ",
    title: "Keychron Q1 Pro connected",
    body: "Battery level at 84% via UPower.",
    time: "11m ago",
    accent: "#60a5fa",
  },
];

export type SandboxAppId =
  | "about"
  | "terminal"
  | "music"
  | "settings"
  | "monitor"
  | "changelog"
  | "cheatsheet";

export interface SandboxAppMeta {
  id: SandboxAppId;
  /** Playful Windows-style window title (owner choice) */
  windowTitle: string;
  /** Clean short tooltip/label */
  dockLabel: string;
  workspace: number;
  frameless?: boolean;
  defaultFloat: { x: number; y: number; w: number; h: number };
  accent: string;
}

export const SANDBOX_APPS: SandboxAppMeta[] = [
  {
    id: "about",
    windowTitle: "the hell is bloom?!",
    dockLabel: "Bloom",
    workspace: 1,
    defaultFloat: { x: 46, y: 66, w: 372, h: 336 },
    accent: "#ffffff",
  },
  {
    id: "terminal",
    windowTitle: "some crappy hacker window",
    dockLabel: "Kitty",
    workspace: 1,
    defaultFloat: { x: 444, y: 84, w: 468, h: 328 },
    accent: "#38bdf8",
  },
  {
    id: "music",
    windowTitle: "moooosic",
    dockLabel: "Spotify",
    workspace: 1,
    frameless: true, // demonstrates v1.2.0 top-edge grab handle!
    defaultFloat: { x: 256, y: 120, w: 430, h: 296 },
    accent: "#22c55e",
  },
  {
    id: "settings",
    windowTitle: "bloom brain surgery",
    dockLabel: "Settings",
    workspace: 2,
    defaultFloat: { x: 160, y: 74, w: 560, h: 364 },
    accent: "#a1a1aa",
  },
  {
    id: "monitor",
    windowTitle: "cpu go brrr",
    dockLabel: "Mission Center",
    workspace: 2,
    defaultFloat: { x: 320, y: 98, w: 440, h: 318 },
    accent: "#34d399",
  },
  {
    id: "changelog",
    windowTitle: "what did we break",
    dockLabel: "Changelog",
    workspace: 3,
    defaultFloat: { x: 220, y: 78, w: 470, h: 356 },
    accent: "#60a5fa",
  },
  {
    id: "cheatsheet",
    windowTitle: "where's my shortcut",
    dockLabel: "Cheatsheet",
    workspace: 3,
    defaultFloat: { x: 180, y: 72, w: 540, h: 362 },
    accent: "#e8c5e5",
  },
];

export interface ShortcutGroup {
  category: string;
  items: { keys: string; action: string }[];
}

/** Exact shipped defaults from bloom-dots/hypr/desktop.lua */
export const LINUX_SHORTCUTS: ShortcutGroup[] = [
  {
    category: "Bloom Surfaces",
    items: [
      { keys: "Super + Space", action: "Unified Launcher (or tap Super)" },
      { keys: "Super + /", action: "Keybinding Cheatsheet" },
      { keys: "Super + Tab", action: "Workspace Overview" },
      { keys: "Super + N", action: "Open Command Center" },
      { keys: "Super + M", action: "Open Music in Notch" },
      { keys: "Super + V", action: "Clipboard History (Launcher ;)" },
      { keys: "Super + .", action: "Twemoji Picker (Launcher :)" },
      { keys: "Super + W", action: "Wallpaper Picker" },
      { keys: "Super + I", action: "Bloom Settings" },
      { keys: "Super + L", action: "Lock Screen" },
      { keys: "Ctrl + Alt + Del", action: "Session & Power Menu" },
      { keys: "Ctrl + Shift + Esc", action: "Mission Center (Task Manager)" },
    ],
  },
  {
    category: "Hyprland Windows (v1.2.0)",
    items: [
      { keys: "Super + Alt + Space", action: "Float or tile every window at once" },
      { keys: "Alt + Tab", action: "Switch windows (live preview card when floating)" },
      { keys: "3-Finger Swipe", action: "Flick for last window; hold for live card" },
      { keys: "Super + Q", action: "Close active window" },
      { keys: "Super + F", action: "Toggle fullscreen" },
      { keys: "Super + Arrows", action: "Move focus across windows" },
      { keys: "Super + Shift + Arrows", action: "Move window in direction" },
      { keys: "Super + Drag / Right-Drag", action: "Move / resize floating window" },
    ],
  },
  {
    category: "Workspaces, Apps & Screen Tools",
    items: [
      { keys: "Super + 1–9", action: "Switch to workspace 1–9" },
      { keys: "Super + Shift + 1–9", action: "Send window to workspace 1–9" },
      { keys: "Super + Alt + 1–9", action: "Launch or focus Dock app 1–9" },
      { keys: "Super + S", action: "Toggle scratchpad workspace" },
      { keys: "Super + Return / T", action: "Kitty Terminal (with Bloom fastfetch)" },
      { keys: "Super + Shift + S", action: "Screenshot a region (or Print)" },
      { keys: "Super + Shift + A", action: "Screenshot & annotate" },
      { keys: "Super + Shift + T", action: "OCR — copy text from screen" },
      { keys: "Super + Shift + R", action: "Record a screen region" },
    ],
  },
];

export const LAUNCHER_PREFIXES = [
  { prefix: "", label: "Apps", hint: "Search desktop entries" },
  { prefix: ";", label: "Clipboard", hint: "Restore copied entries" },
  { prefix: ":", label: "Emoji", hint: "Vector Twemoji picker" },
  { prefix: "=", label: "Math", hint: "Instant calculator" },
  { prefix: "@", label: "AI Chat", hint: "Streaming chat (BYO key in keyring)" },
  { prefix: ">", label: "Windows", hint: "Jump to open Hyprland windows" },
];
