/**
 * Streaming utilities for Server-Sent Events (SSE)
 */

export interface StreamMessage {
  type: 'progress' | 'complete' | 'error'
  data: any
}

/**
 * Format a message for SSE
 */
export function formatSSE(message: StreamMessage): string {
  return `data: ${JSON.stringify(message)}\n\n`
}

/**
 * Create a readable stream for SSE
 */
export function createSSEStream(
  generator: (send: (message: StreamMessage) => void) => Promise<any>
): ReadableStream {
  return new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()

      const send = (message: StreamMessage) => {
        const formatted = formatSSE(message)
        controller.enqueue(encoder.encode(formatted))
      }

      try {
        const result = await generator(send)

        // Send final complete message
        send({
          type: 'complete',
          data: result
        })

        controller.close()
      } catch (error) {
        // Send error message
        const errorMessage = error instanceof Error ? error.message : String(error)
        send({
          type: 'error',
          data: { message: errorMessage }
        })

        controller.close()
      }
    }
  })
}

/**
 * Create SSE response headers
 */
export function getSSEHeaders(): HeadersInit {
  return {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
  }
}
