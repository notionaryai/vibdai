/**
 * Frontend Agent - React + Vite Code Generation
 * Generates complete React + Vite code for all components and pages
 */

import { BaseAgent } from './base-agent.ts'
import type { AgentRequest, AgentResponse } from './agent-protocol.ts'
import type { ParsedIntent } from './types.ts'
import { callAIWithFallback } from './ai-fallback.ts'
import { buildFrontendPrompt } from './prompts.ts'
import { ANTHROPIC_SONNET_4, ANTHROPIC_SONNET_37 } from './ai-client.ts'

/**
 * Architecture interface (from architecture-agent.ts)
 */
export interface Architecture {
  projectName: string
  framework: 'react-vite'
  pages: Array<{
    path: string
    name: string
    component: string
    file: string
    requiresAuth?: boolean
  }>
  router: {
    file: string
    type: 'react-router-dom'
  }
  components: string[]
  stateManagement: string
  styling: 'tailwindcss'
  dataFlow: string
}

/**
 * Generated files output type
 */
export type GeneratedFiles = Record<string, string>

/**
 * Frontend Agent for React + Vite
 * Takes Architecture plan and generates complete code
 */
export class FrontendAgent extends BaseAgent {
  name = 'frontend-agent'

  async execute(request: AgentRequest): Promise<AgentResponse> {
    const startTime = Date.now()

    try {
      const { parsedIntent, architecture } = request.input as {
        parsedIntent: ParsedIntent
        architecture: Architecture
      }

      console.log(`[${this.name}] Generating React + Vite code for: ${architecture.projectName}`)

      // Calculate complexity to determine which model to use
      const pageCount = architecture.pages.length
      const componentCount = architecture.components.length
      const estimatedComplexity = (pageCount * 2) + componentCount

      // Choose model based on complexity:
      // - Simple apps (complexity < 15): Claude Sonnet 4 (64K output, faster, better quality)
      // - Complex apps (complexity >= 15): Claude 3.7 Sonnet (128K output with beta, handles more)
      const isComplex = estimatedComplexity >= 15
      const model = isComplex ? ANTHROPIC_SONNET_37 : ANTHROPIC_SONNET_4
      const maxTokens = isComplex ? 100000 : 64000  // 100K for complex (leaves buffer under 128K limit)

      console.log(`[${this.name}] Complexity: ${estimatedComplexity} (${pageCount} pages, ${componentCount} components)`)
      console.log(`[${this.name}] Using ${isComplex ? 'Claude 3.7 Sonnet (128K)' : 'Claude Sonnet 4 (64K)'} for generation`)

      // Build prompt using shared function
      const prompt = buildFrontendPrompt(parsedIntent, architecture)

      // Call AI with automatic fallback
      const aiResponse = await callAIWithFallback(prompt, maxTokens, undefined, model)
      const responseText = aiResponse.content

      // Parse JSON (remove markdown if present)
      let jsonText = responseText.trim()
      if (jsonText.startsWith('```')) {
        const match = jsonText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/)
        jsonText = match ? match[1] : jsonText.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
      }

      let files: GeneratedFiles = JSON.parse(jsonText)

      // SAFETY FALLBACK: Remap any src/pages/ to src/views/
      files = this.remapPathsIfNeeded(files)

      // Validate required files
      this.validateFiles(files, architecture, parsedIntent)

      console.log(`[${this.name}] ✅ Generated ${Object.keys(files).length} files`)

      return this.createResponse(
        request.taskId,
        true,
        files,
        undefined,
        {
          tokensUsed: aiResponse.tokensUsed,
          duration: Date.now() - startTime,
          model: aiResponse.model,
          provider: aiResponse.provider
        }
      )

    } catch (error) {
      console.error(`[${this.name}] Error:`, error instanceof Error ? error.message : 'Unknown error')
      return this.createResponse(
        request.taskId,
        false,
        undefined,
        error instanceof Error ? error.message : 'Unknown error',
        { duration: Date.now() - startTime }
      )
    }
  }

  /**
   * Remap paths from src/pages/ to src/views/ if needed
   * This is a safety fallback for when the AI uses Next.js patterns
   */
  private remapPathsIfNeeded(files: GeneratedFiles): GeneratedFiles {
    const remapped: GeneratedFiles = {}
    let remapCount = 0

    for (const [path, content] of Object.entries(files)) {
      // Check if path contains src/pages/ and remap to src/views/
      if (path.includes('src/pages/')) {
        const newPath = path.replace('src/pages/', 'src/views/')
        remapped[newPath] = content
        remapCount++
        console.log(`[${this.name}] ⚠️  Remapping incorrect path: ${path} → ${newPath}`)
      } else {
        remapped[path] = content
      }
    }

    if (remapCount > 0) {
      console.log(`[${this.name}] ✅ Remapped ${remapCount} incorrect paths from src/pages/ to src/views/`)
    }

    return remapped
  }

  /**
   * Validate that all required files are present
   */
  private validateFiles(
    files: GeneratedFiles,
    architecture: Architecture,
    parsedIntent: ParsedIntent
  ): void {
    const requiredFiles = [
      'index.html',
      'src/main.tsx',
      'src/App.tsx',
      'src/index.css'
    ]

    // Multi-page apps need Router.tsx
    if (architecture.pages.length > 1) {
      requiredFiles.push('src/Router.tsx')
    }

    // Database apps need Supabase client
    if (parsedIntent.needsDatabase) {
      requiredFiles.push('src/lib/supabase.ts')
    }

    // Check all required files exist
    const missingFiles = requiredFiles.filter(file => !files[file])
    if (missingFiles.length > 0) {
      throw new Error(`Missing required files: ${missingFiles.join(', ')}`)
    }

    // Validate all components from architecture were generated
    console.log(`[${this.name}] 🔍 Validating architecture components...`)
    const missingComponents: string[] = []
    for (const componentName of architecture.components) {
      const componentFile = `src/components/${componentName}.tsx`
      if (!files[componentFile]) {
        missingComponents.push(componentFile)
      }
    }

    if (missingComponents.length > 0) {
      console.error(`[${this.name}] ❌ Missing components from architecture plan:`, missingComponents)
      throw new Error(`Missing components from architecture plan: ${missingComponents.join(', ')}. These components were planned but not generated.`)
    }
    console.log(`[${this.name}] ✅ All ${architecture.components.length} architecture components present`)

    // Validate no Next.js patterns

    // STEP 1: Validate file paths - reject Next.js directory structures
    console.log(`[${this.name}] 🔍 Validating file paths for ${Object.keys(files).length} files...`)
    const forbiddenPaths = [
      { pattern: 'app/', message: 'Next.js app/ directory detected. Use src/ for Vite' },
      { pattern: 'pages/', message: 'Next.js pages/ directory detected. Use src/ for Vite' },
      { pattern: 'next.config', message: 'Next.js config file detected. Use vite.config.ts' },
      { pattern: '.next/', message: 'Next.js build directory detected' },
      { pattern: '_app.tsx', message: 'Next.js _app.tsx detected. Use src/main.tsx for Vite' },
      { pattern: '_document.tsx', message: 'Next.js _document.tsx detected. Use index.html for Vite' }
    ]

    for (const filepath of Object.keys(files)) {
      for (const { pattern, message } of forbiddenPaths) {
        if (filepath.includes(pattern)) {
          console.error(`[${this.name}] ❌ Forbidden path detected: ${filepath}`)
          throw new Error(`${message}: ${filepath}`)
        }
      }
    }
    console.log(`[${this.name}] ✅ All file paths valid - no Next.js structures`)

    // STEP 2: Validate file content - reject Next.js code patterns
    for (const [filepath, content] of Object.entries(files)) {
      // Check for Next.js imports
      if (content.includes("from 'next/") || content.includes('from "next/')) {
        throw new Error(`Forbidden Next.js import found in ${filepath}`)
      }

      // Check for 'use client' directive
      if (content.includes("'use client'") || content.includes('"use client"')) {
        throw new Error(`Forbidden 'use client' directive found in ${filepath}`)
      }

      // Check for process.env usage
      if (content.includes('process.env')) {
        throw new Error(`Forbidden process.env usage in ${filepath}. Use import.meta.env instead`)
      }

      // Check for Server Components patterns
      if (content.includes('export default async function') && filepath.endsWith('.tsx')) {
        throw new Error(`Async Server Component pattern found in ${filepath}. React + Vite uses client-side only`)
      }
    }

    console.log(`[${this.name}] ✅ Validated ${Object.keys(files).length} files - no forbidden patterns`)
  }
}
