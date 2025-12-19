/**
 * V2 Integration Snippet for Project Page
 *
 * This shows the minimal changes needed to integrate v2 file-by-file generation
 * alongside the existing v1 monolithic system.
 *
 * Add these imports, state, and conditional rendering to the existing project page.
 */

// ===========================================================================
// 1. ADD THESE IMPORTS AT THE TOP (after existing imports)
// ===========================================================================

import { useFileByFileGeneration } from '@/lib/hooks/useFileByFileGeneration'
import { FileByFileProgress } from '@/components/generation/FileByFileProgress'
import { shouldUseV2Generation } from '@/lib/feature-flags'

// ===========================================================================
// 2. ADD THIS STATE IN THE COMPONENT (after existing state declarations)
// ===========================================================================

// V2 file-by-file generation hook
const v2Generation = useFileByFileGeneration()

// Track which system is being used
const [useV2, setUseV2] = useState(false)

// ===========================================================================
// 3. ADD THIS useEffect TO CHECK FEATURE FLAG (after other useEffect hooks)
// ===========================================================================

// Check feature flag on mount
useEffect(() => {
  const checkFeatureFlag = async () => {
    const supabase = createSupabaseBrowser()
    const { data: { user } } = await supabase.auth.getUser()
    const shouldUse = shouldUseV2Generation(user?.id)

    setUseV2(shouldUse)
    console.log('[Feature Flag] Using V2:', shouldUse, 'User:', user?.id?.substring(0, 8))
  }

  checkFeatureFlag()
}, [])

// ===========================================================================
// 4. REPLACE handleConfirmAndGenerate FUNCTION WITH THIS VERSION
// ===========================================================================

const handleConfirmAndGenerate = async (
  confirmedComponents: string[],
  intentType?: 'create' | 'fix' | 'modify',
  chatHistory?: Array<{ role: string; content: string }>,
  userMessage?: string,
  parsedIntent?: ParsedIntent
) => {
  setShowComponentConfirmation(false)
  setIsGenerating(true)

  try {
    const supabase = createSupabaseBrowser()
    const { data: { user } } = await supabase.auth.getUser()
    const userId = user?.id || '00000000-0000-0000-0000-000000000000'

    // Add AI message
    const aiMessageId = Date.now().toString()
    const defaultIntent = intentType || 'create'

    setMessages(prev => [...prev, {
      id: aiMessageId,
      type: 'ai',
      content: defaultIntent === 'create'
        ? `🏗️ Planning and generating your app...`
        : defaultIntent === 'fix'
          ? `Fixing issues in the app...`
          : `Adding features to the app...`
    }])

    const intentToUse = parsedIntent || parsedIntentData

    console.log(`[Generation] Using ${useV2 ? 'V2' : 'V1'} system`)

    // Clear test results
    setTestErrors([])
    setTestWarnings([])

    // Build request body
    const requestBody: any = {
      parsedIntent: intentToUse,
      intentType: defaultIntent
    }

    // For fix/modify, include existing files
    if (defaultIntent !== 'create') {
      requestBody.existingFiles = generatedFiles
      requestBody.userMessage = userMessage
      requestBody.chatHistory = chatHistory || []
    }

    // ===================================================================
    // V2 SYSTEM: File-by-file generation with SSE
    // ===================================================================
    if (useV2) {
      console.log('🚀 [V2] Starting file-by-file generation')

      // Create build job in database first
      const { data: jobData, error: jobError } = await supabase.functions.invoke('orchestrate-app', {
        body: {
          ...requestBody,
          generation_version: 'v2'  // Mark as v2
        }
      })

      if (jobError || !jobData) {
        throw new Error(`Failed to create build job: ${jobError?.message || 'Unknown error'}`)
      }

      console.log('✅ [V2] Build job created:', jobData.jobId)

      // Start v2 file-by-file generation with SSE
      await v2Generation.startGeneration(jobData.jobId, intentToUse.description || userMessage || '')

      // Note: v2Generation hook handles:
      // - Real-time progress updates
      // - File-by-file progress
      // - Completion/error handling
      // The result will be in v2Generation.result when done

      // Monitor v2Generation.result for completion
      const checkV2Complete = setInterval(() => {
        if (v2Generation.result && !v2Generation.isGenerating) {
          clearInterval(checkV2Complete)

          // Set generated files from v2 result
          setGeneratedFiles(v2Generation.result.files)
          setIsGenerating(false)
          setCurrentProgress('✅ Complete!')

          // Save to database
          projectsApi.saveGeneratedFiles(projectId, v2Generation.result.files)
            .then(() => console.log('✅ [V2] Files saved'))
            .catch(err => console.error('[V2] Save failed:', err))

          success('App generated successfully with V2!')
        } else if (v2Generation.error) {
          clearInterval(checkV2Complete)
          throw new Error(v2Generation.error)
        }
      }, 500)

      return // Exit early, v2Generation hook handles everything
    }

    // ===================================================================
    // V1 SYSTEM: Monolithic generation (existing code)
    // ===================================================================
    console.log('🚀 [V1] Creating background build job...')

    const { data: jobData, error: jobError } = await supabase.functions.invoke('orchestrate-app', {
      body: requestBody
    })

    if (jobError || !jobData) {
      throw new Error(`Failed to create build job: ${jobError?.message || 'Unknown error'}`)
    }

    console.log('✅ [V1] Build job created:', jobData.jobId)

    // Start polling for job completion (V1 existing code)
    await startPolling(jobData.jobId)

    // The polling hook's onComplete callback handles the rest (existing code)

  } catch (err: any) {
    console.error('Generation error:', err)

    // Error handling (existing code remains the same)
    error('Generation failed: ' + err.message)

    setErrorDetails({
      errorMessage: err.message,
      location: 'Generation Error'
    })

    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      type: 'ai',
      content: `❌ Error: ${err.message}`
    }])
  } finally {
    setIsGenerating(false)
    setCurrentProgress('')
  }
}

// ===========================================================================
// 5. ADD THIS COMPONENT IN THE RENDER (in the chat section, after ChatInput)
// ===========================================================================

{/* V2 File-by-File Progress (only shows when using v2) */}
{useV2 && v2Generation.isGenerating && (
  <div className="px-4 pb-4">
    <FileByFileProgress generation={v2Generation} />
  </div>
)}

// ===========================================================================
// SUMMARY OF CHANGES
// ===========================================================================
/*
1. Import v2 components and feature flag checker
2. Add v2Generation hook state
3. Check feature flag on mount
4. Update handleConfirmAndGenerate to:
   - Check useV2 flag
   - Use v2Generation.startGeneration() for v2
   - Use existing polling for v1
5. Add FileByFileProgress component in UI

RESULT:
- If feature flag is OFF (0%): Uses V1 (existing system)
- If feature flag is ON (10%+): Uses V2 (file-by-file system)
- Both systems work independently
- Zero risk to existing functionality
*/
