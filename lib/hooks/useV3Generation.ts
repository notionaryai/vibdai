/**
 * useV3Generation Hook - Client-Side V3 Streaming
 *
 * Manages V3 single-stream generation with real-time parsing.
 * Connects to orchestrate-v3 Edge Function via SSE.
 *
 * Version: 3.7.0
 * Created: November 8, 2025
 * Updated: November 14, 2025 - Added client-side import validation
 */

import { useState, useCallback, useRef } from 'react'
import { diffLines } from 'diff'
import { parseVIBDArtifacts, extractPartialActions, estimateProgress, type VIBDArtifact } from '@/supabase/_shared_v3/artifact-parser'
import { validateImports, formatValidationResults, suggestFixPrompts, createAutoFixPrompt } from '@/lib/utils/validateImports'
import { autoFixImports } from '@/lib/utils/autoFixImports'

export interface Message {
  role: 'user' | 'assistant'
  content: string
}

export interface V3GenerationState {
  isGenerating: boolean
  progress: number
  streamText: string
  artifacts: VIBDArtifact[]
  files: Record<string, string>
  changedFiles: string[]  // NEW: List of files that actually changed
  completedFiles: string[]
  currentFile: string | null
  currentFileContent: string
  error: string | null
  tokensUsed: number
  duration: number
  // Auto-fix status
  isAutoFixing: boolean
  autoFixAttempted: boolean
  autoFixSuccess: boolean | null
  autoFixedFiles: string[]
}

export interface UseV3GenerationReturn extends V3GenerationState {
  // NEW: Accept messages array for conversation history + existing files for context
  startGeneration: (
    messages: Message[],
    projectId?: string,
    existingFiles?: Record<string, string>
  ) => Promise<{
    allFiles: Record<string, string>
    changedFiles: string[]
  }>

  // LEGACY: Single prompt support (deprecated)
  startGenerationLegacy: (prompt: string, projectId?: string) => Promise<{
    allFiles: Record<string, string>
    changedFiles: string[]
  }>

  cancelGeneration: () => void
  reset: () => void
}

/**
 * Key files that Claude MUST see for accurate updates
 * These files contain critical information like dependencies, app structure, etc.
 */
const KEY_FILE_PATTERNS = [
  'package.json',           // CRITICAL: dependency list
  'src/App.tsx',
  'src/main.tsx',
  'src/index.css',
  'tailwind.config.cjs',
  'tailwind.config.js',
]

/**
 * Directories containing shared logic that should always be included
 */
const KEY_DIRECTORIES = [
  'src/hooks/',
  'src/contexts/',
  'src/lib/',
  'src/types/',
]

/**
 * Select key files from the file tree that Claude needs to see for updates
 * This prevents issues like missing dependencies, broken imports, etc.
 * Exported so autoFixImports can also use it.
 */
export function selectKeyFiles(files: Record<string, string>): Record<string, string> {
  const keyFiles: Record<string, string> = {}

  for (const [path, content] of Object.entries(files)) {
    const isKeyFile = KEY_FILE_PATTERNS.includes(path) ||
      KEY_DIRECTORIES.some(dir => path.startsWith(dir))

    if (isKeyFile) {
      keyFiles[path] = content
    }
  }

  return keyFiles
}

/**
 * Check if a file has significant content changes (ignores whitespace-only changes)
 */
function hasSignificantChanges(oldContent: string, newContent: string): boolean {
  const diff = diffLines(oldContent, newContent)

  // Check if there are any actual code changes (not just whitespace)
  for (const part of diff) {
    if ((part.added || part.removed) && part.value.trim().length > 0) {
      return true
    }
  }

  return false
}

export function useV3Generation(): UseV3GenerationReturn {
  // State
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [streamText, setStreamText] = useState('')
  const [artifacts, setArtifacts] = useState<VIBDArtifact[]>([])
  const [files, setFiles] = useState<Record<string, string>>({})
  const [changedFiles, setChangedFiles] = useState<string[]>([])  // NEW: Track changed file paths
  const [completedFiles, setCompletedFiles] = useState<string[]>([])
  const [currentFile, setCurrentFile] = useState<string | null>(null)
  const [currentFileContent, setCurrentFileContent] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [tokensUsed, setTokensUsed] = useState(0)
  const [duration, setDuration] = useState(0)

  // Auto-fix state
  const [isAutoFixing, setIsAutoFixing] = useState(false)
  const [autoFixAttempted, setAutoFixAttempted] = useState(false)
  const [autoFixSuccess, setAutoFixSuccess] = useState<boolean | null>(null)
  const [autoFixedFiles, setAutoFixedFiles] = useState<string[]>([])

  // Refs
  const eventSourceRef = useRef<EventSource | null>(null)
  const startTimeRef = useRef<number>(0)
  const generatedFilesRef = useRef<Record<string, string>>({})

  // File statistics for smart merging
  const fileStatsRef = useRef({ new: 0, changed: 0, unchanged: 0 })

  // Track which files changed (for selective WebContainer updates)
  const changedFilesRef = useRef<string[]>([])

  // Reset all state
  const reset = useCallback(() => {
    setIsGenerating(false)
    setProgress(0)
    setStreamText('')
    setArtifacts([])
    setFiles({})
    setChangedFiles([])
    setCompletedFiles([])
    setCurrentFile(null)
    setCurrentFileContent('')
    setError(null)
    setTokensUsed(0)
    setDuration(0)
    setIsAutoFixing(false)
    setAutoFixAttempted(false)
    setAutoFixSuccess(null)
    setAutoFixedFiles([])
    generatedFilesRef.current = {}
    changedFilesRef.current = []
  }, [])

  // Cancel generation
  const cancelGeneration = useCallback(() => {
    console.log('[useV3Generation] Cancelling generation')

    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }

    setIsGenerating(false)
    setError('Generation cancelled by user')
  }, [])

  // Start generation with SSE streaming - NEW: Conversation history support + existing files context
  const startGeneration = useCallback(async (
    messages: Message[],
    projectId?: string,
    existingFiles?: Record<string, string>
  ): Promise<{ allFiles: Record<string, string>, changedFiles: string[] }> => {
    const firstMessage = messages[0]?.content || 'No message'
    console.log('[useV3Generation] Starting V3 generation', {
      messageCount: messages.length,
      firstMessage: firstMessage.substring(0, 100),
      existingFilesCount: existingFiles ? Object.keys(existingFiles).length : 0
    })

    // Only reset on first message (new conversation)
    // Keep state on follow-ups for continuity
    if (messages.length === 1) {
      console.log('[useV3Generation] First message - resetting state')
      reset()
    } else {
      console.log('[useV3Generation] Follow-up message - keeping existing state')
    }

    setIsGenerating(true)
    setError(null)
    startTimeRef.current = Date.now()

    try {
      // Get Supabase URL and auth
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (!supabaseUrl) {
        throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set')
      }

      // Get current user's session token
      const { createSupabaseBrowser } = await import('@/app/lib/supabase')
      const supabase = createSupabaseBrowser()
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        throw new Error('Not authenticated')
      }

      // Build request body with messages array and existing files context
      const existingFilesList = existingFiles ? Object.keys(existingFiles) : []
      // Select key files that Claude MUST see for accurate updates
      const keyFileContents = existingFiles ? selectKeyFiles(existingFiles) : {}

      console.log('[useV3Generation] Key files selected:', Object.keys(keyFileContents).length, Object.keys(keyFileContents))

      const requestBody = JSON.stringify({
        messages,  // ✅ Send full conversation history!
        existingFiles: existingFilesList,  // ✅ Send file list for context-aware updates!
        keyFileContents,  // ✅ Send actual content of key files (package.json, App.tsx, etc.)
        projectId
      })

      // Create EventSource for SSE (using POST via fetch first, then upgrade)
      // Note: EventSource doesn't support POST, so we'll use fetch with streaming

      const response = await fetch(`${supabaseUrl}/functions/v1/orchestrate-v3`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: requestBody
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      if (!response.body) {
        throw new Error('Response body is null')
      }

      // Process SSE stream
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let accumulatedText = ''  // Track text outside of setState to avoid race condition

      while (true) {
        const { done, value } = await reader.read()

        if (done) {
          console.log('[useV3Generation] Stream completed')
          break
        }

        // Decode chunk
        const chunk = decoder.decode(value, { stream: true })
        buffer += chunk

        // Process SSE events (format: "data: {json}\n\n")
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || '' // Keep last incomplete line in buffer

        for (const line of lines) {
          if (!line.trim() || !line.startsWith('data: ')) continue

          try {
            const jsonStr = line.substring(6) // Remove "data: " prefix
            const event = JSON.parse(jsonStr)

            // Handle different event types
            switch (event.type) {
              case 'connected':
                console.log('[useV3Generation] Connected to stream')
                break

              case 'text':
                // Accumulate text OUTSIDE setState to avoid race condition
                accumulatedText += event.data

                // Parse artifacts for progress tracking
                const parseResult = parseVIBDArtifacts(accumulatedText)

                // Track files in ref (for fallback if no fixes needed)
                // But DON'T update files state - wait for validation!
                generatedFilesRef.current = parseResult.files

                // Debug logging
                console.log('[useV3Generation] Text chunk received, total length:', accumulatedText.length)
                console.log('[useV3Generation] Parsed files count:', Object.keys(parseResult.files).length)

                // Update UI state (but NOT files state - that triggers WebContainer mount!)
                setStreamText(accumulatedText)
                setArtifacts(parseResult.artifacts)
                // DON'T setFiles() here - wait for files_fixed or complete event!

                // Extract progress info
                const { completedFiles, currentFile, currentFileContent } = extractPartialActions(accumulatedText)
                setCompletedFiles(completedFiles)
                setCurrentFile(currentFile)
                setCurrentFileContent(currentFileContent)

                // Estimate progress
                const progressPercent = estimateProgress(accumulatedText)
                setProgress(progressPercent)
                break

              case 'complete':
                console.log('[useV3Generation] ✅ Generation complete', event.data)
                // DIAGNOSTIC: Log server-side diagnostics
                console.log('[useV3Generation] 📊 Server Stats:', {
                  tokensUsed: event.data.tokensUsed,
                  durationSeconds: event.data.durationSeconds,
                  stopReason: event.data.stopReason,
                  hasClosingTag: event.data.hasClosingTag,
                  nearTimeout: event.data.nearTimeout
                })
                if (event.data.nearTimeout) {
                  console.warn('[useV3Generation] ⚠️ Server reports generation was NEAR 150s TIMEOUT!')
                }
                if (!event.data.hasClosingTag) {
                  console.warn('[useV3Generation] ⚠️ Server reports response MISSING closing tag!')
                }

                setTokensUsed(event.data.tokensUsed || 0)
                setDuration(event.data.duration || 0)
                setProgress(100)
                setIsGenerating(false)

                // DON'T set files here - let validation complete first
                // This prevents race condition where WebContainer loads files before validation
                // Files will be set after validation + auto-fix in processGeneration()
                if (Object.keys(generatedFilesRef.current).length === 0) {
                  console.warn('[useV3Generation] ⚠️ No files in ref - parsing from final text')
                  const finalParse = parseVIBDArtifacts(accumulatedText)
                  generatedFilesRef.current = finalParse.files
                }
                console.log('[useV3Generation] Generation complete. Files ready for validation:', Object.keys(generatedFilesRef.current).length)
                break

              case 'error':
                console.error('[useV3Generation] ❌ Stream error:', event.data.error || event.data)
                console.error('[useV3Generation] ❌ Full error object:', JSON.stringify(event.data, null, 2))
                setError(event.data.error || 'Unknown error')
                setIsGenerating(false)
                break

              default:
                console.warn('[useV3Generation] Unknown event type:', event.type)
            }
          } catch (err) {
            console.error('[useV3Generation] Failed to parse SSE event:', err)
          }
        }
      }

      // CRITICAL: Do a final parse of ALL accumulated text before returning
      // This ensures we capture any files that might have been in the last chunk
      console.log('[useV3Generation] Stream ended. Doing final parse...')
      console.log('[useV3Generation] Final accumulated text length:', accumulatedText.length)

      const finalParseResult = parseVIBDArtifacts(accumulatedText)
      const newFiles = finalParseResult.files

      console.log('[useV3Generation] Final parse complete!')
      console.log('[useV3Generation] Parse result artifacts:', finalParseResult.artifacts.length)
      console.log('[useV3Generation] Parse result isComplete:', finalParseResult.isComplete)
      console.log('[useV3Generation] Parsed files from Claude:', Object.keys(newFiles).length)

      // DIAGNOSTIC: Log detailed stats about the generation
      const streamDuration = Date.now() - startTimeRef.current
      console.log('[useV3Generation] 📊 Generation Stats:', {
        streamDurationMs: streamDuration,
        streamDurationSeconds: (streamDuration / 1000).toFixed(1),
        textLength: accumulatedText.length,
        isComplete: finalParseResult.isComplete,
        filesGenerated: Object.keys(newFiles).length,
        hasClosingTag: accumulatedText.includes('</vibdArtifact>'),
        last100Chars: accumulatedText.slice(-100).replace(/\n/g, '\\n')
      })

      // DIAGNOSTIC: Warn if generation seems incomplete
      if (!finalParseResult.isComplete) {
        console.warn('[useV3Generation] ⚠️ INCOMPLETE GENERATION DETECTED!')
        console.warn('[useV3Generation] This usually means:')
        console.warn('  1. Supabase 150s timeout killed the connection')
        console.warn('  2. Claude hit token limit (check stopReason)')
        console.warn('  3. Network issue truncated the stream')
      }

      // SMART MERGING: Only update files that actually changed
      const currentFiles = files  // Use current state (not ref) for accurate comparison
      let mergedFiles: Record<string, string> = {}
      let changedFilesList: string[] = []  // Track which files actually changed

      // Reset stats
      fileStatsRef.current = { new: 0, changed: 0, unchanged: 0 }

      // Check each file Claude generated
      for (const [filePath, newContent] of Object.entries(newFiles)) {
        const existingContent = currentFiles[filePath]

        if (!existingContent) {
          // NEW FILE
          console.log(`✨ [V3] New file: ${filePath}`)
          mergedFiles[filePath] = newContent
          changedFilesList.push(filePath)  // Track as changed
          fileStatsRef.current.new++
        } else if (hasSignificantChanges(existingContent, newContent)) {
          // CHANGED FILE
          console.log(`📝 [V3] Updated file: ${filePath}`)
          mergedFiles[filePath] = newContent
          changedFilesList.push(filePath)  // Track as changed
          fileStatsRef.current.changed++
        } else {
          // UNCHANGED FILE (keep existing)
          console.log(`⏭️  [V3] Skipped unchanged file: ${filePath}`)
          mergedFiles[filePath] = existingContent  // Keep old content
          fileStatsRef.current.unchanged++
        }
      }

      // Also keep any existing files that Claude didn't mention
      for (const [filePath, content] of Object.entries(currentFiles)) {
        if (!mergedFiles[filePath]) {
          console.log(`📌 [V3] Preserved existing file: ${filePath}`)
          mergedFiles[filePath] = content
        }
      }

      // Log statistics
      const { new: newCount, changed, unchanged } = fileStatsRef.current
      console.log(`📊 [V3] File merge stats: ${newCount} new, ${changed} changed, ${unchanged} unchanged`)
      console.log('[useV3Generation] Total files after merge:', Object.keys(mergedFiles).length)
      console.log('[useV3Generation] Changed files:', changedFilesList.length, '-', changedFilesList.join(', '))

      // Validate imports (client-side, no Edge Function impact)
      console.log('[useV3Generation] 🔍 Validating imports...')
      let validation = validateImports(mergedFiles)
      console.log(formatValidationResults(validation))

      // AUTO-FIX LOGIC: Retry loop for cascading import errors
      const MAX_AUTO_FIX_ATTEMPTS = 3
      let autoFixAttempt = 0
      let totalAutoFixedFiles: string[] = []

      while (!validation.valid && autoFixAttempt < MAX_AUTO_FIX_ATTEMPTS) {
        autoFixAttempt++
        console.log(`[useV3Generation] 🤖 Auto-fix attempt ${autoFixAttempt}/${MAX_AUTO_FIX_ATTEMPTS}`)

        // Skip if too many errors (likely fundamental generation issue)
        if (validation.invalidImports.length > 15) {
          console.warn(`[useV3Generation] ⚠️ Too many invalid imports (${validation.invalidImports.length}), skipping auto-fix`)
          console.warn('💡 Suggested fix:', suggestFixPrompts(validation)[0])
          break
        }

        setIsAutoFixing(true)
        setAutoFixAttempted(true)

        try {
          // Call auto-fix function
          const fixResult = await autoFixImports(
            mergedFiles,
            validation,
            messages, // Send full conversation history
            projectId
          )

          if (!fixResult.success || fixResult.filesGenerated.length === 0) {
            console.error(`[useV3Generation] ❌ Auto-fix attempt ${autoFixAttempt} failed:`, fixResult.error || 'No files generated')
            break
          }

          console.log(`[useV3Generation] ✅ Attempt ${autoFixAttempt} generated ${fixResult.filesGenerated.length} files:`, fixResult.filesGenerated)

          // Merge and track fixed files
          mergedFiles = fixResult.allFiles
          changedFilesList = [...changedFilesList, ...fixResult.filesGenerated]
          totalAutoFixedFiles.push(...fixResult.filesGenerated)

          // Re-validate
          validation = validateImports(mergedFiles)

          if (validation.valid) {
            console.log(`[useV3Generation] ✅ All imports fixed after ${autoFixAttempt} attempt(s)!`)
            setAutoFixSuccess(true)
            setAutoFixedFiles(totalAutoFixedFiles)
            setIsAutoFixing(false)
            break
          }

          console.log(`[useV3Generation] Attempt ${autoFixAttempt} fixed ${fixResult.filesGenerated.length} files, ${validation.invalidImports.length} imports still missing`)

        } catch (fixError: any) {
          console.error(`[useV3Generation] ❌ Auto-fix attempt ${autoFixAttempt} exception:`, fixError)
          break
        }
      }

      // Final state update after retry loop
      setIsAutoFixing(false)
      if (autoFixAttempt > 0) {
        setAutoFixAttempted(true)
        setAutoFixedFiles(totalAutoFixedFiles)

        if (!validation.valid) {
          console.warn(`[useV3Generation] ⚠️ Auto-fix exhausted ${autoFixAttempt} attempts, ${validation.invalidImports.length} imports still missing`)
          setAutoFixSuccess(false)
        }
      }

      // CRITICAL: Final validation check before loading files into WebContainer
      // This prevents export errors from reaching Vite compiler
      const finalValidation = validateImports(mergedFiles)

      if (!finalValidation.valid) {
        const exportErrors = finalValidation.invalidImports.filter(imp =>
          imp.importStatement.toLowerCase().includes('export') ||
          imp.resolvedPath.toLowerCase().includes('export')
        )
        const duplicateErrors = finalValidation.duplicateImports || []

        if (exportErrors.length > 0 || duplicateErrors.length > 0) {
          console.error('[useV3Generation] ❌ CRITICAL: Export/duplicate errors after auto-fix')
          console.error('[useV3Generation] Export errors:', exportErrors.length)
          console.error('[useV3Generation] Duplicate errors:', duplicateErrors.length)
          console.error(formatValidationResults(finalValidation))

          // Show error to user instead of loading broken files
          const errorMessage = `Generation produced ${exportErrors.length + duplicateErrors.length} critical import/export errors that could not be auto-fixed. Please try regenerating.`
          console.error('[useV3Generation]', errorMessage)

          // Update refs with empty files to prevent loading
          generatedFilesRef.current = {}
          changedFilesRef.current = []

          // Update state
          setChangedFiles([])
          setFiles({}) // Clear any existing files

          return {
            allFiles: {},
            changedFiles: [],
            error: errorMessage
          }
        }
      }

      // Update refs
      generatedFilesRef.current = mergedFiles
      changedFilesRef.current = changedFilesList

      // Update state
      setChangedFiles(changedFilesList)

      // ✅ SAFE TO LOAD: Validation passed, set files (triggers WebContainer mount)
      console.log('[useV3Generation] ✅ Validation passed. Loading', Object.keys(mergedFiles).length, 'files into WebContainer')
      setFiles(mergedFiles)

      console.log('[useV3Generation] Returning', Object.keys(mergedFiles).length, 'files,', changedFilesList.length, 'changed')
      return {
        allFiles: mergedFiles,
        changedFiles: changedFilesList
      }

    } catch (err: any) {
      console.error('[useV3Generation] ❌ Generation failed:', err)
      setError(err.message || 'Unknown error occurred')
      setIsGenerating(false)
      throw err // Re-throw so caller can handle
    }
  }, [reset])

  // LEGACY: Single prompt support for backward compatibility
  const startGenerationLegacy = useCallback(async (prompt: string, projectId?: string): Promise<{
    allFiles: Record<string, string>
    changedFiles: string[]
  }> => {
    console.log('[useV3Generation] Legacy mode: Converting single prompt to messages array')
    // Convert single prompt to messages array
    const messages: Message[] = [{ role: 'user', content: prompt }]
    return startGeneration(messages, projectId)
  }, [startGeneration])

  return {
    // State
    isGenerating,
    progress,
    streamText,
    artifacts,
    files,
    changedFiles,
    completedFiles,
    currentFile,
    currentFileContent,
    error,
    tokensUsed,
    duration,

    // Auto-fix state
    isAutoFixing,
    autoFixAttempted,
    autoFixSuccess,
    autoFixedFiles,

    // Actions
    startGeneration,
    startGenerationLegacy,
    cancelGeneration,
    reset
  }
}
