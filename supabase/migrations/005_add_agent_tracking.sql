-- Add agent tracking table for multi-agent system
-- This tracks individual agent executions within each generation

CREATE TABLE public.agent_executions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    generation_id UUID REFERENCES public.generations(id) ON DELETE CASCADE,
    agent_name VARCHAR NOT NULL,
    task_id VARCHAR NOT NULL,
    status VARCHAR NOT NULL DEFAULT 'pending',
    input_data JSONB,
    output_data JSONB,
    error_message TEXT,
    tokens_used INTEGER DEFAULT 0,
    duration_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT valid_status CHECK (status IN ('pending', 'success', 'failed')),
    CONSTRAINT valid_agent_name CHECK (agent_name IN (
        'architecture-agent',
        'frontend-agent',
        'backend-agent',
        'code-validator-agent',
        'testing-agent',
        'deployment-agent',
        'supabase-provisioning-agent'
    ))
);

-- Create indexes for performance
CREATE INDEX idx_agent_executions_generation_id ON public.agent_executions(generation_id);
CREATE INDEX idx_agent_executions_agent_name ON public.agent_executions(agent_name);
CREATE INDEX idx_agent_executions_status ON public.agent_executions(status);
CREATE INDEX idx_agent_executions_created_at ON public.agent_executions(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.agent_executions ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view agent executions for their own projects
CREATE POLICY "Users can view agent executions for own projects" ON public.agent_executions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.generations
            JOIN public.projects ON projects.id = generations.project_id
            WHERE generations.id = agent_executions.generation_id
            AND projects.user_id = auth.uid()
        )
    );

-- RLS Policy: Users can create agent executions for their own projects
CREATE POLICY "Users can create agent executions for own projects" ON public.agent_executions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.generations
            JOIN public.projects ON projects.id = generations.project_id
            WHERE generations.id = agent_executions.generation_id
            AND projects.user_id = auth.uid()
        )
    );

-- RLS Policy: Users can update agent executions for their own projects
CREATE POLICY "Users can update agent executions for own projects" ON public.agent_executions
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.generations
            JOIN public.projects ON projects.id = generations.project_id
            WHERE generations.id = agent_executions.generation_id
            AND projects.user_id = auth.uid()
        )
    );

-- Trigger to update updated_at timestamp
CREATE TRIGGER handle_agent_executions_updated_at
    BEFORE UPDATE ON public.agent_executions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Add comment for documentation
COMMENT ON TABLE public.agent_executions IS 'Tracks individual agent executions in the multi-agent system. Each row represents one agent call during app generation.';
