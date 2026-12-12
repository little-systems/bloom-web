import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { BLOOM_PLATFORMS, type BloomPlatformId } from "../lib/platforms";
import "./FamilyNotice.css";

const STORAGE_KEY = "bloom-family-notice";

const CARD_META: Record<BloomPlatformId, { tagline: string; note: string; badge: string }> = {
	windows: { tagline: "the OG", note: "you're here", badge: "OG" },
	macos: { tagline: "notch native", note: "just moved in", badge: "NEW" },
	linux: { tagline: "tiling, tuned", note: "just moved in", badge: "NEW" }
};

function PlatformArt({ id }: { id: BloomPlatformId }) {
	if (id === "windows") {
		return (
			<div className="family-art art-windows" aria-hidden="true">
				<span className="mini-notch" />
				<span className="mini-dock"><i /><i /><i /></span>
			</div>
		);
	}

	if (id === "macos") {
		return (
			<div className="family-art art-macos" aria-hidden="true">
				<span className="mini-menubar"><i /><i /><i /></span>
				<span className="mini-notch" />
				<span className="mini-window"><i /><i /></span>
			</div>
		);
	}

	return (
		<div className="family-art art-linux" aria-hidden="true">
			<span className="mini-tile t1" />
			<span className="mini-tile t2" />
			<span className="mini-tile t3" />
			<span className="mini-term">❯</span>
		</div>
	);
}

function Confetti() {
	return (
		<div className="family-confetti" aria-hidden="true">
			{Array.from({ length: 14 }, (_, index) => <i key={index} />)}
		</div>
	);
}

export default function FamilyNotice() {
	const reducedMotion = useReducedMotion();
	const [dismissed, setDismissed] = useState(() => {
		try { return sessionStorage.getItem(STORAGE_KEY) === "dismissed"; }
		catch { return false; }
	});
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		if (dismissed) return;
		const timer = window.setTimeout(() => setMounted(true), 900);
		return () => window.clearTimeout(timer);
	}, [dismissed]);

	const dismiss = () => {
		setDismissed(true);
		try { sessionStorage.setItem(STORAGE_KEY, "dismissed"); } catch { /* Storage is optional. */ }
	};

	return (
		<AnimatePresence>
			{!dismissed && mounted && (
				<motion.aside
					className="family-notice"
					aria-label="New in the Bloom family"
					initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 430, scale: 0.96 }}
					animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
					exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 430, scale: 0.96 }}
					transition={reducedMotion ? { duration: 0.2 } : { type: "spring", stiffness: 230, damping: 23, mass: 0.9 }}
				>
					{!reducedMotion && <Confetti />}
					<div className="family-notice-glow" aria-hidden="true" />
					<header className="family-notice-head">
						<span className="family-notice-eyebrow">
							<span className="family-notice-dot" />
							New in the family
						</span>
						<button className="family-notice-close" type="button" aria-label="Dismiss family announcement" onClick={dismiss}>
							<X size={14} />
						</button>
					</header>
					<h2 className="family-notice-title">we multiplied.</h2>
					<p className="family-notice-copy">same bloom, two new desktops. macOS and Linux just moved in.</p>
					<div className="family-notice-fan" role="group" aria-label="Pick a desktop to say hi">
						{BLOOM_PLATFORMS.map((platform) => {
							const meta = CARD_META[platform.id];
							const isCurrent = platform.id === "windows";
							const content = (
								<div className="family-card-inner">
									<span className="family-card-tape" aria-hidden="true" />
									<span className={`family-card-badge${isCurrent ? " is-og" : ""}`}>{meta.badge}</span>
									<PlatformArt id={platform.id} />
									<span className="family-card-platform">{platform.label}</span>
									<span className="family-card-tagline">{meta.tagline}</span>
									<span className="family-card-note">{meta.note}</span>
									{!isCurrent && (
										<span className="family-card-arrow" aria-hidden="true"><ArrowUpRight size={11} /></span>
									)}
								</div>
							);
							return isCurrent ? (
								<div key={platform.id} className="family-card is-current" aria-current="page">
									{content}
								</div>
							) : (
								<a
									key={platform.id}
									className="family-card"
									href={platform.url}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={`Open Bloom for ${platform.label}`}
									onClick={dismiss}
								>
									{content}
								</a>
							);
						})}
					</div>
					<footer className="family-notice-foot">
						<span className="family-notice-hint">pick a desktop to say hi</span>
						<button className="family-notice-later" type="button" onClick={dismiss}>not now</button>
					</footer>
				</motion.aside>
			)}
		</AnimatePresence>
	);
}
