/**
 * AI Client V2 - File-by-File Generation System
 *
 * Key differences from v1:
 * - Uses SDK 0.68 (supports `betas` parameter for 128K output)
 * - Optimized for smaller token usage (5-10K per file vs 150K monolithic)
 * - Supports aggressive prompt caching
 * - Better streaming support with SSE
 *
 * Version: 2.0.0
 * Created: November 4, 2025
 */

import Anthropic from 'npm:@anthropic-ai/sdk@0.68'
import OpenAI from 'npm:openai@4'

/**
 * Get Anthropic client instance with SDK 0.68
 * Supports beta features including 128K output
 */
export function getAnthropicClient(): Anthropic {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')

  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set')
  }

  return new Anthropic({
    apiKey: apiKey,
    timeout: 60 * 60 * 1000  // 60 minutes for long-running operations
  })
}

/**
 * Get OpenAI client instance (Fallback)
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
 * Model Configuration
 *
 * Sonnet 4: Best for single file generation (5-10K tokens)
 * - Fast (14ms/token avg)
 * - High quality code
 * - 64K max output
 * - Cost-effective for small operations
 *
 * Sonnet 3.7: For complex multi-file operations
 * - Extended thinking mode
 * - 128K output with beta header
 * - Better architectural reasoning
 */
export const ANTHROPIC_SONNET_4 = 'claude-sonnet-4-20250514'
export const ANTHROPIC_SONNET_37 = 'claude-3-7-sonnet-20250219'

// Default to Sonnet 4 for file-by-file generation
export const ANTHROPIC_DEFAULT_MODEL = ANTHROPIC_SONNET_4
export const ANTHROPIC_PLANNING_MODEL = ANTHROPIC_SONNET_4  // Use Sonnet 4 for faster architecture planning
export const ANTHROPIC_FILE_GEN_MODEL = ANTHROPIC_SONNET_4   // Use Sonnet 4 for individual files

/**
 * OpenAI Models (Fallback)
 */
export const OPENAI_DEFAULT_MODEL = 'gpt-4o'
export const OPENAI_PARSING_MODEL = 'gpt-4o-mini'

/**
 * Token Limits
 *
 * File-by-file approach means we stay well under limits:
 * - Intent parsing: ~1K tokens
 * - Architecture planning: ~5K tokens
 * - Single file generation: 5-10K tokens (vs 150K+ monolithic)
 * - Review/fix: ~3K tokens
 */
export const TOKEN_LIMITS = {
  INTENT_PARSING: 2000,
  ARCHITECTURE_PLANNING: 8000,
  SCHEMA_GENERATION: 5000,
  FILE_GENERATION: 12000,  // Conservative limit per file
  REVIEW_AND_FIX: 5000
}

/**
 * Prompt Caching Configuration
 *
 * SDK 0.68 supports prompt caching natively:
 * - 5-minute TTL (Anthropic default)
 * - 85% latency reduction
 * - 90% cost savings on repeated prompts
 * - Automatic cache key generation
 */
export const CACHE_CONFIG = {
  ENABLED: true,
  TTL_SECONDS: 300,  // 5 minutes
  MIN_TOKENS_TO_CACHE: 1024  // Only cache prompts >1K tokens
}

/**
 * Beta Features
 *
 * SDK 0.68 properly supports betas parameter:
 * - output-128k-2025-02-19: Extended output for complex operations
 * - Used only for architecture planning (Sonnet 3.7)
 * - Not needed for individual file generation (Sonnet 4, <64K)
 */
export const BETA_FEATURES = {
  EXTENDED_OUTPUT: 'output-128k-2025-02-19'
}
