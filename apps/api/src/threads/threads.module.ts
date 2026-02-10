import { Module } from "@nestjs/common";
import { ThreadsController } from "./threads.controller";
import { ThreadResolverService } from "./thread-resolver.service";
import { XApiService } from "./x-api.service";
import { VoiceAssignerService } from "./voice-assigner.service";
import { ElevenLabsService } from "./elevenlabs.service";
import { AudioGeneratorService } from "./audio-generator.service";
import { AudioCacheService } from "./audio-cache.service";

@Module({
  controllers: [ThreadsController],
  providers: [
    ThreadResolverService,
    XApiService,
    VoiceAssignerService,
    ElevenLabsService,
    AudioGeneratorService,
    AudioCacheService,
  ],
})
export class ThreadsModule {}
