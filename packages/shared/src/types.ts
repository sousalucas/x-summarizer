export interface ThreadUser {
  id: string;
  username: string;
  displayName: string;
  profileImageUrl: string;
  assignedVoiceId: string;
  assignedVoiceName: string;
}

export interface Tweet {
  id: string;
  text: string;
  authorId: string;
  createdAt: string;
  inReplyToTweetId?: string;
  position: number;
}

export interface AudioSegment {
  id: string;
  tweetId: string;
  audioUrl: string;
  durationMs: number;
  mimeType: string;
}

export type ThreadStatus =
  | "pending"
  | "resolving"
  | "generating_audio"
  | "ready"
  | "error";

export interface ResolvedThread {
  id: string;
  originalUrl: string;
  title: string;
  users: ThreadUser[];
  tweets: Tweet[];
  audioSegments: AudioSegment[];
  totalDurationMs: number;
  resolvedAt: string;
}

export interface ResolveThreadRequest {
  url: string;
}

export interface ResolveThreadResponse {
  threadId: string;
  status: ThreadStatus;
}

export interface ThreadStatusResponse {
  threadId: string;
  status: ThreadStatus;
  progress: number;
  thread?: ResolvedThread;
  error?: string;
}

// ── Thread Summary ──────────────────────────────────────────

export type SummaryFormat = "text" | "audio";

export type SummaryStatus =
  | "pending"
  | "summarizing"
  | "generating_audio"
  | "ready"
  | "error";

export interface ThreadSummary {
  jobId: string;
  originalUrl: string;
  title: string;
  summaryText: string;
  format: SummaryFormat;
  audioUrl?: string;
  audioDurationMs?: number;
  createdAt: string;
}

export interface SummarizeThreadResponse {
  jobId: string;
  status: SummaryStatus;
}

export interface SummaryStatusResponse {
  jobId: string;
  status: SummaryStatus;
  progress: number;
  summary?: ThreadSummary;
  error?: string;
}

// ── Library ─────────────────────────────────────────────────

export interface LibrarySummary {
  id: string;
  url: string;
  title: string;
  summaryText: string;
  format: SummaryFormat;
  audioUrl?: string;
  audioDurationMs?: number;
  authorName: string | null;
  authorUsername: string | null;
  createdAt: string;
}

export interface LibraryResponse {
  summaries: LibrarySummary[];
}

// ── User ─────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  email: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfileResponse {
  profile: UserProfile;
}
