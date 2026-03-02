import { Inject, Injectable, Logger } from "@nestjs/common";
import { nanoid } from "nanoid";
import type {
  ResolvedThread,
  ThreadStatus,
  ResolveThreadResponse,
  ThreadStatusResponse,
} from "@x-summarizer/shared";
import { THREAD_FETCHER, type ThreadFetcher } from "./thread-fetcher.service";
import { VoiceAssignerService } from "./voice-assigner.service";
import { AudioGeneratorService } from "./audio-generator.service";
import { UserService } from "../user/user.service";

interface ThreadJob {
  threadId: string;
  userId: string;
  status: ThreadStatus;
  progress: number;
  thread?: ResolvedThread;
  error?: string;
}

@Injectable()
export class ThreadResolverService {
  private readonly logger = new Logger(ThreadResolverService.name);
  private readonly jobs = new Map<string, ThreadJob>();

  constructor(
    @Inject(THREAD_FETCHER) private readonly threadFetcher: ThreadFetcher,
    private readonly voiceAssigner: VoiceAssignerService,
    private readonly audioGenerator: AudioGeneratorService,
    private readonly userService: UserService,
  ) {}

  async startResolving(
    url: string,
    userId: string,
    maxTweets: number,
  ): Promise<ResolveThreadResponse> {
    const threadId = nanoid(12);

    const job: ThreadJob = {
      threadId,
      userId,
      status: "resolving",
      progress: 0,
    };
    this.jobs.set(threadId, job);

    this.resolveInBackground(threadId, url, userId, maxTweets).catch((err) => {
      this.logger.error(
        `Thread resolution failed: ${err.message}`,
        err.stack,
      );
      const j = this.jobs.get(threadId);
      if (j) {
        j.status = "error";
        j.error = err instanceof Error ? err.message : "Unknown error";
      }
    });

    return { threadId, status: "resolving" };
  }

  getStatus(threadId: string): ThreadStatusResponse | null {
    const job = this.jobs.get(threadId);
    if (!job) return null;

    return {
      threadId: job.threadId,
      status: job.status,
      progress: job.progress,
      thread: job.thread,
      error: job.error,
    };
  }

  private async resolveInBackground(
    threadId: string,
    url: string,
    userId: string,
    maxTweets: number,
  ): Promise<void> {
    const job = this.jobs.get(threadId)!;

    // Step 1: Fetch thread from X API
    this.logger.log(`Fetching thread from X API: ${url}`);
    job.status = "resolving";
    job.progress = 10;
    const rawThread = await this.threadFetcher.fetchThread(url);

    // Apply per-tier tweet limit
    const tweets = rawThread.tweets.slice(0, maxTweets);

    // Step 2: Assign voices
    this.logger.log(
      `Assigning voices to ${rawThread.users.length} participants`,
    );
    job.progress = 20;
    const usersWithVoices = this.voiceAssigner.assignVoices(rawThread.users);

    // Step 3: Generate audio
    this.logger.log(`Generating audio for ${tweets.length} tweets`);
    job.status = "generating_audio";
    const audioSegments = await this.audioGenerator.generateForThread(
      threadId,
      tweets,
      usersWithVoices,
      (audioProgress) => {
        job.progress = 20 + Math.round(audioProgress * 0.8);
      },
    );

    // Step 4: Build the resolved thread
    const totalDurationMs = audioSegments.reduce(
      (sum, s) => sum + s.durationMs,
      0,
    );

    const firstTweet = tweets[0];
    const title =
      firstTweet.text.length > 80
        ? firstTweet.text.slice(0, 80) + "..."
        : firstTweet.text;

    job.thread = {
      id: threadId,
      originalUrl: url,
      title,
      users: usersWithVoices,
      tweets,
      audioSegments,
      totalDurationMs,
      resolvedAt: new Date().toISOString(),
    };

    job.status = "ready";
    job.progress = 100;
    this.logger.log(
      `Thread ${threadId} ready (${audioSegments.length} segments)`,
    );

    // Record usage after successful generation
    await this.userService.recordThreadGeneration(
      userId,
      threadId,
      url,
      tweets.length,
    );
  }
}
