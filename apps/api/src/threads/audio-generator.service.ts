import { Injectable } from "@nestjs/common";
import PQueue from "p-queue";
import { parseBuffer } from "music-metadata";
import type { Tweet, ThreadUser, AudioSegment } from "@x-storyteller/shared";
import { ElevenLabsService } from "./elevenlabs.service";
import { AudioCacheService } from "./audio-cache.service";

@Injectable()
export class AudioGeneratorService {
  private readonly ttsQueue = new PQueue({
    concurrency: 2,
    interval: 1000,
    intervalCap: 2,
  });

  constructor(
    private readonly elevenlabs: ElevenLabsService,
    private readonly audioCache: AudioCacheService,
  ) {}

  async generateForThread(
    threadId: string,
    tweets: Tweet[],
    users: ThreadUser[],
    onProgress: (progress: number) => void,
  ): Promise<AudioSegment[]> {
    const userMap = new Map(users.map((u) => [u.id, u]));
    const segments: AudioSegment[] = [];
    let completed = 0;

    for (const tweet of tweets) {
      const user = userMap.get(tweet.authorId);
      if (!user) continue;

      const segmentId = this.audioCache.buildKey(
        tweet.id,
        user.assignedVoiceId,
        tweet.text,
      );

      const isCached = await this.audioCache.has(segmentId, threadId);
      let durationMs: number;

      if (!isCached) {
        const audioBuffer = await this.ttsQueue.add(async () =>
          this.elevenlabs.generateSpeech(tweet.text, user.assignedVoiceId),
        );

        if (!audioBuffer)
          throw new Error(`Failed to generate audio for tweet ${tweet.id}`);

        const metadata = await parseBuffer(audioBuffer, {
          mimeType: "audio/mpeg",
        });
        durationMs = Math.round((metadata.format.duration || 0) * 1000);

        await this.audioCache.set(segmentId, threadId, audioBuffer);
      } else {
        const cachedBuffer = await this.audioCache.get(segmentId, threadId);
        if (cachedBuffer) {
          const metadata = await parseBuffer(cachedBuffer, {
            mimeType: "audio/mpeg",
          });
          durationMs = Math.round((metadata.format.duration || 0) * 1000);
        } else {
          durationMs = 0;
        }
      }

      segments.push({
        id: segmentId,
        tweetId: tweet.id,
        audioUrl: `/api/threads/${threadId}/audio/${tweet.position}`,
        durationMs,
        mimeType: "audio/mpeg",
      });

      completed++;
      onProgress(Math.round((completed / tweets.length) * 100));
    }

    return segments;
  }
}
