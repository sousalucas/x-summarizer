import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import TwitterApi, { type TwitterApiReadOnly } from "twitter-api-v2";
import { parseThreadUrl, MAX_THREAD_TWEETS } from "@x-storyteller/shared";
import type { Tweet, ThreadUser } from "@x-storyteller/shared";

export interface RawThreadData {
  conversationId: string;
  tweets: Tweet[];
  users: Omit<ThreadUser, "assignedVoiceId" | "assignedVoiceName">[];
}

@Injectable()
export class XApiService {
  private readonly client: TwitterApiReadOnly;

  constructor(config: ConfigService) {
    const bearer = config.getOrThrow<string>("X_BEARER_TOKEN");
    this.client = new TwitterApi(bearer).readOnly;
  }

  async fetchThread(url: string): Promise<RawThreadData> {
    const parsed = parseThreadUrl(url);
    if (!parsed) throw new Error("Invalid thread URL");

    // 1. Fetch the root tweet to get conversation_id
    const rootTweet = await this.client.v2.singleTweet(parsed.tweetId, {
      "tweet.fields": [
        "conversation_id",
        "in_reply_to_user_id",
        "author_id",
        "created_at",
        "text",
      ],
      expansions: ["author_id"],
      "user.fields": ["name", "username", "profile_image_url"],
    });

    const conversationId =
      rootTweet.data.conversation_id || parsed.tweetId;

    // 2. Search for all tweets in the conversation
    const searchResult = await this.client.v2.search(
      `conversation_id:${conversationId}`,
      {
        "tweet.fields": [
          "conversation_id",
          "in_reply_to_user_id",
          "author_id",
          "created_at",
          "text",
        ],
        expansions: ["author_id"],
        "user.fields": ["name", "username", "profile_image_url"],
        max_results: Math.min(MAX_THREAD_TWEETS, 100),
      },
    );

    // 3. Collect all tweets (root + search results)
    const allTweetsMap = new Map<string, Tweet>();

    allTweetsMap.set(rootTweet.data.id, {
      id: rootTweet.data.id,
      text: rootTweet.data.text,
      authorId: rootTweet.data.author_id!,
      createdAt: rootTweet.data.created_at!,
      inReplyToTweetId: undefined,
      position: 0,
    });

    if (searchResult.data?.data) {
      for (const tweet of searchResult.data.data) {
        if (!allTweetsMap.has(tweet.id)) {
          allTweetsMap.set(tweet.id, {
            id: tweet.id,
            text: tweet.text,
            authorId: tweet.author_id!,
            createdAt: tweet.created_at!,
            inReplyToTweetId: tweet.in_reply_to_user_id,
            position: 0,
          });
        }
      }
    }

    // 4. Sort by created_at ascending and assign positions
    const sortedTweets = Array.from(allTweetsMap.values()).sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    sortedTweets.forEach((tweet, i) => (tweet.position = i));

    // 5. Collect unique users
    const usersMap = new Map<
      string,
      Omit<ThreadUser, "assignedVoiceId" | "assignedVoiceName">
    >();

    const allIncludes = [
      ...(rootTweet.includes?.users || []),
      ...(searchResult.data?.includes?.users || []),
    ];

    for (const user of allIncludes) {
      if (!usersMap.has(user.id)) {
        usersMap.set(user.id, {
          id: user.id,
          username: user.username,
          displayName: user.name,
          profileImageUrl: user.profile_image_url || "",
        });
      }
    }

    return {
      conversationId,
      tweets: sortedTweets.slice(0, MAX_THREAD_TWEETS),
      users: Array.from(usersMap.values()),
    };
  }
}
