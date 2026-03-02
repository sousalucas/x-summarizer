import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserModule } from "../user/user.module";
import { ThreadsController } from "./threads.controller";
import { ThreadResolverService } from "./thread-resolver.service";
import { XApiService } from "./x-api.service";
import { XScraperService } from "./x-scraper.service";
import { THREAD_FETCHER } from "./thread-fetcher.service";
import { VoiceAssignerService } from "./voice-assigner.service";
import { ElevenLabsService } from "./elevenlabs.service";
import { AudioGeneratorService } from "./audio-generator.service";
import { AudioCacheService } from "./audio-cache.service";
import { OpenAiService } from "./openai.service";
import { SummaryService } from "./summary.service";

@Module({
  imports: [UserModule],
  controllers: [ThreadsController],
  providers: [
    ThreadResolverService,
    XApiService,
    XScraperService,
    {
      provide: THREAD_FETCHER,
      useFactory: (config: ConfigService, xApi: XApiService, scraper: XScraperService) => {
        const strategy = config.get<string>("THREAD_FETCH_STRATEGY", "api");
        return strategy === "scraper" ? scraper : xApi;
      },
      inject: [ConfigService, XApiService, XScraperService],
    },
    VoiceAssignerService,
    ElevenLabsService,
    AudioGeneratorService,
    AudioCacheService,
    OpenAiService,
    SummaryService,
  ],
})
export class ThreadsModule {}
