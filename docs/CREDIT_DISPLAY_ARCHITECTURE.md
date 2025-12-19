# Credit Display Issue - Architectural Analysis & Recommendations

## Executive Summary

The credit display issue stems from **no unified credit data source** across dashboard pages. Currently:
- Credit fetching is duplicated in each page (~20 lines of code per page)
- Sidebar code is hardcoded inline (~100 lines per page)
- No reusable components for credit display
- Manual state management scattered across pages

**Recommended Solution**: Create a `UserContext` + `DashboardSidebar` component following existing codebase patterns (like `theme-context`).

**Result**: Single source of truth, reusable components, cleaner code, and ready for real-time updates.

---

## Current State Analysis

### Existing Architecture

#### 1. Component Structure
- **Sidebar.tsx** (`components/layout/Sidebar.tsx`)
  - Standalone, no credit display
  - Only used in `AppLayout.tsx` (not dashboard pages)
  
- **CreditBadge.tsx** (`components/ui/credit-badge.tsx`)
  - Fetches credits autonomously
  - Currently unused in codebase
  
- **Header.tsx** (`components/layout/Header.tsx`)
  - Top navigation only

#### 2. Current Implementation Pattern

**Project Page** (`app/(dashboard)/project/[id]/page.tsx`):
- Lines 303-332: Custom `fetchSidebarCredits()` function
- Lines 1573-1617: 45-line inline sidebar with hardcoded credit display
- Manual state: `sidebarCredits = { current: 0, max: 150, plan: 'Free Plan' }`

#### 3. Hooks & State Management

**useCreditCheck.ts** - Operations only (no fetching for display)
- `checkCredits()` - Validates if user has credits
- `deductCredits()` - Deducts credits after generation
- `refundCredits()` - Refunds on failure

**useProjectStore.ts** - Zustand for project state (proven pattern in codebase)

**theme-context.tsx** - Existing context pattern (our model to follow)
- Provider at root layout
- Custom `useTheme()` hook
- Handles hydration and localStorage

#### 4. Next.js Architecture

- App Router with route groups: `(dashboard)`, `(auth)`
- No shared layout for dashboard pages
- Each page self-contained (no data sharing)
- No context providers for authenticated routes

### Problem Diagnosis

**Root Cause**: Lack of centralized user/credit data layer
- Duplication: ~20 lines credit fetch logic × N pages
- Maintenance: Changes to credit UI require N updates
- Inconsistency: Different sidebar implementations
- No real-time sync capability

---

## Ideal Architectural Solution

### Recommended Approach: Context + Custom Hook

**Why This Approach?**

1. ✓ **Follows codebase patterns** - `theme-context` proves this works in the project
2. ✓ **Lightweight** - No new dependencies (Zustand already proven for other data)
3. ✓ **Perfect for shared user state** - Credits are global per user
4. ✓ **Integrates cleanly** - Wraps existing Supabase auth flow
5. ✓ **Future-ready** - Supabase realtime subscriptions already in place
6. ✓ **Type-safe** - Explicit `UserProfile` interface
7. ✓ **Performant** - Cached until manual refetch or realtime update

**Not Zustand?** Because:
- Context is proven in project (theme-context)
- User data is simpler than projects (no list mutations)
- Zustand store would be overkill
- Context + useState is sufficient for auth-bound data

---

## Implementation Plan

### Phase 1: Create UserContext (30 min)

**File**: `lib/contexts/user-context.tsx`

Key features:
- Fetches user profile on mount
- Handles auth state changes
- Provides `refetchCredits()` for manual updates
- Optional: Supabase realtime subscriptions for auto-sync
- Handles hydration (prevents flashing)

```typescript
'use client'

import React, { createContext, useContext, useCallback, useEffect, useState } from 'react'
import { createSupabaseBrowser } from '@/app/lib/supabase'

interface UserProfile {
  id: string
  credits: number
  subscription_tier: 'free' | 'plus' | 'pro'
  email?: string
  full_name?: string
}

interface UserContextType {
  user: UserProfile | null
  loading: boolean
  error: string | null
  refetchCredits: () => Promise<void>
  updateCredits: (newBalance: number) => void
}

const UserContext = createContext<UserContextType | undefined>(undefined)

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createSupabaseBrowser()

  const fetchUserProfile = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const { data: { user: authUser } } = await supabase.auth.getUser()
      
      if (!authUser) {
        setUser(null)
        setLoading(false)
        return
      }

      const { data, error: dbError } = await supabase
        .from('profiles')
        .select('id, credits, subscription_tier, email, full_name')
        .eq('id', authUser.id)
        .single()

      if (dbError) throw dbError

      setUser({
        id: data.id,
        credits: data.credits || 0,
        subscription_tier: data.subscription_tier || 'free',
        email: data.email,
        full_name: data.full_name
      })
    } catch (err: any) {
      console.error('Error fetching user profile:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  const refetchCredits = useCallback(async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return

      const { data } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', authUser.id)
        .single()

      if (data) {
        setUser(prev => prev ? { ...prev, credits: data.credits } : null)
      }
    } catch (err) {
      console.error('Error refetching credits:', err)
    }
  }, [supabase])

  const updateCredits = useCallback((newBalance: number) => {
    setUser(prev => prev ? { ...prev, credits: newBalance } : null)
  }, [])

  useEffect(() => {
    fetchUserProfile()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          setUser(null)
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          fetchUserProfile()
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase.auth, fetchUserProfile])

  // Optional: Real-time credit updates
  useEffect(() => {
    if (!user) return

    const subscription = supabase
      .channel(`profile-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`
        },
        (payload) => {
          if (payload.new.credits !== user.credits) {
            updateCredits(payload.new.credits)
          }
        }
      )
      .subscribe()

    return () => subscription.unsubscribe()
  }, [user, supabase, updateCredits])

  return (
    <UserContext.Provider value={{ user, loading, error, refetchCredits, updateCredits }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
```

### Phase 2: Create DashboardSidebar Component (45 min)

**File**: `components/layout/DashboardSidebar.tsx`

Key features:
- Extracts inline sidebar logic from project page
- Uses `useUser()` hook for credits
- Accepts projects array as prop
- Handles logout, navigation
- Responsive design maintained

### Phase 3: Update Root Layout (5 min)

**File**: `app/layout.tsx`

```typescript
import { UserProvider } from "@/lib/contexts/user-context"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <UserProvider>
            {children}
          </UserProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

### Phase 4: Update Project Page (30 min)

**File**: `app/(dashboard)/project/[id]/page.tsx`

Changes:
- Remove lines 303-332 (custom `fetchSidebarCredits()`)
- Remove lines 1516-1617 (inline sidebar)
- Import `useUser` and `DashboardSidebar`
- Use `useUser()` hook instead of local state
- Call `refetchCredits()` after generation succeeds

```typescript
const { user, refetchCredits } = useUser()
const { projects, loading: projectsLoading } = useProjectStore()

// After generation succeeds (line ~912):
await fetchSidebarCredits()  // Change to:
refetchCredits()

// Replace inline sidebar with:
<DashboardSidebar
  isOpen={sidebarOpen}
  onClose={() => setSidebarOpen(false)}
  projects={projects}
  isLoadingProjects={projectsLoading}
/>
```

---

## Comparison: Current vs. Proposed

| Aspect | Current | Proposed |
|--------|---------|----------|
| **Credit Source** | Per-page fetch | Single source: UserProvider |
| **Sidebar Code** | 100+ lines inline × N pages | Reusable component |
| **State Management** | Manual in each page | Context (automatic sync) |
| **Duplicate Code** | ~20 lines × N pages | 0 lines (DRY) |
| **Type Safety** | Implicit | Explicit UserProfile interface |
| **Updates** | Manual refetch only | Refetch + optional realtime |
| **Cache Duration** | Until next mount | Until refetch/logout |
| **Testing** | Mock per page | Single context mock |

---

## Benefits

### Immediate (Done in Phase 4)
- Removes 100+ lines of duplicate code
- Single source of truth for credits
- Reusable DashboardSidebar component
- Cleaner project page code (30-50 lines removed)

### Short-term (Future pages)
- New dashboard pages use context immediately
- Consistent credit display across app
- Easy to add credit notifications
- Ready for settings page

### Long-term (Realtime Features)
- Realtime credit sync via Supabase (already in context)
- WebSocket updates across tabs
- Instant credit updates when purchased
- Advanced caching strategies available

### Code Quality
- Follows codebase patterns (theme-context model)
- Type-safe user data
- Clear separation of concerns
- Easy onboarding for new developers

---

## Alternative Approaches (Why Not?)

### Alternative 1: Zustand Store
**Pros**: Redux-like pattern
**Cons**: 
- Overkill for single user data
- Adds complexity
- Theme-context already proven simpler solution
- Would require new store file + migration

### Alternative 2: React Query / SWR
**Pros**: Built-in caching, stale-while-revalidate
**Cons**:
- New dependency (Zustand already used in project)
- overkill for user-global data
- Context + simple refetch sufficient
- Adds bundle size

### Alternative 3: Supabase Realtime Only
**Pros**: No polling, always in sync
**Cons**:
- No initial data on first mount (requires separate fetch)
- Requires subscription setup per page
- Overkill if not all pages need realtime
- Our context approach includes this as optional

### Alternative 4: Keep Current Pattern
**Pros**: No changes needed
**Cons**:
- Code duplicates grow with each new page
- Maintenance nightmare
- Inconsistent credit displays possible
- No path to realtime sync
- Violates DRY principle
- Makes onboarding harder

---

## Implementation Timeline

| Phase | Task | Time | Dependencies |
|-------|------|------|--------------|
| 1 | UserContext | 30m | None |
| 2 | DashboardSidebar | 45m | Phase 1 |
| 3 | Update Root Layout | 5m | Phase 1 |
| 4 | Update Project Page | 30m | Phases 2+3 |
| 5 | Test & Verify | 30m | Phase 4 |
| **Total** | | **2.5 hours** | |

---

## Rollback Strategy

Each phase is independent and safe:

**Phase 1**: New context (not imported, no side effects)
- **Risk**: None
- **Rollback**: Delete `lib/contexts/user-context.tsx`

**Phase 2**: New component (not imported, no side effects)
- **Risk**: None
- **Rollback**: Delete `components/layout/DashboardSidebar.tsx`

**Phase 3**: Add provider (non-breaking change)
- **Risk**: Minimal (just wraps children)
- **Rollback**: Remove `<UserProvider>` wrap

**Phase 4**: Replace implementation
- **Risk**: Low (same functionality, cleaner code)
- **Rollback**: Restore old sidebar/fetch code temporarily

---

## Testing Checklist

After implementation:

- [ ] Credit display shows on page load
- [ ] Credits update after successful generation
- [ ] Credits display correctly for all tiers (free/plus/pro)
- [ ] Logout works properly
- [ ] Sidebar toggles responsive
- [ ] Projects list displays correctly
- [ ] No console errors
- [ ] No duplicate API calls
- [ ] Mobile view works
- [ ] Dark mode styling correct

---

## Success Metrics

**Code Quality**:
- Reduced lines of code in project page by 100+
- 0 duplicate credit-fetching code
- Single component for sidebar display

**Performance**:
- No increase in API calls
- Credits fetched once per navigation
- Optional realtime updates don't impact performance

**User Experience**:
- Consistent credit display across pages
- Faster page loads (no per-page credit fetch)
- Instant updates after generation

---

## Future Enhancements Enabled

Once this is implemented:

1. **Credit Notifications**: Easily add toast/banner when credits low
2. **Realtime Sync**: Enable Supabase subscription (already in context)
3. **Multi-tab Updates**: Same user on multiple tabs sees instant updates
4. **Credit History**: Add endpoint to context for transaction log
5. **Quick Stats**: Total used, lifetime earned, etc.
6. **Admin Dashboard**: Reuse context for credit management UI

---

## FAQ

**Q: Why not use Zustand like projects?**
A: User data is simpler than project lists (no array mutations). Context is proven in theme-context and sufficient.

**Q: Will this impact performance?**
A: No. Single fetch on mount instead of per-page is actually faster.

**Q: What if user changes tier?**
A: Auth state change triggers refetch automatically.

**Q: Can we add realtime later?**
A: Yes, the useEffect is already there (just commented).

**Q: What about SSR?**
A: User data is client-only (auth-bound), so context is appropriate.

---

## References

- **Existing Pattern**: `lib/contexts/theme-context.tsx`
- **Current Implementation**: `app/(dashboard)/project/[id]/page.tsx` (lines 303-332, 1516-1617)
- **Hooks Used**: `lib/hooks/useCreditCheck.ts`
- **State Pattern**: `lib/stores/projects.ts`

---

**Document Version**: 1.0
**Last Updated**: November 2024
**Status**: Ready for Implementation
