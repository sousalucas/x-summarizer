export const API_PATHS = {
  THREADS_RESOLVE: "/api/threads/resolve",
  THREADS_STATUS: "/api/threads/:threadId",
  THREADS_AUDIO: "/api/threads/:threadId/audio/:index",
  THREADS_SUMMARIZE: "/api/threads/summarize",
  THREADS_SUMMARY_STATUS: "/api/threads/summary/:jobId",
  THREADS_SUMMARY_AUDIO: "/api/threads/summary/:jobId/audio",
  THREADS_LIBRARY: "/api/threads/summaries",
  HEALTH: "/api/health",
  USER_PROFILE: "/api/user/profile",
} as const;

// ElevenLabs premade voices - diverse mix of genders and tones
// IDs sourced from ElevenLabs default voice library
export const VOICE_POOL = [
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "female" as const },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", gender: "male" as const },
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily", gender: "female" as const },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "male" as const },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte", gender: "female" as const },
  { id: "bIHbv24MWmeRgasZH58o", name: "Will", gender: "male" as const },
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica", gender: "female" as const },
  { id: "iP95p4xoKVk53GoZ742B", name: "Chris", gender: "male" as const },
  { id: "nPczCjzI2devNBz1zQrb", name: "Brian", gender: "male" as const },
  { id: "XrExE9yKIg1WjnnlVkGX", name: "Matilda", gender: "female" as const },
];

export const ELEVENLABS_MODEL = "eleven_flash_v2_5";

export const SUMMARY_VOICE = VOICE_POOL[0]; // Sarah - fixed voice for all summaries

export const OPENAI_MODEL = "gpt-4o-mini";

export const MAX_THREAD_TWEETS = 50;

export const THREAD_URL_REGEX =
  /(?:twitter\.com|x\.com)\/(\w+)\/status\/(\d+)/;

