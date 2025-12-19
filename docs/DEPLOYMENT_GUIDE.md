# V2 Deployment & Testing Guide

**Status:** Ready to Deploy ✅
**Date:** November 4, 2025
**Version:** 2.0.0

---

## 🎉 What's Complete

### ✅ Week 1: Backend (100%)
- All 7 Edge Functions built
- Shared utilities (SDK 0.68, caching, types)
- File-by-file generation logic
- SSE streaming support

### ✅ Week 2: Integration (100%)
- Database migration created
- Frontend hook (`useFileByFileGeneration`)
- UI component (`FileByFileProgress`)
- Feature flag system
- Project page integration complete

---

## 📦 Deployment Steps

### Step 1: Apply Database Migration

```bash
cd /Users/dsourav/Desktop/Briidge.one/VIBD/vibdai

# Connect to Supabase project
npx supabase link

# Apply the migration
npx supabase db push

# Verify tables were created
npx supabase db diff
```

**Expected Output:**
```
Linked to project: your-project-name
Applying migration: 20251104000000_add_v2_tables.sql
✅ Migration applied successfully
```

**Tables Created:**
- `generation_plans` - Architecture plans
- `file_generations` - Individual file tracking
- Updated `build_jobs` with v2 columns

---

### Step 2: Deploy Edge Functions

```bash
# Deploy all v2 Edge Functions

# Parse Intent V2
npx supabase functions deploy parse-intent-v2

# Plan Architecture
npx supabase functions deploy plan-architecture

# Generate Schema
npx supabase functions deploy generate-schema

# Generate File (CORE)
npx supabase functions deploy generate-file

# Review and Fix
npx supabase functions deploy review-and-fix

# Orchestrate Stream V2 (Main orchestrator)
npx supabase functions deploy orchestrate-stream-v2
```

**Expected Output for Each:**
```
Deploying function parse-intent-v2...
✅ Function deployed successfully
URL: https://your-project.supabase.co/functions/v2/parse-intent-v2
```

---

### Step 3: Set Environment Variables

**In Supabase Dashboard:**
1. Go to Project Settings → Edge Functions
2. Add these secrets (if not already set):

```bash
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
```

**In Vercel Dashboard** (or .env.local):
1. Go to Project Settings → Environment Variables
2. Add these:

```bash
# Feature Flag (start at 0% for testing)
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=0

# Force enable for testing (optional)
NEXT_PUBLIC_V2_FORCE_ENABLE=false

# Force disable (optional - overrides everything)
NEXT_PUBLIC_V2_FORCE_DISABLE=false
```

---

### Step 4: Deploy Frontend

```bash
# Commit changes
git add .
git commit -m "feat: add v2 file-by-file generation system with feature flag"
git push origin main

# Vercel will auto-deploy
# Or manually:
vercel --prod
```

**Expected:**
- Build succeeds
- No TypeScript errors
- Feature flag at 0% (nobody gets v2 yet)

---

## 🧪 Testing

### Phase 1: Local Testing with Force Enable

**1. Set Force Enable Locally:**
```bash
# Create .env.local (if not exists)
echo "NEXT_PUBLIC_V2_FORCE_ENABLE=true" >> .env.local
echo "NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=0" >> .env.local

# Start dev server
npm run dev
```

**2. Open Browser:**
```
http://localhost:3000
```

**3. Check Console:**
```
[Feature Flag] Using V2: true for user: abc12345
```

**4. Test Simple App:**
```
Prompt: "Create a todo list app"

Expected:
- ✅ V2 file-by-file progress shows
- ✅ Files generated one-by-one
- ✅ Progress updates in real-time
- ✅ Completes in 1-2 minutes
- ✅ All files displayed in preview
```

**5. Test Medium App:**
```
Prompt: "Create a fun memory matching game with multiple difficulty levels"

Expected:
- ✅ Generates 10-20 files
- ✅ Each file shows in progress list
- ✅ Cache badges appear on repeated patterns
- ✅ Completes in 2-4 minutes
```

**6. Test Complex App (CRITICAL):**
```
Prompt: "Build a fitness tracking app with workout logging and progress charts"

Expected:
- ✅ NO "betas: Extra inputs are not permitted" error
- ✅ Generates 20-35 files
- ✅ Uses Claude 3.7 with beta API (check logs)
- ✅ Completes in 4-7 minutes
- ✅ All files work correctly
```

**This is the app that FAILED in v1. MUST work in v2.**

---

### Phase 2: Production Testing with Force Enable

**1. Update Vercel Environment:**
```bash
# In Vercel Dashboard
NEXT_PUBLIC_V2_FORCE_ENABLE=true
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=0

# Redeploy
vercel --prod
```

**2. Test on Production:**
- Go to https://your-app.vercel.app
- Login with your account
- Test all 3 app types (simple, medium, complex)

**3. Monitor Logs:**
```bash
# Supabase logs
npx supabase functions logs orchestrate-stream-v2

# Look for:
- [V2] Starting file-by-file generation
- [V2] Phase 1-7 progress
- ✅ Complete messages
- NO errors
```

---

### Phase 3: Gradual Rollout

**Week 1 (Current):**
```bash
# Testing only (force enable for specific users)
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=0
NEXT_PUBLIC_V2_FORCE_ENABLE=false  # Disable force
```

**Week 2 (Nov 11):**
```bash
# Enable for 10% of users
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=10
```

**Monitoring:**
- Check Supabase logs every day
- Monitor error rates
- Check `v2_generation_stats` view:
  ```sql
  SELECT * FROM v2_generation_stats
  WHERE created_at > NOW() - INTERVAL '24 hours'
  ORDER BY created_at DESC;
  ```

**Week 3 (Nov 18):**
```bash
# Enable for 50% of users
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=50
```

**Week 4 (Nov 25):**
```bash
# Enable for 100% of users
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=100
```

**After 2 weeks at 100%:**
- If stable, delete v1 code
- Keep v1 files as backup for 1 more week

---

## 🔍 Verification Checklist

### Database
- [ ] Run migration successfully
- [ ] Tables `generation_plans` and `file_generations` exist
- [ ] View `v2_generation_stats` works
- [ ] Functions `get_v2_generation_progress()` works

### Edge Functions
- [ ] All 6 v2 functions deployed
- [ ] Each function returns 200 status
- [ ] No deployment errors in logs

### Frontend
- [ ] Build succeeds without errors
- [ ] Feature flag logs show in console
- [ ] V2 progress component renders
- [ ] SSE connection establishes

### End-to-End
- [ ] Simple app works (todo)
- [ ] Medium app works (memory game)
- [ ] **Complex app works (fitness tracker)** ← CRITICAL
- [ ] Very complex app works (optional)

---

## 🐛 Troubleshooting

### Issue: "Failed to create build job"
**Solution:**
```bash
# Check Supabase URL and keys
echo $NEXT_PUBLIC_SUPABASE_URL
echo $NEXT_PUBLIC_SUPABASE_ANON_KEY

# Verify keys are set in Vercel
```

### Issue: "SSE connection failed"
**Solution:**
```bash
# Check orchestrate-stream-v2 is deployed
npx supabase functions list | grep orchestrate-stream-v2

# Check function logs
npx supabase functions logs orchestrate-stream-v2
```

### Issue: "Feature flag not working"
**Solution:**
```javascript
// Check console logs
[Feature Flag] Using V2: false for user: abc12345

// If always false, check .env.local:
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=0  // Should be 0 for testing
NEXT_PUBLIC_V2_FORCE_ENABLE=true     // Should be true for testing
```

### Issue: "betas: Extra inputs are not permitted" (V2 shouldn't have this!)
**Solution:**
This means v2 is not being used. Check:
```bash
# In browser console, should see:
[Generation] Using V2 (file-by-file) system

# If seeing V1, check feature flag is enabled
```

### Issue: Complex app times out
**Solution:**
```bash
# Check orchestrate-stream-v2 logs
npx supabase functions logs orchestrate-stream-v2

# Look for phase progress
# Should see phases 1-7 completing

# If stuck at specific phase, check that Edge Function
npx supabase functions logs generate-file
```

---

## 📊 Success Metrics

### Must Have (Before 100% Rollout)
- [ ] Complex apps complete without errors
- [ ] Generation time < 10 minutes
- [ ] Error rate < 5%
- [ ] All files render correctly in preview

### Nice to Have (After 100%)
- [ ] Cache hit rate > 70%
- [ ] Average generation 20% faster than v1
- [ ] Cost reduction 80% on repeated builds
- [ ] User feedback positive

---

## 📞 Support

### If Something Goes Wrong

**1. Rollback Feature Flag:**
```bash
# In Vercel Dashboard
NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE=0
NEXT_PUBLIC_V2_FORCE_DISABLE=true

# Redeploy - everyone back on v1
```

**2. Check Logs:**
```bash
# Supabase Edge Function logs
npx supabase functions logs orchestrate-stream-v2 --tail

# Vercel function logs
vercel logs
```

**3. Database Issues:**
```bash
# Rollback migration (if needed)
npx supabase db reset

# Re-apply migrations
npx supabase db push
```

---

## ✅ Next Actions

**Right Now:**
1. [ ] Deploy database migration
2. [ ] Deploy all Edge Functions
3. [ ] Deploy frontend (with flag at 0%)

**Today:**
1. [ ] Test locally with force enable
2. [ ] Verify all 3 complexity levels work
3. [ ] Especially verify fitness tracker works

**This Week:**
1. [ ] Test on production with force enable
2. [ ] Monitor logs for any errors
3. [ ] Document any issues found

**Next Week (Nov 11):**
1. [ ] Enable for 10% of users
2. [ ] Monitor daily
3. [ ] Fix any bugs found

**Week of Nov 25:**
1. [ ] Enable for 100% of users
2. [ ] Celebrate! 🎉
3. [ ] Start planning v1 deprecation

---

**Ready to deploy? Run Step 1 (database migration) first! **

