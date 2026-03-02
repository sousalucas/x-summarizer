-- ── Audio Storage Bucket ────────────────────────────────────
-- Public bucket for summary audio files served directly to the client.

INSERT INTO storage.buckets (id, name, public)
VALUES ('audio', 'audio', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to audio files
CREATE POLICY "Public read access for audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'audio');

-- Allow authenticated service-role uploads
CREATE POLICY "Service role upload for audio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'audio');
