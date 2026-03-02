import { create } from "zustand";

interface PlayerState {
  audioUrl: string | null;
  title: string | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  playbackRate: number;
  setAudio: (url: string, title: string) => void;
  setPlaying: (playing: boolean) => void;
  setPosition: (ms: number) => void;
  setDuration: (ms: number) => void;
  cyclePlaybackRate: () => void;
  clear: () => void;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export const usePlayerStore = create<PlayerState>((set, get) => ({
  audioUrl: null,
  title: null,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  playbackRate: 1,

  setAudio: (url, title) =>
    set({ audioUrl: url, title, isPlaying: false, positionMs: 0, durationMs: 0 }),

  setPlaying: (playing) => set({ isPlaying: playing }),

  setPosition: (ms) => set({ positionMs: ms }),

  setDuration: (ms) => set({ durationMs: ms }),

  cyclePlaybackRate: () => {
    const current = get().playbackRate;
    const idx = PLAYBACK_RATES.indexOf(current);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    set({ playbackRate: next });
  },

  clear: () =>
    set({
      audioUrl: null,
      title: null,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
    }),
}));
