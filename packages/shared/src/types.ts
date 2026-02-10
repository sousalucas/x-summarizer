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
