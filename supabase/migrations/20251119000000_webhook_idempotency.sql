-- Webhook Idempotency & Monitoring Migration
-- Adds metadata column to credit_transactions for tracking Stripe events
-- Creates webhook_logs table for monitoring and debugging webhook issues

-- 1. Add metadata column to credit_transactions for idempotency tracking
ALTER TABLE public.credit_transactions
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Create index for fast lookups by stripe_session_id
CREATE INDEX IF NOT EXISTS idx_credit_transactions_stripe_session
ON public.credit_transactions((metadata->>'stripe_session_id'))
WHERE metadata->>'stripe_session_id' IS NOT NULL;

-- Create index for fast lookups by stripe_subscription_id
CREATE INDEX IF NOT EXISTS idx_credit_transactions_stripe_subscription
ON public.credit_transactions((metadata->>'stripe_subscription_id'))
WHERE metadata->>'stripe_subscription_id' IS NOT NULL;

-- 2. Create webhook_logs table for monitoring
CREATE TABLE IF NOT EXISTS public.webhook_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id VARCHAR UNIQUE NOT NULL,
    event_type VARCHAR NOT NULL,
    status VARCHAR DEFAULT 'success', -- success, failed, duplicate
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    credits_affected INTEGER DEFAULT 0,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for webhook_logs
CREATE INDEX IF NOT EXISTS idx_webhook_logs_event_id ON public.webhook_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_event_type ON public.webhook_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_user_id ON public.webhook_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_processed_at ON public.webhook_logs(processed_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_status ON public.webhook_logs(status);

-- RLS Policy for webhook_logs (admin only)
ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

-- Only service role can access webhook_logs (for debugging)
-- Users shouldn't see webhook internals
CREATE POLICY "Service role can access webhook logs" ON public.webhook_logs
    FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- 3. Add helper function to check if webhook already processed
CREATE OR REPLACE FUNCTION public.is_webhook_processed(
    p_event_id VARCHAR
)
RETURNS BOOLEAN AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    SELECT EXISTS(
        SELECT 1 FROM public.webhook_logs
        WHERE event_id = p_event_id
    ) INTO v_exists;

    RETURN v_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Comments for documentation
COMMENT ON COLUMN public.credit_transactions.metadata IS 'Stores Stripe event IDs and other tracking data for idempotency';
COMMENT ON TABLE public.webhook_logs IS 'Audit trail for all Stripe webhook events - critical for debugging missed webhooks';
COMMENT ON FUNCTION public.is_webhook_processed IS 'Quick check if a Stripe webhook event has already been processed';
