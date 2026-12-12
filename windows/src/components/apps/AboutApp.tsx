import { useState, useEffect } from "react";
import { Coffee, Download, ArrowUpRight } from "lucide-react";
import { LINUX_URL } from "../LinuxNotice";
import { bundledReleases } from "../../data/releases";
import TextPressure from "../TextPressure";

interface AboutAppProps {
	githubUrl: string;
	downloadUrl: string;
	accentColor: string;
	onOpenApp: (appId: string) => void;
}

type ReleaseAsset = { name: string; browser_download_url: string };
type LatestRelease = { tag_name: string; assets: ReleaseAsset[] };
type ArchitectureHints = {
	getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>;
};

export default function AboutApp({ githubUrl, downloadUrl, accentColor, onOpenApp }: AboutAppProps) {
	const [releaseInfo, setReleaseInfo] = useState({
		version: bundledReleases[0].tag_name,
		downloadUrl: downloadUrl
	});

	useEffect(() => {
		const controller = new AbortController();
		const uaData = (navigator as Navigator & { userAgentData?: ArchitectureHints }).userAgentData;
		const architecture = uaData?.getHighEntropyValues?.(["architecture"]).catch(() => undefined);

		Promise.all([
			fetch("https://api.github.com/repos/little-systems/bloom/releases/latest", {
				signal: controller.signal
			}).then(async (response): Promise<LatestRelease> => {
				if (!response.ok) throw new Error("Could not load the latest Bloom release");
				return response.json();
			}),
			architecture
		])
			.then(([release, hints]) => {
				if (controller.signal.aborted || !release.tag_name) return;
				const assets = release.assets ?? [];
				const preferred = hints?.architecture === "arm" ? "_arm64-setup.exe" : "_x64-setup.exe";
				const asset =
					assets.find(({ name }) => name.endsWith(preferred)) ??
					assets.find(({ name }) => name.endsWith("_x64-setup.exe"));
				setReleaseInfo({
					version: release.tag_name,
					downloadUrl: asset?.browser_download_url ?? downloadUrl
				});
			})
			.catch(() => {
				// The release page remains available when the GitHub API cannot be reached.
			});

		return () => controller.abort();
	}, [downloadUrl]);

	return (
		<div className="relative h-full w-full bg-transparent text-white flex flex-col select-none font-sans">
			<style>{`
        @keyframes aboutGlow {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.7; }
        }
      `}</style>

			{/* Background glow */}
			<div className="absolute inset-0 pointer-events-none overflow-hidden">
				<div
					className="absolute top-[30%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full"
					style={{
						background: `radial-gradient(circle, ${accentColor}12 0%, transparent 65%)`,
						filter: "blur(70px)",
						animation: "aboutGlow 5s ease-in-out infinite"
					}}
				/>
			</div>

			{/* Content */}
			<div className="about-content relative z-10 flex flex-col min-h-full px-7 pt-5 pb-5">
				{/* Top bar */}
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2">
						<img src="/bloom.png" alt="" className="w-4 h-4 object-contain opacity-60" />
						<span className="text-[9px] font-bold tracking-[0.2em] uppercase text-white/25">
							Bloom
						</span>
					</div>
					<div className="flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.05] rounded-full px-2 py-0.5">
						<span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
						<span className="text-[8px] font-bold text-white/45 font-mono">
							{releaseInfo.version}
						</span>
					</div>
				</div>

				{/* Hero */}
				<div className="about-hero flex-1 flex flex-col items-center justify-center py-3">
					{/* Big icon — rotates on hover */}
					<div className="group cursor-default">
						<img
							src="/bloom.png"
							alt="Bloom"
							className="w-12 h-12 object-contain transition-transform duration-500 ease-out group-hover:rotate-180"
						/>
					</div>

					{/* Title */}
					<div className="w-full mt-3 h-[110px] shrink-0">
						<TextPressure
							text="BLOOM"
							flex
							alpha={false}
							stroke={false}
							width
							weight
							italic
							textColor="#ffffff"
							strokeColor="#5227FF"
							minFontSize={48}
							invertWeight
						/>
					</div>
					<p
						className="text-[13px] text-white/50 mt-1 italic"
						style={{ fontFamily: "var(--font-display)" }}
					>
						your windows, alive.
					</p>

					{/* Tagline */}
					<p className="text-[12px] text-white/55 mt-3 max-w-[340px] text-center leading-relaxed">
						Your apps, music, and controls. Always within reach.
					</p>
				</div>

				<div className="explore-shortcuts" aria-label="Explore the demo">
					<button onClick={() => onOpenApp("features")}>Explore features <ArrowUpRight size={12} /></button>
					<button onClick={() => onOpenApp("music")}>Try music</button>
					<button onClick={() => onOpenApp("changelog")}>What’s new</button>
				</div>
				{/* Bottom actions */}
				<div className="flex gap-2.5 mt-auto">
					<a
						href={releaseInfo.downloadUrl}
						target="_blank"
						rel="noopener noreferrer"
						className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[11px] font-bold text-black transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
						style={{
							background: accentColor,
							boxShadow: `0 8px 24px -6px ${accentColor}40`
						}}
					>
						<Download size={12} strokeWidth={2.5} />
						Get Bloom for Windows
					</a>
					<a
						href={githubUrl}
						target="_blank"
						rel="noopener noreferrer"
						className="flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.07] text-[11px] font-semibold text-white/70 transition-all active:scale-[0.98] cursor-pointer"
					>
						GitHub
						<ArrowUpRight size={10} />
					</a>
				</div>
				<a className="linux-download" href={LINUX_URL} target="_blank" rel="noopener noreferrer">On Linux? Meet Bloom Dots <ArrowUpRight size={12} /></a>
				<a className="support-link" href="https://buymeacoffee.com/sehaz" target="_blank" rel="noopener noreferrer"><Coffee size={13} /> Help Bloom get signed · Buy me a coffee <ArrowUpRight size={12} /></a>
			</div>
		</div>
	);
}
