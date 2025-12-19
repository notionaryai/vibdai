-- Generation Refund Protection Migration
-- Adds generation tracking to prevent credit loss from browser crashes

-- 1. Add generation_id to credit_transactions for tracking
ALTER TABLE public.credit_transactions
ADD COLUMN IF NOT EXISTS generation_id UUID DEFAULT NULL;

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_credit_transactions_generation_id
ON public.credit_transactions(generation_id)
WHERE generation_id IS NOT NULL;

-- 2. Add generation tracking columns to chat_messages
-- (We'll use existing chat_messages table instead of new table - simpler!)
ALTER TABLE public.chat_messages
ADD COLUMN IF NOT EXISTS generation_started_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
ADD COLUMN IF NOT EXISTS generation_completed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
ADD COLUMN IF NOT EXISTS generation_status VARCHAR DEFAULT NULL; -- 'in_progress', 'completed', 'failed'

-- Index for finding stuck generations
CREATE INDEX IF NOT EXISTS idx_chat_messages_generation_status
ON public.chat_messages(generation_status, generation_started_at)
WHERE generation_status = 'in_progress';

-- 3. Function to find and refund stuck generations
CREATE OR REPLACE FUNCTION public.refund_stuck_generations()
RETURNS TABLE(
    refunded_count INTEGER,
    total_credits_refunded INTEGER
) AS $$
DECLARE
    v_refunded_count INTEGER := 0;
    v_total_credits INTEGER := 0;
    v_stuck_generation RECORD;
BEGIN
    -- Find all generations stuck for > 5 minutes
    FOR v_stuck_generation IN
        SELECT
            cm.id as message_id,
            cm.user_id,
            cm.generation_started_at,
            ct.id as transaction_id,
            ct.generation_id
        FROM public.chat_messages cm
        INNER JOIN public.credit_transactions ct
            ON ct.generation_id = cm.id
        WHERE cm.generation_status = 'in_progress'
        AND cm.generation_started_at < NOW() - INTERVAL '5 minutes'
        AND ct.transaction_type = 'generation'
        AND ct.amount < 0  -- Only deductions
    LOOP
        -- Refund 1 credit
        PERFORM public.add_credits(
            v_stuck_generation.user_id,
            1,
            'auto_refund_crash'
        );

        -- Mark generation as failed
        UPDATE public.chat_messages
        SET generation_status = 'failed',
            generation_completed_at = NOW()
        WHERE id = v_stuck_generation.message_id;

        -- Log to metadata
        UPDATE public.credit_transactions
        SET metadata = COALESCE(metadata, '{}'::jsonb) ||
            jsonb_build_object('auto_refunded', true, 'reason', 'browser_crash_timeout')
        WHERE id = v_stuck_generation.transaction_id;

        v_refunded_count := v_refunded_count + 1;
        v_total_credits := v_total_credits + 1;

        -- Log for monitoring
        RAISE NOTICE 'Auto-refunded 1 credit for stuck generation: user_id=%, message_id=%',
            v_stuck_generation.user_id, v_stuck_generation.message_id;
    END LOOP;

    RETURN QUERY SELECT v_refunded_count, v_total_credits;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Comments
COMMENT ON COLUMN public.credit_transactions.generation_id IS 'Links transaction to specific generation for crash recovery';
COMMENT ON COLUMN public.chat_messages.generation_started_at IS 'When generation started (for crash detection)';
COMMENT ON COLUMN public.chat_messages.generation_status IS 'in_progress/completed/failed - tracks generation lifecycle';
COMMENT ON FUNCTION public.refund_stuck_generations IS 'Auto-refunds credits for generations stuck > 5 minutes (browser crash protection)';
