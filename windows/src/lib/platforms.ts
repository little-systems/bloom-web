export const BLOOM_PLATFORMS = [
	{
		id: "windows",
		label: "Windows",
		url: "https://bloom.sehaz.space"
	},
	{
		id: "macos",
		label: "macOS",
		url: "https://bloom-for-mac.vercel.app"
	},
	{
		id: "linux",
		label: "Linux",
		url: "https://bloom-for-linux.vercel.app"
	}
] as const;

export type BloomPlatformId = (typeof BLOOM_PLATFORMS)[number]["id"];
