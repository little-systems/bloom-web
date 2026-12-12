import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";

export const LINUX_URL = "https://github.com/little-systems/bloom-dots";

export default function LinuxNotice() {
	const [dismissed, setDismissed] = useState(() => {
		try { return sessionStorage.getItem("bloom-linux-notice") === "dismissed"; }
		catch { return false; }
	});
	return <AnimatePresence>{!dismissed && (
		<motion.aside className="linux-notice" aria-label="Bloom for Linux"
			initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0, duration: 0.15 } }}
			transition={{ delay: 1, duration: 0.3 }}>
			<img src="/bloom.png" alt="" width="32" height="32" />
			<div>
				<span className="notice-eyebrow">ONE BLOOM FAMILY</span>
				<h2>Linux, alive.</h2>
				<p>Meet Bloom Dots for Arch Linux & Hyprland.</p>
				<a href={LINUX_URL} target="_blank" rel="noopener noreferrer">Get Bloom for Linux <ArrowUpRight size={13} /></a>
			</div>
			<button aria-label="Dismiss Linux announcement" onClick={() => {
				setDismissed(true);
				try { sessionStorage.setItem("bloom-linux-notice", "dismissed"); } catch { /* Storage is optional. */ }
			}}><X size={15} /></button>
		</motion.aside>
	)}</AnimatePresence>;
}
