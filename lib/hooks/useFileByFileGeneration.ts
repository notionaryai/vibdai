/**
 * useFileByFileGeneration Hook - V2 File-by-File Generation System
 *
 * Manages polling for v2 file-by-file generation progress.
 * Replaces SSE with database polling to avoid timeout issues.
 *
 * Version: 2.1.0
 * Updated: November 7, 2025
 */

import { useState, useCallback } from 'react'
import { useBuildJobPolling, type BuildJobStatus } from './useBuildJobPolling'

interface ParsedIntent {
  appName: string
  appType: string
  description: string
  features: string[]
  requiresAuth: boolean
  requiresDatabase: boolean
  requiresPayments: boolean
  complexity: string
  estimatedFiles: number
}

interface ArchitecturePlan {
  files: any[]
  totalFiles: number
  estimatedTokens: number
  generationOrder: string[]
  dependencies: Record<string, string[]>
  supabaseConfig?: any
}

interface GenerationMetadata {
  totalFiles: number
  totalTokens: number
  cacheHits: number
  cacheMisses: number
  totalDurationMs: number
  phaseDurations: Record<string, number>
  model: string
  version: string
}

interface FileGeneratedData {
  filePath: string
  fileType: string
  tokensUsed: number
  cached: boolean
}

interface CompleteData {
  success: boolean
  files: Record<string, string>
  architecturePlan: ArchitecturePlan
  metadata: GenerationMetadata
}

export interface UseFileByFileGenerationReturn {
  // State
  isGenerating: boolean
  progress: number
  currentPhase: string
  currentMessage: string
  currentFile: string | null
  filesCompleted: number
  totalFiles: number
  recentFiles: FileGeneratedData[]
  error: string | null
  result: CompleteData | null

  // Actions
  startGeneration: (jobId: string) => Promise<void>
  cancelGeneration: () => void
  reset: () => void
}

export function useFileByFileGeneration(): UseFileByFileGenerationReturn {
  // State
  const [progress, setProgress] = useState(0)
  const [currentPhase, setCurrentPhase] = useState('idle')
  const [currentMessage, setCurrentMessage] = useState('')
  const [currentFile, setCurrentFile] = useState<string | null>(null)
  const [filesCompleted, setFilesCompleted] = useState(0)
  const [totalFiles, setTotalFiles] = useState(0)
  const [recentFiles, setRecentFiles] = useState<FileGeneratedData[]>([])
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CompleteData | null>(null)

  // Use the existing polling hook with custom callbacks
  const {
    jobStatus,
    isPolling,
    startPolling,
    stopPolling,
    cancelJob
  } = useBuildJobPolling({
    pollInterval: 1500,  // Poll every 1.5 seconds for more responsive updates
    maxPolls: 400,  // 10 minutes max (400 * 1.5s = 600s)

    onProgress: (status: BuildJobStatus) => {
      // Parse intermediate_outputs from job status
      const intermediateOutputs = status.result?.intermediate_outputs || {}

      // Update all state from database
      setProgress(intermediateOutputs.percentage || status.progress || 0)
      setCurrentPhase(intermediateOutputs.currentPhase || status.currentStep || 'processing')
      setCurrentMessage(status.currentStep || '')
      setCurrentFile(intermediateOutputs.currentFile || null)
      setFilesCompleted(intermediateOutputs.filesCompleted || 0)
      setTotalFiles(intermediateOutputs.totalFiles || 0)

      // Update recent files if available
      if (intermediateOutputs.recentFiles && Array.isArray(intermediateOutputs.recentFiles)) {
        setRecentFiles(intermediateOutputs.recentFiles.slice(0, 5))
      }

      console.log('[useFileByFileGeneration] Progress update:', {
        phase: intermediateOutputs.currentPhase,
        progress: intermediateOutputs.percentage,
        filesCompleted: intermediateOutputs.filesCompleted,
        totalFiles: intermediateOutputs.totalFiles
      })
    },

    onComplete: (finalResult: any) => {
      console.log('[useFileByFileGeneration] ✅ Generation complete', {
        totalFiles: finalResult?.metadata?.totalFiles,
        totalTokens: finalResult?.metadata?.totalTokens
      })

      setProgress(100)
      setCurrentPhase('completed')
      setCurrentMessage('Generation complete!')
      setResult(finalResult as CompleteData)
      setError(null)
    },

    onError: (errorMessage: string) => {
      console.error('[useFileByFileGeneration] ❌ Generation failed:', errorMessage)

      setError(errorMessage)
      setCurrentPhase('failed')
      setCurrentMessage('Generation failed')
    }
  })

  const reset = useCallback(() => {
    setProgress(0)
    setCurrentPhase('idle')
    setCurrentMessage('')
    setCurrentFile(null)
    setFilesCompleted(0)
    setTotalFiles(0)
    setRecentFiles([])
    setError(null)
    setResult(null)
  }, [])

  const cancelGeneration = useCallback(async () => {
    console.log('[useFileByFileGeneration] Cancelling generation')

    if (jobStatus?.jobId) {
      await cancelJob(jobStatus.jobId)
    }

    stopPolling()
    reset()
  }, [jobStatus, cancelJob, stopPolling, reset])

  const startGeneration = useCallback(async (jobId: string) => {
    console.log('[useFileByFileGeneration] Starting v2 generation (polling mode)', { jobId })

    // Reset state
    reset()
    setError(null)

    try {
      // Start polling for the job
      await startPolling(jobId)
    } catch (err: any) {
      console.error('[useFileByFileGeneration] Start generation error:', err)
      setError(err.message || 'Failed to start generation')
    }
  }, [reset, startPolling])

  return {
    // State
    isGenerating: isPolling,
    progress,
    currentPhase,
    currentMessage,
    currentFile,
    filesCompleted,
    totalFiles,
    recentFiles,
    error,
    result,

    // Actions
    startGeneration,
    cancelGeneration,
    reset
  }
}
