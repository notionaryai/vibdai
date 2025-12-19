import type { ParsedIntent } from './types.ts'

/**
 * ============================================================================
 * SCHEMA GENERATION PROMPT
 * ============================================================================
 * This is the only prompt still used from this file.
 * All individual component generation prompts have been removed because
 * the system now uses single-context generation (see generate-app/index.ts).
 */

/**
 * Build AI prompt for generating Supabase database schema
 */
export function buildSchemaPrompt(parsedIntent: ParsedIntent): string {
  return `Generate a Supabase PostgreSQL database schema for this app:

App: ${parsedIntent.appName}
Description: ${parsedIntent.description}
Features: ${parsedIntent.features.join(', ')}
Auth Required: ${parsedIntent.needsAuth ? 'Yes' : 'No'}

Requirements:
- PostgreSQL SQL syntax (Supabase compatible)
- Create tables with appropriate columns and types
- Add Row Level Security (RLS) policies for data protection
- Use UUID for primary keys (gen_random_uuid())
- Reference auth.users for user-related tables
- Include created_at and updated_at timestamps
- Keep schema simple and focused on core features
- Enable RLS on all tables (ALTER TABLE ... ENABLE ROW LEVEL SECURITY)
- Create policies: users can read their own data, insert their own data, update their own data

Output ONLY the SQL migration code with no explanations, markdown formatting, or code fences.
Start with CREATE TABLE statements, then ALTER TABLE for RLS, then CREATE POLICY statements.`
}
