import { Injectable, Logger } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";
import type { SummaryFormat, UserProfile, UserProfileResponse } from "@x-summarizer/shared";

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private readonly supabase: SupabaseService) {}

  async getProfile(userId: string): Promise<UserProfile> {
    const client = this.supabase.getClient();

    const { data, error } = await client
      .from("user_profiles")
      .select("id, email, created_at, updated_at")
      .eq("id", userId)
      .single();

    if (error || !data) {
      this.logger.warn(
        `Profile not found for user ${userId}, creating default profile`,
      );

      const { data: newData, error: insertError } = await client
        .from("user_profiles")
        .upsert({ id: userId })
        .select("id, email, created_at, updated_at")
        .single();

      if (insertError || !newData) {
        throw new Error(
          `Failed to create profile for user ${userId}: ${insertError?.message}`,
        );
      }

      return this.mapToProfile(newData);
    }

    return this.mapToProfile(data);
  }

  async getProfileResponse(userId: string): Promise<UserProfileResponse> {
    const profile = await this.getProfile(userId);
    return { profile };
  }

  async recordThreadGeneration(
    userId: string,
    threadId: string,
    threadUrl: string,
    tweetCount: number,
    _format: SummaryFormat = "text",
  ): Promise<void> {
    await this.supabase.getClient().from("thread_generations").insert({
      user_id: userId,
      thread_id: threadId,
      thread_url: threadUrl,
      tweet_count: tweetCount,
    });
  }

  private mapToProfile(data: Record<string, unknown>): UserProfile {
    return {
      id: data.id as string,
      email: data.email as string | null,
      createdAt: data.created_at as string,
      updatedAt: data.updated_at as string,
    };
  }
}
