import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import OpenAI from "openai";
import type { Tweet } from "@x-summarizer/shared";
import { OPENAI_MODEL } from "@x-summarizer/shared";

@Injectable()
export class OpenAiService {
  private readonly client: OpenAI;

  constructor(config: ConfigService) {
    this.client = new OpenAI({
      apiKey: config.getOrThrow<string>("OPENAI_API_KEY"),
    });
  }

  async summarizeThread(
    tweets: Tweet[],
    users: Array<{ id: string; username: string; displayName: string }>,
    language: string = "en",
  ): Promise<{ title: string; summary: string }> {
    const userMap = new Map(users.map((u) => [u.id, u]));

    const langLabel = language === "pt" ? "Brazilian Portuguese" : "English";

    const formattedThread = tweets
      .map((t) => {
        const user = userMap.get(t.authorId);
        const authorLabel = user
          ? `@${user.username} (${user.displayName})`
          : "Unknown";
        return `[${authorLabel}]: ${t.text}`;
      })
      .join("\n\n");

    const response = await this.client.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        {
          role: "system",
          content: `You are a concise summarizer. Summarize the following X/Twitter thread including the main points and notable replies. Write in a natural, narrative style suitable for reading aloud. Include attribution to key participants by their display names. Keep the summary under 500 words. Write everything in ${langLabel}. Respond with a JSON object containing two fields: "title" (a short headline of at most 80 characters) and "summary" (the full summary text). Both must be in ${langLabel}.`,
        },
        {
          role: "user",
          content: formattedThread,
        },
      ],
      temperature: 0.5,
      max_tokens: 1100,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0].message.content;
    if (!raw) {
      return { title: "", summary: "Summary could not be generated." };
    }

    const parsed = JSON.parse(raw) as { title?: string; summary?: string };
    return {
      title: parsed.title || "",
      summary: parsed.summary || "Summary could not be generated.",
    };
  }
}
