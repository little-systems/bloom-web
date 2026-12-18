import { test } from "node:test";
import assert from "node:assert/strict";
import {
	archFromHints,
	archFromUserAgent,
	detectPlatform,
	pickInstaller,
	type NavigatorLike,
	type ReleaseAsset,
} from "../src/lib/download.ts";

// Real user-agent strings. Chromium freezes the Windows one to "Win64; x64",
// even on Windows on Arm.
const UA = {
	edgeWindows:
		"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
	firefoxWindows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
	firefoxWindowsArm: "Mozilla/5.0 (Windows NT 10.0; ARM64; rv:133.0) Gecko/20100101 Firefox/133.0",
	windows32: "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
	safariMac:
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
	firefoxLinux: "Mozilla/5.0 (X11; Linux aarch64; rv:133.0) Gecko/20100101 Firefox/133.0",
	iphone:
		"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
};

/** A Chromium navigator whose client hints report `values`. */
function chromium(platform: string, values: Record<string, unknown> | Error, userAgent = UA.edgeWindows): NavigatorLike {
	return {
		userAgent,
		userAgentData: {
			platform,
			getHighEntropyValues: () => (values instanceof Error ? Promise.reject(values) : Promise.resolve(values)),
		},
	};
}

// The v3.11.0 release's assets.
const RELEASE: ReleaseAsset[] = [
	"bloom_3.11.0_arm64-setup.exe",
	"bloom_3.11.0_arm64-setup.exe.sig",
	"bloom_3.11.0_arm64_en-US.msi",
	"bloom_3.11.0_arm64_en-US.msi.sig",
	"bloom_3.11.0_x64-setup.exe",
	"bloom_3.11.0_x64-setup.exe.sig",
	"bloom_3.11.0_x64_en-US.msi",
	"bloom_3.11.0_x64_en-US.msi.sig",
	"latest.json",
].map((name) => ({ name, browser_download_url: `https://example.test/${name}` }));

test("client hints: arm is Arm64, x86 is x64, anything else is unknown", () => {
	assert.equal(archFromHints({ architecture: "arm", bitness: "64" }), "arm64");
	assert.equal(archFromHints({ architecture: "ARM" }), "arm64");
	assert.equal(archFromHints({ architecture: "x86", bitness: "64" }), "x64");
	assert.equal(archFromHints({ architecture: "" }), null);
	assert.equal(archFromHints({}), null);
	assert.equal(archFromHints(undefined), null);
});

test("user agent: Windows strings name their architecture; others name none", () => {
	assert.equal(archFromUserAgent(UA.edgeWindows), "x64");
	assert.equal(archFromUserAgent(UA.firefoxWindows), "x64");
	assert.equal(archFromUserAgent(UA.firefoxWindowsArm), "arm64");
	assert.equal(archFromUserAgent(UA.windows32), null);
	assert.equal(archFromUserAgent(UA.safariMac), null);
	assert.equal(archFromUserAgent(UA.firefoxLinux), null);
});

test("Edge and Chrome on Windows on Arm get Arm64 from client hints, despite the x64 user agent", async () => {
	assert.deepEqual(await detectPlatform(chromium("Windows", { platform: "Windows", architecture: "arm", bitness: "64" })), {
		os: "windows",
		arch: "arm64",
		source: "client-hints",
	});
});

test("Chromium on an Intel or AMD Windows PC gets x64", async () => {
	assert.deepEqual(await detectPlatform(chromium("Windows", { platform: "Windows", architecture: "x86", bitness: "64" })), {
		os: "windows",
		arch: "x64",
		source: "client-hints",
	});
});

test("when client hints fail or hang, the user agent decides", async () => {
	assert.deepEqual(await detectPlatform(chromium("Windows", new Error("blocked"))), {
		os: "windows",
		arch: "x64",
		source: "user-agent",
	});
	const hanging: NavigatorLike = {
		userAgent: UA.edgeWindows,
		userAgentData: { platform: "Windows", getHighEntropyValues: () => new Promise(() => {}) },
	};
	assert.deepEqual(await detectPlatform(hanging, 20), { os: "windows", arch: "x64", source: "user-agent" });
});

test("Firefox and Safari, without client hints, read the user agent", async () => {
	assert.deepEqual(await detectPlatform({ userAgent: UA.firefoxWindows }), { os: "windows", arch: "x64", source: "user-agent" });
	assert.deepEqual(await detectPlatform({ userAgent: UA.firefoxWindowsArm }), {
		os: "windows",
		arch: "arm64",
		source: "user-agent",
	});
	assert.deepEqual(await detectPlatform({ userAgent: UA.windows32 }), { os: "windows", arch: "x64", source: "default" });
});

test("visitors not on Windows are told apart, with no architecture", async () => {
	for (const nav of [
		{ userAgent: UA.safariMac },
		{ userAgent: UA.firefoxLinux },
		{ userAgent: UA.iphone },
		chromium("macOS", { platform: "macOS", architecture: "arm" }, UA.safariMac),
		chromium("Android", { platform: "Android", architecture: "" }),
	]) {
		assert.deepEqual(await detectPlatform(nav), { os: "other", arch: null, source: "none" });
	}
});

test("installers: the matching setup.exe, never a signature", () => {
	assert.deepEqual(pickInstaller(RELEASE, "arm64")?.asset.name, "bloom_3.11.0_arm64-setup.exe");
	assert.deepEqual(pickInstaller(RELEASE, "x64")?.asset.name, "bloom_3.11.0_x64-setup.exe");
});

test("installers: Arm64 falls back to x64, and setup.exe to the MSI", () => {
	const x64Only = RELEASE.filter(({ name }) => !name.includes("arm64"));
	assert.deepEqual(pickInstaller(x64Only, "arm64"), { asset: x64Only.find((a) => a.name.endsWith("_x64-setup.exe")), arch: "x64" });
	const msiOnly = RELEASE.filter(({ name }) => !name.includes("setup"));
	assert.equal(pickInstaller(msiOnly, "arm64")?.asset.name, "bloom_3.11.0_arm64_en-US.msi");
	assert.equal(pickInstaller(msiOnly, "x64")?.asset.name, "bloom_3.11.0_x64_en-US.msi");
});

test("installers: an x64 visitor never gets Arm64, and an empty release gives nothing", () => {
	const armOnly = RELEASE.filter(({ name }) => name.includes("arm64"));
	assert.equal(pickInstaller(armOnly, "x64"), null);
	assert.equal(pickInstaller([], "arm64"), null);
});
