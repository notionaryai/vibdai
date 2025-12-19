-- Migration: Add auto_provision_enabled column to projects table
-- This tracks user's choice for automatic Supabase provisioning
-- Phase 2: OAuth Check & Project Creation

-- Add column to projects table
ALTER TABLE public.projects
ADD COLUMN auto_provision_enabled BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.projects.auto_provision_enabled IS
'User preference for automatic Supabase project provisioning. Set to true when user clicks Auto-Provision in the modal.';
