import { Injectable, Logger } from "@nestjs/common";
import { parseThreadUrl, MAX_THREAD_TWEETS } from "@x-summarizer/shared";
import type { Tweet, ThreadUser } from "@x-summarizer/shared";
import type { RawThreadData } from "./x-api.service";
import type { ThreadFetcher } from "./thread-fetcher.service";

/**
 * Public bearer token embedded in Twitter's web app JS bundle.
 * Used for unauthenticated guest-level access to the GraphQL API.
 */
const GUEST_BEARER =
  "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs=1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";

/**
 * GraphQL query ID for TweetDetail — returns full conversation thread.
 * This ID is extracted from Twitter's web bundle and may change over time.
 * If requests start returning 404, update this value.
 */
const TWEET_DETAIL_QUERY_ID = "nBS-WpgA6ZG0CyNHD517JQ";

const TWEET_DETAIL_FEATURES = {
  rweb_tipjar_consumption_enabled: true,
  responsive_web_graphql_exclude_directive_enabled: true,
  verified_phone_label_enabled: false,
  creator_subscriptions_tweet_preview_api_enabled: true,
  responsive_web_graphql_timeline_navigation_enabled: true,
  responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
  communities_web_enable_tweet_community_results_fetch: true,
  c9s_tweet_anatomy_moderator_badge_enabled: true,
  articles_preview_enabled: true,
  responsive_web_edit_tweet_api_enabled: true,
  graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
  view_counts_everywhere_api_enabled: true,
  longform_notetweets_consumption_enabled: true,
  responsive_web_twitter_article_tweet_consumption_enabled: true,
  tweet_awards_web_tipping_enabled: false,
  creator_subscriptions_quote_tweet_preview_enabled: false,
  freedom_of_speech_not_reach_fetch_enabled: true,
  standardized_nudges_misinfo: true,
  tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
  rweb_video_timestamps_enabled: true,
  longform_notetweets_rich_text_read_enabled: true,
  longform_notetweets_inline_media_enabled: true,
  responsive_web_enhance_cards_enabled: false,
};

const FIELD_TOGGLES = {
  withArticleRichContentState: true,
  withArticlePlainText: false,
  withGrokAnalyze: false,
  withDisallowedReplyControls: false,
};

@Injectable()
export class XScraperService implements ThreadFetcher {
  private readonly logger = new Logger(XScraperService.name);
  private guestToken: string | null = null;

  async fetchThread(url: string): Promise<RawThreadData> {
    const parsed = parseThreadUrl(url);
    if (!parsed) throw new Error("Invalid thread URL");

    this.logger.log(`Scraping thread: ${url}`);

    const detail = await this.fetchTweetDetail(parsed.tweetId);
    return this.parseTweetDetail(detail, parsed.tweetId);
  }

  private async activateGuestToken(): Promise<string> {
    const res = await fetch(
      "https://api.x.com/1.1/guest/activate.json",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${GUEST_BEARER}` },
      },
    );

    if (!res.ok) {
      throw new Error(`Guest token activation failed: ${res.status}`);
    }

    const data = (await res.json()) as { guest_token: string };
    return data.guest_token;
  }

  private async getGuestToken(): Promise<string> {
    if (!this.guestToken) {
      this.guestToken = await this.activateGuestToken();
      this.logger.log("Activated new guest token");
    }
    return this.guestToken;
  }

  private async fetchTweetDetail(tweetId: string): Promise<unknown> {
    const variables = JSON.stringify({
      focalTweetId: tweetId,
      with_rux_injections: false,
      rankingMode: "Relevance",
      includePromotedContent: true,
      withCommunity: true,
      withQuickPromoteEligibilityTweetFields: true,
      withBirdwatchNotes: true,
      withVoice: true,
    });

    const features = JSON.stringify(TWEET_DETAIL_FEATURES);
    const fieldToggles = JSON.stringify(FIELD_TOGGLES);

    const params = new URLSearchParams({ variables, features, fieldToggles });
    const endpoint = `https://x.com/i/api/graphql/${TWEET_DETAIL_QUERY_ID}/TweetDetail?${params}`;

    const doFetch = async (token: string) => {
      const res = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${GUEST_BEARER}`,
          "x-guest-token": token,
          "content-type": "application/json",
        },
      });
      return res;
    };

    let token = await this.getGuestToken();
    let res = await doFetch(token);

    // If guest token expired, activate a new one and retry once
    if (res.status === 403 || res.status === 401) {
      this.logger.warn("Guest token expired, refreshing…");
      this.guestToken = null;
      token = await this.getGuestToken();
      res = await doFetch(token);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(
        `TweetDetail request failed: ${res.status} — ${body.slice(0, 200)}`,
      );
    }

    return res.json();
  }

  // ---------------------------------------------------------------------------
  // Response parsing
  // ---------------------------------------------------------------------------

  private parseTweetDetail(raw: unknown, focalTweetId: string): RawThreadData {
    const instructions = this.dig(
      raw,
      "data",
      "threaded_conversation_with_injections_v2",
      "instructions",
    ) as unknown[];

    if (!Array.isArray(instructions)) {
      throw new Error("Unexpected TweetDetail response shape");
    }

    const tweetsMap = new Map<string, Tweet>();
    const usersMap = new Map<
      string,
      Omit<ThreadUser, "assignedVoiceId" | "assignedVoiceName">
    >();

    let conversationId = focalTweetId;

    for (const instruction of instructions) {
      const entries = (instruction as Record<string, unknown>).entries;
      if (!Array.isArray(entries)) continue;

      for (const entry of entries) {
        // Each entry can be a single tweet or a "conversationthread" module
        this.extractFromEntry(
          entry as Record<string, unknown>,
          tweetsMap,
          usersMap,
        );
      }
    }

    // Determine conversation ID from the focal tweet
    const focalTweet = tweetsMap.get(focalTweetId);
    if (focalTweet) {
      conversationId = focalTweetId;
    }

    // Sort by createdAt and assign positions
    const sortedTweets = Array.from(tweetsMap.values()).sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    sortedTweets.forEach((t, i) => (t.position = i));

    return {
      conversationId,
      tweets: sortedTweets.slice(0, MAX_THREAD_TWEETS),
      users: Array.from(usersMap.values()),
    };
  }

  private extractFromEntry(
    entry: Record<string, unknown>,
    tweets: Map<string, Tweet>,
    users: Map<
      string,
      Omit<ThreadUser, "assignedVoiceId" | "assignedVoiceName">
    >,
  ): void {
    // Single tweet entry
    const tweetResult = this.dig(
      entry,
      "content",
      "itemContent",
      "tweet_results",
      "result",
    );
    if (tweetResult) {
      this.extractTweet(
        tweetResult as Record<string, unknown>,
        tweets,
        users,
      );
    }

    // Conversation thread module (replies grouped together)
    const items = this.dig(entry, "content", "items") as unknown[];
    if (Array.isArray(items)) {
      for (const item of items) {
        const nestedResult = this.dig(
          item,
          "item",
          "itemContent",
          "tweet_results",
          "result",
        );
        if (nestedResult) {
          this.extractTweet(
            nestedResult as Record<string, unknown>,
            tweets,
            users,
          );
        }
      }
    }
  }

  private extractTweet(
    result: Record<string, unknown>,
    tweets: Map<string, Tweet>,
    users: Map<
      string,
      Omit<ThreadUser, "assignedVoiceId" | "assignedVoiceName">
    >,
  ): void {
    // Handle "TweetWithVisibilityResults" wrapper
    if (result.__typename === "TweetWithVisibilityResults") {
      result = (result.tweet ?? {}) as Record<string, unknown>;
    }

    if (result.__typename !== "Tweet") return;

    const legacy = result.legacy as Record<string, unknown> | undefined;
    if (!legacy) return;

    const tweetId = legacy.id_str as string;
    if (!tweetId || tweets.has(tweetId)) return;

    const userResults = this.dig(
      result,
      "core",
      "user_results",
      "result",
    ) as Record<string, unknown> | undefined;
    const userLegacy = userResults?.legacy as
      | Record<string, unknown>
      | undefined;
    const userId = (userResults?.rest_id as string) ?? "";

    if (userId && userLegacy && !users.has(userId)) {
      users.set(userId, {
        id: userId,
        username: (userLegacy.screen_name as string) ?? "",
        displayName: (userLegacy.name as string) ?? "",
        profileImageUrl:
          (userLegacy.profile_image_url_https as string) ?? "",
      });
    }

    tweets.set(tweetId, {
      id: tweetId,
      text: (legacy.full_text as string) ?? (legacy.text as string) ?? "",
      authorId: userId,
      createdAt:
        (legacy.created_at as string) ??
        new Date().toISOString(),
      inReplyToTweetId:
        (legacy.in_reply_to_status_id_str as string) ?? undefined,
      position: 0,
    });
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /** Safely traverse a nested object by keys. */
  private dig(obj: unknown, ...keys: string[]): unknown {
    let current: unknown = obj;
    for (const key of keys) {
      if (current == null || typeof current !== "object") return undefined;
      current = (current as Record<string, unknown>)[key];
    }
    return current;
  }
}
