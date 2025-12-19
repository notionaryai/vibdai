/**
 * Fixing Agent - Iterative Code Validation and Fixing
 * Validates generated code and fixes errors through AI-powered iteration
 *
 * Created: Phase 4, Step 4.1 of React + Vite Migration
 */

import { BaseAgent } from './base-agent.ts'
import type { AgentRequest, AgentResponse } from './agent-protocol.ts'
import type { CodeError } from './types.ts'
import { callAIWithFallback } from './ai-fallback.ts'
import { buildFixingPrompt } from './prompts.ts'

/** Maximum number of fixing iterations before returning best attempt */
const MAX_ITERATIONS = 3

/**
 * Generated files type
 */
export type GeneratedFiles = Record<string, string>

/**
 * Fixing Agent Result
 */
export interface FixingResult {
  files: GeneratedFiles
  iterations: number
  totalErrors: number
  allErrorsFixed: boolean
  iterationDetails: Array<{
    iteration: number
    errorsFound: number
    errorsFixed: boolean
  }>
}

/**
 * Fixing Agent for React + Vite code
 * Iteratively validates and fixes code until error-free (max 3 iterations)
 */
export class FixingAgent extends BaseAgent {
  name = 'fixing-agent'

  async execute(request: AgentRequest): Promise<AgentResponse> {
    const startTime = Date.now()

    try {
      let { files } = request.input as { files: GeneratedFiles }
      const iterationDetails: FixingResult['iterationDetails'] = []
      let totalErrorsFound = 0

      console.log(`[${this.name}] Starting code validation and fixing (max ${MAX_ITERATIONS} iterations)`)

      // Iterate up to MAX_ITERATIONS times
      for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
        console.log(`[${this.name}] Iteration ${iteration}/${MAX_ITERATIONS}: Validating code...`)

        // Step 1: Validate code
        const errors = await this.validateCode(files)

        totalErrorsFound += errors.length

        // Log iteration results
        iterationDetails.push({
          iteration,
          errorsFound: errors.length,
          errorsFixed: false
        })

        // Step 2: If no errors, we're done!
        if (errors.length === 0) {
          console.log(`[${this.name}] ✅ No errors found! Code is clean.`)

          const result: FixingResult = {
            files,
            iterations: iteration,
            totalErrors: totalErrorsFound,
            allErrorsFixed: true,
            iterationDetails
          }

          return this.createResponse(
            request.taskId,
            true,
            result,
            undefined,
            { duration: Date.now() - startTime }
          )
        }

        // Step 3: Log errors found
        console.log(`[${this.name}] ⚠️  Found ${errors.length} errors:`)
        errors.forEach((err, idx) => {
          console.log(`  ${idx + 1}. [${err.type}] ${err.file}: ${err.message}`)
        })

        // Step 4: If this is the last iteration, return with errors
        if (iteration === MAX_ITERATIONS) {
          console.log(`[${this.name}] ⚠️  Max iterations reached. Returning best attempt.`)

          const result: FixingResult = {
            files,
            iterations: iteration,
            totalErrors: totalErrorsFound,
            allErrorsFixed: false,
            iterationDetails
          }

          return this.createResponse(
            request.taskId,
            true,
            result,
            undefined,
            { duration: Date.now() - startTime }
          )
        }

        // Step 5: Fix errors using AI
        console.log(`[${this.name}] 🔧 Fixing errors...`)
        files = await this.fixErrors(files, errors)

        // Mark iteration as fixed
        iterationDetails[iterationDetails.length - 1].errorsFixed = true

        console.log(`[${this.name}] ✅ Iteration ${iteration} complete. Running validation again...`)
      }

      // Should never reach here, but just in case
      const result: FixingResult = {
        files,
        iterations: MAX_ITERATIONS,
        totalErrors: totalErrorsFound,
        allErrorsFixed: false,
        iterationDetails
      }

      return this.createResponse(
        request.taskId,
        true,
        result,
        undefined,
        { duration: Date.now() - startTime }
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
   * Validate generated code files
   * Detects 5 types of errors:
   * 1. Import errors (missing React/Router imports, forbidden Next.js)
   * 2. Vite-specific errors (process.env vs import.meta.env)
   * 3. React errors (missing exports, invalid patterns)
   * 4. Router errors (missing Router.tsx for multi-page)
   * 5. Required files (index.html, main.tsx, App.tsx)
   */
  private async validateCode(files: GeneratedFiles): Promise<CodeError[]> {
    const errors: CodeError[] = []

    // Check 1: Required files
    const requiredFiles = ['index.html', 'src/main.tsx', 'src/App.tsx', 'src/index.css']
    for (const requiredFile of requiredFiles) {
      if (!files[requiredFile]) {
        errors.push({
          file: requiredFile,
          message: `Missing required file: ${requiredFile}`,
          type: 'required'
        })
      }
    }

    // Check each file
    for (const [filePath, content] of Object.entries(files)) {
      // Skip non-TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Check 2: Forbidden Next.js imports
      if (content.includes("from 'next/") || content.includes('from "next/')) {
        errors.push({
          file: filePath,
          message: 'Forbidden Next.js import found. Use React Router instead.',
          type: 'import',
          details: 'Found Next.js import (next/link, next/router, etc.)'
        })
      }

      // Check 3: Vite patterns - process.env
      if (content.includes('process.env')) {
        errors.push({
          file: filePath,
          message: 'Found process.env usage. Use import.meta.env for Vite.',
          type: 'vite',
          details: 'Replace process.env.X with import.meta.env.VITE_X'
        })
      }

      // Check 4: Missing React imports for hooks
      const usesReactHooks = /\b(useState|useEffect|useContext|useReducer|useCallback|useMemo|useRef)\b/.test(content)
      const hasReactImport = content.includes("from 'react'") || content.includes('from "react"')

      if (usesReactHooks && !hasReactImport) {
        errors.push({
          file: filePath,
          message: 'Uses React hooks but missing React import',
          type: 'import',
          details: 'Add: import { useState, useEffect } from \'react\''
        })
      }

      // Check 5: Missing React Router imports
      const usesRouterComponents = /\b(Link|useNavigate|useParams|useLocation|BrowserRouter|Routes|Route)\b/.test(content)
      const hasRouterImport = content.includes('react-router-dom')

      if (usesRouterComponents && !hasRouterImport) {
        errors.push({
          file: filePath,
          message: 'Uses React Router components but missing import',
          type: 'import',
          details: 'Add: import { Link, useNavigate } from \'react-router-dom\''
        })
      }

      // Check 6: Component files should have exports
      if (filePath.includes('/components/') || filePath.includes('/pages/')) {
        const hasExport = /export\s+(default\s+)?(function|const|class)/.test(content)
        if (!hasExport) {
          errors.push({
            file: filePath,
            message: 'Component file missing export statement',
            type: 'react',
            details: 'Add: export default function ComponentName() { ... }'
          })
        }
      }

      // Check 7: All relative imports should resolve to existing files
      const importRegex = /import\s+(?:{[^}]+}|\w+|[*]\s+as\s+\w+)\s+from\s+['"](\.[^'"]+)['"]/g
      let match: RegExpExecArray | null

      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1]

        // Resolve the import path relative to current file
        const currentDir = filePath.substring(0, filePath.lastIndexOf('/'))
        const resolvedPath = this.resolveImportPath(currentDir, importPath)

        // Check if file exists (try common extensions)
        const extensions = ['.tsx', '.ts', '.jsx', '.js', '']
        let fileExists = false

        for (const ext of extensions) {
          const fullPath = resolvedPath + ext
          if (files[fullPath]) {
            fileExists = true
            break
          }
        }

        if (!fileExists) {
          errors.push({
            file: filePath,
            message: `Failed to resolve import "${importPath}"`,
            type: 'import',
            details: `The file imports "${importPath}" but this file does not exist. Expected to find: ${resolvedPath}.tsx`
          })
        }
      }
    }

    // Check 8: Config file syntax - tailwind.config must be .js not .ts
    if (files['tailwind.config.ts']) {
      errors.push({
        file: 'tailwind.config.ts',
        message: 'Tailwind config must be .js file, not .ts',
        type: 'config',
        details: 'Rename to tailwind.config.js and use JavaScript syntax (/** @type */ instead of import type)'
      })
    }

    // Check 9: Unnecessary Supabase client - if exists but not imported anywhere
    if (files['src/lib/supabase.ts']) {
      let supabaseImported = false

      // Check if any file imports the Supabase client
      for (const [path, content] of Object.entries(files)) {
        if (path !== 'src/lib/supabase.ts' &&
            (content.includes("from '../lib/supabase'") ||
             content.includes('from "./lib/supabase"') ||
             content.includes("from '../../lib/supabase'"))) {
          supabaseImported = true
          break
        }
      }

      if (!supabaseImported) {
        errors.push({
          file: 'src/lib/supabase.ts',
          message: 'Supabase client file exists but is not imported anywhere',
          type: 'unnecessary',
          details: 'This file should be removed as the app does not need a database. Delete src/lib/supabase.ts'
        })
      }
    }

    return errors
  }

  /**
   * Resolve relative import path
   * @param currentDir Directory of the current file
   * @param importPath Import path from the file (e.g., './Component' or '../lib/utils')
   * @returns Resolved absolute path
   */
  private resolveImportPath(currentDir: string, importPath: string): string {
    // Split paths into segments
    const dirParts = currentDir.split('/').filter(p => p)
    const importParts = importPath.split('/').filter(p => p)

    // Process each part of the import path
    for (const part of importParts) {
      if (part === '.') {
        // Current directory - do nothing
        continue
      } else if (part === '..') {
        // Parent directory - go up one level
        dirParts.pop()
      } else {
        // Regular path segment - add to directory
        dirParts.push(part)
      }
    }

    return dirParts.join('/')
  }

  /**
   * Fix detected errors using AI
   * Sends current code + errors to AI for fixing
   */
  private async fixErrors(
    files: GeneratedFiles,
    errors: CodeError[]
  ): Promise<GeneratedFiles> {
    // Build fixing prompt
    const prompt = buildFixingPrompt(files, errors)

    // Call AI with automatic fallback
    const aiResponse = await callAIWithFallback(prompt, 8000)
    const responseText = aiResponse.content

    // Parse JSON (remove markdown if present)
    let jsonText = responseText.trim()
    if (jsonText.startsWith('```')) {
      const match = jsonText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/)
      jsonText = match ? match[1] : jsonText.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
    }

    const fixedFiles: GeneratedFiles = JSON.parse(jsonText)

    return fixedFiles
  }
}
