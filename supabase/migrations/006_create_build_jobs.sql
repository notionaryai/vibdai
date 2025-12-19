-- Create build_jobs table to track background app generation jobs
CREATE TABLE IF NOT EXISTS public.build_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,

  -- Job status tracking
  status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  progress_percentage INTEGER NOT NULL DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  current_step TEXT, -- e.g., 'parse', 'architecture', 'frontend', 'fixing', 'testing', 'boilerplate'

  -- Job data
  parsed_intent JSONB NOT NULL,
  intermediate_outputs JSONB DEFAULT '{}'::jsonb, -- Stores output from each agent step
  final_result JSONB, -- Complete generated app when status='completed'
  error_message TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_build_jobs_user_id ON public.build_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_build_jobs_project_id ON public.build_jobs(project_id);
CREATE INDEX IF NOT EXISTS idx_build_jobs_status ON public.build_jobs(status);
CREATE INDEX IF NOT EXISTS idx_build_jobs_created_at ON public.build_jobs(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.build_jobs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own build jobs
CREATE POLICY "Users can view own build jobs" ON public.build_jobs
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create build jobs
CREATE POLICY "Users can create build jobs" ON public.build_jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Only service role can update build jobs (for background worker)
CREATE POLICY "Service role can update build jobs" ON public.build_jobs
  FOR UPDATE USING (auth.role() = 'service_role');

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_build_jobs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to call the function
CREATE TRIGGER update_build_jobs_updated_at_trigger
  BEFORE UPDATE ON public.build_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_build_jobs_updated_at();

-- Add comment for documentation
COMMENT ON TABLE public.build_jobs IS 'Tracks background app generation jobs that can run up to 30 minutes';
COMMENT ON COLUMN public.build_jobs.status IS 'Current job status: queued, processing, completed, or failed';
COMMENT ON COLUMN public.build_jobs.intermediate_outputs IS 'JSONB object storing outputs from each agent step (architecture, frontend, etc.)';
COMMENT ON COLUMN public.build_jobs.final_result IS 'Complete generated app with all files when job completes successfully';
