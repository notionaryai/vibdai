/**
 * Import Validator - Post-Processing Fix for Missing Imports
 *
 * Validates that all imports in generated files have corresponding files.
 * Auto-removes invalid imports to prevent app crashes.
 *
 * Version: 1.0.0
 * Created: November 9, 2025
 */

export interface ImportInfo {
  sourceFile: string
  importPath: string
  importName: string
  lineNumber?: number
  isValid: boolean
}

export interface ValidationResult {
  isValid: boolean
  totalImports: number
  validImports: number
  invalidImports: ImportInfo[]
  fixedFiles?: Record<string, string>
}

/**
 * Extract all import statements from a file
 */
function extractImports(filePath: string, content: string): ImportInfo[] {
  const imports: ImportInfo[] = []

  // Regex to match import statements
  // Matches: import Foo from './Foo'
  //         import { Bar } from '../components/Bar'
  //         import * as Baz from './Baz'
  const importRegex = /import\s+(?:(?:[\w*\s{},]*)\s+from\s+)?['"]([^'"]+)['"]/g

  let match: RegExpExecArray | null
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1]

    // Skip node_modules and external packages
    if (!importPath.startsWith('.') && !importPath.startsWith('/')) {
      continue
    }

    imports.push({
      sourceFile: filePath,
      importPath,
      importName: match[0],
      isValid: false  // Will be validated later
    })
  }

  return imports
}

/**
 * Resolve relative import path to actual file path
 */
function resolveImportPath(sourceFile: string, importPath: string): string {
  // Remove file extension from source
  const sourceDir = sourceFile.split('/').slice(0, -1).join('/')

  // Handle relative imports
  let resolved = importPath

  if (importPath.startsWith('./')) {
    // Same directory
    resolved = `${sourceDir}/${importPath.substring(2)}`
  } else if (importPath.startsWith('../')) {
    // Parent directory
    const parts = sourceDir.split('/')
    const upCount = (importPath.match(/\.\.\//g) || []).length
    const remainingPath = importPath.replace(/\.\.\//g, '')

    const newDir = parts.slice(0, -upCount).join('/')
    resolved = `${newDir}/${remainingPath}`
  } else if (importPath.startsWith('/')) {
    // Absolute path (remove leading slash)
    resolved = importPath.substring(1)
  }

  // Add .tsx extension if not present
  if (!resolved.endsWith('.tsx') && !resolved.endsWith('.ts') && !resolved.endsWith('.js')) {
    resolved = `${resolved}.tsx`
  }

  return resolved
}

/**
 * Validate all imports in generated files
 */
export function validateImports(files: Record<string, string>): ValidationResult {
  const allImports: ImportInfo[] = []
  const invalidImports: ImportInfo[] = []

  // Extract all imports from all files
  for (const [filePath, content] of Object.entries(files)) {
    // Only check TypeScript/React files
    if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts')) {
      continue
    }

    const fileImports = extractImports(filePath, content)
    allImports.push(...fileImports)
  }

  // Validate each import
  for (const importInfo of allImports) {
    const resolvedPath = resolveImportPath(importInfo.sourceFile, importInfo.importPath)

    // Check if the imported file exists
    if (files[resolvedPath]) {
      importInfo.isValid = true
    } else {
      importInfo.isValid = false
      invalidImports.push(importInfo)
    }
  }

  return {
    isValid: invalidImports.length === 0,
    totalImports: allImports.length,
    validImports: allImports.length - invalidImports.length,
    invalidImports
  }
}

/**
 * Auto-fix files by removing invalid imports
 */
export function autoFixImports(
  files: Record<string, string>,
  invalidImports: ImportInfo[]
): Record<string, string> {
  const fixedFiles = { ...files }

  // Group invalid imports by source file
  const importsByFile = new Map<string, ImportInfo[]>()

  for (const importInfo of invalidImports) {
    if (!importsByFile.has(importInfo.sourceFile)) {
      importsByFile.set(importInfo.sourceFile, [])
    }
    importsByFile.get(importInfo.sourceFile)!.push(importInfo)
  }

  // Remove invalid imports from each file
  for (const [filePath, imports] of Array.from(importsByFile.entries())) {
    let content = fixedFiles[filePath]

    for (const importInfo of imports) {
      // Remove the entire import line
      const importLine = importInfo.importName

      // Match the full line including semicolon and newline
      const fullLineRegex = new RegExp(`^.*${escapeRegex(importLine)}.*$`, 'gm')
      content = content.replace(fullLineRegex, '')

      console.log(`[Import Validator] Removed invalid import from ${filePath}: ${importLine}`)
    }

    // Clean up multiple consecutive newlines
    content = content.replace(/\n{3,}/g, '\n\n')

    fixedFiles[filePath] = content
  }

  return fixedFiles
}

/**
 * Escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Main validation function with auto-fix
 */
export function validateAndFixImports(files: Record<string, string>): {
  validation: ValidationResult
  fixedFiles: Record<string, string>
  wasFixed: boolean
} {
  const validation = validateImports(files)

  if (!validation.isValid) {
    console.log(`[Import Validator] Found ${validation.invalidImports.length} invalid imports`)
    console.log('[Import Validator] Invalid imports:', validation.invalidImports.map(i =>
      `${i.sourceFile} -> ${i.importPath}`
    ))

    const fixedFiles = autoFixImports(files, validation.invalidImports)

    return {
      validation,
      fixedFiles,
      wasFixed: true
    }
  }

  return {
    validation,
    fixedFiles: files,
    wasFixed: false
  }
}
