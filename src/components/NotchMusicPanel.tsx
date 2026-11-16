import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { PlayIcon, PauseIcon, SkipBackIcon, SkipForwardIcon, VolumeLowIcon, VolumeHighIcon, MusicNoteIcon, HeadphonesIcon } from "../icons";

const MARQUEE_SPEED = 30;
const MARQUEE_MIN_DURATION = 5;
const IDLE_LEVELS = [0.18, 0.18, 0.18, 0.18, 0.18];

export const Visualizer = memo(function Visualizer({
	isPlaying,
	frames,
	bars = 5,
	height = 20
}: {
	isPlaying: boolean;
	frames: number[];
	bars?: number;
	height?: number;
}) {
	const data = [...IDLE_LEVELS.slice(0, bars)];
	for (let i = 0; i < bars; i++) {
		if (frames[i] !== undefined) data[i] = frames[i];
	}

	return (
		<div
			className="visualizer-horizontal"
			style={{ height: `${height}px`, width: `${bars * 6}px` }}
		>
			{data.map((value, i) => (
				<motion.div
					key={i}
					className="bar-horizontal"
					animate={{
						scaleY: isPlaying ? Math.max(0.2, value) : 0.1,
						opacity: isPlaying ? 0.95 : 0.5
					}}
					transition={{ type: "spring", stiffness: 600, damping: 30, mass: 0.5 }}
				/>
			))}
		</div>
	);
});

function TitleMarquee({ title }: { title: string }) {
	const textRef = useRef<HTMLSpanElement>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const [isOverflowing, setIsOverflowing] = useState(false);
	const [scrollDistance, setScrollDistance] = useState(0);
	const [scrollDuration, setScrollDuration] = useState(8);

	useEffect(() => {
		const measure = () => {
			if (textRef.current && containerRef.current) {
				const textWidth = textRef.current.scrollWidth;
				const containerWidth = containerRef.current.clientWidth;
				const overflow = textWidth > containerWidth;
				setIsOverflowing(overflow);
				if (overflow) {
					const distance = textWidth - containerWidth;
					setScrollDistance(distance);
					setScrollDuration(Math.max(distance / MARQUEE_SPEED, MARQUEE_MIN_DURATION));
				}
			}
		};
		measure();
		const observer = new ResizeObserver(measure);
		if (containerRef.current) observer.observe(containerRef.current);
		return () => observer.disconnect();
	}, [title]);

	return (
		<div ref={containerRef} className="premium-title-wrap">
			<span
				ref={textRef}
				className={`premium-title ${isOverflowing ? "marquee" : ""}`}
				style={
					{
						"--scroll-distance": isOverflowing ? `-${scrollDistance}px` : undefined,
						"--scroll-duration": `${scrollDuration}s`
					} as CSSProperties
				}
			>
				{title}
			</span>
		</div>
	);
}


interface MusicPanelProps {
 title: string; artist: string; albumArtUrl?: string; isPlaying: boolean; volume: number; visualizerData: number[];
 onVolumeChange: (value: number) => void; onTogglePlay: () => void; onPrevious: () => void; onNext: () => void; onAudioOutput: () => void;
}

export function NotchMusicPanel({ title, artist, albumArtUrl, isPlaying, volume, visualizerData, onVolumeChange, onTogglePlay, onPrevious: skipPrevious, onNext: skipNext, onAudioOutput }: MusicPanelProps) {
	const prevFront = useAnimation();
	const prevBack = useAnimation();
	const nextFront = useAnimation();
	const nextBack = useAnimation();
	const animatePrev = useCallback(async () => {
		prevFront.set({ x: 0 });
		prevBack.set({ x: 30 });
		prevFront.start({ x: -30, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } });
		await prevBack.start({ x: 0, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } });
		skipPrevious();
	}, [skipPrevious, prevFront, prevBack]);

	const animateNext = useCallback(async () => {
		nextFront.set({ x: 0 });
		nextBack.set({ x: -30 });
		nextFront.start({ x: 30, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } });
		await nextBack.start({ x: 0, transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } });
		skipNext();
	}, [skipNext, nextFront, nextBack]);

 return (
<div className="compact-premium-layout">
											<div className="album-art-section">
												<motion.div
													className="premium-album-art"
													whileHover={{ scale: 1.05 }}
													whileTap={{ scale: 0.95 }}
												>
													<AnimatePresence mode="wait" initial={false}>
														{albumArtUrl ? (
															<motion.img
																key={`art-${albumArtUrl}`}
																src={albumArtUrl}
																alt="Art"
																initial={{ rotateY: 90, opacity: 0 }}
																animate={{ rotateY: 0, opacity: 1 }}
																exit={{ rotateY: -90, opacity: 0 }}
																transition={{ duration: 0.3, ease: "easeInOut" }}
																style={{ width: "100%", height: "100%", objectFit: "cover" }}
															/>
														) : (
															<motion.div
																key="placeholder"
																className="art-placeholder-mini"
																initial={{ rotateY: 90, opacity: 0 }}
																animate={{ rotateY: 0, opacity: 1 }}
																exit={{ rotateY: -90, opacity: 0 }}
																transition={{ duration: 0.3, ease: "easeInOut" }}
															>
																<MusicNoteIcon size={32} className="music-placeholder-svg" />
															</motion.div>
														)}
													</AnimatePresence>
												</motion.div>
											</div>

											<div className="metadata-controls-section-middle">
												<div className="track-header-row">
													<div className="track-info-middle">
														<TitleMarquee title={title} />
														<span className="premium-artist">{artist}</span>
													</div>
													<div className="header-visualizer-wrap">
														<div className="header-visualizer">
															<Visualizer
																isPlaying={isPlaying}
																frames={visualizerData}
																height={18}
															/>
														</div>
														<motion.button
															className="classic-audio-output-btn"
															onClick={(e) => {
																e.stopPropagation();
																onAudioOutput();
															}}
															whileTap={{ scale: 0.9 }}
															title="Audio Output"
														>
															<HeadphonesIcon size={20} style={{ opacity: 0.5 }} />
														</motion.button>
													</div>
												</div>

												<div className="controls-row-sleek">
													<motion.button
														aria-label="Previous track" className="sleek-btn previous-btn"
														onClick={(e) => {
															e.stopPropagation();
															animatePrev();
														}}
														whileHover={{ scale: 1.2 }}
														whileTap={{ scale: 0.9 }}
														transition={{ type: "spring", stiffness: 400, damping: 25 }}
													>
														<div
															style={{
																position: "relative",
																width: 32,
																height: 16,
																overflow: "hidden"
															}}
														>
															<motion.div
																animate={prevBack}
																style={{
																	position: "absolute",
																	inset: 0,
																	display: "flex",
																	alignItems: "center",
																	justifyContent: "center"
																}}
															>
																<SkipBackIcon size={32} />
															</motion.div>
															<motion.div
																animate={prevFront}
																style={{
																	position: "absolute",
																	inset: 0,
																	display: "flex",
																	alignItems: "center",
																	justifyContent: "center"
																}}
															>
																<SkipBackIcon size={32} />
															</motion.div>
														</div>
													</motion.button>

													<motion.button
														aria-label={isPlaying ? "Pause" : "Play"} className="sleek-btn play-pause-btn-floating"
														onClick={(e) => {
															e.stopPropagation();
															onTogglePlay();
														}}
														whileHover={{ scale: 1.2 }}
														whileTap={{ scale: 0.95 }}
														transition={{ type: "spring", stiffness: 400, damping: 25 }}
													>
														<AnimatePresence mode="wait" initial={false}>
															<motion.div
																key={isPlaying ? "pause" : "play"}
																initial={{ opacity: 0, scale: 0.8 }}
																animate={{ opacity: 1, scale: 1 }}
																exit={{ opacity: 0, scale: 0.8 }}
																transition={{ duration: 0.15 }}
																style={{
																	display: "flex",
																	alignItems: "center",
																	justifyContent: "center"
																}}
															>
																{isPlaying ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
															</motion.div>
														</AnimatePresence>
													</motion.button>

													<motion.button
														aria-label="Next track" className="sleek-btn next-btn"
														onClick={(e) => {
															e.stopPropagation();
															animateNext();
														}}
														whileHover={{ scale: 1.2 }}
														whileTap={{ scale: 0.9 }}
														transition={{ type: "spring", stiffness: 400, damping: 25 }}
													>
														<div
															style={{
																position: "relative",
																width: 32,
																height: 16,
																overflow: "hidden"
															}}
														>
															<motion.div
																animate={nextBack}
																style={{
																	position: "absolute",
																	inset: 0,
																	display: "flex",
																	alignItems: "center",
																	justifyContent: "center"
																}}
															>
																<SkipForwardIcon size={32} />
															</motion.div>
															<motion.div
																animate={nextFront}
																style={{
																	position: "absolute",
																	inset: 0,
																	display: "flex",
																	alignItems: "center",
																	justifyContent: "center"
																}}
															>
																<SkipForwardIcon size={32} />
															</motion.div>
														</div>
													</motion.button>
												</div>

												<div className="volume-slider-container">
													<VolumeLowIcon size={12} style={{ opacity: 0.5 }} />
													<div className="slider-track-premium">
														<input
															type="range"
															min="0"
															max="1"
															step="0.01"
															aria-label="Volume"
														value={volume}
															onChange={(e) =>
																onVolumeChange(parseFloat(e.target.value))
															}
															onPointerDown={(e) => e.stopPropagation()}
															onClick={(e) => e.stopPropagation()}
															className="premium-slider"
														/>
														<div
															className="slider-progress-fill"
															style={{ width: `${volume * 100}%` }}
														/>
													</div>
													<VolumeHighIcon size={14} style={{ opacity: 0.5 }} />
												</div>
											</div>
										</div>
 );
}
