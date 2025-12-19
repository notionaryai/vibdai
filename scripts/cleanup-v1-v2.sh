#!/bin/bash

#########################################################################
# VIBD AI V1/V2 Cleanup Script
#
# This script removes all V1 and V2 generation code, leaving only V3.
#
# WARNING: This is DESTRUCTIVE! Make sure you have:
# 1. Tested V3 thoroughly
# 2. Backed up your code (git commit)
# 3. Deployed V3 successfully
#
# Usage:
#   chmod +x scripts/cleanup-v1-v2.sh
#   ./scripts/cleanup-v1-v2.sh
#
# Version: 3.0.0
# Created: November 8, 2025
#########################################################################

set -e  # Exit on error

echo "========================================="
echo "VIBD AI V1/V2 Cleanup Script"
echo "========================================="
echo ""

# Safety check
echo "⚠️  WARNING: This will permanently delete V1 and V2 code!"
echo ""
echo "Before proceeding, ensure:"
echo "  1. ✅ V3 is tested and working"
echo "  2. ✅ Code is committed to git"
echo "  3. ✅ V3 is deployed to production"
echo ""
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
  echo "❌ Cleanup cancelled."
  exit 0
fi

echo ""
echo "Starting cleanup..."
echo ""

# ============================================
# 1. Remove V1 Edge Functions
# ============================================
echo "🗑️  Removing V1 Edge Functions..."

V1_FUNCTIONS=(
  "orchestrate-app"
  "orchestrate-worker"
  "orchestrate-app-stream"
  "test-generation-output"
  "test-phase2"
  "test-phase3"
  "test-phase4"
  "test-phase5"
  "test-phase6"
  "test-phase7"
)

for func in "${V1_FUNCTIONS[@]}"; do
  if [ -d "supabase/functions/$func" ]; then
    echo "  - Removing supabase/functions/$func"
    rm -rf "supabase/functions/$func"
  fi
done

echo "✅ V1 Edge Functions removed"
echo ""

# ============================================
# 2. Remove V2 Edge Functions
# ============================================
echo "🗑️  Removing V2 Edge Functions..."

V2_FUNCTIONS=(
  "orchestrate-app-v2"
  "orchestrate-v2-worker"
  "orchestrate-stream-v2"
  "parse-intent-v2"
  "plan-architecture"
  "generate-schema"
  "generate-file"
  "review-and-fix"
  "check-build-status"
  "cancel-job"
)

for func in "${V2_FUNCTIONS[@]}"; do
  if [ -d "supabase/functions/$func" ]; then
    echo "  - Removing supabase/functions/$func"
    rm -rf "supabase/functions/$func"
  fi
done

echo "✅ V2 Edge Functions removed"
echo ""

# ============================================
# 3. Remove Shared V1/V2 Utilities
# ============================================
echo "🗑️  Removing shared V1/V2 utilities..."

if [ -d "supabase/_shared" ]; then
  echo "  - Removing supabase/_shared"
  rm -rf "supabase/_shared"
fi

if [ -d "supabase/_shared_v2" ]; then
  echo "  - Removing supabase/_shared_v2"
  rm -rf "supabase/_shared_v2"
fi

echo "✅ Shared utilities removed"
echo ""

# ============================================
# 4. Remove Frontend V1/V2 Hooks
# ============================================
echo "🗑️  Removing frontend V1/V2 hooks..."

V1_V2_HOOKS=(
  "lib/hooks/useFileByFileGeneration.ts"
  "lib/hooks/useBuildJobPolling.ts"
)

for hook in "${V1_V2_HOOKS[@]}"; do
  if [ -f "$hook" ]; then
    echo "  - Removing $hook"
    rm -f "$hook"
  fi
done

echo "✅ V1/V2 hooks removed"
echo ""

# ============================================
# 5. Clean Feature Flags
# ============================================
echo "🧹 Cleaning up feature flags..."

if [ -f "lib/feature-flags.ts" ]; then
  echo "  ⚠️  Manual cleanup required for lib/feature-flags.ts"
  echo "     Remove: USE_V2_GENERATION and related V2 flags"
fi

echo ""

# ============================================
# 6. List Files That Need Manual Review
# ============================================
echo "📋 Files requiring manual review:"
echo ""
echo "  1. app/(dashboard)/project/[id]/page.tsx"
echo "     - Remove V1/V2 generation logic"
echo "     - Keep only V3 generation code"
echo ""
echo "  2. lib/feature-flags.ts"
echo "     - Remove V2 feature flag code"
echo ""
echo "  3. .env.local"
echo "     - Remove V2 environment variables:"
echo "       NEXT_PUBLIC_V2_FORCE_ENABLE"
echo "       NEXT_PUBLIC_V2_ROLLOUT_PERCENTAGE"
echo ""
echo "  4. CLAUDE.md"
echo "     - Update to reflect V3 as the only system"
echo ""

# ============================================
# 7. Database Migration Reminder
# ============================================
echo "🗄️  Database cleanup reminder:"
echo ""
echo "  Run the following migration to remove unused tables:"
echo ""
echo "  npx supabase migration new cleanup_v1_v2"
echo ""
echo "  Then add to the migration file:"
echo "  ---"
echo "  DROP TABLE IF EXISTS build_jobs CASCADE;"
echo "  DROP TABLE IF EXISTS generated_files CASCADE;"
echo "  ALTER TABLE projects DROP COLUMN IF EXISTS parsed_intent;"
echo "  ALTER TABLE projects DROP COLUMN IF EXISTS suggested_components;"
echo "  ---"
echo ""
echo "  And apply with:"
echo "  npx supabase db push"
echo ""

# ============================================
# 8. Summary
# ============================================
echo "========================================="
echo "Cleanup Complete! ✨"
echo "========================================="
echo ""
echo "Removed:"
echo "  - ${#V1_FUNCTIONS[@]} V1 Edge Functions"
echo "  - ${#V2_FUNCTIONS[@]} V2 Edge Functions"
echo "  - V1/V2 shared utilities"
echo "  - V1/V2 frontend hooks"
echo ""
echo "Next steps:"
echo "  1. Review manual cleanup items above"
echo "  2. Apply database migrations"
echo "  3. Test V3 thoroughly"
echo "  4. Commit changes: git add . && git commit -m 'Remove V1/V2, V3 only'"
echo "  5. Deploy: vercel --prod"
echo ""
echo "🚀 Your codebase is now V3-only!"
echo ""
