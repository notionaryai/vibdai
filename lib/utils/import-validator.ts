/**
 * Import Validator - Catches missing imports before they break the app
 *
 * This utility scans all generated files for import statements and verifies
 * that the imported files actually exist in the generated file set.
 *
 * Usage:
 *   const validation = validateImports(generatedFiles)
 *   if (!validation.isValid) {
 *     console.error('Missing files:', validation.missingFiles)
 *   }
 */

export interface ImportStatement {
  importPath: string
  resolvedPath: string
  sourceFile: string
  lineNumber: number
}

export interface ValidationResult {
  isValid: boolean
  missingImports: ImportStatement[]
  allImports: ImportStatement[]
  missingFiles: string[]
}

/**
 * Extract all import statements from a TypeScript/JavaScript file
 */
function extractImports(filePath: string, content: string): ImportStatement[] {
  const imports: ImportStatement[] = []
  const lines = content.split('\n')

  // Regex to match: import ... from '...'  or  import ... from "..."
  const importRegex = /import\s+.*?\s+from\s+['"]([^'"]+)['"]/g

  lines.forEach((line, index) => {
    let match
    while ((match = importRegex.exec(line)) !== null) {
      const importPath = match[1]

      // Skip node_modules imports (they're installed via npm)
      if (!importPath.startsWith('.') && !importPath.startsWith('@/')) {
        continue
      }

      imports.push({
        importPath,
        resolvedPath: resolveImportPath(filePath, importPath),
        sourceFile: filePath,
        lineNumber: index + 1,
      })
    }
  })

  return imports
}

/**
 * Resolve relative import path to absolute file path
 */
function resolveImportPath(sourceFile: string, importPath: string): string {
  // Handle @ alias (maps to src/)
  if (importPath.startsWith('@/')) {
    return importPath.replace('@/', 'src/')
  }

  // Handle relative imports (../, ./)
  const sourceParts = sourceFile.split('/')
  sourceParts.pop() // Remove filename

  const importParts = importPath.split('/')

  // Navigate up for each ../
  for (const part of importParts) {
    if (part === '..') {
      sourceParts.pop()
    } else if (part === '.') {
      // Stay in current directory
    } else {
      sourceParts.push(part)
    }
  }

  let resolved = sourceParts.join('/')

  // Add common extensions if not present
  if (!resolved.endsWith('.ts') && !resolved.endsWith('.tsx') &&
      !resolved.endsWith('.js') && !resolved.endsWith('.jsx')) {
    // Try .tsx first (most common for React components)
    resolved = `${resolved}.tsx`
  }

  return resolved
}

/**
 * Check if a file exists in the generated files set
 */
function fileExists(filePath: string, generatedFiles: Record<string, string>): boolean {
  // Normalize path (remove leading ./)
  const normalized = filePath.replace(/^\.\//, '')

  // Check exact match
  if (generatedFiles[normalized]) {
    return true
  }

  // Try with different extensions
  const withoutExt = normalized.replace(/\.(tsx?|jsx?)$/, '')
  const extensions = ['.tsx', '.ts', '.jsx', '.js']

  for (const ext of extensions) {
    if (generatedFiles[`${withoutExt}${ext}`]) {
      return true
    }
  }

  // Try adding index file
  if (generatedFiles[`${normalized}/index.tsx`] ||
      generatedFiles[`${normalized}/index.ts`]) {
    return true
  }

  return false
}

/**
 * Validate all imports in generated files
 */
export function validateImports(generatedFiles: Record<string, string>): ValidationResult {
  const allImports: ImportStatement[] = []
  const missingImports: ImportStatement[] = []

  // Extract all imports from all files
  for (const [filePath, content] of Object.entries(generatedFiles)) {
    // Only check .ts, .tsx, .js, .jsx files
    if (!/\.(tsx?|jsx?)$/.test(filePath)) {
      continue
    }

    const fileImports = extractImports(filePath, content)
    allImports.push(...fileImports)

    // Check each import
    for (const imp of fileImports) {
      if (!fileExists(imp.resolvedPath, generatedFiles)) {
        missingImports.push(imp)
      }
    }
  }

  // Get unique missing file paths
  const missingFiles = Array.from(
    new Set(missingImports.map(imp => imp.resolvedPath))
  )

  return {
    isValid: missingImports.length === 0,
    missingImports,
    allImports,
    missingFiles,
  }
}

/**
 * Format validation errors for logging
 */
export function formatValidationErrors(validation: ValidationResult): string {
  if (validation.isValid) {
    return '✅ All imports validated successfully'
  }

  const errors = [
    `❌ Found ${validation.missingImports.length} missing imports:`,
    '',
  ]

  // Group by missing file
  const byFile = new Map<string, ImportStatement[]>()
  for (const imp of validation.missingImports) {
    const existing = byFile.get(imp.resolvedPath) || []
    existing.push(imp)
    byFile.set(imp.resolvedPath, existing)
  }

  for (const [missingFile, imports] of byFile.entries()) {
    errors.push(`📄 Missing file: ${missingFile}`)
    for (const imp of imports) {
      errors.push(`   imported in ${imp.sourceFile}:${imp.lineNumber}`)
    }
    errors.push('')
  }

  return errors.join('\n')
}
