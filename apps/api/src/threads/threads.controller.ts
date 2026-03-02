import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Res,
  HttpStatus,
  BadRequestException,
  NotFoundException,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { isValidThreadUrl, MAX_THREAD_TWEETS } from "@x-summarizer/shared";
import type {
  ResolveThreadResponse,
  ThreadStatusResponse,
  SummaryFormat,
  SummarizeThreadResponse,
  SummaryStatusResponse,
  LibraryResponse,
} from "@x-summarizer/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/user.decorator";
import { ThreadResolverService } from "./thread-resolver.service";
import { AudioCacheService } from "./audio-cache.service";
import { SummaryService } from "./summary.service";

@Controller("threads")
@UseGuards(AuthGuard)
export class ThreadsController {
  constructor(
    private readonly threadResolver: ThreadResolverService,
    private readonly audioCache: AudioCacheService,
    private readonly summaryService: SummaryService,
  ) {}

  @Post("resolve")
  async resolve(
    @Body() body: { url: string },
    @CurrentUser() user: { id: string },
  ): Promise<ResolveThreadResponse> {
    if (!body.url || !isValidThreadUrl(body.url)) {
      throw new BadRequestException("Invalid X/Twitter thread URL");
    }

    return this.threadResolver.startResolving(body.url, user.id, MAX_THREAD_TWEETS);
  }

  @Get("summaries")
  async listSummaries(
    @CurrentUser() user: { id: string },
  ): Promise<LibraryResponse> {
    return this.summaryService.listByUser(user.id);
  }

  @Get(":threadId")
  getStatus(
    @Param("threadId") threadId: string,
  ): ThreadStatusResponse {
    const result = this.threadResolver.getStatus(threadId);
    if (!result) {
      throw new NotFoundException("Thread not found");
    }
    return result;
  }

  @Get(":threadId/audio/:index")
  async getAudio(
    @Param("threadId") threadId: string,
    @Param("index") index: string,
    @Res() res: Response,
  ) {
    const segmentIndex = parseInt(index, 10);
    const status = this.threadResolver.getStatus(threadId);

    if (!status || status.status !== "ready" || !status.thread) {
      throw new NotFoundException("Thread or audio not found");
    }

    const segment = status.thread.audioSegments[segmentIndex];
    if (!segment) {
      throw new NotFoundException("Audio segment not found");
    }

    const audioBuffer = await this.audioCache.get(segment.id, threadId);
    if (!audioBuffer) {
      throw new NotFoundException("Audio file not found in cache");
    }

    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Length": audioBuffer.length.toString(),
      "Accept-Ranges": "bytes",
    });
    res.status(HttpStatus.OK).send(audioBuffer);
  }

  @Post("summarize")
  async summarize(
    @Body() body: { url: string; format?: SummaryFormat; language?: string },
    @CurrentUser() user: { id: string },
  ): Promise<SummarizeThreadResponse> {
    if (!body.url || !isValidThreadUrl(body.url)) {
      throw new BadRequestException("Invalid X/Twitter thread URL");
    }

    const format: SummaryFormat = body.format || "text";
    const language = body.language || "en";

    return this.summaryService.startSummarizing(
      body.url,
      format,
      user.id,
      language,
    );
  }

  @Get("summary/:jobId")
  getSummaryStatus(
    @Param("jobId") jobId: string,
  ): SummaryStatusResponse {
    const result = this.summaryService.getStatus(jobId);
    if (!result) {
      throw new NotFoundException("Summary job not found");
    }
    return result;
  }

}
