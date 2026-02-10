import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { ELEVENLABS_MODEL } from "@x-storyteller/shared";

@Injectable()
export class ElevenLabsService {
  private readonly client: ElevenLabsClient;

  constructor(config: ConfigService) {
    this.client = new ElevenLabsClient({
      apiKey: config.getOrThrow<string>("ELEVENLABS_API_KEY"),
    });
  }

  async generateSpeech(text: string, voiceId: string): Promise<Buffer> {
    const response = await this.client.textToSpeech.convert(voiceId, {
      text,
      modelId: ELEVENLABS_MODEL,
      outputFormat: "mp3_44100_128",
      voiceSettings: {
        stability: 0.5,
        similarityBoost: 0.75,
      },
    });

    const reader = response.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  }
}
