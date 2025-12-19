-- Add status field to generations table for tracking success/failure
ALTER TABLE public.generations
ADD COLUMN IF NOT EXISTS status VARCHAR DEFAULT 'success';

-- Add index for status filtering
CREATE INDEX IF NOT EXISTS idx_generations_status ON public.generations(status);
