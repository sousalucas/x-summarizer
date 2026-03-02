"use client";

import { useEffect } from "react";
import { usePlayerStore } from "@/store/player-store";
import { AudioPlayer } from "@/components/audio-player";

interface AudioPlayerClientProps {
  audioUrl: string;
  title: string;
}

export function AudioPlayerClient({ audioUrl, title }: AudioPlayerClientProps) {
  const setAudio = usePlayerStore((s) => s.setAudio);

  useEffect(() => {
    setAudio(audioUrl, title);
  }, [audioUrl, title, setAudio]);

  return <AudioPlayer />;
}
