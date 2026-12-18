import { useState, useEffect, useCallback } from "react";
import { MotionConfig } from "framer-motion";
import { SINGLE_WINDOW_WIDTH } from "./lib/workspace";
import EdgeOverlays from "./components/EdgeOverlays";
import FamilyNotice from "./components/FamilyNotice";
import { sampleShelfItems, type ShelfItem } from "./components/shelfItems";
import type { DemoRequest, DemoTarget } from "./lib/demo";

import Notch from "./components/Notch";
import Dock from "./components/Dock";
import Window from "./components/Window";
import LoadingScreen from "./components/LoadingScreen";

import AboutApp from "./components/apps/AboutApp";
import MusicApp from "./components/apps/MusicApp";
import SettingsApp from "./components/apps/SettingsApp";
import ChangelogApp from "./components/apps/ChangelogApp";
import PerformanceApp from "./components/apps/PerformanceApp";
import FeaturesApp from "./components/apps/FeaturesApp";
import BrowserApp from "./components/apps/BrowserApp";

import albumArt from "./assets/keychain-laalu.jpg";
import wallpaperImg from "./assets/wallpaper.jpg";
import wallpaper2 from "./assets/wallpaper-2.jpg";
import wallpaper3 from "./assets/wallpaper-3.jpg";
import wallpaper4 from "./assets/wallpaper-4.jpg";

const wallpapersList = [wallpaperImg, wallpaper2, wallpaper3, wallpaper4];

interface BloomSettings {
	wallpaper: number;
	dockMode: "fixed" | "auto-hide";
	notchMode: "fixed" | "auto-hide";
	accentColor: string;
	isDockEnabled: boolean;
}

const defaultSettings: BloomSettings = {
	wallpaper: 2,
	dockMode: "fixed",
	notchMode: "fixed",
	accentColor: "#e8c5e5",
	isDockEnabled: true
};

export default function App() {
	const [settings, setSettings] = useState<BloomSettings>(() => {
		const saved = localStorage.getItem("bloom-settings");
		if (saved) {
			try {
				return { ...defaultSettings, ...(JSON.parse(saved) as Partial<BloomSettings>) };
			} catch {
				return defaultSettings;
			}
		}
		return defaultSettings;
	});

	const [openApps, setOpenApps] = useState<string[]>(["about", "changelog"]);
	const [minimizedApps, setMinimizedApps] = useState<string[]>([]);
	const [focusedApp, setFocusedApp] = useState<string>("about");
	const [loaded, setLoaded] = useState(false);
	const [demoRequest, setDemoRequest] = useState<DemoRequest | null>(null);
	const [brightness, setBrightness] = useState(70);
	const [shelfItems, setShelfItems] = useState<ShelfItem[]>(sampleShelfItems);
	const handleDemo = useCallback((target: DemoTarget) => {
		if (target === "music" && !openApps.includes("music")) {
			setOpenApps((previous) => previous.includes("music") ? previous : [...previous, "music"]);
			setMinimizedApps((previous) => previous.includes("music") ? previous : [...previous, "music"]);
		}
		setDemoRequest((previous) => ({ target, sequence: (previous?.sequence ?? 0) + 1 }));
	}, [openApps]);

	const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });
	const compactWorkspace = viewport.w < SINGLE_WINDOW_WIDTH || viewport.h < 620;
	const positions = {
		about: { x: Math.min(120, viewport.w * 0.07), y: Math.min(64, viewport.h * 0.06) },
		music: { x: 80, y: 24 },
		settings: { x: 120, y: 48 }, changelog: { x: Math.max(0, viewport.w - 484), y: 24 },
		performance: { x: 260, y: 80 }, features: { x: 180, y: 24 },
		browser: { x: 100, y: 56 }
	};
	useEffect(() => {
		const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);

	const [playback, setPlayback] = useState({
		isPlaying: false,
		trackTitle: "Pyari Amaanat",
		trackArtist: "Arpit Bala, A.O.D. & Angad Virk",
		trackCover: albumArt,
		currentTime: 0,
		duration: 180,
		volume: 0.5,
		trackIndex: 0
	});

	const [visualizerData, setVisualizerData] = useState<number[]>([0.15, 0.15, 0.15, 0.15, 0.15]);

	const updateSetting = useCallback((key: string, value: string | number | boolean) => {
		setSettings((prev) => ({ ...prev, [key]: value }));
	}, []);

	const setPlaybackState = useCallback((state: Partial<typeof playback>) => {
		setPlayback((prev) => ({ ...prev, ...state }));
	}, []);

	useEffect(() => {
		const root = document.documentElement;
		root.style.setProperty("--accent-color", settings.accentColor);
		root.style.setProperty("--accent-hover", settings.accentColor + "cc");
		root.style.setProperty("--bg-glow", `${settings.accentColor}18`);
		localStorage.setItem("bloom-settings", JSON.stringify(settings));
	}, [settings]);

	const handleLoaded = useCallback(() => setLoaded(true), []);

	const handleOpenApp = useCallback((appId: string) => {
		setOpenApps((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
		setMinimizedApps((prev) => prev.filter((id) => id !== appId));
		setFocusedApp(appId);
	}, []);

	const handleCloseApp = useCallback((appId: string) => {
		setOpenApps((prev) => prev.filter((id) => id !== appId));
		setMinimizedApps((prev) => prev.filter((id) => id !== appId));
		setFocusedApp((prev) => prev === appId ? [...openApps].reverse().find((id) => id !== appId && !minimizedApps.includes(id)) || "" : prev);
	}, [openApps, minimizedApps]);

	const handleMinimizeApp = useCallback((appId: string) => {
		setMinimizedApps((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
		setFocusedApp((prev) => prev === appId ? [...openApps].reverse().find((id) => id !== appId && !minimizedApps.includes(id)) || "" : prev);
	}, [openApps, minimizedApps]);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.altKey && e.key.toLowerCase() === "c") {
				e.preventDefault();
				handleOpenApp("changelog");
			}
			if (e.altKey && e.key.toLowerCase() === "p") {
				e.preventDefault();
				handleOpenApp("performance");
			}
			if (e.altKey && e.key.toLowerCase() === "f") {
				e.preventDefault();
				handleOpenApp("features");
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [handleOpenApp]);

	const activeWallpaperUrl = wallpapersList[settings.wallpaper] || wallpapersList[0];

	return (
		<MotionConfig reducedMotion="user">
		<div
			className="desktop-shell relative w-screen overflow-hidden select-none"
			style={{
				backgroundColor: "#0a0a0f",
				backgroundImage: `url(${activeWallpaperUrl})`,
				backgroundSize: "cover",
				backgroundPosition: "center",
				transition: "background-image 0.5s ease-in-out"
			}}
		>
			<LoadingScreen onComplete={handleLoaded} />

			{loaded && (
				<>
					<div
						className="absolute inset-0 glow-accent pointer-events-none transition-all duration-500"
						style={{ opacity: playback.isPlaying ? 1 : 0 }}
					/>

					<Notch
						settings={settings}
						request={demoRequest}
						brightness={brightness}
						onBrightnessChange={setBrightness}
						shelfItems={shelfItems}
						onShelfItemsChange={setShelfItems}
						playback={playback}
						setPlaybackState={setPlaybackState}
						visualizerData={visualizerData}
						onOpenApp={handleOpenApp}
						updateSetting={updateSetting}
					/>

					{/* Windows */}
					<div className="workspace absolute inset-0 z-20 pointer-events-none">
						<div className="relative w-full h-full pointer-events-none">
							<Window
								id="about"
								title="the hell is bloom?!"
								isOpen={openApps.includes("about")}
								isFocused={focusedApp === "about"}
								isMinimized={minimizedApps.includes("about") || (compactWorkspace && focusedApp !== "about")}
								onClose={() => handleCloseApp("about")}
								onMinimize={() => handleMinimizeApp("about")}
								onFocus={() => setFocusedApp("about")}
								width={520}
								height={500}
								defaultPosition={positions.about}
								viewport={viewport}
							>
								<AboutApp
									githubUrl="https://github.com/little-systems/bloom"
									downloadUrl="https://github.com/little-systems/bloom/releases/latest"
									accentColor={settings.accentColor}
									onOpenApp={handleOpenApp}
								/>
							</Window>

							<Window
								id="music"
								title="moooosic"
								isOpen={openApps.includes("music")}
								isFocused={focusedApp === "music"}
								isMinimized={minimizedApps.includes("music") || (compactWorkspace && focusedApp !== "music")}
								onClose={() => handleCloseApp("music")}
								onMinimize={() => handleMinimizeApp("music")}
								onFocus={() => setFocusedApp("music")}
								width={800}
								height={520}
								defaultPosition={positions.music}
								viewport={viewport}
							>
								<MusicApp
									playback={playback}
									setPlaybackState={setPlaybackState}
									setVisualizerData={setVisualizerData}
								/>
							</Window>

							<Window
								id="settings"
								title="bloom brain surgery"
								isOpen={openApps.includes("settings")}
								isFocused={focusedApp === "settings"}
								isMinimized={minimizedApps.includes("settings") || (compactWorkspace && focusedApp !== "settings")}
								onClose={() => handleCloseApp("settings")}
								onMinimize={() => handleMinimizeApp("settings")}
								onFocus={() => setFocusedApp("settings")}
								width={520}
								height={480}
								defaultPosition={positions.settings}
								viewport={viewport}
							>
								<SettingsApp
									settings={settings}
									updateSetting={updateSetting}
									wallpapersList={wallpapersList}
								/>
							</Window>

							<Window
								id="changelog"
								title="what did we break"
								isOpen={openApps.includes("changelog") && (!compactWorkspace || focusedApp === "changelog")}
								isFocused={focusedApp === "changelog"}
								isMinimized={minimizedApps.includes("changelog") || (compactWorkspace && focusedApp !== "changelog")}
								onClose={() => handleCloseApp("changelog")}
								onMinimize={() => handleMinimizeApp("changelog")}
								onFocus={() => setFocusedApp("changelog")}
								width={420}
								height={360}
								defaultPosition={positions.changelog}
								viewport={viewport}
							>
								<ChangelogApp />
							</Window>

							<Window
								id="performance"
								title="cpu go brrr"
								isOpen={openApps.includes("performance")}
								isFocused={focusedApp === "performance"}
								isMinimized={minimizedApps.includes("performance") || (compactWorkspace && focusedApp !== "performance")}
								onClose={() => handleCloseApp("performance")}
								onMinimize={() => handleMinimizeApp("performance")}
								onFocus={() => setFocusedApp("performance")}
								width={420}
								height={440}
								defaultPosition={positions.performance}
								viewport={viewport}
							>
								<PerformanceApp />
							</Window>

							<Window
								id="features"
								title="bloom propaganda"
								isOpen={openApps.includes("features")}
								isFocused={focusedApp === "features"}
								isMinimized={minimizedApps.includes("features") || (compactWorkspace && focusedApp !== "features")}
								onClose={() => handleCloseApp("features")}
								onMinimize={() => handleMinimizeApp("features")}
								onFocus={() => setFocusedApp("features")}
								width={760}
								height={540}
								defaultPosition={positions.features}
								viewport={viewport}
							>
								<FeaturesApp playback={playback} visualizerData={visualizerData} onDemo={handleDemo} onOpenApp={handleOpenApp} shelfItems={shelfItems} onShelfItemsChange={setShelfItems} volume={playback.volume * 100} brightness={brightness} onVolumeChange={(value) => setPlaybackState({ volume: value / 100 })} onBrightnessChange={setBrightness} />
							</Window>

							<Window
								id="browser"
								title="the internet, probably"
								isOpen={openApps.includes("browser")}
								isFocused={focusedApp === "browser"}
								isMinimized={minimizedApps.includes("browser") || (compactWorkspace && focusedApp !== "browser")}
								onClose={() => handleCloseApp("browser")}
								onMinimize={() => handleMinimizeApp("browser")}
								onFocus={() => setFocusedApp("browser")}
								width={640}
								height={450}
								defaultPosition={positions.browser}
								viewport={viewport}
							>
								<BrowserApp />
							</Window>
						</div>
					</div>

					<EdgeOverlays request={demoRequest} volume={playback.volume * 100} brightness={brightness} onVolumeChange={(value) => setPlaybackState({ volume: value / 100 })} onBrightnessChange={setBrightness} />
					<FamilyNotice />
					{!focusedApp && <button className="desktop-return" onClick={() => handleOpenApp("about")}>Open Bloom · explore & download</button>}
					<Dock
						settings={settings}
						openApps={openApps}
						minimizedApps={minimizedApps}
						onOpenApp={handleOpenApp}
						onCloseApp={handleCloseApp}
					/>
				</>
			)}
		</div>
		</MotionConfig>
	);
}
