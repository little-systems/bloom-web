// The two Qt globals the shell's JavaScript uses, for the browser.
export const Qt = {
	// QML colours: channels 0-1.
	rgba: (r, g, b, a) => ({ r, g, b, a }),
	md5: () => { throw new Error("Qt.md5 is not available on the web"); },
};
