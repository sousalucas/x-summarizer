-- Add monthly_audio_count column to track audio summary usage separately
ALTER TABLE user_profiles
  ADD COLUMN monthly_audio_count INTEGER NOT NULL DEFAULT 0;
