'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ProjectToolbar } from '@/components/ui/project-toolbar'
import { AppSidebar } from '@/components/layout/AppSidebar'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { WebContainerPreview } from '@/components/ui/webcontainer-preview'
import { MonacoEditor } from '@/components/ui/monaco-editor'
import { FileManagementPanel } from '@/components/ui/file-management-panel'
import { ChatContainer, ChatHistory, ChatInput } from '@/components/chat'
import { LoadingSpinner, useToast, Toast } from '@/components/shared'
import { useProjectStore } from '@/lib/stores/projects'
import { projectsApi } from '@/lib/api/projects'
import { withErrorHandling } from '@/lib/utils/error-handler'
import type { ChatMessageType } from '@/components/chat'
import {
  ChevronRight,
  MessageSquare,
  Code2,
  PanelRight
} from 'lucide-react'
import { createSupabaseBrowser } from '@/app/lib/supabase'
import { useV3Generation } from '@/lib/hooks/useV3Generation'
import { useCreditCheck } from '@/lib/hooks/useCreditCheck'
import { SupabaseProvisioningPrompt } from '@/components/modals/SupabaseProvisioningPrompt'
import { SettingsModal } from '@/components/dashboard/SettingsModal'
import { DeployToVercel } from '@/components/projects/DeployToVercel'
import { InsufficientCreditsModal } from '@/components/modals/insufficient-credits-modal'
import { getUserSupabaseConnection } from '@/lib/supabase-integration'
import { ErrorBanner } from '@/components/ui/error-banner'
import type { RuntimeError } from '@/components/ui/preview-frame'
import {
  getUserGitHubConnection,
  hasGitHubConnection,
  createGitHubRepository,
  pushFilesToGitHub,
  getGitHubUserInfo
} from '@/lib/github-integration'

/**
 * Retry wrapper for orchestrate-app invocations
 * Handles 504 Gateway Timeout errors with exponential backoff
 */
async function fetchOrchestrateWithRetry(
  url: string,
  options: RequestInit,
  maxAttempts: number = 2,
  retryDelay: number = 2000
): Promise<Response> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`[Orchestrate Retry] Attempt ${attempt}/${maxAttempts}`)

    try {
      const response = await fetch(url, options)

      // If successful (not 504), return immediately
      if (response.ok || response.status !== 504) {
        if (attempt > 1) {
          console.log(`[Orchestrate Retry] ✅ Success on attempt ${attempt}`)
        }
        return response
      }

      // 504 Gateway Timeout - retry if we have attempts left
      if (attempt < maxAttempts) {
        console.log(`[Orchestrate Retry] ⏱️ 504 timeout on attempt ${attempt}, retrying in ${retryDelay}ms...`)
        await new Promise(resolve => setTimeout(resolve, retryDelay))
        continue
      }

      // Final attempt failed with 504
      console.error(`[Orchestrate Retry] ❌ All ${maxAttempts} attempts failed with 504`)
      return response

    } catch (error) {
      // Network error or other fetch failure
      if (attempt < maxAttempts) {
        console.log(`[Orchestrate Retry] ⚠️ Error on attempt ${attempt}: ${error}. Retrying in ${retryDelay}ms...`)
        await new Promise(resolve => setTimeout(resolve, retryDelay))
        continue
      }

      // Final attempt failed with error
      console.error(`[Orchestrate Retry] ❌ All ${maxAttempts} attempts failed:`, error)
      throw error
    }
  }

  throw new Error('Retry logic error - should not reach here')
}

/**
 * Check if generated files include Supabase integration
 * UI-only apps (first prompt) don't have Supabase migrations
 */
function hasSupabaseIntegration(files: Record<string, string> | null): boolean {
  if (!files) return false

  // Check for Supabase migration files
  const fileNames = Object.keys(files)
  return fileNames.some(name => name.startsWith('supabase/migrations/'))
}

// UI-First Architecture: Let Claude decide based on system prompt
// No frontend keyword detection - system prompt enforces UI-only on first generation

export default function ProjectPage() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeView, setActiveView] = useState<'chat' | 'code'>('chat')
  const [user, setUser] = useState<{ email: string; name: string } | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showDeployModal, setShowDeployModal] = useState(false)
  const [githubRepoUrl, setGithubRepoUrl] = useState<string | null>(null)
  const { toasts, success, error } = useToast()

  // Get state and actions from store
  const { projects, loading, setProjects, setLoading } = useProjectStore()

  // Find current project
  const currentProject = projects.find(p => p.id === projectId)

  // Load projects list and user data on mount
  useEffect(() => {
    const loadData = async () => {
      // Load projects
      const data = await withErrorHandling(
        () => projectsApi.list(),
        (err) => error(err),
        setLoading,
        'Load Projects'
      )
      if (data) {
        setProjects(data)
      }

      // Load user data
      const supabase = createSupabaseBrowser()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (authUser) {
        setUser({
          email: authUser.email || '',
          name: authUser.email?.split('@')[0] || 'User'
        })
      }
    }

    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Load project-specific data when project becomes available
  useEffect(() => {
    if (!currentProject || !projectId) return

    const loadProjectData = async () => {
      try {
        console.log('Loading project data for:', projectId)

        // Load generated files
        const files = await projectsApi.loadGeneratedFiles(projectId)
        if (Object.keys(files).length > 0) {
          setGeneratedFiles(files)
          console.log('✅ Loaded', Object.keys(files).length, 'files')
        }

        // Load chat messages from database
        const chatMessages = await projectsApi.loadChatMessages(projectId)
        if (chatMessages.length > 0) {
          // Convert artifact messages to user-friendly summaries for UI display
          const uiMessages = chatMessages.map(msg => {
            // Check if this is an artifact message (assistant message with XML)
            if (msg.type === 'ai' && msg.content.includes('<vibdArtifact')) {
              // Parse file count from artifact for summary
              const fileMatches = msg.content.match(/<vibdAction/g)
              const fileCount = fileMatches ? fileMatches.length : 0

              return {
                ...msg,
                content: `✅ Generated your app successfully!\n\n📦 Created ${fileCount} files\n🚀 Your app is ready to preview`
              }
            }
            return msg
          })

          setMessages(uiMessages)
          console.log('✅ Loaded', chatMessages.length, 'messages')
        }

        // V3 doesn't need parsed intent - uses prompts directly
      } catch (err) {
        console.error('Failed to load project data:', err)
      }
    }

    loadProjectData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, currentProject])

  // Auto-close sidebar on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false)
      } else {
        setSidebarOpen(true)
      }
    }

    // Set initial state
    handleResize()

    // Add event listener
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Chat and generation state
  const [messages, setMessages] = useState<ChatMessageType[]>([])
  const [promptProcessed, setPromptProcessed] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedFiles, setGeneratedFiles] = useState<Record<string, string> | null>(null)
  const [currentProgress, setCurrentProgress] = useState<string>('')

  // V3 removed: Component confirmation (not needed with single-stream)
  const [pendingMessage, setPendingMessage] = useState<string>('')

  // Error handling state
  const [runtimeError, setRuntimeError] = useState<RuntimeError | null>(null) // Runtime errors from preview
  const [errorDetails, setErrorDetails] = useState<any>(null) // Generation errors
  const [isFixing, setIsFixing] = useState(false)

  // Test results state (Phase 2.1.3)
  const [testErrors, setTestErrors] = useState<Array<{
    file: string
    line?: number
    message: string
    type: 'syntax' | 'runtime' | 'type'
  }>>([])
  const [testWarnings, setTestWarnings] = useState<string[]>([])

  // File management state
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null)

  // Cancellation confirmation dialog state
  const [showCancelDialog, setShowCancelDialog] = useState(false)

  // Supabase OAuth Integration State
  const [showSupabasePrompt, setShowSupabasePrompt] = useState(false)
  const [hasOAuthConnection, setHasOAuthConnection] = useState(false)
  const [isCheckingConnection, setIsCheckingConnection] = useState(false)
  const [provisioningStatus, setProvisioningStatus] = useState<{
    status: 'idle' | 'provisioning' | 'deploying' | 'ready' | 'failed'
    message: string
    projectRef?: string
    error?: string
  } | null>(null)
  const [showDatabaseReadyBanner, setShowDatabaseReadyBanner] = useState(false)
  const [showManualSetupModal, setShowManualSetupModal] = useState(false)
  const [pendingUserMessage, setPendingUserMessage] = useState<string>('')
  const [pendingIntentType, setPendingIntentType] = useState<'create' | 'fix' | 'modify' | null>(null)
  const [oauthResumeProcessed, setOauthResumeProcessed] = useState(false)

  // V3 single-stream generation
  const v3 = useV3Generation()

  // Credit check hook
  const { checkCredits, deductCredits, refundCredits } = useCreditCheck()
  const [showInsufficientCredits, setShowInsufficientCredits] = useState(false)
  const [currentCreditBalance, setCurrentCreditBalance] = useState(0)

  // Fetch and update sidebar credits display
  const fetchSidebarCredits = useCallback(async () => {
    try {
      const creditCheck = await checkCredits()
      setCurrentCreditBalance(creditCheck.currentCredits)
      console.log('[Credits] Updated sidebar credits:', creditCheck.currentCredits)
    } catch (error) {
      console.error('[Credits] Failed to refresh credits:', error)
    }
  }, [checkCredits])

  // Fetch credits on component mount only
  // Note: fetchSidebarCredits is also called manually after generation completes
  useEffect(() => {
    fetchSidebarCredits()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update the last AI message with live generation progress
  useEffect(() => {
    if (!v3.isGenerating && !v3.isAutoFixing && v3.progress === 0) return

    // Find the last AI message (should be the "Planning..." message)
    const lastAiMessageIndex = messages.length - 1
    const lastMessage = messages[lastAiMessageIndex]

    if (!lastMessage || lastMessage.type !== 'ai') return

    // Build progress message based on current state
    let progressMessage = ''

    if (v3.isGenerating) {
      // Real-time progress update
      if (v3.currentFile) {
        progressMessage = `🔨 Generating files... (${v3.progress}%)`

        if (v3.completedFiles.length > 0) {
          // Add completed files list
          progressMessage += '\n\n**Completed Files:**\n'

          // Show last 5 completed files
          const recentFiles = v3.completedFiles.slice(-5).reverse()
          recentFiles.forEach(file => {
            const displayPath = file.split('/').length > 2
              ? `.../${file.split('/').slice(-2).join('/')}`
              : file
            progressMessage += `\n✅ \`${displayPath}\``
          })

          // Show count if more than 5
          if (v3.completedFiles.length > 5) {
            progressMessage += `\n\n_+${v3.completedFiles.length - 5} more files_`
          }
        }
      } else {
        progressMessage = `🏗️ Starting generation... (${v3.progress}%)`
      }
    } else if (v3.isAutoFixing) {
      // AUTO-FIX IN PROGRESS
      progressMessage = `🔧 Fixing import errors automatically...\n\n_Please wait while I generate the missing files..._`
    } else if (v3.autoFixAttempted && v3.autoFixSuccess) {
      // AUTO-FIX SUCCEEDED
      progressMessage = `✅ **Auto-fix complete!**\n\n`
      progressMessage += `Generated ${v3.autoFixedFiles.length} missing files:\n\n`
      v3.autoFixedFiles.forEach(file => {
        progressMessage += `✅ \`${file}\`\n`
      })
      progressMessage += `\n_All imports are now valid!_`
    } else if (v3.progress === 100) {
      // Generation complete - will be replaced by summary
      return
    }

    // Update the last AI message with progress
    setMessages(prev => {
      const updated = [...prev]
      if (updated[lastAiMessageIndex]) {
        updated[lastAiMessageIndex] = {
          ...updated[lastAiMessageIndex],
          content: progressMessage
        }
      }
      return updated
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v3.isGenerating, v3.isAutoFixing, v3.autoFixSuccess, v3.autoFixedFiles.length, v3.progress, v3.currentFile, v3.completedFiles.length])

  const handlePreviewReady = useCallback((url: string) => {
    console.log('✅ WebContainer preview ready:', url)
  }, [])

  const handlePreviewError = useCallback((error: Error) => {
    console.error('❌ WebContainer preview error:', error)
  }, [])

  const handleRuntimeError = useCallback((error: RuntimeError) => {
    console.log('🔍 [PROJECT PAGE] handleRuntimeError called with:', error)
    console.log('🔍 [PROJECT PAGE] Setting runtimeError state')
    setRuntimeError(error)
    console.log('🔍 [PROJECT PAGE] runtimeError state set, should trigger ErrorBanner render')
  }, [])

  // Debug: Log ErrorBanner render conditions
  useEffect(() => {
    console.log('🔍 [PROJECT PAGE] ErrorBanner render check:', {
      runtimeError: !!runtimeError,
      runtimeErrorDetails: runtimeError,
      isFixing,
      isGenerating,
      shouldRender: !!(runtimeError && !isFixing && !isGenerating)
    })
  }, [runtimeError, isFixing, isGenerating])

  // Handle "Fix with AI" button click from ErrorBanner
  const handleFixError = () => {
    if (!runtimeError) return

    setIsFixing(true)

    // Build fix prompt with error context
    const errorLocation = runtimeError.file
      ? `${runtimeError.file}${runtimeError.line ? `:${runtimeError.line}` : ''}`
      : 'unknown file'

    // Get the actual file content for the error file
    // Convert browser path to file path (e.g., /src/hooks/useQuiz.ts -> src/hooks/useQuiz.ts)
    const errorFilePath = runtimeError.file ?
      runtimeError.file.replace(/^\//, '') : null

    const errorFileContent = errorFilePath && generatedFiles ?
      generatedFiles[errorFilePath] : null

    // Build fix prompt WITH file content so Claude can see what to fix
    const fixPrompt = `I'm getting this runtime error in the preview:

Error: ${runtimeError.message}
Location: ${errorLocation}
${runtimeError.stack ? `\nStack trace:\n${runtimeError.stack}` : ''}
${errorFileContent ? `
**CURRENT FILE CONTENT (${errorFilePath}):**
\`\`\`typescript
${errorFileContent}
\`\`\`

IMPORTANT: Fix ONLY the bug causing this error. Do NOT rewrite the entire file or change working functionality. Make the MINIMAL change needed to fix the error.
` : ''}
Please fix this error in the code.`

    // Add user message immediately
    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      type: 'user',
      content: fixPrompt
    }
    setMessages(prev => [...prev, userMessage])

    // Clear runtime error immediately
    setRuntimeError(null)

    // Submit to chat handler (will trigger generation)
    handleChatSubmit(fixPrompt)
    setIsFixing(false)
  }

  // Auto-minimize sidebar when switching to code view
  const handleViewChange = (view: 'chat' | 'code') => {
    setActiveView(view)
    if (view === 'code') {
      setSidebarOpen(false)
    } else {
      setSidebarOpen(true)
    }
  }

  // Handle Fix with AI
  const handleFixWithAI = async (errorPayload: any) => {
    try {
      setIsFixing(true)
      setIsGenerating(true)
      setSidebarOpen(false)

      // Check if this is a generation error (not a code error)
      if (errorPayload.location === 'Generation Error') {
        // For generation errors, simply retry the last generation request
        setCurrentProgress('Retrying generation...')
        setErrorDetails(null) // Clear error details

        // If we have pending message, retry with it
        if (pendingMessage) {
          await handleChatSubmit(pendingMessage)
        } else {
          // Otherwise, just clear and let user try again
          setIsFixing(false)
          setIsGenerating(false)
          error('Please try your request again')
        }
        return
      }

      setCurrentProgress('Analyzing error and fixing code...')

      const supabase = createSupabaseBrowser()
      const { data: { user } } = await supabase.auth.getUser()
      const userId = user?.id || '00000000-0000-0000-0000-000000000000'

      // Identify problematic file to include in prompt
      let errorFile = null
      let errorFilePath = null

      // Try to extract file from component name
      if (errorPayload.componentName && errorPayload.componentName !== 'Unknown') {
        const componentFileName = `components/${errorPayload.componentName}.tsx`
        if (generatedFiles && generatedFiles[componentFileName]) {
          errorFile = generatedFiles[componentFileName]
          errorFilePath = componentFileName
        }
      }

      // Fallback to main page if component not found
      if (!errorFile && generatedFiles) {
        errorFile = generatedFiles['pages/index.tsx']
        errorFilePath = 'pages/index.tsx'
      }

      // Build code context with actual file content
      const codeContext = errorFile
        ? `PROBLEMATIC FILE: ${errorFilePath}
\`\`\`typescript
${errorFile}
\`\`\``
        : `ALL FILES:
${Object.entries(generatedFiles || {})
  .map(([path, content]) => `File: ${path}\n\`\`\`typescript\n${content}\n\`\`\``)
  .join('\n\n')}`

      // Build detailed fix prompt with error context AND actual code
      const fixPrompt = `CRITICAL: You must ONLY output valid code files. NO explanations, NO commentary, NO markdown formatting outside of code blocks.

FIX the following error in the EXISTING app:

ERROR:
${errorPayload.errorMessage}

CURRENT CODE:
${codeContext}

REQUIREMENTS:
1. Return ONLY the fixed code files
2. NO explanatory text like "Here's the fix:" or "I notice..."
3. NO commentary about what you changed
4. ONLY valid TypeScript/React code
5. Fix the syntax error but preserve all functionality
6. Do NOT add explanations before or after the code

The app has ${Object.keys(generatedFiles || {}).length} files. Fix the broken file(s) only.`

      // Build comprehensive app context (V3 simplified)
      const currentAppContext = {
        appName: currentProject?.name || 'Current App',
        files: generatedFiles ? Object.keys(generatedFiles) : [],
        hasExistingFiles: !!(generatedFiles && Object.keys(generatedFiles).length > 0)
      }

      console.log('🔧 Calling fix with full context:', {
        hasFiles: currentAppContext.hasExistingFiles,
        fileCount: currentAppContext.files.length,
        errorFile: errorFilePath || 'all files'
      })

      // Add AI message about fixing
      const aiMessageId = Date.now().toString()
      const aiInitialMessage = '🤖 I see the issue. Let me fix the current app...'
      setMessages(prev => [...prev, {
        id: aiMessageId,
        type: 'ai',
        content: aiInitialMessage
      }])

      // Save AI message
      try {
        await projectsApi.saveChatMessage(projectId, 'ai', aiInitialMessage)
      } catch (err) {
        console.error('Failed to save AI message:', err)
      }

      // Skip parse-intent and go directly to generation with FIX intent
      // This ensures we fix the existing app instead of creating a new one
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

      const response = await fetchOrchestrateWithRetry(
        `${supabaseUrl}/functions/v1/orchestrate-app?stream=true`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`
          },
          body: JSON.stringify({
            userId: userId,
            intentType: 'fix',
            existingFiles: generatedFiles,
            userMessage: fixPrompt
          })
        }
      )

      if (!response.ok) {
        throw new Error(`Generation failed: ${response.statusText}`)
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
              setCurrentProgress(`🤖 Fixing: ${data.data.message}`)
              setMessages(prev => prev.map(msg =>
                msg.id === aiMessageId
                  ? { ...msg, content: `🤖 Fixing: ${data.data.message} (${data.data.progress}%)` }
                  : msg
              ))
            } else if (data.type === 'complete') {
              const result = data.data
              setGeneratedFiles(result.files)

              // Clear previous error before reloading preview
              const previousError = errorDetails
              setErrorDetails(null)

              // Update message to show validation in progress
              setMessages(prev => prev.map(msg =>
                msg.id === aiMessageId
                  ? { ...msg, content: `🤖 Validating fix...` }
                  : msg
              ))

              // Wait for preview to load and check if error still exists
              // The iframe will post RUNTIME_ERROR if there's still an issue
              await new Promise(resolve => setTimeout(resolve, 3000))

              // Check if a new error was posted after reload
              const currentError = errorDetails
              const fixWorked = currentError === null

              let finalMessage: string
              if (fixWorked) {
                // Fix actually worked!
                finalMessage = `✅ Fixed successfully! The error has been resolved.`
                success('App fixed successfully!')
              } else {
                // Fix didn't work - be honest
                finalMessage = `⚠️ Attempted fix, but an error still exists: "${currentError?.errorMessage || previousError?.errorMessage}"

Try describing what you want the app to do, or click "Fix with AI" again for another attempt.`
                error('Fix attempt incomplete')
              }

              // Update final message
              setMessages(prev => prev.map(msg =>
                msg.id === aiMessageId
                  ? { ...msg, content: finalMessage }
                  : msg
              ))

              // Save fixed files and AI message to database
              try {
                await projectsApi.saveGeneratedFiles(projectId, result.files)
                await projectsApi.saveChatMessage(projectId, 'ai', finalMessage)
                console.log('✅ Fixed files saved to database')
              } catch (err) {
                console.error('Failed to save fixed files:', err)
              }
            } else if (data.type === 'error') {
              throw new Error(data.data.message)
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Fix error:', err)
      error(`Failed to fix: ${err.message}`)
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'ai',
        content: `❌ Error while fixing: ${err.message}`
      }])
    } finally {
      setIsFixing(false)
      setIsGenerating(false)
      setCurrentProgress('')
    }
  }

  /**
   * Check if user has a Supabase OAuth connection
   */
  const checkSupabaseConnection = async (): Promise<boolean> => {
    setIsCheckingConnection(true)
    try {
      const supabase = createSupabaseBrowser()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setHasOAuthConnection(false)
        return false
      }

      const connection = await getUserSupabaseConnection(user.id)
      const hasConnection = !!connection

      setHasOAuthConnection(hasConnection)
      return hasConnection
    } catch (err) {
      console.error('Failed to check Supabase connection:', err)
      setHasOAuthConnection(false)
      return false
    } finally {
      setIsCheckingConnection(false)
    }
  }

  /**
   * Provision Supabase project in background
   * Shows progress via chat messages
   */
  const provisionSupabaseProject = async (generatedFiles: Record<string, string>) => {
    // Add message: Starting
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      type: 'ai',
      content: '🔨 Creating your Supabase database...'
    }])

    try {
      const supabase = createSupabaseBrowser()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        throw new Error('Not authenticated')
      }

      // Create project name
      const projectName = `${currentProject?.name || 'app'}-${Date.now()}`

      console.log('[Provisioning] Creating Supabase project:', projectName)

      // Call existing createSupabaseProject function
      const { createSupabaseProject } = await import('@/lib/supabase-integration')
      const supabaseProject = await createSupabaseProject(
        user.id,
        projectName,
        'us-east-1'
      )

      console.log('[Provisioning] Project created:', supabaseProject.supabase_project_ref)

      // Store in database
      await supabase.from('supabase_projects').insert({
        project_id: projectId,
        user_id: user.id,
        supabase_project_id: supabaseProject.supabase_project_id,
        supabase_project_ref: supabaseProject.supabase_project_ref,
        supabase_url: supabaseProject.supabase_url,
        supabase_anon_key: supabaseProject.supabase_anon_key || '',
        supabase_service_key: supabaseProject.supabase_service_key || '',
        db_password: supabaseProject.db_password,
        region: supabaseProject.region,
        status: 'provisioning'
      })

      console.log('[Provisioning] Saved to database')

      // Success message
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'ai',
        content: `✅ Database created!\n\n**Project Ref:** ${supabaseProject.supabase_project_ref}\n**Region:** ${supabaseProject.region}\n\n🚀 Next step: Schema deployment will be handled in Phase 3`
      }])

      // Save success message to database
      await projectsApi.saveChatMessage(
        projectId,
        'ai',
        `✅ Database created! Project ref: ${supabaseProject.supabase_project_ref}`
      )

    } catch (err: any) {
      console.error('[Provisioning] Error:', err)

      // Error message
      const errorMsg = `❌ Database creation failed: ${err.message}\n\nYou can set up Supabase manually using the generated migration files in your project.`

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'ai',
        content: errorMsg
      }])

      // Save error message to database
      await projectsApi.saveChatMessage(projectId, 'ai', errorMsg)
    }
  }

  /**
   * Handle auto-provision from modal
   */
  const handleAutoProvision = async () => {
    console.log('🔨 User chose auto-provision')
    setShowSupabasePrompt(false)

    // Store user's choice in database
    try {
      await projectsApi.update(projectId, {
        auto_provision_enabled: true
      })
      console.log('✅ Auto-provision enabled for project')
    } catch (err) {
      console.error('Failed to update project:', err)
    }

    // Proceed with generation
    if (pendingUserMessage && pendingIntentType) {
      handleConfirmAndGenerate(pendingUserMessage, pendingIntentType)
    }
  }

  /**
   * Handle manual setup from modal
   */
  const handleManualSetup = async () => {
    console.log('📝 User chose manual setup')
    setShowSupabasePrompt(false)

    // Store user's choice in database
    try {
      await projectsApi.update(projectId, {
        auto_provision_enabled: false
      })
      console.log('✅ Manual setup chosen for project')
    } catch (err) {
      console.error('Failed to update project:', err)
    }

    // Proceed with generation
    if (pendingUserMessage && pendingIntentType) {
      handleConfirmAndGenerate(pendingUserMessage, pendingIntentType)
    }
  }

  // Handle component confirmation and generation
  const handleConfirmAndGenerate = async (
    prompt: string,
    intentType?: 'create' | 'fix' | 'modify'
  ) => {
    setIsGenerating(true)
    setSidebarOpen(false)

    try {
      // Add AI message with unique ID for live updates
      const aiMessageId = Date.now().toString()
      const defaultIntent = intentType || 'create'

      const initialMessage = defaultIntent === 'create'
        ? `🏗️ Planning and generating your app...`
        : defaultIntent === 'fix'
          ? `🔧 Fixing issues in the app...`
          : `✨ Adding features to the app...`

      setMessages(prev => [...prev, {
        id: aiMessageId,
        type: 'ai',
        content: initialMessage
      }])

      console.log('🚀 [V3] Starting generation with prompt:', prompt)

      // Clear test results from previous generation
      setTestErrors([])
      setTestWarnings([])

      // =================================================================
      // V3 SYSTEM: Single-stream Bolt.new-style generation with conversation history
      // =================================================================
      console.log('🚀 [V3] Starting single-stream generation')

      // CRITICAL: Load FULL messages from DB for Claude (including full artifacts)
      // The 'messages' state has user-friendly summaries, but Claude needs full artifacts
      const fullChatMessages = await projectsApi.loadChatMessages(projectId)
      const conversationMessagesWithArtifacts = [
        ...fullChatMessages.map(m => ({
          role: m.type === 'user' ? 'user' as const : 'assistant' as const,
          content: String(m.content)  // Full content including artifacts from DB
        })),
        { role: 'user' as const, content: prompt }
      ]

      console.log('[V3] Sending conversation with', conversationMessagesWithArtifacts.length, 'messages')
      console.log('[V3] Including full artifacts from database for context')
      console.log('[V3] Current files count:', generatedFiles ? Object.keys(generatedFiles).length : 0)

      // STEP 2: Deduct credits before generation starts
      console.log('[Credits] Deducting 1 credit for generation...')
      const deducted = await deductCredits()

      if (!deducted) {
        throw new Error('Failed to deduct credits')
      }

      // STEP 2.5: Mark generation as started (for crash recovery)
      const supabase = createSupabaseBrowser()
      const userMessageId = pendingMessage ? (await supabase
        .from('chat_messages')
        .select('id')
        .eq('project_id', projectId)
        .eq('message_type', 'user')
        .order('created_at', { ascending: false })
        .limit(1)
        .single()).data?.id : null

      if (userMessageId) {
        await supabase
          .from('chat_messages')
          .update({
            generation_started_at: new Date().toISOString(),
            generation_status: 'in_progress'
          })
          .eq('id', userMessageId)

        // Link credit transaction to this generation
        await supabase
          .from('credit_transactions')
          .update({ generation_id: userMessageId })
          .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
          .eq('transaction_type', 'generation')
          .order('created_at', { ascending: false })
          .limit(1)

        console.log('[Credits] Linked generation to message:', userMessageId)
      }

      // Start V3 generation with full conversation history (including artifacts) + existing files for context
      // Returns: { allFiles: Record<string, string>, changedFiles: string[] }
      const result = await v3.startGeneration(conversationMessagesWithArtifacts, projectId, generatedFiles || {})

      if (!result.allFiles || Object.keys(result.allFiles).length === 0) {
        throw new Error('No files generated')
      }

      // Success - update state
      console.log('[V3] Generation successful!')
      console.log('[V3] Total files:', Object.keys(result.allFiles).length)
      console.log('[V3] Changed files:', result.changedFiles.length)

      // Smart diffing already happened in useV3Generation hook
      // result.allFiles = complete merged file tree
      // result.changedFiles = list of files that actually changed
      // WebContainerPreview will use changedFiles for selective updates

      console.log('[V3] UI: Updating files with smart-merged result')
      setGeneratedFiles(result.allFiles)  // Set all files (merged state)
      setCurrentProgress('✅ Complete!')
      setIsGenerating(false)

      // Refresh sidebar credits after successful generation
      fetchSidebarCredits()

      // CRITICAL: Save the assistant's response to database for conversation history
      // This ensures Claude sees what it generated in follow-up messages
      // But show a user-friendly message in the UI instead of raw artifact XML
      const assistantResponse = v3.streamText  // Full artifact response from Claude

      if (assistantResponse) {
        console.log('[V3] Saving assistant response to chat history...')

        // Create a user-friendly summary for UI display
        const fileCount = Object.keys(result.allFiles).length
        const changedCount = result.changedFiles.length
        const isUpdate = messages.length > 1  // Is this a follow-up message?

        let summaryMessage = isUpdate
          ? `✅ Updated your app!\n\n📝 Modified ${changedCount} file${changedCount !== 1 ? 's' : ''}\n💾 Total files: ${fileCount}`
          : `✅ Generated your app successfully!\n\n📦 Created ${fileCount} files\n🚀 Your app is ready to preview`

        // Add auto-fix information if applicable
        if (v3.autoFixAttempted) {
          if (v3.autoFixSuccess) {
            summaryMessage += `\n\n🔧 **Auto-fixed ${v3.autoFixedFiles.length} missing imports!**`
          } else if (v3.autoFixedFiles.length > 0) {
            summaryMessage += `\n\n⚠️ Partially fixed imports (${v3.autoFixedFiles.length} files generated, but some imports still missing)`
          } else {
            summaryMessage += `\n\n⚠️ Import errors detected but auto-fix failed. Please review and fix manually.`
          }
        }

        // Show user-friendly message in UI
        setMessages(prev => [...prev.slice(0, -1), {  // Replace the "Planning..." message
          id: Date.now().toString(),
          type: 'ai',
          content: summaryMessage
        }])

        // Save FULL artifact to database (for Claude to see in future)
        // This is saved to DB but not shown in UI
        try {
          await projectsApi.saveChatMessage(projectId, 'ai', assistantResponse)
          console.log('[V3] ✅ Assistant response saved to database')
        } catch (err) {
          console.error('[V3] Failed to save assistant response:', err)
        }
      }

      // Save all files to database with UPSERT (always merge mode)
      // result.allFiles contains the complete merged state from smart diffing
      await projectsApi.saveGeneratedFiles(projectId, result.allFiles, false)
      console.log('✅ [V3] Files saved to database')
      success('App generated successfully!')

      // Mark generation as completed (for crash recovery)
      if (userMessageId) {
        await supabase
          .from('chat_messages')
          .update({
            generation_completed_at: new Date().toISOString(),
            generation_status: 'completed'
          })
          .eq('id', userMessageId)
        console.log('[Credits] Marked generation as completed')
      }

      // Phase 2: Check if Supabase provisioning is needed
      // Only provision if:
      // 1. Migrations were generated (backend code exists)
      // 2. Auto-provision is enabled (user chose it in modal)
      // 3. Not already provisioned for this project
      const hasMigrations = Object.keys(result.allFiles).some(
        path => path.startsWith('supabase/migrations/')
      )

      if (hasMigrations && currentProject?.auto_provision_enabled) {
        console.log('[Provisioning] Migrations detected, checking if provisioning needed...')

        // Check if already provisioned
        const supabase = createSupabaseBrowser()
        const { data: existing } = await supabase
          .from('supabase_projects')
          .select('id')
          .eq('project_id', projectId)
          .maybeSingle()

        if (!existing) {
          console.log('[Provisioning] Starting Supabase project creation...')
          // Start provisioning (non-blocking, shows status in chat)
          provisionSupabaseProject(result.allFiles)
        } else {
          console.log('[Provisioning] Project already provisioned, skipping')
        }
      }

    } catch (err: any) {
      console.error('Generation error:', err)

      // STEP 3: Refund credit on generation failure
      console.log('[Credits] Generation failed, refunding 1 credit...')
      await refundCredits()

      // Mark generation as failed (for crash recovery)
      if (userMessageId) {
        const supabase = createSupabaseBrowser()
        await supabase
          .from('chat_messages')
          .update({
            generation_completed_at: new Date().toISOString(),
            generation_status: 'failed'
          })
          .eq('id', userMessageId)
        console.log('[Credits] Marked generation as failed')
      }

      // Parse specific validation errors for better user feedback
      let userFriendlyMessage = ''
      let actionableAdvice = ''
      const errorMessage = err.message || 'Failed to generate app'

      // Check for specific validation errors
      if (errorMessage.includes('Next.js pages/ directory detected')) {
        userFriendlyMessage = '❌ Invalid Code Structure Detected'
        actionableAdvice = 'The AI attempted to use Next.js patterns (pages/ directory) instead of Vite structure. This has been automatically prevented to ensure your app works correctly.'
      } else if (errorMessage.includes('Next.js app/ directory detected')) {
        userFriendlyMessage = '❌ Invalid Framework Pattern Detected'
        actionableAdvice = 'The AI tried to use Next.js app directory structure. We only support React + Vite apps for instant preview.'
      } else if (errorMessage.includes('Forbidden Next.js import found')) {
        userFriendlyMessage = '❌ Incompatible Import Detected'
        actionableAdvice = 'The AI included Next.js-specific imports (like next/link or next/router). These have been blocked to ensure compatibility.'
      } else if (errorMessage.includes('process.env usage')) {
        userFriendlyMessage = '❌ Invalid Environment Variable Access'
        actionableAdvice = 'The code uses process.env which is not available in Vite. Use import.meta.env instead.'
      } else if (errorMessage.includes('Missing components from architecture plan')) {
        userFriendlyMessage = '❌ Incomplete Generation'
        actionableAdvice = 'Some planned components were not generated. The AI needs to create all components it references.'
      } else if (errorMessage.includes('Missing required files')) {
        userFriendlyMessage = '❌ Essential Files Missing'
        actionableAdvice = 'Core files like index.html or main.tsx are missing. These are required for the app to run.'
      } else if (errorMessage.includes('Overloaded')) {
        userFriendlyMessage = '⏳ AI Service Temporarily Busy'
        actionableAdvice = 'The AI service is experiencing high demand. Please wait a moment and try again.'
      } else {
        userFriendlyMessage = '❌ Generation Failed'
        actionableAdvice = errorMessage
      }

      // Show user-friendly toast
      error(userFriendlyMessage)

      // Set detailed error for Fix with AI button
      setErrorDetails({
        errorMessage: userFriendlyMessage,
        errorStack: actionableAdvice,
        location: 'Generation Error',
        originalError: errorMessage
      })

      // Add detailed error message to chat with guidance
      const errorChatMessage = `${userFriendlyMessage}

${actionableAdvice}

💡 **What you can do:**
${errorMessage.includes('Next.js') ?
  '• Try being more specific about wanting a "React app" or "single-page application"\n• Avoid mentioning Next.js, SSR, or server-side features' :
  errorMessage.includes('Overloaded') ?
  '• Wait 10-30 seconds before retrying\n• Try simplifying your request' :
  '• Click "Retry Generation" to try again\n• Try rephrasing your request more clearly\n• Start with a simpler app and add features incrementally'
}`

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'ai',
        content: errorChatMessage
      }])
    } finally {
      setIsGenerating(false)
      setCurrentProgress('')
    }
  }

  // Removed keyword-based detection - now using AI-powered intent detection via parse-intent

  // Handle chat submit - ALWAYS uses AI-powered intent detection
  const handleChatSubmit = async (message: string) => {
    // STEP 1: Check credits before doing anything
    const creditCheck = await checkCredits()

    if (!creditCheck.hasEnoughCredits) {
      setCurrentCreditBalance(creditCheck.currentCredits)
      setShowInsufficientCredits(true)
      return
    }

    // Add user message
    // Note: DON'T clear generated files here - only clear on "create" intent
    // For "modify" and "fix" intents, we need to keep existing files for merging

    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      type: 'user',
      content: message
    }
    setMessages(prev => [...prev, userMessage])
    setPendingMessage(message)
    setIsGenerating(true)
    setSidebarOpen(false)
    setCurrentProgress('Analyzing your request...')

    // Save user message to database
    try {
      await projectsApi.saveChatMessage(projectId, 'user', message)
    } catch (err) {
      console.error('Failed to save user message:', err)
    }

    try {
      const supabase = createSupabaseBrowser()

      // Build context for AI intent detection (V3 simplified)
      const hasApp = generatedFiles && Object.keys(generatedFiles).length > 0
      const currentAppContext = hasApp ? {
        appName: currentProject?.name || 'Current App',
        files: Object.keys(generatedFiles)
      } : undefined

      // Collect recent chat history for context
      const chatHistory = messages.slice(-10).map(m => ({
        role: m.type === 'user' ? 'user' : 'assistant',
        content: m.content
      }))

      console.log('Calling parse-intent with full context:', { hasApp, historyLength: chatHistory.length })

      // ALWAYS call parse-intent first - AI decides the intent
      const parseResponse = await supabase.functions.invoke('parse-intent', {
        body: {
          prompt: message,
          currentAppContext,
          chatHistory
        }
      })

      if (parseResponse.error) {
        throw new Error(`Failed to parse: ${parseResponse.error.message}`)
      }

      const parsedIntent = parseResponse.data.parsedIntent
      const intentType = parsedIntent.intentType

      console.log('AI detected intent:', { intentType, hasDirectAnswer: !!parsedIntent.directAnswer })

      // Handle QUESTION intent - show answer without generating code
      if (intentType === 'question') {
        const aiResponse = parsedIntent.directAnswer || 'I understand your question, but I need more context to provide a helpful answer.'
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          type: 'ai',
          content: aiResponse
        }])

        // Save AI response to database
        try {
          await projectsApi.saveChatMessage(projectId, 'ai', aiResponse)
        } catch (err) {
          console.error('Failed to save AI message:', err)
        }

        setIsGenerating(false)
        setCurrentProgress('')
        return // Don't generate code!
      }

      // Handle CREATE intent - go directly to generation (no component pre-determination)
      if (intentType === 'create') {
        // Clear old files for NEW project creation
        setGeneratedFiles(null)

        // Add AI acknowledgment
        const aiResponse = `🚀 Great! I'll build "${parsedIntent.appName}" for you. Planning the architecture and generating the app...`
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          type: 'ai',
          content: aiResponse
        }])

        // Save AI message and update project context
        try {
          await projectsApi.saveChatMessage(projectId, 'ai', aiResponse)
          await projectsApi.updateProjectContext(projectId, parsedIntent, [])
          console.log('✅ Project context saved')
        } catch (err) {
          console.error('Failed to save project context:', err)
        }

        // UI-First: Always go directly to generation
        // System prompt will enforce UI-only on first generation
        // Supabase will be added only when user explicitly requests it
        setCurrentProgress('Planning architecture...')
        handleConfirmAndGenerate(message, 'create')
        return
      }

      // Handle FIX or MODIFY intent - skip component selection, go straight to generation
      if (intentType === 'fix' || intentType === 'modify') {
        // Add AI acknowledgment
        const aiResponse = intentType === 'fix'
          ? `🔧 I'll fix that issue with the current app...`
          : `✨ I'll add that feature to the current app...`

        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          type: 'ai',
          content: aiResponse
        }])

        // Save AI acknowledgment
        try {
          await projectsApi.saveChatMessage(projectId, 'ai', aiResponse)
        } catch (err) {
          console.error('Failed to save AI message:', err)
        }

        // Go directly to V3 generation
        setCurrentProgress('Generating improvements...')
        handleConfirmAndGenerate(message, intentType)
        return
      }

      // Fallback - shouldn't reach here
      throw new Error(`Unknown intent type: ${intentType}`)

    } catch (err: any) {
      console.error('Error:', err)
      error(err.message || 'Failed to analyze request')
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'ai',
        content: `❌ Error: ${err.message || 'Failed to analyze request. Please try again.'}`
      }])
      setIsGenerating(false)
      setCurrentProgress('')
    }
  }

  // Handle stop generation
  const handleStopGeneration = () => {
    setIsGenerating(false)
    setCurrentProgress('')
    // TODO: Implement actual abort controller for fetch
  }

  // Handle New App button click
  const handleNewAppClick = () => {
    // If generation is in progress, show confirmation dialog
    if (v3.isGenerating) {
      setShowCancelDialog(true)
    } else {
      // No generation in progress, navigate directly
      router.push('/dashboard')
    }
  }

  // Handle confirmed cancellation
  const handleConfirmedCancellation = async () => {
    if (v3.isGenerating) {
      console.log('[UI] User confirmed cancellation, stopping V3 generation')
      v3.cancelGeneration()
      success('Generation cancelled successfully')
      router.push('/dashboard')
    }
    setShowCancelDialog(false)
  }

  // Handle project download
  const handleDownload = async () => {
    if (!generatedFiles || Object.keys(generatedFiles).length === 0) {
      error('No files to download. Generate an app first.')
      return
    }

    try {
      // Determine project metadata (V3 simplified)
      const projectName = currentProject?.name || 'my-app'
      const description = currentProject?.description || 'Generated with VIBD AI'
      const needsDatabase = 'schema.sql' in generatedFiles

      console.log('Downloading project:', { projectName, filesCount: Object.keys(generatedFiles).length, needsDatabase })

      // Call export-project Edge Function using fetch (for binary response)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

      const response = await fetch(`${supabaseUrl}/functions/v1/export-project`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          projectName,
          description,
          generatedFiles,
          needsDatabase
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Export failed: ${errorText}`)
      }

      // Get the ZIP file as a blob
      const blob = await response.blob()

      // Trigger browser download
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${projectName.toLowerCase().replace(/[^a-z0-9-]/g, '-')}.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      success('Project downloaded successfully!')
    } catch (err: any) {
      console.error('Download error:', err)
      error(`Download failed: ${err.message}`)
    }
  }

  // Handle project fork to GitHub
  const handleFork = async () => {
    if (!generatedFiles || Object.keys(generatedFiles).length === 0) {
      error('No files to fork. Generate an app first.')
      return
    }

    try {
      const supabase = createSupabaseBrowser()

      // Get authenticated user
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) {
        error('You must be logged in to fork to GitHub')
        return
      }

      // Check if user has GitHub connection
      const githubConnection = await getUserGitHubConnection(authUser.id)
      if (!githubConnection) {
        error('Please connect your GitHub account in Settings first')
        return
      }

      // Validate GitHub token is still valid
      try {
        await getGitHubUserInfo(githubConnection.access_token)
      } catch (tokenErr) {
        console.error('GitHub token validation failed:', tokenErr)
        error('GitHub token has expired. Please reconnect your GitHub account in Settings.')
        return
      }

      // Check if project already has a GitHub repo
      const { data: existingRepo } = await supabase
        .from('github_repositories')
        .select('*')
        .eq('project_id', projectId)
        .single()

      if (existingRepo) {
        error(`This project is already forked to ${existingRepo.github_repo_full_name}`)
        return
      }

      success('Creating GitHub repository...')

      // Create GitHub repository with vibd- prefix
      const projectName = currentProject?.name || 'my-app'
      let repoName = `vibd-${projectName.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`
      const description = currentProject?.description || 'Generated with VIBD AI'

      let repo
      try {
        repo = await createGitHubRepository(
          githubConnection.access_token,
          repoName,
          description,
          false // public by default
        )
      } catch (createErr: any) {
        // If repo name already exists, try with timestamp suffix
        if (createErr.message?.includes('already exists')) {
          repoName = `${repoName}-${Date.now()}`
          success(`Repository name taken, trying ${repoName}...`)
          repo = await createGitHubRepository(
            githubConnection.access_token,
            repoName,
            description,
            false
          )
        } else {
          throw createErr
        }
      }

      console.log('GitHub repo created:', repo)
      success(`Repository created: ${repo.name}`)

      // Push files to GitHub
      success('Pushing code to GitHub...')
      const commitResult = await pushFilesToGitHub(
        githubConnection.access_token,
        repo.full_name,
        generatedFiles,
        'Initial commit from VIBD AI'
      )

      console.log('Code pushed to GitHub:', commitResult)

      // Save repo info to database
      const { error: dbError } = await supabase
        .from('github_repositories')
        .insert({
          project_id: projectId,
          user_id: authUser.id,
          github_repo_id: repo.id,
          github_repo_name: repo.name,
          github_repo_full_name: repo.full_name,
          github_repo_url: repo.html_url,
          is_private: repo.private,
          last_push_at: new Date().toISOString(),
        })

      if (dbError) {
        console.error('Failed to save repo to database:', dbError)
        // Don't fail the whole operation - repo is created, just warn
        error('Repository created but failed to save to database')
      } else {
        success(`Successfully forked to ${repo.full_name}! Opening repository...`)
        // Open GitHub repo in new tab
        window.open(repo.html_url, '_blank')
      }
    } catch (err: any) {
      console.error('Fork error:', err)
      error(`Failed to fork to GitHub: ${err.message}`)
    }
  }

  // Handle project deployment to Vercel
  const handleDeploy = async () => {
    if (!generatedFiles || Object.keys(generatedFiles).length === 0) {
      error('No files to deploy. Generate an app first.')
      return
    }

    try {
      const supabase = createSupabaseBrowser()

      // Get authenticated user
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) {
        error('You must be logged in to deploy')
        return
      }

      // Check if GitHub repo exists
      const { data: repo } = await supabase
        .from('github_repositories')
        .select('github_repo_url')
        .eq('project_id', projectId)
        .single()

      if (!repo) {
        error('Please fork to GitHub first before deploying to Vercel')
        return
      }

      // Set GitHub repo URL and show modal (autoStart will trigger deployment)
      setGithubRepoUrl(repo.github_repo_url)
      setShowDeployModal(true)
    } catch (err: any) {
      console.error('Deploy preparation error:', err)
      error(`Failed to prepare deployment: ${err.message}`)
    }
  }

  // Handle file selection
  const handleFileSelect = (filePath: string) => {
    setSelectedFilePath(filePath)
    console.log('Selected file:', filePath)
  }

  // Get current file content
  const getCurrentFileContent = () => {
    if (!selectedFilePath || !generatedFiles) return null
    return generatedFiles[selectedFilePath] || null
  }

  // V3 is now the only generation system - no feature flags needed

  // Auto-trigger chat submission if prompt is in URL (from dashboard navigation)
  useEffect(() => {
    // Only process once when component mounts
    if (promptProcessed) return

    const params = new URLSearchParams(window.location.search)
    const initialPrompt = params.get('prompt')

    if (initialPrompt && messages.length === 0 && !isGenerating) {
      console.log('Auto-triggering chat with prompt from URL:', initialPrompt)
      setPromptProcessed(true)

      // Remove prompt from URL to avoid re-triggering on refresh
      const newUrl = window.location.pathname
      window.history.replaceState({}, '', newUrl)

      // Trigger chat submission with the initial prompt
      handleChatSubmit(initialPrompt)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, isGenerating, promptProcessed])

  // Auto-resume generation after OAuth redirect (Step 3)
  useEffect(() => {
    // Only run once - prevent multiple executions
    if (oauthResumeProcessed) return

    const params = new URLSearchParams(window.location.search)
    const supabaseSuccess = params.get('supabase_success')

    if (supabaseSuccess === 'true' && !isGenerating) {
      console.log('🔄 OAuth completed successfully - checking for pending prompt')

      // Mark as processed IMMEDIATELY to prevent re-runs
      setOauthResumeProcessed(true)

      // Clean up URL FIRST before reading localStorage
      const newUrl = window.location.pathname
      window.history.replaceState({}, '', newUrl)

      // NOW read pending state from localStorage (persists across navigation)
      const pendingPrompt = localStorage.getItem('vibd_pending_prompt')
      const pendingIntent = localStorage.getItem('vibd_pending_intent')

      if (pendingPrompt && pendingIntent) {
        console.log('✅ Found pending prompt in localStorage:', pendingPrompt)

        // Show success toast
        success('✅ Supabase connected! Resuming generation...')

        // Re-check OAuth connection (should be connected now)
        checkSupabaseConnection().then(() => {
          // Resume generation with the pending prompt
          console.log('🚀 Resuming generation with:', pendingPrompt)
          handleConfirmAndGenerate(pendingPrompt, pendingIntent as 'create' | 'fix' | 'modify')

          // Clear localStorage after resuming
          localStorage.removeItem('vibd_pending_prompt')
          localStorage.removeItem('vibd_pending_intent')

          // Clear React state as well
          setPendingUserMessage('')
          setPendingIntentType(null)
        })
      } else {
        console.log('⚠️ No pending prompt found in localStorage')
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating, oauthResumeProcessed])

  return (
    <div className="h-screen flex bg-gray-100 dark:bg-[#030303]">
      {/* Sidebar */}
      <AppSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        user={user}
        onNewApp={handleNewAppClick}
      >
        {/* Project List */}
        {loading ? (
          <div className="flex justify-center">
            <LoadingSpinner size="sm" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">No previous apps</div>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <Link key={project.id} href={`/project/${project.id}`} className="block mb-3">
                <div className="text-sm text-white font-medium cursor-pointer px-4 py-3 rounded-lg bg-[#2A2A2A] hover:bg-[#3A3A3A] transition-colors">
                  {project.name}
                </div>
              </Link>
            ))}
          </div>
        )}
      </AppSidebar>

      {/* Main Content */}
      <div className="flex-1 rounded-3xl ml-2 my-4 mr-4 shadow-lg dark:shadow-none flex flex-col overflow-hidden bg-white dark:bg-[#1D1D1D]">
        {/* Main Header with Breadcrumb */}
        <div className="h-24 lg:h-20 xl:h-24 bg-transparent flex items-center justify-between pl-3 lg:pl-2 xl:pl-3 pr-6 lg:pr-4 xl:pr-6 py-4 lg:py-3 xl:py-4">
          <div className="flex items-center gap-1">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(true)}
                className="w-10 h-10 p-0 hover:bg-gray-100 dark:hover:bg-[#2A2A2A] rounded-lg"
              >
                <PanelRight className="w-3.5 h-3.5 text-gray-600 dark:text-gray-300" />
              </Button>
            )}

            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm">
              <Link
                href="/dashboard"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                VIBD
              </Link>
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 dark:text-white">
                  {currentProject?.name || 'Loading...'}
                </span>
              </div>
            </div>
          </div>

          {/* Project Toolbar */}
          <ProjectToolbar
            onDownload={handleDownload}
            onFork={handleFork}
            onDeploy={handleDeploy}
            onSettings={() => setSettingsOpen(true)}
          />
        </div>

        {/* Content Area */}
        <div className="flex-1 flex pl-3 lg:pl-2 xl:pl-3 pr-0 py-4 lg:py-3 xl:py-4 gap-2 rounded-b-3xl overflow-hidden bg-white dark:bg-[#1D1D1D]">
          {/* Left Side - Project Sidebar */}
          <div className="w-12 lg:w-10 xl:w-12 flex flex-col gap-2 mt-3 lg:mt-2 xl:mt-3">
            {/* Project Navigation Icons */}
            <button
              onClick={() => handleViewChange('chat')}
              className={`w-10 h-10 lg:w-8 lg:h-8 xl:w-10 xl:h-10 rounded-lg flex items-center justify-center transition-all ${
                activeView === 'chat'
                  ? 'bg-white dark:bg-[#2A2A2A] shadow-sm dark:shadow-none'
                  : 'hover:bg-white dark:hover:bg-[#2A2A2A] hover:shadow-sm dark:hover:shadow-none'
              }`}
            >
              <MessageSquare className={`w-3.5 h-3.5 ${
                activeView === 'chat' ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'
              }`} />
            </button>
            <button
              onClick={() => handleViewChange('code')}
              className={`w-10 h-10 lg:w-8 lg:h-8 xl:w-10 xl:h-10 rounded-lg flex items-center justify-center transition-all ${
                activeView === 'code'
                  ? 'bg-white dark:bg-[#2A2A2A] shadow-sm dark:shadow-none'
                  : 'hover:bg-white dark:hover:bg-[#2A2A2A] hover:shadow-sm dark:hover:shadow-none'
              }`}
            >
              <Code2 className={`w-3.5 h-3.5 ${
                activeView === 'code' ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'
              }`} />
            </button>
          </div>

          {/* Chat/Code Section */}
          <div className={`${activeView === 'chat' ? 'w-96 lg:w-80 xl:w-96' : 'w-[600px] lg:w-[500px] xl:w-[600px]'} transition-all duration-300 h-full flex flex-col min-h-0`}>
            {activeView === 'chat' ? (
              <div className="h-full flex flex-col min-h-0 gap-2">
                <ChatContainer title="Chat" className="flex-1 min-h-0">
                  <ChatHistory
                    messages={messages}
                    isTyping={isGenerating}
                  />
                  <ChatInput
                    onSubmit={handleChatSubmit}
                    onStop={handleStopGeneration}
                    showStopButton={isGenerating}
                    disabled={isGenerating}
                    placeholder={isGenerating ? currentProgress : "Describe the app you want to build..."}
                  />
                </ChatContainer>
              </div>
            ) : (
              <div className="rounded-2xl shadow-lg dark:shadow-none bg-white dark:bg-[#181818] flex flex-col h-full">
                {/* Code Header */}
                <div className="h-16 bg-transparent border-b border-gray-200 dark:border-[#2A2A2A] flex items-center justify-between px-6">
                  <div className="flex items-center gap-3">
                    <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Code View</h1>
                    {generatedFiles && (
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {Object.keys(generatedFiles).length} files
                      </span>
                    )}
                  </div>
                </div>

                {/* File Explorer & Code Content */}
                <div className="flex-1 flex overflow-hidden p-3 gap-3">
                  {/* File Management Panel */}
                  <div className="w-64 flex-shrink-0">
                    <FileManagementPanel
                      files={generatedFiles || {}}
                      selectedFile={selectedFilePath}
                      onFileSelect={handleFileSelect}
                      className="h-full"
                    />
                  </div>

                  {/* Monaco Editor */}
                  <div className="flex-1">
                    {selectedFilePath && getCurrentFileContent() ? (
                      <MonacoEditor
                        fileName={selectedFilePath}
                        content={getCurrentFileContent() || ''}
                        readOnly={true}
                        className="h-full"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full bg-white dark:bg-[#1D1D1D] border border-gray-200 dark:border-[#2A2A2A] rounded-lg">
                        <Code2 className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                        <p className="text-lg font-medium text-gray-500 dark:text-gray-400">No file selected</p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
                          {generatedFiles && Object.keys(generatedFiles).length > 0
                            ? 'Select a file from the left to view its contents'
                            : 'Generate an app to view the code'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Side - Web Preview (Integrated) */}
          <div className="flex-1 flex flex-col">
            {/* Runtime Error Banner */}
            {runtimeError && !isFixing && !isGenerating && (
              <ErrorBanner
                error={runtimeError}
                onDismiss={() => setRuntimeError(null)}
                onFix={handleFixError}
                isFixing={isFixing}
              />
            )}

            {/* Old Error Alert (kept for generation errors) */}
            {!runtimeError && errorDetails && !isFixing && (
              <div className="mx-3 mb-2 p-4 bg-red-500/10 border-2 border-red-500/30 rounded-lg">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-red-400 mb-2 flex items-center gap-2">
                      <span>⚠️</span>
                      {errorDetails.location === 'Generation Error' ? 'Generation Issue' : 'Runtime Error Detected'}
                    </h3>

                    {/* Main Error Message */}
                    <div className="bg-red-900/20 p-3 rounded border border-red-500/20 mb-3">
                      <p className="text-sm text-red-200 font-medium mb-1">
                        {errorDetails.errorMessage}
                      </p>
                      {errorDetails.errorStack && (
                        <p className="text-xs text-red-300/80 mt-2">
                          {errorDetails.errorStack}
                        </p>
                      )}
                    </div>

                    {/* Show original error for debugging (if different) */}
                    {errorDetails.originalError && errorDetails.originalError !== errorDetails.errorMessage && (
                      <details className="mb-3">
                        <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-400">
                          Technical details
                        </summary>
                        <div className="mt-2 p-2 bg-gray-900/50 rounded">
                          <p className="font-mono text-xs text-gray-400">
                            {errorDetails.originalError}
                          </p>
                        </div>
                      </details>
                    )}

                    {errorDetails.location && errorDetails.location !== 'Generation Error' && (
                      <p className="text-xs text-gray-400 mb-2">
                        📍 Location: {errorDetails.location}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setErrorDetails(null)}
                    className="ml-2 text-gray-400 hover:text-white text-sm"
                  >
                    ✕
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleFixWithAI(errorDetails)}
                    disabled={isFixing}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {errorDetails.location === 'Generation Error' ? '🔄 Retry Generation' : '🤖 Fix with AI'}
                  </button>

                  {/* Additional help button for generation errors */}
                  {errorDetails.location === 'Generation Error' && (
                    <button
                      onClick={() => {
                        setErrorDetails(null)
                        // Clear messages and let user try with different prompt
                        setMessages(prev => [...prev, {
                          id: Date.now().toString(),
                          type: 'ai',
                          content: '💡 Try describing your app differently. For example:\n• "Create a React todo list app"\n• "Build a single-page application for task management"\n• "Make a client-side app for tracking tasks"'
                        }])
                      }}
                      className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-semibold rounded transition-colors"
                    >
                      💭 Get Suggestions
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Test Results Panel (Phase 2.1.3) */}
            {(testErrors.length > 0 || testWarnings.length > 0) && (
              <div className="mx-3 mb-2 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-yellow-400 mb-2 flex items-center gap-2">
                      <span>🧪</span>
                      Code Validation Results
                    </h3>
                    <div className="space-y-2">
                      {testErrors.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-red-400 mb-2">
                            ❌ {testErrors.length} Error{testErrors.length > 1 ? 's' : ''} Found:
                          </p>
                          <div className="space-y-1 max-h-40 overflow-y-auto">
                            {testErrors.map((err, idx) => (
                              <div key={idx} className="bg-red-900/20 p-2 rounded border border-red-500/20">
                                <p className="font-mono text-xs text-red-300 mb-1">
                                  <span className="text-red-400 font-semibold">{err.file}</span>
                                  {err.line && <span className="text-red-400">:{err.line}</span>}
                                </p>
                                <p className="text-xs text-red-200">{err.message}</p>
                                <span className="text-xs text-red-400/60">Type: {err.type}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {testWarnings.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-yellow-400 mb-2">
                            ⚠️ {testWarnings.length} Warning{testWarnings.length > 1 ? 's' : ''}:
                          </p>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {testWarnings.map((warning, idx) => (
                              <div key={idx} className="bg-yellow-900/20 p-2 rounded border border-yellow-500/20">
                                <p className="font-mono text-xs text-yellow-200">{warning}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setTestErrors([])
                      setTestWarnings([])
                    }}
                    className="ml-2 text-gray-400 hover:text-white text-sm"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  💡 These validation errors were detected during code generation. The app may still work, but some features might be broken.
                </p>
              </div>
            )}

            {/* Web Preview */}
            <div className="flex-1 min-h-0">
              {generatedFiles && Object.keys(generatedFiles).length > 0 ? (
                <WebContainerPreview
                  files={generatedFiles}
                  changedFiles={v3.changedFiles}  // Pass changed files for selective updates
                  appName={currentProject?.name || 'App'}
                  className="w-full h-full"
                  onError={handleRuntimeError}  // Capture runtime errors
                />
              ) : isGenerating ? (
                // Loading State During Generation - Video Animation
                <div className="w-full h-full flex items-center justify-center bg-[#0a0a0a] rounded-lg">
                  <div className="text-center space-y-6 max-w-lg">
                    {/* Video Animation */}
                    <video
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-80 h-auto mx-auto"
                    >
                      <source src="/vibd-loading.mp4" type="video/mp4" />
                    </video>

                    {/* Status Text */}
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold text-white">
                        {v3.currentFile ? 'Generating Files...' : 'Starting Generation...'}
                      </h3>
                      {v3.currentFile && (
                        <p className="text-sm text-gray-400">
                          Creating: <span className="font-mono text-pink-400">
                            {v3.currentFile.split('/').pop()}
                          </span>
                        </p>
                      )}
                      {v3.completedFiles.length > 0 && (
                        <p className="text-xs text-gray-500">
                          ✅ Completed {v3.completedFiles.length} file{v3.completedFiles.length !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-[#1D1D1D] rounded-lg border border-gray-200 dark:border-[#2A2A2A]">
                  <div className="text-center space-y-4 p-8">
                    <div className="w-16 h-16 mx-auto bg-gray-100 dark:bg-[#2A2A2A] rounded-2xl flex items-center justify-center">
                      <svg className="w-8 h-8 text-gray-400 dark:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        No Preview Available
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Start chatting to generate your app
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} />
        ))}
      </div>

      {/* Cancellation Confirmation Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Generation?</AlertDialogTitle>
            <AlertDialogDescription>
              Your app is currently being generated. If you start a new app, the current generation will be cancelled.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Generating</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmedCancellation}>
              Cancel & Start New
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Supabase Provisioning Prompt */}
      <SupabaseProvisioningPrompt
        isOpen={showSupabasePrompt}
        onClose={() => setShowSupabasePrompt(false)}
        onAutoProvision={handleAutoProvision}
        onManualSetup={handleManualSetup}
        hasOAuthConnection={hasOAuthConnection}
        isCheckingConnection={isCheckingConnection}
      />

      {/* Settings Modal */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Deploy to Vercel Modal */}
      {showDeployModal && githubRepoUrl && (() => {
        // Only pass Supabase credentials if the project actually uses Supabase
        const needsSupabase = hasSupabaseIntegration(generatedFiles)
        return (
          <DeployToVercel
            projectId={projectId}
            projectName={currentProject?.name || 'my-app'}
            githubRepoUrl={githubRepoUrl}
            supabaseUrl={needsSupabase ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined}
            supabaseAnonKey={needsSupabase ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : undefined}
            autoStart={true}
          />
        )
      })()}

      {/* Insufficient Credits Modal */}
      <InsufficientCreditsModal
        open={showInsufficientCredits}
        onOpenChange={setShowInsufficientCredits}
        currentCredits={currentCreditBalance}
      />
    </div>
  )
}