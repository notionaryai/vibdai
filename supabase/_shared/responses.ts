/**
 * Response Formatting Helpers
 * Standard response formats for Edge Functions
 */

/**
 * Standard CORS headers
 */
const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/**
 * Create success response
 */
export function successResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS,
  })
}

/**
 * Create error response
 */
export function errorResponse(message: string, status = 500, code?: string): Response {
  return new Response(
    JSON.stringify({
      error: message,
      code: code,
    }),
    {
      status,
      headers: CORS_HEADERS,
    }
  )
}

/**
 * Handle CORS preflight requests
 */
export function corsPreflightResponse(): Response {
  return new Response('ok', {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    },
  })
}
