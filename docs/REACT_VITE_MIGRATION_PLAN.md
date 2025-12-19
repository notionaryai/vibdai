# VIBD AI - React + Vite Migration Plan
## Complete Step-by-Step Development Guide

**Date Created:** October 27, 2025
**Status:** Planning Phase
**Migration Type:** Clean Slate - Delete Old → Build New

---

## 🎯 PROJECT OBJECTIVES

### Core Goals
1. **Migrate from Next.js to React + Vite** for generated apps
2. **Implement Fixing/Iteration Agent** that loops until code is error-free
3. **Clean WebContainer instance** for every new app generation
4. **Maintain multi-agent orchestration** architecture

### Target Tech Stack (for Generated Apps)
- **Frontend:** React 18 + TypeScript
- **Build Tool:** Vite 5.x
- **Routing:** React Router DOM v6
- **Styling:** Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, Storage)
- **Preview:** WebContainer (in-browser)
- **Deployment:** vibd.com subdomains + Vercel + GitHub (future)

---

## 📋 DEVELOPMENT PHASES

## **PHASE 1: CLEANUP & PREPARATION**

### Step 1.1: Delete Old Next.js Agent System
**Purpose:** Remove all Next.js-focused agent files to avoid confusion

**Files to Delete:**
```
supabase/functions/_shared/
  ├── architecture-agent.ts        ❌ DELETE
  ├── frontend-agent.ts            ❌ DELETE
  ├── testing-agent.ts             ❌ DELETE
  ├── orchestrator.ts              ❌ DELETE
  └── code-validator.ts            ❌ DELETE (if exists)

supabase/functions/
  ├── generate-app/                ❌ DELETE (entire folder)
  ├── test-architecture-agent/     ❌ DELETE (entire folder)
  ├── test-frontend-agent/         ❌ DELETE (entire folder)
  ├── test-testing-agent/          ❌ DELETE (entire folder)
  ├── test-orchestrator/           ❌ DELETE (entire folder)
  ├── test-orchestrator-stream/    ❌ DELETE (entire folder)
  └── test-code-tester/            ❌ DELETE (entire folder)
```

**Files to KEEP:**
```
supabase/functions/_shared/
  ├── base-agent.ts                ✅ KEEP (base class)
  ├── agent-protocol.ts            ✅ KEEP (protocol interface)
  ├── ai-client.ts                 ✅ KEEP (Anthropic/OpenAI client)
  ├── types.ts                     ✅ KEEP (type definitions)
  ├── prompts.ts                   ✅ KEEP (will modify later)
  ├── streaming.ts                 ✅ KEEP (SSE helpers)
  ├── responses.ts                 ✅ KEEP (response helpers)
  └── database.ts                  ✅ KEEP (Supabase helpers)

supabase/functions/
  ├── orchestrate-app/             ✅ KEEP (will update later)
  ├── parse-intent/                ✅ KEEP (no changes needed)
  └── export-project/              ✅ KEEP (no changes needed)
```

**Verification:**
- [ ] Run `ls supabase/functions/_shared/` and verify no agent files exist
- [ ] Run `ls supabase/functions/` and verify test folders are gone
- [ ] Confirm base files (base-agent.ts, ai-client.ts) still exist

**Success Criteria:**
- Clean slate achieved
- No old Next.js agent code remaining
- Base infrastructure files preserved

---

## **PHASE 2: BUILD ARCHITECTURE AGENT (React + Vite)**

### Step 2.1: Create Architecture Agent Interface
**File:** `supabase/functions/_shared/architecture-agent.ts`

**Purpose:** Plan React Router-based application structure

**Architecture Output Schema:**
```typescript
interface Architecture {
  projectName: string
  framework: 'react-vite'
  pages: Array<{
    path: string            // "/", "/dashboard"
    name: string            // "Home", "Dashboard"
    component: string       // "Home", "Dashboard"
    file: string            // "src/pages/Home.tsx"
    requiresAuth?: boolean
  }>
  router: {
    file: string            // "src/Router.tsx"
    type: 'react-router-dom'
  }
  components: string[]      // ["Navigation", "Footer"]
  stateManagement: string   // "useState + Context API"
  styling: 'tailwindcss'
  dataFlow: string
}
```

**Key Features:**
- Plans `src/` directory structure (NOT `app/`)
- Plans React Router routes (NOT Next.js file-based)
- Outputs Router.tsx specification
- No Server Components concepts

**Implementation Checklist:**
- [x] Create `architecture-agent.ts` file ✅
- [x] Extend `BaseAgent` class ✅
- [x] Implement `execute()` method ✅
- [x] Build architecture planning prompt ✅
- [x] Parse JSON response from AI ✅
- [x] Validate architecture structure ✅
- [x] Return `Architecture` object ✅

**Testing:**
- [x] Create test function that calls Architecture Agent ✅
- [x] Test with: "Create a simple todo app" ✅
- [x] Verify output has: pages, router, components ✅
- [x] Verify no Next.js references in output ✅

---

### Step 2.2: Create Architecture Prompt
**File:** Update `supabase/functions/_shared/prompts.ts`

**Purpose:** Build AI prompt for React + Vite architecture planning

**Prompt Requirements:**
```typescript
function buildArchitecturePrompt(parsedIntent: ParsedIntent): string {
  // Return prompt that instructs AI to:
  // 1. Plan React + Vite app (NOT Next.js)
  // 2. Use React Router for navigation
  // 3. Structure: src/pages/, src/components/, src/Router.tsx
  // 4. Output JSON matching Architecture interface
}
```

**Prompt Content:**
- System context: "You are an expert React architect"
- Framework: React + Vite (explicitly state NOT Next.js)
- Routing: React Router (react-router-dom)
- File structure: src/ directory layout
- Output format: JSON schema
- Examples: Show sample architecture JSON

**Testing:**
- [x] Test prompt with different app types ✅ (4 scenarios: todo, dashboard, social, ecommerce)
- [x] Verify AI returns valid JSON ✅
- [x] Verify no Next.js patterns in AI output ✅
- [x] Verify Router.tsx is included for multi-page apps ✅

---

## **PHASE 3: BUILD FRONTEND AGENT (React + Vite Code Generation)**

### Step 3.1: Create Frontend Agent
**File:** `supabase/functions/_shared/frontend-agent.ts`

**Purpose:** Generate complete React + Vite code for all components and pages

**Agent Responsibilities:**
1. Generate `index.html` (Vite entry point)
2. Generate `src/main.tsx` (React entry point)
3. Generate `src/App.tsx` (Root component)
4. Generate `src/Router.tsx` (React Router configuration)
5. Generate all page components (src/pages/*.tsx)
6. Generate all shared components (src/components/*.tsx)
7. Generate `src/index.css` (Tailwind directives)
8. Generate Supabase client (if needed)

**Key Differences from Old Frontend Agent:**
- Generates Vite structure (NOT Next.js)
- Uses React Router (NOT Next.js Link)
- No `'use client'` directives
- Uses `import.meta.env` (NOT process.env)
- Entry point: index.html + src/main.tsx

**Implementation Checklist:**
- [x] Create `frontend-agent.ts` file ✅
- [x] Extend `BaseAgent` class ✅
- [x] Implement `execute()` method ✅
- [x] Build frontend code generation prompt ✅
- [x] Parse JSON response (files object) ✅
- [x] Validate required files exist ✅
- [x] Return files: Record<string, string> ✅

**Required Files in Output:**
```
index.html              # Vite entry HTML
src/
├── main.tsx            # ReactDOM.createRoot entry
├── App.tsx             # Root component
├── Router.tsx          # React Router config (if multi-page)
├── index.css           # Tailwind directives
├── pages/
│   ├── Home.tsx
│   └── Dashboard.tsx
├── components/
│   ├── Navigation.tsx
│   └── ...
└── lib/
    └── supabase.ts     # If needsDatabase
```

**Testing:**
- [x] Test with simple single-page app ✅
- [x] Test with multi-page app (verify Router.tsx) ✅
- [x] Verify index.html contains script tag ✅
- [x] Verify main.tsx has ReactDOM.createRoot ✅
- [x] Verify no Next.js imports in any file ✅

---

### Step 3.2: Create Frontend Generation Prompt
**File:** Update `supabase/functions/_shared/prompts.ts`

**Purpose:** Build AI prompt for React + Vite code generation

**Prompt Requirements:**
```typescript
function buildFrontendPrompt(
  parsedIntent: ParsedIntent,
  architecture: Architecture
): string {
  // Return prompt that instructs AI to:
  // 1. Generate React + Vite code (NOT Next.js)
  // 2. Use React Router for navigation
  // 3. Generate complete file structure
  // 4. Output JSON: { "file/path.tsx": "code..." }
}
```

**Prompt Content:**
- System context: "You are an expert React + TypeScript developer"
- Framework: React + Vite
- Routing: React Router examples
- File structure: Show complete src/ structure
- Code patterns: React hooks, component exports
- FORBIDDEN: Next.js imports, 'use client', process.env
- Output format: JSON files object

**Code Templates to Include:**

**index.html:**
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>App Name</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**src/main.tsx:**
```typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

**src/index.css:**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**src/Router.tsx:**
```typescript
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}
```

**Testing:**
- [x] Test prompt with Architecture output ✅
- [x] Verify AI generates all required files ✅
- [x] Verify React Router is used correctly ✅
- [x] Verify no Next.js patterns appear ✅

---

## **PHASE 4: BUILD FIXING/ITERATION AGENT (NEW - CRITICAL)**

### Step 4.1: Create Fixing Agent with Loop
**File:** `supabase/functions/_shared/fixing-agent.ts`

**Purpose:** Iteratively validate and fix code until error-free (max 3 iterations)

**Agent Flow:**
```
INPUT: files (Record<string, string>)
  ↓
LOOP (max 3 iterations):
  1. Validate code → detect errors
  2. If no errors → return files (SUCCESS)
  3. If errors → fix with AI
  4. Update files → next iteration
  ↓
OUTPUT: fixed files or best attempt after 3 iterations
```

**Error Detection Types:**
1. **Import Errors:**
   - Missing React imports (useState, useEffect)
   - Missing React Router imports (Link, Route, BrowserRouter)
   - Forbidden Next.js imports (next/link, next/router)

2. **Vite-specific Errors:**
   - Using `process.env` instead of `import.meta.env`
   - Using `'use client'` directive (Next.js only)

3. **React Errors:**
   - Missing component exports
   - Invalid component patterns
   - Improper hook usage

4. **Router Errors:**
   - Multi-page app missing Router.tsx
   - Invalid React Router configuration

5. **Required Files:**
   - Missing index.html
   - Missing src/main.tsx
   - Missing src/App.tsx

**Validation Logic:**
```typescript
async validateCode(files: Record<string, string>): Promise<CodeError[]> {
  const errors: CodeError[] = []

  for (const [filePath, content] of Object.entries(files)) {
    // Check 1: React imports
    if (uses React hooks && missing imports) {
      errors.push({ file, message: 'Missing React imports', type: 'import' })
    }

    // Check 2: React Router imports
    if (uses Router components && missing imports) {
      errors.push({ file, message: 'Missing React Router imports', type: 'import' })
    }

    // Check 3: Forbidden Next.js imports
    if (contains 'next/' imports) {
      errors.push({ file, message: 'Forbidden Next.js imports', type: 'import' })
    }

    // Check 4: Vite patterns
    if (uses process.env) {
      errors.push({ file, message: 'Use import.meta.env for Vite', type: 'vite' })
    }

    // Check 5: Component exports
    if (component file && no export) {
      errors.push({ file, message: 'Missing export', type: 'react' })
    }
  }

  return errors
}
```

**Fixing Logic:**
```typescript
async fixErrors(
  files: Record<string, string>,
  errors: CodeError[]
): Promise<Record<string, string>> {
  // Build prompt with:
  // 1. List of errors
  // 2. Current code
  // 3. Fixing instructions

  // Call AI to fix errors
  const fixedFiles = await callAI(fixingPrompt)

  return fixedFiles
}
```

**Implementation Checklist:**
- [x] Create `fixing-agent.ts` file ✅
- [x] Extend `BaseAgent` class ✅
- [x] Implement `validateCode()` method ✅
- [x] Implement `fixErrors()` method ✅
- [x] Implement main `execute()` loop ✅
- [x] Add MAX_ITERATIONS constant (3) ✅
- [x] Log each iteration for debugging ✅

**Testing:**
- [x] Test with clean code (should pass iteration 1) ✅
- [x] Test with missing React import (should fix) ✅
- [x] Test with Next.js import (should replace with React Router) ✅
- [x] Test with multiple errors (should fix all) ✅
- [x] Test with unfixable error (should complete after 3 iterations) ✅

---

### Step 4.2: Create Fixing Prompt
**File:** Update `supabase/functions/_shared/prompts.ts`

**Purpose:** Build AI prompt for error fixing

**Prompt Requirements:**
```typescript
function buildFixingPrompt(
  files: Record<string, string>,
  errors: CodeError[]
): string {
  // Return prompt that instructs AI to:
  // 1. Review list of errors
  // 2. Review current code
  // 3. Fix all errors
  // 4. Return complete fixed files as JSON
}
```

**Prompt Content:**
- List all errors with file paths
- Show current code
- Fixing rules:
  - Add missing imports
  - Remove Next.js imports
  - Fix Vite patterns
  - Add missing exports
- Output format: JSON files object

**Testing:**
- [x] Test prompt with sample errors ✅
- [x] Verify AI fixes all errors ✅
- [x] Verify AI returns valid JSON ✅
- [x] Verify fixed code is correct ✅

---

## **PHASE 5: BUILD TESTING AGENT (Lightweight Final Validation)**

### Step 5.1: Create Testing Agent
**File:** `supabase/functions/_shared/testing-agent.ts`

**Purpose:** Final validation of code (non-blocking, warnings only)

**Agent Responsibilities:**
1. Check required files exist
2. Validate React imports
3. Validate React Router setup
4. Check for forbidden patterns
5. Verify Tailwind CSS setup
6. Return validation results + warnings

**Key Feature:** Non-blocking - always returns success with warnings

**Validation Checks:**
```typescript
interface ValidationCheck {
  name: string
  passed: boolean
  message?: string
}

interface TestingResults {
  allPassed: boolean
  checks: ValidationCheck[]
  warnings: string[]
  fileCount: number
}
```

**Checks to Perform:**
- [x] Required files: index.html, src/main.tsx, src/App.tsx, src/index.css
- [x] React imports: Check hooks have imports
- [x] React Router: Multi-page has Router.tsx
- [x] No Next.js imports: No 'next/' in any file
- [x] Vite patterns: No process.env usage
- [x] No 'use client' directives
- [x] Tailwind directives in index.css
- [x] Component exports present

**Implementation Checklist:**
- [x] Create `testing-agent.ts` file
- [x] Extend `BaseAgent` class
- [x] Implement all validation checks
- [x] Always return success (non-blocking)
- [x] Return detailed warnings array

**Testing:**
- [x] Test with valid code (all checks pass)
- [x] Test with missing file (should warn)
- [x] Test with missing import (should warn)
- [x] Verify agent never fails (always success)

---

## **PHASE 6: BUILD ORCHESTRATOR (Coordinate All Agents)**

### Step 6.1: Create Orchestrator
**File:** `supabase/functions/_shared/orchestrator.ts`

**Purpose:** Coordinate all agents in specific sequence

**Agent Sequence:**
```
1. Architecture Agent  → Plan structure
2. Frontend Agent      → Generate code
3. Fixing Agent        → Loop until clean ← NEW CRITICAL STEP
4. Testing Agent       → Final validation
```

**Orchestrator Flow:**
```typescript
async orchestrate(parsedIntent: ParsedIntent, onProgress?: Function) {
  // PHASE 1: Architecture Planning
  onProgress('🏗️ Planning architecture...')
  const architecture = await architectureAgent.execute(...)

  // PHASE 2: Frontend Generation
  onProgress('⚛️ Generating components...')
  let files = await frontendAgent.execute(...)

  // PHASE 3: Fixing & Iteration (CRITICAL - BLOCKS UNTIL CLEAN)
  onProgress('🔧 Fixing Agent validating...')
  files = await fixingAgent.execute({ files })

  // PHASE 4: Final Testing (non-blocking)
  onProgress('🧪 Running tests...')
  const results = await testingAgent.execute({ files })

  return { success: true, files, architecture, metadata }
}
```

**Implementation Checklist:**
- [x] Create `orchestrator.ts` file
- [x] Implement `registerAgent()` method
- [x] Implement `orchestrate()` method
- [x] Add progress callback support
- [x] Calculate timing metadata
- [x] Handle errors gracefully

**Testing:**
- [x] Test complete flow with simple app
- [x] Test complete flow with multi-page app
- [x] Verify progress callbacks fire
- [x] Verify metadata is returned
- [x] Test error handling

---

## **PHASE 7: UPDATE BOILERPLATE FILES (Vite Config)**

### Step 7.1: Update orchestrate-app Endpoint
**File:** `supabase/functions/orchestrate-app/index.ts`

**Purpose:** Replace Next.js boilerplate with Vite boilerplate

**Boilerplate Files to Add:**

**1. package.json (Vite)**
```json
{
  "name": "app-name",
  "type": "module",
  "version": "0.1.0",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.22.0",
    "@supabase/supabase-js": "^2.39.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.1.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

**2. vite.config.ts**
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
```

**3. tsconfig.json (Vite)**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

**4. tailwind.config.ts**
```typescript
import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}

export default config
```

**5. postcss.config.mjs**
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

**Files to REMOVE:**
- ❌ next.config.mjs
- ❌ next.config.ts
- ❌ app/layout.tsx references

**Implementation Checklist:**
- [x] Update orchestrate-app/index.ts
- [x] Replace package.json generation
- [x] Add vite.config.ts generation
- [x] Update tsconfig.json generation
- [x] Update tailwind.config.ts generation
- [x] Add postcss.config.mjs generation
- [x] Remove Next.js config files

**Testing:**
- [x] Test generated boilerplate files
- [x] Verify package.json has Vite scripts
- [x] Verify vite.config.ts is valid
- [x] Verify tsconfig.json works with Vite

---

## **PHASE 8: UPDATE WEBCONTAINER (Full Cleanup + Vite)**

### Step 8.1: Update WebContainer Cleanup
**File:** `components/ui/webcontainer-preview.tsx`

**Purpose:** Full filesystem cleanup before each mount

**Current Issue:** WebContainer.mount() MERGES files (doesn't replace)

**Solution:** Delete ALL directories before mounting

**Cleanup Code:**
```typescript
// Before mounting files:
setTerminalOutput(prev => [...prev, '🧹 Cleaning WebContainer...'])

try {
  // Delete ALL possible directories
  const dirsToDelete = [
    'src',       // React source
    'app',       // Old Next.js
    'pages',     // Old Next.js
    'components',// Standalone components
    'lib',       // Utilities
    'node_modules', // Dependencies
    'dist',      // Build output
    '.next'      // Next.js cache
  ]

  for (const dir of dirsToDelete) {
    try {
      await webcontainer.fs.rm(dir, { recursive: true, force: true })
    } catch (e) {
      // Directory doesn't exist - that's fine
    }
  }

  setTerminalOutput(prev => [...prev, '✅ Clean state achieved'])
} catch (e) {
  console.error('Cleanup error:', e)
}

// NOW mount fresh files
await webcontainer.mount(tree)
```

**Terminal Commands (Vite):**
```typescript
// OLD: npm run dev (Next.js)
// NEW: npm run dev (Vite)

// Install dependencies
const installProcess = await webcontainer.spawn('npm', ['install'])

// Run Vite dev server
const devProcess = await webcontainer.spawn('npm', ['run', 'dev'])
```

**Implementation Checklist:**
- [ ] Read current webcontainer-preview.tsx
- [ ] Add comprehensive cleanup before mount
- [ ] Update terminal commands for Vite
- [ ] Update progress messages
- [ ] Test cleanup works between generations

**Testing:**
- [ ] Generate app #1 → verify src/ exists
- [ ] Generate app #2 → verify no files from app #1
- [ ] Terminal shows "🧹 Cleaning WebContainer"
- [ ] Vite dev server starts successfully

---

## **PHASE 9: INTEGRATION & TESTING**

### Step 9.1: Test Individual Agents
**Test Each Agent Independently**

**Architecture Agent Test:**
```typescript
// Test case: Simple single-page app
const parsedIntent = {
  appName: "Counter App",
  appType: "crud-app",
  features: ["increment", "decrement", "reset"],
  needsDatabase: false
}

// Expected: 1 page, no Router.tsx
```

**Frontend Agent Test:**
```typescript
// Test case: Multi-page app
const architecture = {
  pages: [
    { path: "/", name: "Home", ... },
    { path: "/about", name: "About", ... }
  ],
  router: { file: "src/Router.tsx", ... }
}

// Expected: Router.tsx with 2 routes
```

**Fixing Agent Test:**
```typescript
// Test case: Code with missing imports
const files = {
  "src/pages/Home.tsx": `
    export default function Home() {
      const [count, setCount] = useState(0)
      // Missing: import { useState } from 'react'
      return <div>Count: {count}</div>
    }
  `
}

// Expected: Fixing Agent adds import
```

**Testing Agent Test:**
```typescript
// Test case: Valid React + Vite code
const files = {
  "index.html": "...",
  "src/main.tsx": "...",
  "src/App.tsx": "..."
}

// Expected: All checks pass
```

**Testing Checklist:**
- [ ] Architecture Agent: Single-page app
- [ ] Architecture Agent: Multi-page app
- [ ] Frontend Agent: Generates all files
- [ ] Frontend Agent: Router.tsx for multi-page
- [ ] Fixing Agent: Fixes missing imports
- [ ] Fixing Agent: Removes Next.js imports
- [ ] Fixing Agent: Handles multiple iterations
- [ ] Testing Agent: Validates clean code
- [ ] Testing Agent: Returns warnings

---

### Step 9.2: Test Orchestrator Flow
**Test Complete End-to-End Generation**

**Test Case 1: Simple Counter App**
```
Prompt: "Create a simple counter app"

Expected Flow:
1. Architecture: 1 page (Home)
2. Frontend: index.html, src/main.tsx, src/App.tsx, src/pages/Home.tsx
3. Fixing: 0 errors found (clean code)
4. Testing: All checks pass

Expected Files:
- index.html
- src/main.tsx
- src/App.tsx
- src/index.css
- src/pages/Home.tsx
- package.json (Vite)
- vite.config.ts
- tsconfig.json
- tailwind.config.ts
- postcss.config.mjs
```

**Test Case 2: Todo App with Multiple Pages**
```
Prompt: "Create a todo app with home and dashboard pages"

Expected Flow:
1. Architecture: 2 pages (Home, Dashboard), Router.tsx
2. Frontend: All pages + Router.tsx
3. Fixing: Maybe 1-2 import errors (should fix)
4. Testing: All checks pass

Expected Files:
- All boilerplate files
- src/Router.tsx
- src/pages/Home.tsx
- src/pages/Dashboard.tsx
- src/components/Navigation.tsx
- src/components/TodoItem.tsx
```

**Test Case 3: Intentional Error Test**
```
Manually inject error: Remove React import from Home.tsx

Expected Flow:
1. Architecture: Normal
2. Frontend: Generates with error
3. Fixing: Iteration 1 - detects missing import, fixes it
4. Testing: All checks pass

Expected Result: Code is fixed and clean
```

**Testing Checklist:**
- [ ] Test Case 1: Simple app
- [ ] Test Case 2: Multi-page app
- [ ] Test Case 3: Error fixing
- [ ] Verify progress callbacks fire
- [ ] Verify metadata is correct
- [ ] Verify all boilerplate files included

---

### Step 9.3: Test WebContainer Preview
**Test Generated Apps Load in Browser**

**Test Steps:**
1. Navigate to http://localhost:3000 (VIBD frontend)
2. Generate simple counter app
3. Wait for generation to complete
4. Check WebContainer terminal output
5. Check preview iframe loads

**Expected Terminal Output:**
```
🧹 Cleaning WebContainer...
✅ Clean state achieved
📁 Mounting generated files...
📦 Installing dependencies...
added 250 packages in 15s
🚀 Starting Vite dev server...
VITE v5.1.0  ready in 500 ms
➜  Local:   http://localhost:5173/
```

**Expected Preview:**
- Counter app loads in iframe
- Buttons work (increment, decrement, reset)
- No console errors
- React DevTools detects React app

**Testing Checklist:**
- [ ] WebContainer cleanup runs
- [ ] npm install succeeds
- [ ] Vite dev server starts
- [ ] Preview loads in iframe
- [ ] App functionality works
- [ ] No console errors

---

### Step 9.4: Test Sequential Generations
**Test Multiple Apps in Sequence**

**Test Steps:**
1. Generate App #1: Counter app
2. Wait for preview to load
3. Generate App #2: Todo app
4. Wait for preview to load
5. Verify no files from App #1 remain

**Expected Behavior:**
- App #1: src/pages/Home.tsx (counter)
- WebContainer cleanup runs
- App #2: src/pages/Home.tsx (todo), src/pages/Dashboard.tsx
- No counter code remains
- Preview shows todo app (not counter)

**Testing Checklist:**
- [ ] Generate App #1
- [ ] Verify App #1 loads
- [ ] Generate App #2
- [ ] Verify cleanup message appears
- [ ] Verify App #2 loads
- [ ] Verify no App #1 files remain

---

## **PHASE 10: DOCUMENTATION & POLISH**

### Step 10.1: Update Documentation
**Files to Update:**

**1. CLAUDE.md**
- Update tech stack section
- Change from Next.js to React + Vite
- Update generated app structure
- Update development commands

**2. README.md**
- Update project description
- Update feature list
- Add Fixing Agent feature
- Update tech stack

**3. DEVELOPMENT_PLAN.md**
- Mark React + Vite migration as complete
- Update roadmap
- Add future enhancements

**Documentation Checklist:**
- [ ] Update CLAUDE.md tech stack
- [ ] Update README.md
- [ ] Update DEVELOPMENT_PLAN.md
- [ ] Add migration notes
- [ ] Document Fixing Agent

---

### Step 10.2: Polish User Experience
**UI/UX Improvements:**

**Progress Messages:**
```
OLD: "Generating app..."
NEW: "🏗️ Planning React + Vite architecture..."
     "⚛️ Generating React components..."
     "🔧 Fixing Agent validating code... (iteration 1/3)"
     "🧪 Running final tests..."
     "✅ Generation complete!"
```

**Terminal Output:**
```
🧹 Cleaning WebContainer for fresh start...
✅ Clean state achieved
📁 Mounting generated files...
📦 Installing dependencies...
  added 250 packages in 15s
🚀 Starting Vite dev server...
  VITE v5.1.0  ready in 500 ms
  ➜  Local: http://localhost:5173/
✅ Preview ready!
```

**Error Messages:**
```
OLD: "Generation failed"
NEW: "❌ Error in Frontend Agent: Missing architecture plan"
     "🔧 Fixing Agent found 3 errors - fixing..."
     "⚠️ Max iterations reached - some errors may remain"
```

**Checklist:**
- [ ] Update progress messages
- [ ] Add emoji indicators
- [ ] Improve terminal output
- [ ] Add clear error messages
- [ ] Test all message flows

---

## **PHASE 11: PERFORMANCE OPTIMIZATION (Optional)**

### Step 11.1: Optimize AI Calls
**Reduce Token Usage:**
- Cache architecture prompts
- Reuse component patterns
- Optimize prompt length

### Step 11.2: Optimize WebContainer
**Faster Loading:**
- Preload common dependencies
- Cache npm packages
- Optimize file mounting

### Step 11.3: Add Caching
**Cache Strategy:**
- Cache successful generations
- Cache boilerplate files
- Cache AI responses

---

## 📊 SUCCESS METRICS

### Definition of Done
- [ ] All old Next.js agent files deleted
- [ ] Architecture Agent generates React Router plans
- [ ] Frontend Agent generates React + Vite code
- [ ] Fixing Agent loops until code is error-free (max 3 iterations)
- [ ] Testing Agent validates and returns warnings
- [ ] Orchestrator coordinates all agents successfully
- [ ] WebContainer cleanup works between generations
- [ ] Vite dev server starts successfully
- [ ] Preview loads in iframe without errors
- [ ] No Next.js patterns in generated code
- [ ] All tests pass

### Quality Metrics
- **Error Rate:** < 5% generation failures
- **Fixing Success:** > 90% errors fixed by Fixing Agent
- **Generation Time:** < 60 seconds average
- **Preview Load Time:** < 30 seconds average

---

## 🚀 FUTURE ENHANCEMENTS

### Post-Migration Features
1. **Visual Editing** (like Lovable)
   - Click-to-edit components
   - AST-based code manipulation
   - Real-time preview updates

2. **Agent Mode** (Autonomous)
   - Explore codebase automatically
   - Debug errors independently
   - Web search for solutions

3. **Deployment**
   - vibd.com subdomains
   - Vercel integration
   - GitHub export

4. **Multi-file Editing**
   - Targeted file updates
   - No full regeneration
   - Context-aware edits

---

## 📝 IMPLEMENTATION NOTES

### Key Decisions
1. **Why Delete Everything?**
   - Clean slate prevents confusion
   - No migration complexity
   - Development phase allows this

2. **Why Fixing Agent Loop?**
   - AI can make mistakes
   - Self-correcting system
   - Higher quality output

3. **Why WebContainer Full Cleanup?**
   - .mount() merges files
   - Previous files persist
   - Clean state required

### Risks & Mitigation
1. **Risk:** Fixing Agent fails to fix error
   - **Mitigation:** Max 3 iterations, return best attempt

2. **Risk:** WebContainer cleanup too slow
   - **Mitigation:** Parallel deletion, optimize selectively

3. **Risk:** Vite builds fail in WebContainer
   - **Mitigation:** Test thoroughly, add fallbacks

---

## 🎯 NEXT STEPS

1. **Review this plan with team**
2. **Approve approach**
3. **Start with Phase 1 (Cleanup)**
4. **Implement step-by-step**
5. **Test after each phase**
6. **Iterate based on results**

---

**Plan Created:** October 27, 2025
**Last Updated:** October 27, 2025
**Status:** Awaiting Approval
