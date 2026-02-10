import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThreadsModule } from "./threads/threads.module";
import { HealthController } from "./health.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThreadsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
