-- Add language column to thread_summaries so the same thread
-- can be cached separately per language.

ALTER TABLE thread_summaries
  ADD COLUMN language TEXT NOT NULL DEFAULT 'en';

-- Replace the old unique constraint with one that includes language
ALTER TABLE thread_summaries
  DROP CONSTRAINT thread_summaries_url_format_key;

ALTER TABLE thread_summaries
  ADD CONSTRAINT thread_summaries_url_format_language_key UNIQUE (url, format, language);

DROP INDEX idx_thread_summaries_url_format;
CREATE INDEX idx_thread_summaries_url_format_language ON thread_summaries (url, format, language);
