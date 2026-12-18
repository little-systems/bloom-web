import { useState, useEffect } from "react";
import { Coffee, Download, ArrowUpRight } from "lucide-react";
import { bundledReleases } from "../../data/releases";
import { ARCH_LABEL, detectPlatform, pickInstaller, type Platform, type ReleaseAsset, type WindowsArch } from "../../lib/download";
import BloomFamily from "../BloomFamily";
import TextPressure from "../TextPressure";

interface AboutAppProps {
	githubUrl: string;
	downloadUrl: string;
	accentColor: string;
	onOpenApp: (appId: string) => void;
}

type LatestRelease = { tag_name: string; html_url?: string; assets?: ReleaseAsset[] };

type ReleaseInfo = {
	version: string;
	/** Where the download button goes: the installer for this PC, or the release page. */
	downloadUrl: string;
	/** The release page, listing every installer. */
	releaseUrl: string;
	/** The installer's architecture, once one is picked for a Windows visitor. */
	arch: WindowsArch | null;
	os: Platform["os"] | null;
};

export default function AboutApp({ githubUrl, downloadUrl, accentColor, onOpenApp }: AboutAppProps) {
	const [releaseInfo, setReleaseInfo] = useState<ReleaseInfo>({
		version: bundledReleases[0].tag_name,
		downloadUrl,
		releaseUrl: downloadUrl,
		arch: null,
		os: null
	});

	useEffect(() => {
		const controller = new AbortController();

		Promise.all([
			fetch("https://api.github.com/repos/little-systems/bloom/releases/latest", {
				signal: controller.signal
			}).then(async (response): Promise<LatestRelease> => {
				if (!response.ok) throw new Error("Could not load the latest Bloom release");
				return response.json();
			}),
			detectPlatform(navigator)
		])
			.then(([release, platform]) => {
				if (controller.signal.aborted || !release.tag_name) return;
				const releaseUrl = release.html_url ?? downloadUrl;
				// Off Windows, the release page lists both installers; on Windows, the one for this PC.
				const picked = platform.arch ? pickInstaller(release.assets ?? [], platform.arch) : null;
				setReleaseInfo({
					version: release.tag_name,
					downloadUrl: picked?.asset.browser_download_url ?? releaseUrl,
					releaseUrl,
					arch: picked?.arch ?? null,
					os: platform.os
				});
			})
			.catch(() => {
				// The release page remains available when the GitHub API cannot be reached.
			});

		return () => controller.abort();
	}, [downloadUrl]);

	const downloadNote =
		releaseInfo.arch !== null
			? `${ARCH_LABEL[releaseInfo.arch]} installer for this PC`
			: releaseInfo.os === "other"
				? "For Windows 10 and 11 PCs, x64 and Arm64"
				: null;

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
				{downloadNote && (
					<p className="download-note" aria-live="polite">
						{downloadNote} ·{" "}
						<a href={releaseInfo.releaseUrl} target="_blank" rel="noopener noreferrer">
							All downloads
						</a>
					</p>
				)}
				<BloomFamily accentColor={accentColor} />
				<a className="support-link" href="https://buymeacoffee.com/sehaz" target="_blank" rel="noopener noreferrer"><Coffee size={13} /> Help Bloom get signed · Buy me a coffee <ArrowUpRight size={12} /></a>
			</div>
		</div>
	);
}
