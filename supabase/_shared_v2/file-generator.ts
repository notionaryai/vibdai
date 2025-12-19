/**
 * Core File Generator for V2 File-by-File Generation System
 *
 * This is the heart of the new system - generates one file at a time
 * with full context awareness and dependency management.
 *
 * Key Features:
 * - Single file generation (5-10K tokens vs 150K+ monolithic)
 * - Context-aware (sees already generated files)
 * - Dependency resolution
 * - Prompt caching for repeated patterns
 * - Automatic error handling and retries
 *
 * Version: 2.0.0
 * Created: November 4, 2025
 */

import {
  getAnthropicClient,
  getOpenAIClient,
  ANTHROPIC_FILE_GEN_MODEL,
  TOKEN_LIMITS,
  OPENAI_DEFAULT_MODEL
} from './ai-client-v2.ts'
import {
  createFileCacheKey,
  getCachedPrompt,
  setCachedPrompt,
  shouldUseCache,
  formatCacheKey
} from './prompt-cache.ts'
import type {
  FileDefinition,
  FileGenerationRequest,
  FileGenerationResponse,
  ArchitecturePlan,
  ParsedIntent,
  AIResponse
} from './types.ts'

/**
 * Generate a single file with full context awareness
 */
export async function generateFile(
  request: FileGenerationRequest
): Promise<FileGenerationResponse> {
  const { fileDefinition, architecturePlan, parsedIntent, generatedFiles, useCache } = request

  console.log(`[FileGenerator] Generating: ${fileDefinition.path}`, {
    type: fileDefinition.type,
    dependencies: fileDefinition.dependencies.length,
    estimatedTokens: fileDefinition.estimatedTokens
  })

  try {
    // Check cache first
    if (useCache) {
      const cacheKey = await createFileCacheKey(
        fileDefinition.path,
        fileDefinition.type,
        fileDefinition.dependencies,
        fileDefinition.purpose
      )

      const cached = getCachedPrompt(cacheKey)
      if (cached) {
        console.log(`[FileGenerator] Cache hit: ${formatCacheKey(cacheKey)}`)
        // Parse cached content (should be just the code)
        return {
          success: true,
          filePath: fileDefinition.path,
          content: cached.prompt,  // In this case, we store the generated code as prompt
          tokensUsed: 0,
          cached: true
        }
      }
    }

    // Build system prompt
    const systemPrompt = buildSystemPrompt(fileDefinition, architecturePlan, parsedIntent)

    // Build user prompt with context
    const userPrompt = buildUserPrompt(fileDefinition, generatedFiles, parsedIntent)

    // Generate with Anthropic (primary)
    const response = await callAnthropicWithFallback(
      systemPrompt,
      userPrompt,
      TOKEN_LIMITS.FILE_GENERATION
    )

    // Extract code from response
    const code = extractCode(response.content, fileDefinition.path)

    // Cache the result if appropriate
    if (useCache && shouldUseCache(code.length)) {
      const cacheKey = await createFileCacheKey(
        fileDefinition.path,
        fileDefinition.type,
        fileDefinition.dependencies,
        fileDefinition.purpose
      )
      setCachedPrompt(cacheKey, code, systemPrompt)
    }

    console.log(`[FileGenerator] ✅ Generated: ${fileDefinition.path}`, {
      size: code.length,
      tokens: response.tokensUsed,
      cached: response.cached || false
    })

    return {
      success: true,
      filePath: fileDefinition.path,
      content: code,
      tokensUsed: response.tokensUsed,
      cached: response.cached || false
    }

  } catch (error: any) {
    console.error(`[FileGenerator] ❌ Failed: ${fileDefinition.path}`, error.message)

    return {
      success: false,
      filePath: fileDefinition.path,
      content: '',
      tokensUsed: 0,
      cached: false,
      error: error.message
    }
  }
}

/**
 * Build system prompt for file generation
 */
function buildSystemPrompt(
  file: FileDefinition,
  architecture: ArchitecturePlan,
  intent: ParsedIntent
): string {
  const componentTypes = {
    'component': 'React component',
    'page': 'Next.js page component',
    'api': 'API route or Edge Function',
    'utility': 'utility function or helper',
    'config': 'configuration file',
    'style': 'stylesheet or style configuration'
  }

  const typeDescription = componentTypes[file.type] || 'file'

  return `You are an expert full-stack developer generating production-ready code for a ${intent.appType} application called "${intent.appName}".

**Your Task:**
Generate a complete, production-ready ${typeDescription} at path: ${file.path}

**Purpose:**
${file.purpose}

**Tech Stack:**
- Frontend: Next.js 14, React, TypeScript, Tailwind CSS, shadcn/ui
- Backend: Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- State: Zustand for global state
- Forms: React Hook Form + Zod validation

**Architecture Context:**
- Total files in project: ${architecture.totalFiles}
- This file type: ${file.type}
- Dependencies: ${file.dependencies.length > 0 ? file.dependencies.join(', ') : 'none'}

**Code Requirements:**
1. Use TypeScript with strict types
2. Follow Next.js 14 App Router conventions
3. Use Tailwind CSS for styling (no CSS modules)
4. Use shadcn/ui components when appropriate
5. Include proper error handling
6. Add JSDoc comments for functions
7. Follow React best practices (hooks, memo, etc.)
8. Make it responsive and accessible
9. Use Supabase client for backend operations
10. Include loading and error states

**Output Format:**
Return ONLY the complete file code, no explanations. Start with imports, include all necessary code, and end with exports.`
}

/**
 * Build user prompt with context from already generated files
 */
function buildUserPrompt(
  file: FileDefinition,
  generatedFiles: Record<string, string>,
  intent: ParsedIntent
): string {
  let prompt = `Generate the file: ${file.path}\n\n`

  // Add app context
  prompt += `**App Description:**\n${intent.description}\n\n`

  // Add features context
  if (intent.features.length > 0) {
    prompt += `**Required Features:**\n`
    intent.features.forEach(feature => {
      prompt += `- ${feature}\n`
    })
    prompt += '\n'
  }

  // Add dependency context (show code from dependencies)
  if (file.dependencies.length > 0) {
    prompt += `**Dependencies (files this depends on):**\n\n`

    file.dependencies.forEach(depPath => {
      const depCode = generatedFiles[depPath]
      if (depCode) {
        // Include first 50 lines or 2000 chars of dependency code
        const preview = depCode.split('\n').slice(0, 50).join('\n').substring(0, 2000)
        prompt += `File: ${depPath}\n\`\`\`typescript\n${preview}\n${depCode.length > 2000 ? '... (truncated)\n' : ''}\`\`\`\n\n`
      } else {
        prompt += `File: ${depPath} (not yet generated)\n\n`
      }
    })
  }

  // Add specific instructions based on file type
  prompt += getFileTypeInstructions(file)

  return prompt
}

/**
 * Get specific instructions based on file type
 */
function getFileTypeInstructions(file: FileDefinition): string {
  switch (file.type) {
    case 'page':
      return `**Page Requirements:**
- Use Next.js 14 App Router conventions (default export)
- Include metadata export for SEO
- Handle loading and error states
- Make it responsive (mobile-first)
- Use shadcn/ui components for UI elements
- Add proper TypeScript types for params and searchParams`

    case 'component':
      return `**Component Requirements:**
- Export as named export
- Define Props interface with JSDoc
- Use React.memo if expensive
- Include loading and error states
- Make it reusable and configurable
- Use Tailwind CSS for styling
- Support dark mode via CSS variables`

    case 'api':
      return `**API Route Requirements:**
- Use Next.js route handlers or Supabase Edge Functions
- Validate input with Zod schemas
- Return proper HTTP status codes
- Include error handling with try-catch
- Use Supabase service role for database operations
- Add rate limiting if needed
- Return JSON responses`

    case 'utility':
      return `**Utility Requirements:**
- Pure functions when possible
- Strong TypeScript types
- JSDoc documentation
- Unit test friendly
- No side effects
- Handle edge cases
- Export individual functions`

    case 'config':
      return `**Config Requirements:**
- Use TypeScript for type safety
- Export as const when possible
- Use environment variables via process.env
- Include defaults
- Document each option
- Keep it simple and flat`

    default:
      return ''
  }
}

/**
 * Extract code from AI response (remove markdown, explanations, etc.)
 */
function extractCode(response: string, filePath: string): string {
  // Remove markdown code blocks if present
  let code = response.trim()

  // Match code block with language identifier
  const codeBlockRegex = /```(?:typescript|tsx|ts|javascript|jsx|js|css|json)?\n?([\s\S]*?)```/
  const match = code.match(codeBlockRegex)

  if (match) {
    code = match[1].trim()
  }

  // Remove any leading explanations (text before first import/const/function/etc)
  const codeStartRegex = /^(?:import|export|const|let|var|function|class|interface|type|\/\*)/m
  const codeStartMatch = code.match(codeStartRegex)

  if (codeStartMatch && codeStartMatch.index !== undefined && codeStartMatch.index > 0) {
    code = code.substring(codeStartMatch.index)
  }

  return code.trim()
}

/**
 * Call Anthropic with automatic OpenAI fallback
 */
async function callAnthropicWithFallback(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number
): Promise<AIResponse> {
  try {
    const anthropic = getAnthropicClient()

    console.log('[FileGenerator] Calling Anthropic...', {
      model: ANTHROPIC_FILE_GEN_MODEL,
      maxTokens,
      systemPromptLength: systemPrompt.length,
      userPromptLength: userPrompt.length
    })

    const message = await anthropic.messages.create({
      model: ANTHROPIC_FILE_GEN_MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userPrompt }
      ]
    })

    const content = message.content
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('')

    // Check if truncated
    if (message.stop_reason === 'max_tokens') {
      console.error('[FileGenerator] Response truncated - max_tokens exceeded')
      throw new Error('Response exceeded token limit. File too complex. Try simplifying.')
    }

    console.log('[FileGenerator] ✅ Anthropic succeeded', {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens
    })

    return {
      content,
      tokensUsed: message.usage.input_tokens + message.usage.output_tokens,
      model: ANTHROPIC_FILE_GEN_MODEL,
      provider: 'anthropic'
    }

  } catch (anthropicError: any) {
    const errorMessage = anthropicError?.message || 'Unknown error'
    console.error('[FileGenerator] Anthropic failed:', errorMessage.substring(0, 200))

    // Check if retryable
    const isRetryable =
      errorMessage.includes('overloaded') ||
      errorMessage.includes('rate_limit') ||
      errorMessage.includes('500') ||
      anthropicError?.status === 500 ||
      anthropicError?.status === 529

    if (isRetryable) {
      console.log('[FileGenerator] Falling back to OpenAI...')

      try {
        const openai = getOpenAIClient()

        const completion = await openai.chat.completions.create({
          model: OPENAI_DEFAULT_MODEL,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        })

        const content = completion.choices[0]?.message?.content || ''
        const tokensUsed = completion.usage?.total_tokens || 0

        console.log('[FileGenerator] ✅ OpenAI fallback succeeded')

        return {
          content,
          tokensUsed,
          model: OPENAI_DEFAULT_MODEL,
          provider: 'openai'
        }

      } catch (openaiError: any) {
        console.error('[FileGenerator] ❌ OpenAI fallback failed:', openaiError.message)
        throw new Error(`Both AI providers failed. Anthropic: ${errorMessage}. OpenAI: ${openaiError.message}`)
      }
    } else {
      throw anthropicError
    }
  }
}

/**
 * Batch generate multiple files in parallel (with concurrency limit)
 */
export async function generateFilesInBatch(
  files: FileDefinition[],
  architecturePlan: ArchitecturePlan,
  parsedIntent: ParsedIntent,
  generatedFiles: Record<string, string>,
  useCache: boolean = true,
  concurrency: number = 3  // Generate 3 files at a time
): Promise<Record<string, FileGenerationResponse>> {
  const results: Record<string, FileGenerationResponse> = {}

  // Process files in batches
  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency)

    console.log(`[FileGenerator] Processing batch ${Math.floor(i / concurrency) + 1}/${Math.ceil(files.length / concurrency)}`)

    const batchPromises = batch.map(file =>
      generateFile({
        fileDefinition: file,
        architecturePlan,
        parsedIntent,
        generatedFiles,
        useCache
      })
    )

    const batchResults = await Promise.all(batchPromises)

    // Add results and update generatedFiles for next batch
    batchResults.forEach((result, idx) => {
      results[batch[idx].path] = result
      if (result.success) {
        generatedFiles[batch[idx].path] = result.content
      }
    })
  }

  return results
}
