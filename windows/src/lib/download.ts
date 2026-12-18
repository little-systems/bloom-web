// Picks the Bloom installer that matches the visitor's PC.
//
// Bloom ships separate x64 and Arm64 Windows installers. Browsers freeze the
// user-agent string, so Chrome and Edge on Windows on Arm still say
// "Win64; x64" there; the real architecture comes from User-Agent Client
// Hints (navigator.userAgentData), which Chromium browsers expose. Browsers
// without them fall back to the user-agent string, and then to x64, which
// Windows 11 on Arm also runs through emulation.

export type WindowsArch = "x64" | "arm64";

export type Platform = {
	/** "windows" when the visitor is on Windows, "other" when they clearly aren't. */
	os: "windows" | "other";
	/** The installer architecture to offer; null off Windows. */
	arch: WindowsArch | null;
	/** What decided the architecture. */
	source: "client-hints" | "user-agent" | "default" | "none";
};

type HighEntropyValues = { platform?: string; architecture?: string; bitness?: string; wow64?: boolean };

export type NavigatorLike = {
	userAgent?: string;
	userAgentData?: {
		platform?: string;
		getHighEntropyValues?: (hints: string[]) => Promise<HighEntropyValues>;
	};
};

export type ReleaseAsset = { name: string; browser_download_url: string };

/** The architecture from client hints: "arm" is Windows on Arm, "x86" is an Intel or AMD PC. */
export function archFromHints(values: HighEntropyValues | undefined): WindowsArch | null {
	const architecture = values?.architecture?.toLowerCase();
	if (architecture === "arm") return "arm64";
	if (architecture === "x86") return "x64";
	return null;
}

/** The architecture a Windows user-agent string names, or null when it names none. */
export function archFromUserAgent(userAgent: string): WindowsArch | null {
	if (!/Windows/i.test(userAgent)) return null;
	if (/\b(ARM64|aarch64|ARM)\b/i.test(userAgent)) return "arm64";
	if (/\b(Win64|x64|WOW64|amd64|x86_64)\b/i.test(userAgent)) return "x64";
	return null;
}

function onWindows(nav: NavigatorLike): boolean | null {
	const platform = nav.userAgentData?.platform;
	if (platform) return platform.toLowerCase() === "windows";
	if (nav.userAgent) return /Windows/i.test(nav.userAgent);
	return null;
}

/** Works out whether the visitor is on Windows, and which installer fits their PC. */
export async function detectPlatform(nav: NavigatorLike, timeoutMs = 1500): Promise<Platform> {
	const windows = onWindows(nav);
	if (windows === false) return { os: "other", arch: null, source: "none" };

	const getHints = nav.userAgentData?.getHighEntropyValues;
	if (getHints) {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const values = await Promise.race([
			getHints.call(nav.userAgentData, ["platform", "architecture", "bitness", "wow64"]).catch(() => undefined),
			new Promise<undefined>((resolve) => {
				timer = setTimeout(resolve, timeoutMs);
			}),
		]).finally(() => clearTimeout(timer));
		if (values?.platform && values.platform.toLowerCase() !== "windows") {
			return { os: "other", arch: null, source: "none" };
		}
		const arch = archFromHints(values);
		if (arch) return { os: "windows", arch, source: "client-hints" };
	}

	const arch = archFromUserAgent(nav.userAgent ?? "");
	if (arch) return { os: "windows", arch, source: "user-agent" };
	return { os: "windows", arch: "x64", source: "default" };
}

/**
 * The setup installer for `arch` among a release's assets. Arm64 falls back to
 * x64, which Windows on Arm runs through emulation; signatures are never picked.
 */
export function pickInstaller(
	assets: readonly ReleaseAsset[],
	arch: WindowsArch,
): { asset: ReleaseAsset; arch: WindowsArch } | null {
	const setup = (a: WindowsArch) => assets.find(({ name }) => name.toLowerCase().endsWith(`_${a}-setup.exe`));
	const msi = (a: WindowsArch) => assets.find(({ name }) => new RegExp(`_${a}_[^/]*\\.msi$`, "i").test(name));
	for (const a of arch === "arm64" ? (["arm64", "x64"] as const) : (["x64"] as const)) {
		const asset = setup(a) ?? msi(a);
		if (asset) return { asset, arch: a };
	}
	return null;
}

export const ARCH_LABEL: Record<WindowsArch, string> = {
	x64: "x64",
	arm64: "Arm64",
};
