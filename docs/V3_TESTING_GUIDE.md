# V3 Testing Guide

## Step-by-Step Testing Plan

### 1. Deploy V3 Edge Function

First, deploy the V3 orchestrate function to Supabase:

```bash
# Navigate to project root
cd /Users/dsourav/Desktop/Briidge.one/VIBD/vibdai

# Deploy V3 function
npx supabase functions deploy orchestrate-v3

# Verify deployment
npx supabase functions list | grep orchestrate-v3
```

Expected output:
```
orchestrate-v3  | orchestrate-v3  | ACTIVE | 1 | 2025-11-08 ...
```

### 2. Test V3 Function Directly (Without Frontend)

Test the Edge Function directly to verify it works:

```bash
# Get your Supabase URL and anon key
SUPABASE_URL=$(grep "NEXT_PUBLIC_SUPABASE_URL" .env.local | cut -d '=' -f2)
SUPABASE_ANON_KEY=$(grep "NEXT_PUBLIC_SUPABASE_ANON_KEY" .env.local | cut -d '=' -f2)

# Test with curl (simple prompt)
curl -N -X POST \
  "$SUPABASE_URL/functions/v1/orchestrate-v3" \
  -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Create a simple todo app with task creation and completion"
  }'
```

**What to expect:**
- Stream should start within 2-5 seconds
- You'll see SSE events: `data: {"type":"connected",...}`
- Then text chunks: `data: {"type":"text","data":"..."}`
- Files should appear in the artifact format `<vibdArtifact>...<vibdAction>...`
- Stream completes with: `data: {"type":"complete",...}`

**Success indicators:**
- ✅ No timeout errors (should complete in 30-90s)
- ✅ See `<vibdArtifact>` with multiple `<vibdAction>` tags
- ✅ Files include: migrations, types, components, pages
- ✅ Complete message with token count

### 3. Test V3 from Frontend (Minimal Integration)

Create a minimal test page to try V3:

```bash
# Create test page
cat > app/test-v3/page.tsx << 'EOF'
'use client'

import { useState } from 'react'
import { useV3Generation } from '@/lib/hooks/useV3Generation'
import { V3Progress } from '@/components/generation/V3Progress'

export default function TestV3Page() {
  const [prompt, setPrompt] = useState('Create a simple todo app')
  const v3 = useV3Generation()

  const handleTest = async () => {
    await v3.startGeneration(prompt)
  }

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">V3 Generation Test</h1>

      <div className="space-y-4 mb-8">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full h-32 p-4 border rounded"
          placeholder="Enter your prompt..."
        />
        <button
          onClick={handleTest}
          disabled={v3.isGenerating}
          className="px-6 py-3 bg-blue-500 text-white rounded disabled:opacity-50"
        >
          {v3.isGenerating ? 'Generating...' : 'Test V3 Generation'}
        </button>
      </div>

      {v3.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded mb-4">
          Error: {v3.error}
        </div>
      )}

      <V3Progress generation={v3} />

      {v3.files && Object.keys(v3.files).length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-bold mb-4">Generated Files:</h2>
          <div className="space-y-2">
            {Object.entries(v3.files).map(([path, content]) => (
              <details key={path} className="border rounded p-2">
                <summary className="cursor-pointer font-mono text-sm">
                  {path} ({content.split('\n').length} lines)
                </summary>
                <pre className="mt-2 bg-gray-50 p-4 rounded overflow-x-auto text-xs">
                  {content}
                </pre>
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
EOF

# Start dev server
npm run dev
```

**Navigate to:** http://localhost:3000/test-v3

**Test scenarios:**

1. **Simple Todo App**
   - Prompt: "Create a simple todo app"
   - Should generate: ~8-12 files in 30-60s
   - Check: Schema, types, client, components, page

2. **Fitness Tracker**
   - Prompt: "Build a fitness tracking app with workout logging"
   - Should generate: ~12-15 files in 45-75s
   - Check: Multiple tables, complex components

3. **Dashboard**
   - Prompt: "Create a dashboard with charts and metrics"
   - Should generate: ~10-14 files in 40-70s
   - Check: Chart components, data visualization

**What to watch for:**
- ✅ Progress bar updates in real-time
- ✅ Current file name shows as it generates
- ✅ Completed files list grows
- ✅ No timeout errors
- ✅ Clean completion with metadata
- ✅ All files are complete (no placeholders)

### 4. Verify Generated Code Quality

Check the generated files for quality:

**Schema Quality:**
```sql
-- Should have:
✅ CREATE EXTENSION IF NOT EXISTS "uuid-ossp"
✅ Proper column types (UUID, TEXT, TIMESTAMPTZ)
✅ Foreign key relationships
✅ Indexes on queried columns
✅ RLS policies on ALL tables
✅ Triggers for updated_at
```

**TypeScript Quality:**
```typescript
// Should have:
✅ Proper Database interface export
✅ Complete Row/Insert/Update types
✅ No 'any' types
✅ Proper imports/exports
```

**Component Quality:**
```tsx
// Should have:
✅ 'use client' directive when needed
✅ Proper TypeScript types for props
✅ useState/useEffect where appropriate
✅ Error handling
✅ Loading states
✅ Tailwind CSS classes
```

### 5. Test Error Handling

Try edge cases:

```typescript
// Test 1: Invalid prompt
await v3.startGeneration('')
// Expected: Error message

// Test 2: Very complex app
await v3.startGeneration('Create a full e-commerce platform with inventory, orders, payments, analytics, and admin dashboard')
// Expected: Should still work, might take 80-90s

// Test 3: Cancel mid-generation
await v3.startGeneration('Create a todo app')
setTimeout(() => v3.cancelGeneration(), 5000) // Cancel after 5s
// Expected: Clean cancellation, partial files
```

### 6. Performance Benchmarks

Record metrics for comparison:

| Metric | Target | Actual |
|--------|--------|--------|
| Time to First File | <5s | ___ |
| Total Generation Time | <90s | ___ |
| Token Count | 30K-80K | ___ |
| Success Rate | >95% | ___ |
| Files Generated | 10-15 | ___ |

### 7. Integration Test with Real Project

Once standalone test passes, integrate into main flow:

1. Go to dashboard: http://localhost:3000/dashboard
2. Create new project
3. Use simple prompt: "Create a todo app"
4. Verify:
   - ✅ Real-time progress shows
   - ✅ Files save to database
   - ✅ WebContainer preview loads
   - ✅ Can interact with generated app

### 8. Common Issues & Fixes

**Issue 1: "ANTHROPIC_API_KEY is not set"**
```bash
# Solution: Set the key in Supabase
npx supabase secrets set ANTHROPIC_API_KEY="your-key-here"
```

**Issue 2: CORS errors**
```bash
# Solution: Check Edge Function has CORS headers
# Already included in orchestrate-v3/index.ts
```

**Issue 3: Stream disconnects**
```bash
# Solution: Check client-side EventSource handling
# Should auto-retry on disconnect
```

**Issue 4: Timeout after 150s**
```bash
# Solution: Optimize system prompt or increase max_tokens
# Current: 64000 tokens should be enough
```

**Issue 5: Incomplete artifacts**
```bash
# Solution: Check that closing tags are present
# Parser handles partial artifacts during streaming
```

### 9. Success Criteria

V3 is ready for production when:

- [ ] Deploys successfully to Supabase
- [ ] Standalone test completes without errors
- [ ] Generates 10+ files in <90s
- [ ] No timeout errors in 10 consecutive tests
- [ ] Generated code quality is high
- [ ] Error handling works gracefully
- [ ] Frontend integration works smoothly
- [ ] WebContainer preview loads generated app
- [ ] All files are complete (no placeholders)
- [ ] Performance meets or beats V2

### 10. Next Steps After Successful Testing

Once all tests pass:

1. **Integrate V3 into main project page**
   - Update `app/(dashboard)/project/[id]/page.tsx`
   - Replace V2 logic with V3
   - Keep V2 as fallback temporarily

2. **Deploy to production**
   - `npx supabase functions deploy orchestrate-v3`
   - `vercel --prod`

3. **Monitor for 24-48 hours**
   - Watch error rates
   - Monitor costs
   - Gather user feedback

4. **Full migration**
   - Remove V1/V2 code
   - Update documentation
   - Celebrate! 🎉

## Quick Test Command

```bash
# One-liner to test V3
curl -N -X POST \
  "$(grep NEXT_PUBLIC_SUPABASE_URL .env.local | cut -d'=' -f2)/functions/v1/orchestrate-v3" \
  -H "Authorization: Bearer $(grep NEXT_PUBLIC_SUPABASE_ANON_KEY .env.local | cut -d'=' -f2)" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Create a simple todo app"}' 2>&1 | grep -E "(connected|complete|error)"
```

## Troubleshooting Checklist

- [ ] Supabase CLI is up to date (`npx supabase --version`)
- [ ] ANTHROPIC_API_KEY is set in Supabase secrets
- [ ] Edge Function is deployed and active
- [ ] .env.local has correct Supabase URL and keys
- [ ] Frontend dev server is running
- [ ] No firewall blocking SSE connections
- [ ] Browser supports Server-Sent Events

## Ready to Test!

Start with Step 1 above and work through each step. Report any issues you encounter! 🚀
