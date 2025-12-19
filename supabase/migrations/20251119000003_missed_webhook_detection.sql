-- Missed Webhook Detection & Recovery
-- Helps detect when Stripe payments succeed but webhooks never arrive

-- 1. Add a table to track Stripe subscription sync status
CREATE TABLE IF NOT EXISTS public.stripe_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_type VARCHAR NOT NULL, -- 'manual', 'cron'
    subscriptions_checked INTEGER DEFAULT 0,
    missing_webhooks_found INTEGER DEFAULT 0,
    credits_granted INTEGER DEFAULT 0,
    errors_encountered INTEGER DEFAULT 0,
    sync_details JSONB DEFAULT '{}'::jsonb,
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for monitoring
CREATE INDEX IF NOT EXISTS idx_stripe_sync_log_synced_at
ON public.stripe_sync_log(synced_at DESC);

-- 2. Function to mark subscriptions as "checked" to avoid re-processing
-- We'll store checked subscription IDs in profiles.metadata
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS stripe_metadata JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.profiles.stripe_metadata IS 'Stores Stripe sync state: {last_subscription_check: timestamp, checked_subscription_ids: []}';

-- 3. Helper function to check if a Stripe subscription has been processed
CREATE OR REPLACE FUNCTION public.is_stripe_subscription_processed(
    p_stripe_subscription_id VARCHAR
)
RETURNS BOOLEAN AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    -- Check if we have a successful webhook log for this subscription
    SELECT EXISTS(
        SELECT 1 FROM public.webhook_logs
        WHERE metadata->>'stripe_subscription_id' = p_stripe_subscription_id
        AND status = 'success'
        AND event_type = 'checkout.session.completed'
    ) INTO v_exists;

    RETURN v_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Function to manually grant credits for a missed webhook
CREATE OR REPLACE FUNCTION public.grant_missed_subscription_credits(
    p_user_id UUID,
    p_stripe_subscription_id VARCHAR,
    p_stripe_customer_id VARCHAR,
    p_tier VARCHAR,
    p_amount_paid INTEGER
)
RETURNS TABLE(
    success BOOLEAN,
    credits_granted INTEGER,
    message TEXT
) AS $$
DECLARE
    v_credits INTEGER;
BEGIN
    -- Determine credits based on tier
    v_credits := CASE
        WHEN p_tier = 'plus' THEN 50
        WHEN p_tier = 'pro' THEN 100
        ELSE 0
    END;

    IF v_credits = 0 THEN
        RETURN QUERY SELECT false, 0, 'Invalid tier'::TEXT;
        RETURN;
    END IF;

    -- Update profile
    UPDATE public.profiles
    SET
        subscription_tier = p_tier,
        stripe_subscription_id = p_stripe_subscription_id,
        stripe_customer_id = p_stripe_customer_id,
        credits_monthly = v_credits,
        stripe_metadata = COALESCE(stripe_metadata, '{}'::jsonb) ||
            jsonb_build_object(
                'recovered_subscription', true,
                'recovered_at', NOW()
            )
    WHERE id = p_user_id;

    -- Grant credits
    PERFORM public.add_credits(
        p_user_id,
        v_credits,
        'missed_webhook_recovery'
    );

    -- Update the most recent transaction metadata
    UPDATE public.credit_transactions
    SET metadata = COALESCE(metadata, '{}'::jsonb) ||
        jsonb_build_object(
            'stripe_subscription_id', p_stripe_subscription_id,
            'stripe_customer_id', p_stripe_customer_id,
            'recovery_reason', 'missed_webhook',
            'tier', p_tier,
            'amount_paid_cents', p_amount_paid
        )
    WHERE id = (
        SELECT id FROM public.credit_transactions
        WHERE user_id = p_user_id
        AND transaction_type = 'missed_webhook_recovery'
        ORDER BY created_at DESC
        LIMIT 1
    );

    -- Log as a synthetic webhook event
    INSERT INTO public.webhook_logs (
        event_id,
        event_type,
        status,
        user_id,
        credits_affected,
        metadata
    ) VALUES (
        'recovered_' || p_stripe_subscription_id,
        'checkout.session.completed',
        'recovered',
        p_user_id,
        v_credits,
        jsonb_build_object(
            'stripe_subscription_id', p_stripe_subscription_id,
            'stripe_customer_id', p_stripe_customer_id,
            'tier', p_tier,
            'recovery_method', 'manual_sync',
            'amount_paid_cents', p_amount_paid
        )
    );

    RETURN QUERY SELECT true, v_credits, ('Granted ' || v_credits || ' credits for ' || p_tier || ' tier')::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Comments
COMMENT ON TABLE public.stripe_sync_log IS 'Tracks Stripe subscription sync operations to detect missing webhooks';
COMMENT ON FUNCTION public.is_stripe_subscription_processed IS 'Check if a Stripe subscription webhook was already processed';
COMMENT ON FUNCTION public.grant_missed_subscription_credits IS 'Manually grant credits for a missed Stripe webhook';
