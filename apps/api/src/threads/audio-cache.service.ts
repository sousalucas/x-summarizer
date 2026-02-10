import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { join } from "node:path";

@Injectable()
export class AudioCacheService {
  private readonly cacheDir: string;
  private readonly pathMap = new Map<string, string>();

  constructor(config: ConfigService) {
    this.cacheDir = config.get<string>("AUDIO_CACHE_DIR", "./cache/audio");
  }

  buildKey(tweetId: string, voiceId: string, text: string): string {
    return createHash("sha256")
      .update(`${tweetId}:${voiceId}:${text}`)
      .digest("hex");
  }

  async has(segmentId: string, threadId: string): Promise<boolean> {
    const dir = await this.ensureDir(threadId);
    try {
      await access(join(dir, `${segmentId}.mp3`));
      return true;
    } catch {
      return false;
    }
  }

  async get(segmentId: string, threadId?: string): Promise<Buffer | null> {
    if (threadId) {
      const filePath = join(this.cacheDir, threadId, `${segmentId}.mp3`);
      try {
        return await readFile(filePath);
      } catch {
        return null;
      }
    }

    const cached = this.pathMap.get(segmentId);
    if (cached) {
      try {
        return await readFile(cached);
      } catch {
        return null;
      }
    }
    return null;
  }

  async set(
    segmentId: string,
    threadId: string,
    audioBuffer: Buffer,
  ): Promise<void> {
    const dir = await this.ensureDir(threadId);
    const filePath = join(dir, `${segmentId}.mp3`);
    await writeFile(filePath, audioBuffer);
    this.pathMap.set(segmentId, filePath);
  }

  private async ensureDir(threadId: string): Promise<string> {
    const dir = join(this.cacheDir, threadId);
    await mkdir(dir, { recursive: true });
    return dir;
  }
}
