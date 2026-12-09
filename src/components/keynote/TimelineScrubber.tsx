import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { KEYNOTE_ACTS, type KeynoteActId } from "../../lib/keynote";

interface TimelineScrubberProps {
  activeActId: KeynoteActId;
  progress: number;
  isPlaying: boolean;
  soundEnabled: boolean;
  visible: boolean;
  onSelectAct: (index: number) => void;
  onTogglePlay: () => void;
  onToggleSound: () => void;
}

export function TimelineScrubber({
  activeActId,
  progress,
  isPlaying,
  soundEnabled,
  visible,
  onSelectAct,
  onTogglePlay,
  onToggleSound,
}: TimelineScrubberProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3 transition-all duration-500"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0,0,0)" : "translate3d(0,12px,0)",
      }}
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/[0.11] bg-black/75 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause tour" : "Play tour"}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/[0.08] text-white/85 transition hover:bg-white/[0.16] hover:text-white"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
        </button>

        <div className="hidden items-center gap-0.5 px-1 md:flex" role="tablist" aria-label="Tour chapters">
          {KEYNOTE_ACTS.map((act) => {
            const isActive = act.id === activeActId;
            const span = Math.max(0.0001, act.end - act.start);
            const fill = Math.max(0, Math.min(1, (progress - act.start) / span));
            return (
              <button
                key={act.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectAct(act.index)}
                className={`relative cursor-pointer overflow-hidden rounded-full border-0 px-2.5 py-1 text-[11px] font-medium tracking-[-0.01em] transition ${
                  isActive
                    ? "bg-white/[0.14] text-white"
                    : "bg-transparent text-white/45 hover:bg-white/[0.06] hover:text-white/80"
                }`}
              >
                <span className="relative z-10">{act.shortLabel}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-[2px] bg-white/75"
                    style={{ width: `${(fill * 100).toFixed(1)}%` }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Compact progress dots on mobile */}
        <div className="flex items-center gap-1.5 px-2 md:hidden" role="tablist" aria-label="Tour chapters">
          {KEYNOTE_ACTS.map((act) => {
            const isActive = act.id === activeActId;
            return (
              <button
                key={act.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={act.shortLabel}
                onClick={() => onSelectAct(act.index)}
                className={`h-1.5 cursor-pointer rounded-full border-0 transition-all ${
                  isActive ? "w-5 bg-white" : "w-1.5 bg-white/30"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? "Mute ambient audio" : "Enable ambient audio"}
          className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 transition ${
            soundEnabled
              ? "bg-white text-black"
              : "bg-white/[0.06] text-white/60 hover:bg-white/[0.14] hover:text-white"
          }`}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
