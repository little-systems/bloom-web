import { useState } from "react";
import { ArrowRight, Bluetooth, CalendarDays, ChevronRight, Headphones, Layers, Music2, Palette, SlidersHorizontal, Sun, Volume2 } from "lucide-react";
import ShelfSurface, { type ShelfItem } from "../ShelfSurface";
import { EdgeControl } from "../EdgeOverlays";
import type { DemoTarget } from "../../lib/demo";
import { NotchMusicPanel } from "../NotchMusicPanel";
import "./FeaturesApp.css";

const chapters = [
 { id: "island", label: "The island", title: "A little space. A lot within reach.", description: "Music, your calendar, a focus timer, and everyday controls. The island opens when you need it and settles back when you’re done." },
 { id: "shelf", label: "The shelf", title: "Keep it close. Pick it up later.", description: "A temporary home for files and text. Drop something into the shelf, keep working, and take it with you when you’re ready." },
 { id: "edges", label: "Edge controls", title: "Less reaching. More control.", description: "Volume on the left. Brightness on the right. Slim controls that meet the edge of your screen and get out of your way." },
 { id: "dock", label: "The dock", title: "Your daily lineup. Your way.", description: "Pin the apps you use, drag to arrange them, and peek at running windows. Fixed, Smart, and Peek modes adapt to how you work." },
 { id: "details", label: "The details", title: "The small things make the desktop.", description: "Connected-device batteries, media activity, status widgets, and agent alerts. Useful information, without opening another app." },
 { id: "yours", label: "Make it yours", title: "A familiar desktop. A personal feel.", description: "Choose your accent, tune the island, and decide what stays in view. Bloom works around your desktop, with language and motion preferences built in." }
] as const;
type Chapter = typeof chapters[number]["id"];

interface FeaturesProps {
 onDemo: (target: DemoTarget) => void; onOpenApp: (id: string) => void;
 shelfItems: ShelfItem[]; onShelfItemsChange: (items: ShelfItem[]) => void;
 volume: number; brightness: number;
 playback: { trackTitle: string; trackArtist: string; trackCover?: string; isPlaying: boolean }; visualizerData: number[]; onVolumeChange: (value: number) => void; onBrightnessChange: (value: number) => void;
}

export default function FeaturesApp({ onDemo, onOpenApp, shelfItems, onShelfItemsChange, volume, brightness, onVolumeChange, onBrightnessChange, playback, visualizerData }: FeaturesProps) {
 const [selected, setSelected] = useState<Chapter>("island");
 const index = chapters.findIndex((chapter) => chapter.id === selected);
 const chapter = chapters[index];
 const next = () => setSelected(chapters[(index + 1) % chapters.length].id);
 return <div className="feature-guide">
  <header className="guide-top"><img src="/bloom.svg" alt="" /><span>BLOOM / A CLOSER LOOK</span><span>Windows, alive.</span></header>
  <div className="guide-body">
   <nav className="guide-index" aria-label="Bloom features">
    {chapters.map((item, i) => <button key={item.id} aria-current={selected === item.id ? "page" : undefined} onClick={() => setSelected(item.id)}><span>0{i + 1}</span>{item.label}<ChevronRight size={12} /></button>)}
    <div className="guide-platform">Made for Windows.<br />Also blooming on macOS &amp; Linux.</div>
   </nav>
   <main className="guide-chapter" key={selected}>
    <div className="guide-heading"><span className="guide-kicker">0{index + 1} / {chapter.label}</span><h1>{chapter.title}</h1><p>{chapter.description}</p></div>
    <div className={`guide-stage stage-${selected}`}>
     {selected === "island" && <div className="guide-island-preview"><div className="expanded-music-container"><NotchMusicPanel title={playback.trackTitle} artist={playback.trackArtist} albumArtUrl={playback.trackCover} isPlaying={playback.isPlaying} volume={volume / 100} visualizerData={visualizerData} onVolumeChange={(value) => onVolumeChange(value * 100)} onTogglePlay={() => onDemo("music")} onPrevious={() => onDemo("music")} onNext={() => onDemo("music")} onAudioOutput={() => onOpenApp("settings")} /></div></div>}
     {selected === "shelf" && <div className="guide-shelf-preview"><div className="guide-mini-status"><Layers size={12} /><span>01:45 PM</span><Layers size={12} /></div><ShelfSurface items={shelfItems} onChange={onShelfItemsChange} /></div>}
     {selected === "edges" && <><EdgeControl kind="volume" value={volume} onChange={onVolumeChange} /><div className="guide-edge-caption"><Volume2 size={20} /><span>At the edges.<br />Out of the way.</span><Sun size={20} /></div><EdgeControl kind="brightness" value={brightness} onChange={onBrightnessChange} /></>}
     {selected === "dock" && <div className="guide-dock-preview">{["/bloom.svg", "/app-icons/applemusic.svg", "/app-icons/settings.png", "/app-icons/features.png", "/app-icons/discord.svg"].map((src, i) => <button key={src} aria-label={["Open About", "Open Music", "Open Settings", "Explore Bloom", "Open browser"][i]} onClick={() => onOpenApp(["about", "music", "settings", "features", "browser"][i])}><img src={src} alt="" /><i /></button>)}</div>}
     {selected === "details" && <div className="guide-device-preview"><div className="guide-device-drawing"><Headphones size={58} strokeWidth={1.4} /></div><div><span>CONNECTED</span><strong>Studio Headphones</strong><div className="guide-device-battery"><i /><small>85%</small></div></div><Bluetooth size={14} /></div>}
     {selected === "yours" && <div className="guide-theme-preview"><img src="/bloom.svg" alt="" /><strong>Feels like your desktop.</strong><div>{["#e8c5e5", "#A4C3B2", "#00F0FF", "#FFB800", "#FF453A"].map((color) => <span key={color} style={{ background: color }} />)}</div></div>}
    </div>
    <div className="guide-actions">
     {selected === "island" && <><button onClick={() => onDemo("music")}><Music2 size={13} /> Music</button><button onClick={() => onDemo("calendar")}><CalendarDays size={13} /> Calendar</button><button onClick={() => onDemo("command-center")}><SlidersHorizontal size={13} /> Controls</button></>}
     {selected === "shelf" && <button onClick={() => onDemo("shelf")}>Open the shelf <ArrowRight size={14} /></button>}
     {selected === "edges" && <button onClick={() => onDemo("overlays")}>Try on the desktop <ArrowRight size={14} /></button>}
     {selected === "dock" && <button onClick={() => onOpenApp("music")}>Open an app, then peek at its dock icon <ArrowRight size={14} /></button>}
     {selected === "details" && <button onClick={() => onDemo("status")}>Peek at status <ArrowRight size={14} /></button>}
     {selected === "yours" && <button onClick={() => onOpenApp("settings")}><Palette size={14} /> Open Settings <ArrowRight size={14} /></button>}
    </div>
    <div className="guide-hint">{selected === "shelf" ? "Try dropping a file or a little text here. This preview stays in your browser." : selected === "edges" ? "The sliders above are interactive. Try them at the screen edges, too." : selected === "dock" ? "Drag the actual dock below to rearrange your apps." : selected === "details" ? "Device connections and agent alerts use native services in the app." : "Try it here. Find it in your desktop."}</div>
   </main>
  </div>
  <footer className="guide-footer"><span>Rust + Tauri · Open source</span><button onClick={next}>Next: {chapters[(index + 1) % chapters.length].label} <ArrowRight size={12} /></button></footer>
 </div>;
}
