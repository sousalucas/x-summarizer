import { Injectable } from "@nestjs/common";
import { VOICE_POOL, simpleHash } from "@x-storyteller/shared";
import type { ThreadUser } from "@x-storyteller/shared";

@Injectable()
export class VoiceAssignerService {
  assignVoices(
    users: Omit<ThreadUser, "assignedVoiceId" | "assignedVoiceName">[],
  ): ThreadUser[] {
    return users.map((user) => {
      const voice = this.getVoiceForUser(user.id);
      return {
        ...user,
        assignedVoiceId: voice.id,
        assignedVoiceName: voice.name,
      };
    });
  }

  getVoiceForUser(userId: string) {
    const voiceIndex = simpleHash(userId) % VOICE_POOL.length;
    return VOICE_POOL[voiceIndex];
  }
}
