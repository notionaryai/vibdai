'use client'

import { useState, useEffect } from 'react'
import { createSupabaseBrowser } from '@/app/lib/supabase'
import { VitePreview } from '@/components/ui/vite-preview'
import { useBuildJobPolling } from '@/lib/hooks/useBuildJobPolling'

// Use the same Supabase client as the rest of the app
// If you want to test with local Supabase, uncomment the lines below and set USE_LOCAL to true
const USE_LOCAL = false // Set to false to use production Supabase (where you're logged in)
const USE_REAL_USER = true // ✅ Set to true to test generation tracking
const LOCAL_SUPABASE_URL = 'http://127.0.0.1:54321'
const LOCAL_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'

// Test prompts for different app types
const TEST_PROMPTS = [
  {
    name: 'SaaS Landing Page',
    prompt: 'Create a landing page for my SaaS product called "TaskMaster Pro"'
  },
  {
    name: 'AI Tool',
    prompt: 'Build an AI-powered writing assistant called "WordGenius" with grammar checking and style suggestions'
  },
  {
    name: 'E-commerce Store',
    prompt: 'Create an online store for selling handmade jewelry called "Artisan Gems"'
  },
  {
    name: 'Fitness Dashboard',
    prompt: 'Build a fitness tracking dashboard called "FitTrack" with workout logging and progress charts'
  },
  {
    name: 'Social Platform',
    prompt: 'Create a social networking app for photographers called "LensConnect"'
  }
]

// Production files for quick testing (from actual generation)
const PRODUCTION_FILES = {
  'index.html': '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Simple Todo Tracker</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
  'src/main.tsx': `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`,
  'src/index.css': `@tailwind base;
@tailwind components;
@tailwind utilities;

@layer components {
  .btn-primary {
    @apply px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors;
  }
  .input-primary {
    @apply px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none;
  }
}`,
  'src/App.tsx': `import { TodoProvider } from './contexts/TodoContext'
import Router from './Router'

export default function App() {
  return (
    <TodoProvider>
      <Router />
    </TodoProvider>
  )
}`,
  'src/Router.tsx': `import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navigation from './components/Navigation'
import Home from './views/Home'
import Categories from './views/Categories'

export default function Router() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/categories" element={<Categories />} />
      </Routes>
    </BrowserRouter>
  )
}`,
  'src/views/Home.tsx': `import { useState } from 'react'
import TodoForm from '../components/TodoForm'
import TodoList from '../components/TodoList'
import CategorySelector from '../components/CategorySelector'
import { useTodoContext } from '../contexts/TodoContext'

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const { todos } = useTodoContext()

  const filteredTodos = selectedCategory === 'all'
    ? todos
    : todos.filter(todo => todo.category === selectedCategory)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Todo Tracker</h1>
        <div className="mb-6">
          <CategorySelector
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        </div>
        <TodoForm />
        <TodoList todos={filteredTodos} />
      </div>
    </div>
  )
}`,
  'src/lib/supabase.ts': `import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)`,
  'package.json': `{
  "name": "simple-todo-tracker",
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
}`,
  'vite.config.ts': `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    strictPort: false
  }
})`
}

export default function TestGeneratePage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [showPreview, setShowPreview] = useState(true)
  const [customPrompt, setCustomPrompt] = useState('')
  const [selectedPrompt, setSelectedPrompt] = useState(TEST_PROMPTS[0].prompt)
  const [useStreaming, setUseStreaming] = useState(false) // Set to false by default, use polling instead
  const [progress, setProgress] = useState<string>('')
  const [progressPercent, setProgressPercent] = useState(0)
  const [errorDetails, setErrorDetails] = useState<any>(null)
  const [isFixing, setIsFixing] = useState(false)

  // Component confirmation states
  const [showComponentConfirmation, setShowComponentConfirmation] = useState(false)
  const [suggestedComponents, setSuggestedComponents] = useState<string[]>([])
  const [parsedIntentData, setParsedIntentData] = useState<any>(null)
  const [componentInput, setComponentInput] = useState('')

  // Production test mode
  const [showProductionTest, setShowProductionTest] = useState(false)

  // Background job polling hook
  const { jobStatus, isPolling, pollCount, startPolling, stopPolling } = useBuildJobPolling({
    pollInterval: 2000, // Poll every 2 seconds
    maxPolls: 300, // Max 10 minutes
    onProgress: (status) => {
      setProgress(status.currentStep)
      setProgressPercent(status.progress)
      console.log(`[UI] Progress update: ${status.currentStep} (${status.progress}%)`)
    },
    onComplete: (result) => {
      console.log('[UI] Generation completed!', result)
      setResult(result)
      setProgress('✅ Complete!')
      setProgressPercent(100)
      setLoading(false)
    },
    onError: (errorMsg) => {
      console.error('[UI] Generation failed:', errorMsg)
      setError(errorMsg)
      setLoading(false)
    }
  })

  // Step 1: Analyze prompt and suggest components
  async function handleAnalyzePrompt(promptToUse?: string) {
    try {
      setLoading(true)
      setError(null)
      setResult(null)
      setProgress('Analyzing your app idea...')
      setProgressPercent(10)

      const supabase = USE_LOCAL
        ? await import('@supabase/supabase-js').then(({ createClient }) =>
            createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_ANON_KEY)
          )
        : createSupabaseBrowser()

      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (USE_REAL_USER && (authError || !user)) {
        throw new Error('You must be logged in to test generation tracking. Please log in at /login')
      }

      const testUserId = USE_REAL_USER ? user?.id : '00000000-0000-0000-0000-000000000000'
      const finalPrompt = promptToUse || customPrompt || selectedPrompt

      console.log('Step 1: Parsing intent...')
      const parseResponse = await supabase.functions.invoke('parse-intent', {
        body: { prompt: finalPrompt }
      })

      if (parseResponse.error) {
        throw new Error(`Parse failed: ${parseResponse.error.message}`)
      }

      console.log('Parsed intent:', parseResponse.data)
      setParsedIntentData(parseResponse.data)
      setProgress('Determining optimal components...')
      setProgressPercent(30)

      // Call the Edge Function to determine components
      const baseUrl = USE_LOCAL ? LOCAL_SUPABASE_URL : process.env.NEXT_PUBLIC_SUPABASE_URL!
      const anonKey = USE_LOCAL ? LOCAL_SUPABASE_ANON_KEY : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

      const response = await fetch(`${baseUrl}/functions/v1/determine-components`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${anonKey}`
        },
        body: JSON.stringify({
          parsedIntent: parseResponse.data.parsedIntent
        })
      })

      if (!response.ok) {
        throw new Error('Failed to determine components')
      }

      const { components } = await response.json()
      setSuggestedComponents(components)
      setComponentInput(components.join(', '))
      setShowComponentConfirmation(true)
      setProgress('Components suggested - please review')
      setProgressPercent(50)

    } catch (err: any) {
      console.error('Error:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Generate with confirmed components
  async function handleGenerate(confirmedComponents?: string[]) {
    try {
      setLoading(true)
      setError(null)
      setResult(null)
      setProgress('Creating build job...')
      setProgressPercent(0)
      setShowComponentConfirmation(false)

      // Create Supabase client (use local or remote based on USE_LOCAL flag)
      const supabase = USE_LOCAL
        ? await import('@supabase/supabase-js').then(({ createClient }) =>
            createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_ANON_KEY)
          )
        : createSupabaseBrowser()

      // Get currently authenticated user
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (USE_REAL_USER && (authError || !user)) {
        throw new Error('You must be logged in to test generation tracking. Please log in at /login')
      }

      // Use a test UUID for local development, real user ID when testing tracking
      const testUserId = USE_REAL_USER
        ? user?.id // Real user for tracking test
        : '00000000-0000-0000-0000-000000000000' // Test UUID for quick tests

      console.log('Step 2: Generating with confirmed components:', confirmedComponents)

      if (!parsedIntentData) {
        throw new Error('No parsed intent data available. Please analyze prompt first.')
      }

      // NEW ASYNC PATTERN: Call orchestrate-app to create background job
      console.log('Step 2: Creating background job...')
      console.log('Using async job pattern (polling)')

      // Call orchestrate-app which returns job ID immediately
      const { data: jobData, error: jobError } = await supabase.functions.invoke('orchestrate-app', {
        body: {
          parsedIntent: parsedIntentData.parsedIntent,
          userId: testUserId,
          components: confirmedComponents
        }
      })

      if (jobError || !jobData) {
        throw new Error(`Failed to create build job: ${jobError?.message || 'Unknown error'}`)
      }

      console.log('✅ Build job created:', jobData.jobId)
      setProgress('Job created, starting background processing...')
      setProgressPercent(5)

      // Start polling for job completion
      console.log('Starting to poll for job completion...')
      await startPolling(jobData.jobId)

      // Polling will handle the rest via the onProgress, onComplete, onError callbacks

    } catch (err: any) {
      console.error('Error:', err)
      setError(err.message)
      setLoading(false)
    }
  }

  // Listen for error messages from iframe
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const { type, payload } = event.data || {}

      if (type === 'FIX_WITH_AI') {
        console.log('Fix with AI requested:', payload)
        setErrorDetails(payload)
        handleFixWithAI(payload)
      } else if (type === 'RUNTIME_ERROR' || type === 'PROMISE_REJECTION') {
        console.error('Error in preview:', type, payload)
        // Also show error details so user can trigger fix
        setErrorDetails(payload)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [result, customPrompt, selectedPrompt])

  async function handleFixWithAI(errorPayload: any) {
    try {
      setIsFixing(true)
      setError(null)
      setProgress('Analyzing error and regenerating code...')
      setProgressPercent(0)


      const supabase = USE_LOCAL
        ? await import('@supabase/supabase-js').then(({ createClient }) =>
            createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_ANON_KEY)
          )
        : createSupabaseBrowser()

      const { data: { user } } = await supabase.auth.getUser()
      const testUserId = USE_REAL_USER ? user?.id : '00000000-0000-0000-0000-000000000000'

      // Build a fix prompt - simpler, focused on the error
      const fixPrompt = `The app is not working. Error: ${errorPayload.errorMessage} in ${errorPayload.componentName || 'component'}`

      // Build current app context from what we know
      const currentAppContext = parsedIntentData?.parsedIntent ? {
        appName: parsedIntentData.parsedIntent.appName,
        appType: parsedIntentData.parsedIntent.appType,
        components: suggestedComponents,
      } : undefined

      console.log('Calling parse-intent with fix request and context:', { fixPrompt, currentAppContext })

      // Parse intent with the fix prompt and context
      const parseResponse = await supabase.functions.invoke('parse-intent', {
        body: {
          prompt: fixPrompt,
          currentAppContext
        }
      })

      if (parseResponse.error) {
        throw new Error(`Parse failed: ${parseResponse.error.message}`)
      }

      // Generate with streaming
      const baseUrl = USE_LOCAL ? LOCAL_SUPABASE_URL : supabase.supabaseUrl
      const anonKey = USE_LOCAL ? LOCAL_SUPABASE_ANON_KEY : supabase.supabaseKey

      const url = `${baseUrl}/functions/v1/generate-app?stream=true`
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${anonKey}`
        },
        body: JSON.stringify({
          parsedIntent: parseResponse.data.parsedIntent,
          userId: testUserId
        })
      })

      if (!response.ok) {
        throw new Error(`Generate failed: ${response.statusText}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'progress') {
              setProgress(`🤖 Fixing: ${data.data.message}`)
              setProgressPercent(data.data.progress || 0)
            } else if (data.type === 'complete') {
              console.log('Fixed app:', data.data)
              setResult(data.data)
              setProgress('✅ Fixed successfully!')
              setProgressPercent(100)
              setErrorDetails(null)
            } else if (data.type === 'error') {
              throw new Error(data.data.message)
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Fix error:', err)
      setError(`Failed to fix: ${err.message}`)
    } finally {
      setIsFixing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#030303] text-white p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Test AI Generation (Step 4.2.2) - All Components</h1>

        {/* Quick Production Test Section */}
        <div className="mb-8 p-6 bg-[#1D1D1D] rounded-lg border-2 border-[#FFDF7D]">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span>⚡</span>
            Quick Preview Server Test
          </h2>
          <p className="text-gray-400 mb-4">
            Test the preview server with actual production-generated Todo Tracker app (9 files including React Router, Tailwind, Supabase).
            This bypasses the generation process and loads files directly.
          </p>
          <button
            onClick={() => {
              setShowProductionTest(!showProductionTest)
              if (!showProductionTest) {
                // Load production files directly
                setResult({
                  files: PRODUCTION_FILES,
                  appName: 'Simple Todo Tracker',
                  appType: 'Full-stack App',
                  projectId: 'production-test-' + Date.now(),
                  metadata: {
                    complexity: 'Medium',
                    features: ['Todo Management', 'Categories', 'React Router', 'Supabase Integration']
                  }
                })
                setError(null)
              } else {
                setResult(null)
              }
            }}
            className="px-6 py-3 bg-[#FFDF7D] text-black font-semibold rounded-lg hover:bg-[#FFD700] transition-colors"
          >
            {showProductionTest ? '❌ Clear Test' : '▶️ Load Production Files & Test Preview'}
          </button>
          {showProductionTest && (
            <div className="mt-4 p-4 bg-[#2A2A2A] rounded-lg">
              <p className="text-sm text-green-400 mb-2">✅ Production files loaded!</p>
              <p className="text-xs text-gray-400">
                Preview server will create a temporary Vite dev server with these files.
                Files: {Object.keys(PRODUCTION_FILES).length} total ({Object.keys(PRODUCTION_FILES).join(', ')})
              </p>
            </div>
          )}
        </div>

        {/* Streaming Toggle */}
        <div className="mb-6 p-4 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={useStreaming}
              onChange={(e) => setUseStreaming(e.target.checked)}
              disabled={loading}
              className="w-5 h-5"
            />
            <div>
              <span className="font-semibold">Enable Streaming (Step 4.2.5)</span>
              <p className="text-sm text-gray-400">
                {useStreaming
                  ? '✅ Real-time progress updates enabled'
                  : '⏸️ Standard generation (no progress updates)'}
              </p>
            </div>
          </label>
        </div>

        {/* Progress Indicator */}
        {(loading || isPolling) && (
          <div className="mb-6 p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
            <h2 className="text-lg font-semibold mb-4">
              {isFixing ? '🤖 AI is Fixing Errors' : isPolling ? '⏳ Background Processing' : '⏳ Generation Progress'}
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">{progress || 'Starting...'}</span>
                <span className={isFixing ? "text-red-400 font-semibold" : "text-[#FFDF7D] font-semibold"}>
                  {progressPercent}%
                </span>
              </div>
              <div className="w-full bg-[#2A2A2A] rounded-full h-2 overflow-hidden">
                <div
                  className={isFixing ? "bg-red-500 h-full transition-all duration-300" : "bg-[#FFDF7D] h-full transition-all duration-300"}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              {isPolling && jobStatus && (
                <div className="text-xs text-gray-400 mt-2 space-y-1">
                  <p>📊 Job Status: <span className="text-[#FFDF7D]">{jobStatus.status}</span></p>
                  <p>🔄 Current Step: <span className="text-[#FFDF7D]">{jobStatus.currentStep}</span></p>
                  <p>📡 Poll #{pollCount} • Updates every 2 seconds</p>
                </div>
              )}
              {isFixing && (
                <p className="text-xs text-gray-400 mt-2">
                  ℹ️ The AI is analyzing the error and regenerating the code with defensive patterns...
                </p>
              )}
            </div>
          </div>
        )}

        {/* Test Prompts Section */}
        <div className="mb-8 p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
          <h2 className="text-xl font-semibold mb-4">📝 Test Prompts</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            {TEST_PROMPTS.map((testPrompt) => (
              <button
                key={testPrompt.name}
                onClick={() => {
                  setSelectedPrompt(testPrompt.prompt)
                  setCustomPrompt('')
                  handleAnalyzePrompt(testPrompt.prompt)
                }}
                disabled={loading}
                className="px-4 py-3 bg-[#2A2A2A] hover:bg-[#3A3A3A] text-left rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-transparent hover:border-[#FFDF7D]"
              >
                <div className="font-semibold text-sm mb-1">{testPrompt.name}</div>
                <div className="text-xs text-gray-400 line-clamp-2">{testPrompt.prompt}</div>
              </button>
            ))}
          </div>

          {/* Custom Prompt Input */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-gray-300">Or enter custom prompt:</label>
            <textarea
              value={customPrompt}
              onChange={(e) => {
                setCustomPrompt(e.target.value)
                setSelectedPrompt('')
              }}
              placeholder="E.g., Build a recipe sharing app called 'CookBook' with meal planning and shopping lists"
              className="w-full px-4 py-3 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#FFDF7D] resize-none"
              rows={3}
              disabled={loading}
            />
            <button
              onClick={() => handleAnalyzePrompt()}
              disabled={loading || (!customPrompt && !selectedPrompt)}
              className="px-6 py-3 bg-[#FFDF7D] text-black font-semibold rounded-lg hover:bg-[#FFD700] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Analyzing...' : 'Analyze & Generate'}
            </button>
          </div>
        </div>

        {/* Component Confirmation UI */}
        {showComponentConfirmation && (
          <div className="mb-8 p-6 bg-[#1D1D1D] rounded-lg border-2 border-[#FFDF7D]">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span>🎯</span>
              Component Suggestions
            </h2>

            <p className="text-gray-400 mb-4">
              I analyzed your app idea and suggest these {suggestedComponents.length} components. You can approve them or modify the list below:
            </p>

            <div className="mb-4 p-4 bg-[#2A2A2A] rounded-lg">
              <div className="flex flex-wrap gap-2 mb-3">
                {suggestedComponents.map((component) => (
                  <span
                    key={component}
                    className="px-3 py-1 bg-[#FFDF7D] text-black rounded-full text-sm font-medium"
                  >
                    {component}
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                💡 Each component will be AI-generated with full functionality
              </p>
            </div>

            <div className="space-y-3 mb-4">
              <label className="text-sm font-medium text-gray-300">
                Modify components (comma-separated):
              </label>
              <input
                type="text"
                value={componentInput}
                onChange={(e) => setComponentInput(e.target.value)}
                placeholder="e.g., GameBoard, ScorePanel, Controls"
                className="w-full px-4 py-3 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#FFDF7D]"
                disabled={loading}
              />
              <p className="text-xs text-gray-400">
                ℹ️ Tip: Use clear, descriptive names like "UserProfile" instead of generic names like "Section1"
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  const components = componentInput
                    .split(',')
                    .map(c => c.trim())
                    .filter(c => c.length > 0)
                  handleGenerate(components)
                }}
                disabled={loading || !componentInput.trim()}
                className="px-6 py-3 bg-[#FFDF7D] text-black font-semibold rounded-lg hover:bg-[#FFD700] disabled:opacity-50 disabled:cursor-not-allowed flex-1"
              >
                ✅ Confirm & Generate
              </button>
              <button
                onClick={() => {
                  setShowComponentConfirmation(false)
                  setLoading(false)
                }}
                disabled={loading}
                className="px-6 py-3 bg-[#2A2A2A] text-white font-semibold rounded-lg hover:bg-[#3A3A3A] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Preview Toggle */}
        {result && (
          <div className="mb-4">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="px-6 py-3 bg-[#2A2A2A] text-white font-semibold rounded-lg hover:bg-[#3A3A3A]"
            >
              {showPreview ? 'Hide Preview' : 'Show Preview'}
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {result && (
          <div className="space-y-6">
            {/* Success Message */}
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-green-400">✅ App generated successfully!</p>
            </div>

            {/* Error Alert with Fix Button */}
            {errorDetails && !isFixing && (
              <div className="p-6 bg-red-500/10 border-2 border-red-500/30 rounded-lg">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-red-400 mb-2 flex items-center gap-2">
                      <span>⚠️</span>
                      Runtime Error Detected
                    </h3>
                    <div className="bg-red-900/20 p-3 rounded border border-red-500/20 mb-3">
                      <p className="font-mono text-sm text-red-300">
                        {errorDetails.errorMessage}
                      </p>
                    </div>
                    {errorDetails.location && (
                      <p className="text-xs text-gray-400 mb-3">
                        📍 Location: {errorDetails.location}
                      </p>
                    )}
                    <p className="text-sm text-gray-300 mb-4">
                      The generated code has an error. Click below to have AI analyze and fix it automatically.
                    </p>
                  </div>
                  <button
                    onClick={() => setErrorDetails(null)}
                    className="ml-4 text-gray-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>
                <button
                  onClick={() => handleFixWithAI(errorDetails)}
                  disabled={isFixing}
                  className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  🤖 Fix with AI
                </button>
              </div>
            )}

            {/* Live Preview */}
            {showPreview && (
              <div className="p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">🎨 Live Preview</h2>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-[#FFDF7D] text-black rounded text-xs font-medium">
                      Preview Server
                    </span>
                  </div>
                </div>
                <VitePreview
                  files={result.files}
                  appName={result.appName}
                  className="w-full h-[600px]"
                />
                <p className="text-xs text-gray-500 mt-2">
                  ℹ️ This is a live preview of your generated Vite app served via preview server. Fully interactive!
                </p>
              </div>
            )}

            {/* Metadata */}
            <div className="p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
              <h2 className="text-xl font-semibold mb-4">📊 Generation Results</h2>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="text-gray-400">Prompt Used:</span>{' '}
                  <span className="italic text-gray-300">&quot;{customPrompt || selectedPrompt}&quot;</span>
                </p>
                <p>
                  <span className="text-gray-400">Project ID:</span>{' '}
                  <span className="font-mono text-[#FFDF7D]">{result.projectId}</span>
                </p>
                <p>
                  <span className="text-gray-400">App Name:</span> {result.appName}
                </p>
                <p>
                  <span className="text-gray-400">App Type:</span> {result.appType}
                </p>
                <p>
                  <span className="text-gray-400">Complexity:</span> {result.metadata?.complexity}
                </p>
                <p>
                  <span className="text-gray-400">Features:</span>{' '}
                  {result.metadata?.features?.join(', ')}
                </p>
                <p>
                  <span className="text-gray-400">Components:</span>{' '}
                  <span className="text-green-400">All 4 AI-generated (Hero, Features, ContactForm, Index)</span>
                </p>
              </div>
            </div>

            {/* Database Schema (if generated) */}
            {result.files?.['schema.sql'] && (
              <div className="p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
                <h2 className="text-xl font-semibold mb-4">🗄️ Database Schema</h2>

                {/* Deployment Status */}
                {result.schemaDeployment && (
                  <div className={`mb-4 p-4 rounded-lg border ${
                    result.schemaDeployment.success
                      ? 'bg-green-500/10 border-green-500/20'
                      : result.schemaDeployment.attempted
                      ? 'bg-red-500/10 border-red-500/20'
                      : result.schemaDeployment.hasConnection
                      ? 'bg-blue-500/10 border-blue-500/20'
                      : 'bg-yellow-500/10 border-yellow-500/20'
                  }`}>
                    {result.schemaDeployment.success ? (
                      <div>
                        <p className="text-green-400 font-semibold mb-1">
                          ✅ Schema deployed successfully!
                        </p>
                        <p className="text-xs text-green-300/80">
                          Deployed to project: {result.schemaDeployment.projectRef}
                        </p>
                      </div>
                    ) : result.schemaDeployment.attempted ? (
                      <div>
                        <p className="text-red-400 font-semibold mb-1">
                          ❌ Schema deployment failed
                        </p>
                        <p className="text-xs text-red-300/80">
                          {result.schemaDeployment.error}
                        </p>
                      </div>
                    ) : result.schemaDeployment.hasConnection ? (
                      <div>
                        <p className="text-blue-400 font-semibold mb-1">
                          🔗 Supabase Connected
                        </p>
                        <p className="text-xs text-blue-300/80 mb-2">
                          {result.schemaDeployment.message}
                        </p>
                        <p className="text-xs text-blue-200/60">
                          💡 Tip: Copy the SQL schema below and run it in your Supabase SQL editor.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-yellow-400 font-semibold mb-1">
                          ⚠️ Schema not deployed
                        </p>
                        <p className="text-xs text-yellow-300/80">
                          {result.schemaDeployment.message}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="border border-[#2A2A2A] rounded-lg overflow-hidden">
                  <div className="bg-[#2A2A2A] px-4 py-2 font-mono text-sm text-[#FFDF7D]">
                    schema.sql
                  </div>
                  <pre className="p-4 overflow-x-auto text-xs bg-black">
                    <code>{result.files['schema.sql']}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* Generated Files */}
            <div className="p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
              <h2 className="text-xl font-semibold mb-4">📄 Generated Files</h2>
              <div className="space-y-4">
                {Object.entries(result.files || {}).map(([filePath, code]: [string, any]) => (
                  <div key={filePath} className="border border-[#2A2A2A] rounded-lg overflow-hidden">
                    <div className="bg-[#2A2A2A] px-4 py-2 font-mono text-sm text-[#FFDF7D]">
                      {filePath}
                    </div>
                    <pre className="p-4 overflow-x-auto text-xs bg-black">
                      <code>{code}</code>
                    </pre>
                  </div>
                ))}
              </div>
            </div>

            {/* Raw JSON */}
            <details className="p-6 bg-[#1D1D1D] rounded-lg border border-[#2A2A2A]">
              <summary className="cursor-pointer font-semibold mb-2">
                View Raw JSON Response
              </summary>
              <pre className="p-4 overflow-x-auto text-xs bg-black rounded">
                {JSON.stringify(result, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </div>
    </div>
  )
}
