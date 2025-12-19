-- GitHub OAuth Integration Migration
-- This migration adds tables to support GitHub OAuth and repository management

-- Table: user_github_connections
-- Stores OAuth tokens for users' GitHub accounts
CREATE TABLE IF NOT EXISTS public.user_github_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    access_token TEXT NOT NULL,
    github_user_id TEXT NOT NULL,
    github_username TEXT NOT NULL,
    github_email TEXT,
    github_avatar_url TEXT,
    scopes TEXT[] DEFAULT ARRAY['repo', 'user', 'workflow']::TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Ensure one GitHub connection per user
    UNIQUE(user_id)
);

-- Table: github_repositories
-- Stores GitHub repositories created for each project
CREATE TABLE IF NOT EXISTS public.github_repositories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    github_repo_id BIGINT NOT NULL,
    github_repo_name TEXT NOT NULL,
    github_repo_full_name TEXT NOT NULL, -- owner/repo format
    github_repo_url TEXT NOT NULL,
    is_private BOOLEAN DEFAULT false,
    last_push_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Ensure one GitHub repo per VIBD project
    UNIQUE(project_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_github_connections_user_id
    ON public.user_github_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_github_repositories_project_id
    ON public.github_repositories(project_id);
CREATE INDEX IF NOT EXISTS idx_github_repositories_user_id
    ON public.github_repositories(user_id);

-- Enable Row Level Security
ALTER TABLE public.user_github_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.github_repositories ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_github_connections
CREATE POLICY "Users can view own GitHub connection"
    ON public.user_github_connections
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own GitHub connection"
    ON public.user_github_connections
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own GitHub connection"
    ON public.user_github_connections
    FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own GitHub connection"
    ON public.user_github_connections
    FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies for github_repositories
CREATE POLICY "Users can view own GitHub repositories"
    ON public.github_repositories
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert GitHub repositories for own projects"
    ON public.github_repositories
    FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.projects
            WHERE projects.id = github_repositories.project_id
            AND projects.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own GitHub repositories"
    ON public.github_repositories
    FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own GitHub repositories"
    ON public.github_repositories
    FOR DELETE
    USING (auth.uid() = user_id);
