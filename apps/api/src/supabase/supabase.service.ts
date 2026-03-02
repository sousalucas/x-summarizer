import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

@Injectable()
export class SupabaseService {
  private readonly client: SupabaseClient;

  constructor(config: ConfigService) {
    this.client = createClient(
      config.getOrThrow<string>("SUPABASE_URL"),
      config.getOrThrow<string>("SUPABASE_SECRET_KEY"),
    );
  }

  getClient(): SupabaseClient {
    return this.client;
  }

  async getUserFromToken(token: string) {
    const {
      data: { user },
      error,
    } = await this.client.auth.getUser(token);
    if (error || !user) return null;
    return user;
  }
}
