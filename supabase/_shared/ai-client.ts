/**
 * AI Client - Anthropic (Primary) + OpenAI (Fallback)
 * Minimal AI client setup for Edge Functions
 *
 * NOTE: Using esm.sh instead of npm: to bust Deno module cache
 * The npm:@anthropic-ai/sdk@0.68 was cached and causing issues
 */

import Anthropic from 'https://esm.sh/@anthropic-ai/sdk@0.32.1'
import OpenAI from 'npm:openai@4'

/**
 * Get Anthropic client instance (Primary)
 * Uses ANTHROPIC_API_KEY from environment variables
 */
export function getAnthropicClient(): Anthropic {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')

  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set')
  }

  return new Anthropic({
    apiKey: apiKey,
    timeout: 60 * 60 * 1000  // 60 minutes (required for Claude 3.7 128K output)
  })
}

/**
 * Get OpenAI client instance (Fallback)
 * Uses OPENAI_API_KEY from environment variables
 */
export function getOpenAIClient(): OpenAI {
  const apiKey = Deno.env.get('OPENAI_API_KEY')

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set')
  }

  return new OpenAI({
    apiKey: apiKey,
  })
}

/**
 * Anthropic Models (Primary)
 * - Sonnet 4: 64K max output tokens - Use for simple apps
 * - Sonnet 3.7: 64K default / 128K beta - Use for complex apps (requires beta header for 128K)
 */
export const ANTHROPIC_SONNET_4 = 'claude-sonnet-4-20250514'      // 64K output limit
export const ANTHROPIC_SONNET_37 = 'claude-3-7-sonnet-20250219'   // 64K default, 128K with beta header
export const ANTHROPIC_DEFAULT_MODEL = ANTHROPIC_SONNET_4
export const ANTHROPIC_PARSING_MODEL = ANTHROPIC_SONNET_4

/**
 * OpenAI Models (Fallback)
 */
export const OPENAI_DEFAULT_MODEL = 'gpt-4o'
export const OPENAI_PARSING_MODEL = 'gpt-4o-mini'
