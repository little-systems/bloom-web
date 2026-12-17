// Generated from bloom-dots shell/modules/onboarding/onboarding.js by export-shell-js.mjs. Do not edit;
// change the shell and run the export again.

// The first-run guide's state (~/.local/state/bloom/onboarding.json): a fresh
// install writes {"completed": false}; anything else, including no file at all
// (installed before the guide existed), never opens it unasked.
function pending(text) {
	try {
		return JSON.parse(text).completed === false;
	} catch (error) {
		return false;
	}
}

function serialize(completed) {
	return JSON.stringify({ completed: !!completed }).replace(":", ": ") + "\n";
}

export { pending, serialize };
