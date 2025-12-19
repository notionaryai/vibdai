-- Migration: Add Persistence Tables for Project Files and Chat Messages
-- Created: 2024-12-XX
-- Purpose: Enable saving generated files and chat history to database

-- 1. Add columns to projects table for better context storage
ALTER TABLE projects
ADD COLUMN IF NOT EXISTS parsed_intent JSONB,
ADD COLUMN IF NOT EXISTS suggested_components TEXT[];

-- 2. Create project_files table to store generated code files
CREATE TABLE IF NOT EXISTS project_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_path VARCHAR(255) NOT NULL,
  file_content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, file_path)
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_project_files_project_id ON project_files(project_id);

-- 3. Create chat_messages table to store conversation history
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  message_type VARCHAR(20) NOT NULL CHECK (message_type IN ('user', 'ai')),
  content TEXT NOT NULL,
  actions JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries (ordered by creation time)
CREATE INDEX IF NOT EXISTS idx_chat_messages_project_id_created ON chat_messages(project_id, created_at);

-- 4. Enable RLS on new tables
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for project_files

-- Users can view files for their own projects
CREATE POLICY "Users can view own project files"
  ON project_files FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = project_files.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can insert files for their own projects
CREATE POLICY "Users can insert own project files"
  ON project_files FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = project_files.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can update files for their own projects
CREATE POLICY "Users can update own project files"
  ON project_files FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = project_files.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can delete files for their own projects
CREATE POLICY "Users can delete own project files"
  ON project_files FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = project_files.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- 6. RLS Policies for chat_messages

-- Users can view messages for their own projects
CREATE POLICY "Users can view own project messages"
  ON chat_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = chat_messages.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can insert messages for their own projects
CREATE POLICY "Users can insert own project messages"
  ON chat_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = chat_messages.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can update messages for their own projects
CREATE POLICY "Users can update own project messages"
  ON chat_messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = chat_messages.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Users can delete messages for their own projects
CREATE POLICY "Users can delete own project messages"
  ON chat_messages FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = chat_messages.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- 7. Add helpful comments
COMMENT ON TABLE project_files IS 'Stores generated code files for each project';
COMMENT ON TABLE chat_messages IS 'Stores chat conversation history for each project';
COMMENT ON COLUMN projects.parsed_intent IS 'Stores the parsed intent data from AI analysis';
COMMENT ON COLUMN projects.suggested_components IS 'Array of suggested component names';
