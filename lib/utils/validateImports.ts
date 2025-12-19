/**
 * Client-Side Import Validator
 *
 * Validates that all import statements reference files that actually exist
 * in the generated artifact. Runs in the browser with no performance penalty
 * to Edge Functions.
 *
 * Uses simple regex patterns to avoid catastrophic backtracking issues.
 */

export interface ImportValidationResult {
  valid: boolean
  invalidImports: InvalidImport[]
  duplicateImports: DuplicateImport[]
  totalImports: number
  totalFiles: number
}

interface InvalidImport {
  sourceFile: string
  importPath: string
  resolvedPath: string
  importStatement: string
  type: 'missing_file' | 'missing_export'  // Distinguish between file not found vs export missing
  missingExports?: string[]                 // Which specific exports are missing (for missing_export type)
}

interface DuplicateImport {
  sourceFile: string
  importName: string
  imports: string[] // Array of import statements that declare the same name
}

/**
 * Detect duplicate import names within a single file
 * Catches cases like:
 *   import { Settings } from 'lucide-react'
 *   import Settings from './pages/Settings'
 *
 * @param content - File content
 * @param filePath - Path to the file (for reporting)
 * @returns Array of duplicate imports found
 */
function detectDuplicateImportNames(
  content: string,
  filePath: string
): DuplicateImport[] {
  const duplicates: DuplicateImport[] = []
  const importNameMap = new Map<string, string[]>() // name -> array of import statements

  // Match ALL import statements (both named and default imports)
  // Handles: import Foo from '...'
  //          import { Foo, Bar } from '...'
  //          import { Foo as Baz } from '...'
  //          import * as Foo from '...'
  const importStatementRegex = /import\s+(?:(\w+)|{([^}]+)}|\*\s+as\s+(\w+))\s+from\s+['"][^'"]+['"]/g
  let match

  while ((match = importStatementRegex.exec(content)) !== null) {
    const fullStatement = match[0]
    const defaultImport = match[1] // import Foo from '...'
    const namedImports = match[2]  // import { Foo, Bar } from '...'
    const namespaceImport = match[3] // import * as Foo from '...'

    // Track default import
    if (defaultImport) {
      if (!importNameMap.has(defaultImport)) {
        importNameMap.set(defaultImport, [])
      }
      importNameMap.get(defaultImport)!.push(fullStatement)
    }

    // Track namespace import
    if (namespaceImport) {
      if (!importNameMap.has(namespaceImport)) {
        importNameMap.set(namespaceImport, [])
      }
      importNameMap.get(namespaceImport)!.push(fullStatement)
    }

    // Track named imports
    if (namedImports) {
      namedImports.split(',').forEach(namedImport => {
        // Handle "Foo as Bar" syntax - we care about the local name (Bar)
        const parts = namedImport.trim().split(/\s+as\s+/)
        const localName = parts.length > 1 ? parts[1].trim() : parts[0].trim()

        if (localName) {
          if (!importNameMap.has(localName)) {
            importNameMap.set(localName, [])
          }
          importNameMap.get(localName)!.push(fullStatement)
        }
      })
    }
  }

  // Find duplicates (names imported more than once)
  for (const [name, imports] of importNameMap.entries()) {
    if (imports.length > 1) {
      duplicates.push({
        sourceFile: filePath,
        importName: name,
        imports
      })
    }
  }

  return duplicates
}

/**
 * Validates all imports in generated files
 *
 * @param files - Record of file paths to file contents
 * @returns Validation result with list of invalid imports and duplicates
 */
export function validateImports(
  files: Record<string, string>
): ImportValidationResult {
  const invalidImports: InvalidImport[] = []
  const duplicateImports: DuplicateImport[] = []
  let totalImports = 0

  for (const [filePath, content] of Object.entries(files)) {
    // Skip non-TypeScript/JavaScript files
    if (!filePath.match(/\.(tsx?|jsx?)$/)) continue

    // Check for duplicate import names (e.g., Settings from both lucide-react and ./pages/Settings)
    const fileDuplicates = detectDuplicateImportNames(content, filePath)
    duplicateImports.push(...fileDuplicates)

    // Log duplicate imports for debugging
    if (fileDuplicates.length > 0) {
      console.warn(`[Validation] ⚠️ Duplicate import names in ${filePath}:`)
      fileDuplicates.forEach(dup => {
        console.warn(`  - "${dup.importName}" imported ${dup.imports.length} times:`)
        dup.imports.forEach(imp => console.warn(`    ${imp}`))
      })
    }

    // Extract imports using simple regex (no catastrophic backtracking)
    // Matches: import Foo from './Bar' or import { Foo } from '@/components/Bar' or '../utils/helper'
    const importRegex = /import\s+(?:{[^}]+}|[\w*]+)\s+from\s+['"](@\/.*?|\.\.?\/.+?)['"]/g
    let match

    while ((match = importRegex.exec(content)) !== null) {
      totalImports++
      const importPath = match[1] // e.g., './DealDetail' or '../components/Button'
      const importStatement = match[0] // Full import statement for debugging

      // Resolve the import path relative to the current file
      const resolvedPath = resolveImportPath(filePath, importPath)

      // Check if the resolved file exists (with or without extension)
      const actualFilePath = findExistingFile(files, resolvedPath)

      if (!actualFilePath) {
        // File doesn't exist at all
        invalidImports.push({
          sourceFile: filePath,
          importPath,
          resolvedPath,
          importStatement,
          type: 'missing_file',
        })
      } else if (!validateNamedExports(files, actualFilePath, importStatement)) {
        // File exists but missing named export
        const missingExports = getMissingExports(files, actualFilePath, importStatement)
        invalidImports.push({
          sourceFile: filePath,
          importPath,
          resolvedPath: actualFilePath,
          importStatement,
          type: 'missing_export',
          missingExports,
        })
      }
    }
  }

  return {
    valid: invalidImports.length === 0 && duplicateImports.length === 0,
    invalidImports,
    duplicateImports,
    totalImports,
    totalFiles: Object.keys(files).length,
  }
}

/**
 * Resolves an import path to an absolute path
 *
 * @param fromFile - The file containing the import (e.g., 'src/App.tsx')
 * @param importPath - The import path (e.g., '@/components/Button' or './Button' or '../utils/helper')
 * @returns Resolved absolute path (e.g., 'src/components/Button.tsx')
 */
function resolveImportPath(fromFile: string, importPath: string): string {
  // Get the directory of the source file
  const fromDir = fromFile.substring(0, fromFile.lastIndexOf('/'))

  // Handle @/ alias (maps to src/ directory)
  if (importPath.startsWith('@/')) {
    return `src/${importPath.substring(2)}`
  }

  // Handle different import path patterns
  if (importPath.startsWith('./')) {
    // Same directory: './Button' → 'src/components/Button'
    return `${fromDir}/${importPath.substring(2)}`
  } else if (importPath.startsWith('../')) {
    // Parent directory: '../Button' → resolve up
    const parts = fromDir.split('/')
    let path = importPath

    // Go up directories for each '../'
    while (path.startsWith('../')) {
      parts.pop()
      path = path.substring(3)
    }

    return `${parts.join('/')}/${path}`
  } else if (importPath.startsWith('/')) {
    // Absolute path from root: '/components/Button'
    return importPath.substring(1)
  } else {
    // Assume same directory if no prefix
    return `${fromDir}/${importPath}`
  }
}

/**
 * Checks if a file exists in the files object (with or without extension)
 * Returns the actual file path if found, null otherwise
 *
 * @param files - Record of file paths to file contents
 * @param path - Path to check (without extension)
 * @returns Actual file path if exists, null otherwise
 */
function findExistingFile(files: Record<string, string>, path: string): string | null {
  // Check exact path
  if (files[path]) return path

  // Check with common extensions
  const extensions = ['.tsx', '.ts', '.jsx', '.js', '.css']
  for (const ext of extensions) {
    if (files[`${path}${ext}`]) return `${path}${ext}`
  }

  // Check for TypeScript declaration files (.d.ts)
  // Handles: import { Foo } from '@/types' where src/types.d.ts exists
  if (files[`${path}.d.ts`]) return `${path}.d.ts`

  // Check for barrel exports (index.ts in subdirectories)
  // Handles: import { Foo } from '@/types' where src/types/index.ts exists
  // This matches TypeScript/Vite module resolution behavior
  const indexExtensions = ['.ts', '.tsx', '.js', '.jsx']
  for (const ext of indexExtensions) {
    if (files[`${path}/index${ext}`]) return `${path}/index${ext}`
  }

  // Check if path already has extension
  if (path.match(/\.(tsx?|jsx?|css)$/)) {
    return files[path] !== undefined ? path : null
  }

  return null
}

/**
 * Legacy wrapper for backward compatibility
 */
function fileExists(files: Record<string, string>, path: string): boolean {
  return findExistingFile(files, path) !== null
}

/**
 * Validates that named exports actually exist in the target file
 * Prevents runtime errors like "does not provide an export named 'initialWorkouts'"
 *
 * @param files - Record of file paths to file contents
 * @param filePath - The resolved file path to check
 * @param importStatement - The full import statement
 * @returns True if all named exports exist, false otherwise
 */
function validateNamedExports(
  files: Record<string, string>,
  filePath: string,
  importStatement: string
): boolean {
  const fileContent = files[filePath]
  if (!fileContent) return false

  // Extract imported names from statement
  // Matches: import { initialWorkouts, Foo, Bar } from '@/data/initialData'
  const namedImportsMatch = importStatement.match(/import\s+\{([^}]+)\}/)
  if (!namedImportsMatch) {
    // Default import or side-effect import - skip validation
    return true
  }

  const importedNames = namedImportsMatch[1]
    .split(',')
    .map(name => {
      // Handle "type Foo" syntax (TypeScript type-only imports)
      // e.g., import { type Difficulty } or import { type Foo as Bar }
      let cleaned = name.trim()
      if (cleaned.startsWith('type ')) {
        cleaned = cleaned.substring(5).trim()
      }
      // Handle "Foo as Bar" syntax - we care about "Foo"
      const parts = cleaned.split(/\s+as\s+/)
      return parts[0].trim()
    })
    .filter(name => name.length > 0)

  // Check if each imported name is exported in the file
  for (const name of importedNames) {
    // Match various export patterns:
    // export const initialWorkouts = ...
    // export let foo = ...
    // export function bar() { ... }
    // export class Baz { ... }
    // export interface Qux { ... }
    // export type Quux = ...
    const exportPattern = new RegExp(
      `export\\s+(const|let|var|function|class|interface|type)\\s+${name}\\b`
    )

    // Also match named export syntax:
    // export { initialWorkouts, foo, bar }
    const namedExportPattern = new RegExp(`export\\s+\\{[^}]*\\b${name}\\b[^}]*\\}`)

    const hasDirectExport = exportPattern.test(fileContent)
    const hasNamedExport = namedExportPattern.test(fileContent)

    if (hasDirectExport) {
      // Direct export found - this is valid
      continue
    }

    if (hasNamedExport) {
      // Named export syntax found (export { foo })
      // CRITICAL: Verify the name is actually defined in the file
      // Prevents: export { getRecentWorkouts } with no function definition
      const definitionPattern = new RegExp(
        `(const|let|var|function|class|interface|type)\\s+${name}\\b`
      )

      if (!definitionPattern.test(fileContent)) {
        // Export declared but never defined - critical error!
        console.error(`[Validation] ❌ CRITICAL: '${name}' exported but NOT DEFINED in ${filePath}`)
        console.error(`[Validation] Found: export { ${name} }`)
        console.error(`[Validation] Missing: const/function/class ${name} = ...`)
        console.error(`[Validation] This will cause "${name} is not a function/undefined" at runtime`)
        console.error(`[Validation] Import statement: ${importStatement}`)
        return false
      }

      // Export declared AND defined - this is valid
      continue
    }

    // Check if name is defined but not exported (common mistake)
    const definitionWithoutExport = new RegExp(
      `^\\s*(const|let|var|function|class)\\s+${name}\\b`,
      'm'
    )

    if (definitionWithoutExport.test(fileContent)) {
      // Function/const defined but missing export keyword!
      console.error(`[Validation] ❌ CRITICAL: '${name}' DEFINED but NOT EXPORTED in ${filePath}`)
      console.error(`[Validation] Found: function ${name}() { ... } or const ${name} = ...`)
      console.error(`[Validation] Missing: 'export' keyword before declaration`)
      console.error(`[Validation] Fix: Add 'export' before declaration OR add 'export { ${name} }' at end of file`)
      console.error(`[Validation] Import statement: ${importStatement}`)
      return false
    }

    // Neither exported nor defined
    console.warn(`[Validation] ⚠️ Missing export '${name}' in ${filePath}`)
    console.warn(`[Validation] Import statement: ${importStatement}`)
    return false
  }

  return true
}

/**
 * Gets the list of missing exports from a file
 * Helper for identifying which specific exports are missing when file exists but exports don't
 *
 * @param files - Record of file paths to file contents
 * @param filePath - The file path to check
 * @param importStatement - The import statement to analyze
 * @returns Array of missing export names
 */
function getMissingExports(
  files: Record<string, string>,
  filePath: string,
  importStatement: string
): string[] {
  const fileContent = files[filePath]
  if (!fileContent) return []

  // Extract named imports from statement
  const namedImportsMatch = importStatement.match(/import\s+\{([^}]+)\}/)
  if (!namedImportsMatch) return []

  const importedNames = namedImportsMatch[1]
    .split(',')
    .map(name => {
      let cleaned = name.trim()
      if (cleaned.startsWith('type ')) {
        cleaned = cleaned.substring(5).trim()
      }
      const parts = cleaned.split(/\s+as\s+/)
      return parts[0].trim()
    })
    .filter(name => name.length > 0)

  const missing: string[] = []

  for (const name of importedNames) {
    // Check for direct exports (export const/function/class/type/interface)
    const exportPattern = new RegExp(
      `export\\s+(const|let|var|function|class|interface|type|enum)\\s+${name}\\b`
    )
    // Check for named exports (export { name })
    const namedExportPattern = new RegExp(`export\\s+\\{[^}]*\\b${name}\\b[^}]*\\}`)

    const hasDirectExport = exportPattern.test(fileContent)
    const hasNamedExport = namedExportPattern.test(fileContent)

    if (!hasDirectExport && !hasNamedExport) {
      missing.push(name)
    } else if (hasNamedExport && !hasDirectExport) {
      // Named export exists, verify the definition exists too
      const definitionPattern = new RegExp(
        `(const|let|var|function|class|interface|type|enum)\\s+${name}\\b`
      )
      if (!definitionPattern.test(fileContent)) {
        missing.push(name)
      }
    }
  }

  return missing
}

/**
 * Formats validation results for console logging
 *
 * @param result - Validation result
 * @returns Formatted string for console output
 */
export function formatValidationResults(result: ImportValidationResult): string {
  if (result.valid) {
    return `✅ All ${result.totalImports} imports are valid across ${result.totalFiles} files`
  }

  const lines: string[] = []

  // Report duplicate imports first (these are critical compilation errors)
  if (result.duplicateImports.length > 0) {
    lines.push(`🔴 CRITICAL: Found ${result.duplicateImports.length} duplicate import name(s):`)
    lines.push('')

    for (const dup of result.duplicateImports) {
      lines.push(`📄 ${dup.sourceFile}:`)
      lines.push(`   ⚠️ Duplicate declaration "${dup.importName}" imported ${dup.imports.length} times:`)
      dup.imports.forEach(imp => {
        lines.push(`      ${imp}`)
      })

      // Provide fix suggestion
      const isIconImport = dup.imports.some(imp => imp.includes('lucide-react'))
      if (isIconImport) {
        lines.push(`   💡 FIX: Use alias for icon: import { ${dup.importName} as ${dup.importName}Icon } from 'lucide-react'`)
      } else {
        lines.push(`   💡 FIX: Rename one of the imports using 'as' alias`)
      }
      lines.push('')
    }
  }

  // Report missing imports
  if (result.invalidImports.length > 0) {
    lines.push(`❌ Found ${result.invalidImports.length} invalid import(s) (out of ${result.totalImports} total):`)
    lines.push('')

    // Group by source file
    const byFile = new Map<string, InvalidImport[]>()
    for (const imp of result.invalidImports) {
      if (!byFile.has(imp.sourceFile)) {
        byFile.set(imp.sourceFile, [])
      }
      byFile.get(imp.sourceFile)!.push(imp)
    }

    // Format output
    for (const [file, imports] of byFile.entries()) {
      lines.push(`📄 ${file}:`)
      for (const imp of imports) {
        lines.push(`   ❌ ${imp.importStatement}`)
        lines.push(`      Missing file: ${imp.resolvedPath}`)
      }
      lines.push('')
    }
  }

  return lines.join('\n')
}

/**
 * Suggests fix prompts based on invalid imports
 *
 * @param result - Validation result
 * @returns Array of suggested prompts to fix the issues
 */
export function suggestFixPrompts(result: ImportValidationResult): string[] {
  if (result.valid) return []

  const suggestions: string[] = []

  // Handle duplicate imports (critical - fix these first)
  if (result.duplicateImports.length > 0) {
    const duplicateNames = result.duplicateImports.map(d => d.importName)

    if (duplicateNames.length === 1) {
      suggestions.push(
        `Fix duplicate import: rename "${duplicateNames[0]}" to "${duplicateNames[0]}Icon" in the lucide-react import`
      )
    } else {
      suggestions.push(
        `Fix ${duplicateNames.length} duplicate imports by adding Icon suffix to lucide-react imports (e.g., Settings → SettingsIcon)`
      )
    }
  }

  // Handle missing files
  const missingFiles = new Set<string>()
  for (const imp of result.invalidImports) {
    const fileName = imp.resolvedPath.split('/').pop()?.replace(/\.(tsx?|jsx?)$/, '')
    if (fileName) {
      missingFiles.add(fileName)
    }
  }

  if (missingFiles.size === 1) {
    const file = Array.from(missingFiles)[0]
    suggestions.push(`Please generate the ${file} component`)
  } else if (missingFiles.size <= 3) {
    const files = Array.from(missingFiles).join(', ')
    suggestions.push(`Please generate these missing components: ${files}`)
  } else if (missingFiles.size > 0) {
    suggestions.push(`Please generate the ${missingFiles.size} missing components`)
  }

  return suggestions
}

/**
 * Creates a structured prompt for automatic import fixing
 *
 * @param validation - Validation result with invalid imports
 * @param existingFiles - List of existing file paths for context
 * @param existingFileContents - Optional: actual file contents for incomplete files
 * @returns Formatted prompt for Claude to generate missing files or add missing exports
 */
export function createAutoFixPrompt(
  validation: ImportValidationResult,
  existingFiles: string[],
  existingFileContents?: Record<string, string>
): string {
  if (validation.valid) return ''

  const lines: string[] = []

  // Handle duplicate imports first (critical compilation errors)
  if (validation.duplicateImports.length > 0) {
    lines.push('⚠️ CRITICAL: The app has duplicate import declarations that cause TypeScript errors.')
    lines.push('')
    lines.push('## Duplicate Imports to Fix:')
    lines.push('')

    for (const dup of validation.duplicateImports) {
      lines.push(`**${dup.sourceFile}:**`)
      lines.push(`Duplicate name: "${dup.importName}"`)
      lines.push(`Conflicting imports:`)
      dup.imports.forEach(imp => lines.push(`  - ${imp}`))

      // Provide specific fix instruction
      const isIconImport = dup.imports.some(imp => imp.includes('lucide-react'))
      if (isIconImport) {
        lines.push(`FIX: Change lucide-react import to: import { ${dup.importName} as ${dup.importName}Icon } from 'lucide-react'`)
        lines.push(`Then update all usages of <${dup.importName}> to <${dup.importName}Icon> in ${dup.sourceFile}`)
      } else {
        lines.push(`FIX: Rename one of these imports using 'as' alias`)
      }
      lines.push('')
    }

    lines.push('## Instructions:')
    lines.push('- Fix ONLY the duplicate import issues listed above')
    lines.push('- Use Icon suffix for lucide-react icons (e.g., Settings → SettingsIcon)')
    lines.push('- Update all JSX usages to match the new aliased names')
    lines.push('- Do NOT change any other code')
    lines.push('- Output the corrected files in vibdArtifact format')
    lines.push('')
  }

  // Separate missing files from incomplete files (files with missing exports)
  const missingFiles = validation.invalidImports.filter(imp => imp.type === 'missing_file')
  const incompleteFiles = validation.invalidImports.filter(imp => imp.type === 'missing_export')

  // Handle truly missing files (create from scratch)
  if (missingFiles.length > 0) {
    const missingByDirectory = new Map<string, InvalidImport[]>()

    for (const imp of missingFiles) {
      const dir = imp.resolvedPath.substring(0, imp.resolvedPath.lastIndexOf('/')) || 'root'
      if (!missingByDirectory.has(dir)) {
        missingByDirectory.set(dir, [])
      }
      missingByDirectory.get(dir)!.push(imp)
    }

    if (lines.length === 0) {
      lines.push('The app you generated has missing import references.')
      lines.push('')
    } else {
      lines.push('---')
      lines.push('')
    }

    lines.push('## Missing Files (create these from scratch):')
    lines.push('')

    for (const [dir, imports] of missingByDirectory.entries()) {
      lines.push(`**${dir}/**`)
      // Deduplicate by resolvedPath
      const uniquePaths = [...new Set(imports.map(imp => imp.resolvedPath))]
      for (const filePath of uniquePaths) {
        const importedBy = imports
          .filter(imp => imp.resolvedPath === filePath)
          .map(imp => imp.sourceFile)
        lines.push(`  - ${filePath} (imported by: ${[...new Set(importedBy)].join(', ')})`)
      }
      lines.push('')
    }
  }

  // Handle incomplete files (add missing exports to existing files)
  if (incompleteFiles.length > 0) {
    // Group by file path (deduplicate)
    const incompleteByPath = new Map<string, { imports: InvalidImport[], allMissingExports: Set<string> }>()

    for (const imp of incompleteFiles) {
      if (!incompleteByPath.has(imp.resolvedPath)) {
        incompleteByPath.set(imp.resolvedPath, { imports: [], allMissingExports: new Set() })
      }
      const entry = incompleteByPath.get(imp.resolvedPath)!
      entry.imports.push(imp)
      if (imp.missingExports) {
        imp.missingExports.forEach(exp => entry.allMissingExports.add(exp))
      }
    }

    if (lines.length === 0) {
      lines.push('The app you generated has files with missing exports.')
      lines.push('')
    } else {
      lines.push('---')
      lines.push('')
    }

    lines.push('## Incomplete Files (add missing exports to these existing files):')
    lines.push('')

    for (const [filePath, { imports, allMissingExports }] of incompleteByPath.entries()) {
      const importedBy = [...new Set(imports.map(imp => imp.sourceFile))]
      lines.push(`**${filePath}:**`)
      lines.push(`Missing exports: ${[...allMissingExports].join(', ')}`)
      lines.push(`Imported by: ${importedBy.join(', ')}`)

      // Include existing file content so Claude knows what's already there
      if (existingFileContents?.[filePath]) {
        lines.push('')
        lines.push('Current file content (ADD the missing exports to this):')
        lines.push('```typescript')
        lines.push(existingFileContents[filePath])
        lines.push('```')
      }
      lines.push('')
    }

    lines.push('## Instructions for Incomplete Files:')
    lines.push('- You MUST output the COMPLETE updated file in vibdArtifact format')
    lines.push('- Include ALL existing code from the file shown above')
    lines.push('- ADD the missing exports (functions/types/constants) to the file')
    lines.push('- The artifact system replaces files entirely, so output the FULL file content')
    lines.push('- Make sure the new exports match what is being imported')
    lines.push('')
  }

  // Only show general instructions if we have files to fix
  if (missingFiles.length > 0 || incompleteFiles.length > 0) {
    lines.push('## Existing Files (for context):')
    // Don't list incomplete files in existing files to avoid confusion
    const incompleteFilePaths = new Set(incompleteFiles.map(imp => imp.resolvedPath))
    const contextFiles = existingFiles.filter(f => !incompleteFilePaths.has(f))
    lines.push(contextFiles.map(f => `- ${f}`).join('\n'))
    lines.push('')
    lines.push('## General Instructions:')
    lines.push('- Match the coding style and patterns from existing files')
    lines.push('- Use the same tech stack (React, TypeScript, Tailwind)')
    lines.push('- Output in vibdArtifact format with vibdAction tags')
  }

  return lines.join('\n')
}
