/**
 * Auto-Fix Imports Utility
 *
 * Automatically generates missing files when import validation fails.
 * Calls orchestrate-v3 Edge Function with structured prompt to generate
 * only the missing components/files.
 *
 * Flow:
 * 1. Receive validation result with missing imports
 * 2. Build context-aware prompt for Claude
 * 3. Stream response from Edge Function
 * 4. Parse new files from artifacts
 * 5. Merge with existing files
 * 6. Return complete file tree
 */

import { createAutoFixPrompt, type ImportValidationResult } from './validateImports'
import { selectKeyFiles, type Message } from '@/lib/hooks/useV3Generation'

export interface AutoFixResult {
  success: boolean
  newFiles: Record<string, string>
  allFiles: Record<string, string>
  filesGenerated: string[]
  error?: string
}

/**
 * Automatically fix missing imports by generating missing files
 *
 * @param existingFiles - Current file tree
 * @param validation - Import validation result
 * @param conversationHistory - Full conversation history for context
 * @param projectId - Optional project ID for tracking
 * @returns Auto-fix result with new and merged files
 */
export async function autoFixImports(
  existingFiles: Record<string, string>,
  validation: ImportValidationResult,
  conversationHistory: Message[],
  projectId?: string
): Promise<AutoFixResult> {
  try {
    console.log('[autoFixImports] Starting auto-fix for', validation.invalidImports.length, 'missing imports')

    // Create structured fix prompt with file contents for incomplete files
    const fixPrompt = createAutoFixPrompt(validation, Object.keys(existingFiles), existingFiles)

    console.log('[autoFixImports] Fix prompt:', fixPrompt.substring(0, 200) + '...')

    // Build messages array with conversation history + fix request
    const messages: Message[] = [
      ...conversationHistory,
      {
        role: 'user',
        content: fixPrompt
      }
    ]

    // Get Supabase client and auth token
    const { createSupabaseBrowser } = await import('@/app/lib/supabase')
    const supabase = createSupabaseBrowser()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      throw new Error('Not authenticated')
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl) {
      throw new Error('NEXT_PUBLIC_SUPABASE_URL not set')
    }

    // Call orchestrate-v3 Edge Function
    // Include key file contents so Claude can see package.json and other important files
    const keyFileContents = selectKeyFiles(existingFiles)
    console.log('[autoFixImports] Calling orchestrate-v3 with', Object.keys(keyFileContents).length, 'key files...')

    const response = await fetch(`${supabaseUrl}/functions/v1/orchestrate-v3`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        messages,
        existingFiles: Object.keys(existingFiles),
        keyFileContents,  // ✅ Now Claude sees package.json during auto-fix!
        projectId
      })
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    if (!response.body) {
      throw new Error('Response body is null')
    }

    // Parse SSE stream
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let accumulatedText = ''

    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        console.log('[autoFixImports] Stream completed')
        break
      }

      // Decode chunk
      const chunk = decoder.decode(value, { stream: true })
      buffer += chunk

      // Process SSE events
      const lines = buffer.split('\n\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.trim() || !line.startsWith('data: ')) continue

        try {
          const jsonStr = line.substring(6)
          const event = JSON.parse(jsonStr)

          switch (event.type) {
            case 'text':
              accumulatedText += event.data
              break

            case 'complete':
              console.log('[autoFixImports] Generation complete')
              break

            case 'error':
              throw new Error(event.data.error || 'Unknown error')
          }
        } catch (err) {
          console.error('[autoFixImports] Failed to parse SSE event:', err)
        }
      }
    }

    // Parse artifacts from accumulated text
    const { parseVIBDArtifacts } = await import('@/supabase/_shared_v3/artifact-parser')
    const parseResult = parseVIBDArtifacts(accumulatedText)

    const newFiles = parseResult.files
    const filesGenerated = Object.keys(newFiles)

    console.log('[autoFixImports] Generated', filesGenerated.length, 'new files:', filesGenerated.join(', '))

    // Merge new files with existing
    const allFiles = { ...existingFiles, ...newFiles }

    return {
      success: true,
      newFiles,
      allFiles,
      filesGenerated
    }
  } catch (error: any) {
    console.error('[autoFixImports] Auto-fix failed:', error)
    return {
      success: false,
      newFiles: {},
      allFiles: existingFiles,
      filesGenerated: [],
      error: error.message || 'Unknown error'
    }
  }
}
