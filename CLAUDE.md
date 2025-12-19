# CLAUDE.md - VIBD AI Project Guidelines

## Project Overview
**VIBD AI** - AI-powered full-stack app builder that transforms natural language prompts into production-ready applications.
- **Domain**: vibd.ai
- **Tagline**: "Just vibe it. We'll build it."
- **Core Function**: Chat-to-app platform similar to Lovable.dev

## Tech Stack

### Frontend (Main Platform)
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand
- **Real-time**: Supabase Realtime
- **Code Editor**: Monaco Editor (@monaco-editor/react)
- **Authentication**: Supabase Auth
- **Forms**: React Hook Form + Zod validation
- **Icons**: Lucide React
- **Animations**: Framer Motion

### Backend (All via Supabase)
- **Database**: PostgreSQL (Supabase)
- **API**: Supabase Auto-generated REST APIs
- **Real-time**: Supabase Realtime subscriptions
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Edge Functions**: Supabase Edge Functions (Deno)
- **Vector Database**: Supabase Vector (pgvector extension)
- **RPC Functions**: PostgreSQL functions via Supabase RPC

### AI/LLM Layer (Via Edge Functions)
- **Primary LLM**: OpenAI GPT-4o
- **Secondary LLM**: Anthropic Claude 3.5 Sonnet
- **Orchestration**: LangChain.js (in Edge Functions)
- **Embeddings**: OpenAI text-embedding-ada-002
- **Vector Storage**: Supabase Vector (pgvector)
- **Prompt Caching**: Supabase with TTL policies

### Generated App Stack (What VIBD Creates)
- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auto-generated APIs)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Deployment**: Vercel (frontend only, backend is Supabase)

### Infrastructure
- **Hosting**: Vercel (frontend) + Supabase (backend)
- **CDN**: Cloudflare
- **Monitoring**: Sentry + PostHog
- **Payments**: Stripe
- **Email**: Resend (via Supabase Edge Functions)

## Project Structure

```
vibdai/
├── app/                      # Next.js app directory
│   ├── (auth)/              # Auth pages (login, signup)
│   ├── (dashboard)/         # Main app after login
│   │   ├── chat/            # Chat interface
│   │   ├── projects/        # Project management
│   │   ├── settings/        # User settings
│   │   └── billing/         # Subscription management
│   ├── api/                 # API routes
│   └── layout.tsx           # Root layout
├── components/
│   ├── ui/                  # shadcn/ui components
│   ├── chat/                # Chat-specific components
│   │   ├── ChatInput.tsx
│   │   ├── ChatMessage.tsx
│   │   └── ChatStream.tsx
│   ├── preview/             # Preview components
│   │   ├── PreviewFrame.tsx
│   │   └── PreviewControls.tsx
│   ├── editor/              # Code editor components
│   └── shared/              # Shared components
├── lib/
│   ├── api/                 # API client functions
│   ├── hooks/               # Custom React hooks
│   ├── utils/               # Utility functions
│   ├── store/               # Zustand stores
│   └── types/               # TypeScript types
├── services/
│   ├── ai/                  # AI service integrations
│   ├── database/            # Supabase client helpers
│   └── deployment/          # Deployment services
├── public/                  # Static assets
├── styles/                  # Global styles
├── supabase/                # Supabase backend
│   ├── functions/           # Edge Functions (Deno)
│   │   ├── generate-app/    # Main generation endpoint
│   │   ├── parse-intent/    # Intent parsing
│   │   ├── deploy-app/      # Deployment handler
│   │   └── shared/          # Shared utilities
│   ├── migrations/          # Database migrations
│   └── seed.sql             # Seed data
└── templates/               # App templates
    ├── landing-page/
    ├── dashboard/
    ├── ai-tool/
    └── ecommerce/
```

## Core Commands

### Development
```bash
# Frontend
npm run dev              # Start Next.js dev server (port 3000)
npm run build           # Build for production
npm run lint            # Run ESLint
npm run type-check      # Run TypeScript compiler
npm run test            # Run tests

# Supabase Local Development
npx supabase init       # Initialize Supabase project
npx supabase start      # Start local Supabase
npx supabase stop       # Stop local Supabase
npx supabase db reset   # Reset local database

# Supabase Edge Functions
npx supabase functions serve generate-app  # Test function locally
npx supabase functions deploy              # Deploy all functions
npx supabase functions logs generate-app   # View function logs

# Database Migrations
npx supabase migration new <name>  # Create new migration
npx supabase db push               # Apply migrations
npx supabase db diff               # Generate migration from changes
```

### Testing
```bash
npm run test            # Run unit tests
npm run test:e2e        # Run E2E tests (Playwright)
npm run test:watch      # Run tests in watch mode
npx supabase test       # Run Supabase tests
```

### Deployment
```bash
vercel                  # Deploy frontend to Vercel
npx supabase link       # Link to Supabase project
npx supabase deploy     # Deploy Supabase changes
npm run deploy:prod     # Full production deployment
```

## Code Style & Conventions

### TypeScript/React
- **Components**: PascalCase, functional components only
- **Files**: Component files match component name
- **Exports**: Named exports for components, default for pages
- **Props**: Define interfaces with `Props` suffix
- **State**: Use Zustand for global, useState for local
- **Async**: Always handle loading and error states
- **API Calls**: Use try-catch with proper error handling

```typescript
// Component example
interface ChatInputProps {
  onSubmit: (prompt: string) => Promise<void>;
  disabled?: boolean;
}

export function ChatInput({ onSubmit, disabled = false }: ChatInputProps) {
  // Implementation
}
```

### Supabase Edge Functions (Deno/TypeScript)
- **Runtime**: Deno with TypeScript
- **Style**: Same TypeScript conventions as frontend
- **Async**: Use async/await for all operations
- **Error Handling**: Return proper HTTP responses
- **Validation**: Use Zod for request validation

```typescript
// Edge Function example
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  const { prompt } = await req.json()

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  // Implementation
  return new Response(JSON.stringify({ success: true }), {
    headers: { "Content-Type": "application/json" },
  })
})
```

### CSS/Styling
- **Approach**: Utility-first with Tailwind CSS
- **Components**: Use shadcn/ui as base
- **Custom Styles**: Use CSS modules when needed
- **Responsive**: Mobile-first design
- **Dark Mode**: Always support both themes

```tsx
// Styling example
<div className="flex flex-col gap-4 p-6 md:p-8 lg:p-10">
  <Button variant="ghost" size="sm" className="w-full">
    Click me
  </Button>
</div>
```

### Git Conventions
- **Branches**: feature/*, fix/*, chore/*
- **Commits**: Conventional commits (feat:, fix:, docs:, etc.)
- **PRs**: Require review before merge
- **Main Branch**: Always deployable

## API Design Patterns

### Supabase Tables & Auto-generated APIs
```sql
-- Supabase automatically creates REST endpoints for these tables
users          → GET /rest/v1/users
projects       → GET /rest/v1/projects
generations    → GET /rest/v1/generations
templates      → GET /rest/v1/templates
deployments    → GET /rest/v1/deployments
```

### Supabase Edge Functions
```
POST   /functions/v1/generate-app      # Generate app from prompt
POST   /functions/v1/parse-intent      # Parse user intent
POST   /functions/v1/deploy-app        # Deploy to Vercel
POST   /functions/v1/export-github     # Export to GitHub
POST   /functions/v1/create-template   # Save as template
```

### Supabase RPC Functions (PostgreSQL)
```sql
-- Custom database functions callable via Supabase client
rpc('get_user_credits', { user_id })
rpc('deduct_credits', { user_id, amount })
rpc('get_project_with_generations', { project_id })
rpc('calculate_token_usage', { user_id, date_range })
```

### Supabase Realtime Subscriptions
```typescript
// Real-time updates via Supabase client
supabase
  .channel('generation-progress')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'generations',
    filter: `project_id=eq.${projectId}`
  }, handleGenerationUpdate)
  .subscribe()

// Broadcast events for live collaboration
supabase
  .channel('project-room')
  .on('broadcast', { event: 'code-update' }, handleCodeUpdate)
  .send({
    type: 'broadcast',
    event: 'code-update',
    payload: { code, timestamp }
  })
```

## Database Schema

### Core Tables
```sql
-- Users
users (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE,
  name VARCHAR,
  avatar_url VARCHAR,
  credits INTEGER DEFAULT 10,
  subscription_tier VARCHAR,
  created_at TIMESTAMP
)

-- Projects
projects (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  name VARCHAR,
  description TEXT,
  initial_prompt TEXT,
  generated_code JSONB,
  status VARCHAR, -- draft, generated, deployed
  preview_url VARCHAR,
  production_url VARCHAR,
  github_repo VARCHAR,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)

-- Generations
generations (
  id UUID PRIMARY KEY,
  project_id UUID REFERENCES projects(id),
  prompt TEXT,
  response_code JSONB,
  tokens_used INTEGER,
  model_used VARCHAR,
  duration_ms INTEGER,
  created_at TIMESTAMP
)

-- Templates
templates (
  id UUID PRIMARY KEY,
  name VARCHAR,
  category VARCHAR,
  description TEXT,
  base_code JSONB,
  preview_image VARCHAR,
  usage_count INTEGER DEFAULT 0,
  is_premium BOOLEAN DEFAULT false
)
```

## AI Agent Architecture

### V3 Generation System (Current - Bolt.new Style)

**Single-Stream Architecture:**
- One Edge Function (`orchestrate-v3`) handles complete app generation
- Streaming SSE response with real-time progress
- Claude Sonnet 4 (claude-sonnet-4-20250514) model
- 64K max output tokens for complete apps
- 8,000-token system prompt with examples
- XML-based artifact format (`<vibdArtifact>` with `<vibdAction>` tags)
- Client-side parsing extracts files as they stream
- 30-90 second generation time
- $3-5 cost per generation
- 95%+ success rate
- Zero timeout issues (single 150s Supabase window)

**How V3 Works:**
1. User submits prompt to frontend
2. Frontend calls `orchestrate-v3` Edge Function via SSE
3. Edge Function streams Claude Sonnet 4 response in real-time
4. Client-side parser (`parseVIBDArtifacts`) extracts files from XML
5. UI shows progress: current file, completed files, progress bar
6. On completion, files saved to database
7. WebContainer instantly previews the generated app

**Generated App Structure:**
- `supabase/migrations/*.sql` - Database schema with RLS
- `lib/types/database.types.ts` - TypeScript types from schema
- `lib/supabase/client.ts` - Supabase client setup
- `components/**/*.tsx` - React components
- `app/**/*.tsx` - Next.js 15 App Router pages
- `package.json` - Dependencies and scripts
- `README.md` - App documentation

**Replaced Systems:**
- ~~V1: Monolithic generation (deprecated - timeout issues)~~
- ~~V2: File-by-file multi-phase (deprecated - 150s timeout at schema phase)~~

### V3 System Prompt

The complete V3 system prompt is located at:
- `supabase/_shared_v3/system-prompt.ts` (8,000 tokens)

**Key sections:**
1. **System Constraints**: Vercel + Supabase stack, no Python/pip, no C/C++
2. **Coding Instructions**: ALWAYS full file contents, NO placeholders, small focused files
3. **Tech Stack**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4
4. **Artifact Structure**: XML format with `<vibdArtifact>` and `<vibdAction>` tags
5. **Generation Order**: Schema → Types → Client → Components → Pages → Config
6. **Examples**: Complete working examples of todo app, fitness tracker, dashboard

**Critical Rules:**
- Generate COMPLETE files (no "// rest of code here" placeholders)
- Include ALL imports, types, and error handling
- Follow Next.js 15 App Router conventions
- Use Supabase for backend (no separate API routes)
- Implement RLS policies on ALL tables
- Use `"use client"` directive when needed
- Tailwind CSS only (no custom CSS files)

## Environment Variables

### Frontend (.env.local)
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Analytics
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=

# Feature Flags
NEXT_PUBLIC_ENABLE_GITHUB_EXPORT=true
NEXT_PUBLIC_ENABLE_TEAM_FEATURES=false

# Vercel (for deployments)
VERCEL_API_TOKEN=
VERCEL_TEAM_ID=
```

### Supabase Edge Functions (.env)
```bash
# Set via Supabase Dashboard or CLI
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GITHUB_APP_ID=
GITHUB_PRIVATE_KEY=
VERCEL_API_TOKEN=
RESEND_API_KEY=
STRIPE_SECRET_KEY=

# These are automatically available in Edge Functions
# SUPABASE_URL
# SUPABASE_ANON_KEY
# SUPABASE_SERVICE_ROLE_KEY
```

### Supabase Project Settings
```bash
# Configure in Supabase Dashboard
# Auth Providers:
# - Email/Password
# - Google OAuth
# - GitHub OAuth

# Email Templates:
# - Custom signup confirmation
# - Password reset
# - Magic link

# Storage Buckets:
# - generated-code (public)
# - user-uploads (private)
# - templates (public)
```

## Testing Strategy

### Unit Tests
- Components: Test with React Testing Library
- API endpoints: Test with pytest
- Utility functions: Test pure functions
- AI agents: Mock LLM responses

### Integration Tests
- API integration: Test full request/response cycle
- Database operations: Test with test database
- Authentication flow: Test login/signup/logout
- Payment flow: Test with Stripe test mode

### E2E Tests (Playwright)
```typescript
// Example E2E test
test('user can generate app from prompt', async ({ page }) => {
  await page.goto('/');
  await page.fill('[data-testid="prompt-input"]', 'Create a todo app');
  await page.click('[data-testid="generate-button"]');
  await expect(page.locator('[data-testid="preview-frame"]')).toBeVisible();
});
```

## Security Considerations

### Authentication & Authorization
- Use Supabase Auth with JWT tokens
- Implement Row Level Security (RLS) policies on all tables
- Enable MFA for user accounts
- Use service role key only in Edge Functions
- Rate limit using Supabase built-in features

### Code Generation Security
- Sandbox preview environments
- Scan generated code for malicious patterns
- Validate all prompts before processing
- Limit resource usage per user
- Escape all user-generated content

### Data Protection
- Supabase handles encryption at rest
- Automatic SSL/TLS for all connections
- GDPR compliance via Supabase features
- Regular security audits
- Secrets stored in Supabase Vault

## Performance Optimization

### Frontend
- Lazy load components with dynamic imports
- Implement virtual scrolling for long lists
- Use React.memo for expensive components
- Optimize images with next/image
- Cache Supabase queries with SWR/React Query

### Supabase Backend
- Use database indexes on frequently queried columns
- Implement connection pooling (built-in)
- Cache expensive queries with materialized views
- Use Supabase Edge Cache for static content
- Optimize RLS policies for performance

### AI/LLM (Edge Functions)
- Cache prompts and responses in Supabase
- Stream responses using Server-Sent Events
- Batch similar generation requests
- Optimize token usage with prompt engineering
- Use GPT-4o for complex, Claude for simple tasks

## Deployment Checklist

### Pre-deployment
- [ ] Run all tests
- [ ] Check environment variables
- [ ] Update version numbers
- [ ] Review security settings
- [ ] Check rate limits
- [ ] Validate API endpoints

### Deployment
- [ ] Deploy database migrations
- [ ] Deploy backend services
- [ ] Deploy frontend
- [ ] Update DNS records
- [ ] Configure SSL certificates
- [ ] Set up monitoring

### Post-deployment
- [ ] Verify all services running
- [ ] Test critical user flows
- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Announce deployment

## Monitoring & Debugging

### Logging
```typescript
// Frontend logging
import { logger } from '@/lib/logger';

logger.info('User started generation', { userId, prompt });
logger.error('Generation failed', { error, userId });
```

```python
# Backend logging
import logging

logger = logging.getLogger(__name__)
logger.info(f"Generation started for user {user_id}")
logger.error(f"Generation failed: {error}")
```

### Error Tracking
- Sentry for error monitoring
- Custom error boundaries in React
- Structured error responses from API
- User-friendly error messages

### Analytics
- Track user actions with PostHog
- Monitor API performance
- Track generation success rates
- Measure user retention

## Common Issues & Solutions

### Generation Failures
- **Issue**: LLM timeout
- **Solution**: Implement retry with exponential backoff

### Preview Not Loading
- **Issue**: Sandbox container crashed
- **Solution**: Auto-restart containers, implement health checks

### Deployment Failures
- **Issue**: Build errors in generated code
- **Solution**: Pre-validate code, provide fix suggestions

### Performance Issues
- **Issue**: Slow generation times
- **Solution**: Optimize prompts, implement caching, use parallel processing

## Do's and Don'ts

### Do's
- ✅ Always validate user input
- ✅ Handle errors gracefully
- ✅ Provide user feedback for long operations
- ✅ Test generated code before deployment
- ✅ Use TypeScript strict mode
- ✅ Follow accessibility guidelines
- ✅ Implement proper logging
- ✅ Cache expensive operations

### Don'ts
- ❌ Don't expose sensitive keys in frontend
- ❌ Don't trust user input without validation
- ❌ Don't deploy without testing
- ❌ Don't ignore error boundaries
- ❌ Don't skip loading states
- ❌ Don't hardcode configuration
- ❌ Don't ignore security warnings
- ❌ Don't bypass rate limits

## Supabase Quick Reference

### Client Setup
```typescript
// Frontend client (app/lib/supabase.ts)
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

### Common Operations
```typescript
// Authentication
const { data, error } = await supabase.auth.signUp({ email, password })
const { data: session } = await supabase.auth.getSession()
await supabase.auth.signOut()

// Database queries
const { data: projects } = await supabase
  .from('projects')
  .select('*')
  .eq('user_id', userId)
  .order('created_at', { ascending: false })

// Realtime subscriptions
supabase
  .channel('project-updates')
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'projects' },
    payload => console.log('Change:', payload)
  )
  .subscribe()

// Storage
const { data, error } = await supabase.storage
  .from('generated-code')
  .upload(`${projectId}/app.zip`, file)

// Edge Function invocation
const { data, error } = await supabase.functions.invoke('generate-app', {
  body: { prompt: userPrompt }
})
```

### RLS Policy Examples
```sql
-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Users can only see their own projects
CREATE POLICY "Users can view own projects" ON projects
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create projects
CREATE POLICY "Users can create projects" ON projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own projects
CREATE POLICY "Users can update own projects" ON projects
  FOR UPDATE USING (auth.uid() = user_id);
```

## Resources & Documentation

### Internal Docs
- [Product Requirements Document](./VIBD_PRD_v2.md)
- [API Documentation](./docs/api.md)
- [Architecture Diagrams](./docs/architecture.md)
- [Template Guide](./docs/templates.md)

### External Resources
- [Next.js Documentation](https://nextjs.org/docs)
- [FastAPI Documentation](https://fastapi.tiangolo.com)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Clerk Authentication](https://clerk.com/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [LangChain Python](https://python.langchain.com)
- [OpenAI API Reference](https://platform.openai.com/docs)

### Support & Contact
- **Technical Issues**: Create GitHub issue
- **Security Concerns**: security@vibd.ai
- **Business Inquiries**: hello@vibd.ai
- **Discord Community**: discord.gg/vibd

## Version History

- **v1.0.0** - Initial Claude.md creation
- **Last Updated**: December 2024
- **Maintained By**: VIBD AI Development Team

---

*This document is the source of truth for Claude AI when working on the VIBD project. Update it as the project evolves.*