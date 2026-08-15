import { useState, useRef, useEffect, useCallback } from "react";
import {
  Cancel01Icon,
  PlayIcon,
  PauseIcon,
  VolumeHighIcon,
  VolumeMute01Icon,
  Folder01Icon,
  ArrowLeft01Icon,
  RotateLeft01Icon,
  RotateRight01Icon,
  RepeatIcon,
  Maximize02Icon,
  Minimize02Icon,
  MusicNote01Icon,
} from "hugeicons-react";
import { motion, AnimatePresence } from "motion/react";
import { AudioWaveform } from "@/components/ui/AudioWaveform";
import { showItemInFolder } from "@/lib/api";
import { cn, formatDuration } from "@/lib/utils";

interface MediaPreviewModalProps {
  filePath: string | null;
  onClose: () => void;
}

export function MediaPreviewModal({ filePath, onClose }: MediaPreviewModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [isLooping, setIsLooping] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [splashAction, setSplashAction] = useState<"play" | "pause" | null>(null);

  const hideControlsTimer = useRef<NodeJS.Timeout | null>(null);

  const isAudio = Boolean(filePath && /\.(mp3|m4a|wav|flac|opus|ogg|aac)$/i.test(filePath));
  const mediaSrc = filePath
    ? `vidyoza-media://local/?path=${encodeURIComponent(filePath)}`
    : "";

  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    if (isPlaying) {
      hideControlsTimer.current = setTimeout(() => {
        setShowControls(false);
      }, 2800);
    }
  }, [isPlaying]);

  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
      setSplashAction("play");
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
      setSplashAction("pause");
    }
    setTimeout(() => setSplashAction(null), 500);
    resetHideTimer();
  }, [resetHideTimer]);

  const skipTime = useCallback(
    (delta: number) => {
      if (!videoRef.current) return;
      const target = Math.max(0, Math.min(duration, videoRef.current.currentTime + delta));
      videoRef.current.currentTime = target;
      setCurrentTime(target);
      resetHideTimer();
    },
    [duration, resetHideTimer],
  );

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    const next = !isMuted;
    videoRef.current.muted = next;
    setIsMuted(next);
    resetHideTimer();
  }, [isMuted, resetHideTimer]);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      const muted = val === 0;
      videoRef.current.muted = muted;
      setIsMuted(muted);
    }
    resetHideTimer();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    }
    resetHideTimer();
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const changeSpeed = (spd: number) => {
    setPlaybackSpeed(spd);
    if (videoRef.current) {
      videoRef.current.playbackRate = spd;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          document.exitFullscreen();
        } else {
          onClose();
        }
      } else if (e.key === " " || e.key === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        skipTime(-10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        skipTime(10);
      } else if (e.key === "m") {
        toggleMute();
      } else if (e.key === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, togglePlay, skipTime, toggleMute]);

  if (!filePath) return null;

  const fileName = filePath.split(/[\\/]/).pop() || "Media";
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <AnimatePresence>
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onMouseMove={resetHideTimer}
        className="fixed inset-0 z-50 flex flex-col bg-[#07090e] text-white select-none overflow-hidden"
      >
        {/* 1. Cinema Top Bar */}
        <div
          className={cn(
            "absolute top-0 inset-x-0 z-30 flex items-center justify-between p-4 sm:p-5 bg-gradient-to-b from-black/80 via-black/40 to-transparent transition-opacity duration-300",
            showControls ? "opacity-100" : "opacity-0 pointer-events-none",
          )}
        >
          {/* Back & Filename */}
          <div className="flex items-center gap-3 min-w-0 max-w-2xl">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white/90 backdrop-blur-md border border-white/10 transition-colors cursor-pointer"
            >
              <ArrowLeft01Icon size={14} />
              <span>Back</span>
            </button>

            <span className="rounded-md bg-[var(--accent)] px-2 py-0.5 font-mono text-[10px] font-bold text-white uppercase tracking-wider shrink-0 shadow-xs">
              {isAudio ? "Studio Audio" : "Cinema Video"}
            </span>

            <span className="font-display font-bold text-xs sm:text-sm text-white/90 truncate drop-shadow-sm">
              {fileName}
            </span>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => showItemInFolder(filePath)}
              title="Show in Explorer / Finder"
              className="flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 hover:text-white backdrop-blur-md border border-white/10 transition-colors cursor-pointer"
            >
              <Folder01Icon size={13} />
              <span className="hidden sm:inline">Open Folder</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen (F)"}
              className="flex size-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white backdrop-blur-md border border-white/10 transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize02Icon size={14} /> : <Maximize02Icon size={14} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close Player (Esc)"
              className="flex size-8 items-center justify-center rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 hover:text-rose-200 backdrop-blur-md border border-rose-500/30 transition-colors cursor-pointer"
            >
              <Cancel01Icon size={15} />
            </button>
          </div>
        </div>

        {/* 2. Main Cinema Stage */}
        <div
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          className="relative flex-1 flex items-center justify-center w-full h-full bg-[#05070a] cursor-pointer overflow-hidden"
        >
          {/* Native HTML5 Video/Audio with local media stream */}
          <video
            ref={videoRef}
            src={mediaSrc}
            autoPlay
            preload="auto"
            playsInline
            loop={isLooping}
            onTimeUpdate={() => {
              if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
            }}
            onLoadedMetadata={() => {
              if (videoRef.current) {
                setDuration(videoRef.current.duration);
                videoRef.current.play().catch(() => {});
              }
            }}
            onError={(e) => {
              console.error("[Player] Video playback error:", e);
            }}
            onEnded={() => {
              if (!isLooping) setIsPlaying(false);
            }}
            className={cn(
              "w-full h-full object-contain",
              isAudio && "hidden",
            )}
          />

          {/* Audio Visualizer Stage (When Playing Audio) */}
          {isAudio && (
            <div className="flex flex-col items-center justify-center space-y-6 max-w-md text-center p-6">
              {/* Vinyl Disc Artwork */}
              <div
                className={cn(
                  "relative size-44 sm:size-56 rounded-full bg-gradient-to-tr from-zinc-950 via-zinc-900 to-zinc-800 border-4 border-zinc-800/80 shadow-2xl flex items-center justify-center transition-transform duration-700",
                  isPlaying && "animate-spin [animation-duration:8s]",
                )}
              >
                <div className="size-20 rounded-full bg-[var(--accent)] text-white flex items-center justify-center font-display font-black text-xl shadow-lg border-2 border-white/20">
                  <MusicNote01Icon size={32} />
                </div>
              </div>

              {/* Title & Animated Waveform */}
              <div className="space-y-3">
                <h3 className="font-display font-bold text-base sm:text-lg text-white/95 line-clamp-1">
                  {fileName}
                </h3>
                <AudioWaveform active={isPlaying} bars={24} className="h-10" />
              </div>
            </div>
          )}

          {/* Animated Click Splash Ripple */}
          <AnimatePresence>
            {splashAction && (
              <motion.div
                initial={{ scale: 0.5, opacity: 0.9 }}
                animate={{ scale: 1.2, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="pointer-events-none absolute flex size-20 items-center justify-center rounded-full bg-black/60 text-[var(--accent)] backdrop-blur-md border border-white/20 shadow-2xl"
              >
                {splashAction === "play" ? <PlayIcon size={36} /> : <PauseIcon size={36} />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 3. Floating Cinema Bottom Controls */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "absolute bottom-0 inset-x-0 z-30 p-4 sm:p-6 bg-gradient-to-t from-black/90 via-black/60 to-transparent space-y-3 transition-opacity duration-300",
            showControls ? "opacity-100" : "opacity-0 pointer-events-none",
          )}
        >
          {/* Custom Full-Width Progress Scrub Bar */}
          <div className="relative group/track flex items-center w-full h-4 cursor-pointer">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
            />
            {/* Track Background */}
            <div className="w-full h-1.5 rounded-full bg-white/20 group-hover/track:h-2.5 transition-all overflow-hidden relative">
              {/* Active Progress Fill */}
              <div
                className="h-full bg-[var(--accent)] relative transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Controls Bar Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left Controls: Play, Skips, Time */}
            <div className="flex items-center gap-3">
              {/* Main Play/Pause Button */}
              <button
                type="button"
                onClick={togglePlay}
                className="flex size-10 items-center justify-center rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} className="ml-0.5" />}
              </button>

              {/* Skip -10s */}
              <button
                type="button"
                onClick={() => skipTime(-10)}
                title="Rewind 10s (Left Arrow)"
                className="flex size-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <RotateLeft01Icon size={15} />
              </button>

              {/* Skip +10s */}
              <button
                type="button"
                onClick={() => skipTime(10)}
                title="Forward 10s (Right Arrow)"
                className="flex size-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <RotateRight01Icon size={15} />
              </button>

              {/* Time Display */}
              <div className="font-mono text-xs text-white/80 pl-1">
                <span className="font-bold text-white">{formatDuration(currentTime)}</span>
                <span className="text-white/40 mx-1">/</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Right Controls: Volume, Speed, Loop, Fullscreen */}
            <div className="flex items-center gap-3">
              {/* Volume Slider */}
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  {isMuted || volume === 0 ? <VolumeMute01Icon size={15} /> : <VolumeHighIcon size={15} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-16 h-1 accent-[var(--accent)] cursor-pointer"
                />
              </div>

              {/* Playback Speed Switcher */}
              <div className="flex items-center bg-white/10 backdrop-blur-md rounded-lg p-0.5 border border-white/10">
                {[1.0, 1.25, 1.5, 2.0].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => changeSpeed(spd)}
                    className={cn(
                      "px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer",
                      playbackSpeed === spd
                        ? "bg-[var(--accent)] text-white shadow-xs"
                        : "text-white/70 hover:text-white",
                    )}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              {/* Loop Toggle */}
              <button
                type="button"
                onClick={() => setIsLooping(!isLooping)}
                title={isLooping ? "Repeat On" : "Repeat Off"}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg border transition-colors cursor-pointer",
                  isLooping
                    ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                    : "bg-white/10 hover:bg-white/20 text-white/70 hover:text-white border-white/10",
                )}
              >
                <RepeatIcon size={14} />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
