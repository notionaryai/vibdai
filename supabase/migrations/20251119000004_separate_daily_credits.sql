-- =====================================================
-- Separate Daily Credit Pool Migration
-- =====================================================
-- Purpose: Implement separate monthly and daily credit pools
-- Monthly credits: Persistent (50 for Plus, 100 for Pro)
-- Daily credits: 5 per day, expires at midnight UTC
-- =====================================================

-- Step 1: Add new columns to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS credits_monthly INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS credits_daily INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS daily_credits_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Step 2: Migrate existing credits to appropriate pools
-- For paid tiers (Plus/Pro), move existing credits to monthly pool
UPDATE public.profiles
SET
  credits_monthly = credits,
  credits = 0,
  credits_daily = 5,
  daily_credits_expires_at = (CURRENT_TIMESTAMP + INTERVAL '1 day')::date
WHERE subscription_tier IN ('plus', 'pro')
AND credits > 0;

-- Free tier keeps credits as-is (they use the main 'credits' column)

-- Step 3: Add index for efficient daily reset queries
CREATE INDEX IF NOT EXISTS idx_profiles_daily_expiry
ON public.profiles(daily_credits_expires_at)
WHERE subscription_tier IN ('plus', 'pro');

-- Step 4: Update add_credits RPC function to handle both pools
CREATE OR REPLACE FUNCTION public.add_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_transaction_type VARCHAR DEFAULT 'manual',
  p_is_daily BOOLEAN DEFAULT false
)
RETURNS TABLE(new_balance INTEGER, success BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_credits INTEGER;
  v_new_credits INTEGER;
  v_subscription_tier VARCHAR;
BEGIN
  -- Get current state
  SELECT credits, credits_monthly, subscription_tier
  INTO v_current_credits, v_new_credits, v_subscription_tier
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Add to appropriate pool
  IF p_is_daily AND v_subscription_tier IN ('plus', 'pro') THEN
    -- Add to daily pool
    UPDATE public.profiles
    SET
      credits_daily = credits_daily + p_amount,
      daily_credits_expires_at = (CURRENT_TIMESTAMP + INTERVAL '1 day')::date
    WHERE id = p_user_id
    RETURNING credits_daily INTO v_new_credits;
  ELSIF v_subscription_tier IN ('plus', 'pro') THEN
    -- Add to monthly pool for paid tiers
    UPDATE public.profiles
    SET credits_monthly = credits_monthly + p_amount
    WHERE id = p_user_id
    RETURNING credits_monthly INTO v_new_credits;
  ELSE
    -- Add to main credits for free tier
    UPDATE public.profiles
    SET credits = credits + p_amount
    WHERE id = p_user_id
    RETURNING credits INTO v_new_credits;
  END IF;

  -- Log transaction
  INSERT INTO public.credit_transactions (
    user_id,
    amount,
    transaction_type,
    balance_after,
    metadata
  ) VALUES (
    p_user_id,
    p_amount,
    p_transaction_type,
    v_new_credits,
    jsonb_build_object('is_daily', p_is_daily, 'tier', v_subscription_tier)
  );

  RETURN QUERY SELECT v_new_credits, true;
END;
$$;

-- Step 5: Update deduct_credits RPC function to use both pools
CREATE OR REPLACE FUNCTION public.deduct_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_transaction_type VARCHAR DEFAULT 'generation'
)
RETURNS TABLE(new_balance INTEGER, success BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_total_available INTEGER;
  v_credits INTEGER;
  v_credits_monthly INTEGER;
  v_credits_daily INTEGER;
  v_daily_expires_at TIMESTAMP WITH TIME ZONE;
  v_subscription_tier VARCHAR;
  v_remaining_to_deduct INTEGER;
  v_deducted_from_daily INTEGER := 0;
  v_deducted_from_monthly INTEGER := 0;
  v_deducted_from_free INTEGER := 0;
BEGIN
  -- Lock the user row and get current state
  SELECT
    credits,
    credits_monthly,
    credits_daily,
    daily_credits_expires_at,
    subscription_tier
  INTO
    v_credits,
    v_credits_monthly,
    v_credits_daily,
    v_daily_expires_at,
    v_subscription_tier
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Check if daily credits are expired
  IF v_daily_expires_at IS NOT NULL AND v_daily_expires_at < CURRENT_TIMESTAMP THEN
    v_credits_daily := 0;
  END IF;

  -- Calculate total available credits
  IF v_subscription_tier IN ('plus', 'pro') THEN
    v_total_available := v_credits_monthly + v_credits_daily;
  ELSE
    v_total_available := v_credits;
  END IF;

  -- Check if user has enough credits
  IF v_total_available < p_amount THEN
    RAISE EXCEPTION 'Insufficient credits. Available: %, Required: %', v_total_available, p_amount;
  END IF;

  -- Deduct credits in order: daily → monthly → free
  v_remaining_to_deduct := p_amount;

  -- For paid tiers, deduct from daily first
  IF v_subscription_tier IN ('plus', 'pro') THEN
    -- Deduct from daily pool first
    IF v_credits_daily > 0 AND v_remaining_to_deduct > 0 THEN
      v_deducted_from_daily := LEAST(v_credits_daily, v_remaining_to_deduct);
      v_credits_daily := v_credits_daily - v_deducted_from_daily;
      v_remaining_to_deduct := v_remaining_to_deduct - v_deducted_from_daily;
    END IF;

    -- Then deduct from monthly pool
    IF v_credits_monthly > 0 AND v_remaining_to_deduct > 0 THEN
      v_deducted_from_monthly := LEAST(v_credits_monthly, v_remaining_to_deduct);
      v_credits_monthly := v_credits_monthly - v_deducted_from_monthly;
      v_remaining_to_deduct := v_remaining_to_deduct - v_deducted_from_monthly;
    END IF;

    -- Update both pools
    UPDATE public.profiles
    SET
      credits_monthly = v_credits_monthly,
      credits_daily = v_credits_daily
    WHERE id = p_user_id;

    v_total_available := v_credits_monthly + v_credits_daily;
  ELSE
    -- Free tier: deduct from main credits
    v_deducted_from_free := p_amount;
    v_credits := v_credits - p_amount;

    UPDATE public.profiles
    SET credits = v_credits
    WHERE id = p_user_id;

    v_total_available := v_credits;
  END IF;

  -- Log transaction with breakdown
  INSERT INTO public.credit_transactions (
    user_id,
    amount,
    transaction_type,
    balance_after,
    metadata
  ) VALUES (
    p_user_id,
    -p_amount,
    p_transaction_type,
    v_total_available,
    jsonb_build_object(
      'deducted_from_daily', v_deducted_from_daily,
      'deducted_from_monthly', v_deducted_from_monthly,
      'deducted_from_free', v_deducted_from_free,
      'tier', v_subscription_tier
    )
  );

  RETURN QUERY SELECT v_total_available, true;
END;
$$;

-- Step 6: Create helper function to get total available credits
CREATE OR REPLACE FUNCTION public.get_available_credits(p_user_id UUID)
RETURNS TABLE(
  total_available INTEGER,
  credits_free INTEGER,
  credits_monthly INTEGER,
  credits_daily INTEGER,
  daily_expires_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_credits INTEGER;
  v_credits_monthly INTEGER;
  v_credits_daily INTEGER;
  v_daily_expires_at TIMESTAMP WITH TIME ZONE;
  v_subscription_tier VARCHAR;
BEGIN
  SELECT
    p.credits,
    p.credits_monthly,
    p.credits_daily,
    p.daily_credits_expires_at,
    p.subscription_tier
  INTO
    v_credits,
    v_credits_monthly,
    v_credits_daily,
    v_daily_expires_at,
    v_subscription_tier
  FROM public.profiles p
  WHERE p.id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Check if daily credits are expired
  IF v_daily_expires_at IS NOT NULL AND v_daily_expires_at < CURRENT_TIMESTAMP THEN
    v_credits_daily := 0;
  END IF;

  -- Return appropriate values based on tier
  IF v_subscription_tier IN ('plus', 'pro') THEN
    RETURN QUERY SELECT
      v_credits_monthly + v_credits_daily AS total_available,
      0 AS credits_free,
      v_credits_monthly,
      v_credits_daily,
      v_daily_expires_at;
  ELSE
    RETURN QUERY SELECT
      v_credits AS total_available,
      v_credits AS credits_free,
      0 AS credits_monthly,
      0 AS credits_daily,
      NULL::TIMESTAMP WITH TIME ZONE AS daily_expires_at;
  END IF;
END;
$$;

-- Step 7: Add comment for documentation
COMMENT ON COLUMN public.profiles.credits_monthly IS 'Monthly credit allocation for paid tiers (50 for Plus, 100 for Pro)';
COMMENT ON COLUMN public.profiles.credits_daily IS 'Daily credit bonus (5 per day), expires at midnight UTC';
COMMENT ON COLUMN public.profiles.daily_credits_expires_at IS 'Timestamp when daily credits expire (midnight UTC)';

-- Migration complete
-- Next: Update application code to use new credit system
