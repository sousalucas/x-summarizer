import { Inject, Injectable, Logger } from "@nestjs/common";
import { nanoid } from "nanoid";
import { parseBuffer } from "music-metadata";
import type {
  SummaryFormat,
  SummaryStatus,
  ThreadSummary,
  SummarizeThreadResponse,
  SummaryStatusResponse,
  LibrarySummary,
  LibraryResponse,
} from "@x-summarizer/shared";
import { SUMMARY_VOICE, MAX_THREAD_TWEETS } from "@x-summarizer/shared";
import { THREAD_FETCHER, type ThreadFetcher } from "./thread-fetcher.service";
import { OpenAiService } from "./openai.service";
import { ElevenLabsService } from "./elevenlabs.service";
import { UserService } from "../user/user.service";
import { SupabaseService } from "../supabase/supabase.service";

interface SummaryJob {
  jobId: string;
  userId: string;
  status: SummaryStatus;
  progress: number;
  summary?: ThreadSummary;
  error?: string;
}

@Injectable()
export class SummaryService {
  private readonly logger = new Logger(SummaryService.name);
  private readonly jobs = new Map<string, SummaryJob>();

  constructor(
    @Inject(THREAD_FETCHER) private readonly threadFetcher: ThreadFetcher,
    private readonly openai: OpenAiService,
    private readonly elevenlabs: ElevenLabsService,
    private readonly userService: UserService,
    private readonly supabase: SupabaseService,
  ) {}

  async startSummarizing(
    url: string,
    format: SummaryFormat,
    userId: string,
    language: string = "en",
  ): Promise<SummarizeThreadResponse> {
    // Check DB cache first — return immediately if this URL+format+language was already summarized
    // This allows limit-reached users to still view previously summarized threads
    const cached = await this.findCachedSummary(url, format, language);
    if (cached) {
      this.logger.log(`DB cache hit for ${url} (format: ${format})`);
      const jobId = nanoid(12);
      const job: SummaryJob = {
        jobId,
        userId,
        status: "ready",
        progress: 100,
        summary: {
          jobId,
          originalUrl: cached.url,
          title: cached.title,
          summaryText: cached.summary_text,
          format: cached.format as SummaryFormat,
          audioUrl: cached.audio_url ?? undefined,
          audioDurationMs: cached.audio_duration_ms ?? undefined,
          createdAt: cached.created_at,
        },
      };
      this.jobs.set(jobId, job);
      return { jobId, status: "ready" };
    }

    // Check if an in-flight job already exists for this URL+format
    for (const [, job] of this.jobs) {
      if (
        job.summary?.originalUrl === url &&
        job.summary?.format === format &&
        job.status !== "error"
      ) {
        this.logger.log(`In-flight hit for ${url}, returning job ${job.jobId}`);
        return { jobId: job.jobId, status: job.status };
      }
    }

    const jobId = nanoid(12);
    const job: SummaryJob = {
      jobId,
      userId,
      status: "summarizing",
      progress: 0,
    };
    this.jobs.set(jobId, job);

    this.runInBackground(jobId, url, format, userId, MAX_THREAD_TWEETS, language).catch(
      (err) => {
        this.logger.error(`Summary failed: ${err.message}`, err.stack);
        const j = this.jobs.get(jobId);
        if (j) {
          j.status = "error";
          j.error = err instanceof Error ? err.message : "Unknown error";
        }
      },
    );

    return { jobId, status: "summarizing" };
  }

  getStatus(jobId: string): SummaryStatusResponse | null {
    const job = this.jobs.get(jobId);
    if (!job) return null;

    return {
      jobId: job.jobId,
      status: job.status,
      progress: job.progress,
      summary: job.summary,
      error: job.error,
    };
  }


  private async findCachedSummary(url: string, format: SummaryFormat, language: string) {
    const { data, error } = await this.supabase
      .getClient()
      .from("thread_summaries")
      .select("*")
      .eq("url", url)
      .eq("format", format)
      .eq("language", language)
      .single();

    if (error || !data) return null;
    return data;
  }

  async listByUser(userId: string): Promise<LibraryResponse> {
    const { data, error } = await this.supabase
      .getClient()
      .from("thread_summaries")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      this.logger.error(`Failed to list summaries: ${error.message}`);
      return { summaries: [] };
    }

    const summaries: LibrarySummary[] = (data ?? []).map((row) => ({
      id: row.id,
      url: row.url,
      title: row.title,
      summaryText: row.summary_text,
      format: row.format as SummaryFormat,
      audioUrl: row.audio_url ?? undefined,
      audioDurationMs: row.audio_duration_ms ?? undefined,
      authorName: row.author_name ?? null,
      authorUsername: row.author_username ?? null,
      createdAt: row.created_at,
    }));

    return { summaries };
  }

  private async persistSummary(
    url: string,
    format: SummaryFormat,
    language: string,
    title: string,
    summaryText: string,
    userId: string,
    audioUrl?: string,
    audioDurationMs?: number,
    authorName?: string,
    authorUsername?: string,
  ) {
    const { error } = await this.supabase
      .getClient()
      .from("thread_summaries")
      .upsert(
        {
          url,
          format,
          language,
          title,
          summary_text: summaryText,
          audio_url: audioUrl ?? null,
          audio_duration_ms: audioDurationMs ?? null,
          user_id: userId,
          author_name: authorName ?? null,
          author_username: authorUsername ?? null,
        },
        { onConflict: "url,format,language" },
      );

    if (error) {
      this.logger.error(`Failed to persist summary cache: ${error.message}`);
    }
  }

  private async runInBackground(
    jobId: string,
    url: string,
    format: SummaryFormat,
    userId: string,
    maxTweets: number,
    language: string,
  ): Promise<void> {
    const job = this.jobs.get(jobId)!;

    // Step 1: Fetch thread from X API
    this.logger.log(`Fetching thread for summary: ${url}`);
    job.progress = 10;
    const rawThread = await this.threadFetcher.fetchThread(url);
    const tweets = rawThread.tweets.slice(0, maxTweets);
    job.progress = 30;

    // Step 2: Summarize with GPT
    this.logger.log(`Summarizing ${tweets.length} tweets with GPT`);
    const { title, summary: summaryText } =
      await this.openai.summarizeThread(tweets, rawThread.users, language);
    job.progress = 70;

    // Step 3: Optional audio generation
    let audioUrl: string | undefined;
    let audioDurationMs: number | undefined;

    if (format === "audio") {
      job.status = "generating_audio";
      this.logger.log(`Generating summary audio for job ${jobId}`);

      const voiceId = SUMMARY_VOICE.id;

      const audioBuffer = await this.elevenlabs.generateSpeech(
        summaryText,
        voiceId,
      );

      const metadata = await parseBuffer(audioBuffer, {
        mimeType: "audio/mpeg",
      });
      audioDurationMs = Math.round((metadata.format.duration || 0) * 1000);

      // Upload to Supabase Storage for persistent access
      const storagePath = `summaries/${jobId}.mp3`;
      const { error: uploadError } = await this.supabase
        .getClient()
        .storage.from("audio")
        .upload(storagePath, audioBuffer, {
          contentType: "audio/mpeg",
          upsert: true,
        });

      if (uploadError) {
        this.logger.error(`Failed to upload audio: ${uploadError.message}`);
        throw new Error(`Audio upload failed: ${uploadError.message}`);
      }

      const { data: publicUrlData } = this.supabase
        .getClient()
        .storage.from("audio")
        .getPublicUrl(storagePath);

      audioUrl = publicUrlData.publicUrl;
      job.progress = 95;
    }

    // Extract author info from the first tweet's author
    const firstTweetAuthorId = tweets[0]?.authorId;
    const author = firstTweetAuthorId
      ? rawThread.users.find((u) => u.id === firstTweetAuthorId)
      : undefined;

    // Step 4: Persist to DB cache
    await this.persistSummary(
      url,
      format,
      language,
      title,
      summaryText,
      userId,
      audioUrl,
      audioDurationMs,
      author?.displayName,
      author?.username,
    );

    // Step 5: Done
    job.summary = {
      jobId,
      originalUrl: url,
      title,
      summaryText,
      format,
      audioUrl,
      audioDurationMs,
      createdAt: new Date().toISOString(),
    };
    job.status = "ready";
    job.progress = 100;
    this.logger.log(`Summary ${jobId} ready (format: ${format})`);

    // Record usage (counts as 1 thread generation)
    await this.userService.recordThreadGeneration(
      userId,
      jobId,
      url,
      tweets.length,
      format,
    );
  }
}
