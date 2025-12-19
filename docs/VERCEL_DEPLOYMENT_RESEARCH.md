# Vercel One-Click Deployment Research

**Date:** November 13, 2025
**Research Focus:** How Bolt.new, Lovable.dev, and V0.dev implement one-click deployment to Vercel

---

## Executive Summary

This document contains comprehensive research on how leading AI app builders handle Vercel deployment. Key findings:

- **V0.dev**: Native Vercel integration (same company) with automatic project creation
- **Lovable.dev**: GitHub-first approach with manual Vercel connection (planning native integration)
- **Bolt.new**: Netlify-first, NO native Vercel support

**Recommended for VIBD:** Start with **Vercel Deploy Button** (Approach A) leveraging existing GitHub integration, then upgrade to **OAuth Integration** (Approach B) based on user demand.

---

## 1. Platform Analysis

### 1.1 V0.dev (Vercel's Product)

**Status:** ✅ FULLY INTEGRATED - Native Vercel Deployment

**Deployment Flow:**
1. User generates UI/app in V0.dev
2. Clicks "Deploy" button
3. Automatic Vercel project creation (no manual setup)
4. Instant deployment with live URL
5. Subsequent deploys update same project

**Technical Details:**
- **API:** V0 Platform API + Vercel REST API
- **Authentication:** Automatic OAuth integration
- **Time:** 30-60s first deploy, 15-30s subsequent
- **GitHub:** Not required (deploys directly)

**Key Endpoints:**
```typescript
v0.integrations.vercel.projects.create()
v0.deployments.create({
  projectId, chatId, versionId,
  environment: 'production'
})
```

**Advantages:**
- Seamless (same company)
- No intermediate steps
- Auto env vars
- Real-time logs

**Sources:**
- https://v0.dev/docs/api/platform
- https://vercel.com/blog/build-your-own-ai-app-builder-with-the-v0-platform-api

---

### 1.2 Lovable.dev

**Status:** ⚠️ GITHUB-FIRST (Vercel integration requested)

**Current Flow:**
1. Generate app in Lovable
2. Connect GitHub (OAuth)
3. Auto-create GitHub repo
4. Real-time bidirectional sync with GitHub
5. **Manual:** User connects GitHub repo to Vercel
6. **OR:** Export ZIP and upload manually

**Technical Details:**
- **GitHub OAuth Scopes:** `repo`, `user`, `workflow`
- **Auto-sync:** Changes in Lovable → GitHub in seconds
- **Bidirectional:** GitHub changes → Lovable (default branch)
- **Time:** ~5s repo creation, ~10-30s file push, ~1-3min Vercel build

**GitHub API Pattern:**
```typescript
// 1. Create repository
POST /user/repos

// 2. Push files using Git Data API
POST /repos/{owner}/{repo}/git/blobs    // Create blobs
POST /repos/{owner}/{repo}/git/trees    // Create tree
POST /repos/{owner}/{repo}/git/commits  // Create commit
PATCH /repos/{owner}/{repo}/git/refs/heads/main  // Update branch
```

**Advantages:**
- Full Git history
- Works with any platform
- GitHub Actions support
- Bidirectional sync (unique)

**Limitations:**
- Requires GitHub account
- No one-click Vercel (yet)
- Extra manual step

**Sources:**
- https://docs.lovable.dev/integrations/git-integration
- https://lovable.dev/video/lovable-ai-deployment-tutorial
- https://feedback.lovable.dev/p/vercel-integration

---

### 1.3 Bolt.new

**Status:** 🟢 NETLIFY-FIRST (No native Vercel)

**Deployment Flow:**
1. Generate app in Bolt.new
2. Click "Publish" button
3. Choose hosting:
   - **Bolt Hosting** (default, native)
   - **Netlify** (built-in integration)
4. One-click deployment
5. Custom domain management

**Technical Details:**
- **Primary:** Bolt Hosting (since Aug 14, 2025)
- **Secondary:** Netlify integration
- **Vercel:** NOT SUPPORTED (must export manually)
- **Time:** 20-40s Bolt Hosting, 30-90s Netlify

**Why No Vercel?**
- StackBlitz (Bolt creator) competes with Vercel
- Bolt.new competes with V0.dev
- Partnership with Netlify instead

**Tech Stack:**
- WebContainers (in-browser Node.js)
- Claude Sonnet 3.5
- Instant preview (no deployment needed)

**Sources:**
- https://github.com/stackblitz/bolt.new
- https://support.bolt.new/building/deploy
- https://support.bolt.new/integrations/netlify

---

## 2. Vercel Integration Methods

### 2.1 Vercel Deploy Button

**URL Format:**
```
https://vercel.com/new/clone?repository-url=<GITHUB_REPO_URL>
```

**Query Parameters:**
- `repository-url` - GitHub repo to clone
- `project-name` - Default project name
- `env` - Environment variable keys (comma-separated)
- `envDescription` - Description for env vars
- `envLink` - Documentation link
- `demo-title`, `demo-description`, `demo-url`, `demo-image` - Demo metadata

**Callback:**
```javascript
// Vercel redirects back with:
?projectId=<ID>
&projectName=<NAME>
&production-deploy-hook-url=<HOOK_URL>
```

**Example:**
```typescript
const deployUrl = new URL('https://vercel.com/new/clone');
deployUrl.searchParams.set('repository-url', 'https://github.com/user/repo');
deployUrl.searchParams.set('project-name', 'my-app');
deployUrl.searchParams.set('env', 'NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY');
window.location.href = deployUrl.toString();
```

**Documentation:**
- https://vercel.com/docs/deploy-button

---

### 2.2 Vercel REST API

**Base URL:** `https://api.vercel.com`

**Authentication:**
```bash
Authorization: Bearer <VERCEL_ACCESS_TOKEN>
```

**Key Endpoints:**

**Create Project:**
```
POST /v9/projects
```

**Create Environment Variables:**
```
POST /v10/projects/{idOrName}/env
```

**Create Deployment:**
```
POST /v13/deployments
```
*Note: Has hundreds of required fields - complex to use directly*

**Example (Set Env Vars):**
```typescript
import { Vercel } from "@vercel/sdk";

const vercel = new Vercel({
  bearerToken: "<TOKEN>",
});

await vercel.projects.createProjectEnv({
  idOrName: "prj_xxx",
  upsert: "true",
  requestBody: {
    key: "NEXT_PUBLIC_SUPABASE_URL",
    value: "https://xxx.supabase.co",
    type: "plain",
    target: ["production", "preview"],
  },
});
```

**Documentation:**
- https://vercel.com/docs/rest-api
- https://vercel.com/docs/rest-api/reference

---

### 2.3 Vercel OAuth Integration

**OAuth Flow:**
1. Create integration in Vercel Integration Console
2. Set redirect URL (e.g., `https://vibd.ai/api/vercel/callback`)
3. Redirect to `https://vercel.com/integrations/<integration-id>/new`
4. User authorizes
5. Vercel redirects with `code`
6. Exchange code for token:

```typescript
POST https://api.vercel.com/v2/oauth/access_token
Content-Type: application/x-www-form-urlencoded

client_id=<CLIENT_ID>
&client_secret=<CLIENT_SECRET>
&code=<CODE>
&redirect_uri=<REDIRECT_URI>
```

**Response:**
```json
{
  "access_token": "xxx",
  "token_type": "Bearer",
  "installation_id": "xxx",
  "user_id": "xxx",
  "team_id": "xxx"
}
```

**Documentation:**
- https://medium.com/@tony.infisical/guide-to-using-oauth-2-0-to-access-vercel-api-f2f101d33341
- https://vercel.com/docs/integrations/vercel-api-integrations

---

## 3. Common Patterns

### Pattern 1: OAuth-First
All platforms use OAuth for third-party integrations

### Pattern 2: Git as Source of Truth
Most platforms (except V0) use Git repositories for version control

### Pattern 3: Environment Variable Management
- V0: Auto-configured
- Lovable: Manual or Supabase integration
- Bolt: Set during deployment

### Pattern 4: Progressive Deployment
1. Generate code
2. Preview in-browser (instant)
3. Deploy when ready (30s-3min)
4. Get live URL

### Pattern 5: Real-time Progress
All show real-time deployment progress with logs

---

## 4. VIBD Current State

### ✅ Complete
- **GitHub Integration:** OAuth, repo creation, file push
- **Supabase Deployment:** Schema deployment via Management API
- **V3 Generation:** Complete Next.js 15 + Supabase apps

### ❌ Not Implemented
- **Vercel Integration:** No API integration, no OAuth
- **Deploy Endpoint:** Placeholder only

### Generated Stack
- Next.js 15 App Router
- React 19 + TypeScript
- Tailwind CSS 4
- Supabase (PostgreSQL + Auth + Storage)

**Env Vars Needed:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## 5. Recommended Implementation

### Two-Phase Approach

**Phase 1: Deploy Button (IMMEDIATE - 1.5 hours)**

Use existing GitHub integration + Vercel Deploy Button

**Flow:**
```
User clicks "Deploy to Vercel"
         ↓
Create GitHub repo (existing functionality)
         ↓
Push generated files (existing functionality)
         ↓
Redirect to Vercel Deploy Button
with pre-configured parameters
         ↓
User enters env vars in Vercel UI
         ↓
Vercel builds and deploys
         ↓
Callback with deployment URL
         ↓
Save URL to VIBD database
```

**Pros:**
- ✅ Simple (1-2 hours)
- ✅ Uses official Vercel Deploy Button
- ✅ No OAuth needed
- ✅ Works immediately
- ✅ Transparent process

**Cons:**
- ❌ User enters env vars manually
- ❌ Redirects to Vercel (leaves VIBD)
- ❌ No automatic project linking

---

**Phase 2: OAuth Integration (LATER - 3-5 days)**

Full OAuth integration with Vercel API

**Flow:**
```
User clicks "Deploy to Vercel"
         ↓
Check Vercel OAuth connection
         ↓ (if not connected)
Vercel OAuth flow
         ↓
Create GitHub repo
         ↓
Create Vercel project via API
         ↓
Set environment variables via API
         ↓
Trigger deployment via API
         ↓
Show progress in VIBD (stays in app)
         ↓
Return deployment URL
```

**Pros:**
- ✅ Fully automated
- ✅ User stays in VIBD
- ✅ Env vars set automatically
- ✅ Track deployment status
- ✅ Better UX for repeat deploys

**Cons:**
- ❌ More complex (3-5 days)
- ❌ Requires Vercel OAuth app
- ❌ Need to maintain OAuth flow
- ❌ API complexity

---

## 6. Implementation Details

### Approach A: Deploy Button

**Step 1: Create Component (30 min)**

```typescript
// components/projects/DeployToVercelButton.tsx
export function DeployToVercelButton({
  githubRepoUrl,
  projectName,
  supabaseUrl,
  supabaseAnonKey,
}: Props) {
  const handleDeploy = () => {
    const deployUrl = new URL('https://vercel.com/new/clone');

    deployUrl.searchParams.set('repository-url', githubRepoUrl);
    deployUrl.searchParams.set('project-name', projectName);
    deployUrl.searchParams.set('env', 'NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY');
    deployUrl.searchParams.set('envDescription', 'Supabase credentials');

    window.open(deployUrl.toString(), '_blank');
  };

  return (
    <div>
      {/* Show env vars for copy-paste */}
      <div className="env-vars">
        <div>NEXT_PUBLIC_SUPABASE_URL: {supabaseUrl}</div>
        <div>NEXT_PUBLIC_SUPABASE_ANON_KEY: {supabaseAnonKey}</div>
      </div>

      <Button onClick={handleDeploy}>
        Deploy to Vercel
      </Button>
    </div>
  );
}
```

**Step 2: Integrate (15 min)**
Add to project page after GitHub repo created

**Step 3: Test (30 min)**
Deploy 3-5 test apps end-to-end

**Total: ~1.5 hours**

---

### Approach B: OAuth Integration

**Database Schema:**
```sql
CREATE TABLE user_vercel_connections (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    access_token TEXT NOT NULL,
    vercel_user_id TEXT,
    installation_id TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE vercel_deployments (
    id UUID PRIMARY KEY,
    project_id UUID REFERENCES projects(id),
    vercel_project_id TEXT,
    vercel_deployment_id TEXT,
    vercel_deployment_url TEXT,
    status TEXT DEFAULT 'deploying',
    created_at TIMESTAMP DEFAULT NOW()
);
```

**Files to Create:**
1. `lib/vercel-integration.ts` - OAuth & API
2. `app/api/vercel/callback/route.ts` - OAuth callback
3. `supabase/functions/deploy-to-vercel/index.ts` - Deployment logic
4. `components/dashboard/VercelConnection.tsx` - Connection UI

**Estimated Time:** 3-5 days

---

## 7. Deployment Time Benchmarks

**Vercel Build Times:**
- Simple app (5-10 files): 30-60s
- Medium app (15-25 files): 1-3min
- Complex app (30-50 files): 3-5min
- Large app (2000+ pages): 30-35min
- **Hard limit:** 45 minutes

**Platform Comparison:**
- **V0.dev:** 30-60s first, 15-30s subsequent
- **Lovable.dev:** 1.5-4min total (GitHub + Vercel)
- **Bolt.new:** 20-40s (Bolt Hosting)

---

## 8. Decision Matrix

### When to Use Approach A (Deploy Button)

**Use if:**
- ✅ Need deployment working THIS WEEK
- ✅ Want to validate user demand first
- ✅ Have <50 deployments/week
- ✅ Users are tech-savvy (can handle env vars)

### When to Use Approach B (OAuth)

**Use if:**
- ✅ Have >50 deployments/week
- ✅ Users request one-click deployment
- ✅ Manual env vars cause >20% drop-off
- ✅ Want better UX for repeat deployments

---

## 9. Recommended Timeline

**Week 1:**
- Implement Approach A (Deploy Button)
- Test with 10-20 apps
- Get user feedback
- Track metrics (success rate, drop-off)

**Week 2-3:**
- If successful, implement Approach B (OAuth)
- Register Vercel integration
- Build OAuth flow
- Add API integration

**Week 4:**
- Test Approach B thoroughly
- Gradual rollout
- Monitor metrics

---

## 10. Success Criteria

**Approach A Success:**
- 80%+ deployment success rate
- <5 minutes total deployment time
- Deployment URL captured and displayed

**When to Upgrade to B:**
- >50 deployments/week
- >50% users request one-click
- >20% drop-off at env var step

---

## 11. All Sources

### V0.dev
1. https://v0.dev/docs/api/platform
2. https://vercel.com/blog/build-your-own-ai-app-builder-with-the-v0-platform-api
3. https://v0.dev/docs/api/platform/reference/deployments/create

### Lovable.dev
4. https://docs.lovable.dev/integrations/git-integration
5. https://lovable.dev/video/lovable-ai-deployment-tutorial
6. https://feedback.lovable.dev/p/vercel-integration

### Bolt.new
7. https://github.com/stackblitz/bolt.new
8. https://support.bolt.new/building/deploy
9. https://support.bolt.new/integrations/netlify

### Vercel
10. https://vercel.com/docs/deploy-button
11. https://vercel.com/docs/rest-api
12. https://vercel.com/docs/rest-api/reference
13. https://medium.com/@tony.infisical/guide-to-using-oauth-2-0-to-access-vercel-api-f2f101d33341
14. https://vercel.com/docs/integrations/vercel-api-integrations

### GitHub
15. https://docs.github.com/en/rest/repos
16. https://docs.github.com/en/apps/oauth-apps/building-oauth-apps

---

## 12. Conclusion

**Key Takeaway:** Start with Vercel Deploy Button (Approach A) leveraging VIBD's existing GitHub integration. This gets deployment working in 1.5 hours. Then upgrade to OAuth integration (Approach B) based on user demand.

**Next Steps:**
1. Save this research document
2. Create implementation plan for Approach A
3. Get user approval
4. Implement (1.5 hours)
5. Test and launch
