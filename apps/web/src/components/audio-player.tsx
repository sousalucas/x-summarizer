"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { usePlayerStore } from "@/store/player-store";
import { Button } from "@/components/ui/button";
import { Play, Pause, Volume2, Loader2 } from "lucide-react";

export function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isReady, setIsReady] = useState(false);
  const {
    audioUrl,
    title,
    isPlaying,
    positionMs,
    durationMs,
    playbackRate,
    setPlaying,
    setPosition,
    setDuration,
    cyclePlaybackRate,
  } = usePlayerStore();

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    setIsReady(false);
    audio.src = audioUrl;
    audio.load();
  }, [audioUrl]);

  const handleCanPlay = useCallback(() => {
    setIsReady(true);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying && isReady) {
      audio.play().catch(() => setPlaying(false));
    } else if (!isPlaying) {
      audio.pause();
    }
  }, [isPlaying, isReady, setPlaying]);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (audio) setPosition(audio.currentTime * 1000);
  }, [setPosition]);

  const handleLoadedMetadata = useCallback(() => {
    const audio = audioRef.current;
    if (audio) setDuration(audio.duration * 1000);
  }, [setDuration]);

  const handleEnded = useCallback(() => {
    setPlaying(false);
    setPosition(0);
  }, [setPlaying, setPosition]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = Number(e.target.value) / 1000;
    audio.currentTime = newTime;
    setPosition(newTime * 1000);
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  if (!audioUrl) return null;

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onCanPlay={handleCanPlay}
        onEnded={handleEnded}
        preload="auto"
      />

      {title && (
        <div className="flex items-center gap-2 text-sm">
          <Volume2 className="h-4 w-4 text-primary" />
          <span className="truncate text-muted-foreground">{title}</span>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => setPlaying(!isPlaying)}
          disabled={!isReady}
        >
          {!isReady ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-5 w-5" />
          ) : (
            <Play className="h-5 w-5 ml-0.5" />
          )}
        </Button>

        <div className="flex flex-1 items-center gap-2">
          <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
            {formatTime(positionMs)}
          </span>
          <input
            type="range"
            min={0}
            max={durationMs || 0}
            value={positionMs}
            onChange={handleSeek}
            className="flex-1 h-1 cursor-pointer appearance-none rounded-full bg-border accent-primary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
          />
          <span className="w-10 text-xs text-muted-foreground tabular-nums">
            {formatTime(durationMs)}
          </span>
        </div>

        <button
          onClick={cyclePlaybackRate}
          className="min-w-[3rem] rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors tabular-nums"
        >
          {playbackRate}x
        </button>
      </div>
    </div>
  );
}
