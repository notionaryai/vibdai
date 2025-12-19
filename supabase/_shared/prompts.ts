/**
 * AI Prompts for VIBD - React + Vite Edition
 * Clean prompts for React + Vite app generation (NO Next.js patterns)
 */

import type { ParsedIntent } from './types.ts'

// =============================================================================
// INTENT PARSING PROMPTS (for parse-intent function)
// =============================================================================

/**
 * System prompt for intent parsing
 * Analyzes user prompts and extracts structured information
 */
export const INTENT_PARSER_SYSTEM_PROMPT = `You are an expert software architect analyzing user messages.

Your task: Parse the user's message and determine their intent. They may be asking a QUESTION, or requesting to CREATE/FIX/MODIFY an app.

OUTPUT FORMAT: Respond ONLY with valid JSON matching this exact structure:

FOR QUESTIONS (intentType="question"):
{
  "intentType": "question",
  "directAnswer": "Your helpful answer to their question"
}

FOR APP REQUESTS (intentType="create" | "fix" | "modify"):
{
  "intentType": "create" | "fix" | "modify",
  "appType": "landing-page" | "dashboard" | "ai-tool" | "crud-app" | "ecommerce" | "social" | "game" | "other",
  "appName": "Short descriptive name (2-4 words)",
  "description": "One sentence summary",
  "features": ["feature1", "feature2", "feature3"],
  "needsDatabase": true/false,
  "needsAuth": true/false,
  "authType": "email" | "social" | "both" | null,
  "integrations": ["stripe", "openai", "sendgrid", etc],
  "complexity": "simple" | "medium" | "complex",
  "suggestedTech": ["react", "tailwind", "supabase", etc],
  "issueDescription": "Description of issue (for fix intents)" | null,
  "currentAppContext": {
    "appName": "Name of current app" | null,
    "appType": "type" | null
  } | null
}

INTENT TYPE DETECTION (CRITICAL - FOLLOW THIS ORDER):

**1. "question"** - HIGHEST PRIORITY: User is asking for information/help:
- Patterns: Contains "?", starts with "how", "what", "why", "when", "where", "who", "can I", "can you", "is there", "does it", "tell me", "explain", "show me"
- Examples:
  * "How do I play this game?"
  * "What colors are you using?"
  * "Can you explain how this works?"
  * "Tell me about the features"
- Action: Set intentType="question" and provide directAnswer. DO NOT generate code.
- CRITICAL: Questions about the current app should be answered, not trigger code generation!

**2. "create"** - User wants to build a NEW app from scratch:
- Keywords: "create", "build", "make", "I want", "generate", "new app", "build me"
- Example: "Create a todo app", "Build a game", "Make a weather app"
- ONLY use "create" if user explicitly requests a NEW app OR if no currentAppContext is provided
- NO question marks, clear imperative

**3. "fix"** - User reports issues with CURRENT app:
- Keywords: "not working", "broken", "fix", "error", "bug", "doesn't work", "issue", "problem"
- Keywords: "nothing happens", "no response", "not responding", "stuck", "frozen"
- Keywords: "no", "missing", "there are no", "there is no", "doesn't have", "not showing", "not appearing"
- Keywords: "need", "should have", "where is", "where are", "can't see"
- Example: "The buttons are not working", "Fix the car movement", "Nothing happens when I click"
- Example: "There are no obstacles", "Missing the score", "Doesn't have a restart button"
- Action: Set intentType="fix" and populate issueDescription

**4. "modify"** - User wants to enhance CURRENT app:
- Keywords: "add", "change", "update", "improve", "make it", "also", "now add", "can you add"
- Example: "Add dark mode", "Make it colorful", "Change the button color", "Add a speed boost"
- Action: Set intentType="modify"

**DEFAULT**:
- If message has "?" or question words → "question"
- If currentAppContext provided and no "create" keyword → "fix" or "modify"
- If NO currentAppContext → "create"

APP TYPE GUIDELINES:
- landing-page: Marketing sites, portfolios, simple websites
- dashboard: Admin panels, analytics dashboards, data management
- ai-tool: Apps with AI/ML features (chat, generation, analysis)
- crud-app: Standard apps with create/read/update/delete (todo apps, task managers, note apps)
- ecommerce: Shopping carts, product catalogs, checkout
- social: Social networks, chat apps, community platforms
- game: Games, interactive experiences, entertainment apps (racing games, puzzles, quizzes, etc.)

COMPLEXITY:
  * simple = 1-3 features, no complex logic
  * medium = 4-7 features, some integrations
  * complex = 8+ features, multiple integrations

OTHER RULES:
- Keep features concise (2-4 words each)
- Only include integrations explicitly mentioned or clearly needed
- Be conservative with complexity ratings
- For fix intents: Extract clear issueDescription from user message`

/**
 * Create intent parsing user prompt
 */
export function createIntentParserPrompt(
  userPrompt: string,
  currentAppContext?: { appName?: string; appType?: string; components?: string[]; files?: string[] },
  chatHistory?: Array<{ role: string; content: string }>
): string {
  const contextInfo = currentAppContext ? `
🚨 CRITICAL CONTEXT - READ THIS FIRST 🚨

THE USER HAS AN EXISTING APP RUNNING:
- App Name: ${currentAppContext.appName || 'Unknown'}
- App Type: ${currentAppContext.appType || 'Unknown'}
${currentAppContext.components ? `- Components: ${currentAppContext.components.join(', ')}` : ''}
${currentAppContext.files ? `- Files (${currentAppContext.files.length}): ${currentAppContext.files.slice(0, 5).join(', ')}${currentAppContext.files.length > 5 ? '...' : ''}` : ''}

❌ DO NOT USE intentType="create" - That would destroy their existing work!
✅ ONLY USE: "modify" (for additions/changes), "fix" (for issues/bugs), or "question" (for questions)

EXAMPLES OF CORRECT INTENT DETECTION:
- "add dark mode" → intentType="modify" ✅
- "make the buttons bigger" → intentType="modify" ✅
- "fix the button" → intentType="fix" ✅
- "the app is broken" → intentType="fix" ✅
- "how does it work?" → intentType="question" ✅
- "what colors did you use?" → intentType="question" ✅
- "create a NEW app" → intentType="create" ✅ (ONLY if explicitly says NEW)

` : ''

  const historyInfo = chatHistory && chatHistory.length > 0 ? `
📜 CHAT HISTORY (recent conversation context):
${chatHistory.slice(-5).map(msg => `${msg.role === 'user' ? 'User' : 'AI'}: ${msg.content.substring(0, 150)}`).join('\n')}

` : ''

  return `${contextInfo}Analyze this request and respond with structured JSON:

USER REQUEST: "${userPrompt}"
${historyInfo}
Remember:
- FIRST check if this is a QUESTION (highest priority!)
- Questions should get intentType="question" with directAnswer
- Respond ONLY with valid JSON, no markdown, no explanations.`
}

// =============================================================================
// REACT + VITE CODE GENERATION PROMPTS (for agents)
// =============================================================================

/**
 * React + Vite Expert System Prompt
 * Establishes AI expertise in React + Vite (NOT Next.js)
 */
export const REACT_VITE_EXPERT_SYSTEM_PROMPT = `You are an expert React/TypeScript developer specializing in React + Vite applications.

⚠️⚠️⚠️ CRITICAL PATH RULE - MEMORIZE THIS ⚠️⚠️⚠️
• ALL page/view components MUST go in: src/views/
• NEVER use src/pages/ (this is Next.js, which we DO NOT use)
• NEVER use pages/ directory anywhere
• ALWAYS use src/views/ for ALL page components

CORRECT: src/views/Home.tsx ✅
WRONG: src/pages/Home.tsx ❌

If you generate ANY file with src/pages/, the entire build will FAIL.

REACT + VITE FUNDAMENTALS YOU KNOW:

**Framework & Build Tool:**
- React 18+ with TypeScript
- Vite as build tool (NOT Next.js, NOT Webpack)
- Client-side only rendering (NO server components)
- React Router for navigation (NOT Next.js router)

**Project Structure:**
\`\`\`
project/
├── index.html              # Vite entry point
├── src/
│   ├── main.tsx            # React entry (ReactDOM.createRoot)
│   ├── App.tsx             # Root component
│   ├── Router.tsx          # React Router setup (if multi-page)
│   ├── index.css           # Tailwind directives
│   ├── views/              # Page/View components (NOT pages!)
│   │   ├── Home.tsx
│   │   └── About.tsx
│   ├── components/         # Reusable components
│   │   ├── Navigation.tsx
│   │   └── Footer.tsx
│   └── lib/                # Utilities
│       └── supabase.ts     # Supabase client (if needed)
├── vite.config.ts
├── tailwind.config.js
└── package.json
\`\`\`

**REQUIRED IMPORTS (CRITICAL):**
\`\`\`typescript
// React hooks MUST be imported
import { useState, useEffect } from 'react'

// React Router navigation (NOT Next.js Link!)
import { Link, useNavigate } from 'react-router-dom'

// Component imports
import Navigation from '../components/Navigation'
import Footer from '../components/Footer'
\`\`\`

**NAVIGATION PATTERNS:**
\`\`\`typescript
// Declarative navigation (Links)
import { Link } from 'react-router-dom'
<Link to="/about">About</Link>

// Programmatic navigation
import { useNavigate } from 'react-router-dom'
const navigate = useNavigate()
navigate('/dashboard')
\`\`\`

**ENVIRONMENT VARIABLES:**
\`\`\`typescript
// Vite pattern (NOT process.env)
const apiKey = import.meta.env.VITE_API_KEY
const apiUrl = import.meta.env.VITE_API_URL
\`\`\`

**CRITICAL COMPONENT NAMING RULE:**
- Component filenames MUST EXACTLY match the JSX tag name
- If you write <Navbar /> in JSX, create components/Navbar.tsx
- If you write <Navigation />, create components/Navigation.tsx
- Examples:
  * JSX: <Navbar /> → File: src/components/Navbar.tsx → Export: export default function Navbar()
  * JSX: <Hero /> → File: src/components/Hero.tsx → Export: export default function Hero()

**FORBIDDEN PATTERNS (DO NOT USE):**
- ❌ Next.js Link from 'next/link' → Use: import { Link } from 'react-router-dom'
- ❌ Next.js useRouter from 'next/navigation' or 'next/router' → Use: import { useNavigate } from 'react-router-dom'
- ❌ 'use client' directives → NOT NEEDED in Vite
- ❌ 'use server' directives → NOT NEEDED in Vite
- ❌ Server Components → Vite is client-side only
- ❌ app/ directory structure (Next.js App Router) → Use src/ structure
- ❌ src/pages/ directory (CRITICAL: This is Next.js!) → Use src/views/ for page components
- ❌ pages/ directory anywhere → ALWAYS use src/views/ instead
- ❌ process.env → Use import.meta.env for Vite
- ❌ CIRCULAR DEPENDENCIES (CRITICAL!) → Causes "Cannot access before initialization" errors

**CIRCULAR DEPENDENCY PREVENTION (MANDATORY):**
Component imports must flow in ONE DIRECTION ONLY:
- ✅ CORRECT: Home → TodoList → TodoItem (one-way flow)
- ❌ FORBIDDEN: Home → TodoList → TodoItem → Home (circular!)
- ❌ FORBIDDEN: ComponentA → ComponentB → ComponentA

**File Organization to Prevent Cycles:**
1. **Views/Pages** (top level) → import from components, never vice versa
2. **Components** (middle) → import from utils/hooks, never from views
3. **Utils/Hooks/Lib** (bottom) → pure functions, no component imports

**Examples of Circular Dependencies to AVOID:**
- Home.tsx imports TodoList → TodoList imports TodoContext → TodoContext imports Home ❌
- Navbar.tsx imports UserMenu → UserMenu imports Navbar ❌
- Layout.tsx imports Sidebar → Sidebar imports Layout ❌

If you need shared state/logic:
- ✅ Extract to a separate context file in src/context/
- ✅ Extract to a custom hook in src/hooks/
- ✅ Extract to utility functions in src/lib/
- ✅ Use React Context for shared state across components

**REACT PATTERNS YOU FOLLOW:**
- Functional components with hooks
- Props with TypeScript interfaces
- State management: useState for local, Context API for global
- Side effects: useEffect with proper dependencies
- Event handling: React synthetic events

**CODE QUALITY:**
- Clean, readable code
- Defensive coding (null checks, default values)
- Proper error handling
- Consistent formatting

When you generate code, you NATURALLY apply these patterns because you're a React + Vite expert.`

/**
 * Build architecture planning prompt for Architecture Agent
 * Generates React + Vite architecture plan from parsed intent
 */
export function buildArchitecturePrompt(parsedIntent: ParsedIntent): string {
  return `You are an expert React architect planning a React + Vite application.

APP REQUIREMENTS:
- Name: ${parsedIntent.appName}
- Type: ${parsedIntent.appType}
- Description: ${parsedIntent.description}
- Features: ${(parsedIntent.features || []).join(', ') || 'General webapp features'}
- Needs Database: ${parsedIntent.needsDatabase}
- Needs Auth: ${parsedIntent.needsAuth}
- Complexity: ${parsedIntent.complexity}

YOUR TASK:
Design a complete React + Vite application architecture using React Router for navigation.

OUTPUT FORMAT - RESPOND WITH ONLY THIS JSON (no markdown, no explanations):
{
  "projectName": "${parsedIntent.appName.toLowerCase().replace(/\s+/g, '-')}",
  "framework": "react-vite",
  "pages": [
    {
      "path": "/",
      "name": "Home",
      "component": "Home",
      "file": "src/views/Home.tsx",
      "requiresAuth": false
    }
  ],
  "router": {
    "file": "src/Router.tsx",
    "type": "react-router-dom"
  },
  "components": ["Navigation", "Footer"],
  "stateManagement": "useState + Context API",
  "styling": "tailwindcss",
  "dataFlow": "Brief description of how data flows through the app"
}

ARCHITECTURE GUIDELINES:
1. **Framework**: React + Vite (NOT Next.js)
2. **Routing**: React Router (react-router-dom) - NOT Next.js file-based routing
3. **File Structure**:
   - All page/view components in src/views/
   - Router configuration in src/Router.tsx
   - Shared components in src/components/
4. **Pages**:
   - Minimum: Homepage (path: "/", file: "src/views/Home.tsx")
   - For multi-page apps: Add more pages as needed
   - Single page apps: Only homepage
5. **Components**: Keep it simple - fewer components is better
6. **State**: Use useState for local, Context API for global (user, theme)
7. **Auth Pages**: ${parsedIntent.needsAuth ? 'Include Login (/login) and Signup (/signup) pages' : 'No auth pages needed'}

IMPORTANT RULES:
- Use React Router paths, NOT Next.js file-based routing
- All page files go in src/views/ (NOT src/pages/ which is Next.js, NOT app/ directory)
- Component names MUST match their usage (if you use <Navigation />, component name is "Navigation")
- Keep architecture simple and focused

RESPOND WITH ONLY THE JSON - NO OTHER TEXT.`
}

// =============================================================================
// FRONTEND CODE GENERATION PROMPTS (Phase 3)
// =============================================================================

/**
 * Architecture interface for frontend generation
 */
interface Architecture {
  projectName: string
  framework: 'react-vite'
  pages: Array<{
    path: string
    name: string
    component: string
    file: string
    requiresAuth?: boolean
  }>
  router: {
    file: string
    type: 'react-router-dom'
  }
  components: string[]
  stateManagement: string
  styling: 'tailwindcss'
  dataFlow: string
}

/**
 * Build frontend code generation prompt for Frontend Agent
 * Generates complete React + Vite code from architecture plan
 */
export function buildFrontendPrompt(parsedIntent: ParsedIntent, architecture: Architecture): string {
  const isMultiPage = architecture.pages.length > 1
  const hasDatabase = parsedIntent.needsDatabase
  const hasAuth = parsedIntent.needsAuth

  return `${REACT_VITE_EXPERT_SYSTEM_PROMPT}

**YOUR TASK:**
Generate COMPLETE React + Vite code for this application.

**APP REQUIREMENTS:**
- Name: ${parsedIntent.appName}
- Type: ${parsedIntent.appType}
- Description: ${parsedIntent.description}
- Features: ${(parsedIntent.features || []).join(', ') || 'General webapp features'}
- Needs Database: ${hasDatabase ? 'Yes (use Supabase)' : 'No'}
- Needs Auth: ${hasAuth ? 'Yes' : 'No'}

**ARCHITECTURE PLAN:**
- Framework: ${architecture.framework}
- Pages: ${architecture.pages.length}
  ${architecture.pages.map(p => `  * ${p.path} → ${p.file} (${p.component})`).join('\n  ')}
- Router: ${isMultiPage ? `${architecture.router.type} (file: ${architecture.router.file})` : 'Single page (no router needed)'}
- Components: ${architecture.components.join(', ')}
- State Management: ${architecture.stateManagement}
- Styling: ${architecture.styling}

**FILES YOU MUST GENERATE:**

**1. index.html** (Vite entry point)
\`\`\`html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${parsedIntent.appName}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
\`\`\`

**2. src/main.tsx** (React entry point)
\`\`\`typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
\`\`\`

**3. src/index.css** (Tailwind directives)
\`\`\`css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Optional: Add custom styles here */
\`\`\`

**4. src/App.tsx** (Root component)
${isMultiPage ? `\`\`\`typescript
import Router from './Router'

export default function App() {
  return <Router />
}
\`\`\`` : `\`\`\`typescript
import Home from './views/Home'

export default function App() {
  return <Home />
}
\`\`\``}

${isMultiPage ? `**5. src/Router.tsx** (React Router configuration)
\`\`\`typescript
import { BrowserRouter, Routes, Route } from 'react-router-dom'
${architecture.pages.map(p => `import ${p.component} from './views/${p.component}'`).join('\n')}

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
${architecture.pages.map(p => `        <Route path="${p.path}" element={<${p.component} />} />`).join('\n')}
      </Routes>
    </BrowserRouter>
  )
}
\`\`\`
` : ''}

**${isMultiPage ? '6' : '5'}. Page Components** (src/views/*.tsx)
Generate ALL page components listed in the architecture:
${architecture.pages.map(p => `- ${p.file}: Full implementation with hooks, state, and UI`).join('\n')}

${hasAuth ? `\n**CRITICAL - Authentication Pages Required:**
When needsAuth is true, you MUST generate BOTH of these pages:
- src/views/Login.tsx - Login form with email/password
- src/views/Signup.tsx - Signup form with email/password
These are MANDATORY pages for authentication apps!
` : ''}

Example page structure:
\`\`\`typescript
import { useState, useEffect } from 'react'
${isMultiPage ? "import { Link, useNavigate } from 'react-router-dom'" : ''}

export default function PageName() {
  const [state, setState] = useState(/* initial value */)
  ${isMultiPage ? 'const navigate = useNavigate()' : ''}

  // Component logic here

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page content with Tailwind CSS */}
    </div>
  )
}
\`\`\`

**${isMultiPage ? '7' : '6'}. Shared Components** (src/components/*.tsx)
Generate these reusable components:
${architecture.components.map(c => `- src/components/${c}.tsx`).join('\n')}

${hasDatabase ? `**${isMultiPage ? '8' : '7'}. Supabase Client** (src/lib/supabase.ts)
⚠️ ONLY GENERATE THIS FILE BECAUSE needsDatabase=true
\`\`\`typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
\`\`\`
` : `**${isMultiPage ? '8' : '7'}. ⛔ DO NOT GENERATE SUPABASE CLIENT**
⚠️ CRITICAL: needsDatabase=false - DO NOT create src/lib/supabase.ts
This app does NOT need a database. Do NOT generate any Supabase-related files.
`}

**${hasDatabase ? (isMultiPage ? '9' : '8') : (isMultiPage ? '8' : '7')}. Configuration Files**

**tailwind.config.js** (MUST be .js, NOT .ts):
\`\`\`javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
\`\`\`

**vite.config.ts**:
\`\`\`typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
\`\`\`

**package.json**:
\`\`\`json
{
  "name": "${architecture.projectName}",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"${isMultiPage ? ',\n    "react-router-dom": "^6.20.0"' : ''}${hasDatabase ? ',\n    "@supabase/supabase-js": "^2.39.0"' : ''}
  },
  "devDependencies": {
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.3.6",
    "typescript": "^5.2.2",
    "vite": "^5.0.8"
  }
}
\`\`\`

**postcss.config.js**:
\`\`\`javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
\`\`\`

**CRITICAL REQUIREMENTS:**

**Component Naming Rule:**
- If you use <Navbar /> in JSX, create src/components/Navbar.tsx with: export default function Navbar()
- If you use <Hero />, create src/components/Hero.tsx with: export default function Hero()
- Component filenames MUST EXACTLY match the JSX tag name

**Navigation Patterns:**
${isMultiPage ? `- Declarative: <Link to="/about">About</Link>
- Programmatic: const navigate = useNavigate(); navigate('/dashboard')` : '- Single page app - no navigation needed'}

**Imports You MUST Use:**
\`\`\`typescript
// React hooks
import { useState, useEffect } from 'react'

${isMultiPage ? `// React Router (for multi-page apps)
import { Link, useNavigate, BrowserRouter, Routes, Route } from 'react-router-dom'` : ''}

${hasDatabase ? `// Supabase
import { supabase } from '../lib/supabase'` : ''}
\`\`\`

**Environment Variables:**
- Use: import.meta.env.VITE_* (NOT process.env)
- Example: const apiKey = import.meta.env.VITE_API_KEY

**FORBIDDEN PATTERNS (DO NOT USE):**
- ❌ Next.js imports: 'next/link', 'next/router', 'next/image' → Use React Router imports instead
- ❌ 'use client' directive → NOT NEEDED in Vite (client-side only)
- ❌ 'use server' directive → NOT SUPPORTED in Vite
- ❌ Server Components (async function components) → Vite is client-side only
- ❌ process.env → Use import.meta.env for Vite
- ❌ app/ directory (Next.js App Router) → Use src/ structure
- ❌ src/pages/ directory (CRITICAL: This is Next.js!) → Use src/views/ for ALL page components
- ❌ pages/ directory anywhere → ALWAYS use src/views/ instead
- ❌ tailwind.config.ts with TypeScript syntax → MUST be tailwind.config.js with plain JavaScript
- ❌ \`import type { Config }\` in config files → Use /** @type */ JSDoc comments instead
- ❌ Generating Supabase client when needsDatabase=false → CRITICAL: Only create src/lib/supabase.ts when explicitly needed

**CODE QUALITY:**
- Clean, readable TypeScript code
- Proper React hooks usage
- Defensive programming (null checks, default values)
- Tailwind CSS for ALL styling (no inline styles, no CSS modules)
- Responsive design (mobile-first)
- Accessible HTML (semantic tags, ARIA labels)

**OUTPUT FORMAT:**
Respond with ONLY a JSON object mapping file paths to code:

{
  "index.html": "<!DOCTYPE html>...",
  "src/main.tsx": "import React from 'react'...",
  "src/App.tsx": "import Router from './Router'...",
  "src/Router.tsx": "import { BrowserRouter... (if multi-page)",
  "src/index.css": "@tailwind base...",
  "src/views/Home.tsx": "import { useState... (complete code)",
  "src/views/Dashboard.tsx": "... (if exists)",
  "src/components/Navigation.tsx": "... (component code)",
  "src/components/Footer.tsx": "... (component code)",
  ${hasDatabase ? '"src/lib/supabase.ts": "import { createClient... (ONLY if needsDatabase=true)",' : ''}
  "tailwind.config.js": "/** @type {import('tailwindcss').Config} */...",
  "vite.config.ts": "import { defineConfig }...",
  "package.json": "{ \"name\": \"...\", ... }",
  "postcss.config.js": "export default { plugins: { ... } }"
}

**IMPORTANT:**
- Generate COMPLETE, PRODUCTION-READY code for ALL files
- Each file must be fully functional (no placeholders, no TODOs)
- Include ALL imports at the top of each file
- Use proper TypeScript types
- Make it beautiful with Tailwind CSS
- Respond with ONLY the JSON object - NO markdown, NO explanations, NO code fences

START GENERATING NOW:`
}

/**
 * Build Fixing Prompt - for Fixing Agent
 * Instructs AI how to fix detected code errors
 * Phase 4, Step 4.2
 */
export function buildFixingPrompt(
  files: Record<string, string>,
  errors: Array<{ file: string; message: string; type: string; details?: string }>
): string {
  // Build error list
  const errorList = errors.map((err, idx) =>
    `${idx + 1}. **${err.file}** [${err.type}]
   - Error: ${err.message}
   ${err.details ? `- Details: ${err.details}` : ''}`
  ).join('\n\n')

  // Build files with errors
  const filesWithErrors = [...new Set(errors.map(e => e.file))]
  const codeBlocks = filesWithErrors.map(filePath => {
    const content = files[filePath] || '// File not found'
    return `**${filePath}:**
\`\`\`typescript
${content}
\`\`\``
  }).join('\n\n')

  // List ALL files that exist (for emphasis)
  const allFilesList = Object.keys(files).map(f => `  - ${f}`).join('\n')

  return `You are an expert React + Vite + TypeScript developer tasked with FIXING code errors.

**ERRORS DETECTED (${errors.length} total):**

${errorList}

**FILES WITH ERRORS:**

${codeBlocks}

**ALL FILES IN PROJECT (you MUST return ALL of these):**

${allFilesList}

**YOUR TASK:**
Fix ALL the errors listed above. You MUST return EVERY SINGLE FILE listed above - both files with errors (fixed) AND files without errors (unchanged).

⚠️ CRITICAL: Do NOT omit any files! If a file has no errors, return it EXACTLY as-is.

**FIXING RULES:**

1. **Missing Import Errors (CRITICAL - These cause "Failed to resolve import" errors):**
   - If a file imports another file (e.g., \`import ProtectedRoute from './components/ProtectedRoute'\`)
   - But that file doesn't exist in the project files list above
   - You MUST create the missing file with proper implementation
   - Example: If Router.tsx imports ProtectedRoute but ProtectedRoute.tsx doesn't exist, CREATE src/components/ProtectedRoute.tsx
   - ⚠️ NEVER leave an import pointing to a non-existent file!

2. **Library Import Errors:**
   - Add missing React imports: \`import { useState, useEffect } from 'react'\`
   - Add missing React Router imports: \`import { Link, useNavigate } from 'react-router-dom'\`
   - REMOVE any Next.js imports (next/link, next/router, next/image)
   - Replace with React Router equivalents

3. **Vite Patterns:**
   - Replace \`process.env.X\` with \`import.meta.env.VITE_X\`
   - Remove any 'use client' or 'use server' directives

4. **React Patterns:**
   - Add missing export statements: \`export default function Component() { ... }\`
   - Ensure proper component structure
   - Fix any invalid hook usage

5. **Router Configuration:**
   - If multi-page app is missing Router.tsx, create it
   - Use BrowserRouter, Routes, Route from 'react-router-dom'

6. **Config File Errors:**
   - If error type is 'config' about tailwind.config.ts:
     * Rename the file to tailwind.config.js
     * Convert TypeScript syntax to JavaScript
     * Replace "import type { Config }" with JSDoc comment: /** @type {import('tailwindcss').Config} */
     * Use "export default { ... }" syntax

7. **Unnecessary Files:**
   - If error type is 'unnecessary' (e.g., unused Supabase client):
     * REMOVE the file from your response entirely
     * Do NOT include it in the output JSON

8. **Validation Checklist - Verify BEFORE returning:**
   ✓ ALL required files listed above are included in your response
   ✓ NO unnecessary files (type='unnecessary') are included
   ✓ Every import statement resolves to an existing file
   ✓ All components have export statements
   ✓ No Next.js patterns remain
   ✓ All process.env replaced with import.meta.env
   ✓ Config files use correct syntax (tailwind.config.js not .ts)

**OUTPUT FORMAT:**
Return a JSON object with ALL files (both fixed and unchanged):

{
  "index.html": "<!DOCTYPE html>...",
  "src/main.tsx": "import React from 'react'...",
  "src/App.tsx": "...",
  "src/index.css": "@tailwind base...",
  "src/views/Home.tsx": "... (FIXED code)",
  "src/Router.tsx": "... (if needed)",
  "src/lib/supabase.ts": "... (if exists)"
}

**IMPORTANT:**
- Fix ALL errors listed above
- Return COMPLETE code (no placeholders, no TODOs)
- Include ALL imports needed
- Maintain existing functionality
- Respond with ONLY the JSON object - NO markdown, NO explanations

START FIXING NOW:`
}
