import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sun, Volume2, VolumeX } from "lucide-react";
import type { DemoRequest } from "../lib/demo";
import "./EdgeOverlays.css";

export function EdgeControl({ kind, value, onChange }: { kind: "volume" | "brightness"; value: number; onChange: (value: number) => void }) {
	const previous = useRef(value || 70);
	const label = kind === "volume" ? "Volume" : "Brightness";
	return <div className={`demo-edge-control ${kind}`}>
		<div className="demo-edge-track">
			<motion.div className="demo-edge-fill" initial={false} animate={{ height: `${value}%` }} transition={{ type: "spring", stiffness: 300, damping: 35 }} />
			<input type="range" min="0" max="100" value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} />
		</div>
		<button aria-label={value ? `Minimize ${label.toLowerCase()}` : `Restore ${label.toLowerCase()}`} title={`${label} · ${Math.round(value)}%`} onClick={() => {
			if (value) previous.current = value;
			onChange(value ? 0 : previous.current);
		}}>{kind === "brightness" ? <Sun size={17} /> : value ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
	</div>;
}

export default function EdgeOverlays({ request, volume, brightness, onVolumeChange, onBrightnessChange }: {
	request: DemoRequest | null; volume: number; brightness: number;
	onVolumeChange: (value: number) => void; onBrightnessChange: (value: number) => void;
}) {
	// The overlays show for an "overlays" request until it is dismissed, 6 s after the last touch.
	const [dismissed, setDismissed] = useState<DemoRequest | null>(null);
	const visible = request?.target === "overlays" && dismissed !== request;
	const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
	const clear = () => { if (timeout.current) clearTimeout(timeout.current); };
	const dismissLater = () => { clear(); timeout.current = setTimeout(() => setDismissed(request), 6000); };
	useEffect(() => {
		if (request?.target !== "overlays") return;
		timeout.current = setTimeout(() => setDismissed(request), 6000);
		return () => { if (timeout.current) clearTimeout(timeout.current); };
	}, [request]);
	return <AnimatePresence>{visible && <>
		<motion.div className="demo-edge-overlay left" initial={{ x: -52 }} animate={{ x: 0 }} exit={{ x: -52 }} transition={{ type: "spring", stiffness: 400, damping: 35 }} onPointerEnter={clear} onPointerLeave={dismissLater}>
			<EdgeControl kind="volume" value={volume} onChange={(value) => { onVolumeChange(value); dismissLater(); }} />
		</motion.div>
		<motion.div className="demo-edge-overlay right" initial={{ x: 52 }} animate={{ x: 0 }} exit={{ x: 52 }} transition={{ type: "spring", stiffness: 400, damping: 35 }} onPointerEnter={clear} onPointerLeave={dismissLater}>
			<EdgeControl kind="brightness" value={brightness} onChange={(value) => { onBrightnessChange(value); dismissLater(); }} />
		</motion.div>
	</>}</AnimatePresence>;
}
