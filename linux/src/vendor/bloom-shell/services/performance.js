// Generated from bloom-dots shell/services/performance.js by export-shell-js.mjs. Do not edit;
// change the shell and run the export again.
// Low-power mode (spec §6): forced on or off, or following the battery. Pure.
function isLow(mode, onBattery) {
	return mode === "on" || (mode === "auto" && onBattery);
}

export { isLow };
