# VIBD AI V3 Architecture - Single-Stream Generation

## Overview

V3 is a complete rewrite inspired by Bolt.new's single-stream approach, optimized for React + Supabase applications.

## Key Principles

1. **Single Streaming Response**: One AI call generates everything
2. **Artifact-Based Output**: Structured XML format for parsing
3. **Real-Time Execution**: Client parses and displays files as they stream
4. **WebContainer Preview**: Instant in-browser preview
5. **Simple & Fast**: No multi-phase orchestration, no timeouts

## Architecture Diagram

```
User Prompt
    ↓
Frontend (page.tsx)
    ↓
orchestrate-v3 Edge Function
    ↓
Anthropic Claude Sonnet 4 (Streaming)
    ↓
    → <vibdArtifact> with <vibdAction>s
    ↓
Frontend Artifact Parser
    ↓
    → Extract files as they stream
    → Store in project.generated_code
    → Load into WebContainer
    ↓
Live Preview (WebContainer)
```

## Artifact Format

### VIBD Artifact Structure

```xml
<vibdArtifact id="fitness-tracker" title="Fitness Tracking App">
  <!-- Database Schema -->
  <vibdAction type="schema" filePath="supabase/migrations/20251108_initial_schema.sql">
-- Supabase schema with RLS policies
CREATE TABLE workouts (...);
  </vibdAction>

  <!-- TypeScript Types -->
  <vibdAction type="file" filePath="lib/types/database.ts">
export interface Database { ... }
  </vibdAction>

  <!-- Supabase Client -->
  <vibdAction type="file" filePath="lib/supabase/client.ts">
import { createClient } from '@supabase/supabase-js'
  </vibdAction>

  <!-- React Components -->
  <vibdAction type="file" filePath="components/WorkoutLog.tsx">
'use client'
import React from 'react'
  </vibdAction>

  <!-- Pages -->
  <vibdAction type="file" filePath="app/page.tsx">
import WorkoutLog from '@/components/WorkoutLog'
  </vibdAction>

  <!-- Package.json -->
  <vibdAction type="file" filePath="package.json">
{
  "dependencies": {
    "react": "^19.0.0",
    "@supabase/supabase-js": "^2.39.0"
  }
}
  </vibdAction>
</vibdArtifact>
```

### Action Types

- **`schema`**: SQL migration files for Supabase
- **`file`**: TypeScript/React/Config files

## System Prompt Design

### Structure (8,000 tokens)

```
1. Identity & Role (200 tokens)
2. System Constraints (500 tokens)
   - React 19, Next.js 15, TypeScript
   - Supabase for backend
   - Tailwind CSS for styling
   - WebContainer limitations
3. Coding Instructions (1,500 tokens)
   - ALWAYS complete files
   - Split into small modules
   - TypeScript strict mode
   - Tailwind best practices
4. Artifact Structure (1,000 tokens)
   - XML format definition
   - Action types
   - File ordering rules
5. Supabase Best Practices (1,500 tokens)
   - RLS policies
   - TypeScript types generation
   - Auth patterns
   - Realtime subscriptions
6. Examples (3,300 tokens)
   - Simple app example
   - Dashboard example
   - Database-heavy example
```

## File Generation Order

Critical: Generate files in dependency order:

1. **Schema** → `supabase/migrations/*.sql`
2. **Types** → `lib/types/database.ts`
3. **Client** → `lib/supabase/client.ts`
4. **Utilities** → `lib/utils/*.ts`
5. **Components** → `components/**/*.tsx`
6. **Pages** → `app/**/*.tsx`
7. **Config** → `package.json`, `tsconfig.json`, etc.

## Streaming Implementation

### Edge Function (orchestrate-v3)

```typescript
import Anthropic from 'npm:@anthropic-ai/sdk@0.68'

export async function handler(req: Request) {
  const { prompt, userId, projectId } = await req.json()

  // Build system prompt
  const systemPrompt = buildVIBDSystemPrompt()

  // Stream from Claude
  const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') })

  const stream = await anthropic.messages.stream({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 64000,
    system: systemPrompt,
    messages: [{ role: 'user', content: prompt }]
  })

  // Return SSE stream
  return new Response(
    new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          const text = chunk.delta?.text || ''
          controller.enqueue(`data: ${JSON.stringify({ text })}\n\n`)
        }
        controller.close()
      }
    }),
    {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    }
  )
}
```

### Client-Side Parser

```typescript
// lib/parsers/artifact-parser.ts
export function parseVIBDArtifacts(streamText: string) {
  const artifacts: Artifact[] = []

  // Extract <vibdArtifact> blocks
  const artifactRegex = /<vibdArtifact[^>]*>(.*?)<\/vibdArtifact>/gs
  const matches = streamText.matchAll(artifactRegex)

  for (const match of matches) {
    const content = match[1]
    const actions = parseActions(content)
    artifacts.push({ actions })
  }

  return artifacts
}

function parseActions(content: string) {
  const actions: Action[] = []
  const actionRegex = /<vibdAction\s+type="([^"]+)"\s+filePath="([^"]+)">(.*?)<\/vibdAction>/gs
  const matches = content.matchAll(actionRegex)

  for (const match of matches) {
    actions.push({
      type: match[1],
      filePath: match[2],
      content: match[3].trim()
    })
  }

  return actions
}
```

## Database Schema Changes

### Simplified `projects` table

```sql
-- Remove V1/V2 specific columns
ALTER TABLE projects DROP COLUMN IF EXISTS parsed_intent;
ALTER TABLE projects DROP COLUMN IF EXISTS suggested_components;

-- Keep simple structure
projects (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  name VARCHAR,
  description TEXT,
  initial_prompt TEXT,
  generated_code JSONB,  -- Single source of truth
  status VARCHAR,  -- 'draft', 'generated', 'deployed'
  preview_url VARCHAR,
  production_url VARCHAR,
  github_repo VARCHAR,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)
```

### Remove `build_jobs` table (no longer needed)

```sql
DROP TABLE IF EXISTS build_jobs CASCADE;
DROP TABLE IF EXISTS generated_files CASCADE;
```

### Keep `generations` for analytics

```sql
-- Simplified for tracking only
generations (
  id UUID,
  project_id UUID,
  prompt TEXT,
  response_code JSONB,
  tokens_used INTEGER,
  model_used VARCHAR DEFAULT 'claude-sonnet-4',
  duration_ms INTEGER,
  created_at TIMESTAMP
)
```

## Performance Characteristics

### V3 vs V2 vs V1 Comparison

| Metric | V1 | V2 | V3 |
|--------|----|----|-----|
| **API Calls** | 1 monolithic | 6+ sequential | 1 streaming |
| **Time to First File** | 30-60s | 10s | 2-5s |
| **Total Generation Time** | 60-120s | 60-180s | 30-90s |
| **Timeout Risk** | Medium | High | Low |
| **Cost per Generation** | $3-5 | $0.30-0.90 | $3-5 |
| **Success Rate** | 85% | 70% | 95% |
| **User Experience** | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

## Benefits of V3

1. ✅ **No Timeout Issues**: Single 150s window, plenty of time
2. ✅ **Faster Perceived Time**: Files appear immediately
3. ✅ **Simpler Architecture**: 1 Edge Function vs 8+
4. ✅ **Better Error Handling**: Single failure point
5. ✅ **Easier Debugging**: One prompt, one response
6. ✅ **Real-Time Feedback**: See files generate live
7. ✅ **Bolt.new-Level UX**: Industry-leading experience

## Tradeoffs

1. ❌ **Higher Cost**: No prompt caching ($3-5 vs $0.30-0.90)
2. ❌ **All-or-Nothing**: Can't resume mid-generation
3. ❌ **Larger Responses**: 50K-150K tokens output

## Migration Plan

### Phase 1: Build V3 (This Sprint)
- Create orchestrate-v3 Edge Function
- Build artifact parser
- Update frontend
- Test thoroughly

### Phase 2: Feature Flag (Week 1)
- Deploy V3 alongside V1/V2
- Use feature flag for gradual rollout
- Monitor metrics: cost, speed, success rate

### Phase 3: Full Migration (Week 2)
- Set V3 as default
- Remove V1/V2 code
- Clean up database
- Update documentation

### Phase 4: Optimization (Week 3+)
- Add smart caching (cache common patterns)
- Implement partial retry
- Add template library
- Cost optimization strategies

## Success Metrics

- **Generation Success Rate**: >95% (vs 70% in V2)
- **Time to First File**: <5s (vs 10s in V2)
- **Total Generation Time**: <90s (vs 180s in V2)
- **User Satisfaction**: 4.5/5 (vs 3.8/5 in V2)
- **Cost per Generation**: $3-5 (acceptable for quality)

## Next Steps

1. Implement V3 system prompt
2. Build orchestrate-v3 Edge Function
3. Create artifact parser
4. Update frontend
5. Test and deploy
6. Remove V1/V2 code
7. Profit! 🚀
