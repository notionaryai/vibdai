-- Credit System Migration
-- Adds credit tracking and subscription management to VIBD

-- 1. Extend profiles table with credit columns
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS credits_monthly INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS credits_daily INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS credits_rollover INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR DEFAULT 'free',
ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR UNIQUE,
ADD COLUMN IF NOT EXISTS stripe_subscription_id VARCHAR UNIQUE;

-- Update existing credits column comment
COMMENT ON COLUMN public.profiles.credits IS 'Total available credits (monthly + daily + rollover)';

-- 2. Create credit transactions table for audit trail
CREATE TABLE IF NOT EXISTS public.credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    amount INTEGER NOT NULL,
    transaction_type VARCHAR NOT NULL,
    balance_after INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON public.credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON public.credit_transactions(created_at DESC);

-- RLS Policy for credit transactions
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own credit transactions" ON public.credit_transactions
    FOR SELECT USING (auth.uid() = user_id);

-- 3. PostgreSQL function to deduct credits
CREATE OR REPLACE FUNCTION public.deduct_credits(
    p_user_id UUID,
    p_amount INTEGER,
    p_transaction_type VARCHAR
)
RETURNS TABLE(
    success BOOLEAN,
    new_balance INTEGER,
    message TEXT
) AS $$
DECLARE
    v_current_credits INTEGER;
    v_new_balance INTEGER;
BEGIN
    -- Get current credits with row lock
    SELECT credits INTO v_current_credits
    FROM public.profiles
    WHERE id = p_user_id
    FOR UPDATE;

    -- Check if user has enough credits
    IF v_current_credits < p_amount THEN
        RETURN QUERY SELECT
            false,
            v_current_credits,
            'Insufficient credits'::TEXT;
        RETURN;
    END IF;

    -- Deduct credits
    v_new_balance := v_current_credits - p_amount;

    UPDATE public.profiles
    SET credits = v_new_balance
    WHERE id = p_user_id;

    -- Record transaction
    INSERT INTO public.credit_transactions (user_id, amount, transaction_type, balance_after)
    VALUES (p_user_id, -p_amount, p_transaction_type, v_new_balance);

    RETURN QUERY SELECT
        true,
        v_new_balance,
        'Credits deducted successfully'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. PostgreSQL function to add credits
CREATE OR REPLACE FUNCTION public.add_credits(
    p_user_id UUID,
    p_amount INTEGER,
    p_transaction_type VARCHAR
)
RETURNS TABLE(
    success BOOLEAN,
    new_balance INTEGER,
    message TEXT
) AS $$
DECLARE
    v_current_credits INTEGER;
    v_new_balance INTEGER;
BEGIN
    -- Get current credits with row lock
    SELECT credits INTO v_current_credits
    FROM public.profiles
    WHERE id = p_user_id
    FOR UPDATE;

    -- Add credits
    v_new_balance := v_current_credits + p_amount;

    UPDATE public.profiles
    SET credits = v_new_balance
    WHERE id = p_user_id;

    -- Record transaction
    INSERT INTO public.credit_transactions (user_id, amount, transaction_type, balance_after)
    VALUES (p_user_id, p_amount, p_transaction_type, v_new_balance);

    RETURN QUERY SELECT
        true,
        v_new_balance,
        'Credits added successfully'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Set default credits for existing free tier users
UPDATE public.profiles
SET
    credits = 5,
    credits_monthly = 0,
    credits_daily = 5,
    credits_rollover = 0,
    subscription_tier = 'free'
WHERE subscription_tier IS NULL OR subscription_tier = '';
