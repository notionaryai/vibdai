/**
 * Orchestrate V3 - Single-Stream Bolt.new Style Generation
 *
 * This is the main entry point for V3 generation.
 * Streams a complete application from Claude in ONE response with real-time updates.
 *
 * Flow:
 * 1. Receive conversation messages (or single prompt for backward compatibility)
 * 2. Call Claude with V3 system prompt + full conversation history
 * 3. Stream response with <vibdArtifact> tags
 * 4. Client parses artifacts in real-time
 * 5. Return complete application
 *
 * MODEL: Claude 3.7 Sonnet (128k output tokens)
 * - Uses extended 128k token output limit to handle complex full-stack apps
 * - Eliminates import errors from incomplete generation
 * - Beta header 'output-128k-2025-02-19' set via defaultHeaders
 *
 * Version: 3.6.1
 * Updated: November 16, 2025 - Fixed beta header format for SDK v0.68
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import Anthropic from 'npm:@anthropic-ai/sdk@0.68'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { VIBD_V3_SYSTEM_PROMPT, buildV3UserPrompt } from '../_shared_v3/system-prompt.ts'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface RequestBody {
  // NEW: Support for conversation history (Bolt.new style)
  messages?: Message[]

  // DEPRECATED: Single prompt for backward compatibility
  prompt?: string

  // NEW: Existing files for context-aware updates
  existingFiles?: string[]

  // NEW: Key file contents (package.json, App.tsx, etc.) for accurate updates
  keyFileContents?: Record<string, string>

  userId?: string
  projectId?: string
}

serve(async (req) => {
  const requestId = crypto.randomUUID()
  const startTime = Date.now()

  console.log(`[${requestId}] [ORCHESTRATE-V3] Request received`)

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    })
  }

  try {
    // Parse request
    const body: RequestBody = await req.json()
    const { messages, prompt, existingFiles, keyFileContents, userId, projectId } = body

    // Support both new (messages array) and old (single prompt) formats
    let conversationMessages: Message[]
    let firstUserMessage: string

    if (messages && messages.length > 0) {
      // NEW FORMAT: Full conversation history with context-aware prompting
      // Detect if this is an update (has previous assistant messages = already generated files)
      const hasAssistantMessages = messages.some(m => m.role === 'assistant')
      const isUpdate = hasAssistantMessages && existingFiles && existingFiles.length > 0

      // Get the latest user message
      const lastUserMsg = messages[messages.length - 1]
      const userInput = lastUserMsg.role === 'user' ? lastUserMsg.content : ''

      // Build context-aware prompt for the last user message
      // Include key file contents so Claude can see actual code (package.json, App.tsx, etc.)
      const contextAwarePrompt = buildV3UserPrompt(userInput, {
        isUpdate,
        existingFiles: existingFiles || [],
        keyFileContents: keyFileContents || {}
      })

      console.log(`[${requestId}] Key files provided: ${Object.keys(keyFileContents || {}).length} - ${Object.keys(keyFileContents || {}).join(', ')}`)

      // Replace the last user message with context-aware version
      conversationMessages = [
        ...messages.slice(0, -1),  // All previous messages
        { role: 'user', content: contextAwarePrompt }  // Enhanced last message
      ]

      firstUserMessage = userInput
      console.log(`[${requestId}] Conversation mode: ${messages.length} messages, isUpdate: ${isUpdate}, existingFiles: ${existingFiles?.length || 0}`)
    } else if (prompt) {
      // OLD FORMAT: Single prompt (backward compatibility)
      const userPrompt = buildV3UserPrompt(prompt)
      conversationMessages = [{ role: 'user', content: userPrompt }]
      firstUserMessage = prompt
      console.log(`[${requestId}] Single prompt mode (legacy)`)
    } else {
      return new Response(
        JSON.stringify({ success: false, error: 'Either messages array or prompt is required' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        }
      )
    }

    console.log(`[${requestId}] Generating app for: "${firstUserMessage.substring(0, 100)}..."`)

    // Create Supabase client for storing generation
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get Anthropic client
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY')

    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set')
    }

    const anthropic = new Anthropic({
      apiKey: apiKey,
      timeout: 300 * 1000,  // 5 minutes (plenty of time for 150s Supabase limit)
      defaultHeaders: {
        'anthropic-beta': 'output-128k-2025-02-19'  // Enable 128k output tokens
      }
    })

    console.log(`[${requestId}] System prompt length: ${VIBD_V3_SYSTEM_PROMPT.length} chars`)
    console.log(`[${requestId}] Conversation length: ${conversationMessages.length} messages`)
    console.log(`[${requestId}] Streaming from Claude 3.7 Sonnet (128k tokens)...`)

    // Stream from Claude with full conversation history
    let stream
    try {
      stream = await anthropic.messages.stream({
        model: 'claude-3-7-sonnet-20250219',
        max_tokens: 128000,  // 3.7 Sonnet max output tokens (2x Sonnet 4)
        system: VIBD_V3_SYSTEM_PROMPT,
        messages: conversationMessages  // ✅ Send full conversation!
        // Beta header set in defaultHeaders above
      })
      console.log(`[${requestId}] ✅ Claude 3.7 stream created successfully`)
    } catch (streamError: any) {
      console.error(`[${requestId}] ❌ Failed to create Claude stream:`, streamError)
      throw new Error(`Failed to create stream: ${streamError.message}`)
    }

    // Create SSE stream for client
    const encoder = new TextEncoder()
    let fullResponse = ''
    let tokenCount = 0

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          // Send initial connection event
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`)
          )

          // Stream chunks from Claude
          let chunkCount = 0
          for await (const chunk of stream) {
            chunkCount++

            // Handle text delta
            if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
              const text = chunk.delta.text
              fullResponse += text
              tokenCount++

              // Send text chunk to client
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'text', data: text })}\n\n`)
              )

              // Log every 100 chunks
              if (tokenCount % 100 === 0) {
                console.log(`[${requestId}] Streamed ${tokenCount} tokens...`)
              }
            }

            // Handle message start (includes model info)
            if (chunk.type === 'message_start') {
              console.log(`[${requestId}] 🚀 Stream started with model: ${chunk.message.model}`)
            }

            // Handle message completion
            if (chunk.type === 'message_delta') {
              if (chunk.usage) {
                tokenCount = chunk.usage.output_tokens || 0
              }
            }
          }

          console.log(`[${requestId}] Received ${chunkCount} chunks total from Claude`)

          // Get final message stats
          let finalMessage = await stream.finalMessage()
          let totalTokens = finalMessage.usage.input_tokens + finalMessage.usage.output_tokens
          let continuationCount = 0

          const durationMs = Date.now() - startTime
          const durationSeconds = durationMs / 1000

          console.log(`[${requestId}] ✅ Initial stream complete`, {
            inputTokens: finalMessage.usage.input_tokens,
            outputTokens: finalMessage.usage.output_tokens,
            totalTokens,
            stopReason: finalMessage.stop_reason,
            durationMs,
            durationSeconds: durationSeconds.toFixed(1),
            nearTimeout: durationMs > 140000,  // Flag if within 10s of 150s limit
            responseLength: fullResponse.length
          })

          // DIAGNOSTIC: Check if we're approaching Supabase's 150s limit
          if (durationMs > 140000) {
            console.warn(`[${requestId}] ⚠️ TIMEOUT WARNING: Generation took ${durationSeconds.toFixed(1)}s - VERY CLOSE TO 150s LIMIT!`)
            console.warn(`[${requestId}] Complex prompts may need continuation strategy`)
          } else if (durationMs > 120000) {
            console.warn(`[${requestId}] ⚠️ Generation took ${durationSeconds.toFixed(1)}s - getting close to 150s limit`)
          }

          // Check if we hit token limit (should be rare with 128k limit)
          if (finalMessage.stop_reason === 'max_tokens') {
            console.warn(`[${requestId}] ⚠️ Hit 128k token limit - app is extremely large`)
            console.warn(`[${requestId}] Output tokens: ${finalMessage.usage.output_tokens}`)
            console.warn(`[${requestId}] Consider breaking into smaller components or using iterative approach`)
          }

          // DIAGNOSTIC: Log the last 200 chars of response to see if it ended cleanly
          const last200Chars = fullResponse.slice(-200)
          const hasClosingTag = fullResponse.includes('</vibdArtifact>')
          console.log(`[${requestId}] 📊 Response diagnostics:`, {
            hasClosingTag,
            endsWithClosingTag: fullResponse.trim().endsWith('</vibdArtifact>'),
            last50Chars: fullResponse.slice(-50).replace(/\n/g, '\\n')
          })

          // Send completion event with metadata
          console.log(`[${requestId}] ✅ Generation complete`)

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({
              type: 'complete',
              data: {
                success: true,
                tokensUsed: totalTokens,
                duration: durationMs,
                durationSeconds: durationSeconds.toFixed(1),
                continuationCount,  // Track how many continuations were needed
                stopReason: finalMessage.stop_reason,
                hasClosingTag,
                nearTimeout: durationMs > 140000,
                timestamp: new Date().toISOString()
              }
            })}\n\n`)
          )

          // Store generation in database (for analytics)
          if (projectId) {
            await supabase.from('generations').insert({
              project_id: projectId,
              prompt: firstUserMessage,  // Store first user message for context
              response_code: { fullResponse },  // Store complete response
              tokens_used: totalTokens,
              model_used: 'claude-3-7-sonnet-20250219',
              duration_ms: Date.now() - startTime
            }).then(() => {
              console.log(`[${requestId}] Generation stored in database`)
            }).catch((err: any) => {
              console.error(`[${requestId}] Failed to store generation:`, err)
            })
          }

          controller.close()

        } catch (error: any) {
          console.error(`[${requestId}] ❌ Stream error:`, error.message)

          // Send error event
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({
              type: 'error',
              data: {
                error: error.message,
                timestamp: new Date().toISOString()
              }
            })}\n\n`)
          )

          controller.close()
        }
      }
    })

    // Return SSE stream
    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'X-Accel-Buffering': 'no'  // Disable nginx buffering
      }
    })

  } catch (error: any) {
    console.error(`[${requestId}] ❌ Error:`, error.message)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Unknown error occurred'
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      }
    )
  }
})
