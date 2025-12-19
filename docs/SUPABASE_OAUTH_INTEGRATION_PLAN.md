# Supabase OAuth Integration Plan

**Version:** 1.0
**Date:** November 11, 2025
**Status:** Approved - Ready for Implementation

---

## Executive Summary

This document outlines the integration plan for connecting the existing Supabase OAuth infrastructure (fully built but disconnected) into the V3 app generation pipeline. The goal is to enable automatic Supabase project provisioning, schema deployment, and credential injection for generated apps.

---

## Current Status

### ✅ What Exists (Built but Not Integrated)
- **Database Schema**: `user_supabase_connections` and `supabase_projects` tables with RLS policies
- **OAuth Module**: Complete PKCE flow, token management, Management API integration (`lib/supabase-integration.ts`)
- **UI Components**: `SupabaseConnection.tsx` for OAuth connection in Settings
- **OAuth Callback**: Token exchange and storage (`app/auth/supabase/callback/route.ts`)

### ❌ What's Missing (Integration Layer)
- Database keyword detection in generation flow
- OAuth connection check during generation
- Automatic project provisioning trigger
- Credential injection into WebContainer
- Error handling and manual setup fallback
- User-facing provisioning status UI

---

## Implementation Approach (User Preferences)

Based on user decisions, the integration will follow these principles:

1. **Smart Detection with User Prompt**: After intent parsing, detect database keywords and show confirmation modal
2. **Manual Refresh Button**: After credential injection, show "✅ Database ready! Click to refresh" (no auto-restart)
3. **Manual Setup Fallback**: On provisioning failure, show comprehensive manual setup instructions
4. **Fresh Project Each Time**: Each generation creates a new Supabase project (no reuse)

---

## Architecture Flow

```
User enters prompt: "Create a todo app"
         ↓
parse-intent Edge Function (detect database needs)
         ↓
[NEW] Database keyword detection
         ↓ (if keywords found)
[NEW] Show modal: "Connect Supabase for auto-setup?"
         ↓ (if user accepts)
[NEW] Check OAuth connection status
         ↓ (if connected)
Generation starts (V3)
         ↓
[NEW] Background: Create Supabase project (45-60s)
         ↓
[NEW] Background: Deploy schema to project (10-30s)
         ↓
Preview shows (generation completes ~30s)
         ↓
[NEW] Inject .env.local into WebContainer
         ↓
[NEW] Show banner: "✅ Database ready! Refresh preview"
         ↓
User clicks refresh → App works with real database
```

---

## Detailed Implementation Plan

### **Phase 1: Database Detection & User Prompt** (1.5 hours)

#### Step 1.1: Add Keyword Detection
**File:** `app/(dashboard)/project/[id]/page.tsx`
**Location:** Line ~550 (in `handleConfirmAndGenerate` function, after parse-intent returns)

```typescript
// After parse-intent returns
const intentResult = await parseIntent(userMessage)

// NEW: Detect database needs
const databaseKeywords = [
  'database', 'supabase', 'todo', 'crud', 'auth',
  'users', 'table', 'postgres', 'migration', 'rls'
]

const needsDatabase = databaseKeywords.some(keyword =>
  userMessage.toLowerCase().includes(keyword)
)

if (needsDatabase) {
  setShowSupabasePrompt(true)
  return // Wait for user confirmation
}
```

#### Step 1.2: Create Provisioning Prompt Modal
**New File:** `components/modals/SupabaseProvisioningPrompt.tsx`

**Features:**
- Modal dialog with database icon
- Message: "This app will use a database. Would you like to auto-provision with Supabase?"
- Three buttons:
  - **"Auto-Provision"** (if OAuth connected)
  - **"Connect Supabase"** (if not connected, links to Settings)
  - **"Set Up Manually"** (continues without OAuth)

**State Management:**
```typescript
// In project page
const [showSupabasePrompt, setShowSupabasePrompt] = useState(false)
const [provisioningChoice, setProvisioningChoice] = useState<'auto' | 'manual' | null>(null)
```

---

### **Phase 2: OAuth Check & Project Creation** (2 hours)

#### Step 2.1: Check OAuth Connection
**File:** `app/(dashboard)/project/[id]/page.tsx`

```typescript
async function checkSupabaseConnection() {
  const supabase = createSupabaseBrowser()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const connection = await getUserSupabaseConnection(user.id)
  return connection
}
```

#### Step 2.2: Handle User Choice
```typescript
async function handleSupabaseChoice(choice: 'auto' | 'manual') {
  setProvisioningChoice(choice)
  setShowSupabasePrompt(false)

  if (choice === 'auto') {
    const connection = await checkSupabaseConnection()

    if (!connection) {
      // Redirect to Settings with deep link
      router.push('/dashboard?openSettings=supabase')
      return
    }

    // Start background provisioning
    startSupabaseProvisioning()
  }

  // Continue with generation
  await proceedWithGeneration()
}
```

#### Step 2.3: Background Provisioning
```typescript
async function startSupabaseProvisioning() {
  try {
    setProvisioningStatus({ status: 'provisioning', message: 'Creating Supabase project...' })

    const projectName = `${currentProject?.name}-${Date.now()}` || `vibd-app-${Date.now()}`

    // Call Management API (non-blocking)
    const supabaseProject = await createSupabaseProject(
      user.id,
      projectName,
      'us-east-1' // Default region
    )

    // Store in database
    await supabase.from('supabase_projects').insert({
      project_id: projectId,
      user_id: user.id,
      supabase_project_id: supabaseProject.supabase_project_id,
      supabase_project_ref: supabaseProject.supabase_project_ref,
      supabase_url: supabaseProject.supabase_url,
      supabase_anon_key: supabaseProject.supabase_anon_key,
      supabase_service_key: supabaseProject.supabase_service_key,
      db_password: supabaseProject.db_password,
      region: supabaseProject.region,
      status: 'provisioning'
    })

    // Deploy schema
    await deploySchema(supabaseProject)

  } catch (err) {
    console.error('[Supabase] Provisioning failed:', err)
    setProvisioningStatus({ status: 'failed', message: 'Provisioning failed' })
    setShowManualSetupModal(true)
  }
}
```

---

### **Phase 3: Schema Deployment** (1 hour)

#### Step 3.1: Extract SQL from Generated Files
```typescript
async function deploySchema(supabaseProject: CreatedSupabaseProject) {
  setProvisioningStatus({ status: 'deploying', message: 'Deploying database schema...' })

  // Wait for generation to complete and get files
  const files = await waitForGenerationFiles()

  // Extract migration files
  const migrationFiles = Object.entries(files).filter(
    ([path]) => path.includes('supabase/migrations/') && path.endsWith('.sql')
  )

  if (migrationFiles.length === 0) {
    console.log('[Supabase] No migration files found, skipping schema deployment')
    await injectCredentials(supabaseProject)
    return
  }

  // Combine all migrations
  const combinedSQL = migrationFiles
    .map(([_, content]) => content)
    .join('\n\n')

  // Deploy to Supabase
  await deploySchemaToSupabase(
    user.id,
    supabaseProject.supabase_project_ref,
    combinedSQL
  )

  // Update status
  await supabase
    .from('supabase_projects')
    .update({ status: 'active' })
    .eq('project_id', projectId)

  // Inject credentials
  await injectCredentials(supabaseProject)
}
```

---

### **Phase 4: Credential Injection** (1.5 hours)

#### Step 4.1: Add writeEnvFile to WebContainerManager
**File:** `lib/webcontainer-manager.ts`

```typescript
/**
 * Write .env.local file to WebContainer
 * Used for injecting Supabase credentials after provisioning
 */
static async writeEnvFile(
  supabaseUrl: string,
  supabaseAnonKey: string
): Promise<void> {
  const container = await this.getInstance()

  const envContent = `# Supabase Configuration (Auto-Generated by VIBD)
# Project provisioned: ${new Date().toISOString()}

VITE_SUPABASE_URL=${supabaseUrl}
VITE_SUPABASE_ANON_KEY=${supabaseAnonKey}
`

  try {
    await container.fs.writeFile('.env.local', envContent)
    console.log('[WebContainerManager] ✅ .env.local injected successfully')
  } catch (error) {
    console.error('[WebContainerManager] ❌ Failed to write .env.local:', error)
    throw error
  }
}
```

#### Step 4.2: Inject Credentials After Deployment
**File:** `app/(dashboard)/project/[id]/page.tsx`

```typescript
async function injectCredentials(supabaseProject: CreatedSupabaseProject) {
  try {
    await WebContainerManager.writeEnvFile(
      supabaseProject.supabase_url,
      supabaseProject.supabase_anon_key
    )

    setProvisioningStatus({
      status: 'ready',
      message: '✅ Database ready! Click to refresh preview',
      projectRef: supabaseProject.supabase_project_ref
    })

    setShowDatabaseReadyBanner(true)

  } catch (err) {
    console.error('[Supabase] Credential injection failed:', err)
    setShowManualSetupModal(true)
  }
}
```

---

### **Phase 5: UI Components** (2 hours)

#### Component 1: Database Ready Banner
**New File:** `components/ui/DatabaseReadyBanner.tsx`

```tsx
'use client'

import { CheckCircle, RefreshCw } from 'lucide-react'
import { Button } from './button'

interface DatabaseReadyBannerProps {
  onRefresh: () => void
  onDismiss: () => void
}

export function DatabaseReadyBanner({ onRefresh, onDismiss }: DatabaseReadyBannerProps) {
  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top">
      <div className="bg-green-500 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-4">
        <CheckCircle className="h-6 w-6 flex-shrink-0" />
        <div className="flex-1">
          <p className="font-semibold">Database Ready!</p>
          <p className="text-sm text-green-100">Supabase credentials injected. Refresh preview to connect.</p>
        </div>
        <Button
          onClick={onRefresh}
          size="sm"
          className="bg-white text-green-600 hover:bg-green-50"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Preview
        </Button>
        <button onClick={onDismiss} className="text-green-100 hover:text-white">
          ×
        </button>
      </div>
    </div>
  )
}
```

#### Component 2: Provisioning Status Badge
**New File:** `components/ui/ProvisioningStatusBadge.tsx`

```tsx
'use client'

import { Loader2, Database, CheckCircle, XCircle } from 'lucide-react'

interface ProvisioningStatusBadgeProps {
  status: 'provisioning' | 'deploying' | 'ready' | 'failed'
  message: string
}

export function ProvisioningStatusBadge({ status, message }: ProvisioningStatusBadgeProps) {
  const icons = {
    provisioning: <Loader2 className="h-4 w-4 animate-spin" />,
    deploying: <Loader2 className="h-4 w-4 animate-spin" />,
    ready: <CheckCircle className="h-4 w-4" />,
    failed: <XCircle className="h-4 w-4" />
  }

  const colors = {
    provisioning: 'bg-blue-500',
    deploying: 'bg-blue-500',
    ready: 'bg-green-500',
    failed: 'bg-red-500'
  }

  return (
    <div className={`${colors[status]} text-white px-3 py-1.5 rounded-full flex items-center gap-2 text-sm`}>
      {icons[status]}
      <span>{message}</span>
    </div>
  )
}
```

#### Component 3: Manual Setup Modal
**New File:** `components/modals/ManualSupabaseSetup.tsx`

```tsx
'use client'

import { ExternalLink, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ManualSupabaseSetupProps {
  isOpen: boolean
  onClose: () => void
  migrationSQL?: string
}

export function ManualSupabaseSetup({ isOpen, onClose, migrationSQL }: ManualSupabaseSetupProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-[#1D1D1D] rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6">
        <h2 className="text-2xl font-bold mb-4">Manual Supabase Setup</h2>

        <div className="space-y-4 text-sm">
          <p className="text-gray-600 dark:text-gray-400">
            Automatic provisioning failed. Follow these steps to set up Supabase manually:
          </p>

          <div className="space-y-3">
            <Step number={1}>
              <p>Go to <a href="https://supabase.com" target="_blank" rel="noopener" className="text-blue-500 underline">supabase.com</a> and create a new project</p>
            </Step>

            <Step number={2}>
              <p>In your Supabase dashboard, go to <strong>SQL Editor</strong></p>
            </Step>

            <Step number={3}>
              <p>Copy and run the migration SQL from <code className="bg-gray-100 dark:bg-[#2A2A2A] px-2 py-1 rounded">supabase/migrations/</code></p>
              {migrationSQL && (
                <div className="mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigator.clipboard.writeText(migrationSQL)}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy SQL
                  </Button>
                </div>
              )}
            </Step>

            <Step number={4}>
              <p>Go to <strong>Settings → API</strong> and copy your credentials</p>
            </Step>

            <Step number={5}>
              <p>In the WebContainer terminal, create <code className="bg-gray-100 dark:bg-[#2A2A2A] px-2 py-1 rounded">.env.local</code> with:</p>
              <pre className="bg-gray-100 dark:bg-[#2A2A2A] p-3 rounded mt-2 text-xs">
{`VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key`}
              </pre>
            </Step>

            <Step number={6}>
              <p>Restart the dev server in WebContainer terminal: <code className="bg-gray-100 dark:bg-[#2A2A2A] px-2 py-1 rounded">npm run dev</code></p>
            </Step>
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-[#2A2A2A]">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              💡 For detailed instructions, see the <code>README.md</code> file in your generated app.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  )
}

function Step({ number, children }: { number: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">
        {number}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  )
}
```

---

### **Phase 6: Error Handling** (1 hour)

#### Error Scenarios

1. **OAuth Token Expired**
   - Catch error from `createSupabaseProject()`
   - Show modal: "Your Supabase connection expired. Please reconnect in Settings."
   - Provide Settings link

2. **Project Creation Failed**
   - Catch API errors
   - Show `ManualSupabaseSetup` modal
   - Log error details for debugging

3. **Schema Deployment Failed**
   - Catch SQL syntax errors
   - Show error message with SQL line number
   - Fallback to manual setup modal

4. **Credential Injection Failed**
   - If `writeEnvFile()` throws
   - Show manual setup modal with copy/paste instructions

---

## State Management

**New state variables in project page:**

```typescript
const [showSupabasePrompt, setShowSupabasePrompt] = useState(false)
const [provisioningChoice, setProvisioningChoice] = useState<'auto' | 'manual' | null>(null)
const [provisioningStatus, setProvisioningStatus] = useState<{
  status: 'idle' | 'provisioning' | 'deploying' | 'ready' | 'failed'
  message: string
  projectRef?: string
} | null>(null)
const [showDatabaseReadyBanner, setShowDatabaseReadyBanner] = useState(false)
const [showManualSetupModal, setShowManualSetupModal] = useState(false)
```

---

## Files to Create

1. ✅ `components/modals/SupabaseProvisioningPrompt.tsx` - Initial confirmation modal
2. ✅ `components/modals/ManualSupabaseSetup.tsx` - Error fallback instructions
3. ✅ `components/ui/DatabaseReadyBanner.tsx` - Success banner with refresh button
4. ✅ `components/ui/ProvisioningStatusBadge.tsx` - Toolbar status indicator

---

## Files to Modify

1. ✅ `app/(dashboard)/project/[id]/page.tsx`
   - Add database keyword detection (~line 550)
   - Add OAuth connection check (~line 600)
   - Add provisioning trigger functions (~line 630)
   - Add credential injection handler (~line 700)
   - Add state management for modals

2. ✅ `lib/webcontainer-manager.ts`
   - Add `writeEnvFile(url: string, key: string)` method

3. ✅ `lib/supabase-integration.ts`
   - Add retry logic to `createSupabaseProject()`
   - Improve error messages
   - Export `getUserSupabaseConnection` if not already exported

---

## Implementation Timeline

### **Day 1: Detection & Modal** (4 hours)
- ✅ Add database keyword detection logic
- ✅ Create `SupabaseProvisioningPrompt.tsx`
- ✅ Add OAuth connection check
- ✅ Wire up modal state management

### **Day 2: Provisioning & Injection** (4 hours)
- ✅ Implement background provisioning function
- ✅ Add schema deployment logic
- ✅ Create `writeEnvFile()` in WebContainerManager
- ✅ Create `DatabaseReadyBanner.tsx`

### **Day 3: Error Handling & Polish** (2 hours)
- ✅ Build `ManualSupabaseSetup.tsx` modal
- ✅ Add error handling for all failure cases
- ✅ Create `ProvisioningStatusBadge.tsx`
- ✅ Test end-to-end flow

**Total Estimate:** 10 hours

---

## Testing Checklist

### **Keyword Detection**
- [ ] "Create a todo app" triggers database prompt
- [ ] "Build user authentication" triggers database prompt
- [ ] "Make a landing page" does NOT trigger prompt
- [ ] Prompt shows correct state (OAuth connected vs not)

### **OAuth Flow**
- [ ] "Auto-Provision" button calls `createSupabaseProject()`
- [ ] "Connect Supabase" redirects to Settings
- [ ] "Set Up Manually" continues without OAuth
- [ ] Background provisioning doesn't block preview

### **Provisioning**
- [ ] Supabase project created via Management API
- [ ] Project stored in `supabase_projects` table
- [ ] Schema deployed successfully
- [ ] Status badge updates during provisioning

### **Credential Injection**
- [ ] `.env.local` written to WebContainer
- [ ] Banner appears with refresh button
- [ ] Clicking refresh reloads preview
- [ ] App connects to database after refresh

### **Error Handling**
- [ ] Token expiry shows reconnect prompt
- [ ] API failures show manual setup modal
- [ ] Schema errors display SQL line numbers
- [ ] Manual setup modal has all 6 steps

### **Edge Cases**
- [ ] Multiple generations don't reuse projects (creates new each time)
- [ ] Provisioning fails gracefully if user disconnects OAuth mid-flow
- [ ] Works if Supabase free tier limit (2 projects) reached

---

## Known Limitations

1. **Manual Refresh Required**: User must click refresh button after credentials injected (by design, per user preference)

2. **Fresh Projects Each Time**: Each generation creates a new Supabase project, which may exhaust free tier limit quickly (2 projects max on free tier)

3. **No Token Auto-Refresh**: If OAuth token expires during provisioning, flow will fail and show manual setup

4. **Provisioning Delay**: 45-60 seconds for full provisioning, user sees preview before database is ready

5. **No Project Cleanup**: Old Supabase projects from previous generations are not automatically deleted (user must clean up manually in Supabase dashboard)

---

## Future Enhancements (Not in Scope)

- Auto-refresh dev server instead of manual button
- Reuse Supabase projects across generations
- Token auto-refresh during provisioning
- Background project cleanup/archival
- Provisioning queue for multiple simultaneous generations
- Regional selection for Supabase project
- Cost tracking for multiple projects

---

## Environment Variables Required

**Missing from `.env.local` (needed to activate OAuth):**

```bash
# Supabase OAuth App Credentials
# Register VIBD as OAuth app at: https://supabase.com/dashboard/org/YOUR_ORG/oauth-apps
NEXT_PUBLIC_SUPABASE_OAUTH_CLIENT_ID=your-oauth-client-id
NEXT_PUBLIC_SUPABASE_OAUTH_REDIRECT_URI=https://vibd.ai/auth/supabase/callback
SUPABASE_OAUTH_CLIENT_SECRET=your-oauth-client-secret

# Supabase Management API (has default, optional override)
SUPABASE_MANAGEMENT_API_URL=https://api.supabase.com/v1
```

**Note:** OAuth infrastructure is fully coded but requires these credentials to activate.

---

## Success Criteria

Integration is considered successful when:

1. ✅ User generates app with "todo" in prompt
2. ✅ Modal appears asking to connect Supabase
3. ✅ OAuth-connected users can auto-provision
4. ✅ Supabase project created in 45-60 seconds
5. ✅ Schema deployed successfully
6. ✅ `.env.local` appears in WebContainer
7. ✅ User clicks "Refresh Preview" button
8. ✅ App connects to real Supabase database
9. ✅ CRUD operations work in preview
10. ✅ Errors show manual setup instructions

---

## Appendix: Code Snippets

### Database Keyword Detection
```typescript
const DATABASE_KEYWORDS = [
  'database', 'supabase', 'todo', 'crud', 'auth',
  'users', 'table', 'postgres', 'migration', 'rls',
  'login', 'signup', 'register', 'profile', 'data'
]

function needsDatabase(prompt: string): boolean {
  const lower = prompt.toLowerCase()
  return DATABASE_KEYWORDS.some(keyword => lower.includes(keyword))
}
```

### Wait for Generation Files
```typescript
async function waitForGenerationFiles(): Promise<Record<string, string>> {
  return new Promise((resolve) => {
    const checkInterval = setInterval(() => {
      if (v3.allFiles && Object.keys(v3.allFiles).length > 0) {
        clearInterval(checkInterval)
        resolve(v3.allFiles)
      }
    }, 500)
  })
}
```

### Refresh Preview Handler
```typescript
function handleRefreshPreview() {
  setShowDatabaseReadyBanner(false)
  window.location.reload() // Simple full page reload
}
```

---

## Document History

- **v1.0** (Nov 11, 2025): Initial plan created based on user preferences
- Plan approved and ready for implementation

---

**Next Step:** Begin implementation with Day 1 tasks (keyword detection + modal creation)
