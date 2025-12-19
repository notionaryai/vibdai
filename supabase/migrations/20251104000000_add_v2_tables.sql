-- Migration: Add V2 File-by-File Generation System Tables
-- Version: 2.0.0
-- Date: November 4, 2025
-- Description: Adds tables to support file-by-file generation with detailed tracking

-- ============================================================================
-- 1. Update build_jobs table for v2 support
-- ============================================================================

-- Add v2-specific columns to existing build_jobs table
ALTER TABLE public.build_jobs
ADD COLUMN IF NOT EXISTS generation_version TEXT DEFAULT 'v1' CHECK (generation_version IN ('v1', 'v2')),
ADD COLUMN IF NOT EXISTS architecture_plan JSONB,
ADD COLUMN IF NOT EXISTS generation_metadata JSONB;

-- Add index for version filtering
CREATE INDEX IF NOT EXISTS idx_build_jobs_generation_version ON public.build_jobs(generation_version);

-- Update comments
COMMENT ON COLUMN public.build_jobs.generation_version IS 'Generation system version: v1 (monolithic) or v2 (file-by-file)';
COMMENT ON COLUMN public.build_jobs.architecture_plan IS 'Complete architecture plan from plan-architecture function (v2 only)';
COMMENT ON COLUMN public.build_jobs.generation_metadata IS 'Metadata including total tokens, cache hits, phase durations (v2 only)';

-- Update status check to include 'cancelled' (was added in migration 20251103183705)
ALTER TABLE public.build_jobs DROP CONSTRAINT IF EXISTS build_jobs_status_check;
ALTER TABLE public.build_jobs ADD CONSTRAINT build_jobs_status_check
  CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled'));

-- ============================================================================
-- 2. Create generation_plans table
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.generation_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  build_job_id UUID NOT NULL REFERENCES public.build_jobs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Plan data
  parsed_intent JSONB NOT NULL,
  architecture_plan JSONB NOT NULL,
  total_files INTEGER NOT NULL,
  estimated_tokens INTEGER NOT NULL,
  generation_order TEXT[] NOT NULL, -- Array of file paths in generation order

  -- Status tracking
  files_completed INTEGER NOT NULL DEFAULT 0,
  current_file_path TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for generation_plans
CREATE INDEX IF NOT EXISTS idx_generation_plans_build_job_id ON public.generation_plans(build_job_id);
CREATE INDEX IF NOT EXISTS idx_generation_plans_user_id ON public.generation_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_generation_plans_created_at ON public.generation_plans(created_at DESC);

-- Enable RLS
ALTER TABLE public.generation_plans ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own generation plans" ON public.generation_plans
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create generation plans" ON public.generation_plans
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can update generation plans" ON public.generation_plans
  FOR UPDATE USING (auth.role() = 'service_role');

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_generation_plans_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_generation_plans_updated_at_trigger
  BEFORE UPDATE ON public.generation_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.update_generation_plans_updated_at();

-- Comments
COMMENT ON TABLE public.generation_plans IS 'Stores architecture plans for v2 file-by-file generation';
COMMENT ON COLUMN public.generation_plans.generation_order IS 'Array of file paths in dependency-resolved generation order';
COMMENT ON COLUMN public.generation_plans.files_completed IS 'Number of files successfully generated so far';

-- ============================================================================
-- 3. Create file_generations table
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.file_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  generation_plan_id UUID NOT NULL REFERENCES public.generation_plans(id) ON DELETE CASCADE,
  build_job_id UUID NOT NULL REFERENCES public.build_jobs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- File identification
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('component', 'page', 'api', 'utility', 'config', 'style')),

  -- Generation data
  file_content TEXT,
  file_purpose TEXT NOT NULL,
  dependencies TEXT[] DEFAULT ARRAY[]::TEXT[], -- File paths this file depends on

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'completed', 'failed', 'retrying')),
  retry_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,

  -- Metrics
  tokens_used INTEGER DEFAULT 0,
  cached BOOLEAN DEFAULT false,
  generation_duration_ms INTEGER,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for file_generations
CREATE INDEX IF NOT EXISTS idx_file_generations_generation_plan_id ON public.file_generations(generation_plan_id);
CREATE INDEX IF NOT EXISTS idx_file_generations_build_job_id ON public.file_generations(build_job_id);
CREATE INDEX IF NOT EXISTS idx_file_generations_user_id ON public.file_generations(user_id);
CREATE INDEX IF NOT EXISTS idx_file_generations_status ON public.file_generations(status);
CREATE INDEX IF NOT EXISTS idx_file_generations_file_path ON public.file_generations(generation_plan_id, file_path);
CREATE INDEX IF NOT EXISTS idx_file_generations_created_at ON public.file_generations(created_at DESC);

-- Enable RLS
ALTER TABLE public.file_generations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own file generations" ON public.file_generations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create file generations" ON public.file_generations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can update file generations" ON public.file_generations
  FOR UPDATE USING (auth.role() = 'service_role');

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_file_generations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_file_generations_updated_at_trigger
  BEFORE UPDATE ON public.file_generations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_file_generations_updated_at();

-- Comments
COMMENT ON TABLE public.file_generations IS 'Tracks individual file generation in v2 file-by-file system';
COMMENT ON COLUMN public.file_generations.cached IS 'Whether the file was generated from prompt cache';
COMMENT ON COLUMN public.file_generations.retry_count IS 'Number of retry attempts for failed generations';

-- ============================================================================
-- 4. Create helper functions for v2
-- ============================================================================

-- Function to get generation progress for a build job
CREATE OR REPLACE FUNCTION public.get_v2_generation_progress(job_id UUID)
RETURNS TABLE (
  total_files INTEGER,
  files_completed INTEGER,
  files_pending INTEGER,
  files_failed INTEGER,
  current_file TEXT,
  progress_percentage INTEGER,
  total_tokens INTEGER,
  cache_hits INTEGER,
  cache_misses INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    gp.total_files,
    gp.files_completed,
    COUNT(CASE WHEN fg.status = 'pending' THEN 1 END)::INTEGER AS files_pending,
    COUNT(CASE WHEN fg.status = 'failed' THEN 1 END)::INTEGER AS files_failed,
    gp.current_file_path AS current_file,
    ((gp.files_completed::FLOAT / NULLIF(gp.total_files, 0)) * 100)::INTEGER AS progress_percentage,
    COALESCE(SUM(fg.tokens_used), 0)::INTEGER AS total_tokens,
    COUNT(CASE WHEN fg.cached = true THEN 1 END)::INTEGER AS cache_hits,
    COUNT(CASE WHEN fg.cached = false THEN 1 END)::INTEGER AS cache_misses
  FROM public.generation_plans gp
  LEFT JOIN public.file_generations fg ON fg.generation_plan_id = gp.id
  WHERE gp.build_job_id = job_id
  GROUP BY gp.id, gp.total_files, gp.files_completed, gp.current_file_path;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.get_v2_generation_progress IS 'Get detailed progress for a v2 file-by-file generation job';

-- Function to get recent file generations for a build job
CREATE OR REPLACE FUNCTION public.get_recent_file_generations(job_id UUID, limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
  file_path TEXT,
  file_type TEXT,
  status TEXT,
  tokens_used INTEGER,
  cached BOOLEAN,
  completed_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    fg.file_path,
    fg.file_type,
    fg.status,
    fg.tokens_used,
    fg.cached,
    fg.completed_at
  FROM public.file_generations fg
  WHERE fg.build_job_id = job_id
  ORDER BY fg.completed_at DESC NULLS LAST, fg.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.get_recent_file_generations IS 'Get recent file generations for a build job (for progress display)';

-- ============================================================================
-- 5. Create view for easy v2 job monitoring
-- ============================================================================

CREATE OR REPLACE VIEW public.v2_generation_stats AS
SELECT
  bj.id AS build_job_id,
  bj.user_id,
  bj.project_id,
  bj.status AS job_status,
  bj.progress_percentage,
  bj.current_step,
  bj.generation_version,
  gp.total_files,
  gp.files_completed,
  (gp.files_completed::FLOAT / NULLIF(gp.total_files, 0) * 100)::INTEGER AS file_progress_percentage,
  COUNT(fg.id) AS total_file_records,
  COUNT(CASE WHEN fg.status = 'completed' THEN 1 END) AS files_completed_count,
  COUNT(CASE WHEN fg.status = 'failed' THEN 1 END) AS files_failed_count,
  COUNT(CASE WHEN fg.cached = true THEN 1 END) AS cache_hit_count,
  COALESCE(SUM(fg.tokens_used), 0) AS total_tokens_used,
  bj.created_at,
  bj.started_at,
  bj.completed_at
FROM public.build_jobs bj
LEFT JOIN public.generation_plans gp ON gp.build_job_id = bj.id
LEFT JOIN public.file_generations fg ON fg.build_job_id = bj.id
WHERE bj.generation_version = 'v2'
GROUP BY
  bj.id, bj.user_id, bj.project_id, bj.status, bj.progress_percentage,
  bj.current_step, bj.generation_version, gp.total_files, gp.files_completed,
  bj.created_at, bj.started_at, bj.completed_at;

COMMENT ON VIEW public.v2_generation_stats IS 'Aggregated statistics for v2 generation jobs';

-- ============================================================================
-- Migration complete
-- ============================================================================

-- Log migration completion
DO $$
BEGIN
  RAISE NOTICE 'V2 tables migration completed successfully';
  RAISE NOTICE 'Added columns to build_jobs: generation_version, architecture_plan, generation_metadata';
  RAISE NOTICE 'Created tables: generation_plans, file_generations';
  RAISE NOTICE 'Created functions: get_v2_generation_progress, get_recent_file_generations';
  RAISE NOTICE 'Created view: v2_generation_stats';
END $$;
