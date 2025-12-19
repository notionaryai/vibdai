/**
 * Build Error Parser
 *
 * Parses Vite/esbuild build errors from WebContainer terminal output
 * and converts them into a format suitable for ErrorBanner display.
 *
 * Handles errors from:
 * - esbuild (module resolution, export/import errors)
 * - Vite (dependency scanning, build failures)
 * - TypeScript (type errors during build)
 */

export interface BuildError {
  message: string
  file?: string
  line?: number
  column?: number
  snippet?: string
}

/**
 * Parse a single line of terminal output for build errors
 * Returns BuildError if error detected, null otherwise
 */
export function parseBuildError(terminalLine: string): BuildError | null {
  // Trim whitespace
  const line = terminalLine.trim()

  // Skip empty lines
  if (!line) return null

  // Pattern 1: esbuild errors with ✘ [ERROR] prefix
  // Example: ✘ [ERROR] No matching export in "src/contexts/AppContext.tsx" for import "useAppContext"
  const esbuildErrorPattern = /^✘\s+\[ERROR\]\s+(.+)$/
  const esbuildMatch = line.match(esbuildErrorPattern)
  if (esbuildMatch) {
    return {
      message: esbuildMatch[1],
    }
  }

  // Pattern 2: Generic Error: prefix
  // Example: Error:   Failed to scan for dependencies from entries:
  const genericErrorPattern = /^Error:\s+(.+)$/
  const genericMatch = line.match(genericErrorPattern)
  if (genericMatch) {
    const message = genericMatch[1].trim()
    // Filter out very generic messages (wait for more specific error)
    if (message.length > 10) {
      return {
        message,
      }
    }
  }

  // Pattern 3: [vite] errors
  // Example: [vite] Internal server error: Failed to resolve import
  const viteErrorPattern = /^\[vite\]\s+(.+error.+)$/i
  const viteMatch = line.match(viteErrorPattern)
  if (viteMatch) {
    return {
      message: viteMatch[1],
    }
  }

  // Pattern 4: File location lines (supplement previous error)
  // Example:     src/components/EntryEditor.tsx:2:9:
  const locationPattern = /^\s+([\w/.@-]+\.tsx?):(\d+):(\d+):/
  const locationMatch = line.match(locationPattern)
  if (locationMatch) {
    return {
      message: 'Build error', // Generic message, file location is more important
      file: locationMatch[1],
      line: parseInt(locationMatch[2], 10),
      column: parseInt(locationMatch[3], 10),
    }
  }

  // Pattern 5: Import statement errors with file context
  // Example:       2 │ import { useAppContext } from '@/contexts/AppContext';
  const importLinePattern = /^\s+(\d+)\s+│\s+(.+)$/
  const importMatch = line.match(importLinePattern)
  if (importMatch) {
    return {
      message: 'Syntax error in import statement',
      snippet: importMatch[2],
      line: parseInt(importMatch[1], 10),
    }
  }

  return null
}

/**
 * Accumulator for multi-line errors
 * Vite/esbuild errors often span multiple lines with context
 */
export class BuildErrorAccumulator {
  private lastError: BuildError | null = null
  private errorLines: string[] = []
  private maxContextLines = 5

  /**
   * Process a terminal line and return complete error if ready
   */
  processLine(line: string): BuildError | null {
    const parsed = parseBuildError(line)

    if (!parsed) {
      // Not an error line - check if we have accumulated error
      if (this.lastError && this.errorLines.length > 0) {
        // Empty line might indicate end of error
        if (line.trim() === '') {
          return this.flush()
        }
      }
      return null
    }

    // New error detected
    if (parsed.message && !parsed.file) {
      // This is the main error message
      this.lastError = parsed
      this.errorLines = [line]
      return null // Don't return yet, wait for context
    }

    // Supplementary info for existing error
    if (this.lastError) {
      this.errorLines.push(line)

      // Merge file location info
      if (parsed.file) {
        this.lastError.file = parsed.file
        this.lastError.line = parsed.line
        this.lastError.column = parsed.column
      }

      // Merge snippet info
      if (parsed.snippet) {
        this.lastError.snippet = parsed.snippet
      }

      // If we have enough context or hit max lines, return the error
      if (this.errorLines.length >= this.maxContextLines || (this.lastError.file && this.lastError.snippet)) {
        return this.flush()
      }
    }

    return null
  }

  /**
   * Get accumulated error and reset
   */
  private flush(): BuildError | null {
    const error = this.lastError
    this.lastError = null
    this.errorLines = []
    return error
  }

  /**
   * Reset accumulator state
   */
  reset(): void {
    this.lastError = null
    this.errorLines = []
  }
}

/**
 * Check if a terminal line indicates successful build
 * Used to auto-clear errors when build succeeds
 */
export function isSuccessfulBuild(terminalLine: string): boolean {
  // Vite ready message
  if (/VITE\s+v[\d.]+\s+ready in/i.test(terminalLine)) {
    return true
  }

  // Server ready message
  if (/➜\s+Local:\s+http/i.test(terminalLine)) {
    return true
  }

  return false
}

/**
 * Check if terminal line should be ignored for error parsing
 * Prevents false positives from warnings, npm output, etc.
 */
export function shouldIgnoreLine(terminalLine: string): boolean {
  const line = terminalLine.toLowerCase()

  // Ignore npm/package manager output
  if (line.includes('npm warn') || line.includes('npm notice')) {
    return true
  }

  // Ignore deprecation warnings
  if (line.includes('deprecated') || line.includes('deprecation')) {
    return true
  }

  // Ignore peer dependency warnings
  if (line.includes('peer dep')) {
    return true
  }

  // Ignore empty or very short lines
  if (line.trim().length < 5) {
    return true
  }

  return false
}
