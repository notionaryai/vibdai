/**
 * Error Handling Utilities
 * Standard error types and handlers for Edge Functions
 */

/**
 * Standard error response format
 */
export interface ErrorResponse {
  error: string
  code?: string
  details?: unknown
}

/**
 * Common error types
 */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthenticationError'
  }
}

export class AIProviderError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AIProviderError'
  }
}

/**
 * Get HTTP status code for error type
 */
export function getErrorStatusCode(error: Error): number {
  if (error instanceof ValidationError) return 400
  if (error instanceof AuthenticationError) return 401
  if (error instanceof AIProviderError) return 503
  return 500
}

/**
 * Format error as JSON response
 */
export function formatErrorResponse(error: Error): ErrorResponse {
  return {
    error: error.message || 'Unknown error',
    code: error.name,
  }
}
