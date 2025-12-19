/**
 * AI Fallback Utility
 * Automatically falls back to OpenAI when Anthropic is overloaded or fails
 */

import {
  getAnthropicClient,
  getOpenAIClient,
  ANTHROPIC_DEFAULT_MODEL,
  ANTHROPIC_SONNET_4,
  ANTHROPIC_SONNET_37,
  OPENAI_DEFAULT_MODEL
} from './ai-client.ts'

export interface AIResponse {
  content: string
  tokensUsed: number
  model: string
  provider: 'anthropic' | 'openai'
}

/**
 * Call AI with automatic fallback from Anthropic to OpenAI
 * @param prompt - User prompt
 * @param maxTokens - Maximum output tokens (default: 8000)
 * @param systemPrompt - System prompt (optional)
 * @param preferredModel - Preferred Anthropic model (optional, defaults to Sonnet 4)
 */
export async function callAIWithFallback(
  prompt: string,
  maxTokens: number = 8000,
  systemPrompt?: string,
  preferredModel?: string
): Promise<AIResponse> {

  // Try Anthropic first
  try {
    const modelToUse = preferredModel || ANTHROPIC_DEFAULT_MODEL
    console.log(`[AI Fallback] Attempting Anthropic (${modelToUse})...`)

    const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
      { role: 'user', content: prompt }
    ]

    // For Claude 3.7 with >64K tokens, MUST use beta API with thinking mode
    const needsBetaAPI = modelToUse === ANTHROPIC_SONNET_37 && maxTokens > 64000
    const anthropic = getAnthropicClient()

    if (needsBetaAPI) {
      const estimatedMinutes = Math.round(maxTokens * 0.014 / 60)
      console.log(`[AI Fallback] Using beta API with 128K output (requested: ${maxTokens} tokens)`)
      console.log(`[AI Fallback] Expected generation time: ~${estimatedMinutes} minutes`)

      // CRITICAL: Use messages.stream() with beta header and thinking mode for 128K output
      const stream = anthropic.messages.stream({
        model: modelToUse,
        max_tokens: maxTokens,
        thinking: {
          type: 'enabled',
          budget_tokens: 28000  // Leave ~100K for actual output
        },
        system: systemPrompt,
        messages,
        betas: ['output-128k-2025-02-19']
      })

      // Handle streaming with progress updates
      let fullText = ''
      let lastUpdate = Date.now()

      stream.on('text', (text: string) => {
        fullText += text

        // Update progress every 10 seconds to prevent timeout detection
        if (Date.now() - lastUpdate > 10000) {
          console.log(`[AI Fallback] Progress: ${fullText.length} characters generated...`)
          lastUpdate = Date.now()
        }
      })

      stream.on('content_block_start', (block: any) => {
        if (block.content_block?.type === 'thinking') {
          console.log('[AI Fallback] Claude is thinking...')
        }
      })

      const finalMessage = await stream.finalMessage()
      console.log(`[AI Fallback] ✅ Complete. Output tokens: ${finalMessage.usage.output_tokens}`)

      const responseText = finalMessage.content
        .filter((block: any) => block.type === 'text')
        .map((block: any) => block.text)
        .join('')

      // Check if response was truncated
      if (finalMessage.stop_reason === 'max_tokens') {
        console.error('[AI Fallback] ❌ Response truncated - max_tokens exceeded')
        throw new Error(
          'Response exceeded token limit. The generated code was too large. ' +
          'Please simplify your request or contact support.'
        )
      }

      return {
        content: responseText,
        tokensUsed: finalMessage.usage.input_tokens + finalMessage.usage.output_tokens,
        model: modelToUse,
        provider: 'anthropic'
      }
    }

    // Standard API for simple apps (Sonnet 4 or <64K)
    const message = await anthropic.messages.create({
      model: modelToUse,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages
    })

    const responseText = message.content
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('')

    // Check if response was truncated due to max_tokens limit
    if (message.stop_reason === 'max_tokens') {
      console.error('[AI Fallback] ❌ Response truncated - max_tokens exceeded')
      throw new Error(
        'Response exceeded token limit. The generated code was too large. ' +
        'Please simplify your request or contact support.'
      )
    }

    console.log('[AI Fallback] ✅ Anthropic succeeded')

    return {
      content: responseText,
      tokensUsed: message.usage.input_tokens + message.usage.output_tokens,
      model: modelToUse,
      provider: 'anthropic'
    }

  } catch (anthropicError: any) {
    const errorMessage = anthropicError?.message || anthropicError?.toString() || 'Unknown error'
    const errorType = anthropicError?.error?.type || anthropicError?.type || ''

    console.error('[AI Fallback] Anthropic error details:', {
      message: errorMessage.substring(0, 200),
      type: errorType,
      status: anthropicError?.status
    })

    // Check if error is retryable (overloaded, rate limit, server errors, etc.)
    const isRetryable =
      errorMessage.includes('overloaded') ||
      errorMessage.includes('Overloaded') ||
      errorMessage.includes('rate_limit') ||
      errorMessage.includes('api_error') ||
      errorMessage.includes('Internal server error') ||
      errorMessage.includes('500') ||
      errorMessage.includes('529') ||
      errorMessage.includes('503') ||
      errorMessage.includes('502') ||
      errorType === 'api_error' ||
      anthropicError?.status === 500 ||
      anthropicError?.status === 502 ||
      anthropicError?.status === 503 ||
      anthropicError?.status === 529

    if (isRetryable) {
      console.log(`[AI Fallback] ⚠️  Anthropic failed (${errorMessage.substring(0, 100)}), falling back to OpenAI...`)

      // Fall back to OpenAI
      try {
        const openai = getOpenAIClient()

        const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = []

        if (systemPrompt) {
          messages.push({ role: 'system', content: systemPrompt })
        }
        messages.push({ role: 'user', content: prompt })

        const completion = await openai.chat.completions.create({
          model: OPENAI_DEFAULT_MODEL,
          max_tokens: maxTokens,
          messages: messages as any
        })

        const responseText = completion.choices[0]?.message?.content || ''
        const tokensUsed = completion.usage?.total_tokens || 0

        console.log('[AI Fallback] ✅ OpenAI fallback succeeded')

        return {
          content: responseText,
          tokensUsed,
          model: OPENAI_DEFAULT_MODEL,
          provider: 'openai'
        }

      } catch (openaiError: any) {
        console.error('[AI Fallback] ❌ OpenAI fallback also failed:', openaiError.message)
        throw new Error(`Both AI providers failed. Anthropic: ${errorMessage}. OpenAI: ${openaiError.message}`)
      }

    } else {
      // Non-retryable error, throw immediately
      console.error('[AI Fallback] ❌ Anthropic failed with non-retryable error:', errorMessage)
      throw anthropicError
    }
  }
}
