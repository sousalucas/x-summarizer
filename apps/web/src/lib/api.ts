import axios from "axios";
import { createClient } from "@/lib/supabase/client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const client = axios.create({ baseURL: API_BASE });

client.interceptors.request.use(async (config) => {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export const api = {
  async summarizeThread(
    url: string,
    format: "text" | "audio" = "text",
    language: string = "en",
  ): Promise<{ jobId: string }> {
    const { data } = await client.post("/api/threads/summarize", {
      url,
      format,
      language,
    });
    return data;
  },

  async getSummaryStatus(jobId: string) {
    const { data } = await client.get(`/api/threads/summary/${jobId}`);
    return data;
  },

  getSummaryAudioUrl(jobId: string): string {
    return `${API_BASE}/api/threads/summary/${jobId}/audio`;
  },

  async getAuthenticatedAudioUrl(jobId: string): Promise<string> {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const base = `${API_BASE}/api/threads/summary/${jobId}/audio`;
    return session?.access_token ? `${base}?token=${session.access_token}` : base;
  },

  async getUserProfile() {
    const { data } = await client.get("/api/user/profile");
    return data.profile as { id: string; email: string | null };
  },
};
