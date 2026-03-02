-- ============================================================
-- X Storyteller - Supabase Migration
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- ── User Profiles ───────────────────────────────────────────
-- Extends auth.users with app-specific data.
-- Auto-created on signup via trigger (see bottom of file).

CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  tier TEXT NOT NULL DEFAULT 'FREE' CHECK (tier IN ('FREE', 'FULL')),
  credits INTEGER NOT NULL DEFAULT 0,
  monthly_thread_count INTEGER NOT NULL DEFAULT 0,
  monthly_reset_date TIMESTAMPTZ NOT NULL DEFAULT (date_trunc('month', now()) + INTERVAL '1 month'),
  revenuecat_app_user_id TEXT,
  stripe_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_profiles_revenuecat ON user_profiles (revenuecat_app_user_id);
CREATE INDEX idx_user_profiles_stripe ON user_profiles (stripe_customer_id);

-- ── Thread Generations ──────────────────────────────────────
-- Per-user usage log for thread generations.

CREATE TABLE thread_generations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  thread_id TEXT NOT NULL,
  thread_url TEXT NOT NULL,
  tweet_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_thread_generations_user ON thread_generations (user_id);
CREATE INDEX idx_thread_generations_created ON thread_generations (created_at);

-- ── Credit Transactions ─────────────────────────────────────
-- Logs all credit movements (positive = purchase, negative = usage).

CREATE TABLE credit_transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  product_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_transactions_user ON credit_transactions (user_id);

-- ── Auto-create profile on signup ───────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ── Row Level Security ──────────────────────────────────────
-- Users can only read their own data.
-- Backend uses service_role (secret key) to bypass RLS.

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE thread_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can read own generations"
  ON thread_generations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can read own transactions"
  ON credit_transactions FOR SELECT
  USING (auth.uid() = user_id);
