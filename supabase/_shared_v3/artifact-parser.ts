/**
 * VIBD Artifact Parser - Client and Server Side
 *
 * Parses <vibdArtifact> XML structure from Claude's streaming response
 * Extracts files and metadata for real-time execution
 *
 * Version: 3.0.0
 * Created: November 8, 2025
 */

export interface VIBDAction {
  type: 'schema' | 'file'
  filePath: string
  content: string
}

export interface VIBDArtifact {
  id: string
  title: string
  actions: VIBDAction[]
}

export interface ParseResult {
  artifacts: VIBDArtifact[]
  files: Record<string, string>
  isComplete: boolean
}

/**
 * Parse VIBD artifacts from streaming text
 * Can handle partial/incomplete artifacts during streaming
 *
 * FALLBACK MODE: If no closing tag found, will attempt to parse incomplete artifact
 */
export function parseVIBDArtifacts(streamText: string): ParseResult {
  const artifacts: VIBDArtifact[] = []
  const files: Record<string, string> = {}

  // Try to extract complete artifacts first
  const artifactRegex = /<vibdArtifact\s+id="([^"]+)"\s+title="([^"]+)">([\s\S]*?)<\/vibdArtifact>/g
  let match: RegExpExecArray | null

  while ((match = artifactRegex.exec(streamText)) !== null) {
    const [, id, title, content] = match
    const actions = parseActions(content)

    artifacts.push({ id, title, actions })

    // Build files object
    actions.forEach(action => {
      files[action.filePath] = action.content
    })
  }

  // FALLBACK: Try parsing incomplete artifact to salvage any remaining incomplete actions
  // This handles cases where Claude generates content but doesn't close the artifact tag
  // Now runs ALWAYS (not just when artifacts.length === 0) to catch last incomplete file
  const incompleteRegex = /<vibdArtifact\s+id="([^"]+)"\s+title="([^"]+)">([\s\S]*?)$/
  const incompleteMatch = streamText.match(incompleteRegex)

  if (incompleteMatch && artifacts.length === 0) {
    // Case 1: No complete artifacts found - parse entire incomplete artifact
    const [, id, title, content] = incompleteMatch
    const actions = parseActions(content)

    if (actions.length > 0) {
      console.warn('[Parser] ⚠️ Parsing INCOMPLETE artifact (missing closing tag)')
      console.warn(`[Parser] Found ${actions.length} actions in incomplete artifact`)

      artifacts.push({ id, title, actions })

      // Build files object from incomplete artifact
      actions.forEach(action => {
        files[action.filePath] = action.content
      })
    }
  } else if (incompleteMatch && artifacts.length > 0) {
    // Case 2: Have complete artifacts - check if there's additional incomplete content after them
    const [, , , incompleteContent] = incompleteMatch

    // Extract any incomplete actions from the tail that weren't already parsed
    const lastIncompleteActionRegex = /<vibdAction\s+type="(schema|file)"\s+filePath="([^"]+)">([\s\S]*?)$/
    const lastIncompleteMatch = incompleteContent.match(lastIncompleteActionRegex)

    if (lastIncompleteMatch) {
      const [, type, filePath, actionContent] = lastIncompleteMatch
      const contentLength = actionContent.trim().length

      // Only salvage if substantial content and not already in files
      if (contentLength > 100 && !files[filePath]) {
        console.warn(`[Parser] ⚠️ Salvaging trailing incomplete action: ${filePath} (${contentLength} chars)`)

        files[filePath] = actionContent.trim()

        // Add to last artifact's actions
        if (artifacts.length > 0) {
          artifacts[artifacts.length - 1].actions.push({
            type: type as 'schema' | 'file',
            filePath,
            content: actionContent.trim()
          })
        }
      }
    }
  }

  // Check if response is complete (has closing tag)
  const isComplete = streamText.includes('</vibdArtifact>')

  return { artifacts, files, isComplete }
}

/**
 * Check if code has balanced braces, parentheses, and brackets
 * Helps detect incomplete JSX/TSX components
 */
function hasBalancedSyntax(content: string, filePath: string): boolean {
  // Skip validation for non-code files
  if (!filePath.match(/\.(tsx?|jsx?)$/)) {
    return true
  }

  let braceCount = 0
  let parenCount = 0
  let bracketCount = 0
  let inString = false
  let inTemplate = false
  let stringChar = ''

  for (let i = 0; i < content.length; i++) {
    const char = content[i]
    const prevChar = i > 0 ? content[i - 1] : ''

    // Track string/template literal state to ignore braces inside strings
    if ((char === '"' || char === "'") && prevChar !== '\\') {
      if (!inString) {
        inString = true
        stringChar = char
      } else if (stringChar === char) {
        inString = false
        stringChar = ''
      }
    } else if (char === '`' && prevChar !== '\\') {
      inTemplate = !inTemplate
    }

    // Only count braces outside of strings
    if (!inString && !inTemplate) {
      if (char === '{') braceCount++
      else if (char === '}') braceCount--
      else if (char === '(') parenCount++
      else if (char === ')') parenCount--
      else if (char === '[') bracketCount++
      else if (char === ']') bracketCount--
    }
  }

  const isBalanced = braceCount === 0 && parenCount === 0 && bracketCount === 0

  if (!isBalanced) {
    console.warn(`[Parser] ⚠️ Syntax imbalance in ${filePath}:`)
    if (braceCount !== 0) console.warn(`  - Braces: ${braceCount > 0 ? '+' : ''}${braceCount}`)
    if (parenCount !== 0) console.warn(`  - Parentheses: ${parenCount > 0 ? '+' : ''}${parenCount}`)
    if (bracketCount !== 0) console.warn(`  - Brackets: ${bracketCount > 0 ? '+' : ''}${bracketCount}`)
  }

  return isBalanced
}

/**
 * Parse individual actions from artifact content
 */
function parseActions(content: string): VIBDAction[] {
  const actions: VIBDAction[] = []

  // Match both complete and incomplete actions (for streaming)
  const actionRegex = /<vibdAction\s+type="(schema|file)"\s+filePath="([^"]+)">([\s\S]*?)(?:<\/vibdAction>|$)/g
  let match: RegExpExecArray | null

  while ((match = actionRegex.exec(content)) !== null) {
    const [fullMatch, type, filePath, actionContent] = match
    const isComplete = fullMatch.includes('</vibdAction>')
    const contentLength = actionContent.trim().length

    // Check syntax validity for incomplete files
    const hasSyntaxBalance = isComplete || hasBalancedSyntax(actionContent, filePath)

    // Include if complete OR (has substantial content AND valid syntax)
    // This salvages incomplete files that were interrupted during streaming
    // But REJECTS files with unbalanced braces (will cause compilation errors)
    if (isComplete || (contentLength > 100 && hasSyntaxBalance)) {
      if (!isComplete) {
        console.warn(`[Parser] ⚠️ Salvaging INCOMPLETE file: ${filePath} (${contentLength} chars, syntax valid)`)
      }

      actions.push({
        type: type as 'schema' | 'file',
        filePath,
        content: actionContent.trim()
      })
    } else if (contentLength > 100 && !hasSyntaxBalance) {
      // Reject files with unbalanced syntax even if they have substantial content
      console.error(`[Parser] ❌ REJECTED incomplete file: ${filePath} (${contentLength} chars - INVALID SYNTAX)`)
      console.error(`[Parser] This file would cause compilation errors. Skipping to prevent white screen.`)
    } else {
      // Log rejected files for debugging
      console.warn(`[Parser] ⚠️ DROPPED incomplete file: ${filePath} (only ${contentLength} chars - below 100 char threshold)`)
    }
  }

  return actions
}

/**
 * Extract partial actions for real-time streaming (incomplete actions)
 * Used to show progress as files are being generated
 */
export function extractPartialActions(streamText: string): {
  completedFiles: string[]
  currentFile: string | null
  currentFileContent: string
} {
  const completedFiles: string[] = []
  let currentFile: string | null = null
  let currentFileContent = ''

  // Find all completed actions
  const completedRegex = /<vibdAction\s+type="(?:schema|file)"\s+filePath="([^"]+)">[\s\S]*?<\/vibdAction>/g
  let match: RegExpExecArray | null

  while ((match = completedRegex.exec(streamText)) !== null) {
    completedFiles.push(match[1])
  }

  // Find the currently streaming action (no closing tag yet)
  const currentRegex = /<vibdAction\s+type="(?:schema|file)"\s+filePath="([^"]+)">([\s\S]*?)$/
  const currentMatch = streamText.match(currentRegex)

  if (currentMatch) {
    currentFile = currentMatch[1]
    currentFileContent = currentMatch[2].trim()
  }

  return { completedFiles, currentFile, currentFileContent }
}

/**
 * Validate artifact structure
 */
export function validateArtifact(artifact: VIBDArtifact): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  // Check for package.json
  const hasPackageJson = artifact.actions.some(
    action => action.filePath === 'package.json'
  )

  if (!hasPackageJson) {
    errors.push('Missing package.json')
  }

  // Check for at least one React component or page
  const hasReactFile = artifact.actions.some(
    action => action.filePath.endsWith('.tsx') || action.filePath.endsWith('.jsx')
  )

  if (!hasReactFile) {
    errors.push('Missing React components')
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * Get file count and types breakdown
 */
export function getArtifactStats(artifact: VIBDArtifact): {
  totalFiles: number
  schemaFiles: number
  componentFiles: number
  pageFiles: number
  configFiles: number
} {
  const stats = {
    totalFiles: artifact.actions.length,
    schemaFiles: 0,
    componentFiles: 0,
    pageFiles: 0,
    configFiles: 0
  }

  artifact.actions.forEach(action => {
    if (action.type === 'schema' || action.filePath.includes('migrations')) {
      stats.schemaFiles++
    } else if (action.filePath.startsWith('components/')) {
      stats.componentFiles++
    } else if (action.filePath.startsWith('app/') && action.filePath.endsWith('page.tsx')) {
      stats.pageFiles++
    } else if (
      action.filePath === 'package.json' ||
      action.filePath === 'tsconfig.json' ||
      action.filePath === 'tailwind.config.ts' ||
      action.filePath === '.env.local.example'
    ) {
      stats.configFiles++
    }
  })

  return stats
}

/**
 * Format file path for display
 */
export function formatFilePath(filePath: string): string {
  return filePath.replace(/^\//, '')
}

/**
 * Get file type/extension
 */
export function getFileType(filePath: string): string {
  const ext = filePath.split('.').pop()
  return ext || 'file'
}

/**
 * Estimate generation progress based on parsed content
 */
export function estimateProgress(streamText: string, estimatedFiles: number = 15): number {
  const { completedFiles, currentFile } = extractPartialActions(streamText)

  if (completedFiles.length === 0 && !currentFile) return 0
  if (completedFiles.length >= estimatedFiles) return 100

  // Calculate percentage
  const filesProcessed = completedFiles.length + (currentFile ? 0.5 : 0)
  const percentage = Math.min((filesProcessed / estimatedFiles) * 100, 100)

  return Math.round(percentage)
}
