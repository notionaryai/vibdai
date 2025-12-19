# Credit Display Architecture - Quick Reference

## One-Page Summary

### Problem
- Credit fetching duplicated across pages (~20 lines each)
- Sidebar hardcoded inline (~100 lines each)
- No reusable components
- Manual state management

### Solution
Create `UserContext` + `DashboardSidebar` component (follows `theme-context` pattern already in codebase)

### Result
- Single source of truth for user/credit data
- Reusable sidebar component
- Removes 100+ lines of duplicate code
- Ready for realtime updates

---

## File Structure - What Gets Created/Modified

```
vibdai/
├── lib/
│   └── contexts/
│       ├── theme-context.tsx          (existing - our model)
│       └── user-context.tsx            (NEW - Phase 1)
│
├── components/
│   └── layout/
│       ├── Sidebar.tsx                 (existing - unused)
│       ├── Header.tsx                  (existing - no changes)
│       ├── AppLayout.tsx               (existing - no changes)
│       └── DashboardSidebar.tsx        (NEW - Phase 2)
│
├── app/
│   ├── layout.tsx                      (UPDATE Phase 3 - add UserProvider)
│   └── (dashboard)/
│       └── project/[id]/page.tsx       (REFACTOR Phase 4 - use DashboardSidebar)
│
└── docs/
    ├── CREDIT_DISPLAY_ARCHITECTURE.md (detailed analysis)
    └── ARCHITECTURE_QUICK_REFERENCE.md (this file)
```

---

## Data Flow - Current vs. Proposed

### Current (Broken)
```
Project Page Mount
├─ useEffect: fetchSidebarCredits()
├─ Supabase query: profiles.select('credits')
├─ State: { current, max, plan }
├─ Render: Custom sidebar with hardcoded display
└─ Problem: Duplicated in every page that needs credits
```

### Proposed (Fixed)
```
App Root Mount
├─ UserProvider.useEffect: fetchUserProfile()
├─ Supabase query: profiles.select('id, credits, subscription_tier')
├─ Context: { user, loading, error, refetchCredits, updateCredits }
└─ Any page can: useUser() → get credits immediately

Project Page Mount
├─ useUser() → get user from context
├─ Import DashboardSidebar component
├─ Pass: isOpen, projects, loading
└─ Result: Sidebar rendered with context credits
```

---

## Phase-by-Phase Implementation

### Phase 1: Create `lib/contexts/user-context.tsx` (30 min)

**What**: New file with UserContext + UserProvider + useUser hook
**Why**: Single source of truth for user data (follows theme-context pattern)
**How**: Copy structure from theme-context, adapt for user data
**Impact**: Zero (not used yet, no breaking changes)

Key exports:
```typescript
export function UserProvider({ children })  // Wrap app with this
export function useUser()                   // Hook to access user/credits
```

### Phase 2: Create `components/layout/DashboardSidebar.tsx` (45 min)

**What**: New component that replaces inline sidebar from project page
**Why**: Reusable, clean, single responsibility
**How**: Extract sidebar code from lines 1516-1617 of project page
**Impact**: Zero (not imported yet, no breaking changes)

Key props:
```typescript
interface DashboardSidebarProps {
  isOpen: boolean
  onClose?: () => void
  projects: Array<{ id: string; name: string }>
  isLoadingProjects?: boolean
}
```

Key feature: Uses `const { user } = useUser()` for credits instead of local state

### Phase 3: Update `app/layout.tsx` (5 min)

**What**: Add UserProvider to root layout
**Why**: Makes useUser() available app-wide
**How**: Wrap children with `<UserProvider>`
**Impact**: Low (wraps children, enables Phase 4)

```typescript
import { UserProvider } from "@/lib/contexts/user-context"

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <ThemeProvider>
          <UserProvider>      {/* ADD THIS */}
            {children}
          </UserProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

### Phase 4: Update `app/(dashboard)/project/[id]/page.tsx` (30 min)

**What**: Remove custom credit logic + inline sidebar, use new context/component
**Why**: Cleaner code, single source of truth, enables future pages
**How**: Delete 2 sections, import 2 items, update 1 call
**Impact**: Medium (fixes the issue!)

Changes:
1. **Delete**: Lines 303-336 (fetchSidebarCredits function)
2. **Delete**: Lines 1516-1617 (inline sidebar JSX)
3. **Add import**: `import { DashboardSidebar } from '@/components/layout/DashboardSidebar'`
4. **Add import**: `import { useUser } from '@/lib/contexts/user-context'`
5. **Add hook**: `const { user, refetchCredits } = useUser()`
6. **Add JSX**: `<DashboardSidebar isOpen={sidebarOpen} ... />`
7. **Update call**: Change `fetchSidebarCredits()` to `refetchCredits()` (line ~912)

---

## Before & After Code Comparison

### BEFORE (Current - Project Page)
```typescript
// Lines 303-332: Credit fetching
const [sidebarCredits, setSidebarCredits] = useState({ current: 0, max: 150, plan: 'Free Plan' })

const fetchSidebarCredits = useCallback(async () => {
  try {
    const supabase = createSupabaseBrowser()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('profiles')
      .select('credits, subscription_tier')
      .eq('id', user.id)
      .single()

    if (data) {
      const tier = data.subscription_tier || 'free'
      const maxCredits = tier === 'pro' ? 250 : tier === 'plus' ? 200 : 150
      const planName = tier === 'pro' ? 'Pro Plan' : tier === 'plus' ? 'Plus Plan' : 'Free Plan'
      setSidebarCredits({
        current: data.credits || 0,
        max: maxCredits,
        plan: planName
      })
    }
  } catch (error) {
    console.error('Error fetching sidebar credits:', error)
  }
}, [])

useEffect(() => {
  fetchSidebarCredits()
}, [fetchSidebarCredits])

// Lines 1516-1617: Inline sidebar JSX
<div className={`${sidebarOpen ? 'w-60' : 'w-0'} ...`}>
  <div className="h-full flex flex-col">
    {/* ... navigation ... */}
    <div className="p-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span>Credits</span>
          <span>{sidebarCredits.current}/{sidebarCredits.max}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] h-2 rounded-full"
            style={{ width: `${(sidebarCredits.current / sidebarCredits.max) * 100}%` }}
          />
        </div>
        {/* ... user profile ... */}
      </div>
    </div>
  </div>
</div>
```

### AFTER (Proposed - Project Page)
```typescript
// Simple one-liner with context
const { user, refetchCredits } = useUser()
const { projects, loading: projectsLoading } = useProjectStore()

// Component JSX - much cleaner
<DashboardSidebar
  isOpen={sidebarOpen}
  onClose={() => setSidebarOpen(false)}
  projects={projects}
  isLoadingProjects={projectsLoading}
/>

// After generation succeeds, just call:
refetchCredits()
```

**Code removed**: ~130 lines
**Code added**: ~5 lines
**Net change**: -125 lines

---

## Key Concepts

### UserContext
- **Purpose**: Single source of truth for logged-in user data
- **What it stores**: `id`, `credits`, `subscription_tier`, `email`, `full_name`
- **When it fetches**: App mount + auth state changes
- **When to refetch**: After generation, purchase, or settings change
- **Bonus**: Ready for Supabase realtime subscriptions

### DashboardSidebar Component
- **Purpose**: Reusable sidebar for all dashboard pages
- **What it needs**: projects array + loading state
- **What it uses**: `useUser()` hook for credits
- **Where it's used**: Project page, settings page (future), etc.
- **Benefits**: Single implementation, consistent UI

### useUser Hook
- **Purpose**: Access user data from anywhere in app
- **Returns**: `{ user, loading, error, refetchCredits, updateCredits }`
- **When to use**: Any component that needs user/credit info
- **Error handling**: Throws if used outside UserProvider

---

## Testing Checklist

After completing all 4 phases:

### Functional Testing
- [ ] Page loads, shows credit count immediately
- [ ] Credit bar reflects correct percentage
- [ ] User name/email displays correctly
- [ ] Subscription tier badge shows correct plan
- [ ] Logout button works
- [ ] New App button navigates to dashboard
- [ ] Projects list loads and displays

### After Generation
- [ ] Credits decrease by 1 after successful generation
- [ ] Credit display updates immediately
- [ ] Sidebar doesn't refresh on every navigation

### Responsive Design
- [ ] Sidebar toggle works on mobile
- [ ] Sidebar collapses/expands correctly
- [ ] All text readable at different sizes

### Edge Cases
- [ ] No errors when not logged in
- [ ] Handles tier change (free -> plus -> pro)
- [ ] Handles credits = 0
- [ ] Works in light + dark mode

### Performance
- [ ] No duplicate API calls in console
- [ ] Page load time unchanged or faster
- [ ] No memory leaks (check DevTools)

---

## Why This Architecture is Superior

| Factor | Current | New |
|--------|---------|-----|
| **Duplication** | 20 lines × N pages | 0 lines (DRY) |
| **Maintainability** | Update N pages for credit UI change | Update 1 component + context |
| **Reusability** | Sidebar hardcoded per page | Single DashboardSidebar for all |
| **Type Safety** | Implicit sidebarCredits object | Explicit UserProfile interface |
| **State Clarity** | Manual per-page management | Single context source |
| **Realtime Ready** | Would require major refactor | Already built-in (optional) |
| **Testing** | Mock Supabase per page test | Mock context once |
| **Onboarding** | New pages inherit broken pattern | New pages auto-work with context |

---

## Common Questions

**Q: Why not just fix CreditBadge.tsx?**
A: It's autonomous (self-fetches). Sidebar needs project context. Different purposes.

**Q: What if I need credits somewhere else?**
A: Use `const { user } = useUser()` anywhere in the app. That's the whole point!

**Q: Will realtime updates work?**
A: Not yet. The code is there but commented. Enable when needed (1 line change).

**Q: Can I test this locally?**
A: Yes. Context works same way with local Supabase as production.

**Q: What if user closes app mid-generation?**
A: No problem. Credits are refunded if generation fails (existing code).

**Q: How often does it refetch?**
A: Only when: app mounts, auth changes, you call `refetchCredits()`, or realtime update arrives.

---

## Success Looks Like

Before implementation:
```
npm run dev
- Project page loads
- Custom fetchSidebarCredits runs
- Shows credits correctly
- Code is messy and duplicated
```

After implementation:
```
npm run dev
- Root layout wraps with UserProvider
- Project page uses DashboardSidebar
- Shows credits from context
- Code is clean and reusable
- Ready to add realtime sync
- Ready for new dashboard pages
```

---

## Next Steps If You Want Realtime

Once Phase 4 is done, to enable realtime credit updates:

1. Open `lib/contexts/user-context.tsx`
2. Find the "Optional: Real-time credit updates" useEffect (it's already there)
3. Uncomment the subscription code
4. Enable Supabase realtime for `profiles` table
5. Test by updating credits in another tab - it syncs instantly!

---

**Implementation Status**: Ready to start
**Estimated Time**: 2.5 hours total
**Files Created**: 2 new files
**Files Modified**: 2 existing files
**Breaking Changes**: None (safe to implement)

---

For detailed implementation code, see: `CREDIT_DISPLAY_ARCHITECTURE.md`
