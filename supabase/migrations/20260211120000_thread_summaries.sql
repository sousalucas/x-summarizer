-- ── Thread Summaries Cache ──────────────────────────────────
-- Caches OpenAI-generated thread summaries to avoid duplicate API calls.
-- Keyed by normalized URL + format so the same thread is never summarized twice.

CREATE TABLE thread_summaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  url TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('text', 'audio')),
  title TEXT NOT NULL,
  summary_text TEXT NOT NULL,
  audio_url TEXT,
  audio_duration_ms INTEGER,
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (url, format)
);

CREATE INDEX idx_thread_summaries_url_format ON thread_summaries (url, format);

ALTER TABLE thread_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own summaries"
  ON thread_summaries FOR SELECT
  USING (auth.uid() = user_id);
