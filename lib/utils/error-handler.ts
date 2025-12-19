/**
 * Error Handler Utility
 * Converts technical errors into user-friendly messages
 */

export interface AppError {
  message: string
  code?: string
  details?: unknown
}

/**
 * Convert any error into a user-friendly message
 */
export function getErrorMessage(error: unknown): string {
  // Handle null/undefined
  if (!error) return 'An unknown error occurred'

  // Handle Error objects
  if (error instanceof Error) {
    return error.message
  }

  // Handle Supabase errors (they have a message property)
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String(error.message)
  }

  // Handle string errors
  if (typeof error === 'string') {
    return error
  }

  // Fallback
  return 'An unexpected error occurred'
}

/**
 * Handle API errors with store integration
 * Sets error state and optionally logs to console
 */
export function handleApiError(
  error: unknown,
  setError: (message: string) => void,
  context?: string
): void {
  const message = getErrorMessage(error)

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error(`[${context || 'API Error'}]:`, error)
  }

  // Set error state
  setError(message)
}

/**
 * Create a wrapped API call with automatic error handling
 */
export async function withErrorHandling<T>(
  apiCall: () => Promise<T>,
  setError: (message: string) => void,
  setLoading?: (loading: boolean) => void,
  context?: string
): Promise<T | null> {
  try {
    if (setLoading) setLoading(true)
    const result = await apiCall()
    return result
  } catch (error) {
    handleApiError(error, setError, context)
    return null
  } finally {
    if (setLoading) setLoading(false)
  }
}
