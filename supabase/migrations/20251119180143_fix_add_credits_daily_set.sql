-- Fix add_credits RPC function to SET daily credits instead of ADD
-- This prevents daily credits from accumulating (e.g., 5 + 5 = 10)
-- Daily credits should always be SET to the amount (e.g., 5)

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
  v_subscription_tier VARCHAR;
  v_new_credits INTEGER;
BEGIN
  -- Get user's subscription tier
  SELECT subscription_tier INTO v_subscription_tier
  FROM public.profiles
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Add to appropriate pool
  IF p_is_daily AND v_subscription_tier IN ('plus', 'pro') THEN
    -- SET daily pool (don't add, always set to the amount)
    -- This prevents accumulation: if user has 5 daily credits and we "add" 5,
    -- we want them to have 5 total, not 10
    UPDATE public.profiles
    SET
      credits_daily = p_amount, --  SET instead of ADD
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
