/**
 * Testing Agent - Non-Blocking Final Validation
 * Validates code quality and reports warnings
 * ALWAYS returns success (non-blocking)
 *
 * Created: Phase 5, Step 5.1 of React + Vite Migration
 */

import { BaseAgent } from './base-agent.ts'
import type { AgentRequest, AgentResponse } from './agent-protocol.ts'
import type { ValidationCheck, TestingResults } from './types.ts'

/**
 * Generated files type
 */
export type GeneratedFiles = Record<string, string>

/**
 * Testing Agent for React + Vite code
 * Performs final validation and returns warnings (never fails)
 */
export class TestingAgent extends BaseAgent {
  name = 'testing-agent'

  async execute(request: AgentRequest): Promise<AgentResponse> {
    const startTime = Date.now()

    try {
      const { files } = request.input as { files: GeneratedFiles }

      console.log(`[${this.name}] Starting final validation...`)

      // Run all validation checks
      const checks = this.runAllChecks(files)

      // Extract warnings from failed checks
      const warnings = checks
        .filter(c => !c.passed)
        .map(c => c.message || c.name)

      const result: TestingResults = {
        allPassed: checks.every(c => c.passed),
        checks,
        warnings,
        fileCount: Object.keys(files).length
      }

      console.log(`[${this.name}] Validation complete: ${result.allPassed ? '✅ All checks passed' : `⚠️  ${warnings.length} warnings`}`)

      // ALWAYS return success (non-blocking)
      return this.createResponse(
        request.taskId,
        true,  // Always true!
        result,
        undefined,
        { duration: Date.now() - startTime }
      )
    } catch (error) {
      console.error(`[${this.name}] Error during validation:`, error)

      // Even on error, return success with warnings
      return this.createResponse(
        request.taskId,
        true,  // Still true!
        {
          allPassed: false,
          checks: [],
          warnings: [error instanceof Error ? error.message : 'Unknown validation error'],
          fileCount: 0
        },
        undefined,
        { duration: Date.now() - startTime }
      )
    }
  }

  /**
   * Run all validation checks
   */
  private runAllChecks(files: GeneratedFiles): ValidationCheck[] {
    return [
      this.checkRequiredFiles(files),
      this.checkReactImports(files),
      this.checkReactRouter(files),
      this.checkNoNextJsImports(files),
      this.checkVitePatterns(files),
      this.checkNoUseClient(files),
      this.checkTailwindSetup(files),
      this.checkComponentExports(files),
      this.checkCircularDependencies(files)  // NEW: Check #9
    ]
  }

  /**
   * Check 1: Required files exist
   */
  private checkRequiredFiles(files: GeneratedFiles): ValidationCheck {
    const required = ['index.html', 'src/main.tsx', 'src/App.tsx', 'src/index.css']
    const missing = required.filter(f => !files[f])

    return {
      name: 'Required Files',
      passed: missing.length === 0,
      message: missing.length > 0 ? `Missing required files: ${missing.join(', ')}` : undefined
    }
  }

  /**
   * Check 2: React hooks have proper imports
   */
  private checkReactImports(files: GeneratedFiles): ValidationCheck {
    const issues: string[] = []

    for (const [filePath, content] of Object.entries(files)) {
      // Skip non-TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Check if file uses React hooks
      const usesReactHooks = /\b(useState|useEffect|useContext|useReducer|useCallback|useMemo|useRef|useLayoutEffect|useImperativeHandle)\b/.test(content)

      if (usesReactHooks) {
        // Check if React is imported
        const hasReactImport = content.includes("from 'react'") || content.includes('from "react"')

        if (!hasReactImport) {
          issues.push(filePath)
        }
      }
    }

    return {
      name: 'React Imports',
      passed: issues.length === 0,
      message: issues.length > 0 ? `Files using React hooks without imports: ${issues.join(', ')}` : undefined
    }
  }

  /**
   * Check 3: Multi-page apps have Router.tsx
   */
  private checkReactRouter(files: GeneratedFiles): ValidationCheck {
    // Check if this is a multi-page app (has multiple page components)
    const pageFiles = Object.keys(files).filter(f => f.startsWith('src/views/') && f.endsWith('.tsx'))

    // Only check if multi-page app (2+ pages)
    if (pageFiles.length < 2) {
      return {
        name: 'React Router',
        passed: true
      }
    }

    // Check if Router.tsx exists
    const hasRouter = !!files['src/Router.tsx'] || !!files['src/router.tsx']

    return {
      name: 'React Router',
      passed: hasRouter,
      message: hasRouter ? undefined : `Multi-page app (${pageFiles.length} pages) missing Router.tsx`
    }
  }

  /**
   * Check 4: No Next.js imports
   */
  private checkNoNextJsImports(files: GeneratedFiles): ValidationCheck {
    const issues: string[] = []

    for (const [filePath, content] of Object.entries(files)) {
      // Skip non-TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Check for Next.js imports
      if (content.includes("from 'next/") || content.includes('from "next/')) {
        issues.push(filePath)
      }
    }

    return {
      name: 'No Next.js Imports',
      passed: issues.length === 0,
      message: issues.length > 0 ? `Files with forbidden Next.js imports: ${issues.join(', ')}` : undefined
    }
  }

  /**
   * Check 5: Vite patterns (no process.env)
   */
  private checkVitePatterns(files: GeneratedFiles): ValidationCheck {
    const issues: string[] = []

    for (const [filePath, content] of Object.entries(files)) {
      // Skip non-TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Check for process.env usage
      if (content.includes('process.env')) {
        issues.push(filePath)
      }
    }

    return {
      name: 'Vite Patterns',
      passed: issues.length === 0,
      message: issues.length > 0 ? `Files using process.env (should use import.meta.env): ${issues.join(', ')}` : undefined
    }
  }

  /**
   * Check 6: No 'use client' directives
   */
  private checkNoUseClient(files: GeneratedFiles): ValidationCheck {
    const issues: string[] = []

    for (const [filePath, content] of Object.entries(files)) {
      // Skip non-TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Check for 'use client' or 'use server' directives
      if (content.includes("'use client'") || content.includes('"use client"') ||
          content.includes("'use server'") || content.includes('"use server"')) {
        issues.push(filePath)
      }
    }

    return {
      name: 'No Use Client',
      passed: issues.length === 0,
      message: issues.length > 0 ? `Files with Next.js directives: ${issues.join(', ')}` : undefined
    }
  }

  /**
   * Check 7: Tailwind CSS setup
   */
  private checkTailwindSetup(files: GeneratedFiles): ValidationCheck {
    const indexCss = files['src/index.css']

    if (!indexCss) {
      return {
        name: 'Tailwind Setup',
        passed: false,
        message: 'src/index.css missing'
      }
    }

    // Check for Tailwind directives
    const hasTailwindDirectives =
      indexCss.includes('@tailwind base') &&
      indexCss.includes('@tailwind components') &&
      indexCss.includes('@tailwind utilities')

    return {
      name: 'Tailwind Setup',
      passed: hasTailwindDirectives,
      message: hasTailwindDirectives ? undefined : 'src/index.css missing Tailwind directives (@tailwind base/components/utilities)'
    }
  }

  /**
   * Check 8: Component exports present
   */
  private checkComponentExports(files: GeneratedFiles): ValidationCheck {
    const issues: string[] = []

    for (const [filePath, content] of Object.entries(files)) {
      // Only check component files
      if (!filePath.includes('/components/') && !filePath.includes('/pages/')) {
        continue
      }

      // Skip non-TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Check for export statement
      const hasExport = /export\s+(default\s+)?(function|const|class)/.test(content)

      if (!hasExport) {
        issues.push(filePath)
      }
    }

    return {
      name: 'Component Exports',
      passed: issues.length === 0,
      message: issues.length > 0 ? `Component files missing exports: ${issues.join(', ')}` : undefined
    }
  }

  /**
   * Check 9: No circular dependencies
   * Detects circular import chains like: ComponentA → ComponentB → ComponentA
   */
  private checkCircularDependencies(files: GeneratedFiles): ValidationCheck {
    // Build dependency graph
    const dependencies = new Map<string, Set<string>>()

    for (const [filePath, content] of Object.entries(files)) {
      // Only check TypeScript/JavaScript files
      if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts') && !filePath.endsWith('.jsx') && !filePath.endsWith('.js')) {
        continue
      }

      // Extract relative imports (./xxx or ../xxx)
      const importRegex = /import\s+.*?\s+from\s+['"](\.\.?\/[^'"]+)['"]/g
      const imports = new Set<string>()

      let match
      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1]
        // Normalize import path: resolve relative to current file
        const normalizedPath = this.resolveImportPath(filePath, importPath)
        if (normalizedPath) {
          imports.add(normalizedPath)
        }
      }

      dependencies.set(filePath, imports)
    }

    // Detect cycles using DFS
    const cycles: string[] = []
    const visited = new Set<string>()
    const recursionStack = new Set<string>()

    const detectCycle = (file: string, path: string[]): boolean => {
      if (recursionStack.has(file)) {
        // Found a cycle!
        const cycleStart = path.indexOf(file)
        const cycle = [...path.slice(cycleStart), file].join(' → ')
        cycles.push(cycle)
        return true
      }

      if (visited.has(file)) {
        return false
      }

      visited.add(file)
      recursionStack.add(file)
      path.push(file)

      const deps = dependencies.get(file) || new Set()
      for (const dep of deps) {
        detectCycle(dep, [...path])
      }

      recursionStack.delete(file)
      return false
    }

    // Check each file for cycles
    for (const file of dependencies.keys()) {
      if (!visited.has(file)) {
        detectCycle(file, [])
      }
    }

    return {
      name: 'No Circular Dependencies',
      passed: cycles.length === 0,
      message: cycles.length > 0 ? `Circular dependencies detected: ${cycles.join(' | ')}` : undefined
    }
  }

  /**
   * Resolve relative import path to absolute file path
   */
  private resolveImportPath(fromFile: string, importPath: string): string | null {
    // Remove file extension from import if present
    importPath = importPath.replace(/\.(tsx?|jsx?|mjs|cjs)$/, '')

    // Split paths into parts
    const fromParts = fromFile.split('/')
    fromParts.pop() // Remove filename

    const importParts = importPath.split('/')

    // Navigate the path
    for (const part of importParts) {
      if (part === '..') {
        fromParts.pop()
      } else if (part !== '.') {
        fromParts.push(part)
      }
    }

    // Try different extensions
    const basePath = fromParts.join('/')
    const extensions = ['.tsx', '.ts', '.jsx', '.js']

    for (const ext of extensions) {
      const fullPath = basePath + ext
      // Check if this file exists in our files map
      // Note: We can't actually check file existence here, so we return the normalized path
      return fullPath
    }

    return basePath + '.tsx' // Default to .tsx
  }
}
