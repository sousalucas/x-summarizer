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
} from "@nestjs/common";
import type { Response } from "express";
import { isValidThreadUrl } from "@x-storyteller/shared";
import type {
  ResolveThreadResponse,
  ThreadStatusResponse,
} from "@x-storyteller/shared";
import { ThreadResolverService } from "./thread-resolver.service";
import { AudioCacheService } from "./audio-cache.service";

@Controller("threads")
export class ThreadsController {
  constructor(
    private readonly threadResolver: ThreadResolverService,
    private readonly audioCache: AudioCacheService,
  ) {}

  @Post("resolve")
  async resolve(
    @Body() body: { url: string },
  ): Promise<ResolveThreadResponse> {
    if (!body.url || !isValidThreadUrl(body.url)) {
      throw new BadRequestException("Invalid X/Twitter thread URL");
    }

    return this.threadResolver.startResolving(body.url);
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
}
