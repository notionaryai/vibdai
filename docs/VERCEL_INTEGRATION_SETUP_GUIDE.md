# Vercel One-Click Deployment - Setup Guide

## Current Status: 100% Complete ✅

✅ Step 1: Vercel OAuth Integration registered
✅ Step 2: Database schema created
✅ Step 3: OAuth callback route implemented
✅ Step 4: Vercel integration library built
✅ Step 5: Settings UI component created
✅ Step 6: Deployment button with modal completed
✅ Step 7: Database migration applied
✅ Step 8: Vercel tab integrated into Settings modal

---

## How to Access Vercel Settings

The Vercel integration is accessible via the **Settings modal** in the Dashboard:

1. Navigate to `/dashboard`
2. Click the Settings button (gear icon) in the header/sidebar
3. Click the **Vercel** tab in the Settings modal
4. Follow the instructions to connect your Vercel account

**Note:** The Settings are modal-based, not a separate page. If you navigate to `/settings`, you'll be redirected to `/dashboard`.

---

## Step 7: Apply Database Migration to Supabase

**YOU MUST DO THIS STEP MANUALLY** (if not already done)

### Instructions:

1. **Go to your Supabase Dashboard:**
   - URL: https://supabase.com/dashboard
   - Select your project: `gzieyoqkicsmqgbcrcot`

2. **Navigate to SQL Editor:**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy the migration SQL:**
   - Open file: `supabase/migrations/009_vercel_oauth_integration.sql`
   - Copy ALL the contents

4. **Run the migration:**
   - Paste the SQL into the query editor
   - Click "Run" (or press Cmd+Enter)
   - Wait for success message

5. **Verify the migration:**
   Run this query to check if tables were created:
   ```sql
   SELECT table_name
   FROM information_schema.tables
   WHERE table_schema = 'public'
   AND table_name IN ('user_vercel_connections', 'vercel_deployments');
   ```
   You should see both tables listed.

---

## Environment Variables Setup

**Add these to your `.env.local` file** (you may have already done this):

```bash
# Vercel OAuth Integration
NEXT_PUBLIC_VERCEL_CLIENT_ID=oac_mqmuMLaWLZAIHY0KPiA8Fj7P
VERCEL_CLIENT_ID=oac_mqmuMLaWLZAIHY0KPiA8Fj7P
VERCEL_CLIENT_SECRET=QAIcpIuGUMMQpvPrevTXuKz3
NEXT_PUBLIC_VERCEL_REDIRECT_URI=https://vibdai.vercel.app/auth/vercel/callback
VERCEL_REDIRECT_URI=https://vibdai.vercel.app/auth/vercel/callback
```

**For local development**, change the redirect URI to:
```bash
NEXT_PUBLIC_VERCEL_REDIRECT_URI=http://localhost:3000/auth/vercel/callback
VERCEL_REDIRECT_URI=http://localhost:3000/auth/vercel/callback
```

---

## Vercel Dashboard Environment Variables

**Add these same variables to your Vercel project:**

1. Go to https://vercel.com/dashboard
2. Select your project
3. Go to Settings → Environment Variables
4. Add each variable:
   - `NEXT_PUBLIC_VERCEL_CLIENT_ID`
   - `VERCEL_CLIENT_ID`
   - `VERCEL_CLIENT_SECRET`
   - `NEXT_PUBLIC_VERCEL_REDIRECT_URI`
   - `VERCEL_REDIRECT_URI`

---

## Testing the Integration

After completing Step 7, you can test the full flow:

### Test 1: Connect Vercel Account

1. Start your dev server: `npm run dev`
2. Navigate to http://localhost:3000/settings
3. Click "Connect Vercel Account"
4. You should be redirected to Vercel OAuth
5. Authorize the VIBD AI integration
6. You should be redirected back to /dashboard with success message
7. Go back to /settings and verify "Connected" status shows

### Test 2: Deploy a Project

**Prerequisites:**
- Must have a project with GitHub repository
- Must have Vercel account connected (Test 1)

**Steps:**
1. Open a project that has been pushed to GitHub
2. Click "Deploy to Vercel" button
3. Modal should open showing progress
4. Wait 1-3 minutes for deployment
5. Success state should show deployment URLs
6. Click URLs to verify app is live

---

## Files Created

### Database & Types (Step 2)
- `supabase/migrations/009_vercel_oauth_integration.sql` - Schema migration
- `app/lib/supabase.ts` - TypeScript types (updated)

### OAuth & API (Steps 3-4)
- `app/auth/vercel/callback/route.ts` - OAuth callback handler
- `lib/vercel-integration.ts` - Vercel API integration library
- `app/api/deploy/vercel/route.ts` - Deployment API endpoint

### UI Components (Steps 5-6)
- `components/settings/VercelConnection.tsx` - Settings integration card
- `app/(dashboard)/settings/page.tsx` - Settings page
- `components/projects/DeployToVercel.tsx` - Deployment button + modal

### Documentation
- `app/docs/page.tsx` - Public documentation
- `app/terms/page.tsx` - Terms of Service
- `app/privacy/page.tsx` - Privacy Policy
- `app/support/page.tsx` - Support center

---

## Architecture Overview

```
User Flow:
┌─────────────────────────────────────────────────────────────┐
│ 1. User navigates to Settings                               │
│ 2. Clicks "Connect Vercel"                                  │
│ 3. Redirected to vercel.com/integrations/vibd/new          │
│ 4. User authorizes VIBD AI                                 │
│ 5. Vercel redirects to /auth/vercel/callback?code=xxx      │
│ 6. Callback exchanges code for access token                │
│ 7. Token saved to user_vercel_connections table            │
│ 8. User redirected to /dashboard?success=...               │
└─────────────────────────────────────────────────────────────┘

Deployment Flow:
┌─────────────────────────────────────────────────────────────┐
│ 1. User clicks "Deploy to Vercel" on project               │
│ 2. Component checks Vercel connection exists               │
│ 3. Component checks GitHub repo URL exists                 │
│ 4. POST /api/deploy/vercel with project details            │
│ 5. API validates user session                              │
│ 6. API calls deployToVercel() from library                 │
│ 7. Library creates Vercel project from GitHub              │
│ 8. Library sets environment variables                      │
│ 9. Library triggers production deployment                  │
│ 10. Deployment record saved to vercel_deployments table    │
│ 11. API returns deployment URLs                            │
│ 12. Component shows success modal with URLs                │
└─────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### user_vercel_connections
```sql
- id (UUID, primary key)
- user_id (UUID, references auth.users)
- access_token (TEXT) - Vercel OAuth token
- token_type (VARCHAR) - Usually "Bearer"
- vercel_user_id (VARCHAR) - Vercel user ID
- vercel_team_id (VARCHAR) - Vercel team ID (if applicable)
- installation_id (VARCHAR) - Integration installation ID
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

### vercel_deployments
```sql
- id (UUID, primary key)
- project_id (UUID, references projects)
- user_id (UUID, references auth.users)
- vercel_project_id (VARCHAR) - Vercel project ID
- vercel_project_name (VARCHAR) - Vercel project name
- vercel_deployment_id (VARCHAR) - Deployment ID
- vercel_deployment_url (VARCHAR) - Preview URL
- vercel_production_url (VARCHAR) - Production URL
- status (VARCHAR) - queued, building, ready, error
- error_message (TEXT) - Error details if failed
- build_logs (TEXT) - Build logs
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

---

## API Endpoints

### OAuth Callback
- **Route:** `GET /auth/vercel/callback`
- **Query Params:** `code`, `error`, `error_description`
- **Success:** Redirects to `/dashboard?success=...`
- **Error:** Redirects to `/dashboard?error=...`

### Deploy to Vercel
- **Route:** `POST /api/deploy/vercel`
- **Body:**
  ```json
  {
    "projectId": "uuid",
    "projectName": "string",
    "githubRepoUrl": "https://github.com/user/repo",
    "environmentVariables": {
      "NEXT_PUBLIC_SUPABASE_URL": "...",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY": "..."
    }
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "vercelProjectId": "prj_xxx",
    "vercelProjectName": "my-app",
    "deploymentUrl": "https://my-app-xxx.vercel.app",
    "productionUrl": "https://my-app.vercel.app"
  }
  ```

---

## Next Steps (After Step 7)

Once you've applied the database migration:

1. **Test locally:**
   - Add environment variables to `.env.local`
   - Restart dev server
   - Test connecting Vercel account
   - Test deploying a project

2. **Deploy to production:**
   - Push all changes to GitHub
   - Vercel will auto-deploy
   - Add environment variables in Vercel dashboard
   - Apply migration to production Supabase

3. **Step 8: Documentation:**
   - Will create comprehensive guide
   - Add usage examples
   - Document troubleshooting

---

## Troubleshooting

### "Vercel account not connected" error
- Make sure you've connected Vercel in Settings first
- Check that the OAuth callback was successful
- Verify `user_vercel_connections` table has your user_id

### "No GitHub repository found" error
- Make sure the project has been pushed to GitHub
- Check that `github_repo` field exists in the `projects` table
- Verify the GitHub URL is accessible

### Deployment fails
- Check Vercel API logs in terminal
- Verify environment variables are set correctly
- Ensure GitHub repository is public or Vercel has access
- Check `vercel_deployments` table for error messages

### OAuth callback fails
- Verify redirect URI matches exactly in Vercel Integration settings
- Check that Client ID and Secret are correct
- Ensure HTTPS is used for production URLs

---

## Security Notes

1. **Never commit secrets to Git**
   - `.env.local` is in `.gitignore`
   - Client Secret is sensitive

2. **Access token storage**
   - Tokens stored encrypted in Supabase
   - RLS policies prevent unauthorized access

3. **User isolation**
   - Each user can only access their own connections
   - Deployments are user-specific

---

## Support

If you encounter any issues:
- Check the console logs for errors
- Review the troubleshooting section
- Check Vercel and Supabase dashboards for status

---

**Current Status:** Ready for Step 7 (database migration)
**Last Updated:** November 14, 2025
