import { useState, useEffect, useCallback, useRef } from 'react'

export interface BuildJobStatus {
  jobId: string
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
  progress: number
  currentStep: string
  createdAt: string
  startedAt?: string
  completedAt?: string
  result?: any
  error?: string
}

export interface UseBuildJobPollingOptions {
  /**
   * Polling interval in milliseconds
   * @default 2000 (2 seconds)
   */
  pollInterval?: number
  /**
   * Maximum number of polls before giving up
   * @default 300 (10 minutes at 2s interval)
   */
  maxPolls?: number
  /**
   * Callback when job completes successfully
   */
  onComplete?: (result: any) => void
  /**
   * Callback when job fails
   */
  onError?: (error: string) => void
  /**
   * Callback on each progress update
   */
  onProgress?: (status: BuildJobStatus) => void
}

export function useBuildJobPolling(options: UseBuildJobPollingOptions = {}) {
  const {
    pollInterval = 2000,
    maxPolls = 300,
    onComplete,
    onError,
    onProgress
  } = options

  const [jobStatus, setJobStatus] = useState<BuildJobStatus | null>(null)
  const [isPolling, setIsPolling] = useState(false)
  const [pollCount, setPollCount] = useState(0)

  const pollIntervalRef = useRef<NodeJS.Timeout>()
  const jobIdRef = useRef<string>()

  /**
   * Start polling for a job
   */
  const startPolling = useCallback(async (jobId: string) => {
    console.log(`[POLLING] Starting for job: ${jobId}`)

    jobIdRef.current = jobId
    setIsPolling(true)
    setPollCount(0)
    setJobStatus({
      jobId,
      status: 'queued',
      progress: 0,
      currentStep: 'initializing',
      createdAt: new Date().toISOString()
    })

    // Start polling immediately
    await checkStatus(jobId)

    // Then poll at intervals
    pollIntervalRef.current = setInterval(async () => {
      await checkStatus(jobId)
    }, pollInterval)
  }, [pollInterval])

  /**
   * Check job status
   */
  const checkStatus = useCallback(async (jobId: string) => {
    try {
      const count = pollCount + 1
      setPollCount(count)

      console.log(`[POLLING] Poll #${count} for job: ${jobId}`)

      // Check if we've exceeded max polls
      if (count > maxPolls) {
        console.error(`[POLLING] Max polls exceeded (${maxPolls})`)
        stopPolling()
        if (onError) {
          onError(`Timeout: Job did not complete within ${maxPolls} polls`)
        }
        return
      }

      // Call check-build-status endpoint with GET request
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

      const response = await fetch(`${supabaseUrl}/functions/v1/check-build-status?jobId=${jobId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      const status: BuildJobStatus = {
        jobId: data.jobId,
        status: data.status,
        progress: data.progress || 0,
        currentStep: data.currentStep,
        createdAt: data.createdAt,
        startedAt: data.startedAt,
        completedAt: data.completedAt,
        result: data.result,
        error: data.error
      }

      console.log(`[POLLING] Status: ${status.status}, Progress: ${status.progress}%, Step: ${status.currentStep}`)

      setJobStatus(status)

      // Call progress callback
      if (onProgress) {
        onProgress(status)
      }

      // Check if job is complete, failed, or cancelled
      if (status.status === 'completed') {
        console.log('[POLLING] ✅ Job completed successfully')
        stopPolling()
        if (onComplete && status.result) {
          onComplete(status.result)
        }
      } else if (status.status === 'failed') {
        console.error('[POLLING] ❌ Job failed:', status.error)
        stopPolling()
        if (onError) {
          onError(status.error || 'Job failed')
        }
      } else if (status.status === 'cancelled') {
        console.log('[POLLING] 🚫 Job cancelled by user')
        stopPolling()
        if (onError) {
          onError('Job cancelled by user')
        }
      }
    } catch (error) {
      console.error('[POLLING] Error checking status:', error)
      stopPolling()
      if (onError) {
        onError(error instanceof Error ? error.message : 'Unknown error')
      }
    }
  }, [pollCount, maxPolls, onComplete, onError, onProgress])

  /**
   * Stop polling
   */
  const stopPolling = useCallback(() => {
    console.log('[POLLING] Stopping')
    setIsPolling(false)
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
    }
  }, [])

  /**
   * Cancel the current job
   */
  const cancelJob = useCallback(async (jobId: string) => {
    console.log(`[POLLING] Cancelling job: ${jobId}`)

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

      const response = await fetch(`${supabaseUrl}/functions/v1/cancel-job`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseAnonKey}`
        },
        body: JSON.stringify({ jobId })
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to cancel job')
      }

      console.log('[POLLING] ✅ Job cancelled successfully')
      stopPolling()

      return { success: true }
    } catch (error) {
      console.error('[POLLING] ❌ Failed to cancel job:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }, [stopPolling])

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
      }
    }
  }, [])

  return {
    jobStatus,
    isPolling,
    pollCount,
    startPolling,
    stopPolling,
    cancelJob
  }
}
