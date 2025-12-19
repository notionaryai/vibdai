-- Migration: OAuth Integration for User's Supabase Projects
-- Step 3.3.2: Create database tables for OAuth tokens

-- Create user_supabase_connections table
-- Stores OAuth tokens for users' Supabase accounts
CREATE TABLE public.user_supabase_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    token_expires_at TIMESTAMP WITH TIME ZONE,
    supabase_org_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Ensure one connection per user
    UNIQUE(user_id)
);

-- Create supabase_projects table
-- Stores Supabase projects created for each generated app
CREATE TABLE public.supabase_projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    supabase_project_id TEXT NOT NULL,
    supabase_project_ref TEXT NOT NULL,
    supabase_url TEXT NOT NULL,
    supabase_anon_key TEXT NOT NULL,
    supabase_service_key TEXT NOT NULL,
    db_password TEXT NOT NULL,
    region TEXT DEFAULT 'us-east-1',
    status TEXT DEFAULT 'provisioning', -- provisioning, active, failed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Ensure one Supabase project per VIBD project
    UNIQUE(project_id)
);

-- Create indexes for performance
CREATE INDEX idx_user_supabase_connections_user_id ON public.user_supabase_connections(user_id);
CREATE INDEX idx_supabase_projects_project_id ON public.supabase_projects(project_id);
CREATE INDEX idx_supabase_projects_user_id ON public.supabase_projects(user_id);
CREATE INDEX idx_supabase_projects_status ON public.supabase_projects(status);

-- Enable Row Level Security
ALTER TABLE public.user_supabase_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supabase_projects ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_supabase_connections
CREATE POLICY "Users can view own Supabase connection" ON public.user_supabase_connections
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own Supabase connection" ON public.user_supabase_connections
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own Supabase connection" ON public.user_supabase_connections
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own Supabase connection" ON public.user_supabase_connections
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for supabase_projects
CREATE POLICY "Users can view own Supabase projects" ON public.supabase_projects
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert Supabase projects for own VIBD projects" ON public.supabase_projects
    FOR INSERT WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.projects
            WHERE projects.id = supabase_projects.project_id
            AND projects.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own Supabase projects" ON public.supabase_projects
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own Supabase projects" ON public.supabase_projects
    FOR DELETE USING (auth.uid() = user_id);

-- Trigger to update updated_at timestamp for user_supabase_connections
CREATE TRIGGER handle_user_supabase_connections_updated_at
    BEFORE UPDATE ON public.user_supabase_connections
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger to update updated_at timestamp for supabase_projects
CREATE TRIGGER handle_supabase_projects_updated_at
    BEFORE UPDATE ON public.supabase_projects
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
