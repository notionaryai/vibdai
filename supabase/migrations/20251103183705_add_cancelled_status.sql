-- Add 'cancelled' status to build_jobs status check constraint
-- This allows users to explicitly cancel running jobs

-- The build_jobs table uses a TEXT field with CHECK constraint (not ENUM)
-- So we need to drop and recreate the constraint to add 'cancelled' status

-- Drop the existing constraint
ALTER TABLE public.build_jobs DROP CONSTRAINT IF EXISTS build_jobs_status_check;

-- Add updated constraint with 'cancelled' status
ALTER TABLE public.build_jobs ADD CONSTRAINT build_jobs_status_check
  CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled'));

-- Update the comment to reflect the new status
COMMENT ON COLUMN public.build_jobs.status IS 'Current job status: queued, processing, completed, failed, or cancelled';
