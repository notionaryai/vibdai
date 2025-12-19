-- Vercel OAuth Integration Migration
-- Adds tables for storing Vercel OAuth tokens and deployment tracking

-- 1. Create table for storing user's Vercel OAuth connections
CREATE TABLE IF NOT EXISTS public.user_vercel_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    access_token TEXT NOT NULL,
    token_type VARCHAR DEFAULT 'Bearer',
    vercel_user_id VARCHAR,
    vercel_team_id VARCHAR,
    installation_id VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_vercel_connections_user_id ON public.user_vercel_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_vercel_connections_installation_id ON public.user_vercel_connections(installation_id);

-- RLS Policy for Vercel connections
ALTER TABLE public.user_vercel_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own Vercel connections" ON public.user_vercel_connections
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own Vercel connections" ON public.user_vercel_connections
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own Vercel connections" ON public.user_vercel_connections
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own Vercel connections" ON public.user_vercel_connections
    FOR DELETE USING (auth.uid() = user_id);

-- 2. Create table for tracking Vercel deployments
CREATE TABLE IF NOT EXISTS public.vercel_deployments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    vercel_project_id VARCHAR,
    vercel_project_name VARCHAR,
    vercel_deployment_id VARCHAR,
    vercel_deployment_url VARCHAR,
    vercel_production_url VARCHAR,
    status VARCHAR DEFAULT 'queued',
    error_message TEXT,
    build_logs TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_vercel_deployments_project_id ON public.vercel_deployments(project_id);
CREATE INDEX IF NOT EXISTS idx_vercel_deployments_user_id ON public.vercel_deployments(user_id);
CREATE INDEX IF NOT EXISTS idx_vercel_deployments_status ON public.vercel_deployments(status);
CREATE INDEX IF NOT EXISTS idx_vercel_deployments_created_at ON public.vercel_deployments(created_at DESC);

-- RLS Policy for Vercel deployments
ALTER TABLE public.vercel_deployments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own Vercel deployments" ON public.vercel_deployments
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own Vercel deployments" ON public.vercel_deployments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own Vercel deployments" ON public.vercel_deployments
    FOR UPDATE USING (auth.uid() = user_id);

-- 3. Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Create triggers for updated_at
CREATE TRIGGER update_vercel_connections_updated_at
    BEFORE UPDATE ON public.user_vercel_connections
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vercel_deployments_updated_at
    BEFORE UPDATE ON public.vercel_deployments
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Add comments for documentation
COMMENT ON TABLE public.user_vercel_connections IS 'Stores Vercel OAuth access tokens for users';
COMMENT ON TABLE public.vercel_deployments IS 'Tracks all Vercel deployments made from VIBD AI';
COMMENT ON COLUMN public.user_vercel_connections.access_token IS 'Encrypted Vercel OAuth access token';
COMMENT ON COLUMN public.user_vercel_connections.installation_id IS 'Vercel installation ID from OAuth flow';
COMMENT ON COLUMN public.vercel_deployments.status IS 'Deployment status: queued, building, ready, error, canceled';
