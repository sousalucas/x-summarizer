-- Add author info to thread_summaries so we can display it in the library list.

ALTER TABLE thread_summaries
  ADD COLUMN author_name TEXT,
  ADD COLUMN author_username TEXT;
