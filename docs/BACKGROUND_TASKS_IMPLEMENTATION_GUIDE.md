# Background Tasks Implementation Guide

## Problem Identified

**Root Cause:** Supabase Edge Functions have a **hard 150-second (2.5 minute) timeout limit**, but the orchestration process takes **269 seconds (4 minutes 29 seconds)** to complete.

This is **76% over the platform limit**, causing:
- Generation stopping at ~40% progress
- "The upstream server is timing out" errors
- Frontend Agent JSON parsing errors (killed mid-execution)
- Inconsistent user experience

## Solution: Background Tasks Architecture

Supabase supports background tasks that can run up to **30 minutes** instead of 150 seconds.

---

## Implementation Steps

### 1. Database Migration ✅ COMPLETE

**File:** `supabase/migrations/004_create_build_jobs.sql`

**Status:** Created, needs to be applied to database

**What it does:**
- Creates `build_jobs` table to track background generation jobs
- Stores job status, progress, intermediate outputs, and final results
- Implements RLS policies for security
- Adds indexes for performance

**To apply:**
```bash
# When Supabase is running locally
npx supabase db reset

# Or manually via SQL
# Connect to local Supabase and run the migration file
```

---

### 2. Refactor `orchestrate-app` Edge Function

**Current behavior:** Runs entire orchestration synchronously, times out after 150s

**New behavior:**
1. Create job record immediately (< 1 second)
2. Return job ID to client
3. Trigger background worker to process the job
4. Worker runs for up to 30 minutes

**Implementation:**

#### Main Handler (`supabase/functions/orchestrate-app/index.ts`)

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import type { ParsedIntent } from '../_shared/types.ts'
import { successResponse, errorResponse, corsPreflightResponse } from '../_shared/responses.ts'

interface RequestBody {
  parsedIntent: ParsedIntent
  intentType: string
  userId?: string
  projectId?: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return corsPreflightResponse()
  }

  try {
    if (req.method !== 'POST') {
      return errorResponse('Method not allowed', 405)
    }

    const body: RequestBody = await req.json()
    if (!body.parsedIntent) {
      return errorResponse('parsedIntent is required', 400)
    }

    // Initialize Supabase client with service role key (for write access to build_jobs)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Create build job record
    const { data: job, error: jobError } = await supabase
      .from('build_jobs')
      .insert({
        user_id: body.userId || null,
        project_id: body.projectId || null,
        status: 'queued',
        progress_percentage: 0,
        current_step: 'queued',
        parsed_intent: body.parsedIntent,
        intermediate_outputs: {},
      })
      .select()
      .single()

    if (jobError || !job) {
      throw new Error(`Failed to create job: ${jobError?.message}`)
    }

    console.log(`[orchestrate-app] Job created: ${job.id}`)

    // Invoke background worker (non-blocking)
    // Note: Supabase Edge Functions support background mode via edge-runtime
    fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/orchestrate-worker`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({ jobId: job.id })
    }).catch(err => {
      console.error(`[orchestrate-app] Failed to invoke worker:`, err)
      // Update job status to failed
      supabase.from('build_jobs').update({
        status: 'failed',
        error_message: 'Failed to start background worker'
      }).eq('id', job.id)
    })

    // Return job ID immediately
    return successResponse({
      success: true,
      jobId: job.id,
      message: 'Generation started in background'
    })

  } catch (error) {
    console.error('[orchestrate-app] Error:', error)
    return errorResponse(
      error instanceof Error ? error.message : 'Unknown error',
      500
    )
  }
})
```

---

### 3. Create Background Worker

**New File:** `supabase/functions/orchestrate-worker/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Orchestrator } from '../_shared/orchestrator.ts'
import { ArchitectureAgent } from '../_shared/architecture-agent.ts'
import { FrontendAgent } from '../_shared/frontend-agent.ts'
import { FixingAgent } from '../_shared/fixing-agent.ts'
import { TestingAgent } from '../_shared/testing-agent.ts'
import { generateAllBoilerplate } from '../_shared/boilerplate.ts'

interface RequestBody {
  jobId: string
}

serve(async (req) => {
  try {
    const { jobId }: RequestBody = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Fetch job
    const { data: job, error: fetchError } = await supabase
      .from('build_jobs')
      .select('*')
      .eq('id', jobId)
      .single()

    if (fetchError || !job) {
      throw new Error(`Job not found: ${jobId}`)
    }

    // Update job to processing
    await supabase.from('build_jobs').update({
      status: 'processing',
      started_at: new Date().toISOString(),
      current_step: 'initialization',
      progress_percentage: 5
    }).eq('id', jobId)

    const parsedIntent = job.parsed_intent

    // Create Orchestrator
    const orchestrator = new Orchestrator()
    orchestrator.registerAgent('architecture', new ArchitectureAgent())
    orchestrator.registerAgent('frontend', new FrontendAgent())
    orchestrator.registerAgent('fixing', new FixingAgent())
    orchestrator.registerAgent('testing', new TestingAgent())

    if (!orchestrator.isReady()) {
      throw new Error('Not all agents registered')
    }

    // Run Orchestration with progress updates
    const result = await orchestrator.orchestrate(
      parsedIntent,
      async (message, phase, percentage) => {
        console.log(`[Job ${jobId}] Progress: ${message} (${phase}, ${percentage}%)`)

        // Update progress in database
        await supabase.from('build_jobs').update({
          current_step: phase,
          progress_percentage: percentage
        }).eq('id', jobId)
      }
    )

    if (!result.success) {
      throw new Error(`Orchestration failed: ${result.error}`)
    }

    console.log(`[Job ${jobId}] Orchestration complete, adding boilerplate...`)

    // Add boilerplate
    await supabase.from('build_jobs').update({
      current_step: 'boilerplate',
      progress_percentage: 95
    }).eq('id', jobId)

    const boilerplateFiles = generateAllBoilerplate(parsedIntent.appName)
    const allFiles = {
      ...result.files,
      ...boilerplateFiles
    }

    // Save final result
    await supabase.from('build_jobs').update({
      status: 'completed',
      progress_percentage: 100,
      current_step: 'completed',
      completed_at: new Date().toISOString(),
      final_result: {
        success: true,
        appName: parsedIntent.appName,
        appType: parsedIntent.appType,
        files: allFiles,
        architecture: result.architecture,
        testingResults: result.testingResults,
        metadata: {
          ...result.metadata,
          totalFiles: Object.keys(allFiles).length,
          boilerplateFiles: Object.keys(boilerplateFiles).length,
          generatedFiles: Object.keys(result.files!).length,
        }
      }
    }).eq('id', jobId)

    console.log(`[Job ${jobId}] ✅ Generation complete!`)

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('[orchestrate-worker] Error:', error)

    // Update job to failed
    const { jobId } = await req.json()
    if (jobId) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      )

      await supabase.from('build_jobs').update({
        status: 'failed',
        error_message: error instanceof Error ? error.message : 'Unknown error',
        completed_at: new Date().toISOString()
      }).eq('id', jobId)
    }

    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

---

### 4. Create Status Checking Endpoint

**New File:** `supabase/functions/check-build-status/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { successResponse, errorResponse, corsPreflightResponse } from '../_shared/responses.ts'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return corsPreflightResponse()
  }

  try {
    if (req.method !== 'GET') {
      return errorResponse('Method not allowed', 405)
    }

    const url = new URL(req.url)
    const jobId = url.searchParams.get('jobId')

    if (!jobId) {
      return errorResponse('jobId parameter is required', 400)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization') ?? '' }
        }
      }
    )

    // Fetch job (RLS will enforce user can only see their own jobs)
    const { data: job, error: fetchError } = await supabase
      .from('build_jobs')
      .select('*')
      .eq('id', jobId)
      .single()

    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        return errorResponse('Job not found or access denied', 404)
      }
      throw fetchError
    }

    // Return job status
    return successResponse({
      jobId: job.id,
      status: job.status,
      progress_percentage: job.progress_percentage,
      current_step: job.current_step,
      intermediate_outputs: job.intermediate_outputs,
      final_result: job.status === 'completed' ? job.final_result : null,
      error_message: job.status === 'failed' ? job.error_message : null,
      created_at: job.created_at,
      started_at: job.started_at,
      completed_at: job.completed_at
    })

  } catch (error) {
    console.error('[check-build-status] Error:', error)
    return errorResponse(
      error instanceof Error ? error.message : 'Unknown error',
      500
    )
  }
})
```

---

### 5. Update Frontend to Poll for Status

**File:** `app/(dashboard)/test-generate/page.tsx` (or wherever generation is triggered)

**Current flow:**
```typescript
// ❌ OLD: Synchronous call that times out
const response = await fetch('/functions/v1/orchestrate-app', {
  method: 'POST',
  body: JSON.stringify({ parsedIntent, intentType: 'create' })
})
const result = await response.json()
// Timeout after 150 seconds!
```

**New flow:**
```typescript
// ✅ NEW: Async job with polling

// Step 1: Start generation
const startResponse = await fetch('/functions/v1/orchestrate-app', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ parsedIntent, intentType: 'create', userId, projectId })
})
const { jobId } = await startResponse.json()

// Step 2: Poll for status every 2 seconds
const pollInterval = setInterval(async () => {
  const statusResponse = await fetch(
    `/functions/v1/check-build-status?jobId=${jobId}`,
    {
      headers: { 'Authorization': `Bearer ${supabaseToken}` }
    }
  )
  const status = await statusResponse.json()

  // Update UI with progress
  setProgress(status.progress_percentage)
  setCurrentStep(status.current_step)

  // Check if complete
  if (status.status === 'completed') {
    clearInterval(pollInterval)
    // Use final_result
    handleGenerationComplete(status.final_result)
  } else if (status.status === 'failed') {
    clearInterval(pollInterval)
    handleGenerationError(status.error_message)
  }
}, 2000) // Poll every 2 seconds
```

**Better: Using React Hook**

```typescript
// Custom hook for background job polling
function useBackgroundJob(jobId: string | null) {
  const [status, setStatus] = useState<'queued' | 'processing' | 'completed' | 'failed'>('queued')
  const [progress, setProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState<string>('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!jobId) return

    const pollStatus = async () => {
      try {
        const response = await fetch(
          `/functions/v1/check-build-status?jobId=${jobId}`,
          {
            headers: { 'Authorization': `Bearer ${supabaseToken}` }
          }
        )
        const data = await response.json()

        setStatus(data.status)
        setProgress(data.progress_percentage)
        setCurrentStep(data.current_step)

        if (data.status === 'completed') {
          setResult(data.final_result)
        } else if (data.status === 'failed') {
          setError(data.error_message)
        }
      } catch (err) {
        console.error('Failed to fetch job status:', err)
      }
    }

    // Poll immediately, then every 2 seconds
    pollStatus()
    const interval = setInterval(pollStatus, 2000)

    // Stop polling when complete or failed
    if (status === 'completed' || status === 'failed') {
      clearInterval(interval)
    }

    return () => clearInterval(interval)
  }, [jobId, status])

  return { status, progress, currentStep, result, error }
}

// Usage in component
function GeneratePage() {
  const [jobId, setJobId] = useState<string | null>(null)
  const { status, progress, currentStep, result, error } = useBackgroundJob(jobId)

  const handleGenerate = async () => {
    const response = await fetch('/functions/v1/orchestrate-app', {
      method: 'POST',
      body: JSON.stringify({ parsedIntent, intentType: 'create' })
    })
    const { jobId: newJobId } = await response.json()
    setJobId(newJobId)
  }

  return (
    <div>
      <button onClick={handleGenerate}>Generate App</button>

      {jobId && status !== 'completed' && status !== 'failed' && (
        <div>
          <ProgressBar value={progress} />
          <p>Current step: {currentStep}</p>
          <p>Status: {status}</p>
        </div>
      )}

      {status === 'completed' && result && (
        <div>Generation complete! Files: {Object.keys(result.files).length}</div>
      )}

      {status === 'failed' && (
        <div>Generation failed: {error}</div>
      )}
    </div>
  )
}
```

---

## Testing Plan

### Step 1: Apply Database Migration

```bash
# Ensure Supabase is running locally
npx supabase start

# Apply migration
npx supabase db reset
# Or manually connect and run the SQL file
```

### Step 2: Deploy New Functions

```bash
# Deploy all functions
npx supabase functions deploy orchestrate-app
npx supabase functions deploy orchestrate-worker
npx supabase functions deploy check-build-status
```

### Step 3: Test with Goal-Setting App Prompt

```bash
# Step 1: Start generation
curl -X POST http://localhost:54321/functions/v1/orchestrate-app \
  -H "Content-Type: application/json" \
  -d '{"parsedIntent": {...}, "intentType": "create"}' \
  > results/goal-app-bg/01-start-job.json

# Extract job ID from response
JOB_ID=$(jq -r '.jobId' results/goal-app-bg/01-start-job.json)

# Step 2: Poll for status (run every few seconds)
while true; do
  curl "http://localhost:54321/functions/v1/check-build-status?jobId=$JOB_ID" \
    > results/goal-app-bg/02-status-$(date +%s).json

  STATUS=$(jq -r '.status' results/goal-app-bg/02-status-$(date +%s).json)

  if [ "$STATUS" = "completed" ] || [ "$STATUS" = "failed" ]; then
    break
  fi

  sleep 2
done

# Step 3: View final result
jq '.' results/goal-app-bg/02-status-*.json | tail -1
```

### Step 4: Verify Success Criteria

- [ ] Job created and returned ID in < 5 seconds
- [ ] Worker started processing automatically
- [ ] Progress updates visible in database and via API
- [ ] Orchestration completed successfully (all 269 seconds)
- [ ] Final result saved to database
- [ ] No timeout errors

---

## Benefits of This Approach

1. **Solves the timeout issue**: 30 minutes vs 150 seconds = 12x longer
2. **Better UX**: Real-time progress updates instead of hanging
3. **Debugging**: All intermediate outputs saved for analysis
4. **Retry capability**: Can retry failed jobs without starting from scratch
5. **Stays in Supabase**: No external queue system needed
6. **Production-ready**: Supabase's background tasks are battle-tested

---

## Files to Create/Modify

### New Files:
1. ✅ `supabase/migrations/004_create_build_jobs.sql` - CREATED
2. ⏳ `supabase/functions/orchestrate-worker/index.ts` - TO CREATE
3. ⏳ `supabase/functions/check-build-status/index.ts` - TO CREATE

### Modified Files:
1. ⏳ `supabase/functions/orchestrate-app/index.ts` - Refactor to return job ID
2. ⏳ `app/(dashboard)/test-generate/page.tsx` - Add polling logic
3. ⏳ `lib/hooks/useBackgroundJob.ts` - New custom hook (optional but recommended)

---

## Next Steps

1. Apply the database migration
2. Create the two new Edge Functions (`orchestrate-worker`, `check-build-status`)
3. Refactor `orchestrate-app` to create job and invoke worker
4. Update frontend to use polling instead of sync calls
5. Test with goal-setting app prompt
6. Generate detailed analysis report

**Estimated Implementation Time:** 2-3 hours

---

## Alternative: Supabase Realtime Instead of Polling

Instead of polling every 2 seconds, you could use Supabase Realtime to subscribe to changes:

```typescript
// Frontend subscribes to job updates
const supabase = createClient(...)

const subscription = supabase
  .channel(`job-${jobId}`)
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'build_jobs',
    filter: `id=eq.${jobId}`
  }, (payload) => {
    setStatus(payload.new.status)
    setProgress(payload.new.progress_percentage)
    setCurrentStep(payload.new.current_step)

    if (payload.new.status === 'completed') {
      setResult(payload.new.final_result)
    }
  })
  .subscribe()

// Cleanup
return () => subscription.unsubscribe()
```

This is more efficient than polling but adds complexity. Recommend starting with polling and upgrading later if needed.
