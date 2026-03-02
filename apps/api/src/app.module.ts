import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { SupabaseModule } from "./supabase/supabase.module";
import { AuthModule } from "./auth/auth.module";
import { UserModule } from "./user/user.module";
import { ThreadsModule } from "./threads/threads.module";
import { WebhooksModule } from "./webhooks/webhooks.module";
import { HealthController } from "./health.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SupabaseModule,
    AuthModule,
    UserModule,
    ThreadsModule,
    WebhooksModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
