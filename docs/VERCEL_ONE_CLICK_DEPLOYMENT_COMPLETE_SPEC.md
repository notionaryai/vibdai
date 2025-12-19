# Vercel One-Click Deployment - Complete Technical Specification

**Version:** 1.0
**Date:** November 13, 2025
**Research Status:** Complete
**Implementation Ready:** Yes

---

## Executive Summary

This document provides a complete technical specification for implementing **one-click deployment to Vercel** in VIBD using OAuth integration. The system leverages VIBD's existing GitHub and Supabase OAuth infrastructure to create a seamless deployment experience.

**User Experience:**
```
User clicks "Deploy to Vercel" → 2-3 minutes → Live production URL
```

**Key Features:**
- ✅ Complete automation (no manual steps)
- ✅ Real-time progress updates
- ✅ Automatic environment variable injection
- ✅ Comprehensive error handling
- ✅ Follows VIBD's existing OAuth patterns

---

## Complete Deployment Flow

### Timeline: 2-3 Minutes (Medium-sized Next.js app)

```typescript
// STEP-BY-STEP DEPLOYMENT FLOW

// STEP 1: Verify Prerequisites (5-10 seconds)
Check GitHub OAuth ✓ (already implemented)
Check Vercel OAuth ✓ (new - to implement)
Check Supabase OAuth ✓ (already implemented)

// STEP 2: Create GitHub Repository (15-30 seconds)
POST /user/repos → Create repo with auto_init
Extract: repo.id (numeric), repo.full_name, repo.html_url

// STEP 3: Push Generated Files (20-40 seconds)
Use Git Data API to push all files in single atomic commit

// STEP 4: Prepare Environment Variables (0 seconds)
Auto-populate Supabase credentials from provisioned project

// STEP 5: Create Vercel Project (5-10 seconds)
POST /v9/projects
Link to GitHub repo
Include environment variables

// STEP 6: Trigger Deployment (immediate)
POST /v13/deployments
Use gitSource with numeric repo ID
Target: production

// STEP 7: Poll Deployment Status (1-4 minutes)
GET /v13/deployments/{id} every 10 seconds
States: QUEUED → INITIALIZING → ANALYZING → BUILDING → DEPLOYING → READY
Update UI with real-time progress

// STEP 8: Save to Database
Store deployment info in vercel_deployments table

// STEP 9: Show Success
Display live URL, GitHub URL, Vercel dashboard URL
```

---

## Critical API Endpoints

### 1. POST /v9/projects - Create Project

**Endpoint:** `https://api.vercel.com/v9/projects`

**Required Headers:**
```typescript
{
  'Authorization': 'Bearer <access_token>',
  'Content-Type': 'application/json'
}
```

**Request Body:**
```typescript
{
  name: string, // Project name (must be unique)
  framework: 'nextjs',
  buildCommand: 'npm run build',
  outputDirectory: '.next',
  installCommand: 'npm install',

  gitRepository: {
    type: 'github',
    repo: 'username/repo-name',
    sourceless: false
  },

  environmentVariables: [
    {
      key: 'NEXT_PUBLIC_SUPABASE_URL',
      value: 'https://xxx.supabase.co',
      type: 'plain',
      target: ['production', 'preview', 'development']
    }
  ],

  teamId: string // If team account
}
```

---

### 2. POST /v13/deployments - Trigger Deployment

**Endpoint:** `https://api.vercel.com/v13/deployments`

**Request Body:**
```typescript
{
  name: string, // Project name

  gitSource: {
    type: 'github',
    repoId: number, // NUMERIC GitHub repo ID (REQUIRED!)
    ref: 'main'
  },

  target: 'production',

  teamId: string // If team account
}
```

**CRITICAL:** `repoId` must be the **numeric** GitHub repository ID from the GitHub API response.

---

### 3. GET /v13/deployments/{id} - Check Status

**Endpoint:** `https://api.vercel.com/v13/deployments/{deploymentId}`

**Response:**
```typescript
{
  id: string,
  url: string, // 'my-app-abc123.vercel.app'
  readyState: 'QUEUED' | 'INITIALIZING' | 'ANALYZING' | 'BUILDING' | 'DEPLOYING' | 'READY' | 'ERROR' | 'CANCELED',
  readyStateReason: string, // Error message if failed
  createdAt: number,
  buildingAt: number,
  ready: number
}
```

**Polling Strategy:**
- **Interval:** 10 seconds (Vercel recommendation)
- **Max Duration:** 10 minutes (600 seconds)
- **Rate Limit:** 500 requests/minute (allows ~8 concurrent deployments)

---

## GitHub Integration Requirements

### ⚠️ CRITICAL: GitHub Repo MUST Exist First

Vercel **cannot** create GitHub repositories. You must:

1. **Create repo via GitHub API** (VIBD already does this ✅)
2. **Push files to repo** (VIBD already does this ✅)
3. **Get numeric repo ID** from GitHub response
4. **Use repo ID in Vercel deployment**

### Getting GitHub Repository ID

```typescript
// Create repo
const response = await fetch('https://api.github.com/user/repos', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${githubToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: repoName,
    auto_init: true // Creates README + main branch
  })
})

const repo = await response.json()

// Extract NUMERIC repo ID
const repoId = repo.id // e.g., 123456789 (number, not string!)
```

### Vercel GitHub App Must Be Installed

Users must install the Vercel GitHub App:
- **URL:** `https://github.com/apps/vercel`
- **Grants:** Repository read access, deployment webhooks

**Error if not installed:**
```
400 Bad Request: incorrect_git_source_info
```

**Handle in code:**
```typescript
if (error.message.includes('incorrect_git_source_info')) {
  showModal({
    title: 'GitHub Integration Required',
    message: 'Please install the Vercel GitHub App',
    actionUrl: 'https://github.com/apps/vercel'
  })
}
```

---

## Environment Variables Automation

### When to Inject: **After project creation, before deployment**

**Recommended approach:**
```typescript
// 1. Create project WITHOUT env vars
const project = await createVercelProject({ name: 'my-app' })

// 2. Set environment variables separately (more secure)
await setEnvironmentVariables(project.id, [
  {
    key: 'NEXT_PUBLIC_SUPABASE_URL',
    value: supabaseProject.supabase_url,
    type: 'plain',
    target: ['production', 'preview', 'development']
  },
  {
    key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    value: supabaseProject.supabase_anon_key,
    type: 'secret', // Encrypted in Vercel
    target: ['production', 'preview', 'development']
  },
  {
    key: 'SUPABASE_SERVICE_ROLE_KEY',
    value: supabaseProject.supabase_service_key,
    type: 'secret',
    target: ['production'] // Production only!
  }
])

// 3. Trigger deployment
const deployment = await createDeployment(project.name)
```

### Variable Types

| Type | Use Case | Security |
|------|----------|----------|
| `plain` | Public URLs, non-sensitive config | Visible |
| `secret` | API keys, database credentials | Encrypted, hidden in logs |
| `sensitive` | Highly sensitive (Stripe, OpenAI) | Extra encryption |

---

## Real-Time Status Updates

### Polling Implementation

```typescript
async function pollDeploymentStatus(
  deploymentId: string,
  accessToken: string,
  onProgress: (status) => void
): Promise<DeploymentResult> {

  const POLL_INTERVAL = 10000 // 10 seconds
  const MAX_POLLS = 60 // 10 minutes max

  for (let i = 0; i < MAX_POLLS; i++) {
    const response = await fetch(
      `https://api.vercel.com/v13/deployments/${deploymentId}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    )

    const data = await response.json()

    // Update progress
    onProgress({
      state: data.readyState,
      progress: getProgress(data.readyState),
      message: getMessage(data.readyState)
    })

    // Terminal states
    if (data.readyState === 'READY') {
      return { success: true, url: `https://${data.url}` }
    }

    if (data.readyState === 'ERROR') {
      return { success: false, error: data.readyStateReason }
    }

    // Wait before next poll
    await sleep(POLL_INTERVAL)
  }

  return { success: false, error: 'Timeout after 10 minutes' }
}

function getProgress(state: string): number {
  const map = {
    QUEUED: 10,
    INITIALIZING: 20,
    ANALYZING: 30,
    BUILDING: 50,
    DEPLOYING: 80,
    READY: 100
  }
  return map[state] || 0
}

function getMessage(state: string): string {
  const map = {
    QUEUED: '⏳ Waiting in queue...',
    INITIALIZING: '🚀 Initializing deployment...',
    ANALYZING: '🔍 Analyzing project...',
    BUILDING: '🔨 Building application...',
    DEPLOYING: '📦 Deploying to production...',
    READY: '✅ Deployed successfully!',
    ERROR: '❌ Deployment failed'
  }
  return map[state] || 'Processing...'
}
```

---

## Error Handling

### Common Errors and Solutions

**1. GitHub Repo Already Exists**
```typescript
if (error.status === 422 && error.message.includes('already exists')) {
  const uniqueName = `${repoName}-${Date.now()}`
  return createGitHubRepository(uniqueName, ...)
}
```

**2. Vercel Project Already Exists**
```typescript
if (error.status === 409) {
  // Use existing project
  const existing = await getVercelProjectByName(projectName)
  return existing
}
```

**3. Build Failed**
```typescript
if (deployment.readyState === 'ERROR') {
  const logs = await getDeploymentLogs(deployment.id)
  showErrorModal({
    title: 'Build Failed',
    message: deployment.readyStateReason,
    logs: logs,
    actions: {
      retry: () => retryDeployment(),
      viewLogs: () => openLogViewer(),
      manualSetup: () => showManualInstructions()
    }
  })
}
```

**4. OAuth Token Expired**
```typescript
if (response.status === 401) {
  // Vercel tokens are long-lived, but handle just in case
  await refreshVercelToken(userId)
  // Retry request
}
```

**5. Deployment Timeout**
```typescript
if (pollAttempts >= MAX_POLLS) {
  return {
    success: false,
    message: 'Deployment is taking longer than expected',
    action: 'Check your Vercel dashboard for status',
    dashboardUrl: `https://vercel.com/.../${projectName}`
  }
}
```

---

## Database Schema

```sql
-- Vercel OAuth Connections
CREATE TABLE IF NOT EXISTS public.user_vercel_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    access_token TEXT NOT NULL,
    vercel_user_id TEXT,
    vercel_username TEXT,
    vercel_email TEXT,
    team_id TEXT,
    installation_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Vercel Deployments
CREATE TABLE IF NOT EXISTS public.vercel_deployments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    github_repo_id UUID REFERENCES public.github_repositories(id),

    vercel_project_id TEXT NOT NULL,
    vercel_deployment_id TEXT NOT NULL,
    vercel_deployment_url TEXT NOT NULL,

    status TEXT DEFAULT 'deployed',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_vercel_connections_user_id ON public.user_vercel_connections(user_id);
CREATE INDEX idx_vercel_deployments_project_id ON public.vercel_deployments(project_id);
CREATE INDEX idx_vercel_deployments_user_id ON public.vercel_deployments(user_id);

-- RLS Policies
ALTER TABLE public.user_vercel_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vercel_deployments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own Vercel connections" ON public.user_vercel_connections
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own Vercel connections" ON public.user_vercel_connections
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own Vercel deployments" ON public.vercel_deployments
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own Vercel deployments" ON public.vercel_deployments
    FOR ALL USING (auth.uid() = user_id);
```

---

## Implementation Files

### New Files (5)

1. **`supabase/migrations/010_vercel_oauth_integration.sql`**
   - Database tables for OAuth connections and deployments
   - RLS policies
   - ~150 lines

2. **`app/auth/vercel/callback/route.ts`**
   - OAuth callback handler
   - Token exchange and storage
   - ~120 lines

3. **`lib/vercel-integration.ts`**
   - OAuth initiation
   - Deployment function
   - API calls (create project, deploy, poll status)
   - ~400 lines

4. **`components/dashboard/VercelConnection.tsx`**
   - Connection UI in Settings
   - Connect/disconnect buttons
   - ~250 lines

5. **`components/projects/DeployToVercel.tsx`**
   - Deployment trigger button
   - Progress modal
   - Success/error modals
   - ~300 lines

### Modified Files (2)

1. **`components/dashboard/SettingsModal.tsx`**
   - Add Vercel tab
   - ~10 lines

2. **`app/(dashboard)/project/[id]/page.tsx`**
   - Add DeployToVercel component
   - ~15 lines

---

## Environment Variables

### Add to `.env.local`

```bash
# Vercel OAuth (NEW)
NEXT_PUBLIC_VERCEL_OAUTH_CLIENT_ID=oac_xxxxx
VERCEL_OAUTH_CLIENT_SECRET=secret_xxxxx
NEXT_PUBLIC_VERCEL_OAUTH_REDIRECT_URI=http://localhost:3000/auth/vercel/callback

# Production
NEXT_PUBLIC_VERCEL_OAUTH_REDIRECT_URI=https://vibd.ai/auth/vercel/callback
```

### Get Credentials

1. Go to https://vercel.com/dashboard/integrations
2. Click "Create Integration"
3. Fill out integration details
4. Add redirect URI: `https://vibd.ai/auth/vercel/callback`
5. Select scopes: `deployments:write`, `projects:write`, `env:write`
6. Save and copy Client ID + Client Secret

---

## Implementation Steps

### Step 1: Vercel Integration Registration (30 min)
1. Create integration in Vercel Dashboard
2. Get OAuth credentials
3. Configure redirect URIs
4. Select required scopes

**Verification:**
- ✅ Integration created
- ✅ Credentials copied
- ✅ Redirect URIs whitelisted

---

### Step 2: Database Migration (30 min)
1. Create `010_vercel_oauth_integration.sql`
2. Apply migration to Supabase
3. Verify tables created
4. Test RLS policies

**Verification:**
- ✅ `user_vercel_connections` table exists
- ✅ `vercel_deployments` table exists
- ✅ RLS policies active

---

### Step 3: OAuth Callback Route (1 hour)
1. Create `app/auth/vercel/callback/route.ts`
2. Implement token exchange
3. Store connection in database
4. Handle errors

**Verification:**
- ✅ Route responds to GET
- ✅ Token exchange works
- ✅ Connection saved to database

---

### Step 4: Integration Library (2 hours)
1. Create `lib/vercel-integration.ts`
2. Implement OAuth initiation
3. Implement deployment function
4. Add polling logic
5. Add error handling

**Verification:**
- ✅ OAuth URL generation works
- ✅ Deployment function compiles
- ✅ No TypeScript errors

---

### Step 5: Settings UI Component (1 hour)
1. Create `components/dashboard/VercelConnection.tsx`
2. Add connect/disconnect functionality
3. Show connection status
4. Add to SettingsModal

**Verification:**
- ✅ Component renders
- ✅ Connect button works
- ✅ Shows in Settings

---

### Step 6: Deployment UI Component (1.5 hours)
1. Create `components/projects/DeployToVercel.tsx`
2. Add deployment trigger button
3. Create progress modal
4. Create success/error modals
5. Add to project page

**Verification:**
- ✅ Button appears on project page
- ✅ Modals work
- ✅ Progress updates

---

### Step 7: End-to-End Testing (1 hour)
1. Connect Vercel account
2. Generate test app
3. Click "Deploy to Vercel"
4. Monitor progress
5. Verify live URL works
6. Test error scenarios

**Verification:**
- ✅ OAuth flow works
- ✅ Deployment succeeds
- ✅ Live URL accessible
- ✅ Database records saved

---

### Step 8: Documentation (30 min)
1. Create user guide
2. Document troubleshooting
3. Create video tutorial (optional)

---

## Total Estimate

| Step | Task | Time |
|------|------|------|
| 1 | Vercel Integration Registration | 30 min |
| 2 | Database Migration | 30 min |
| 3 | OAuth Callback Route | 1 hour |
| 4 | Integration Library | 2 hours |
| 5 | Settings UI Component | 1 hour |
| 6 | Deployment UI Component | 1.5 hours |
| 7 | End-to-End Testing | 1 hour |
| 8 | Documentation | 30 min |
| **Total** | **8 Steps** | **~8 hours** |

**Lines of Code:** ~1,245 lines
**Breaking Changes:** 0
**New Files:** 5
**Modified Files:** 2

---

## Success Criteria

Implementation is complete when:

1. ✅ User can connect Vercel via OAuth
2. ✅ User can deploy with one click
3. ✅ Deployment completes in 2-5 minutes
4. ✅ Real-time progress shown
5. ✅ Live URL returned and displayed
6. ✅ GitHub repo created automatically
7. ✅ Environment variables injected
8. ✅ 95%+ deployment success rate
9. ✅ Comprehensive error handling
10. ✅ No breaking changes

---

## Key Decisions

**Q: Deploy immediately after generation?**
**A: NO.** Explicit "Deploy" button. User may want to review code first.

**Q: Support custom domains?**
**A: Not initially.** Use Vercel subdomain. Custom domains via Vercel dashboard.

**Q: Support multiple environments?**
**A: Not initially.** Always deploy to production. Preview deployments later.

**Q: Support redeployments?**
**A: YES.** Save deployment ID, allow redeploy with same settings.

**Q: Cleanup on error?**
**A: Optional.** Keep GitHub repo (user may want it). Delete Vercel project only if user confirms.

---

## Sources

### Official Documentation
1. Vercel REST API: https://vercel.com/docs/rest-api
2. Create Project: https://vercel.com/docs/rest-api/endpoints#create-a-project
3. Create Deployment: https://vercel.com/docs/rest-api/endpoints#create-a-deployment
4. Get Deployment: https://vercel.com/docs/rest-api/endpoints#get-a-deployment
5. Environment Variables: https://vercel.com/docs/rest-api/endpoints#create-environment-variable
6. Vercel SDK: https://vercel.com/docs/rest-api/reference/sdk
7. Building Integrations: https://vercel.com/docs/integrations/create-integration

### Community Resources
8. OAuth 2.0 Guide: https://medium.com/@tony.infisical/guide-to-using-oauth-2-0-to-access-vercel-api-f2f101d33341
9. GitHub Actions Deploy: https://www.freecodecamp.org/news/deploy-to-vercel-with-github-actions/
10. Stack Overflow Deployment: https://stackoverflow.com/questions/79550435/

---

## Next Steps

After reviewing this specification, ready to:
1. Present implementation plan to user
2. Get approval for approach
3. Begin step-by-step implementation
4. Follow VIBD's established patterns (GitHub/Supabase OAuth)
5. Maintain simplest approach with minimal code
6. Verify after each step

**Ready to proceed with implementation plan presentation.**
